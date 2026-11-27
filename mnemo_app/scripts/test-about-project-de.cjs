/** Kontrolle: Mnemo, deutscher Projekttext nach gezieltem Einbau */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const child = require('node:child_process');
const os = require('node:os');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/i18n/translations.ts'), 'utf8');
const start = source.indexOf('const de =');
const boundary = source.indexOf('const en =');
assert(start >= 0 && boundary > start, 'Sprachblöcke vorhanden');
const de = source.slice(start, boundary);
const en = source.slice(boundary);
const tests = [
  ['und das Beste', /Und das Beste\? Wissenschaftliche Untersuchungen/],
  ['Lernforschung', /aus der Lernforschung kaum Eingang in den Bildungsalltag/],
  ['Gedächtnisweltmeisterschaft', /Gedächtnisweltmeisterschaften!/],
  ['Mnemos Mission', /Mnemo hat es sich zur Aufgabe gemacht/],
  ['Computer RAM', /RAMs deines Computers/],
  ['Optionale KI', /Die KI ist optional/],
  ['Link zur Lernmethode', /Mehr dazu erfährst du unter „Die Lernmethode“/],
];
for (const [label, regex] of tests) {
  assert(regex.test(de), label);
  console.log('✓ ' + label);
}
assert(!en.includes('Und das Beste?'), 'Englischer Bereich enthält keine deutschen Texte');
console.log('✓ Englischer Bereich separat');
const projectComponent = fs.readFileSync(path.join(root,'src/components/about/ProjectOverview.tsx'),'utf8');
for (const k of ['heroBody','missionBody','imaginationBody','methodLinkIntro']) {
  assert(projectComponent.includes('t("about.project.'+k+'")'), 'Komponente rendert '+k);
}
console.log('✓ Alle vier Absätze werden auf der Projektseite angezeigt');

// Reales Einbauskript auf einer temporären Kopie gegen wiederholtes Ausführen testen.
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mnemo-de-text-'));
try {
  fs.mkdirSync(path.join(tempRoot, 'src/i18n'), {recursive:true});
  fs.mkdirSync(path.join(tempRoot, 'scripts'), {recursive:true});
  fs.writeFileSync(path.join(tempRoot, 'src/i18n/translations.ts'), source, 'utf8');
  fs.copyFileSync(path.join(__dirname,'apply-about-project-de.cjs'),path.join(tempRoot,'scripts/apply-about-project-de.cjs'));
  const before = fs.readFileSync(path.join(tempRoot,'src/i18n/translations.ts'),'utf8');
  child.execFileSync(process.execPath, [path.join(tempRoot,'scripts/apply-about-project-de.cjs')]);
  const after = fs.readFileSync(path.join(tempRoot,'src/i18n/translations.ts'),'utf8');
  assert.equal(after, before, 'Erneute Ausführung verändert nichts');
  console.log('✓ Wiederholter Einbau ändert nichts');
} finally {
  fs.rmSync(tempRoot,{recursive:true,force:true});
}
console.log('10/10 Prüfungen erfolgreich.');
