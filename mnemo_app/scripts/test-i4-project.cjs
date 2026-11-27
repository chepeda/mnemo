/** I4: Projektseite, DE/EN, Farbsystem, Status und Hilfe-Sicherheit. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const project = read('src/components/about/ProjectOverview.tsx');
const about = read('src/components/about/AboutPage.tsx');
const translationSource = read('src/i18n/translations.ts');
const palette = read('src/theme/palette.ts');
const route = read('src/app/about/project.tsx');
let count = 0;
const check = (label, fn) => { fn(); console.log(`OK ${++count}: ${label}`); };

function entries(name) {
  const source = ts.createSourceFile('translations.ts', translationSource, ts.ScriptTarget.Latest, true);
  let result;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) {
      let init = node.initializer;
      while (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init)) init = init.expression;
      assert(ts.isObjectLiteralExpression(init));
      result = new Map();
      for (const prop of init.properties) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const key = prop.name.text;
        assert(!result.has(key), `${name}: duplicate key ${key}`);
        result.set(key, prop.initializer.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert(result, `${name} not found`);
  return result;
}
const de = entries('de');
const en = entries('en');
const projectKeys = [...new Set([...project.matchAll(/"(about\.project\.[A-Za-z0-9]+)"/g)].map(m => m[1]))];

check('Projekt-Unterseite verwendet unverändert die I1-Routen', () => {
  assert(route.includes('<AboutPage section="project" />'));
  assert(about.includes('section === "project" && <ProjectOverview />'));
  assert(about.includes('import ProjectOverview from "./ProjectOverview"'));
});
check('Kein redundanter Projekt-Platzhalter unter dem neuen Inhalt', () => {
  assert(about.includes('section === "research" && <ResearchEvidence />'));
  assert(!about.includes('copy.cards.map')); // No redundant cards after selected research list
  assert(!de.get('about.project.next').includes('folgen in I4'));
  assert(!en.get('about.project.next').includes('follow in I4'));
});
check('Lernmethode und Forschung bleiben unverändert eingebunden', () => {
  assert(about.includes('section === "method" && <LearningMethodGuide part="application" />'));
  assert(about.includes('section === "research" && <ResearchEvidence />'));
  assert(about.includes('onScroll={() => { if (selectedHelpId) selectHelp(null); }}'));
});
check('Vollständige identische Übersetzungs-Schlüssel in DE und EN', () => {
  assert.equal(de.size, en.size);
  for (const [key, value] of de) {
    assert(en.get(key)?.length > 0, `Missing English text for ${key}`);
    assert(value.length > 0, `Missing German text for ${key}`);
  }
});
check('Alle verwendeten I4-Texte existieren in beiden Sprachen', () => {
  assert(projectKeys.length >= 18, `Only ${projectKeys.length} project keys used`);
  for (const key of projectKeys) {
    assert(de.get(key)?.length > 0, `Missing DE key: ${key}`);
    assert(en.get(key)?.length > 0, `Missing EN key: ${key}`);
  }
});
check('Projektvision vermeidet unbelegte Betreiber- und Wirksamkeitsangaben', () => {
  assert.match(de.get('about.project.heroBody'), /Gedächtnistechniken/);
  assert.match(de.get('about.project.imaginationBody'), /Vorstellungskraft/);
  assert.match(en.get('about.project.heroBody'), /memory techniques/);
  assert.match(en.get('about.project.imaginationBody'), /imagination/);
  assert.match(de.get('about.project.transparencyBody'), /noch nicht durch eine eigene kontrollierte Studie/);
  assert.match(en.get('about.project.transparencyBody'), /not yet been demonstrated in a controlled study/);
  assert(!/Gründer|CEO|gegründet 20\d\d|unser Team aus/i.test(de.get('about.project.heroBody')));
});
check('Entfernte Prinzipien werden nicht mehr gerendert', () => {
  assert(!project.includes('const PRINCIPLES'));
  assert(!project.includes('about.project.principlesTitle'));
  assert(!project.includes('about.project.principlesIntro'));
  assert(!project.includes('principleGrid'));
});
check('Drei Meilensteine, nur Symbol-Listen als bereits verfügbar', () => {
  const statements = project.match(/\{ id: "(?:lists|dreamscapes|training)"[^\n]*available: (?:true|false) \}/g) || [];
  assert.equal(statements.length, 3);
  assert(statements[0].includes('id: "lists"') && statements[0].includes('available: true'));
  assert(statements[1].includes('id: "training"') && statements[1].includes('available: false'));
  assert(statements[2].includes('id: "dreamscapes"') && statements[2].includes('available: false'));
  for (const [catalog, prefix] of [[de, 'Modus'], [en, 'Mode']]) {
    assert.equal(catalog.get('about.project.milestoneTrainingTitle'), `${prefix} 2 · Training`);
    assert.equal(catalog.get('about.project.milestoneDreamscapesTitle'), `${prefix} 3 · Dreamscapes`);
  }
});
check('Pläne sind nicht als feste Veröffentlichungstermine ausgewiesen', () => {
  assert.match(de.get('about.project.roadmapNote'), /keine verbindlichen Veröffentlichungstermine/);
  assert.match(en.get('about.project.roadmapNote'), /not a commitment/);
  assert.match(de.get('about.project.milestoneDreamscapesBody'), /Geplant/);
});
check('FAQ und Transparenzblock sind vollständig aus der UI entfernt', () => {
  assert(!project.includes('const QUESTIONS'));
  assert(!project.includes('faqTitle'));
  assert(!project.includes('transparencyTitle'));
  assert(!project.includes('expandedQuestion'));
  assert(!project.includes('faqList'));
});
check('Projektseite behält ihre Mission und den sicheren Lernmethoden-Link', () => {
  for (const key of ['heroBody','missionBody','imaginationBody','methodLinkIntro']) {
    assert(project.includes(`about.project.${key}`));
  }
  assert(project.includes('disabled={isHelpMode}'));
  assert(project.includes('router.push("/about/method")'));
  assert(about.includes('section !== "project" && <Text style={[styles.next'));
});
check('Vier Themes über das zentrale Palettensystem unterstützt', () => {
  assert(project.includes('useThemePalette()'));
  for (const k of ['palette.panel','palette.card','palette.border','palette.borderStrong','palette.text','palette.textMuted','palette.mutedSurface','palette.action','palette.actionText']) {
    assert(project.includes(k), `Missing palette key ${k}`);
  }
  assert(!/#[0-9a-f]{3,8}\b/i.test(project), 'Hardcoded colors in project component');
  for (const id of ['classic','classicInverted','nightBlue','warmBeige']) assert(palette.includes(`${id}: {`));
});
check('Text und Statusbuttons haben in allen Themes ausreichenden Kontrast', () => {
  const get = (id, name) => {
    const start = palette.indexOf(`${id}: {`);
    const end = palette.indexOf('  },', start);
    assert(start >= 0 && end > start, `Palette ${id} missing`);
    const block = palette.slice(start, end);
    const match = block.match(new RegExp(`\\b${name}: \"(#[0-9a-fA-F]{6})\"`));
    assert(match, `${id}.${name} missing`);
    return match[1];
  };
  const lightness = hex => {
    const channel = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const [r, g, b] = channel.map(x => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [high, low] = [lightness(a), lightness(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  for (const id of ['classic', 'classicInverted', 'nightBlue', 'warmBeige']) {
    for (const [bg, fg] of [['card', 'text'], ['card', 'textMuted'], ['panel', 'text'], ['action', 'actionText']]) {
      assert(ratio(get(id, bg), get(id, fg)) >= 4.5, `${id}: low contrast ${bg}/${fg}`);
    }
  }
});
check('Flexible Layouts statt Bildschirm-koordinaten', () => {
  assert(project.includes('flexWrap: "wrap"'));
  assert(project.includes('flexBasis: 180'));
  assert(project.includes('minWidth: 0'));
  assert(!/position:\s*"absolute"|left:\s*\d|right:\s*\d/.test(project));
});
check('Keine Netzwerkaufrufe oder Veränderung gespeicherter Listen', () => {
  assert(!/\bfetch\(|Linking|AsyncStorage|saveList|loadList|updateSettings|axios|mnemonicApi/.test(project));
});

console.log(`\n${count}/${count} I4-Tests bestanden.`);
