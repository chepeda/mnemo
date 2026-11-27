// Aktualisiert: Der ehemals einklappbare Listentyp wurde vor v1.0.0 vollständig entfernt.
// Dieses Skript bleibt für bestehende Testabläufe erhalten.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const editor = read('src/app/index.tsx');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('OK: ' + name); }

test('Listentyp-Bereich erscheint nicht mehr im Haupteditor', () => {
  assert.doesNotMatch(editor, /<ListTypeSelector|listTypeExpanded|setListTypeExpanded/);
});
test('Auch Unterkategorien-Wähler aus dem Haupteditor entfernt', () => {
  assert.doesNotMatch(editor, /<NumberSubtypeSelector|<LetterSubtypeSelector|<ScienceSubtypeSelector|<ITSectionSelector/);
});
test('Listenwechsel erfolgt weiterhin über denselben Controller und den Drawer', () => {
  assert.match(editor, /useMode1Controller\(request\s*\?\?\s*active\)/);
  assert.match(editor, /await selectListDestination\(listType, subtype\)/);
  assert.match(drawer, /useMode1DrawerNavigation/);
});
test('Aktiver Listenname bleibt über Symbol-Typen sichtbar', () => {
  assert.ok(editor.indexOf('getAutomaticListName(selectedSubtype, language)') < editor.indexOf('<SymbolCategorySelector'));
});
test('Symbol-Typen bleiben bedienbar und einklappbar', () => {
  assert.match(editor, /symbolTypesExpanded/);
  assert.match(editor, /onToggleExpanded=\{\(\) => setSymbolTypesExpanded/);
});
console.log(`\nVor-C Drawer als einzige Listennavigation: ${passed} Prüfungen bestanden, 0 Fehler.`);
