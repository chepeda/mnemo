/** Mnemo Vor-C: statischer Funktions-/Integrationscheck des Zurueck-nach-oben-Buttons. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'src/app/index.tsx'), 'utf8');
const dictionary = fs.readFileSync(path.join(root, 'src/i18n/translations.ts'), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('OK: ' + name); }

test('Button sitzt unterhalb der Symbolliste', () => {
  assert(index.indexOf('<MnemonicListEditor') >= 0);
  assert(index.indexOf('<MnemonicListEditor') < index.indexOf('style={styles.backToTopContainer}'));
});
test('Button wird nur bei einer existierenden Liste dargestellt', () => {
  assert.match(index, /\{items\.length > 0 && \(\s*<View style=\{styles\.backToTopContainer\}>/);
});
test('Button bleibt innerhalb der ScrollView und ist per ref verbunden', () => {
  assert.match(index, /useRef<ScrollViewInstance>\(null\)/);
  assert.match(index, /<ScrollView\s+ref=\{scrollViewRef\}/);
  assert(index.indexOf('style={styles.backToTopContainer}') < index.lastIndexOf('</ScrollView>'));
});
test('Klick scrollt animiert zum konkreten Listentitel', () => {
  assert.match(index, /const editorContentY = useRef\(0\)/);
  assert.match(index, /const listTitleOffsetY = useRef\(0\)/);
  assert.match(index, /editorContentY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(index, /listTitleOffsetY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(index, /scrollViewRef\.current\?\.scrollTo\(\{[\s\S]*?y: Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\),\s*animated: true/);
  assert.doesNotMatch(index, /scrollTo\(\{\s*y: 0/);
});
test('Mittig und dezent gestaltet', () => {
  assert.match(index, /backToTopContainer:\s*\{\s*alignItems: "center"/);
  assert.match(index, /backToTopButton:\s*\{[\s\S]*?borderRadius: 24/);
});
test('Beschriftung und Accessibility deutsch/englisch', () => {
  assert.match(dictionary, /"mode1\.backToTop": "Nach oben"/);
  assert.match(dictionary, /"mode1\.backToTop": "Back to top"/);
  assert.match(index, /accessibilityRole="button"/);
  assert.match(index, /accessibilityLabel=\{t\("mode1\.backToTop"\)\}/);
});
test('TSX ist syntaktisch valide', () => {
  const source = ts.createSourceFile('index.tsx', index, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.equal(source.parseDiagnostics.length, 0);
});
console.log(`\nVor-C Nach oben: ${passed} Pruefungen bestanden, 0 Fehler.`);
