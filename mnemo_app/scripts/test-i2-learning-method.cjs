/** I2: statische und TS-AST-Regression der interaktiven Lernmethodenseite. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const demo = read('src/components/about/LearningMethodDemo.tsx');
const about = read('src/components/about/AboutPage.tsx');
const translations = read('src/i18n/translations.ts');
const methodRoute = read('src/app/about/method.tsx');
let count = 0;
const test = (title, run) => { run(); console.log(`OK ${++count}: ${title}`); };

function parseObject(name) {
  const source = ts.createSourceFile('translations.ts', translations, ts.ScriptTarget.Latest, true);
  let object;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) {
      let entry = node.initializer;
      while (ts.isAsExpression(entry) || ts.isSatisfiesExpression(entry) || ts.isParenthesizedExpression(entry)) {
        entry = entry.expression;
      }
      assert(ts.isObjectLiteralExpression(entry), `${name}: no translation dictionary`);
      object = entry;
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert(object, `Dictionary ${name} not found`);
  const values = new Map();
  for (const entry of object.properties) {
    if (!ts.isPropertyAssignment(entry)) continue;
    const key = entry.name.text;
    const value = entry.initializer.text;
    assert(!values.has(key), `${name}: duplicate key ${key}`);
    values.set(key, value);
  }
  return values;
}

const de = parseObject('de');
const en = parseObject('en');

test('I1-Seitenstruktur bleibt erhalten', () => {
  assert(methodRoute.includes('<AboutPage section="method" />'));
  assert(about.includes('section === "method" && <LearningMethodGuide part="foundation" />'));
  assert(about.includes('section === "method" && <LearningMethodGuide part="application" />'));
  assert(!about.includes('<LearningMethodDemo />'));
  assert(!about.includes('about.method.roadmapTitle'));
  assert(about.includes('research: {'));
  assert(about.includes('project: {'));
});

test('Drei interaktive Lernschritte mit lokaler React-State-Verwaltung', () => {
  assert(demo.includes('useState<LearningStep>(0)'));
  assert(demo.includes('setStep(1)'));
  assert(demo.includes('setStep(2)'));
  assert(demo.includes('step === 0 &&'));
  assert(demo.includes('step === 1 && selected'));
  assert(demo.includes('step === 2 && selected'));
});

test('Die Demo verlangt eine eigene Wahl, bevor es weitergeht', () => {
  assert(demo.includes('useState<ExampleSymbol | null>(null)'));
  assert(demo.includes('step === 0 && !selected'));
  assert(demo.includes('onPress={() => setSymbolId(option.id)}'));
});

test('Drei anschauliche, konkrete Merksymbol-Wörter statt Emojis', () => {
  for (const symbol of ['lighthouse', 'elephant', 'rocket']) {
    assert(demo.includes(`id: "${symbol}"`));
    assert(de.has(`about.method.symbol${symbol[0].toUpperCase()}${symbol.slice(1)}`));
  }
  assert(!/🐘|🚀|🗼/.test(demo));
});

test('Individuelle Verbindungsszenen sind dem gewählten Symbol zugeordnet', () => {
  for (const symbol of ['Lighthouse', 'Elephant', 'Rocket']) {
    assert(demo.includes(`scene: "about.method.scene${symbol}"`));
    assert.match(de.get(`about.method.scene${symbol}`), /7/);
    assert.match(en.get(`about.method.scene${symbol}`), /7/);
  }
  assert(demo.includes('t(selected.scene)'));
});

test('Abruffrage verbirgt die Lösungszahl bis zur Auswahl', () => {
  assert(demo.includes('const QUIZ_CHOICES = [4, 7, 9] as const'));
  assert(demo.includes('const CORRECT_ANSWER = 7'));
  assert(demo.includes('answer === CORRECT_ANSWER'));
  assert(demo.includes('answer !== null && ('));
  assert(demo.includes('t(selected.label)'));
  assert(demo.includes('accessibilityLiveRegion="polite"'));
});

test('Nach einer Antwort wird die Auswahl gesperrt und Wiederholen angeboten', () => {
  assert(demo.includes('disabled={isHelpMode || answer !== null}'));
  assert(demo.includes('onPress={restart}'));
  assert(demo.includes('setSymbolId(null)'));
  assert(demo.includes('setAnswer(null)'));
});

test('Ein aktiver Hilfemodus blockiert Demo-Interaktionen', () => {
  assert(demo.includes('const { isHelpMode } = useHelp()'));
  assert(demo.includes('disabled={isHelpMode}'));
  assert(demo.includes('disabled={isHelpMode || (step === 0 && !selected)}'));
});

test('Responsive Darstellung und Farbpaletten statt fixer Designfarben', () => {
  for (const color of ['palette.card','palette.border','palette.action','palette.actionText','palette.text','palette.textMuted','palette.mutedSurface']) {
    assert(demo.includes(color), `Missing ${color}`);
  }
  assert(demo.includes('flexWrap: "wrap"'));
  assert(about.includes('width: "100%", maxWidth: 900'));
  assert(!/#[a-f\d]{3,8}\b/i.test(demo), 'Hardcoded colors');
});

test('Lernübung verwendet weder Backend noch gespeicherte Lernlisten', () => {
  assert(!/fetch\(|AsyncStorage|saveList|loadList|requestGenerated|updateSettings|mnemonicApi/.test(demo));
});

test('Alle I2-Schlüssel sind in Deutsch und Englisch vollständig vorhanden', () => {
  const used = new Set([...demo.matchAll(/(?:t\(|label: |scene: )"(about\.method\.[\w]+)"/g)].map(m => m[1]));
  used.add('about.method.roadmapTitle');
  assert(used.size >= 23, `Only ${used.size} keys found`);
  for (const key of used) {
    assert(de.get(key)?.length, `Missing de ${key}`);
    assert(en.get(key)?.length, `Missing en ${key}`);
  }
});

test('Beide Sprachkataloge haben dieselbe Schlüsselmenge', () => {
  assert.equal(de.size, en.size);
  for (const key of de.keys()) assert(en.has(key), `No EN: ${key}`);
});

test('I1-Platzhalter "folgt in I2" ist entfernt', () => {
  assert(!de.get('about.method.next').includes('folgen in I2'));
  assert(!en.get('about.method.next').includes('follow in I2'));
});

test('Wissenschaftliche Vorsicht und Entwicklungsstand bleiben sichtbar', () => {
  assert.match(de.get('about.method.demoDisclaimer'), /kein Wirksamkeitsnachweis/);
  assert.match(en.get('about.method.demoDisclaimer'), /not.*evidence/);
  assert.match(de.get('about.method.card2Body'), /Entwicklung/);
  assert.match(en.get('about.method.card2Body'), /development/);
});

test('Studien- und Projektseiten behalten ihre bisherigen Inhalte', () => {
  assert.match(de.get('about.research.card2Body'), /nicht durch eine eigene kontrollierte Studie/);
  assert.match(en.get('about.research.card2Body'), /not yet been validated/);
  assert(about.includes('section === "research" && <ResearchEvidence />')); // Research page now uses standalone accordions
});

console.log(`\n${count}/${count} I2-Tests bestanden.`);
