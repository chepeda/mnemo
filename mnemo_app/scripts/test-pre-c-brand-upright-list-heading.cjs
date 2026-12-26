#!/usr/bin/env node
/** Mnemo Vor-C: gemeinsamer Top-Header und nicht-kursive Listenüberschriften. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = filename => fs.readFileSync(path.join(root, filename), 'utf8');
const home = read('src/app/index.tsx');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
const typography = read('src/styles/typography.ts');
let passed=0;
function test(label, fn) { fn(); passed++; console.log(`OK: ${label}`); }
test('Listenüberschrift benutzt gerade Source Serif statt Kursiv-Font', () => {
  assert.match(typography, /listTitle:\s*\{\s*fontFamily:\s*FONT_FACES\.serif\s*,/);
  assert.doesNotMatch(typography, /listTitle:\s*\{\s*fontFamily:\s*FONT_FACES\.serifItalic/);
  assert.match(home, /listName:\s*\{[\s\S]*?\.\.\.typography\.listTitle/);
});
test('Mnemo ist nicht mehr als eigener Titel im Editor', () => {
  assert.doesNotMatch(home, /<Text\s+style=\{styles\.title\}>\s*Mnemo\s*<\/Text>/);
  assert.doesNotMatch(home, /<ListTypeSelector/);
  assert.match(home, /getAutomaticListName\(selectedSubtype, language\)/);
});
test('Modus bleibt links und Mnemo steht separat rechts in derselben oberen Leiste', () => {
  assert.match(drawer, /<View style=\{\[styles\.headerLeft/);
  assert.match(drawer, /<Text numberOfLines=\{compactPhone \? undefined : 1\} style=\{\[styles\.pageTitle, compactPhone && styles\.phoneTitle\]\}>\s*\{pageTitle\}/);
  assert.match(drawer, /<Text numberOfLines=\{1\} style=\{styles\.headerBrand\}>Mnemo<\/Text>/);
  assert.match(drawer, /headerBrandRail:\s*\{[^}]*position:\s*"absolute"/);
});
test('Drawer und Einstellungen behalten bestehende Navigationsstruktur', () => {
  assert.match(drawer, /<View style=\{\[styles\.content, compactPhone && \{ paddingLeft: insets\.left, paddingRight: insets\.right \}\]\}>\{children\}<\/View>/);
  assert.match(drawer, /const pageTitle\s*=\s*compactPhone && \(isMode1 \|\| isTraining\)\s*\?[\s\S]*?:\s*isSettings\s*\?/);
  assert.match(drawer, /<View style=\{styles\.drawerTopRow\}>/);
});
test('Scrollziel bleibt die konkrete Listenüberschrift', () => {
  assert.match(home, /y:\s*Math\.max\(0, editorContentY\.current \+ listTitleOffsetY\.current\)/);
});
test('Geänderte TSX-Dateien sind syntaktisch gültig', () => {
  for (const file of ['src/app/index.tsx','src/components/navigation/MnemoDrawer.tsx']) {
    const ast=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.equal(ast.parseDiagnostics.length,0,file);
  }
});
console.log(`\nVor-C Header & Listentitel: ${passed} Prüfungen bestanden, 0 Fehler.`);
