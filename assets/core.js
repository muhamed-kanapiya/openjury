// OpenJury core: the same file runs in the browser, in the CLI and in the tests.
// Every fingerprint is SHA-256 over a JSON array with a domain tag, so fields cannot run together.
export const DEFAULT_CRITERIA = [
  ["Functionality", 30], ["Use of Zcash", 25], ["Usefulness and creativity", 20],
  ["Privacy and security", 15], ["Code and documentation", 10],
];
export const MAX = 5;

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha = async (v) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(v))));
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const isHex = (s, n) => typeof s === "string" && s.length === n && /^[0-9a-f]+$/.test(s);

const names = (a) => Array.isArray(a) && a.length > 0 && a.every((s) => typeof s === "string" && s.trim()) && new Set(a).size === a.length;
/** Returns a problem code, or null if the event can be judged. */
export function eventProblem(e) {
  if (!e || typeof e.name !== "string" || !e.name.trim()) return "name";
  if (!names(e.projects) || e.projects.length < 2) return "projects";
  if (!names(e.judges)) return "judges";
  if (!Array.isArray(e.criteria) || !e.criteria.length || !e.criteria.every((c) => Array.isArray(c) && typeof c[0] === "string" && c[0].trim() && Number.isInteger(c[1]) && c[1] > 0)) return "criteria";
  if (e.criteria.reduce((s, c) => s + c[1], 0) !== 100) return "weights";
  return null;
}
/** The event id binds the name, projects, judges and weights: none can change after sealing. */
export const eventId = async (e) => (await sha(["OJ1-EVENT", e.name, e.projects, e.judges, e.criteria])).slice(0, 16);
export function sheetProblem(e, s) {
  const ok = s && isHex(s.salt, 32) && Array.isArray(s.scores) && s.scores.length === e.projects.length &&
    s.scores.every((r) => Array.isArray(r) && r.length === e.criteria.length && r.every((x) => Number.isInteger(x) && x >= 0 && x <= MAX));
  return ok ? null : "sheet";
}
export const sealSheet = (id, judge, s) => sha(["OJ1-SHEET", id, judge, s.scores, s.salt]);
export const rootOf = (id, seals) => sha(["OJ1-ROOT", id, seals]);
export const memoOf = (id, root) => `OJ1:${id}:${root}`;

/** Points out of 100 for one project from one judge. */
export const points = (e, row) => row.reduce((s, x, i) => s + x * e.criteria[i][1], 0) / MAX;
/** Average of all judges. Equal totals share a place. */
export function ranking(e, sheets) {
  const r = e.projects.map((name, i) => {
    const by = sheets.map((s) => points(e, s.scores[i]));
    // Sum raw integers first, so that a tie is exact.
    const raw = sheets.reduce((t, s) => t + s.scores[i].reduce((a, x, k) => a + x * e.criteria[k][1], 0), 0);
    return { i, name, by, raw, total: raw / MAX / sheets.length };
  }).sort((a, b) => b.raw - a.raw || a.i - b.i);
  r.forEach((x, k) => { x.place = k && r[k - 1].raw === x.raw ? r[k - 1].place : k + 1; });
  return r;
}

/** Checks a record before the reveal, when the scores are still secret. */
export async function checkSealed(rec) {
  if (rec?.v !== 1 || eventProblem(rec.event) || !Array.isArray(rec.seals) || rec.seals.length !== rec.event.judges.length || !rec.seals.every((x) => isHex(x, 64))) return false;
  const id = await eventId(rec.event), root = await rootOf(id, rec.seals);
  return id === rec.id && root === rec.root && rec.memo === memoOf(id, root);
}

/** Recomputes everything in a published record. Does not read Zcash: see tools/check.mjs. */
export async function checkRecord(rec) {
  const checks = [], add = (id, ok, judge) => checks.push(judge === undefined ? { id, ok } : { id, ok, judge });
  const e = rec?.event;
  if (rec?.v !== 1 || eventProblem(e) || !Array.isArray(rec.seals) || !Array.isArray(rec.sheets) ||
    rec.seals.length !== e.judges.length || rec.sheets.length !== e.judges.length) return { ok: false, checks: [{ id: "format", ok: false }] };
  const id = await eventId(e);
  add("event", id === rec.id);
  for (let j = 0; j < e.judges.length; j++) add("sheet", !sheetProblem(e, rec.sheets[j]) && (await sealSheet(id, j, rec.sheets[j])) === rec.seals[j], j);
  const root = await rootOf(id, rec.seals);
  add("root", root === rec.root);
  add("memo", rec.memo === memoOf(id, root));
  return { ok: checks.every((c) => c.ok), checks, memo: memoOf(id, root) };
}

// Codes that judges and the organizer pass to each other as text.
export const pack = (v) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
