// Landing scene: one score changes a judge's seal, the seal changes the shared fingerprint,
// the fingerprint goes into a block, and the viewing key opens it. The hashes are real SHA-256.
import { MAX, rootOf, sealSheet } from "./core.js";
const X = [8, 168, 328], W = 144, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const down = (j) => `M${X[j] + W / 2} 146V190`, merge = (j) => `M${X[j] + W / 2} 228C${X[j] + W / 2} 272 240 262 240 300`, drop = "M240 356V404";
const key = `<g class="key"><circle cx="0" cy="0" r="13" fill="none" stroke="#12264A" stroke-width="6"/><path d="M-13 0H-52M-50 0V13M-38 0V10" fill="none" stroke="#12264A" stroke-width="6"/></g>`;
const block = (x) => `<g class="block" transform="translate(${x} 404)"><rect width="84" height="70" fill="#fff" stroke="#12264A" stroke-width="2.5"/><path d="M14 18h40M14 32h56" stroke="#C3CEDB" stroke-width="5"/><rect class="strip" x="0" y="43" width="84" height="18" fill="#F4B728" transform="scale(0 1)"/><path class="tick" d="M26 52l10 9 20-22" fill="none" stroke="#0F6B4F" stroke-width="7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></g>`;

export function scene(el, names) {
  const scores = [[4, 5, 3, 4, 4], [5, 3, 4, 4, 2], [3, 4, 5, 2, 4]], salts = ["a1", "b2", "c3"].map((s) => s.repeat(16));
  el.innerHTML = `<svg viewBox="0 0 480 490" aria-hidden="false" role="group">
  ${X.map((x, j) => `<path class="wire" d="${down(j)}"/><path class="wire" d="${merge(j)}"/>`).join("")}<path class="wire" d="${drop}"/><path class="wire" d="M-40 439H520"/>
  ${X.map((x, j) => `<g class="ballot" data-j="${j}" tabindex="0" role="button" transform="translate(${x} 6)"><g class="lift"><rect width="${W}" height="140" fill="#fff"/><rect width="${W}" height="6" fill="#12264A"/><text x="14" y="34" class="nm">${names[j]}</text>${scores[j].map((v, k) => `<rect x="${14 + k * 24}" y="52" width="18" height="75" fill="#E9EEF3"/><rect class="bar" x="${14 + k * 24}" y="52" width="18" height="75" fill="#12264A" style="transform:scaleY(${v / MAX})"/>`).join("")}</g></g>
  <g transform="translate(${x} 190)"><rect width="${W}" height="38" fill="#F4B728"/><path d="M48 0v38M96 0v38" stroke="#E3A413" stroke-width="2"/><text class="hx" x="${W / 2}" y="26" text-anchor="middle"></text></g>`).join("")}
  <g transform="translate(64 300)"><rect class="rootbox" width="352" height="56" fill="#12264A"/><text class="hx root" x="176" y="37" text-anchor="middle"></text></g>
  <g class="chain">${[-70, 64, 198].map(block).join("")}</g><g class="keypos" transform="translate(560 439)">${key}</g><circle class="pk" r="8" fill="#DE9F0C" stroke="#12264A" stroke-width="2.5" opacity="0"/></svg>`;
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)], hx = $$(".hx"), pk = $(".pk"), chain = $(".chain"), kp = $(".keypos"), K = $(".key");
  let seals = [], on = !still, seen = true, busy = false, n = 0, queue = [];
  const frame = (ms, f, ease = (t) => t * t * (3 - 2 * t)) => new Promise((ok) => {
    if (still) { f(1); return ok(); }
    let t = 0, last; const go = (now) => { if (last && !document.hidden) t += Math.min(now - last, 50) / ms; last = now; f(ease(Math.min(t, 1))); t < 1 ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go);
  });
  const wait = (ms) => frame(ms, () => {});
  async function travel(d, ms) { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); const len = p.getTotalLength(); pk.setAttribute("opacity", 1); await frame(ms, (t) => { const q = p.getPointAtLength(t * len); pk.setAttribute("cx", q.x); pk.setAttribute("cy", q.y); }); pk.setAttribute("opacity", 0); }
  // Characters settle from left to right on the real value.
  const settle = (node, v) => frame(520, (t) => { const k = Math.floor(t * v.length); node.textContent = v.slice(0, k) + [...v.slice(k)].map(() => "0123456789abcdef"[Math.random() * 16 | 0]).join(""); }, (t) => t);
  const seal = async (j) => (seals[j] = await sealSheet("scene", j, { scores: [scores[j]], salt: salts[j] })), root = () => rootOf("scene", seals);
  async function vote(j) {
    const k = Math.random() * 5 | 0, b = $$(".ballot")[j].querySelectorAll(".bar")[k]; let v; do v = 1 + (Math.random() * MAX | 0); while (v === scores[j][k]);
    scores[j][k] = v; b.style.fill = "#DE9F0C"; b.style.transform = `scaleY(${v / MAX})`;
    await wait(260); await travel(down(j), 300); await settle(hx[j], (await seal(j)).slice(0, 8)); await travel(merge(j), 520); await settle(hx[3], (await root()).slice(0, 16)); b.style.fill = "";
  }
  async function record() {
    await travel(drop, 360); const b = chain.lastElementChild, s = b.querySelector(".strip"), c = b.querySelector(".tick");
    await frame(350, (t) => s.setAttribute("transform", `scale(${t} 1)`)); await wait(250);
    await frame(650, (t) => kp.setAttribute("transform", `translate(${560 - 210 * t} 456)`)); await frame(320, (t) => K.setAttribute("transform", `rotate(${-90 * t})`));
    await frame(350, (t) => { s.setAttribute("transform", `translate(${84 * t} 0) scale(${1 - t} 1)`); c.setAttribute("stroke-dashoffset", 1 - t); }); await wait(700);
    await frame(400, (t) => { K.setAttribute("transform", `rotate(${-90 + 90 * t})`); kp.setAttribute("transform", `translate(${350 + 210 * t} 456)`); });
    chain.insertAdjacentHTML("beforeend", block(332)); const all = [...chain.children], x0 = all.map((g) => +/\(([-\d.]+)/.exec(g.getAttribute("transform"))[1]);
    await frame(700, (t) => all.forEach((g, i) => g.setAttribute("transform", `translate(${x0[i] - 134 * t} 404)`))); if (all.length > 4) all[0].remove();
  }
  async function loop() { if (busy) return; busy = true; try { while (queue.length || (on && seen)) { const mine = queue.length, j = mine ? queue.shift() : n % 3; await vote(j); n++; if (!still && n % 3 === 0) await record(); else if (!queue.length) await wait(mine ? 1200 : 450); } } finally { busy = false; } }
  const press = (j) => { if (queue.length < 3) queue.push(j); loop(); };
  $$(".ballot").forEach((g) => { g.addEventListener("click", () => press(+g.dataset.j)); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(+g.dataset.j); } }); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) loop(); }).observe(el);
  Promise.all([0, 1, 2].map(seal)).then(async () => { seals.forEach((s, j) => (hx[j].textContent = s.slice(0, 8))); hx[3].textContent = (await root()).slice(0, 16); setTimeout(loop, 700); });
  return { still, get on() { return on; }, toggle() { on = !on; loop(); return on; }, label(f) { $$(".ballot").forEach((g, j) => g.setAttribute("aria-label", f(names[j]))); } };
}
