// Node-Test für B1. Keine App-Daten oder Einstellungen werden verändert.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const sourceFile = path.join(__dirname, "..", "src", "i18n", "translations.ts");
const source = fs.readFileSync(sourceFile, "utf8");
const compiled = ts.transpileModule(source, {
  fileName: sourceFile,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const output = { exports: {} };
new Function("module", "exports", compiled.outputText)(output, output.exports);
const { translations, translate } = output.exports;

const deKeys = Object.keys(translations.de).sort();
const enKeys = Object.keys(translations.en).sort();
assert.deepEqual(enKeys, deKeys, "Deutsch und Englisch müssen dieselben Schlüssel besitzen.");

for (const key of deKeys) {
  assert.ok(translations.de[key], `Fehlender deutscher Text: ${key}`);
  assert.ok(translations.en[key], `Fehlender englischer Text: ${key}`);
  const placeholders = (value) => [...value.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)]
    .map((match) => match[1]).sort();
  assert.deepEqual(
    placeholders(translations.de[key]),
    placeholders(translations.en[key]),
    `Platzhalter stimmen nicht überein: ${key}`
  );
}
assert.equal(translate("de", "navigation.settings"), "Einstellungen");
assert.equal(translate("en", "navigation.settings"), "Settings");
assert.equal(translate("en", "common.itemCount", { count: 3 }), "3 entries");
assert.equal(translate("de", "common.itemCount", { count: 1 }), "1 Einträge");
assert.equal(translate("en", "common.itemCount"), "{count} entries");

console.log(`B1 bestanden: ${deKeys.length} Schlüssel pro Sprache, Platzhalter und Übersetzungsfunktion geprüft.`);
