import assert from "node:assert/strict";

export function checkTrainingAlphabets(actual, expected) {
  assert.strictEqual(actual.replaceAll("\r\n", "\n"), expected.replaceAll("\r\n", "\n"));
}
