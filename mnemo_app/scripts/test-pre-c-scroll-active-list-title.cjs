/** Mnemo: Verhindert Regression des Scrollziels zur falschen Überschrift. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const source = fs.readFileSync(path.resolve(__dirname,'../src/app/index.tsx'), 'utf8');
let passed=0;
function test(name,fn) { fn(); passed++; console.log('OK: '+name); }

test('Ziel ist die aktuelle Listenüberschrift, nicht das Feld Listentyp', () => {
  assert.match(source, /<Text style=\{\[styles\.listName, compactPhone && styles\.phoneTitle\]\}>\s*\{getAutomaticListName\(selectedSubtype, language\)\}/);
  assert.match(source, /style=\{styles\.listHeader\}[\s\S]*?onLayout=\{\(event\) => \{[\s\S]*?listTitleOffsetY\.current/);
});
test('Verschachtelte Koordinaten werden addiert', () => {
  assert.match(source, /editorContentY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(source, /listTitleOffsetY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(source, /y: Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\)/);
});
test('Entfernte Listentyp-Navigation taucht nicht mehr im Editor auf', () => {
  assert.doesNotMatch(source, /listTypeExpanded|<ListTypeSelector/);
});
test('Symbol-Typen bleiben separat einklappbar', () => {
  assert.match(source, /\[symbolTypesExpanded, setSymbolTypesExpanded\] = useState\(false\)/);
  assert.match(source, /<SymbolCategorySelector\s+expanded=\{symbolTypesExpanded\}/);
});
test('Button steht nach dem Editor und scrollt animiert', () => {
  assert.ok(source.indexOf('<MnemonicListEditor') < source.indexOf('styles.backToTopContainer'));
  assert.match(source, /animated: true/);
});
test('TSX-Syntax ist fehlerfrei', () => {
  const ast=ts.createSourceFile('index.tsx', source, ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.equal(ast.parseDiagnostics.length,0);
});
console.log(`\nVor-C Listentitel-Scroll: ${passed} Prüfungen bestanden, 0 Fehler.`);
