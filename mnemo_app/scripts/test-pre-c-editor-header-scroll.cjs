/** Mnemo Vor-C: prueft die kompakte Kopfzeile und Scrollziel aktiver Listenname. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const project = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(project, 'src/app/index.tsx'), 'utf8');
const drawer = fs.readFileSync(path.join(project, 'src/components/navigation/MnemoDrawer.tsx'), 'utf8');
let count = 0;
function check(label, body) { body(); count++; console.log('OK: ' + label); }

check('Mnemo und Seitentitel bleiben oben, unabhängig ausgerichtet', () => {
  assert.match(drawer, /<View style=\{\[styles\.headerLeft/);
  assert.match(drawer, /<Text numberOfLines=\{compactPhone \? undefined : 1\} style=\{\[styles\.pageTitle, compactPhone && styles\.phoneTitle\]\}>[\s\S]*?\{pageTitle\}[\s\S]*?<\/Text>/);
  assert.match(drawer, /<Text numberOfLines=\{1\} style=\{styles\.headerBrand\}>Mnemo<\/Text>/);
  assert.doesNotMatch(home, /<Text style=\{styles\.title\}>\s*Mnemo\s*<\/Text>/);
});
check('Unnoetige Editor-Kopfzeile bleibt entfernt', () => {
  assert.doesNotMatch(home, /<Text style=\{styles\.heading\}>/);
  assert.doesNotMatch(home, /<Text style=\{styles\.description\}>/);
  assert.doesNotMatch(home, /<ListTypeSelector/);
});
check('Listentyp-Auswahl ist im Haupteditor entfernt', () => {
  assert.doesNotMatch(home, /listTypeExpanded|<ListTypeSelector|<NumberSubtypeSelector|<LetterSubtypeSelector|<ScienceSubtypeSelector|<ITSectionSelector/);
});
check('Listenüberschrift bleibt von Sprache und Listentyp abhängig', () => {
  assert.match(home, /getAutomaticListName\(selectedSubtype, language\)/);
  assert.match(home, /style=\{styles\.listHeader\}/);
});
check('Positionen des Editor-Inhalts und des Listentitels werden gemessen', () => {
  assert.match(home, /const editorContentY = useRef\(0\)/);
  assert.match(home, /const listTitleOffsetY = useRef\(0\)/);
  assert.match(home, /editorContentY\.current = event\.nativeEvent\.layout\.y/);
  assert.match(home, /style=\{styles\.listHeader\}[\s\S]*?onLayout=\{\(event\) => \{[\s\S]*?listTitleOffsetY\.current = event\.nativeEvent\.layout\.y/);
});
check('Nach-oben-Button scrollt zur konkreten Listenüberschrift', () => {
  assert.match(home, /scrollTo\(\{[\s\S]*?y: Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\),\s*animated: true/);
  assert.doesNotMatch(home, /y: editorContentY\.current,\s*animated/);
  assert.doesNotMatch(home, /scrollTo\(\{\s*y: 0/);
});
check('Scroll-Button ist weiterhin unterhalb des Listeneditors', () => {
  assert.ok(home.indexOf('<MnemonicListEditor') >= 0);
  assert.ok(home.indexOf('<MnemonicListEditor') < home.indexOf('style={styles.backToTopContainer}'));
});
check('TSX-Syntax ist gueltig', () => {
  const ast = ts.createSourceFile('index.tsx', home, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.equal(ast.parseDiagnostics.length, 0);
});
console.log(`\nVor-C kompakte Kopfzeile & Scrollziel: ${count} Pruefungen bestanden, 0 Fehler.`);
