// Tests des Vor-C-Fixes ohne Expo-Start, gespeicherte Listen oder KI-Anfragen.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const editor = read('src/app/index.tsx');
const controller = read('src/hooks/useMode1Controller.ts');
const context = read('src/context/Mode1DrawerNavigationContext.tsx');
const rootLayout = read('src/app/_layout.tsx');
let passed = 0;
function check(title, fn) {
  fn();
  console.log(`OK  ${title}`);
  passed++;
}

// Den Controller rendern wir isoliert mit Hook-Stubs, um die Initialauswahl
// unabhängig vom React-Navigation-Lebenszyklus zu kontrollieren.
const capturedState = [];
const fakeReact = {
  useState(initial) {
    const value = typeof initial === 'function' ? initial() : initial;
    capturedState.push(value);
    return [value, () => {}];
  },
  useRef(initial) { return { current: initial }; },
  useEffect() {},
  useCallback(fn) { return fn; },
  useMemo(fn) { return fn(); },
};
const fallback = new Proxy({}, { get: () => () => undefined });
function fakeRequire(name) {
  if (name === 'react') return fakeReact;
  if (name === 'react-native') return { Alert: { alert() {} }, AppState: { addEventListener() { return { remove() {} }; } } };
  if (name.includes('/i18n')) return { useI18n: () => ({ t: key => key }) };
  if (name.includes('AppSettingsContext')) return { useAppSettings: () => ({ settings: { inheritanceMode: 'custom', language: 'de' }, isLoaded: false }) };
  if (name.includes('listName')) return { getAutomaticListName: subtype => `AUTO:${subtype}` };
  return fallback;
}
const moduleObj = { exports: {} };
vm.runInNewContext(ts.transpileModule(controller, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: moduleObj, exports: moduleObj.exports, require: fakeRequire }, {
  filename: 'useMode1Controller.ts',
});
const useController = moduleObj.exports.useMode1Controller;
function getInitialSelection(destination) {
  capturedState.length = 0;
  return useController(destination);
}

check('Erster App-Start bleibt wie zuvor auf Zahlen 0–100', () => {
  const c = getInitialSelection();
  assert.equal(c.selectedListType, 'numbers');
  assert.equal(c.selectedSubtype, 'zeroToHundred');
});
check('Rückkehr zu Chemie öffnet wieder Chemie', () => {
  const c = getInitialSelection({listType: 'science', subtype: 'chemicalSymbols'});
  assert.equal(c.selectedListType, 'science');
  assert.equal(c.selectedSubtype, 'chemicalSymbols');
});
check('Rückkehr zu IT → Git Bash erhält auch den IT-Bereich', () => {
  const c = getInitialSelection({listType: 'science', subtype: 'gitBashCommands'});
  assert.equal(c.selectedSubtype, 'gitBashCommands');
  assert.equal(c.selectedITSection, 'shells');
});
check('Rückkehr zu IT → Python erhält den Bereich Programmiersprachen', () => {
  const c = getInitialSelection({listType: 'science', subtype: 'pythonFunctions'});
  assert.equal(c.selectedSubtype, 'pythonFunctions');
  assert.equal(c.selectedITSection, 'languages');
});
check('Rückkehr zu Buchstaben → Griechisch funktioniert', () => {
  const c = getInitialSelection({listType: 'letters', subtype: 'greekLowercase'});
  assert.equal(c.selectedListType, 'letters');
  assert.equal(c.selectedSubtype, 'greekLowercase');
});
check('Alle 16 vorhandenen Listen können als Startauswahl wiederhergestellt werden', () => {
  const map = {
    numbers: ['zeroToHundred', 'thousands'],
    letters: ['latinUppercase','latinLowercase','greekUppercase','greekLowercase','hebrew', 'specialCharacters'],
    science: ['mathematicalSymbols','physicalSymbols','chemicalSymbols','itSymbols','codingSyntax','bashCommands','gitBashCommands','pythonFunctions'],
  };
  for (const [listType, subtypes] of Object.entries(map)) {
    for (const subtype of subtypes) {
      const c = getInitialSelection({listType, subtype});
      assert.equal(c.selectedListType, listType);
      assert.equal(c.selectedSubtype, subtype);
    }
  }
});
check('Editor erhält die gespeicherte Auswahl aus dem gemeinsamen Drawer-Kontext', () => {
  assert.match(editor, /\{\s*active,\s*request,\s*setActiveList,\s*finishRequest\s*\}\s*=\s*useMode1DrawerNavigation\(\)/);
  assert.match(editor, /useMode1Controller\(request\s*\?\?\s*active\)/);
});
check('Die aktive Auswahl wird weiterhin bei Listenwechsel aktualisiert', () => {
  assert.match(editor, /setActiveList\(selectedListType, selectedSubtype\)/);
  assert.match(editor, /await selectListDestination\(listType, subtype\)/);
});
check('Bei erneutem Öffnen wird eine gespeicherte Liste durch vorhandene Ladefunktion geöffnet', () => {
  assert.match(controller, /openListSubtype\(\s*selectedListType,\s*selectedSubtype\s*\)/);
  assert.match(controller, /const savedList\s*=\s*savedLists\.find\(/);
});
check('Drawer-Kontext bleibt oberhalb der Seiten-Navigation erhalten', () => {
  assert.ok(rootLayout.indexOf('<Mode1DrawerNavigationProvider>') < rootLayout.indexOf('<Stack '));
  assert.match(context, /const \[active, setActive\] = useState<ListDestination>/);
});
check('Editor bietet keinen zweiten Listentyp-Wähler', () => {
  assert.doesNotMatch(editor, /listTypeExpanded|<ListTypeSelector/);
});
console.log(`\nVor-C zuletzt geoeffnete Liste: ${passed} Pruefungen bestanden, 0 Fehler.`);
