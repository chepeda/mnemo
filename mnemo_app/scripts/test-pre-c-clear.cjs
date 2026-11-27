/**
 * Mnemo Vor-C: Test des Leeren-Dialogs im Controller ohne Browser/Expo/API.
 * Ausfuehren mit: node scripts/test-pre-c-clear.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const controllerText = read('src/hooks/useMode1Controller.ts');
const dialogsText = read('src/components/mode1/Mode1Dialogs.tsx');
const editorText = read('src/app/index.tsx');
const controlsText = read('src/components/mode1/ListGenerationControls.tsx');
let passed = 0;
function check(name, action) {
  action();
  passed++;
  console.log('OK ' + name);
}

const hookState = [];
const hookRefs = [];
let stateIndex = 0;
let refIndex = 0;
const fakeReact = {
  useState(initial) {
    const index = stateIndex++;
    if (!(index in hookState)) hookState[index] = typeof initial === 'function' ? initial() : initial;
    return [hookState[index], next => {
      hookState[index] = typeof next === 'function' ? next(hookState[index]) : next;
    }];
  },
  useRef(initial) {
    const index = refIndex++;
    if (!(index in hookRefs)) hookRefs[index] = { current: initial };
    return hookRefs[index];
  },
  useEffect() {},
  useCallback(fn) { return fn; },
  useMemo(fn) { return fn(); },
};
const fallback = new Proxy({}, { get: () => () => undefined });
function fakeRequire(name) {
  if (name === 'react') return fakeReact;
  if (name === 'react-native') return { Alert: { alert() { throw new Error('Native alert must not be used for Clear'); } }, AppState: { addEventListener() { return { remove() {} }; } } };
  if (name.includes('AppSettingsContext')) return { useAppSettings: () => ({ settings: { inheritanceMode: 'custom', language: 'de' }, isLoaded: true }) };
  if (name.endsWith('/i18n')) return { useI18n: () => ({ t: key => key }) };
  if (name.includes('mode1ListHelpers')) return { itemHasMnemonic: item => item.mnemonics.some(m => m.trim().length > 0) };
  if (name.includes('listName')) return { getAutomaticListName: () => 'Testliste' };
  return fallback;
}
const moduleObj = { exports: {} };
vm.runInNewContext(ts.transpileModule(controllerText, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: moduleObj, exports: moduleObj.exports, require: fakeRequire }, { filename: 'useMode1Controller.ts' });
function renderController() {
  stateIndex = 0;
  refIndex = 0;
  return moduleObj.exports.useMode1Controller({ listType: 'science', subtype: 'chemicalSymbols' });
}
function snapshot() {
  const c = renderController();
  return { items: JSON.parse(JSON.stringify(c.items)), selectedSubtype: c.selectedSubtype, selectedListType: c.selectedListType };
}
const example = [
  { id: 'chem:H', value: 'H', meaning: 'Wasserstoff', mnemonics: ['Wassersprinkler', 'Hai'], sharedInheritanceEnabled: true },
  { id: 'chem:He', value: 'He', meaning: 'Helium', mnemonics: ['Helikopter'], sharedInheritanceEnabled: false },
];
let c = renderController();
c.setItems(example);
c.setSymbolHistory({ H: ['Wassersprinkler'], He: ['Helikopter'] });
c = renderController();
check('Leeren oeffnet erst einen Bestaetigungsdialog', () => {
  c.clearCurrentList();
  c = renderController();
  assert.equal(c.clearDialogVisible, true);
  assert.equal(c.items[0].mnemonics[0], 'Wassersprinkler');
});
check('Abbrechen veraendert keine Eintraege', () => {
  const before = snapshot();
  c.cancelClearCurrentList();
  c = renderController();
  assert.equal(c.clearDialogVisible, false);
  assert.deepEqual(snapshot(), before);
});
check('Bestaetigen leert alle Merksymbole nur in der aktiven Liste', () => {
  c.clearCurrentList();
  c = renderController();
  c.confirmClearCurrentList();
  c = renderController();
  assert.equal(c.clearDialogVisible, false);
  assert.deepEqual(Array.from(c.items, item => Array.from(item.mnemonics)), [[''], ['']]);
  assert.equal(c.items[0].meaning, 'Wasserstoff');
  assert.equal(c.items[0].sharedInheritanceEnabled, true);
  assert.equal(c.items[1].sharedInheritanceEnabled, false);
  assert.equal(c.selectedListType, 'science');
  assert.equal(c.selectedSubtype, 'chemicalSymbols');
  assert.equal(c.hasUnsavedChanges, true);
  assert.equal(Object.keys(c.symbolHistory).length, 0);
});
check('Bei leerer Liste erscheint kein Dialog', () => {
  c.clearCurrentList();
  c = renderController();
  assert.equal(c.clearDialogVisible, false);
});
check('Der Controller nutzt fuer Leeren kein Web-inkompatibles Alert.alert', () => {
  const section = controllerText.split('  function clearCurrentList() {')[1].split('  function hasAssignedMnemonics() {')[0];
  assert.doesNotMatch(section, /Alert\.alert\s*\(/);
  assert.match(section, /setClearDialogVisible\(true\)/);
});
check('Der neue Modal bestaetigt oder verwirft mit vorhandenen Uebersetzungen', () => {
  assert.match(dialogsText, /visible=\{clearDialogVisible\}/);
  assert.match(dialogsText, /t\("mode1\.clearConfirmTitle"\)/);
  assert.match(dialogsText, /t\("mode1\.clearConfirmBody"\)/);
  assert.match(dialogsText, /onPress=\{onClearNo\}/);
  assert.match(dialogsText, /onPress=\{onClearYes\}/);
});
check('Der Editor verbindet Dialog mit dem Controller', () => {
  assert.match(editorText, /clearDialogVisible=\{clearDialogVisible\}/);
  assert.match(editorText, /onClearNo=\{cancelClearCurrentList\}/);
  assert.match(editorText, /onClearYes=\{confirmClearCurrentList\}/);
});
check('Leeren ist deaktiviert wenn es keine Merksymbole gibt', () => {
  assert.match(controlsText, /disabled=\{isHelpMode \|\| loading \|\| !hasAssignedMnemonics\}/);
});
console.log(`\nVor-C Clear: ${passed} Pruefungen bestanden, 0 Fehler.`);
