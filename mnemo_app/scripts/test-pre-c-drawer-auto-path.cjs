/**
 * Vor-C – Drawer-Kategorien nur beim echten Listenwechsel neu auffaechern.
 * Keine App-Daten, kein AsyncStorage und kein API-Aufruf.
 * node scripts/test-pre-c-drawer-auto-path.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const file = 'src/config/mode1DrawerTree.ts';
const compiled = ts.transpileModule(read(file), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleStub = { exports: {} };
vm.runInNewContext(compiled, { module: moduleStub, exports: moduleStub.exports, require }, { filename: file });
const { MODE1_DRAWER_TREE, drawerPathForSubtype, drawerExpandedForSubtype, drawerPathForMajorRoute } = moduleStub.exports;
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
const editor = read('src/app/index.tsx');
const controller = read('src/hooks/useMode1Controller.ts');
const context = read('src/context/Mode1DrawerNavigationContext.tsx');
let count = 0;
function check(name, fn) { fn(); count++; console.log('OK  ' + name); }
function openIds(subtype) {
  return Object.keys(drawerExpandedForSubtype(subtype)).sort();
}
function eqOpen(subtype, expected) {
  assert.deepEqual(openIds(subtype), [...expected].sort());
}
function collectLeaves(nodes) {
  return nodes.flatMap(n => n.children ? collectLeaves(n.children) : [n]);
}

check('Alle 18 Ziel-Listen haben einen eindeutigen Pfad', () => {
  const allLeaves = collectLeaves(MODE1_DRAWER_TREE);
  const leaves = allLeaves.filter(n => n.subtype);
  assert.equal(allLeaves.length, 20);
  assert.equal(leaves.length, 18);
  assert.equal(new Set(leaves.map(n => n.subtype)).size, 18);
  for (const leaf of leaves) {
    const ids = [...drawerPathForSubtype(leaf.subtype)];
    if (leaf.subtype === 'specialCharacters') assert.equal(ids.length, 0);
    else assert.ok(ids.length >= 1, leaf.subtype);
    assert.deepEqual(openIds(leaf.subtype), ids.sort(), leaf.subtype);
  }
});
check('Japanese paths open the same ancestors on selection and initial render', () => {
  for (const script of ['hiragana', 'katakana']) eqOpen(script, ['letters', 'japanese']);
});
check('Zwei Major-Routen sind getrennt von den normalen Listen erreichbar', () => {
  const majorLeaves = collectLeaves(MODE1_DRAWER_TREE).filter(n => n.route);
  assert.deepEqual(Array.from(majorLeaves, n => n.route).sort(), ['/major/assignment', '/major/list']);
  for (const leaf of majorLeaves) {
    assert.equal(leaf.subtype, undefined);
    assert.deepEqual(Array.from(drawerPathForMajorRoute(leaf.route)), ['major-system']);
  }
});
check('Operatoren: nur Wissenschaft und IT sind offen', () => {
  eqOpen('itSymbols', ['science', 'it']);
});
check('Chemie: nur Wissenschaft ist offen, IT geschlossen', () => {
  eqOpen('chemicalSymbols', ['science']);
});
check('Zahlen 0–100: nur Zahlen offen', () => {
  eqOpen('zeroToHundred', ['numbers']);
});
check('Zahlen 1000–20000: nur Zahlen offen', () => {
  eqOpen('thousands', ['numbers']);
});
check('Latein klein: nur Buchstaben und Latein offen', () => {
  eqOpen('latinLowercase', ['letters', 'latin']);
});
check('Griechisch gross: nur Buchstaben und Griechisch offen', () => {
  eqOpen('greekUppercase', ['letters', 'greek']);
});
check('Git Bash: nur Wissenschaft > IT > Shells > Bash offen', () => {
  eqOpen('gitBashCommands', ['science', 'it', 'it-shells', 'it-bash']);
});
check('Python: nur Wissenschaft > IT > Programmiersprachen > Python offen', () => {
  eqOpen('pythonFunctions', ['science', 'it', 'it-languages', 'it-python']);
});
check('Beim Wechsel von Git Bash zu Operatoren verschwinden alle alten Geschwisterzweige', () => {
  const oldState = drawerExpandedForSubtype('gitBashCommands');
  oldState.letters = true;
  oldState.latin = true;
  const next = drawerExpandedForSubtype('itSymbols');
  assert.deepEqual(Object.keys(next).sort(), ['it', 'science']);
  assert.ok(!next['it-shells'] && !next['it-bash'] && !next.letters && !next.latin);
});
check('Beim Wechsel von Python zu Shells bleibt Programmiersprachen geschlossen', () => {
  const next = drawerExpandedForSubtype('bashCommands');
  assert.ok(!next['it-languages'] && !next['it-python']);
  assert.equal(next['it-shells'], true);
});
check('Listenwechsel-Erkennung nutzt Vorher/Nachher und greift nicht beim Drawer-Umschalten', () => {
  assert.match(drawer, /const activeListKey = `\$\{active\.listType\}:\$\{active\.subtype\}`/);
  assert.match(drawer, /selectedDestinationKey = selectedMajorRoute \?\? \(pathname === "\/" \? activeListKey : null\)/);
  assert.match(drawer, /previousSelectionKey = useRef<string \| null>\(selectedDestinationKey\)/);
  assert.match(drawer, /if \(!selectedDestinationKey \|\| previousSelectionKey\.current === selectedDestinationKey\) return/);
  assert.match(drawer, /previousSelectionKey\.current = selectedDestinationKey/);
  assert.match(drawer, /const path = selectedMajorRoute\s*\? drawerPathForMajorRoute\(selectedMajorRoute\)\s*: drawerPathForSubtype\(active\.subtype\)/);
  assert.match(drawer, /setExpanded\(Object\.fromEntries\(path\.map\(id => \[id, true\]\)\)\)/);
  assert.match(drawer, /\}, \[selectedDestinationKey, selectedMajorRoute, active\.subtype\]\)/);
  assert.match(drawer, /setExpanded\(current => \(\{ \.\.\.current, \[id\]: !current\[id\] \}\)\)/);
});
check('Beim ersten Oeffnen wird nur der aktuelle Listenpfad gezeigt', () => {
  assert.match(drawer, /useState<Record<string, boolean>>\(\s*\(\) => drawerExpandedForSubtype\(active\.subtype\)/);
});
check('Manuelle Auffaecherung und Navigieren bleiben getrennt', () => {
  assert.match(drawer, /onPress=\{\(\) => isFolder \? onToggle\(node\.id\) : onSelect\(node\)\}/);
  assert.match(drawer, /navigateTo\("\/", \(\) => requestList\(node\.listType, subtype\)\)/);
  assert.match(editor, /setActiveList\(selectedListType, selectedSubtype\)/);
  assert.match(controller, /await saveBeforeListChange\(\)/);
  assert.match(context, /current\.listType === listType && current\.subtype === subtype/);
});
check('Keine zusaetzliche Speicherung oder Mutation gespeicherter Listen im Drawer', () => {
  assert.doesNotMatch(drawer, /AsyncStorage|saveStoredLists|saveCurrentListSilently/);
  assert.deepEqual(Object.values(drawerExpandedForSubtype('itSymbols')), [true,true]);
});

console.log(`\nVor-C Drawer-Pfad: ${count} Pruefungen bestanden, 0 Fehler.`);
