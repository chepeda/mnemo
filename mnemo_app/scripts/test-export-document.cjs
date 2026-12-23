const assert = require("node:assert/strict");
const { registerHooks } = require("node:module");
const { inflateRawSync } = require("node:zlib");

registerHooks({
  resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context); } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" || !specifier.startsWith(".")) throw error;
      return nextResolve(specifier + ".ts", context);
    }
  },
});

const { createDocumentModel, isRtlText, sourceLines } = require("../src/services/export/document/createDocumentModel.ts");
const { resolveDocumentLayout } = require("../src/services/export/document/resolveDocumentLayout.ts");
const { documentStyles } = require("../src/services/export/document/documentStyles.ts");
const { assertPdfFonts, pdfCodePoints, pdfFontCovers } = require("../src/services/export/document/documentFonts.ts");
assert.throws(() => assertPdfFonts([]), /Missing required local PDF fonts/);
assert.throws(() => pdfCodePoints("\u{1f642}"), /Unsupported PDF code point/);
const glyphs = pdfCodePoints("\u00df\u03b1\u05d0\u2211\u2082\n\t");
assert.deepEqual(glyphs, [0xdf, 0x3b1, 0x5d0, 0x2211, 0x2082]);
assert.equal(pdfFontCovers(glyphs, code => code === 0x5d0 ? 0 : 1), false);
assert.equal(pdfFontCovers(glyphs), false);
assert.equal(pdfFontCovers(glyphs, () => 1), true);
const { exportDocument } = require("../src/services/export/exportList.ts");

const entry = (value, mnemonics = [], displayDescription) => ({
  id: value, value, mnemonics, displayDescription,
});
const snapshot = (subtype, entries, overrides = {}) => ({
  name: "Number / list", displayName: "Number / list", category: "numbers",
  subtype, interfaceLanguage: "en", inheritanceMode: "custom",
  format: "mnemo-list", schemaVersion: 1, entries, ...overrides,
});

const templates = {
  compact: ["zeroToHundred", "thousands", "latinUppercase", "latinLowercase",
    "greekUppercase", "greekLowercase", "hebrew", "hiragana", "katakana", "specialCharacters"],
  standard: ["mathematicalSymbols", "physicalSymbols", "chemicalSymbols", "itSymbols"],
  wide: ["bashCommands", "gitBashCommands", "pythonFunctions", "codingSyntax"],
};
for (const [template, subtypes] of Object.entries(templates)) {
  for (const subtype of subtypes) {
    const layout = resolveDocumentLayout("science", subtype);
    assert.equal(layout.template, template);
    assert.equal(layout.orientation, template === "wide" ? "landscape" : "portrait");
    assert.deepEqual([layout.width, layout.height], template === "wide" ? [297, 210] : [210, 297]);
  }
}
assert.equal(resolveDocumentLayout("major").template, "compact");
assert.equal(resolveDocumentLayout("science", "toString").template, "standard");
assert.equal(createDocumentModel(snapshot("future", [entry("x")])).layout.template, "standard");
assert.deepEqual(documentStyles.page, { width: 210, height: 297, margin: 20 });
assert.equal(documentStyles.colors.accent, "#243B65");
assert.equal(documentStyles.colors.stripe, "#EDF1F7");
assert.equal(documentStyles.points.title, 22);
assert.equal(documentStyles.points.sign, 12);

const punctuation = [...".,:;!?'\"`()[]{}<>+-*/=%&|^~\\_@#$"];
const kana = ["hiragana", "katakana"].map(subtype => snapshot(subtype,
  require("../src/data/trainingAlphabets.json")[subtype].map(value =>
    entry(value, ["Test"], require("../src/data/letterPhonetics.json")[subtype][value].names.en)),
  { category: "letters" }));
const special = snapshot("specialCharacters", punctuation.map(value => entry(value)), { category: "letters" });
const specialModel = createDocumentModel(special);
assert.deepEqual(specialModel.compactPages.flatMap(page => [...page.left, ...page.right])
  .map(row => row.learning[0][0].text), punctuation);

const major = {
  ...snapshot(undefined, Array.from({ length: 1000 }, (_, i) => entry(String(i), i === 99 ? ["Puppe"] : []))),
  category: "major", majorLanguage: "de", secondaryLanguage: "en",
};
const extendedMajor = { ...major, entries: [...["0000", "000", "00"].map(value => entry(value, ["Zero"])), ...major.entries] };
const majorModel = createDocumentModel(major);
assert.equal(majorModel.layout.template, "compact");
assert.ok(majorModel.compactPages.length > 1);
assert.deepEqual(majorModel.compactPages.flatMap(page => [...page.left, ...page.right])
  .map(row => row.learning[0][0].text), major.entries.map(item => item.value));
assert.match(majorModel.details.join(" "), /1000 learning positions, 1 with associations/);
const short = createDocumentModel(snapshot("zeroToHundred", [entry("00"), entry("01"), entry("02"), entry("03")]));
assert.deepEqual(short.compactPages.map(page => [page.left.length, page.right.length]), [[2, 2]]);
const long = "W".repeat(9000);
assert.equal(createDocumentModel(snapshot("thousands", [entry("20000", [long])])).layout.template, "standard");
assert.equal(createDocumentModel(snapshot("zeroToHundred", [entry("00", ["A"])]), () => 10_000).layout.template, "standard");

const syntax = 'if x:\r\n\t  print("Ä, β")\n    return x';
const code = snapshot("codingSyntax", [entry(syntax, ["One", "", "  Two\ncontinued  "], "Python example")], {
  category: "science",
});
const original = structuredClone(code);
const doc = createDocumentModel(code);
assert.deepEqual(doc.rows[0].learning, [[{ text: syntax, style: "code" }], [{ text: "Python example", style: "body" }]]);
assert.deepEqual(doc.rows[0].associations.map(([run]) => run.text), code.entries[0].mnemonics);
assert.deepEqual(sourceLines(syntax), ['if x:', '\t  print("Ä, β")', '    return x']);
assert.deepEqual(code, original);

const chemistry = snapshot("chemicalSymbols", [
  { ...entry("He", ["Luftschiff", "Öl"], "He Helium"), meaning: "Edelgas", sharedOperatorKey: "he" },
  entry("∑", ["sum"], "Summation"),
  entry("H₂O", [], "Water"),
], { category: "science", interfaceLanguage: "de" });
const standard = createDocumentModel(chemistry);
assert.deepEqual(standard.rows[0].learning[0], [{ text: "He", style: "sign" }, { text: " Helium", style: "body" }]);
assert.equal(standard.rows[0].associations[0][0].text, "Luftschiff");
assert.equal(standard.footer, "Erstellt mit Mnemo");
assert.deepEqual(standard.rows[2].associations, []);

const hebrew = snapshot("hebrew", [
  entry("א", ["שלום (hello)"], "Alef"), entry("ב", ["β"], "Bet"),
], { category: "letters" });
const rtl = createDocumentModel(hebrew);
assert.ok(isRtlText("שלום (hello)"));
assert.ok(!isRtlText("hello שלום"));
assert.deepEqual(rtl.rows.map(row => row.learning[0][0].text), ["א", "ב"]);

// Read the ZIP central directory so verification works with deflated
// records and data descriptors, independently of docx's ZIP library.
function readZip(file) {
  const zip = Buffer.from(file);
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(end >= 0);
  const files = new Map();
  let pos = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    assert.equal(zip.readUInt32LE(pos), 0x02014b50);
    const method = zip.readUInt16LE(pos + 10);
    const size = zip.readUInt32LE(pos + 20);
    const nameSize = zip.readUInt16LE(pos + 28);
    const offset = zip.readUInt32LE(pos + 42);
    const name = zip.toString("utf8", pos + 46, pos + 46 + nameSize);
    const start = offset + 30 + zip.readUInt16LE(offset + 26) + zip.readUInt16LE(offset + 28);
    assert.ok(method === 0 || method === 8);
    const data = zip.subarray(start, start + size);
    files.set(name, (method === 8 ? inflateRawSync(data) : data).toString("utf8"));
    pos += 46 + nameSize + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
  }
  return files;
}

async function verifyDocx() {
  try {
    require.resolve("docx");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    console.log("BLOCKED: Actual DOCX ZIP/XML checks require the installed docx package.");
    return;
  }
  const pending = exportDocument(code);
  await assert.rejects(exportDocument(code), /already in progress/);
  const file = await pending;
  assert.equal(file.filename, "Number---list.docx");
  assert.equal(file.mimeType, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  const parts = readZip(file.content);
  const xml = parts.get("word/document.xml");
  assert.match(parts.get("[Content_Types].xml"), /wordprocessingml\.document\.main\+xml/);
  assert.match(xml, /<w:tbl>/);
  const pageSize = xml.match(/<w:pgSz\b[^>]*>/)?.[0];
  assert.ok(pageSize);
  assert.match(pageSize, /w:orient="landscape"/);
  assert.match(pageSize, /w:w="16838"/);
  assert.match(pageSize, /w:h="11906"/);
  assert.match(xml, /<w:tblHeader/);
  assert.match(xml, /<w:cantSplit/);
  assert.match(xml, /Noto Sans Mono/);
  assert.match(xml, /<w:br\b/);
  assert.match(xml, /<w:tab\b/);
  assert.ok(xml.includes("  print("));
  assert.match(parts.get("word/footer1.xml"), /PAGE/);
  assert.doesNotMatch(parts.get("word/_rels/document.xml.rels"), /TargetMode="External"/);
  for (const script of kana) {
    const xml = readZip((await exportDocument(script)).content).get("word/document.xml");
    for (const row of script.entries) {
      assert.ok(xml.includes(row.value));
      assert.ok(xml.includes(row.displayDescription));
    }
  }
  const extraDoc = readZip((await exportDocument(extendedMajor)).content).get("word/document.xml");
  assert.deepEqual([...extraDoc.matchAll(/<w:t[^>]*>(\d+)<\/w:t>/g)].map(match => match[1]), extendedMajor.entries.map(item => item.value));
  const majorFile = readZip((await exportDocument(major)).content).get("word/document.xml");
  const positions = [...majorFile.matchAll(/<w:t[^>]*>(\d+)<\/w:t>/g)].map(match => match[1]);
  assert.deepEqual(positions, major.entries.map(item => item.value));
  assert.match(majorFile, /<w:pageBreakBefore/);
  const specialXml = readZip((await exportDocument(special)).content).get("word/document.xml");
  assert.match(specialXml, /w:orient="portrait"/);
  const xmlEscapes = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  const docxSigns = [...specialXml.matchAll(/<w:t[^>]*>([^<]+)<\/w:t>/g)]
    .map(match => match[1].replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => xmlEscapes[name]))
    .filter(value => punctuation.includes(value));
  assert.deepEqual(docxSigns, punctuation);
  const signs = readZip((await exportDocument(chemistry)).content).get("word/document.xml");
  assert.match(signs, /He<\/w:t>/);
  assert.match(signs, /∑<\/w:t>/);
  assert.match(signs, /H₂O<\/w:t>/);
  const oversized = readZip((await exportDocument(snapshot("thousands", [entry("20000", [long])]))).content);
  assert.ok(oversized.get("word/document.xml").includes(long));
  const mixed = readZip((await exportDocument(hebrew)).content).get("word/document.xml");
  assert.match(mixed, /Noto Sans Hebrew/);
  assert.match(mixed, /<w:bidi/);
  assert.match(mixed, /<w:rtl/);
  assert.ok(mixed.includes("שלום"));
  console.log("Actual DOCX ZIP, editable tables, page fields, and source order passed.");
}

function extractMarkedText(content) {
  return [...content.matchAll(/\/ActualText <FEFF([0-9a-f]+)>/gi)].map(match =>
    match[1].match(/.{4}/g).map(code => String.fromCharCode(parseInt(code, 16))).join(""));
}

async function verifyPdf() {
  const fs = require("node:fs");
  const path = require("node:path");
  const packageDir = path.resolve(__dirname, "../node_modules");
  const directory = path.resolve(__dirname, "../assets/document-fonts");
  const faces = [
    ["sans", "normal", "NotoSans-Regular.ttf"], ["sans", "bold", "NotoSans-Bold.ttf"],
    ["mono", "normal", "NotoSansMono-Regular.ttf"],
    ["hebrew", "normal", "NotoSansHebrew-Regular.ttf"], ["math", "normal", "NotoSansMath-Regular.ttf"],
  ];
  try { require.resolve("jspdf"); } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    console.log("BLOCKED: Actual PDF checks require jsPDF.");
    return;
  }
  const { jsPDF } = require("jspdf");
  const map = [];
  const bidi = new jsPDF.__bidiEngine__({
    isInputVisual: false, isInputRtl: false, isOutputVisual: true, isOutputRtl: false,
  });
  assert.equal(bidi.doBidiReorder("A \u05d0\u05d1 B", map), "A \u05d1\u05d0 B");
  assert.deepEqual(map, [0, 1, 3, 2, 4, 5]);
  const { serializePdf } = require("../src/services/export/document/serializePdf.ts");
  function face(folder, [family, weight, filename]) {
    return { family, weight, filename, base64: fs.readFileSync(path.join(folder, filename)).toString("base64") };
  }
  const smokeFaces = [
    ["sans", "normal", "@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf"],
    ["sans", "bold", "@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf"],
    ["mono", "normal", "@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf"],
  ];
  if (smokeFaces.every(([, , file]) => fs.existsSync(path.join(packageDir, file)))) {
    // Existing app fonts exercise the PDF engine for Latin text only. They are
    // test inputs, never a substitute for the shipped Noto bundle.
    const fonts = smokeFaces.map(item => face(packageDir, item));
    const time = performance.now();
    const extraPdf = Buffer.from(await serializePdf(extendedMajor, fonts)).toString("latin1");
    assert.deepEqual(extractMarkedText(extraPdf).filter(value => /^\d+$/.test(value)), extendedMajor.entries.map(item => item.value));
    const majorPdf = Buffer.from(await serializePdf(major, fonts)).toString("latin1");
    assert.match(majorPdf, /^%PDF-/);
    assert.match(majorPdf, /%%EOF\s*$/);
    assert.match(majorPdf, /\/FontFile2\b/);
    assert.match(majorPdf, /\bBT\b[\s\S]*\bTj\b/);
    assert.doesNotMatch(majorPdf, /\/Subtype\s*\/Image\b/);
    const marks = extractMarkedText(majorPdf);
    assert.deepEqual(marks.filter(value => /^\d+$/.test(value)), major.entries.map(item => item.value));
    assert.ok(marks.filter(value => value.startsWith("Learn")).length > 2);
    assert.ok(marks.includes("Puppe"));
    assert.ok(marks.some(value => value.startsWith("Generated with Mnemo  |  2")));
    const oversized = snapshot("codingSyntax", [entry(syntax.replace("β", "b"), [long]), entry("001", ["Finish"])]);
    const file = Buffer.from(await serializePdf(oversized, fonts)).toString("latin1");
    const words = extractMarkedText(file);
    const box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(file);
    assert.ok(box && Number(box[1]) > Number(box[2]));
    assert.equal(words.filter(value => /^W+$/.test(value)).join(""), long);
    assert.ok(words.includes('      print("Ä, b")'));
    assert.equal(words.filter(value => value === "001").length, 1);
    assert.ok(words.includes("Finish"));
    assert.ok(words.filter(value => value === "Learning value").length > 1);
    await assert.rejects(serializePdf(snapshot("zeroToHundred", [entry("0", ["🙂"])]), fonts), /Unsupported PDF code point/);
    const greekMath = snapshot("mathematicalSymbols", [entry("\u2211", ["\u03b1 + \u03b2"], "Summation")]);
    const included = extractMarkedText(Buffer.from(await serializePdf(greekMath, fonts)).toString("latin1"));
    assert.ok(included.includes("\u2211 Summation"));
    assert.ok(included.includes("\u03b1 + \u03b2"));
    await assert.rejects(serializePdf(hebrew, fonts), /Missing PDF glyph coverage/);
    console.log("Actual PDF structure, Greek and math text, 1,000 ordered positions and wide continuation passed (" +
      Math.round(performance.now() - time) + " ms for the PDF smoke checks).");
  }
  if (!faces.every(([, , file]) => fs.existsSync(path.join(directory, file)))) {
    console.log("BLOCKED: Noto PDF glyph and mixed-direction checks require the bundled TrueType fixtures.");
    return;
  }
  const fonts = faces.map(item => face(directory, item));
  for (const font of fonts.filter(face => face.family === "sans" || face.family === "mono")) {
    const doc = new jsPDF();
    doc.addFileToVFS(font.filename, font.base64);
    doc.addFont(font.filename, font.filename, "normal");
    doc.setFont(font.filename);
    const metadata = doc.getFont().metadata;
    assert.ok(pdfFontCovers(pdfCodePoints(punctuation.join("")), metadata.characterToGlyph.bind(metadata)), font.filename);
  }
  const bytes = fs.readFileSync(path.join(directory, "NotoSansJP-Variable.ttf"));
  assert.equal(require("node:crypto").createHash("sha256").update(bytes).digest("hex"),
    "c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f");
  assert.equal(bytes.readUInt32BE(0), 0x10000);
  const tables = Array.from({ length: bytes.readUInt16BE(4) }, (_, i) =>
    bytes.toString("ascii", 12 + i * 16, 16 + i * 16));
  for (const tag of ["glyf", "loca", "cmap", "fvar", "gvar"]) assert.ok(tables.includes(tag));
  assert.match(fs.readFileSync(path.join(directory, "LICENSE-noto-sans-jp.txt"), "utf8"), /SIL Open Font License, Version 1.1/);
  const jp = face(directory, ["jp", "normal", "NotoSansJP-Variable.ttf"]);
  const coverage = new Set();
  for (const font of [jp]) {
    const doc = new jsPDF();
    doc.addFileToVFS(font.filename, font.base64);
    doc.addFont(font.filename, font.filename, "normal");
    doc.setFont(font.filename);
    for (const row of kana.flatMap(script => script.entries)) {
      if (doc.getFont().metadata.characterToGlyph(row.value.codePointAt(0)) > 0) coverage.add(row.value);
    }
  }
  assert.equal(coverage.size, 92);
  for (const script of kana) {
    const pdf = Buffer.from(await serializePdf(script, [...fonts, jp])).toString("latin1");
    const text = extractMarkedText(pdf).join("");
    for (const row of script.entries) {
      assert.ok(text.includes(row.value));
      const hex = row.value.charCodeAt(0).toString(16);
      assert.ok(pdf.includes("><" + hex + ">"), "Missing ToUnicode mapping for " + row.value);
    }
    assert.match(pdf, /\/ToUnicode/);
    assert.match(pdf, /\/FontFile2/);
  }
  const mixed = snapshot("hiragana", kana[0].entries.map(row =>
    entry(row.value, ["Tokyo 東京 Grüße", "アイウエオ\n" + "あ".repeat(150)])), { category: "letters" });
  const resultJP = await exportDocument(mixed, "pdf", async () => [...fonts, jp]);
  const japanesePdf = Buffer.from(resultJP.content).toString("latin1");
  const content = extractMarkedText(japanesePdf).join("");
  assert.ok(content.includes("Tokyo 東京 Grüße") && content.includes("アイウエオ"));
  assert.ok((japanesePdf.match(/\/Type \/Page\b/g) || []).length > 1);
  console.log("Actual Japanese PDF checks passed for 92 kana and mixed multiline pages.");
  const specialPdf = Buffer.from(await serializePdf(special, fonts)).toString("latin1");
  const box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(specialPdf);
  assert.ok(box && Number(box[1]) < Number(box[2]));
  assert.deepEqual(extractMarkedText(specialPdf).filter(text => punctuation.includes(text)), punctuation);
  const result = await exportDocument(hebrew, "pdf", () => Promise.resolve(fonts));
  assert.equal(result.mimeType, "application/pdf");
  assert.match(result.filename, /\.pdf$/);
  const words = extractMarkedText(Buffer.from(result.content).toString("latin1"));
  assert.ok(words.includes("שלום (hello)"));
  assert.ok(words.some(word => word.startsWith("א")));
  assert.ok(words.includes("β"));
  const codeText = extractMarkedText(Buffer.from(await serializePdf(code, fonts)).toString("latin1"));
  assert.ok(codeText.includes('      print("Ä, β")'));
  const science = extractMarkedText(Buffer.from(await serializePdf(chemistry, fonts)).toString("latin1"));
  assert.ok(science.includes("∑ Summation"));
  assert.ok(science.includes("H₂O Water"));
  console.log("Actual Noto PDF structural and logical text checks passed. Verify visually in a document reader.");
}

verifyDocx().then(verifyPdf).then(() => console.log("Document model, layout and data integrity passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
