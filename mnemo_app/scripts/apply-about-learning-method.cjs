/**
 * Schonender Einbau der neuen Drei-Modi-Lernmethodenseite.
 * Aendert ausschliesslich about.method.* in den Uebersetzungen und
 * ergaenzt LearningMethodGuide in AboutPage – alle anderen Texte bleiben erhalten.
 * Erneutes Ausfuehren ist unbedenklich.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const textPath = path.join(root, 'src/i18n/translations.ts');
const pagePath = path.join(root, 'src/components/about/AboutPage.tsx');
const guidePath = path.join(root, 'src/components/about/LearningMethodGuide.tsx');
const copy = JSON.parse(fs.readFileSync(path.join(__dirname, 'about-method-copy.json'), 'utf8'));

if (!fs.existsSync(guidePath)) {
  throw new Error('LearningMethodGuide.tsx fehlt. Kopiere zuerst den src-Ordner aus der ZIP.');
}
function ensureSyntax(source, filename, kind) {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, kind);
  const first = ast.parseDiagnostics[0];
  if (first) throw new Error(`${filename}: ${ts.flattenDiagnosticMessageText(first.messageText, '\n')}`);
  return ast;
}
function findCatalog(ast, name) {
  let object;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) {
      let init = node.initializer;
      while (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init)) {
        init = init.expression;
      }
      if (!ts.isObjectLiteralExpression(init)) throw new Error(`Katalog ${name}: Format unbekannt`);
      object = init;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  if (!object) throw new Error(`Katalog ${name} nicht gefunden`);
  return object;
}

function updateTranslations(current) {
  const ast = ensureSyntax(current, textPath, ts.ScriptKind.TS);
  const edits = [];
  for (const lang of ['de', 'en']) {
    const object = findCatalog(ast, lang);
    const members = new Map();
    for (const prop of object.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const key = prop.name.text;
      if (members.has(key)) throw new Error(`Doppelter Schluessel: ${key}`);
      members.set(key, prop);
    }
    const intro = members.get('about.method.intro');
    if (!intro) throw new Error(`${lang}: about.method.intro nicht gefunden`);
    let additions = '';
    for (const [key, value] of Object.entries(copy[lang])) {
      if (!key.startsWith('about.method.')) throw new Error(`Unzulaessiger Schluessel: ${key}`);
      if (typeof value !== 'string') throw new Error(`${lang} ${key}: Kein String`);
      const prop = members.get(key);
      if (!prop) {
        additions += `  ${JSON.stringify(key)}: ${JSON.stringify(value)},\n`;
      } else {
        const start = prop.initializer.getStart(ast);
        const end = prop.initializer.getEnd();
        const replacement = JSON.stringify(value);
        if (current.slice(start, end) !== replacement) edits.push({ start, end, replacement });
      }
    }
    if (additions) {
      const start = current.lastIndexOf('\n', intro.getStart(ast)) + 1;
      if (current.slice(start, intro.getStart(ast)).trim() !== '') {
        throw new Error('Unerwartete Formatierung vor about.method.intro');
      }
      edits.push({ start, end: start, replacement: additions });
    }
  }
  let result = current;
  for (const edit of edits.sort((a,b) => b.start-a.start)) {
    result = result.slice(0,edit.start) + edit.replacement + result.slice(edit.end);
  }
  ensureSyntax(result, textPath, ts.ScriptKind.TS);
  return result;
}
function updatePage(current) {
  let result = current;
  const importGuide = 'import LearningMethodGuide from "./LearningMethodGuide";';
  const importDemo = 'import LearningMethodDemo from "./LearningMethodDemo";';
  if (!result.includes(importGuide)) {
    if (!result.includes(importDemo)) throw new Error('AboutPage: LearningMethodDemo-Import nicht gefunden');
    result = result.replace(importDemo, importDemo+'\n'+importGuide);
  }
  const foundation = '{section === "method" && <LearningMethodGuide part="foundation" />}';
  const application = '{section === "method" && <LearningMethodGuide part="application" />}';
  const demo = '{section === "method" && <LearningMethodDemo />}';
  if (!result.includes(foundation) && !result.includes(application)) {
    if (!result.includes(demo)) throw new Error('AboutPage: Lernuebung nicht gefunden');
    result = result.replace(demo, foundation+'\n        '+demo+'\n        '+application);
  } else if (!result.includes(foundation) || !result.includes(application)) {
    throw new Error('AboutPage: Lernmethoden-Einbau unvollstaendig. Keine Aenderung vorgenommen.');
  }
  ensureSyntax(result, pagePath, ts.ScriptKind.TSX);
  return result;
}

const beforeTexts = fs.readFileSync(textPath, 'utf8');
const beforePage = fs.readFileSync(pagePath, 'utf8');
const afterTexts = updateTranslations(beforeTexts);
const afterPage = updatePage(beforePage);
if (afterTexts === beforeTexts && afterPage === beforePage) {
  console.log('Bereits eingebaut – keine Veraenderung notwendig.');
  process.exit(0);
}
const backupDir = path.join(root, 'backups', 'about-learning-method');
fs.mkdirSync(backupDir, { recursive: true });
const suffix = new Date().toISOString().replace(/[:.]/g, '-');
for (const [filename, content, changed] of [
  ['translations.ts', beforeTexts, afterTexts!==beforeTexts],
  ['AboutPage.tsx', beforePage, afterPage!==beforePage],
]) {
  if (changed) fs.writeFileSync(path.join(backupDir, `${filename}.${suffix}.bak`), content, 'utf8');
}
// Write only after both inputs have passed validation.
if (afterTexts !== beforeTexts) fs.writeFileSync(textPath, afterTexts, 'utf8');
if (afterPage !== beforePage) fs.writeFileSync(pagePath, afterPage, 'utf8');
console.log('Drei-Modi-Lernmethode eingebaut. Andere Texte (auch deine Projektbeschreibung) unveraendert.');
console.log('Sicherung: backups/about-learning-method/');
