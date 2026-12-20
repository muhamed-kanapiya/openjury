# OpenJury

**Sealed scores. Open results.** Hackathon judging that anyone can check, anchored in a shielded Zcash memo.

- **Live:** https://muhamed-kanapiya.github.io/openjury/ (English and Russian)
- **Track:** IV. Governance & Coordination, Zcash Build Weekend 2026
- **Network:** Zcash testnet only
- **License:** MIT

## 1. Team

Muhamed-Kanapiya Zhaksylyk ([@muhamed-kanapiya](https://github.com/muhamed-kanapiya)), solo: idea, product decisions, testing, submission.

## 2. The problem

Jury scores usually live in a shared spreadsheet. Judges see each other's numbers, one edited cell can move a prize, and an honest organizer has nothing to show when a team doubts the result.

OpenJury is for organizers of hackathons, olympiads, grants and pitch days, and for the teams they judge.

**What works now**

| Part | Status |
| --- | --- |
| Judges score on their own devices through personal links, with no server and no accounts | Works |
| Sealing, shared fingerprint, reveal, ranking by weights, shared places for ties | Works, 11 tests |
| Public file that recomputes every fingerprint in the browser | Works |
| Reading memos from Zcash testnet with a viewing key | Works, checked against the live testnet |
| Recording the fingerprint in Zcash testnet (`npm run zcash -- record`) | Written; the first transaction is pending |
| Demo tab | Simulated in the browser, and labelled so |

## 3. How it uses Zcash

1. Each judge's sheet gets a seal: `SHA-256(tag, event id, judge, scores, 128-bit salt)`. The organizer receives the seal, not the scores.
2. All seals become one fingerprint. The memo is `OJ1:<event id>:<fingerprint>`, 85 of the 512 bytes. The event id binds the name, projects, judges and weights.
3. The organizer's wallet sends the memo to itself in a shielded testnet transaction, **before** any score is shown.
4. Judges open their sheets. One changed point breaks the seal.
5. The organizer publishes the scores, the transaction id and the wallet's viewing key. The key reads, and cannot spend.

**Why Zcash matters here.** The encrypted memo is dated and permanent, yet private until the organizer shares the key. The viewing key also shows *every* fingerprint that wallet recorded for the event. Recording several versions and publishing the convenient one fails the check.

Tools: [zcash.js](https://github.com/zcashlabs/zcashjs) 2.0.1, public lightwalletd `testnet.zec.rocks`.

| Who | Guarantees |
| --- | --- |
| Zcash | The memo was in that block, has not changed, and came from a wallet that could spend its notes |
| OpenJury | Event, weights, seals and scores match the memo; the memo was recorded once by that wallet |
| You still trust | lightwalletd to report the chain honestly, and the organizer to use one wallet per event |

**Private:** scores until the reveal, and the memo until the viewing key is shared. **Public after publishing:** all scores, judges' names, and everything else in that wallet. Use a separate wallet for each event.

## 4. Run it

Needs Node.js 22.3 or newer.

```bash
git clone https://github.com/muhamed-kanapiya/openjury
cd openjury
npm install
npm test        # 11 tests pass
npm start       # http://localhost:4180
```

Check a published result without trusting the organizer or this website:

```bash
npm run check -- records/demo.json             # fingerprints and the memo from Zcash testnet
npm run check -- records/demo.json --offline   # fingerprints only
```

Record your own event:

```bash
npm run zcash -- create                  # testnet wallet in ~/.openjury, prints its address
npm run zcash -- balance                 # after the faucet has paid
npm run zcash -- record openjury-ID.json # sends the memo and adds the transaction to the file
```

Never put real ZEC in this wallet. Free test coins: https://faucet.testnet.valargroup.dev

## 5. Limitations

- OpenJury shows that scores did not change after sealing. It cannot show that a judge was fair or that judges did not talk.
- An organizer with two wallets could record two versions. Announce the wallet's viewing key or address before judging to rule this out.
- Judges are not authenticated: whoever has a personal link can fill in that sheet. Send links privately.
- A judge who loses the opening code and clears the browser cannot open the sheet.
- The web page checks fingerprints only. Reading the memo needs the command line.
- Testnet coins have no value, and testnet can be reset. The code has not been audited.

## 6. Code

- `assets/core.js`: seals, ranking and checks. The browser, the command line and the tests share this file.
- `assets/app.js`: demo, organizer, judge and check screens.
- `tools/zcash.mjs`, `tools/check.mjs`, `tools/lib.mjs`: recording and reading the memo.
- `records/demo.json`: a fictional event.

## 7. Prior work and AI

Started on December 20, 2026, during Build Weekend. No earlier code was reused from the author's projects.

Claude wrote most of the code, interface and documentation, following the author's choice of problem, name and direction.

Third-party: zcash.js (MIT), @scure/bip39 (MIT), the Onest typeface (OFL) from jsDelivr. The way `tools/lib.mjs` calls zcash.js, and the protocol-tag patch in `tools/patch-zcashjs.mjs`, follow [Teñiz](https://github.com/advertising20240-hiii/teniz-zcash) (MIT, © 2026 Teñiz contributors), another Build Weekend project.
