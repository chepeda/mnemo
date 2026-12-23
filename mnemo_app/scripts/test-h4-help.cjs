/** H4: Einstellungs-Hilfe, DE/EN, Farbkontrast und sicheres Bedienen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const source = {
  settings: read('src/app/settings.tsx'),
  topics: read('src/components/help/helpTopics.ts'),
  spot: read('src/components/help/HelpSpot.tsx'),
  popover: read('src/components/help/HelpPopover.tsx'),
  palette: read('src/theme/palette.ts'),
  context: read('src/context/HelpContext.tsx'),
};
function loadPureTS(relativeFile) {
  const code = ts.transpileModule(read(relativeFile), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const sandbox = { exports: {} };
  vm.runInNewContext(code, sandbox, { filename: relativeFile });
  return sandbox.exports;
}
const { HELP_TOPICS } = loadPureTS('src/components/help/helpTopics.ts');
const { THEME_PALETTES } = loadPureTS('src/theme/palette.ts');
function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16) / 255);
  const linear = rgb.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055)/1.055) ** 2.4);
  return linear[0]*0.2126 + linear[1]*0.7152 + linear[2]*0.0722;
}
function contrast(a,b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
const settingIds = ['settings.inheritance','settings.language','settings.appearance'];
const tests = [
  ['three new Settings topics are present', () => {
    for (const id of settingIds) assert(id in HELP_TOPICS, id);
    assert.equal(Object.keys(HELP_TOPICS).length, 14);
  }],
  ['all topics contain substantial German and English texts', () => {
    for (const [id, topic] of Object.entries(HELP_TOPICS)) {
      for (const lang of ['de','en']) {
        assert(topic[lang].title.length >= 3, `${id}/${lang} title`);
        assert(topic[lang].body.length > 60, `${id}/${lang} body`);
      }
      assert.notEqual(topic.de.body,topic.en.body,`${id} not translated`);
    }
  }],
  ['inheritance explanation covers custom / on / off', () => {
    const tip = HELP_TOPICS['settings.inheritance'];
    assert.match(tip.de.body, /Benutzerdefiniert/);
    assert.match(tip.de.body, /Alle an/);
    assert.match(tip.de.body, /Alle aus/);
    assert.match(tip.en.body, /Custom/);
  }],
  ['language help warns that mnemonics are not translated', () => {
    assert.match(HELP_TOPICS['settings.language'].de.body, /nicht übersetzt/);
    assert.match(HELP_TOPICS['settings.language'].en.body, /not translated/);
  }],
  ['appearance help includes all four themes and persistence', () => {
    const tip=HELP_TOPICS['settings.appearance'];
    for (const name of ['Klassisch','Classic invertiert','Nachtblau','Sandbeige']) assert(tip.de.body.includes(name));
    assert.match(tip.de.body,/gespeichert/);
  }],
  ['settings screen imports reusable help spot and context', () => {
    assert.match(source.settings,/import HelpSpot from/);
    assert.match(source.settings,/import \{ useHelp \}/);
    assert.match(source.settings,/useHelp\(\)/);
  }],
  ['one anchor per settings section, attached to its heading', () => {
    for (const id of settingIds) {
      assert.equal((source.settings.match(new RegExp(`<HelpSpot id="${id.replace('.','\\.')}" \\/>`, 'g'))||[]).length,1,id);
    }
    assert.equal((source.settings.match(/<View style=\{styles\.helpHeadingAnchor\}>/g)||[]).length,3);
    assert.match(source.settings,/helpHeadingAnchor: \{[\s\S]*?position: "relative"/);
  }],
  ['settings scroll closes any stale information card', () => {
    assert.match(source.settings,/onScroll=\{\(\) => \{ if \(selectedHelpId\) selectHelp\(null\); \}\}/);
    assert.match(source.settings,/scrollEventThrottle=\{16\}/);
  }],
  ['choices are locked during help, without visually dimming them', () => {
    assert.match(source.settings,/disabled=\{disabled \|\| lockedForHelp\}/);
    assert.match(source.settings,/disabled && styles\.choiceDisabled/);
    // Each option group must lock its choices, including both Major System groups.
    const choices = source.settings.match(/<SettingsChoice\b[\s\S]*?\/>/g) || [];
    assert.equal(choices.length, 7);
    for (const field of ['inheritanceMode', 'language', 'mnemonicLanguage', 'majorSystemEnabled', 'majorSystemLanguage', 'theme']) {
      const matching = choices.filter(choice => choice.includes(`selected={settings.${field} === option.value}`));
      assert.equal(matching.length, 1, field);
      assert.match(matching[0], /lockedForHelp=\{isHelpMode\}/, field);
      assert.match(matching[0], /disabled=\{!isLoaded\}/, field);
    }
    const automatic = choices.find(choice => choice.includes('selected={!settings.mnemonicLanguage}'));
    assert.match(automatic, /lockedForHelp=\{isHelpMode\}/);
    assert.match(automatic, /disabled=\{!isLoaded\}/);
  }],
  ['no settings are changed by a help spot click', () => {
    assert(!/updateSettings\(|saveAppSettings\(|fetch\(/.test(source.spot));
  }],
  ['help points visible only in help mode', () => {
    assert.match(source.spot,/if \(!isHelpMode\) return null/);
  }],
  ['popover tracks active language and theme', () => {
    assert.match(source.popover,/const \{ language \} = useI18n\(\)/);
    assert.match(source.popover,/const palette = useThemePalette\(\)/);
    assert.match(source.popover,/HELP_TOPICS\[selectedHelpId as HelpTopicId\]\[language\]/);
  }],
  ['help mode preserves selection across screens', () => {
    assert.match(source.context,/const \[isHelpMode, setIsHelpMode\] = useState\(false\)/);
    assert.match(source.popover,/\[pathname, selectHelp\]/);
  }],
  ['four themes exist', () => {
    assert.deepEqual(Object.keys(THEME_PALETTES).sort(), ['classic','classicInverted','nightBlue','warmBeige'].sort());
  }],
  ['all four dot colors have >=3:1 contrast against their backgrounds', () => {
    for (const [id,p] of Object.entries(THEME_PALETTES)) {
      const accent = id === 'warmBeige' ? p.action : p.accent;
      assert(contrast(accent,p.card) >= 3, `${id}: ${contrast(accent,p.card).toFixed(2)}:1`);
    }
    assert.match(source.spot,/palette\.id === "warmBeige" \? palette\.action : palette\.accent/);
    assert.match(source.spot,/shadowColor: helpAccent/);
  }],
  ['popover heading has >=4.5:1 contrast in all themes', () => {
    for (const [id,p] of Object.entries(THEME_PALETTES)) {
      assert(contrast(p.text,p.panel) >= 4.5, `${id}: ${contrast(p.text,p.panel).toFixed(2)}:1`);
    }
  }],
  ['popover body has >=4.5:1 contrast in all themes', () => {
    for (const [id,p] of Object.entries(THEME_PALETTES)) {
      assert(contrast(p.textMuted,p.panel) >= 4.5, `${id}: ${contrast(p.textMuted,p.panel).toFixed(2)}:1`);
    }
  }],
  ['help button is readable in all themes', () => {
    for (const [id,p] of Object.entries(THEME_PALETTES)) {
      assert(contrast(p.actionText,p.action) >= 4.5, `${id}: ${contrast(p.actionText,p.action).toFixed(2)}:1`);
    }
  }],
  ['H4 leaves list storage and backend untouched', () => {
    assert(!/AsyncStorage|OPENAI_API_KEY|fetch\(/.test(source.topics+source.spot));
  }],
];
let passed=0;
for (const [label,fn] of tests) {
  try { fn(); passed++; console.log(`OK  ${label}`); }
  catch(e){ console.error(`FAIL  ${label}: ${e.message}`); process.exitCode=1; }
}
console.log(`H4: ${passed}/${tests.length} Prüfungen bestanden.`);
