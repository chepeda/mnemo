// Vor-C: testet die Navigation ohne App-Start, gespeicherte Daten oder API-Aufrufe.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
function loadModule(name) {
  const compiled = ts.transpileModule(read(name), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports, require }, { filename: name });
  return module.exports;
}

const { MODE1_DRAWER_TREE, drawerPathForSubtype, drawerPathForMajorRoute } = loadModule('src/config/mode1DrawerTree.ts');
const { translations } = loadModule('src/i18n/translations.ts');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
const editor = read('src/app/index.tsx');
const controller = read('src/hooks/useMode1Controller.ts');
const rootLayout = read('src/app/_layout.tsx');
const checks = [];
function check(name, fn) { fn(); checks.push(name); console.log('OK  ' + name); }
function collect(nodes, pathIds = []) {
  return nodes.flatMap(node => node.children
    ? collect(node.children, [...pathIds, node.id])
    : [{ ...node, path: pathIds }]);
}
const allLeaves = collect(MODE1_DRAWER_TREE);
const leaves = allLeaves.filter(node => node.subtype);
const required = {
  numbers: ['zeroToHundred', 'thousands'],
  letters: ['latinUppercase', 'latinLowercase', 'greekUppercase', 'greekLowercase', 'hebrew', 'hiragana', 'katakana', 'specialCharacters'],
  science: ['mathematicalSymbols', 'physicalSymbols', 'chemicalSymbols', 'itSymbols',
    'codingSyntax', 'bashCommands', 'gitBashCommands', 'pythonFunctions'],
};

check('Major-System als zuschaltbare Hauptkategorie vor Zahlen, Buchstaben, Wissenschaft', () => {
  assert.deepEqual(Array.from(MODE1_DRAWER_TREE, x => x.id), ['major-system', 'numbers', 'letters', 'special-characters', 'science']);
  assert.equal(MODE1_DRAWER_TREE[0].requiresMajorSystem, true);
  assert.deepEqual(Array.from(MODE1_DRAWER_TREE.filter(x => !x.requiresMajorSystem), x => x.id), ['numbers', 'letters', 'special-characters', 'science']);
  assert.match(drawer, /MODE1_DRAWER_TREE\.filter\(node => !node\.requiresMajorSystem \|\| \(settingsLoaded && settings\.majorSystemEnabled\)\)/);
});
check('Major-Zuweisung und Major-Liste sind eigene geschützte Routen', () => {
  assert.equal(allLeaves.length, 20);
  const majorLeaves = allLeaves.filter(x => x.route);
  assert.deepEqual(Array.from(majorLeaves, x => x.route).sort(), ['/major/assignment', '/major/list']);
  for (const leaf of majorLeaves) {
    assert.equal(leaf.subtype, undefined);
    assert.deepEqual(Array.from(drawerPathForMajorRoute(leaf.route)), ['major-system']);
  }
  assert.match(drawer, /if \(node\.route\) \{\s*if \(settingsLoaded && settings\.majorSystemEnabled\) navigateTo\(node\.route\);\s*return;/);
});
check('Alle 18 bestehenden Listen sind exakt einmal erreichbar', () => {
  assert.equal(leaves.length, 18);
  const expected = Object.values(required).flat().sort();
  assert.deepEqual(Array.from(leaves, x => x.subtype).sort(), expected);
});
check('Jedes Blatt bleibt dem richtigen Listentyp zugeordnet', () => {
  for (const [listType, subtypes] of Object.entries(required)) {
    assert.deepEqual(Array.from(leaves.filter(x => x.listType === listType), x => x.subtype).sort(), [...subtypes].sort());
  }
});
check('Mathematik, Physik, Chemie sind direkte Wissenschafts-Unterpunkte', () => {
  for (const subtype of ['mathematicalSymbols', 'physicalSymbols', 'chemicalSymbols']) {
    assert.deepEqual(Array.from(drawerPathForSubtype(subtype)), ['science']);
  }
});
check('IT-Operatoren und Coding-Syntax liegen unter Wissenschaft > IT', () => {
  for (const subtype of ['itSymbols','codingSyntax']) {
    assert.deepEqual(Array.from(drawerPathForSubtype(subtype)), ['science','it']);
  }
});
check('Bash und Git Bash haben die vier richtigen Elternkategorien', () => {
  for (const subtype of ['bashCommands','gitBashCommands']) {
    assert.deepEqual(Array.from(drawerPathForSubtype(subtype)), ['science', 'it', 'it-shells', 'it-bash']);
  }
});
check('Python hat ebenfalls vier korrekte Elternkategorien', () => {
  assert.deepEqual(Array.from(drawerPathForSubtype('pythonFunctions')),
    ['science', 'it', 'it-languages', 'it-python']);
});
check('Latein und Griechisch klappen getrennt auf', () => {
  assert.deepEqual(Array.from(drawerPathForSubtype('latinUppercase')), ['letters', 'latin']);
  assert.deepEqual(Array.from(drawerPathForSubtype('greekLowercase')), ['letters', 'greek']);
});
check('Hebräisch ist direkt unter Buchstaben', () => {
  assert.deepEqual(Array.from(drawerPathForSubtype('hebrew')), ['letters']);
  assert.deepEqual(Array.from(drawerPathForSubtype('specialCharacters')), []);
  for (const script of ['hiragana', 'katakana']) {
    assert.deepEqual(Array.from(drawerPathForSubtype(script)), ['letters', 'japanese']);
  }
});
check('Alle übersetzbaren Zweige sind in DE und EN vorhanden', () => {
  const de = translations.de; const en = translations.en;
  function visit(nodes) { for (const n of nodes) {
    if (n.label.includes('.')) {
      assert.ok(de[n.label], `DE missing ${n.label}`);
      assert.ok(en[n.label], `EN missing ${n.label}`);
    }
    if (n.children) visit(n.children);
  }}
  visit(MODE1_DRAWER_TREE);
});
check('Drawer klappt Zweige auf und öffnet Blätter', () => {
  assert.match(drawer, /isFolder\s*\?\s*onToggle\(node\.id\)\s*:\s*onSelect\(node\)/);
  assert.match(drawer, /navigateTo\("\/", \(\) => requestList\(node\.listType, subtype\)\)/);
});
check('Drawer nutzt auch auf mobilen Geräten ScrollView und Overlay', () => {
  assert.match(drawer, /<ScrollView/);
  assert.match(drawer, /mobileOpen\s*&&/);
  assert.match(drawer, /setMobileOpen\(false\)/);
});
check('Controller führt Direktwahl über Autosave und dieselbe Öffnungsfunktion aus', () => {
  const block = controller.split('async function selectListDestination(')[1].split('async function selectListType(')[0];
  assert.match(block, /await saveBeforeListChange\(\)/);
  assert.match(block, /openListSubtype\(nextType, nextSubtype\)/);
  assert.match(block, /if \(!saved\)/);
});
check('Haupteditor bindet Direktwahl und aktuelle Auswahl an Drawer-Kontext', () => {
  assert.match(editor, /setActiveList\(selectedListType, selectedSubtype\)/);
  assert.match(editor, /await selectListDestination\(listType, subtype\)/);
  assert.match(editor, /navigationReady/);
});
check('Kontext bleibt beim Wechsel zwischen Einstellungen und Editor erhalten', () => {
  assert.match(rootLayout, /<Mode1DrawerNavigationProvider>/);
  assert.match(rootLayout, /<MnemoDrawer>/);
});
console.log(`\nVor-C Drawer: ${checks.length} Prüfungen bestanden, 0 Fehler.`);
