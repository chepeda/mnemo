/**
 * Mnemo B2 – Sprachkatalog, Settings-Speicherung und UI-Anbindung.
 * Der Test verwendet einen In-Memory-AsyncStorage-Mock und verändert keine App-Daten.
 * Im Projektordner ausführen: node scripts/test-b2-language.cjs
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
let passed = 0;
function check(name, fn) {
  return Promise.resolve().then(fn).then(() => {
    passed++;
    console.log(`OK ${name}`);
  });
}

function compileCommonJs(relativePath, moduleOverrides = {}) {
  const filepath = path.join(root, relativePath);
  const source = fs.readFileSync(filepath, "utf8");
  const { outputText, diagnostics = [] } = ts.transpileModule(source, {
    fileName: filepath,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  assert.equal(diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0,
    `Transpilierungsfehler in ${relativePath}`);
  const mod = { exports: {} };
  const mockRequire = (name) => {
    if (Object.prototype.hasOwnProperty.call(moduleOverrides, name)) {
      return moduleOverrides[name];
    }
    throw new Error(`Unerwarteter Import im Test: ${name}`);
  };
  new Function("module", "exports", "require", outputText)(mod, mod.exports, mockRequire);
  return mod.exports;
}

(async () => {
  const { translations, translate } = compileCommonJs("src/i18n/translations.ts");
  await check("Deutsch/Englisch haben identische Übersetzungsschlüssel", () => {
    assert.deepEqual(Object.keys(translations.de).sort(), Object.keys(translations.en).sort());
  });
  await check("Einstellungsseite ist in beiden Sprachen übersetzbar", () => {
    assert.equal(translate("de", "settings.title"), "Einstellungen");
    assert.equal(translate("en", "settings.title"), "Settings");
    assert.equal(translate("en", "settings.language"), "Language");
    assert.ok(translate("en", "settings.inheritanceNoticeText").includes("Custom"));
  });
  await check("Alle Platzhalter passen zwischen Deutsch und Englisch", () => {
    for (const key of Object.keys(translations.de)) {
      const params = text => [...text.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)]
        .map(x => x[1]).sort();
      assert.deepEqual(params(translations.de[key]), params(translations.en[key]), key);
    }
  });

  let memory = null;
  const mockStorage = {
    async getItem(key) { assert.equal(key, "@mnemo_app_settings_v1"); return memory; },
    async setItem(key, value) { assert.equal(key, "@mnemo_app_settings_v1"); memory = value; },
  };
  const storage = compileCommonJs("src/services/settingsStorage.ts", {
    "@react-native-async-storage/async-storage": { __esModule: true, default: mockStorage },
  });
  await check("Englisch ist die Standardsprache für neue Nutzer", async () => {
    assert.deepEqual(await storage.loadAppSettings(), { inheritanceMode: "custom", language: "en", theme: "nightBlue", majorSystemEnabled: false, majorSystemLanguage: "de", majorSystemSecondaryLanguage: null });
  });
  await check("Deutsch und globale Vererbung werden zusammen gespeichert", async () => {
    await storage.saveAppSettings({ ...(await storage.loadAppSettings()), language: "de", inheritanceMode: "allOff" });
    assert.deepEqual(await storage.loadAppSettings(), { inheritanceMode: "allOff", language: "de", theme: "nightBlue", majorSystemEnabled: false, majorSystemLanguage: "de", majorSystemSecondaryLanguage: null });
  });
  await check("Ungültige Sprache fällt sicher auf Englisch zurück", async () => {
    memory = JSON.stringify({ language: "xx", inheritanceMode: "allOn" });
    assert.deepEqual(await storage.loadAppSettings(), { language: "en", inheritanceMode: "allOn", theme: "nightBlue", majorSystemEnabled: false, majorSystemLanguage: "de", majorSystemSecondaryLanguage: null });
  });
  await check("Sprachauswahl ist mit dem gespeicherten Setting verbunden", () => {
    const source = fs.readFileSync(path.join(root, "src/app/settings.tsx"), "utf8");
    assert.match(source, /const\s*\{\s*t\s*\}\s*=\s*useI18n\(\)/);
    assert.match(source, /selected=\{settings\.language\s*===\s*option\.value\}/);
    assert.match(source, /updateSettings\(\{\s*language:\s*option\.value\s*\}\)/);
    assert.match(source, /disabled=\{!isLoaded\}/);
  });
  console.log(`\nB2 bestanden: ${passed} Prüfungen, 0 Fehler.`);
})().catch(error => {
  console.error("B2-Test fehlgeschlagen:", error);
  process.exitCode = 1;
});
