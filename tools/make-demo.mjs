// Writes records/demo.json: the fictional event that the app's demo uses.
import { writeFileSync } from "node:fs";
import { DEFAULT_CRITERIA, eventId, memoOf, newSalt, rootOf, sealSheet } from "../assets/core.js";
import { DEMO } from "../assets/demo.js";
const event = { ...DEMO.event, criteria: DEFAULT_CRITERIA }, id = await eventId(event);
const sheets = DEMO.scores.map((scores) => ({ scores, salt: newSalt() }));
const seals = await Promise.all(sheets.map((s, j) => sealSheet(id, j, s))), root = await rootOf(id, seals);
writeFileSync(new URL("../records/demo.json", import.meta.url), JSON.stringify({ v: 1, id, event, seals, root, memo: memoOf(id, root), sheets }, null, 2) + "\n");
