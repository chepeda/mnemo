const assert = require("node:assert/strict");
const { registerHooks } = require("node:module");

// Resolve Expo-style extensionless imports for Node's TypeScript stripping.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" || !specifier.startsWith(".")) throw error;
      return nextResolve(specifier + ".ts", context);
    }
  },
});

const {
  createSymbolExportSnapshot, createMajorExportSnapshot,
} = require("../src/services/export/createExportSnapshot.ts");
const { exportList, exportFilename } = require("../src/services/export/exportList.ts");
const { translate } = require("../src/i18n/translations.ts");

function regular(items, overrides = {}) {
  return createSymbolExportSnapshot({
    name: "Number List 00-99",
    category: "numbers",
    subtype: "zeroToHundred",
    interfaceLanguage: "en",
    inheritanceMode: "custom",
    items,
    ...overrides,
  });
}

function roundTrip(snapshot) {
  const file = exportList(snapshot, "json");
  assert.equal(file.mimeType, "application/json;charset=utf-8");
  assert.deepEqual(JSON.parse(file.content), snapshot);
  assert.equal(file.content, exportList(snapshot, "json").content);
}

const numbers = ["0", "00", "001", "0100"].map((value, i) => ({
  id: "n" + i, value, mnemonics: i === 1 ? ["  Ähre 🌻 "] : i === 2 ? [""] : [],
}));
numbers[0].unrelatedSecret = "synthetic field excluded by whitelist";
const original = structuredClone(numbers);
const savedList = { id: "0001", createdAt: "2026-12-09T00:00:00.000Z", unrelatedSecret: "excluded" };
const numberSnapshot = regular(numbers, { savedList });
assert.deepEqual(numberSnapshot.savedList, { id: "0001", createdAt: savedList.createdAt });
assert.equal(numberSnapshot.schemaVersion, 1);
assert.equal(numberSnapshot.format, "mnemo-list");
assert.deepEqual(numberSnapshot.entries.map(entry => entry.value), ["00", "0", "001", "0100"]);
assert.deepEqual(numberSnapshot.entries.map(entry => entry.mnemonics), [["  Ähre 🌻 "], [], [""], []]);
assert.equal(regular([]), null);
roundTrip(numberSnapshot);
assert.ok(!exportList(numberSnapshot, "json").content.includes("unrelatedSecret"));
assert.deepEqual(numbers, original);
numbers[1].mnemonics[0] = "later edit";
assert.equal(numberSnapshot.entries[0].mnemonics[0], "  Ähre 🌻 ");

const greek = regular([{ id: "alpha", value: "α", transcription: "Alpha", mnemonics: ["Äpfel"] }],
  { category: "letters", subtype: "greekLowercase" });
roundTrip(greek);
assert.match(exportList(greek, "txt").content, /α Alpha - Äpfel/);
const chemical = regular([{ id: "he", value: "He", meaning: "Edelgas", mnemonics: ["Airship"] }],
  { name: "Chemistry", category: "science", subtype: "chemicalSymbols" });
assert.equal(chemical.entries[0].meaning, "Edelgas");
assert.equal(chemical.entries[0].displayDescription, "Helium");
assert.match(exportList(chemical, "txt").content, /He Helium - Airship/);
roundTrip(chemical);

const inherited = regular([{
  id: "operator", value: "∑", mnemonics: ["unsaved visible", "", "2nd"],
  sharedOperatorKey: "sum", sharedInheritanceEnabled: false,
  groupId: "001", groupRole: "primary", pairId: "0100", pairRole: "opening",
}], { category: "science", subtype: "mathematicalSymbols", inheritanceMode: "allOn" });
assert.equal(inherited.entries[0].sharedInheritanceEnabled, false);
assert.equal(inherited.entries[0].mnemonics[0], "unsaved visible");
assert.equal(inherited.inheritanceMode, "allOn");
roundTrip(inherited);

const code = 'for item in items:\r\n    print("α, ß")\n\tpass';
const long = "Ä".repeat(20_000);
for (const subtype of ["itSymbols", "bashCommands", "gitBashCommands", "pythonFunctions", "codingSyntax"]) {
  const snapshot = regular([{ id: subtype, value: code, meaning: "First\n  second", mnemonics: [long] }],
    { category: "science", subtype, interfaceLanguage: "de" });
  roundTrip(snapshot);
  const txt = exportList(snapshot, "txt");
  assert.equal(txt.mimeType, "text/plain;charset=utf-8");
  assert.ok(txt.content.includes('for item in items:\r\n      print("α, ß")\n  \tpass'));
  assert.ok(txt.content.includes("First\n    second - " + long));
  assert.match(txt.content, /Symbolische Kodierung/);
}

const assignment = { schemaVersion: 1, revision: 3, digits: [["S"], ["T"]] };
const entries = {
  "7": { value: "7", symbol: "Kuh", reviewed: true, source: "manual", assignmentRevision: 3 },
  "832": {
    value: "832", symbol: "Fisch Mond", kind: "two_word_reserve", source: "default",
    reviewed: false, assignmentRevision: 1, catalogVersion: "v10", scene: "Bild",
    parts: [{ value: 8, symbol: "Fisch", wordLanguage: "de" }, { value: 32, symbol: "moon", wordLanguage: "en" }],
  },
};
const drafts = { "7": "  Kühe  ", "999": "" };
const major = createMajorExportSnapshot({
  name: "MJ 0–999", interfaceLanguage: "en", language: "de", secondaryLanguage: "en",
  entries, drafts, profiles: [{ language: "de", profile: assignment }],
});
assert.equal(major.entries.length, 1003);
assert.deepEqual(major.entries.slice(0, 5).map(row => row.value), ["0000", "000", "00", "0", "1"]);
assert.deepEqual(major.entries[10], { value: "7", mnemonics: ["  Kühe  "], draft: true });
assert.deepEqual(major.entries[1002], { value: "999", mnemonics: [""], draft: true });
assert.deepEqual(major.entries[835].major.parts.map(part => part.value), ["8", "32"]);
assert.match(exportList(major, "txt").content, /Major language \(de \/ en\)/);
roundTrip(major);
assert.equal(entries[7].symbol, "Kuh");
assert.equal(drafts["7"], "  Kühe  ");
assignment.digits[0][0] = "Z";
assert.equal(major.assignments[0].digits[0][0], "S");

const risky = ["=x", "+x", "-x", "@x", "\tx", "\rx", "\u200B  =x", " ＋x", " \nplain"];
const csvSnapshot = regular([
  ...risky.map((value, i) => ({ id: String(i), value, mnemonics: [value] })),
  { id: "code", value: code, meaning: "comma, quote \"", mnemonics: ["", long] },
  { id: "empty", value: "001", mnemonics: [] },
], { name: "=title", category: "science", subtype: "codingSyntax" });
const csv = exportList(csvSnapshot, "csv");
assert.equal(csv.mimeType, "text/csv;charset=utf-8");
assert.equal(csv.content.charCodeAt(0), 0xFEFF);
// All fields are quoted. Read records without splitting on embedded line breaks.
const records = [];
let row = [];
let consumed = 1;
for (const match of csv.content.slice(1).matchAll(/"((?:[^"]|"")*)"(,|\r\n)/gy)) {
  row.push(match[1].replace(/""/g, '"'));
  consumed += match[0].length;
  if (match[2] === "\r\n") { records.push(row); row = []; }
}
assert.equal(consumed, csv.content.length);
const [headers, ...rows] = records;
const col = name => headers.indexOf(name);
assert.ok(rows.every(fields => fields.length === headers.length));
risky.forEach((value, i) => {
  assert.equal(rows[i][col("value")], "'" + value);
  assert.equal(rows[i][col("mnemonic")], "'" + value);
});
assert.equal(rows[0][col("list_name")], "'=title");
assert.equal(rows.at(-3)[col("value")], code);
assert.equal(rows.at(-3)[col("meaning")], 'comma, quote "');
assert.equal(rows.at(-2)[col("mnemonic")], long);
assert.equal(rows.at(-1)[col("value")], "001");
assert.deepEqual(rows.slice(-3).map(fields => fields[col("mnemonic_index")]), ["1", "2", ""]);
roundTrip(csvSnapshot);

assert.equal(exportFilename("Number List 00-99", "csv"), "Number-List-00-99.csv");
assert.equal(exportFilename("CON.txt", "csv"), "_CON.csv");
assert.equal(exportFilename("../\\<>?:", "json"), "mnemo-list.json");
assert.equal(exportFilename("a".repeat(500), "txt").length, 64);
assert.equal(exportFilename("Ähre.json", "txt"), "Ähre.txt");
assert.equal(translate("en", "export.export"), "Export");
assert.equal(translate("de", "export.export"), "Exportieren");
assert.equal(translate("en", "export.exportAs"), "Export as");
assert.equal(translate("de", "export.exportAs"), "Exportieren als");
assert.equal(translate("de", "export.noList"), "Keine Liste zum Exportieren verfügbar");
console.log("Export snapshots, TXT, CSV, JSON, filenames and translations passed.");

const punctuation = [...".,:;!?'\"`()[]{}<>+-*/=%&|^~\\_@#$"];
const subtype = "specialCharacters";
const items = punctuation.map(value => ({
  id: "letters:" + subtype + ":" + value, value, mnemonics: ["Image one", "Image two"],
}));
const special = regular(items, { name: "Letters · Special Characters", category: "letters", subtype });
roundTrip(special);
const text = exportList(special, "txt").content;
for (const value of punctuation) assert.ok(text.includes(value + " - Image one"));
const fields = line => [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)]
  .map(match => match[1].replace(/""/g, '"'));
const csvLines = exportList(special, "csv").content.trim().split("\r\n").slice(1);
assert.deepEqual(csvLines.map(line => fields(line)[7]), punctuation.flatMap(value => {
  const csvValue = /^[=+@-]$/.test(value) ? "'" + value : value;
  return [csvValue, csvValue];
}));
