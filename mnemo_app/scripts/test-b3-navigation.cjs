/**
 * Mnemo B3 – prueft die zweisprachige Hauptnavigation.
 * Aufruf im Projektordner: node scripts/test-b3-navigation.cjs
 * Keine App-Daten und kein AsyncStorage werden veraendert.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/components/navigation/MnemoDrawer.tsx'), 'utf8');
const catalog = fs.readFileSync(path.join(root, 'src/i18n/translations.ts'), 'utf8');
const settings = fs.readFileSync(path.join(root, 'src/app/settings.tsx'), 'utf8');
const storage = fs.readFileSync(path.join(root, 'src/context/AppSettingsContext.tsx'), 'utf8');
const output = ts.transpileModule(catalog, {
  fileName: 'translations.ts',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const compiled = { exports: {} };
new Function('module','exports','require',output)(compiled, compiled.exports, () => ({}));
const { translate, translations } = compiled.exports;
let passed = 0;
function check(label, fn) {
  fn();
  console.log('OK ' + label);
  passed++;
}

check('Sprachkatalog hat in DE und EN dieselben Schluessel', () => {
  assert.deepEqual(Object.keys(translations.de).sort(), Object.keys(translations.en).sort());
});
check('Alle Navigationslabels existieren in beiden Sprachen', () => {
  const keys = ['modes','mode1','mode2','mode3','settings','openDrawer','closeDrawer'];
  for (const key of keys) {
    for (const lang of ['de','en']) {
      assert.ok(translate(lang, `navigation.${key}`));
    }
  }
});
check('Korrekte Header-Titel in beiden Sprachen', () => {
  assert.equal(translate('de', 'navigation.settings'), 'Einstellungen');
  assert.equal(translate('en', 'navigation.settings'), 'Settings');
  assert.equal(translate('de', 'navigation.mode1'), 'Modus 1 · Listen-Editor');
  assert.equal(translate('en', 'navigation.mode1'), 'Mode 1 · List Editor');
  assert.equal(translate('de', 'navigation.mode2'), 'Modus 2 · Dreamscapes');
  assert.equal(translate('en', 'navigation.mode2'), 'Mode 2 · Dreamscapes');
  assert.equal(translate('de', 'navigation.mode3'), 'Modus 3 · Training');
  assert.equal(translate('en', 'navigation.mode3'), 'Mode 3 · Training');
});
check('Drawer bezieht die Uebersetzungsfunktion aus dem zentralen Hook', () => {
  assert.match(source, /import\s*\{\s*useI18n\s*\}\s*from/);
  assert.match(source, /const\s*\{\s*t\s*\}\s*=\s*useI18n\(\)/);
  assert.match(storage, /AppSettingsProvider/);
});
check('Alle Menueintraege verwenden Sprachschluessel', () => {
  for (const key of ['modes','mode1','mode2','mode3','settings']) {
    assert.ok(source.includes(`t("navigation.${key}")`), key);
  }
});
check('Der Seitentitel aendert sich mit Sprache und Route', () => {
  assert.match(source, /const pageTitle\s*=\s*compactPhone && \(isMode1 \|\| isTraining\)\s*\?\s*t\(isTraining \? "navigation\.mode3" : "navigation\.mode1"\)\.split\(" · "\)\[0\]\s*:\s*isSettings\s*\?\s*t\("navigation\.settings"\)/);
  assert.match(source, /:\s*t\("navigation.mode1"\);/);
  for (const key of ["aboutMethod", "aboutResearch", "aboutProject"]) {
    assert.ok(source.includes(`t("navigation.${key}")`));
  }
});
check('Oeffnen/Schliessen sind auch barrierefrei uebersetzt', () => {
  assert.match(source, /accessibilityLabel=\{t\("navigation.openDrawer"\)\}/);
  assert.equal((source.match(/accessibilityLabel=\{t\("navigation.closeDrawer"\)\}/g) || []).length, 2);
});
check('Modi 2 und 3 bleiben deaktiviert', () => {
  assert.match(source, /title=\{t\("navigation.mode2"\)\}[^>]*disabled/);
  assert.match(source, /TrainingDrawerNode node=\{trainingDrawerRoot\}/);
});
check('Routen bleiben unveraendert', () => {
  assert.match(source, /navigateTo\("\/"\)/);
  assert.match(source, /navigateTo\("\/settings"\)/);
});
check('Hinweis auf noch nicht uebersetzte Bereiche ist aktuell', () => {
  assert.ok(translate('de','settings.languageRolloutNote').includes('B4–B6'));
  assert.ok(translate('en','settings.languageRolloutNote').includes('B4–B6'));
});
check('B2-Sprachwechsel in Einstellungen bleibt erhalten', () => {
  assert.match(settings, /updateSettings\(\{\s*language:\s*option\.value\s*\}\)/);
});
console.log(`\nB3 bestanden: ${passed} Pruefungen, 0 Fehler.`);
