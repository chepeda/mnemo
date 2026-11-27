/** Mnemo Vor-C: Listentitel-Anker und aufklappbare Symbol-Typen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const editor = read('src/app/index.tsx');
const symbols = read('src/components/mode1/SymbolCategorySelector.tsx');
let count = 0;
function test(name, fn) { fn(); count++; console.log('OK  ' + name); }

test('Listentyp-Auswahl ist nur noch im Drawer', () => {
  assert.doesNotMatch(editor, /listTypeExpanded|<ListTypeSelector/);
});
test('Symbol-Typen sind weiterhin unabhängig klappbar', () => {
  assert.match(editor, /\[symbolTypesExpanded,\s*setSymbolTypesExpanded\]\s*=\s*useState\(false\)/);
  assert.match(editor, /<SymbolCategorySelector\s+expanded=\{symbolTypesExpanded\}/);
  assert.match(editor, /onToggleExpanded=\{\(\) => setSymbolTypesExpanded\(current => !current\)\}/);
});
test('Symbol-Typen lassen sich über die eigene Überschrift umschalten', () => {
  assert.match(symbols, /accessibilityRole="button"/);
  assert.match(symbols, /accessibilityState=\{\{ expanded \}\}/);
  assert.match(symbols, /onPress=\{isHelpMode \? undefined : onToggleExpanded\}/);
  assert.match(symbols, /\{t\("mode1\.symbolTypes"\)\}/);
});
test('Symbol-Typen verwenden einen klaren Chevron-Pfeil', () => {
  assert.match(symbols, /headingChevronExpanded/);
  assert.match(symbols, /rotate: "45deg"/);
  assert.match(symbols, /rotate: "135deg"/);
});
test('Die vier Auswahlfelder werden nur ausgeklappt angezeigt', () => {
  const i = symbols.indexOf('{expanded && (');
  const j = symbols.indexOf('categoryGrid', i);
  assert.ok(i >= 0 && j > i);
  for (const key of ['general','famousPeople','fictionalCharacters','superheroes']) {
    assert.ok(symbols.includes('key: "' + key + '"'),key);
  }
});
test('Vererbung und Kategorien bleiben in der Controllerlogik unverändert', () => {
  assert.match(editor, /enabledCategories=\{\s*enabledCategories\s*\}/);
  assert.match(editor, /onToggle=\{\s*toggleCategory\s*\}/);
});
test('Listenüberschrift besitzt einen eigenen Scrollanker im Editor', () => {
  assert.match(editor, /const editorContentY = useRef\(0\)/);
  assert.match(editor, /const listTitleOffsetY = useRef\(0\)/);
  assert.match(editor, /editorContentY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(editor, /listTitleOffsetY\.current = event\.nativeEvent\.layout\.y/);
  assert.ok(editor.indexOf('editorContentY.current =') < editor.indexOf('style={styles.listHeader}'));
});
test('Button scrollt zum Listentitel, nicht zu Listentyp oder y=0', () => {
  assert.match(editor, /y: Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\),\s*animated: true/);
  assert.doesNotMatch(editor, /y: editorContentY\.current,\s*animated/);
  assert.doesNotMatch(editor, /scrollTo\(\{\s*y: 0/);
});
test('Symbol-Typen und Editor sind syntaktisch gültig', () => {
  for (const [file, content] of [['index.tsx', editor], ['SymbolCategorySelector.tsx',symbols]]) {
    const ast = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    assert.equal(ast.parseDiagnostics.length,0,file);
  }
});
console.log(`\nVor-C Symboltypen/Scrollziel: ${count} Prüfungen bestanden, 0 Fehler.`);
