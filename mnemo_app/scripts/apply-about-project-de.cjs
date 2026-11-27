/**
 * Mnemo – nur den deutschen Text auf „About the Project“ aktualisieren.
 * Aufruf aus dem App-Projektordner:
 *   node scripts/apply-about-project-de.cjs
 *
 * Schützt den englischen Sprachkatalog und alle anderen Texte.
 * Wiederholte Ausführung erzeugt keine weiteren Änderungen.
 */
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const file = path.join(projectRoot, 'src', 'i18n', 'translations.ts');
const backup = path.join(projectRoot, 'backups', 'about-project-de', 'translations.before-update.ts');

const copy = {
  'about.project.heroBody': 'Warum finden so viele Erkenntnisse aus der Lernforschung kaum Eingang in den Bildungsalltag? Auf dieses moderne Rätsel haben wir auch keine Antwort. Was wir jedoch wissen: Jahrhundertealte Gedächtnistechniken werden noch heute von Gedächtnissportlern eingesetzt (ja, es gibt tatsächlich Gedächtnisweltmeisterschaften!). Und das Beste? Wissenschaftliche Untersuchungen haben die Wirksamkeit von Mnemotechniken nachgewiesen, auch wenn einige deutlich umfassender erforscht sind als andere.',
  'about.project.missionBody': 'Ironischerweise sind viele dieser Techniken trotz ihrer langen Geschichte, ihres Einsatzes durch Gedächtnisweltmeister und der wachsenden wissenschaftlichen Forschung noch immer erstaunlich wenig bekannt. Mnemo hat es sich zur Aufgabe gemacht, das zu ändern, indem es diese Methoden auf intuitive und praktische Weise zugänglich macht – ohne komplizierte Anleitungen oder unnötige Belastung deines mentalen Arbeitsspeichers oder des RAMs deines Computers.',
  'about.project.imaginationBody': 'Im Mittelpunkt von Mnemo steht die Vorstellungskraft. Indem du abstrakte Informationen in lebendige mentale Bilder verwandelst, kannst du persönliche Assoziationen schaffen, die sich leichter vorstellen und einüben lassen. Und wenn dir einmal die Inspiration ausgeht, kann dir KI unter die Arme greifen, indem sie ein neues Merksymbol vorschlägt. Ihr Einsatz bleibt dabei bewusst begrenzt: Die KI ist optional, und du entscheidest selbst, wann du sie nutzen möchtest.',
  'about.project.methodLinkIntro': 'Neugierig, auf welchen Lernmethoden Mnemo aufbaut und wie diese innerhalb der drei Modi der App zusammenspielen sollen? Mehr dazu erfährst du unter „Die Lernmethode“.',
};

function update(input) {
  const deMatch = /\bconst\s+de\s*=\s*\{/g.exec(input);
  const enMatch = /\bconst\s+en\s*=\s*\{/g.exec(input);
  if (!deMatch || !enMatch || deMatch.index >= enMatch.index) {
    throw new Error('Die Sprachbereiche "const de" und "const en" wurden nicht in erwarteter Reihenfolge gefunden. Keine Änderung.');
  }
  const start = deMatch.index;
  const boundary = enMatch.index;
  let german = input.slice(start, boundary);
  for (const [key, replacement] of Object.entries(copy)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp('(^[ \\t]*"' + escaped + '"[ \\t]*:[ \\t]*)"(?:\\\\.|[^"\\\\])*"', 'gm');
    const matches = [...german.matchAll(pattern)];
    if (matches.length !== 1) throw new Error('Erwartete genau einen deutschen Eintrag für ' + key + ', gefunden: ' + matches.length + '. Keine Änderung.');
    german = german.replace(pattern, (_, prefix) => prefix + JSON.stringify(replacement));
  }
  const result = input.slice(0, start) + german + input.slice(boundary);
  if (result.slice(result.indexOf('const en =')) !== input.slice(input.indexOf('const en ='))) {
    throw new Error('Englischer Sprachbereich würde sich verändern. Abbruch.');
  }
  return result;
}

try {
  const original = fs.readFileSync(file, 'utf8');
  const revised = update(original);
  if (revised === original) {
    console.log('Der neue deutsche Projekttext ist bereits installiert. Keine Änderungen.');
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, original, 'utf8');
  fs.writeFileSync(file, revised, 'utf8');
  console.log('Deutscher Projekttext aktualisiert (4 Absätze, einschließlich „Und das Beste?“).');
  console.log('Englischer Text, alle übrigen Texte und Drawer-Navigation unverändert.');
  console.log('Sicherung: backups/about-project-de/translations.before-update.ts');
} catch (error) {
  console.error('Keine Änderung durchgeführt:', error.message);
  process.exitCode = 1;
}
