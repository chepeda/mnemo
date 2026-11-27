/**
 * Präziser Einbau: Lernprinzipien ohne 01/02/03 und ohne abschließende
 * "Three modes, one flexible system"-Karte. Erhält individuelle Übersetzungen
 * aller übrigen Abschnitte (insbesondere "Why Mnemo?").
 * Ausführen mit: node scripts/apply-method-principles.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const guidePath = path.join(root, 'src/components/about/LearningMethodGuide.tsx');
const translationPath = path.join(root, 'src/i18n/translations.ts');
const backupDir = path.join(root, 'backups', 'method-principles');

const copy = {
  de: {
    'about.method.guideFoundation': 'Mnemo kombiniert verschiedene Gedächtnistechniken: Abstrakte Informationen lassen sich bildhaft kodieren, durch Geschichten oder räumliche Strukturen verknüpfen und durch aktives Abrufen festigen. Diese Prinzipien gehören nicht jeweils zu genau einem Modus – sie greifen ineinander. Dreamscapes führen die Symbolarbeit aus Modus 1 fort und erweitern sie um räumliche und erzählerische Verknüpfungen.',
    'about.method.guideEncodeDesc': 'Abstrakte Informationen in vertraute mentale Bilder übersetzen.',
    'about.method.guideConnectDesc': 'Bilder miteinander, mit Geschichten und mit Orten verbinden.',
    'about.method.guideRecallDesc': 'Zuordnungen und Zusammenhänge aktiv aus dem Gedächtnis abrufen.',
    'about.method.guideMode3Contrast': 'Dreamscapes ersetzen die Symbolzuordnungen aus Modus 1 nicht, sondern bauen darauf auf. Die vertrauten Bilder können zusätzlich in Geschichten, an Orten und entlang von Wegen angeordnet werden. So lassen sich Zusammenhänge und Abfolgen gezielt strukturieren.',
  },
  en: {
    'about.method.guideFoundation': 'Mnemo combines several memory techniques: abstract information can be encoded as mental images, connected through stories or spatial structures, and strengthened through active recall. These principles are not assigned one-to-one to the three modes — they overlap. Dreamscapes build on the symbol associations of Mode 1 and extend them with spatial and narrative connections.',
    'about.method.guideEncodeDesc': 'Turn abstract information into familiar mental images.',
    'about.method.guideConnectDesc': 'Link images to one another, to stories and to places.',
    'about.method.guideRecallDesc': 'Actively retrieve associations and connections from memory.',
    'about.method.guideMode3Contrast': 'Dreamscapes do not replace the symbol associations of Mode 1; they build on them. Familiar images can also be arranged in stories, at locations and along routes, helping you organise relationships and sequences.',
  },
};

function onceReplace(source, pattern, replacement, label) {
  const matches = source.match(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g')) || [];
  if (matches.length !== 1) throw Error(`${label}: erwartete genau eine Stelle, gefunden ${matches.length}. Datei nicht geändert.`);
  return source.replace(pattern, replacement);
}

function transformGuide(initial) {
  // Bereits installierte Version akzeptieren; alle drei Merkmale müssen zusammen vorliegen.
  const already = !initial.includes('number: "01"') && !initial.includes('stage.number') && !initial.includes('guideSummaryTitle');
  if (already) return { updated: false, value: initial };
  let text = initial;
  text = onceReplace(text,
    /const STAGES: readonly \{ number: string; title: TranslationKey; description: TranslationKey \}\[\] = \[[\s\S]*?\n\];/,
    `const STAGES: readonly { title: TranslationKey; description: TranslationKey }[] = [\n  { title: "about.method.guideEncode", description: "about.method.guideEncodeDesc" },\n  { title: "about.method.guideConnect", description: "about.method.guideConnectDesc" },\n  { title: "about.method.guideRecall", description: "about.method.guideRecallDesc" },\n];`, 'Drei-Prinzipien-Liste');
  text = onceReplace(text, /key=\{stage\.number\}/, 'key={stage.title}', 'Karten-Schlüssel');
  text = onceReplace(text, /\s*<Text style=\{\[styles\.stageNumber, \{ color: palette\.accent \}\]\}>\{stage\.number\}<\/Text>/, '', 'Karten-Nummer');
  text = onceReplace(text,
    /\s*<View style=\{\[styles\.summary, \{ backgroundColor: palette\.card, borderColor: palette\.border \}\]\}\s*>\s*<Text[^>]*>\{t\("about\.method\.guideSummaryTitle"\)\}<\/Text>\s*<Text[^>]*>\{t\("about\.method\.guideSummaryBody"\)\}<\/Text>\s*<Text[^>]*>\{t\("about\.method\.guideEvidenceNote"\)\}<\/Text>\s*<\/View>/,
    '', 'Abschließender Drei-Modi-Block');
  text = onceReplace(text, /\n  stageNumber: \{ \.\.\.typography\.monoLarge \},/, '', 'Verwaister Nummern-Stil');
  text = onceReplace(text, /\n  summary: \{ borderWidth: 1, borderRadius: 16, padding: 20, gap: 12 \},/, '', 'Verwaister Zusammenfassungs-Stil');
  return { updated: true, value: text };
}

function transformTranslations(initial) {
  const ast = ts.createSourceFile('translations.ts', initial, ts.ScriptTarget.Latest, true);
  if (ast.parseDiagnostics.length) throw Error('translations.ts enthält bereits Syntaxprobleme. Keine Änderung.');
  const changes = [];
  const found = new Set();
  const visit = node => {
    if (ts.isVariableDeclaration(node) && (node.name.getText(ast) === 'de' || node.name.getText(ast) === 'en')) {
      const lang = node.name.getText(ast);
      let obj = node.initializer;
      while (obj && (ts.isAsExpression(obj) || ts.isSatisfiesExpression(obj) || ts.isParenthesizedExpression(obj))) obj = obj.expression;
      if (!obj || !ts.isObjectLiteralExpression(obj)) throw Error(`${lang}: kein Übersetzungsobjekt`);
      for (const prop of obj.properties) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const key = prop.name.text;
        if (!(key in copy[lang])) continue;
        const marker = `${lang}:${key}`;
        if (found.has(marker)) throw Error(`Doppelter Übersetzungsschlüssel: ${marker}`);
        found.add(marker);
        const desired = JSON.stringify(copy[lang][key]);
        if (prop.initializer.getText(ast) !== desired) {
          changes.push({ start: prop.initializer.getStart(ast), end: prop.initializer.end, value: desired });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  for (const lang of Object.keys(copy)) for (const key of Object.keys(copy[lang])) {
    if (!found.has(`${lang}:${key}`)) throw Error(`Fehlender Schlüssel ${lang}:${key}. Keine Änderung.`);
  }
  let result = initial;
  for (const c of changes.sort((a,b)=>b.start-a.start)) {
    result = result.slice(0,c.start) + c.value + result.slice(c.end);
  }
  return { updated: changes.length > 0, value: result, count: changes.length };
}

try {
  const oldGuide = fs.readFileSync(guidePath, 'utf8');
  const oldTranslations = fs.readFileSync(translationPath, 'utf8');
  const guide = transformGuide(oldGuide);
  const translations = transformTranslations(oldTranslations);
  if (!guide.updated && !translations.updated) {
    console.log('Bereits eingebaut: keine weiteren Änderungen nötig.');
    process.exit(0);
  }
  fs.mkdirSync(backupDir, { recursive: true });
  if (guide.updated) fs.copyFileSync(guidePath, path.join(backupDir, 'LearningMethodGuide.tsx.bak'));
  if (translations.updated) fs.copyFileSync(translationPath, path.join(backupDir, 'translations.ts.bak'));
  if (guide.updated) fs.writeFileSync(guidePath, guide.value, 'utf8');
  if (translations.updated) fs.writeFileSync(translationPath, translations.value, 'utf8');
  console.log('Lernmethoden-Übersicht aktualisiert: keine 01/02/03, keine abschließende Zusammenfassung.');
  console.log('Prinzipien und Dreamscapes-Bezug in Deutsch und Englisch präzisiert.');
  console.log('Die Reihenfolge im Drawer sowie andere Übersetzungstexte wurden nicht verändert.');
  console.log('Sicherung: backups/method-principles/');
} catch (error) {
  console.error(`Einbau abgebrochen: ${error.message}`);
  process.exitCode = 1;
}
