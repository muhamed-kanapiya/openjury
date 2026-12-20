import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CRITERIA, checkRecord, checkSealed, eventId, eventProblem, memoOf, newSalt, pack, points, ranking, rootOf, sealSheet, unpack } from "../assets/core.js";
import { DEMO } from "../assets/demo.js";
const event = { ...DEMO.event, criteria: DEFAULT_CRITERIA };
async function make() {
  const id = await eventId(event), sheets = DEMO.scores.map((s) => ({ scores: structuredClone(s), salt: newSalt() }));
  const seals = await Promise.all(sheets.map((s, j) => sealSheet(id, j, s))), root = await rootOf(id, seals);
  return { v: 1, id, event: structuredClone(event), seals, root, memo: memoOf(id, root), sheets };
}
const bad = async (r) => (await checkRecord(r)).checks.filter((c) => !c.ok).map((c) => c.id + (c.judge ?? ""));
test("an honest record passes", async () => assert.equal((await checkRecord(await make())).ok, true));
test("one changed score changes the winner and is caught", async () => {
  const r = await make(); assert.equal(ranking(r.event, r.sheets)[0].name, "Steppe Pay");
  r.sheets[1].scores[1][0] = 5; assert.equal(ranking(r.event, r.sheets)[0].name, "Open Yurt");
  assert.deepEqual(await bad(r), ["sheet1"]);
});
test("a changed score with a fresh seal is still caught by the shared fingerprint", async () => {
  const r = await make(); r.sheets[1].scores[1][0] = 5; r.seals[1] = await sealSheet(r.id, 1, r.sheets[1]);
  assert.deepEqual(await bad(r), ["root", "memo"]);
});
test("a fully rebuilt forgery passes offline but has another memo", async () => {
  const a = await make(), b = await make(); assert.equal((await checkRecord(b)).ok, true); assert.notEqual(a.memo, b.memo);
});
test("changing weights, projects or judges is caught", async () => {
  for (const f of [(e) => { e.criteria[0][1] = 25; e.criteria[1][1] = 30; }, (e) => e.projects.reverse(), (e) => { e.judges[0] = "X"; }]) {
    const r = await make(); f(r.event); assert.ok((await bad(r)).includes("event"));
  }
});
test("swapping two judges' sheets is caught", async () => {
  const r = await make(); [r.sheets[0], r.sheets[1]] = [r.sheets[1], r.sheets[0]]; assert.deepEqual(await bad(r), ["sheet0", "sheet1"]);
});
test("out-of-range scores, missing sheets and junk are rejected", async () => {
  const r = await make(); r.sheets[0].scores[0][0] = 6; assert.ok((await bad(r)).includes("sheet0"));
  const s = await make(); s.sheets.pop(); assert.deepEqual(await bad(s), ["format"]);
  for (const j of [null, {}, { v: 1 }, []]) assert.equal((await checkRecord(j)).ok, false);
});
test("the same scores give different seals, so a seal cannot be guessed", async () => {
  const s = DEMO.scores[0]; assert.notEqual(await sealSheet("x", 0, { scores: s, salt: newSalt() }), await sealSheet("x", 0, { scores: s, salt: newSalt() }));
});
test("points use the weights, and equal totals share a place", () => {
  assert.equal(points(event, [5, 5, 5, 5, 5]), 100); assert.equal(points(event, [5, 0, 0, 0, 0]), 30);
  const r = ranking({ ...event, projects: ["A", "B", "C"] }, [{ scores: [[3, 3, 3, 3, 3], [5, 5, 5, 5, 5], [3, 3, 3, 3, 3]] }]);
  assert.deepEqual(r.map((x) => [x.name, x.place]), [["B", 1], ["A", 2], ["C", 2]]);
});
test("event setup is validated, codes survive Cyrillic, memo fits 512 bytes", async () => {
  assert.equal(eventProblem(event), null); assert.equal(eventProblem({ ...event, criteria: [["A", 90]] }), "weights"); assert.equal(eventProblem({ ...event, projects: ["A", "A"] }), "projects");
  const v = { n: "Төреші, судья" }; assert.deepEqual(unpack(pack(v)), v); assert.ok((await make()).memo.length < 512);
});
test("a sealed record can be checked and recorded before any score is shown", async () => {
  const { sheets, ...r } = await make(); assert.equal(await checkSealed(r), true); assert.ok(!JSON.stringify(r).includes(sheets[0].salt));
  r.seals[0] = "0".repeat(64); assert.equal(await checkSealed(r), false); assert.equal(await checkSealed(null), false);
});
