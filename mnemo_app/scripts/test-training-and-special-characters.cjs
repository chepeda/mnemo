const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { registerHooks } = require("node:module");
const { resolve } = require("node:path");

const storage = "data:text/javascript," + encodeURIComponent(
  "const values = new Map(); export default {" +
  "getItem: async key => values.get(key) ?? null," +
  "setItem: async (key, value) => { values.set(key, value); } };"
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@react-native-async-storage/async-storage") {
      return { shortCircuit: true, url: storage, format: "module" };
    }
    try { return nextResolve(specifier, context); } catch (error) {
      if (!specifier.startsWith(".") || error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return nextResolve(specifier + ".ts", context);
    }
  },
  load(url, context, nextLoad) {
    if (url.endsWith("/trainingAlphabets.json") || url.endsWith("/letterPhonetics.json")) {
      return { shortCircuit: true, format: "module", source: "export default " + readFileSync(new URL(url), "utf8") };
    }
    return nextLoad(url, context);
  },
});

const { translate } = require("../src/i18n/translations.ts");
const { requestListTemplate } = require("../src/services/mnemonicApi.ts");
const { loadMode1Template } = require("../src/services/mode1Templates.ts");
const { loadStoredLists, saveStoredLists } = require("../src/services/listStorage.ts");
const { prepareItemsForSave, buildSavedListsAfterSave } = require("../src/services/mode1SaveService.ts");
const { generateMnemonicItems, getGenerationTargetItems, mergeGeneratedItems } =
  require("../src/services/mode1GenerationService.ts");
const { inheritSharedOperatorMnemonics, prepareSavedListItemsForEditing, synchronizeSharedOperators } =
  require("../src/utils/mode1ListHelpers.ts");
const { getAutomaticListName } = require("../src/utils/listName.ts");
const { createSymbolExportSnapshot } = require("../src/services/export/createExportSnapshot.ts");
const { exportList } = require("../src/services/export/exportList.ts");

const src = file => resolve(__dirname, "../src", file);
const layout = readFileSync(src("app/_layout.tsx"), "utf8");
const training = readFileSync(src("config/trainingNavigation.ts"), "utf8");
for (const route of ["training/index", "training/list-trainer", "training/survival", "training/classic", "training/account-number", "training/password"]) {
  assert.ok(existsSync(src("app/" + route + ".tsx")));
  assert.ok(layout.includes('name="' + route + '"'));
}
for (const destination of ["/training/list-trainer", "/training/survival", "/training/classic", "/training/account-number", "/training/password"]) {
  assert.ok(training.includes('"' + destination + '"'));
}
assert.ok(!existsSync(src("app/dreamscapes")));
assert.equal(translate("en", "training.listTrainer"), "List Trainer");
assert.equal(translate("de", "training.listTrainer"), "Listen-Trainer");
assert.equal(translate("en", "mode1.specialCharacters"), "Special Characters");
assert.equal(translate("de", "mode1.specialCharacters"), "Sonderzeichen");

async function main() {
  const { mockServer } = await import("../../mnemo_server/testSupport.mjs");
  const server = mockServer({ provider(payload, _options, batch) {
    const { values } = JSON.parse(payload.input[1].content);
    return { output_text: JSON.stringify({ items: values.map((value, i) => ({ value, symbol: "word-" + batch + "-" + i })) }) };
  } });
  server.run();
  globalThis.__DEV__ = true;
  process.env.EXPO_PUBLIC_API_URL = "http://localhost:3001";
  globalThis.fetch = async (url, options) => {
    const { done } = server.request(options.method ?? "GET", new URL(url).pathname, { raw: options.body });
    return done;
  };

  const subtype = "specialCharacters";
  const listType = "letters";
  const listName = getAutomaticListName(subtype, "en");
  const backendTemplate = await requestListTemplate(subtype);
  const fetchMock = globalThis.fetch;
  globalThis.fetch = () => { throw new Error("offline"); };
  const template = await loadMode1Template(subtype);
  assert.deepEqual(template.map(item => item.value), backendTemplate.map(item => item.value));
  const items = template.map(({ value, sharedOperatorKey }) => ({
    id: listType + ":" + subtype + ":" + value, value, mnemonics: [""], ...(sharedOperatorKey ? { sharedOperatorKey } : {}),
  }));
  assert.equal(items.length, 32);
  const savedLists = [
    { id: "math", name: "Math", listType: "science", subtype: "mathematicalSymbols", createdAt: "2026-01-01",
      items: [{ id: "math-plus", value: "+", sharedOperatorKey: "addition", mnemonics: ["Inherited cue"] },
        { id: "math-minus", value: "−", sharedOperatorKey: "subtraction", mnemonics: ["Math minus"] }] },
    { id: "it", name: "IT", listType: "science", subtype: "itSymbols", createdAt: "2026-01-01",
      items: [{ id: "it-plus", value: "+", sharedOperatorKey: "addition", mnemonics: ["Other cue"] },
        { id: "it-assignment", value: "=", mnemonics: ["Assignment"] }] },
  ];
  for (const mode of ["allOn", "custom"]) {
    const inherited = inheritSharedOperatorMnemonics(items, savedLists, mode, subtype);
    assert.deepEqual(inherited.find(item => item.value === "+").mnemonics, ["Inherited cue"]);
    assert.deepEqual(inherited.find(item => item.value === "-").mnemonics, [""]);
    assert.deepEqual(inherited.find(item => item.value === "=").mnemonics, [""]);
  }
  assert.deepEqual(inheritSharedOperatorMnemonics(items, savedLists, "allOff", subtype), items);
  const plus = items.find(item => item.value === "+");
  assert.deepEqual(inheritSharedOperatorMnemonics([{ ...plus, sharedInheritanceEnabled: false }], savedLists, "custom", subtype)[0].mnemonics, [""]);
  const manualPlus = { ...plus, mnemonics: ["Manual"] };
  assert.deepEqual(inheritSharedOperatorMnemonics([manualPlus], savedLists, "allOn", subtype)[0].mnemonics, ["Manual"]);
  assert.strictEqual(synchronizeSharedOperators(savedLists, [manualPlus], "allOn", subtype), savedLists);
  const specialDonor = { subtype, items: [manualPlus] };
  assert.deepEqual(inheritSharedOperatorMnemonics([{ ...savedLists[0].items[0], mnemonics: [] }],
    [specialDonor], "custom", "mathematicalSymbols")[0].mnemonics, ["Manual"]);
  assert.deepEqual(inheritSharedOperatorMnemonics(savedLists[0].items, [specialDonor], "allOn", "mathematicalSymbols"), savedLists[0].items);
  globalThis.fetch = fetchMock;

  const quote = items.find(item => item.value === '"');
  quote.mnemonics = ["  Camera  ", "Spotlight", ""];
  const generated = await generateMnemonicItems({
    selectedListType: listType, selectedSubtype: subtype, targetItems: getGenerationTargetItems(items, "remaining"),
    currentItems: items, enabledCategories: ["general"], language: "en", symbolHistory: {}, savedLists,
  });
  const prepared = prepareItemsForSave(mergeGeneratedItems(items, generated));
  assert.equal(generated.length, 31);
  assert.deepEqual(prepared.map(item => item.value), template.map(item => item.value));
  assert.deepEqual(prepared.find(item => item.id === quote.id).mnemonics, ["Camera", "Spotlight"]);
  globalThis.fetch = () => { throw new Error("offline"); };
  const { updatedLists, savedListId } = buildSavedListsAfterSave({
    savedLists, editingListId: null, listName, listType, subtype, items: prepared, inheritanceMode: "allOn",
  });
  await saveStoredLists(updatedLists);
  const loaded = await loadStoredLists();
  assert.deepEqual(JSON.parse(JSON.stringify(loaded.slice(0, 2))), savedLists);
  const saved = loaded.find(item => item.id === savedListId);
  assert.equal(saved.listType, listType);
  assert.equal(saved.subtype, subtype);
  assert.equal(saved.name, listName);
  assert.deepEqual(JSON.parse(JSON.stringify(prepareSavedListItemsForEditing(saved))), JSON.parse(JSON.stringify(prepared)));
  const exported = exportList(createSymbolExportSnapshot({
    name: listName, subtype, category: listType, interfaceLanguage: "en", inheritanceMode: "allOn", items: saved.items,
  }), "json");
  assert.deepEqual(JSON.parse(exported.content).entries.map(item => item.value), template.map(item => item.value));
  const expected = [...".,:;!?'\"`()[]{}<>+-*/=%&|^~\\_@#$"];
  assert.deepEqual(template.map(row => row.value), expected);
  assert.deepEqual([...expected].sort(), Array.from({ length: 94 }, (_, i) => String.fromCharCode(i + 33)).filter(c => !/[a-z0-9]/i.test(c)));
  const old = saved.items.map(row => ({ ...row, mnemonics: ["cue " + row.value] })).sort((a,b) => a.value.charCodeAt(0) - b.value.charCodeAt(0));
  await saveStoredLists([{ ...saved, items: old }]);
  const again = await loadStoredLists();
  assert.deepEqual(again, await loadStoredLists());
  assert.deepEqual(again[0].items.map(row => row.value), expected);
  for (const row of again[0].items) {
    assert.equal(row.id, old.find(item => item.value === row.value).id);
    assert.deepEqual(row.mnemonics, ["cue " + row.value]);
  }
  console.log("Training destinations and Special Characters generation, editing and storage round trip passed.");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
