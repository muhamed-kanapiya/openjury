// Independent check of a published record: recompute the fingerprints, then read the memo from Zcash testnet.
// Usage: npm run check -- records/demo.json [--offline]
import { readFileSync } from "node:fs";
import { checkRecord, ranking } from "../assets/core.js";
const args = process.argv.slice(2), file = args.find((a) => !a.startsWith("--"));
if (!file) { console.error("Usage: npm run check -- <record.json> [--offline]"); process.exit(2); }
const rec = JSON.parse(readFileSync(file, "utf8")), r = await checkRecord(rec);
let ok = r.ok;
const line = (good, t) => console.log(`${good ? "PASS" : "FAIL"}  ${t}`);
for (const c of r.checks) line(c.ok, c.id === "sheet" ? `sheet of ${rec.event.judges[c.judge]} matches its seal` : { format: "record format", event: "event, projects, judges and weights unchanged", root: "shared fingerprint matches the seals", memo: "memo text matches" }[c.id]);
if (args.includes("--offline")) console.log("SKIP  Zcash was not read (--offline)");
else if (!rec.zcash) { console.log("FAIL  no Zcash transaction in this record"); ok = false; }
else if (r.ok) {
  const { readMemos } = await import("./lib.mjs");
  const found = await readMemos({ ...rec.zcash, prefix: `OJ1:${rec.id}:` });
  const hit = found.find((f) => f.txid === rec.zcash.txid && f.memo === r.memo);
  line(!!hit, hit ? `memo read from Zcash testnet, block ${hit.height}` : "memo not found in that Zcash transaction");
  line(found.length === 1, `the organizer recorded this event ${found.length} time(s); exactly one is allowed`);
  ok &&= !!hit && found.length === 1;
}
if (r.ok) for (const p of ranking(rec.event, rec.sheets)) console.log(`${String(p.place).padStart(4)}. ${p.name.padEnd(20)} ${p.total.toFixed(1)}`);
console.log(!ok ? "\nNOT VERIFIED" : args.includes("--offline") ? "\nFINGERPRINTS MATCH, Zcash not checked" : "\nVERIFIED");
process.exit(ok ? 0 : 1);
