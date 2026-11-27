/** Regression: Editor-Titel zeigt immer den gewaehlten Typ, ohne gespeicherte Namen zu aendern. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src/app/index.tsx'), 'utf8');
const nameSrc = fs.readFileSync(path.join(root, 'src/utils/listName.ts'), 'utf8');
const output = ts.transpileModule(nameSrc, {
  fileName: 'listName.ts',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', output)(mod, mod.exports);
const { getAutomaticListName } = mod.exports;
assert.match(src, /getAutomaticListName\(selectedSubtype, language\)/,
  'Editor-Titel muss vom aktiven Listentyp abhaengen');
assert.doesNotMatch(src, /getLocalizedListName\(listName, selectedSubtype, language\)/,
  'Alte individuelle Namen duerfen nicht als Editor-Titel erscheinen');
const scenarios = [
  ['chemicalSymbols', 'de', 'Wissenschaft · Chemie'],
  ['chemicalSymbols', 'en', 'Science · Chemistry'],
  ['itSymbols', 'de', 'Wissenschaft · IT · Operatoren'],
  ['itSymbols', 'en', 'Science · IT · Operators'],
  ['mathematicalSymbols', 'de', 'Wissenschaft · Mathematik'],
];
for (const [subtype, language, wanted] of scenarios) {
  assert.equal(getAutomaticListName(subtype, language), wanted);
}
const original = [
  { name: 'Ksenia', subtype: 'chemicalSymbols', items: [{ value: 'H', mnemonics: ['water sprinkler'] }] },
  { name: 'Test', subtype: 'itSymbols', items: [{ value: '+', mnemonics: ['Pyramide'] }] },
];
const snapshot = JSON.stringify(original);
assert.equal(getAutomaticListName(original[0].subtype, 'de'), 'Wissenschaft · Chemie');
assert.equal(getAutomaticListName(original[1].subtype, 'de'), 'Wissenschaft · IT · Operatoren');
assert.equal(JSON.stringify(original), snapshot, 'Gespeicherte Daten bleiben unveraendert');
console.log('Editor-Titel: Alle Pruefungen bestanden, 0 Fehler.');
