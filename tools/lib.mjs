// Zcash testnet access through zcash.js. Wallet state stays in memory and is rescanned on every run.
import { createLightClient, createWalletClient, resolveBirthday, accountIndex, viewing, txId } from "@zcashlabs/zcash.js";
export const SERVER = process.env.OPENJURY_LIGHTWALLETD ?? "https://testnet.zec.rocks:443";
const confirmations = { trusted: 1, untrusted: 1, allowZeroConfirmationShielding: false };
const observation = { pollIntervalMs: 5000, maxBufferedUpdates: 16 };
// Shielded receivers only: a transparent payment could not carry a memo.
const UA = { format: "unified", transparent: "omit", sapling: "require", ironwood: "require" };
const policy = {
  spendPools: ["ironwood", "sapling"], transparent: "disallow", changePool: "ironwood", feeRule: "zip317-standard",
  confirmations, expiry: { kind: "offset", blocks: 40 }, lockExpiryBlocks: 40, shieldingThreshold: 100000n,
  freshness: { mode: "catch-up", maxLagBlocks: 2, timeoutMs: 120000 },
};
export const light = () => createLightClient(SERVER, { network: "testnet" });
const text = (m) => (m?.kind === "text" ? m.text.replace(/\0+$/, "") : null);

export async function openWallet({ mnemonic, birthday }) {
  const l = await light();
  const wallet = await createWalletClient({ network: l.network, light: l, broadcaster: l, storage: { kind: "memory" }, confirmations, observation, transactionPolicy: policy });
  const { account, signer } = await wallet.accounts.import({
    mnemonic: new TextEncoder().encode(mnemonic), accountIndex: accountIndex(0), birthday: await resolveBirthday({ light: l, firstScanHeight: birthday }), name: "openjury",
  });
  const desc = await signer.getAccount({ network: l.network, selector: { kind: "derived", accountIndex: accountIndex(0) } });
  const ufvk = await viewing.export({ account: desc, format: "ufvk", acknowledge: "discloses-viewing-authority" });
  const address = (await wallet.addresses.current({ accountId: account.id, request: UA })) ?? (await wallet.addresses.next({ accountId: account.id, request: UA })).address;
  return {
    address, ufvk,
    async sync() { const s = await wallet.sync(); if (s.lastError) throw new Error(s.lastError.message); return s.scan.tipHeight; },
    async balance() {
      const a = (await wallet.getBalance({ accountId: account.id })).amounts;
      const p = [a?.ironwood?.spendable ?? 0n, a?.sapling?.spendable ?? 0n];
      return { total: a?.total ?? 0n, spendable: p[0] > p[1] ? p[0] : p[1] };
    },
    /** Sends 0.0001 TAZ back to this wallet with the memo. Only the network fee is spent. */
    async record(memo) {
      const p = await wallet.send({ accountId: account.id, to: address, amount: 10000n, memo: { text: memo }, signer });
      const txid = (await p.snapshot()).steps?.[0]?.txid;
      const s = await p.broadcast();
      if (!txid || s.phase === "needsAttention" || s.phase === "abandoned") throw new Error(`broadcast failed: ${s.phase}`);
      return String(txid);
    },
    async close() { signer[Symbol.dispose]?.(); await wallet.close(); },
  };
}

export async function minedHeight(txid) {
  const l = await light();
  const t = await l.getTransaction({ txid: txId(txid) }).catch(() => null);
  return t?.observation?.inclusion?.height ?? null;
}

/** Every memo starting with `prefix` that the organizer's wallet sent, read with the viewing key alone. */
export async function readMemos({ ufvk, birthday, prefix }) {
  const l = await light();
  const wallet = await createWalletClient({ network: l.network, light: l, storage: { kind: "memory" }, confirmations, observation });
  try {
    const acct = await wallet.accounts.import({ viewingKey: ufvk, birthday: await resolveBirthday({ light: l, firstScanHeight: birthday }), viewOnly: true, name: "openjury-check" });
    const s = await wallet.sync();
    if (s.lastError) throw new Error(s.lastError.message);
    const found = [];
    let cursor;
    do {
      const page = await wallet.getHistory({ accountId: acct.id, limit: 100, ...(cursor ? { cursor } : {}) });
      for (const h of page.items) {
        if (h.minedHeight == null) continue;
        const tx = await wallet.getTransaction({ txid: h.txid });
        // Anyone can send a memo to a public address. Only the organizer can spend, so require a spend.
        if (!(h.totalSpent > 0n)) continue;
        for (const m of new Set((tx?.outputs ?? []).map((o) => text(o.memo)))) if (m?.startsWith(prefix)) found.push({ txid: String(h.txid), height: h.minedHeight, time: h.blockTime ?? null, memo: m });
      }
      cursor = page.nextCursor;
    } while (cursor);
    return found;
  } finally { await wallet.close(); }
}
