/* Vor-C: Designpalette, Speicherung und Bestandsschutz, ohne App-Daten zu ändern. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
let checks = 0;
function test(name, fn) {
  return Promise.resolve().then(fn).then(() => {
    console.log('OK  ' + name); checks++;
  });
}
function loadTS(rel, mocks = {}) {
  const code = ts.transpileModule(read(rel), { fileName: rel,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  const requireMock = id => { if (Object.hasOwn(mocks,id)) return mocks[id]; throw Error(`Unexpected import: ${id}`); };
  new Function('module','exports','require',code)(mod,mod.exports,requireMock);
  return mod.exports;
}
function luminance(color) {
  const v = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));
  return v[0]*.2126+v[1]*.7152+v[2]*.0722;
}
function contrast(fore,back) {
 const a=luminance(fore), b=luminance(back);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
(async()=>{
  const { THEME_PALETTES, themeExistingColor } = loadTS('src/theme/palette.ts');
  const { translations, translate } = loadTS('src/i18n/translations.ts');
  await test('Vier eigenständige Farbschemata vorhanden',()=>{
    assert.deepEqual(Object.keys(THEME_PALETTES).sort(),['classic','classicInverted','nightBlue','warmBeige'].sort());
    assert.equal(THEME_PALETTES.warmBeige.background.toUpperCase(),'#E4C3B1');
  });
  await test('Klassisch übernimmt bisherige Originalfarben unverändert',()=>{
    assert.equal(themeExistingColor('#272727','backgroundColor','backButton',THEME_PALETTES.classic),'#272727');
    assert.equal(themeExistingColor('#f4f4f4','backgroundColor','safeArea',THEME_PALETTES.classic),'#f4f4f4');
  });
  await test('Nachtblau: Hintergrund dunkel, Schrift hell, Karten unterscheidbar',()=>{
    const p=THEME_PALETTES.nightBlue;
    assert.equal(themeExistingColor('#f4f4f4','backgroundColor','safeArea',p),p.background);
    assert.equal(themeExistingColor('#1c1c1c','color','listName',p),p.text);
    assert.ok(contrast(p.text,p.background)>=7);
    assert.ok(contrast(p.text,p.card)>=7);
  });
  await test('Beige: ursprüngliche weiße Schrift auf dunklen Buttons bleibt weiß auf Orange',()=>{
    const p=THEME_PALETTES.warmBeige;
    assert.equal(themeExistingColor('#272727','backgroundColor','backButton',p),p.action);
    assert.equal(themeExistingColor('#ffffff','color','backButtonText',p),p.actionText);
    assert.ok(contrast(p.actionText,p.action)>=4.5,'Button-Text braucht AA-Kontrast');
  });
  await test('Beige: heller Hintergrund und dunkler Fließtext kontrastieren',()=>{
    const p=THEME_PALETTES.warmBeige;
    assert.ok(contrast(p.text,p.background)>9);
    assert.ok(contrast(p.text,p.card)>11);
  });
  await test('Farben transparent oder halbtransparent bleiben erhalten',()=>{
    const p=THEME_PALETTES.nightBlue;
    assert.equal(themeExistingColor('transparent','backgroundColor','choice',p),'transparent');
    assert.equal(themeExistingColor('rgba(0,0,0,0.35)','backgroundColor','backdrop',p),'rgba(0,0,0,0.35)');
  });
  await test('Erscheinungsbild-Texte DE/EN vollständig',()=>{
    assert.deepEqual(Object.keys(translations.de).sort(),Object.keys(translations.en).sort());
    assert.equal(translate('de','settings.appearance'),'Erscheinungsbild');
    assert.equal(translate('en','settings.appearance'),'Appearance');
    for(const k of ['settings.themeClassic','settings.themeClassicInverted','settings.themeNightBlue','settings.themeWarmBeige']) {
      assert.ok(translate('de',k));assert.ok(translate('en',k));
    }
  });
  let memory=null;
  const storage=loadTS('src/services/settingsStorage.ts',{
    '@react-native-async-storage/async-storage':{__esModule:true,default:{
      async getItem(key){assert.equal(key,'@mnemo_app_settings_v1');return memory;},
      async setItem(key,val){assert.equal(key,'@mnemo_app_settings_v1');memory=val;}
    }}
  });
  await test('Alte Einstellungen ohne theme behalten Deutsch und Vererbungsmodus',async()=>{
    memory=JSON.stringify({inheritanceMode:'allOff', language:'en'});
    assert.deepEqual(await storage.loadAppSettings(),{inheritanceMode:'allOff',language:'en',theme:'nightBlue',majorSystemEnabled:false,majorSystemLanguage:'de',majorSystemSecondaryLanguage:null});
  });
  await test('Classic invertiert: dunkles Grau mit klar lesbarer weißer Schrift',()=>{
    const p=THEME_PALETTES.classicInverted;
    assert.equal(p.actionText,'#FFFFFF');
    assert.ok(contrast(p.text,p.background)>=7,'Text zu Hintergrund');
    assert.ok(contrast(p.text,p.card)>=7,'Text zu Karten');
    assert.ok(contrast(p.actionText,p.action)>=7,'Weiße Hauptbutton-Schrift');
    assert.ok(contrast(p.actionText,p.secondaryAction)>=7,'Weiße Sekundärbutton-Schrift');
    assert.equal(themeExistingColor('#ffffff','color','backButtonText',p),'#FFFFFF');
    assert.equal(themeExistingColor('#272727','backgroundColor','backButton',p),p.action);
  });
  await test('Kein gespeichertes Theme verwendet Nachtblau, gespeichertes Classic bleibt erhalten',async()=>{
    memory=JSON.stringify({inheritanceMode:'custom', language:'de'});
    assert.equal((await storage.loadAppSettings()).theme,'nightBlue');
    memory=JSON.stringify({inheritanceMode:'custom', language:'de', theme:'classic'});
    assert.equal((await storage.loadAppSettings()).theme,'classic');
  });
  await test('Themewechsel speichert neues Design dauerhaft und erhält übrige Einstellungen',async()=>{
    const before={inheritanceMode:'allOn', language:'en',theme:'warmBeige',majorSystemEnabled:true,majorSystemLanguage:'en',majorSystemSecondaryLanguage:'de'};
    await storage.saveAppSettings(before);
    assert.deepEqual(await storage.loadAppSettings(),before);
    await storage.saveAppSettings({...before,theme:'nightBlue'});
    assert.deepEqual(await storage.loadAppSettings(),{...before,theme:'nightBlue'});
  });
  await test('Ungültiger Designwert fällt sicher auf Nachtblau zurück',async()=>{
    memory=JSON.stringify({inheritanceMode:'custom',language:'de',theme:'unknown'});
    const result=await storage.loadAppSettings();
    assert.equal(result.theme,'nightBlue');
  });
  await test('Einstellungsseite steuert Theme und Live-Provider ohne Speichern-Taste',()=>{
    const settings=read('src/app/settings.tsx');
    assert.match(settings,/selected=\{settings\.theme === option\.value\}/);
    assert.match(settings,/updateSettings\(\{ theme: option\.value \}\)/);
    assert.match(read('src/theme/useThemeStyles.ts'),/useAppSettings\(\)/);
  });
  await test('Editor, Drawer, Dialoge und Einstellungsseite verwenden die dynamischen Stile',()=>{
    for(const f of ['src/app/index.tsx','src/app/settings.tsx','src/components/navigation/MnemoDrawer.tsx',
      'src/components/mode1/MnemonicListEditor.tsx','src/components/mode1/ListGenerationControls.tsx',
      'src/components/mode1/Mode1Dialogs.tsx','src/components/mode1/SymbolCategorySelector.tsx']){
      assert.match(read(f),/useThemedStyles\(baseStyles\)/,f);
    }
  });
  console.log(`\nVor-C Farbdesigns: ${checks} Prüfungen bestanden, 0 Fehler.`);
})().catch(e=>{console.error(e);process.exitCode=1});
