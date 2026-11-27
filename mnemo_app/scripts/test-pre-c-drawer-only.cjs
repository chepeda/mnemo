/** Mnemo Vor-C: Listenwahl nur im Drawer, Scrollziel bleibt der konkrete Listentitel.
 * Statische Integrationschecks ohne gespeicherte Listen und ohne Netzwerkzugriff.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const home=read('src/app/index.tsx');
const drawer=read('src/components/navigation/MnemoDrawer.tsx');
let passed=0;
function test(label,run){run();passed++;console.log('OK: '+label)}
test('Listentyp inklusive der Unterkategorien vollständig aus dem Editor entfernt',()=>{
  assert.doesNotMatch(home, /ListTypeSelector|NumberSubtypeSelector|LetterSubtypeSelector|ScienceSubtypeSelector|ITSectionSelector|listTypeExpanded/);
});
test('Aktueller Listenname sichtbar und sprachabhängig',()=>{
  assert.match(home,/getAutomaticListName\(selectedSubtype, language\)/);
  assert.ok(home.indexOf('getAutomaticListName') < home.indexOf('<SymbolCategorySelector'));
});
test('Symbol-Typen bleiben separat einklappbar',()=>{
  assert.match(home,/const \[symbolTypesExpanded, setSymbolTypesExpanded\] = useState\(false\)/);
  assert.match(home,/onToggleExpanded=\{\(\) => setSymbolTypesExpanded/);
});
test('Listenwechsel im Drawer nutzt den bestehenden Controller',()=>{
  assert.match(home,/useMode1DrawerNavigation\(\)/);
  assert.match(home,/useMode1Controller\(request\s*\?\?\s*active\)/);
  assert.match(home,/await selectListDestination\(listType, subtype\)/);
  assert.match(drawer,/useMode1DrawerNavigation/);
});
test('Scrollziel ist die aktive Listenüberschrift',()=>{
  assert.match(home,/editorContentY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(home,/listTitleOffsetY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(home,/y: Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\)/);
});
test('Editor, Dialoge und Buttons bleiben eingebunden',()=>{
  for(const tag of ['MnemonicListEditor','ListGenerationControls','SharedMnemonicDialog','Mode1Dialogs']){
    assert.ok(home.includes('<'+tag),tag);
  }
});
test('TSX ist syntaktisch gültig',()=>{
  const ast=ts.createSourceFile('index.tsx',home,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.equal(ast.parseDiagnostics.length,0);
});
console.log(`\nVor-C Drawer-only: ${passed} Prüfungen bestanden, 0 Fehler.`);
