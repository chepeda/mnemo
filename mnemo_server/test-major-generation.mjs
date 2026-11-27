import assert from "node:assert/strict";
import { majorWordKey, parseMajorGenerationRequest, validMajorSuggestion } from "./majorGeneration.js";

const base = { start: 0, values: [0, 9, 99], language: "de", digits: [
  ["S", "Z", "ẞ"], ["T", "D"], ["N"], ["M"], ["R"], ["L"],
  ["SCH", "CH", "J"], ["K", "G", "CK"], ["F", "V", "W"], ["P", "B"],
], excludedSymbols: ["Auto", "Haus"] };
assert.equal(parseMajorGenerationRequest(base).values.length, 3);
assert.throws(() => parseMajorGenerationRequest({ ...base, start: 50 }), /start/);
assert.throws(() => parseMajorGenerationRequest({ ...base, values: [100] }), /values/);
assert.throws(() => parseMajorGenerationRequest({ ...base, digits: base.digits.map(() => ["P"]) }), /duplicated/);
assert.equal(validMajorSuggestion("9", "Puppe", new Set(["9"]), new Set(["auto"])), true);
assert.equal(validMajorSuggestion("3", "em", new Set(["3"]), new Set()), false);
assert.equal(validMajorSuggestion("9", "Lee", new Set(["9"]), new Set()), true); // custom sound profiles may map L to 9; verify pronunciation on the client
assert.equal(validMajorSuggestion("2", "en", new Set(["2"]), new Set()), false);
assert.equal(validMajorSuggestion("9", "Po", new Set(["9"]), new Set()), true);
assert.equal(validMajorSuggestion("10", "Tasse", new Set(["10"]), new Set()), true);
assert.equal(validMajorSuggestion("2", "Henne", new Set(["2"]), new Set()), true);
assert.equal(validMajorSuggestion("9", "Auto", new Set(["9"]), new Set(["auto"])), false);
assert.equal(validMajorSuggestion("10", "Puppe", new Set(["9"]), new Set()), false);
assert.equal(validMajorSuggestion("9", "Paper-Papa", new Set(["9"]), new Set()), false);
assert.equal(majorWordKey("  PAPPA  "), "pappa");
console.log("M6 server input / collision tests passed.");
