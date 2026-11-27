/** Nur die angeforderten Projektabschnitte entfernen; andere About-Seiten behalten. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const project = read('src/components/about/ProjectOverview.tsx');
const shell = read('src/components/about/AboutPage.tsx');
const translation = read('src/i18n/translations.ts');
let passed = 0;
function check(label,fn){fn();console.log(`OK ${++passed}: ${label}`);}
check('Three guiding principles ist ausgeblendet',()=>{
 for(const pattern of ['principlesTitle','principleGrid','const PRINCIPLES']) assert(!project.includes(pattern));
});
check('What is not yet established ist ausgeblendet',()=>{
 for(const pattern of ['transparencyTitle','transparencyBody','styles.transparency']) assert(!project.includes(pattern));
});
check('Frequently asked questions samt Klicklogik ist entfernt',()=>{
 for(const pattern of ['faqTitle','faqList','const QUESTIONS','setExpandedQuestion']) assert(!project.includes(pattern));
});
check('Der abschliessende Projekt-Text ist ausgeblendet, die anderen Seiten bleiben unveraendert',()=>{
 assert(shell.includes('section !== "project" && <Text style={[styles.next'));
 assert(shell.includes('section === "method" && <LearningMethodGuide part="application" />'));
 assert(shell.includes('section === "research" && <ResearchEvidence />'));
});
check('Mission und bisherige drei Projekt-Absaetze bleiben sichtbar',()=>{
 for(const key of ['heroTitle','heroBody','missionBody','imaginationBody','methodLinkIntro']) assert(project.includes(`about.project.${key}`));
});
check('Link zur Lernmethode bleibt klickbar und Hilfe-sicher',()=>{
 assert(project.includes('router.push("/about/method")'));
 assert(project.includes('disabled={isHelpMode}'));
});
check('Where the project stands und alle drei Modi bleiben sichtbar',()=>{
 assert(project.includes('about.project.roadmapTitle'));
 for(const id of ['lists','dreamscapes','training']) assert(project.includes(`id: "${id}"`));
});
check('Keine Uebersetzungen oder Nutzertexte muessen bearbeitet werden',()=>{
 for(const key of ['about.project.principlesTitle','about.project.faqTitle','about.project.transparencyTitle']) assert(translation.includes(`"${key}"`));
});
check('Vier Farbdesigns weiterhin zentral verwendet',()=>{
 for(const key of ['useThemePalette','palette.card','palette.actionText','palette.textMuted']) assert(project.includes(key));
});
check('Keine statischen Pixelpositionen oder Datenzugriffe eingefuehrt',()=>{
 assert(!/position:\s*"absolute"|\bfetch\s*\(|AsyncStorage|saveList/.test(project));
});
check('Betroffene TypeScript-Dateien sind syntaktisch korrekt',()=>{
 for(const [file,text] of [['ProjectOverview.tsx',project],['AboutPage.tsx',shell]]){
  const out=ts.transpileModule(text,{fileName:file,compilerOptions:{jsx:ts.JsxEmit.ReactJSX, target:ts.ScriptTarget.ES2020}, reportDiagnostics:true});
  assert(!out.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error),file);
 }
});
console.log(`\n${passed}/${passed} Projekt-Kuerzungspruefungen bestanden.`);
