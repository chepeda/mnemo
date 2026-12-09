/** Drei-Modi-Leitfaden: Quelltext-, Uebersetzungs- und Sicherheitspruefungen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const guide = read('src/components/about/LearningMethodGuide.tsx');
const page = read('src/components/about/AboutPage.tsx');
const demo = read('src/components/about/LearningMethodDemo.tsx');
const translations = read('src/i18n/translations.ts');
let count = 0;
function test(title, action) { action(); console.log(`OK ${++count}: ${title}`); }
function getCatalog(name) {
  const ast = ts.createSourceFile('translations.ts', translations, ts.ScriptTarget.Latest, true);
  let result;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) {
      let value = node.initializer;
      while (ts.isAsExpression(value) || ts.isSatisfiesExpression(value)) value = value.expression;
      assert(ts.isObjectLiteralExpression(value));
      result = new Map();
      for (const prop of value.properties) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const key = prop.name.text;
        assert(!result.has(key), `Doppelter Uebersetzungsschluessel: ${key}`);
        result.set(key, prop.initializer.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  assert(result, `${name} missing`);
  return result;
}
const de = getCatalog('de'); const en = getCatalog('en');
const keys = [...new Set([...guide.matchAll(/"(about\.method\.[\w]+)"/g)].map(m => m[1]))];
const methodCopy = require('./about-method-copy.json');

test('Major-System-Texte stimmen in beiden Sprachkatalogen mit der Skriptvorlage überein', () => {
  const majorKeys = keys.filter(key => key.startsWith('about.method.guideMajor'));
  assert(majorKeys.length > 0);
  for (const [language, catalog] of [['de', de], ['en', en]]) {
    for (const key of [...majorKeys, 'about.method.guideMode1Conclusion']) {
      assert(catalog.get(key)?.trim(), `${language}: ${key}`);
      assert.equal(catalog.get(key), methodCopy[language][key]);
    }
  }
});

test('Leitfaden wird ohne Demo in zwei aufeinanderfolgenden Teilen angezeigt', () => {
  assert(page.includes('import LearningMethodGuide from "./LearningMethodGuide"'));
  const a=page.indexOf('<LearningMethodGuide part="foundation" />');
  const b=page.indexOf('<LearningMethodGuide part="application" />');
  assert(a>=0 && b>a);
  assert(!page.includes('<LearningMethodDemo />'));
});
test('Aufbau: Kodieren, Verknuepfen, Abrufen', () => {
  for(const key of ['guideEncode','guideConnect','guideRecall']) {
    assert(guide.includes(`about.method.${key}`));
    assert(de.has(`about.method.${key}`));assert(en.has(`about.method.${key}`));
  }
  assert(guide.includes('STAGES.map'));
});
test('Modus 1 behandelt Paired-Associate, visuelle Kodierung und feste Anker', () => {
  for(const key of ['guidePairsTitle','guideVisualTitle','guidePegTitle']) assert(guide.includes(`about.method.${key}`));
  assert(guide.includes('ASSOCIATION_CONCEPTS'));
});
test('Beispiel nutzt 07, 42 und 08 mit fester Reihenfolge', () => {
  const group=guide.indexOf('07 →');
  assert(group>0);
  assert(guide.indexOf('42 →',group)>group);
  assert(guide.indexOf('08 →',group)>guide.indexOf('42 →',group));
  assert(de.get('about.method.guideExampleSegmentBody').includes('07 · 42 · 08'));
  assert(en.get('about.method.guideExampleSegmentBody').includes('07 · 42 · 08'));
});
test('Modus 3 unterscheidet Loci-Methode und Linking-Methode', () => {
  assert(guide.includes('DREAMSCAPE_CONCEPTS'));
  assert.match(de.get('about.method.guideLociBody'),/klassischen Loci-Methode/);
  assert.match(en.get('about.method.guideLinkingBody'),/narrative/);
});
test('Modus 3 ist nicht faelschlich als bereits verfuegbar beschrieben', () => {
  assert.match(de.get('about.method.guideMode3Eyebrow'),/MODUS 3 · DREAMSCAPES · GEPLANT/);
  assert.match(en.get('about.method.guideMode3Eyebrow'),/MODE 3 · DREAMSCAPES · PLANNED/);
});
test('Modus 2 nennt Active Recall und Spaced Repetition', () => {
  assert(guide.includes('TRAINING_CONCEPTS'));
  assert.match(en.get('about.method.guideActiveTitle'),/Active recall/);
  assert.match(de.get('about.method.guideSpacedTitle'),/Spaced Repetition/);
  assert.match(de.get('about.method.guideMode2Eyebrow'),/MODUS 2 · TRAINING · GEPLANT/);
  assert.match(en.get('about.method.guideMode2Eyebrow'),/MODE 2 · TRAINING · PLANNED/);
  for (const [catalog, prefix] of [[de, 'Modus'], [en, 'Mode']]) {
    assert.equal(catalog.get('navigation.mode2'), `${prefix} 2 · Training`);
    assert.equal(catalog.get('navigation.mode3'), `${prefix} 3 · Dreamscapes`);
  }
});
test('Die Lernschritte Segmentierung, Bilder, Story und Abruf sind einzeln dargestellt', () => {
  assert(guide.includes('EXAMPLE_STEPS.map'));
  for(const x of ['Segment','Recode','Story','Test']) assert(guide.includes(`guideExample${x}Title`));
});
test('Chunking wird von der reinen Segmentierung unterschieden', () => {
  assert.match(de.get('about.method.guideChunkingNote'),/noch kein Chunking/);
  assert.match(en.get('about.method.guideChunkingNote'),/not automatically chunking/);
});
test('Die Wirkung der App wird nicht als wissenschaftlich bewiesen dargestellt', () => {
  assert.match(de.get('about.method.guideEvidenceNote'),/noch kein wissenschaftlich belegter Wirksamkeitsnachweis/);
  assert.match(en.get('about.method.guideEvidenceNote'),/does not establish the effectiveness/);
});
test('Alle neuen Texte sind sowohl auf Deutsch als auch Englisch vorhanden', () => {
  assert(keys.length >= 52);
  for(const key of keys) {
    assert(de.get(key)?.trim(),`Fehlend DE ${key}`);
    assert(en.get(key)?.trim(),`Fehlend EN ${key}`);
  }
  assert.equal(de.size,en.size);
});
test('Die Demo bleibt als nicht verwendete Quelldatei erhalten', () => {
  assert(demo.includes('CORRECT_ANSWER = 7'));
  assert(demo.includes('disabled={isHelpMode}'));
  assert(!page.includes('LearningMethodDemo'));
  assert(!page.includes('about.method.roadmapTitle'));
  assert(page.includes('section === "research" && <ResearchEvidence />'));
});
test('Darstellung verwendet Theme-Palette und ist auf schmale Fenster vorbereitet', () => {
  assert(guide.includes('useThemePalette()'));
  assert(guide.includes('width < 520'));
  for(const prop of ['palette.card','palette.panel','palette.text','palette.textMuted','palette.action','palette.actionText']) assert(guide.includes(prop));
  assert(!/#[a-f\d]{3,8}\b/i.test(guide));
});
test('Leitfaden enthaelt weder Datenspeicherung noch API-Aufrufe', () => {
  assert(!/fetch\(|AsyncStorage|saveList|loadList|mnemonicApi|updateSettings|axios\./.test(guide));
});
test('Die anderen beiden Ueber-Mnemo-Seiten bleiben eingebunden', () => {
  assert(page.includes('section === "research" && <ResearchEvidence />'));
  assert(page.includes('section === "project" && <ProjectOverview />'));
});
console.log(`\n${count}/${count} Tests zum Drei-Modi-Leitfaden bestanden.`);
