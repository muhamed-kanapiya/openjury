// zcash.js 2.0.1 accepts lightwalletd protocol "v0.7.0-pq.1", while the public testnet server reports "v0.7.0".
// This adds that one tag. The fix comes from Teñiz (MIT, github.com/advertising20240-hiii/teniz-zcash).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const f = new URL("../node_modules/@zcashlabs/zcash.js/dist/src/clients/light-server-observation.js", import.meta.url);
if (existsSync(f)) {
  const s = readFileSync(f, "utf8"), from = "'v0.7.0-pq.1']", to = "'v0.7.0-pq.1', 'v0.7.0']";
  if (s.includes(from)) writeFileSync(f, s.replace(from, to));
  else if (!s.includes(to)) console.warn("zcash.js changed: protocol patch not applied");
}
