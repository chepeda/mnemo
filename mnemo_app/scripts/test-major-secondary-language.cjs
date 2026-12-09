/** M7.3: optional DE/EN secondary language and preserved per-language MJ data.
 * Run: node scripts/test-major-secondary-language.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function evaluate(file, deps) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const compiled = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const requireMock = (id) => {
    if (!(id in deps)) throw new Error(`Unexpected import: ${id}`);
    return deps[id];
  };
  vm.runInNewContext('(function(require,exports){' + compiled + '\n})', {})(requireMock, exports);
  return exports;
}
const records = new Map();
const storage = { __esModule: true, default: {
  async getItem(key) { return records.get(key) ?? null; },
  async setItem(key, content) { records.set(key, content); },
} };
const settingsStore = evaluate('src/services/settingsStorage.ts', {
  '@react-native-async-storage/async-storage': storage,
});
const majorStore = evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage': storage,
});
const entry = (value, symbol) => ({ value, symbol, reviewed: true, source: 'manual', assignmentRevision: 0 });
(async () => {
  const original = await settingsStore.loadAppSettings();
  assert.equal(original.majorSystemLanguage, 'de');
  assert.equal(original.majorSystemSecondaryLanguage, null, 'old settings default to no secondary');
  await settingsStore.saveAppSettings({ ...original, majorSystemEnabled: true,
    majorSystemLanguage: 'de', majorSystemSecondaryLanguage: 'en' });
  let saved = await settingsStore.loadAppSettings();
  assert.equal(saved.majorSystemSecondaryLanguage, 'en');
  await majorStore.updateMajorList('de', () => ({ 9: entry('9', 'Po') }));
  await majorStore.updateMajorList('en', () => ({ 9: entry('9', 'Bee') }));
  assert.equal((await majorStore.loadMajorList('de'))['9'].symbol, 'Po');
  assert.equal((await majorStore.loadMajorList('en'))['9'].symbol, 'Bee');
  await settingsStore.saveAppSettings({ ...saved, majorSystemSecondaryLanguage: null });
  saved = await settingsStore.loadAppSettings();
  assert.equal(saved.majorSystemSecondaryLanguage, null);
  assert.equal((await majorStore.loadMajorList('en'))['9'].symbol, 'Bee', 'disabling secondary must not delete it');
  await settingsStore.saveAppSettings({ ...saved, language: 'de', majorSystemLanguage: 'en', majorSystemSecondaryLanguage: 'de' });
  saved = await settingsStore.loadAppSettings();
  assert.equal(saved.language, 'de', 'the saved app language is independent of the Major System language');
  assert.equal(saved.majorSystemLanguage, 'en');
  assert.equal(saved.majorSystemSecondaryLanguage, 'de');
  assert.equal((await majorStore.loadMajorList('de'))['9'].symbol, 'Po', 'switching primary must preserve former primary');
  await settingsStore.saveAppSettings({ ...saved, majorSystemLanguage: 'en', majorSystemSecondaryLanguage: 'en' });
  assert.equal((await settingsStore.loadAppSettings()).majorSystemSecondaryLanguage, null,
    'one language cannot be selected twice');
  const screen = fs.readFileSync(path.join(root, 'src/app/major/list.tsx'), 'utf8');
  assert.match(screen, /major\.listFallbackLanguage/, 'show a fallback word language label');
  assert.match(screen, /secondaryLanguage === "en"/, 'default list may use English as fallback language');
  assert.match(screen, /const language = settings.majorSystemLanguage;/, 'primary remains preferred in one combined list');
  const assign = fs.readFileSync(path.join(root, 'src/app/major/assignment.tsx'), 'utf8');
  assert.match(assign, /majorSystemSecondaryLanguage/, 'secondary is configurable in assignment editor');
  console.log('M7.3: optional secondary language, isolated DE/EN storage, and UI checks passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
