// Organizer's testnet wallet. Usage: npm run zcash -- create | balance | record <record.json>
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { generateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english";
import { light, openWallet, minedHeight } from "./lib.mjs";
import { checkSealed } from "../assets/core.js";
const dir = process.env.OPENJURY_HOME ?? join(homedir(), ".openjury"), file = join(dir, "testnet-wallet.json");
const [cmd, arg] = process.argv.slice(2);
const taz = (z) => (Number(z) / 1e8).toFixed(5);
const open = () => {
  if (!existsSync(file)) { console.error("No wallet yet. Run: npm run zcash -- create"); process.exit(1); }
  return openWallet(JSON.parse(readFileSync(file, "utf8")));
};
if (cmd === "create") {
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    const birthday = (await (await light()).getTip()).height - 5;
    writeFileSync(file, JSON.stringify({ network: "testnet", mnemonic: generateMnemonic(wordlist, 256), birthday }, null, 2), { mode: 0o600 });
  }
  const w = await open();
  console.log(`Testnet wallet: ${file}\nNever use it for real ZEC and never share that file.\n\nAddress:\n${w.address}\n\nGet free test coins: https://faucet.testnet.valargroup.dev`);
  await w.close();
} else if (cmd === "balance") {
  const w = await open(); const tip = await w.sync(); const b = await w.balance();
  console.log(`Block ${tip}. Total ${taz(b.total)} TAZ, ready to spend ${taz(b.spendable)} TAZ.`);
  await w.close();
} else if (cmd === "record" && arg) {
  const rec = JSON.parse(readFileSync(arg, "utf8"));
  const c = await checkSealed(rec);
  if (!c) { console.error("The record does not check out, nothing was sent."); process.exit(1); }
  if (rec.zcash) { console.error(`Already recorded: ${rec.zcash.txid}`); process.exit(1); }
  const { birthday } = JSON.parse(readFileSync(file, "utf8"));
  const w = await open(); await w.sync();
  console.log(`Sending memo: ${rec.memo}`);
  const txid = await w.record(rec.memo);
  // Save before waiting, so that an interrupted run never sends twice.
  rec.zcash = { network: "testnet", txid, ufvk: w.ufvk, birthday };
  writeFileSync(arg, JSON.stringify(rec, null, 2) + "\n");
  console.log(`Sent: ${txid}\nWaiting for a block...`);
  for (let i = 0, h; i < 40; i++) { if ((h = await minedHeight(txid))) { console.log(`Mined in block ${h}`); break; } await new Promise((r) => setTimeout(r, 15000)); }
  await w.close();
} else { console.log("npm run zcash -- create | balance | record <record.json>"); process.exit(1); }
process.exit(0);
