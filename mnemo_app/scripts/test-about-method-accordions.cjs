/** Mnemo – drei einzeln klappbare Lernmethoden-Abschnitte. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/components/about/LearningMethodGuide.tsx'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/components/about/AboutPage.tsx'), 'utf8');
const tsx = ts.createSourceFile('LearningMethodGuide.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let passed = 0;
const test = (name, fn) => { fn(); console.log(`OK ${++passed}: ${name}`); };
const accordions = [];
const visit = node => {
  if (ts.isJsxElement(node) && node.openingElement.tagName.getText(tsx) === 'ModeAccordion') accordions.push(node);
  ts.forEachChild(node, visit);
};
visit(tsx);
const prop = (node, name) => {
  const attr = node.openingElement.attributes.properties.find(v => ts.isJsxAttribute(v) && v.name.getText(tsx) === name);
  return attr?.initializer?.text;
};
const openAccordions = accordions.filter(node => prop(node, 'eyebrow'));

// Alle Tests lesen die erzeugte Komponente und ersetzen keinen echten Browser-E2E-Test.
test('TSX laesst sich ohne Parsefehler einlesen', () => {
  assert.equal(tsx.parseDiagnostics.length, 0, tsx.parseDiagnostics.map(x => x.messageText).join('; '));
});
test('Es gibt genau drei Modus-Akkordeons', () => assert.equal(openAccordions.length, 3));
test('Das optionale Major-System verwendet dasselbe Akkordeon innerhalb von Modus 1', () => {
  const nested = accordions.filter(node => !prop(node, 'eyebrow'));
  assert.equal(nested.length, 1);
  assert.equal(prop(nested[0], 'title'), 'about.method.guideMajorTitle');
  assert.equal(nested[0].parent, openAccordions[0]);
});
test('Die Reihenfolge ist Modus 1 – Modus 2 – Modus 3', () => {
  assert.deepEqual(openAccordions.map(n => prop(n, 'eyebrow')), [1, 2, 3].map(n => `about.method.guideMode${n}Eyebrow`));
});
test('Jeder Modus behaelt seinen Titel', () => {
  assert.deepEqual(openAccordions.map(n => prop(n, 'title')), [1, 2, 3].map(n => `about.method.guideMode${n}Title`));
});
test('Jeder Modus behaelt seine farbige Unterzeile', () => {
  assert.deepEqual(openAccordions.map(n => prop(n, 'tagline')), [1, 2, 3].map(n => `about.method.guideMode${n}Tagline`));
});
test('Die Kopfzeile ist unabhaengig von expanded immer sichtbar', () => {
  const start = source.indexOf('function ModeAccordion');
  const end = source.indexOf('/** Inhaltliche Erklaerung', start);
  const body = source.slice(start, end);
  assert(body.indexOf('<Pressable') < body.indexOf('{expanded &&'));
  for (const key of ['t(eyebrow)', 't(title)', 't(tagline)']) assert(body.includes(key), key);
  assert(body.includes('{expanded && <View style={styles.modeContent}>{children}</View>}'));
});
test('Alle drei Modus-Bereiche starten einzeln eingeklappt', () => {
  assert.match(source, /function ModeAccordion[\s\S]*?const \[expanded, setExpanded\] = useState\(false\)/);
  assert(!/AsyncStorage|localStorage|loadState\(/.test(source));
});
test('Antippen der Ueberschrift oeffnet oder schliesst den jeweiligen Modus', () => {
  assert(source.includes('onPress={() => setExpanded(value => !value)}'));
  assert(source.includes('accessibilityRole="button"'));
  assert(source.includes('accessibilityState={{ expanded }}'));
});
test('Offen und geschlossen sind durch Pfeil unterscheidbar', () => {
  assert(source.includes('{expanded ? "▴" : "▾"}'));
});
test('Die Beispiele bleiben in ihren eigenen Modus-Bereichen', () => {
  for (let i = 1; i <= 3; i++) assert(openAccordions[i - 1].getText(tsx).includes(`guideMode${i}Intro`));
  assert(openAccordions[0].getText(tsx).includes('07 →'));
  assert(openAccordions[2].getText(tsx).includes('DREAMSCAPE_CONCEPTS'));
  assert(openAccordions[1].getText(tsx).includes('074208 → 07 · 42 · 08'));
});
test('Die vorgeschaltete Drei-Schritte-Uebersicht bleibt immer sichtbar', () => {
  assert(source.includes('STAGES.map'));
  assert(source.indexOf('STAGES.map') < source.indexOf('<ModeAccordion'));
});
test('Keine interaktive Demo und keine In-a-nutshell-Karten sichtbar', () => {
  assert(!page.includes('LearningMethodDemo'));
  assert(!page.includes('about.method.roadmapTitle'));
});
test('Alle vier Farbdesigns werden ueber die Theme-Palette unterstuetzt', () => {
  assert(source.includes('useThemePalette()'));
  for (const color of ['palette.textMuted', 'palette.text', 'palette.accent']) assert(source.includes(color));
  assert(!/#[a-f\d]{3,8}\b/i.test(source));
});
test('Die bestehende Zwei-Komponenten-Einbindung bleibt gleich', () => {
  assert(page.includes('<LearningMethodGuide part="foundation" />'));
  assert(page.includes('<LearningMethodGuide part="application" />'));
});
console.log(`\n${passed}/${passed} Akkordeon-Pruefungen bestanden.`);
