/** Tests für die nicht-numerierte, modusübergreifende Lernmethoden-Übersicht. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p), 'utf8');
const guide = read('src/components/about/LearningMethodGuide.tsx');
const translations = read('src/i18n/translations.ts');
const drawer = read('src/components/navigation/MnemoDrawer.tsx');
const source = ts.createSourceFile('translations.ts', translations, ts.ScriptTarget.Latest, true);
const copy = {};
const visit = node => {
  if (ts.isVariableDeclaration(node) && ['de','en'].includes(node.name.getText(source))) {
    const language=node.name.getText(source);
    let obj=node.initializer;
    while (ts.isAsExpression(obj)||ts.isSatisfiesExpression(obj)) obj=obj.expression;
    copy[language] = new Map(obj.properties.filter(ts.isPropertyAssignment).map(p=>[p.name.text, p.initializer.text]));
  }
  ts.forEachChild(node,visit);
};
visit(source);
let ok=0;
function test(title, fn) { fn(); console.log(`OK ${++ok}: ${title}`); }
test('TSX hat keine Syntaxfehler',()=>{
  const ast=ts.createSourceFile('LearningMethodGuide.tsx',guide,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.equal(ast.parseDiagnostics.length,0);
});
test('Drei gleichrangige Prinzipien Encode / Connect / Recall',()=>{
  assert.equal((guide.match(/\{ title: "about\.method\.guide(?:Encode|Connect|Recall)"/g)||[]).length,3);
  assert(guide.includes('STAGES.map'));
});
test('Keine 01/02/03 auf den Prinzipien-Karten',()=>{
  assert(!guide.includes('stage.number'));
  assert(!guide.includes('stageNumber:'));
  assert(!/\{ number: "0[123]", title: "about\.method\.guide/.test(guide));
  assert(guide.includes('key={stage.title}'));
});
test('Keine abschließende Three-modes-one-flexible-system-Karte',()=>{
  assert(!guide.includes('guideSummaryTitle'));
  assert(!guide.includes('guideSummaryBody'));
  assert(!guide.includes('guideEvidenceNote'));
  assert(!guide.includes('styles.summary'));
});
test('Der Grundlagenabschnitt vermeidet eine Eins-zu-eins-Zuordnung',()=>{
  assert.match(copy.de.get('about.method.guideFoundation'),/überschneiden sich diese Techniken/);
  assert.match(copy.en.get('about.method.guideFoundation'),/these techniques overlap/);
});
test('Modus 3 baut ausdrücklich auf Modus 1 auf',()=>{
  assert.match(copy.de.get('about.method.guideMode3Contrast'),/bauen darauf auf/);
  assert.match(copy.en.get('about.method.guideMode3Contrast'),/build on them/);
});
test('Die drei Prinzipien sind mit kurzen DE- und EN-Beschreibungen versehen',()=>{
  for(const lang of ['de','en']) for(const key of ['guideEncodeDesc','guideConnectDesc','guideRecallDesc']) {
    assert(copy[lang].get(`about.method.${key}`)?.length>20,`${lang}: ${key}`);
  }
});
test('Die drei Modus-Akkordeons bleiben separat und anfangs zugeklappt',()=>{
  assert.equal((guide.match(/<ModeAccordion\s+eyebrow=/g)||[]).length,3);
  assert(guide.includes('const [expanded, setExpanded] = useState(false)'));
});
test('Die Menü-Reihenfolge und Kopfzeilenposition bleiben unberührt',()=>{
  assert(drawer.includes('left: -drawerOffset, width'));
  for(const route of ['/about/project','/about/method','/about/research']) assert(drawer.includes(route));
});
test('Wissenschaft & Studien bleibt als nächste Seite erhalten',()=>{
  const page=read('src/components/about/AboutPage.tsx');
  assert(page.includes('section === "research" && <ResearchEvidence />'));
  assert(page.includes('section === "method" && <LearningMethodGuide part="foundation" />'));
  assert(page.includes('section === "method" && <LearningMethodGuide part="application" />'));
});
test('Die Projektbeschreibung wird durch den Patch nicht verändert',()=>{
  const patch=read('scripts/apply-method-principles.cjs');
  assert(!patch.includes('about.project.heroBody'));
  assert(!patch.includes('MnemoDrawer.tsx'));
});
console.log(`\n${ok}/${ok} gezielte Tests bestanden.`);
