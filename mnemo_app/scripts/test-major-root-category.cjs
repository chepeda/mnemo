// M7.2.6: Major-System steht als eigene, zuschaltbare Hauptkategorie vor Zahlen.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const treeSource = fs.readFileSync(path.join(root, 'src/config/mode1DrawerTree.ts'), 'utf8');
const compiled = ts.transpileModule(treeSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleStub = { exports: {} };
vm.runInNewContext(compiled, { module: moduleStub, exports: moduleStub.exports });
const { MODE1_DRAWER_TREE, drawerPathForMajorRoute, drawerPathForSubtype } = moduleStub.exports;

assert.equal(MODE1_DRAWER_TREE[0].id, 'major-system', 'Major-System muss vor Zahlen stehen');
assert.equal(MODE1_DRAWER_TREE[0].requiresMajorSystem, true);
assert.equal(MODE1_DRAWER_TREE[0].label, 'settings.majorSystem');
assert.equal(MODE1_DRAWER_TREE[1].id, 'numbers');
assert.deepEqual(Array.from(drawerPathForMajorRoute('/major/assignment')), ['major-system']);
assert.deepEqual(Array.from(drawerPathForMajorRoute('/major/list')), ['major-system']);
assert.deepEqual(Array.from(drawerPathForSubtype('zeroToHundred')), ['numbers']);
assert.deepEqual(Array.from(drawerPathForSubtype('thousands')), ['numbers']);
assert.deepEqual(Array.from(MODE1_DRAWER_TREE[0].children, node => node.id), ['major-assignment', 'major-list']);
assert.deepEqual(Array.from(MODE1_DRAWER_TREE[1].children, node => node.id), ['numbers-100', 'numbers-thousands']);

const drawer = fs.readFileSync(path.join(root, 'src/components/navigation/MnemoDrawer.tsx'), 'utf8');
assert.match(drawer, /MODE1_DRAWER_TREE\.filter\(node => !node\.requiresMajorSystem \|\| \(settingsLoaded && settings\.majorSystemEnabled\)\)/,
  'Top-Level-Kategorien muessen bei deaktiviertem Major-System gefiltert werden');
console.log('M7.2.6: Major-System als eigene Hauptkategorie und unveraenderte Routen geprueft.');
