// Attack lab: every button really edits a copy of records/demo.json and runs the product's own check on it.
import { checkRecord, newSalt, rootOf, sealSheet, memoOf } from "./core.js";
import { esc } from "./lang.js";
const L = {
  en: { pick: "Pick a cheat", a: { honest: "Leave it alone", score: "Change one score", reseal: "Change it and seal again", swap: "Swap two judges' sheets", weights: "Change the weights", rebuild: "Rebuild the whole file" },
    d: { honest: "The file as the organizer published it.", score: "Daniyar's 4 for Open Yurt becomes a 5.", reseal: "The same edit, plus a fresh seal for Daniyar's sheet.", swap: "Aigerim's scores go to Daniyar, and the other way round.", weights: "Functionality drops to 25, use of Zcash rises to 30.", rebuild: "New score, new seals, new fingerprint, new memo. Every sum adds up." },
    c: { event: "Event and weights", sheet: "Sheet:", root: "Shared fingerprint", memo: "Memo text", chain: "Memo in block 4766496" }, ok: "matches", no: "does not match", pass: "Accepted", fail: "Caught" },
  ru: { pick: "Выберите обман", a: { honest: "Ничего не трогать", score: "Изменить один балл", reseal: "Изменить и запечатать заново", swap: "Поменять листы двух судей", weights: "Изменить веса", rebuild: "Пересобрать весь файл" },
    d: { honest: "Файл в том виде, в каком его опубликовал организатор.", score: "У Daniyar 4 за Open Yurt становится 5.", reseal: "Та же правка и новая печать на листе Daniyar.", swap: "Баллы Aigerim достаются Daniyar, и наоборот.", weights: "Работоспособность падает до 25, Zcash растёт до 30.", rebuild: "Новый балл, новые печати, новый отпечаток, новое memo. Внутри файла всё сходится." },
    c: { event: "Событие и веса", sheet: "Лист:", root: "Общий отпечаток", memo: "Текст memo", chain: "Memo в блоке 4766496" }, ok: "совпадает", no: "не совпадает", pass: "Принято", fail: "Поймано" } };
const edit = {
  honest: async () => {}, score: async (r) => { r.sheets[1].scores[1][0] = 5; }, swap: async (r) => { [r.sheets[0], r.sheets[1]] = [r.sheets[1], r.sheets[0]]; },
  reseal: async (r) => { r.sheets[1].scores[1][0] = 5; r.seals[1] = await sealSheet(r.id, 1, r.sheets[1]); },
  weights: async (r) => { r.event.criteria[0][1] = 25; r.event.criteria[1][1] = 30; },
  rebuild: async (r) => { r.sheets[1].scores[1][0] = 5; for (const j of r.sheets.keys()) { r.sheets[j].salt = newSalt(); r.seals[j] = await sealSheet(r.id, j, r.sheets[j]); } r.root = await rootOf(r.id, r.seals); r.memo = memoOf(r.id, r.root); },
};
export function lab(el, rec, lang) {
  let cur = "honest";
  async function draw() {
    const t = L[lang()], r = structuredClone(rec); await edit[cur](r);
    const res = (await checkRecord(r)).checks; res.push({ id: "chain", ok: r.memo === rec.memo && res.find((c) => c.id === "root").ok });
    const ok = res.every((c) => c.ok);
    el.innerHTML = `<div class="cheats" role="group" aria-label="${t.pick}">${Object.keys(edit).map((k) => `<button data-k="${k}" aria-pressed="${k === cur}">${t.a[k]}</button>`).join("")}</div>
    <div class="labout" role="status"><p>${t.d[cur]}</p><ul class="led">${res.map((c, i) => `<li style="--i:${i}"><b>${c.id === "sheet" ? `${t.c.sheet} ${esc(rec.event.judges[c.judge])}` : t.c[c.id]}<span class="${c.ok ? "good" : "bad"}">${c.ok ? t.ok : t.no}</span></b></li>`).join("")}</ul><strong class="stamp ${ok ? "" : "no"}" style="--i:${res.length}">${ok ? t.pass : t.fail}</strong></div>`;
  }
  el.addEventListener("click", async (e) => { const b = e.target.closest("[data-k]"); if (!b) return; cur = b.dataset.k; await draw(); el.querySelector(`[data-k="${cur}"]`).focus(); });
  draw(); return draw;
}
/** Prints the real output of `npm run check -- records/demo.json` line by line, once visible. */
export function terminal(el) {
  const lines = ["$ npm run check -- records/demo.json", "PASS  event, projects, judges and weights unchanged", "PASS  sheet of Aigerim matches its seal", "PASS  sheet of Daniyar matches its seal", "PASS  sheet of Maria matches its seal", "PASS  shared fingerprint matches the seals", "PASS  memo text matches", "PASS  memo read from Zcash testnet, block 4766496", "PASS  the organizer recorded this event 1 time(s)", "", "VERIFIED"];
  el.innerHTML = lines.map((l, i) => `<span style="--i:${i}">${l.replace(/^PASS/, "<i>PASS</i>").replace(/^VERIFIED$/, "<b>VERIFIED</b>") || " "}</span>`).join("");
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add("seen"); o.disconnect(); } }, { threshold: 0.35 }).observe(el);
}
