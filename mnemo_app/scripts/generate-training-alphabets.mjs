import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { mockServer } from "../../mnemo_server/testSupport.mjs";
import { checkTrainingAlphabets } from "./check-training-alphabets.mjs";

// Materialize canonical template values for offline use. The backend remains
// authoritative and can still deploy independently of the Expo app.
const server = mockServer();
server.run();
const subtypes = [
  "zeroToHundred", "latinUppercase", "latinLowercase", "greekUppercase",
  "greekLowercase", "hebrew", "hiragana", "katakana", "specialCharacters",
];
const alphabets = {};
for (const subtype of subtypes) {
  const { status, payload } = await server.request("GET", "/api/lists/" + subtype + "/template").done;
  assert.equal(status, 200);
  alphabets[subtype] = payload.items.map(item => item.value);
}
const target = new URL("../src/data/trainingAlphabets.json", import.meta.url);
const expected = JSON.stringify(alphabets, null, 2) + "\n";
const phonetics = readFileSync(new URL("../../mnemo_server/letterPhonetics.json", import.meta.url), "utf8");
const phoneticsTarget = new URL("../src/data/letterPhonetics.json", import.meta.url);
for (const [subtype, entries] of Object.entries(JSON.parse(phonetics))) {
  assert.deepEqual(Object.keys(entries), alphabets[subtype]);
}
if (process.argv.includes("--check")) {
  checkTrainingAlphabets(readFileSync(target, "utf8"), expected);
  checkTrainingAlphabets(readFileSync(phoneticsTarget, "utf8"), phonetics);
} else {
  writeFileSync(target, expected);
  writeFileSync(phoneticsTarget, phonetics);
}
