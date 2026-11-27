/** Sichtbare Lernmethode: Drei-Modi-Leitfaden ohne interaktive Demo oder Kurz-Zusammenfassung. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const page = read('src/components/about/AboutPage.tsx');
const guide = read('src/components/about/LearningMethodGuide.tsx');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
let passed = 0;
function check(label, fn) { fn(); console.log(`OK ${++passed}: ${label}`); }

check('AboutPage ist syntaktisch gueltiges TSX', () => {
  const file = ts.createSourceFile('AboutPage.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.equal(file.parseDiagnostics.length, 0, file.parseDiagnostics.map(x => x.messageText).join('; '));
});
check('Kein Import und keine Einblendung der interaktiven Demo', () => {
  assert(!page.includes('LearningMethodDemo'));
});
check('Keine sichtbare Ueberschrift In a nutshell / Kurz zusammengefasst', () => {
  assert(!page.includes('about.method.roadmapTitle'));
});
check('Die beiden alten Kurzfassungskarten werden nicht mehr auf der Lernmethodenseite angezeigt', () => {
  assert(page.includes('section === "research" && <ResearchEvidence />'));
  assert(!page.includes('section !== "project" && <View style={styles.cards}>'));
});
check('Beide Teile des Drei-Modi-Leitfadens bleiben in richtiger Reihenfolge sichtbar', () => {
  const a = page.indexOf('<LearningMethodGuide part="foundation" />');
  const b = page.indexOf('<LearningMethodGuide part="application" />');
  assert(a > 0 && b > a);
});
check('Alle drei Modi und Zahlenfolgenbeispiel bleiben unveraendert', () => {
  for (const snippet of ['guideMode1Intro','guideMode2Intro','guideMode3Intro','074208 → 07 · 42 · 08']) {
    assert(guide.includes(snippet), `${snippet} fehlt`);
  }
});
check('Forschungs- und Projektseite werden weiter geladen', () => {
  assert(page.includes('section === "research" && <ResearchEvidence />'));
  assert(page.includes('section === "project" && <ProjectOverview />'));
});
check('Navigation und Mnemo-Kopfzeile sind unveraendert im Ausgangscode', () => {
  assert(drawer.includes('left: -drawerOffset, width'));
  for (const name of ['project','method','research']) assert(drawer.includes(`pathname === "/about/${name}"`));
});
console.log(`\n${passed}/${passed} Tests bestanden.`);
