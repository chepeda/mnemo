/**
 * Mnemo: Einleitung "The Learning Method" (Vorschlag 2) gezielt einsetzen.
 * - Eine Einleitung, keine doppelten Abschnitte
 * - Drei Encode / Connect / Recall Karten bleiben bestehen
 * - Aufforderung zum Ausklappen unmittelbar vor Modus 1
 * - Andere Texte, insbesondere "Why Mnemo?", Drawer, Studien unverändert
 *
 * Ausfuehren: node scripts/apply-method-intro-v2.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const targets = {
  page: 'src/components/about/AboutPage.tsx',
  guide: 'src/components/about/LearningMethodGuide.tsx',
  translations: 'src/i18n/translations.ts',
};
const BACKUP_DIR = path.join(root, 'backups', 'method-intro-v2');

const COPY = {
  de: {
    'about.method.guideFoundation': 'Viele Gedächtnistechniken müssen nicht isoliert eingesetzt werden. Mnemo verbindet verschiedene Ansätze – von der Umwandlung abstrakter Informationen in mentale Bilder über das Verknüpfen dieser Bilder durch Geschichten und vorgestellte Orte bis hin zur Festigung durch aktives Abrufen. Über die drei Modi hinweg überschneiden sich diese Techniken, ergänzen einander und lassen sich je nach Lernziel flexibel kombinieren.',
    'about.method.guideExpandPrompt': 'Um zu entdecken, wie diese Lernmethoden in Mnemos drei Modi zusammenspielen, klappe die folgenden Abschnitte auf.',
  },
  en: {
    'about.method.guideFoundation': "Memory techniques rarely have to work in isolation. Mnemo combines several approaches — from turning abstract information into mental images to connecting those images through stories and imagined places, and strengthening their recall through practice. Across the three modes, these techniques overlap, complement one another, and can be combined according to your learning goals.",
    'about.method.guideExpandPrompt': "To explore how these methods work together throughout Mnemo's three modes, expand the sections below.",
  },
};

function replaceSingle(text, before, after, description) {
  if (text.includes(after)) return text;
  const first = text.indexOf(before);
  if (first < 0 || text.indexOf(before, first + 1) >= 0) {
    throw new Error(`${description}: erwartete genau eine bekannte Ausgangsstelle; bitte nicht blind ueberschreiben.`);
  }
  return text.slice(0, first) + after + text.slice(first + before.length);
}

function modifyPage(source) {
  return replaceSingle(source,
    '        <Text style={[styles.intro, { color: palette.text }]}>{t(copy.intro)}</Text>',
    '        {section !== "method" && <Text style={[styles.intro, { color: palette.text }]}>{t(copy.intro)}</Text>}',
    'Nur die alte doppelte Methodeneinleitung ausblenden');
}

function modifyGuide(source) {
  const before = '        </View>\n        <ModeAccordion\n          eyebrow="about.method.guideMode1Eyebrow"';
  const after = '        </View>\n        <Text style={[styles.expandPrompt, { color: palette.textMuted }]}>{t("about.method.guideExpandPrompt")}</Text>\n        <ModeAccordion\n          eyebrow="about.method.guideMode1Eyebrow"';
  source = replaceSingle(source, before, after, 'Einladung zum Ausklappen vor Modus 1');
  const oldStyle = '  lead: { ...typography.bodyStrong, fontSize: 17, lineHeight: 27 },';
  const newStyle = '  lead: { ...typography.bodyStrong, fontSize: 17, lineHeight: 27 },\n  expandPrompt: { ...typography.body, lineHeight: 25, marginTop: 10, marginBottom: 4 },';
  source = replaceSingle(source, oldStyle, newStyle, 'Stil fuer den Ueberleitungstext');
  return source;
}

function modifyTranslations(input) {
  const source = ts.createSourceFile('translations.ts', input, ts.ScriptTarget.Latest, true);
  if (source.parseDiagnostics.length) throw new Error('Uebersetzungskatalog enthaelt Syntaxfehler');
  const changes = [];
  const seen = new Set();
  const visit = node => {
    if (ts.isVariableDeclaration(node) && ['de', 'en'].includes(node.name.getText(source))) {
      const lang = node.name.getText(source);
      let dict = node.initializer;
      while (dict && (ts.isAsExpression(dict) || ts.isSatisfiesExpression(dict) || ts.isParenthesizedExpression(dict))) dict = dict.expression;
      if (!dict || !ts.isObjectLiteralExpression(dict)) throw new Error(`${lang}: kein gueltiges Uebersetzungsobjekt`);
      const found = new Map();
      for (const p of dict.properties) {
        if (!ts.isPropertyAssignment(p)) continue;
        const key = p.name.text;
        if (found.has(key)) throw new Error(`Doppelter Textschluessel ${lang}:${key}`);
        found.set(key, p);
      }
      const foundation = found.get('about.method.guideFoundation');
      if (!foundation) throw new Error(`${lang}: guideFoundation fehlt; unbekannter Projektstand`);
      const newFoundation = JSON.stringify(COPY[lang]['about.method.guideFoundation']);
      if (foundation.initializer.getText(source) !== newFoundation) {
        changes.push({start: foundation.initializer.getStart(source), end: foundation.initializer.end, text: newFoundation});
      }
      const bridge = found.get('about.method.guideExpandPrompt');
      if (bridge) {
        const value = JSON.stringify(COPY[lang]['about.method.guideExpandPrompt']);
        if (bridge.initializer.getText(source) !== value) changes.push({start: bridge.initializer.getStart(source), end: bridge.initializer.end, text: value});
      } else {
        const lineEnd = input.indexOf('\n', foundation.end);
        if (lineEnd < 0) throw new Error(`${lang}: Einfuegestelle nicht gefunden`);
        changes.push({start: lineEnd + 1, end: lineEnd + 1, text: `  "about.method.guideExpandPrompt": ${JSON.stringify(COPY[lang]['about.method.guideExpandPrompt'])},\n`});
      }
      seen.add(lang);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!seen.has('de') || !seen.has('en')) throw new Error('Die beiden Sprachkataloge wurden nicht gefunden');
  let output = input;
  for (const edit of changes.sort((a,b)=>b.start-a.start)) output = output.slice(0,edit.start)+edit.text+output.slice(edit.end);
  const parsed = ts.createSourceFile('translations.ts', output, ts.ScriptTarget.Latest, true);
  if (parsed.parseDiagnostics.length) throw new Error('Textkatalog nach Aenderung ungueltig; keine Dateien geaendert');
  return output;
}

try {
  const files = {};
  for (const [name, rel] of Object.entries(targets)) files[name] = fs.readFileSync(path.join(root, rel), 'utf8');
  const results = {
    page: modifyPage(files.page),
    guide: modifyGuide(files.guide),
    translations: modifyTranslations(files.translations),
  };
  // Alle Aenderungen zuerst pruefen, erst danach schreiben.
  for (const part of ['page', 'guide']) {
    const parsed = ts.createSourceFile(targets[part],results[part],ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    if (parsed.parseDiagnostics.length) throw new Error(`${targets[part]}: Syntaxfehler nach Aenderung`);
  }
  if (!results.guide.includes('t("about.method.guideExpandPrompt")') || results.page.includes('<LearningMethodDemo />')) {
    throw new Error('Unvollstaendige Seitenstruktur; Abbruch vor Schreibzugriff');
  }
  const modified = Object.keys(results).filter(name=>results[name]!==files[name]);
  if (modified.length===0) { console.log('Vorschlag 2 ist bereits eingebaut. Keine Aenderungen.'); process.exit(0); }
  fs.mkdirSync(BACKUP_DIR,{recursive:true});
  for (const name of modified) {
    const p = path.join(root, targets[name]);
    fs.copyFileSync(p,path.join(BACKUP_DIR,path.basename(p)+'.bak'));
  }
  for (const name of modified) fs.writeFileSync(path.join(root, targets[name]),results[name],'utf8');
  console.log('Einleitung (Vorschlag 2) eingebaut. Neue Ueberleitung vor den drei Akkordeons eingefuegt.');
  console.log('Keine doppelten Einleitungen. Encode / Connect / Recall sowie alle Modi unveraendert.');
  console.log('Projektbeschreibung, Wissenschaft & Studien und Drawer wurden NICHT geaendert.');
  console.log('Sicherung: backups/method-intro-v2/');
} catch(error) {
  console.error(`Abbruch ohne Aenderung: ${error.message}`);
  process.exitCode = 1;
}
