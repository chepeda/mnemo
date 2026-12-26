const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = path.resolve(__dirname, "../src");
const read = file => fs.readFileSync(path.join(src, file), "utf8");

// The web delivery module can load during a static render without a document.
assert.equal(typeof globalThis.document, "undefined");
const { downloadExportFile } = require("../src/services/export/exportFile.web.ts");
const urls = [];
const events = [];
let blob;
let cleanup;
let clickFails = false;
const anchor = {
  click() {
    assert.equal(this.download, "list.json");
    assert.ok(this.hidden);
    assert.ok(urls.includes(this.href));
    events.push("click");
    if (clickFails) throw new Error("blocked");
  },
  remove() { events.push("remove"); },
};
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, "a");
    return anchor;
  },
  body: {
    appendChild(node) {
      assert.equal(node, anchor);
      events.push("append");
    },
  },
};
const createUrl = URL.createObjectURL;
const revokeUrl = URL.revokeObjectURL;
const schedule = globalThis.setTimeout;
URL.createObjectURL = value => {
  blob = value;
  const url = "blob:test-" + urls.length;
  urls.push(url);
  return url;
};
URL.revokeObjectURL = url => events.push("revoke " + url);
globalThis.setTimeout = (callback, delay) => {
  assert.ok(delay > 0);
  cleanup = callback;
};

async function checkBrowserDelivery() {
  try {
    const file = {
      filename: "list.json",
      mimeType: "application/json;charset=utf-8",
      content: '{"value":"001","symbol":"Ähre"}',
    };
    downloadExportFile(file);
    assert.equal(blob.type, file.mimeType);
    assert.equal(await blob.text(), file.content);
    assert.deepEqual(events, ["append", "click", "remove"]);
    cleanup();
    assert.equal(events.at(-1), "revoke blob:test-0");

    const bytes = Uint8Array.of(0x50, 0x4b, 0x03, 0x04, 0xff);
    downloadExportFile({ ...file, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: bytes.buffer });
    assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes);
    cleanup();
    assert.equal(events.at(-1), "revoke blob:test-1");

    clickFails = true;
    assert.throws(() => downloadExportFile(file), /blocked/);
    assert.equal(events.at(-1), "remove");
    cleanup();
    assert.equal(events.at(-1), "revoke blob:test-2");
  } finally {
    URL.createObjectURL = createUrl;
    URL.revokeObjectURL = revokeUrl;
    globalThis.setTimeout = schedule;
    delete globalThis.document;
  }
}

function checkMenuPosition() {
  const { getExportMenuPosition } = require("../src/components/export/exportMenuPosition.ts");
  const desktop = { left: 0, top: 0, width: 1200, height: 800 };
  const top = { left: 1050, right: 1130, top: 60, bottom: 104 };
  const below = getExportMenuPosition(top, desktop);
  assert.equal(below.left + below.width, top.right);
  assert.equal(below.top, top.bottom + 4);
  assert.equal(below.transform, undefined);

  const bottom = { ...top, top: 740, bottom: 784 };
  const above = getExportMenuPosition(bottom, desktop);
  assert.equal(above.top, bottom.top - 4);
  assert.equal(above.transform, "translateY(-100%)");
  assert.ok(above.top - above.maxHeight >= 8);

  const narrow = { left: 22, top: 32, width: 190, height: 250 };
  const clipped = { left: 174, right: 218, top: 148, bottom: 192 };
  const menu = getExportMenuPosition(clipped, narrow);
  assert.equal(menu.left, narrow.left + 8);
  assert.equal(menu.left + menu.width, narrow.left + narrow.width - 8);
  assert.ok(menu.maxHeight < 208);
  assert.equal(menu.transform, "translateY(-100%)");

  assert.equal(getExportMenuPosition(top, narrow), null);
  assert.equal(getExportMenuPosition({ ...top, top: -50, bottom: -6 }, desktop), null);
}

async function checkNativeDelivery() {
  const file = "services/export/exportFile.native.ts";
  const source = read(file);
  assert.match(source, /new Directory\(Paths.cache, "mnemo-exports"\)/);
  assert.match(source, /await destination\.write\(file\.content\);\s*await shareAsync/);
  assert.doesNotMatch(source, /\b(?:Blob|window|document|fetch|writeFileSync)\b/);

  let ts;
  try { ts = require("typescript"); } catch { return; }
  const compile = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const calls = [];
  let release;
  class Directory {
    constructor(parent, name) { this.uri = (parent.uri ?? parent) + "/" + name; this.name = name; }
    create() { calls.push(["directory", this.uri]); }
    list() { return [new Directory(this, "1-0"), new Directory(this, "unrelated")]; }
    delete() { calls.push(["delete", this.name]); }
  }
  class File {
    constructor(folder, name) { this.uri = folder.uri + "/" + name; }
    async write(data) {
      calls.push(["write", data]);
      await new Promise(resolve => { release = resolve; });
    }
  }
  const imports = {
    "expo-file-system": { Directory, File, Paths: { cache: { uri: "file:///cache" } } },
    "expo-sharing": {
      isAvailableAsync: async () => true,
      shareAsync: async (uri, options) => { calls.push(["share", uri, options.mimeType]); },
    },
  };
  const out = {};
  new Function("require", "exports", compile)(name => { assert.ok(imports[name]); return imports[name]; }, out);
  const text = "001\tÄhre\n";
  const first = out.shareExportFile({ filename: "list.csv", mimeType: "text/csv;charset=utf-8", content: text }, "Export");
  assert.deepEqual(calls.at(-1), ["write", text]);
  assert.ok(calls.some(call => call[0] === "delete" && call[1] === "1-0"));
  assert.ok(!calls.some(call => call[0] === "share" || call[1] === "unrelated"));
  release();
  await first;
  const firstUri = calls.at(-1)[1];
  assert.match(firstUri, /^file:\/\/\/cache\/mnemo-exports\/\d+-\d+\/list\.csv$/);
  assert.equal(calls.at(-1)[2], "text/csv");
  const content = Uint8Array.of(0x50, 0x4b, 0xff).buffer;
  const next = out.shareExportFile({ filename: "list.csv", mimeType: "text/csv", content }, "Export");
  assert.equal(calls.at(-1)[1], content);
  release();
  await next;
  assert.notEqual(calls.at(-1)[1], firstUri);
  assert.equal(calls.filter(call => call[0] === "delete").length, 2);
}

async function checkBundledPdfGate() {
  let ts;
  try { ts = require("typescript"); } catch { return; }
  const modules = [
    "NotoSans-Regular.ttf", "NotoSans-Bold.ttf", "NotoSansMono-Regular.ttf",
    "NotoSansHebrew-Regular.ttf", "NotoSansMath-Regular.ttf",
  ].map(name => "./document-fonts/" + name);
  const compiled = ts.transpileModule(read("services/export/document/pdfAssets.ts"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;

  function availability(keys) {
    const out = {};
    let assetReads = 0;
    const context = () => { assetReads++; };
    context.keys = () => keys;
    const imports = name => {
      assert.ok(name === "expo-asset" || name === "./documentFonts");
      return {};
    };
    imports.context = (_path, recursive, filter) => {
      assert.equal(recursive, true);
      assert.ok(modules.every(key => filter.test(key)));
      assert.ok(!filter.test("./images/NotoSans-Regular.ttf"));
      return context;
    };
    new Function("require", "exports", compiled)(imports, out);
    assert.equal(assetReads, 0, "Opening the menu does not load font bytes");
    return out.hasBundledPdfFonts;
  }

  assert.equal(availability([]), false);
  for (const missing of modules) assert.equal(availability(modules.filter(key => key !== missing)), false);
  assert.equal(availability(modules), true);
  const jp = "./document-fonts/NotoSansJP-Variable.ttf";
  const loaded = [];
  const imports = name => name === "expo-asset"
    ? { Asset: { fromModule: key => key } }
    : require("../src/services/export/document/documentFonts.ts");
  imports.context = (_path, _recursive, filter) => {
    assert.ok(filter.test(jp));
    return Object.assign(key => key, { keys: () => [...modules, jp] });
  };
  const loader = {};
  new Function("require", "exports", compiled)(imports, loader);
  const load = loader.createPdfFontLoader(async key => { loaded.push(key); return "data"; });
  assert.equal((await load({ entries: [{ value: "β", mnemonics: ["שלום"] }] })).length, 5);
  assert.ok(!loaded.includes(jp));
  assert.equal((await load({ entries: [{ value: "1", mnemonics: ["日本"] }] })).length, 6);
  assert.equal((await load({ entries: [{ value: "ア" }] })).length, 6);
  assert.equal(loaded.filter(key => key === jp).length, 1);
  assert.equal((await load({ entries: [] })).length, 5);
}

function checkFormatIconColors(palettes) {
  const icon = read("components/export/ExportFormatIcon.tsx");
  assert.match(icon, /from "expo-symbols"/);
  assert.match(icon, /"doc\.text"/);
  assert.match(icon, /"tablecells"/);
  assert.match(icon, /"curlybraces"/);
  for (const value of ["#D95757", "#4386CE", "#969CA8", "#299B68", "#D3A047"]) assert.ok(icon.includes(value));

  let ts;
  try { ts = require("typescript"); } catch { return; }
  const compile = ts.transpileModule(icon, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const out = {};
  new Function("require", "exports", compile)(() => ({}), out);
  const luminance = color => [1, 3, 5].reduce((sum, i, index) => {
    const value = parseInt(color.slice(i, i + 2), 16) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  for (const palette of palettes) {
    for (const format of ["pdf", "docx", "txt", "csv", "json"]) {
      const color = luminance(out.exportFormatColor(format, palette));
      for (const background of [palette.panel, palette.mutedSurface, palette.border]) {
        const surface = luminance(background);
        assert.ok((Math.max(color, surface) + 0.05) / (Math.min(color, surface) + 0.05) >= 3,
          format + " against " + background + " in " + palette.id);
      }
    }
  }
}

async function main() {
  await checkBrowserDelivery();
  await checkNativeDelivery();
  checkMenuPosition();
  await checkBundledPdfGate();

  const native = read("components/export/ListDownload.tsx");
  for (const format of ["txt", "csv", "json"]) assert.ok(native.includes('["' + format + '",'));
  assert.doesNotMatch(native, /\["(?:pdf|docx)",/);
  assert.match(native, /<ExportIcon/);
  assert.match(native, /<Modal transparent/);
  assert.match(native, /onDismiss=\{\(\) => \{ if \(Platform.OS === "ios"\) void deliverPending\(\)/);
  assert.match(native, /if \(!await isNativeExportAvailable\(\)\)/);
  assert.match(native, /if \(sharing\) return;/);
  assert.doesNotMatch(native, /\b(?:document|window|fetch)\b/);
  const web = read("components/export/ListDownload.web.tsx");
  assert.match(web, /aria-expanded=/);
  assert.match(web, /\["docx", "export\.docx"\]/);
  assert.match(web, /if \(ongoingExport\.current\) return;/);
  assert.match(web, /if \(format === "docx" \|\| format === "pdf"\)/);
  assert.match(web, /setExporting\(true\);[\s\S]*downloadExportFile\(await exportDocument\(snapshot, format, loadFonts\)\)/);
  assert.match(web, /finally \{\s*ongoingExport.current = false;\s*setExporting\(false\)/);
  assert.match(web, /event.key === "Escape"/);
  assert.match(web, /role=\{error \? "alert" : "status"\}/);
  assert.match(web, /setMenu\(null\);[\s\S]*createSnapshot\(\)/);
  assert.match(web, /hasBundledPdfFonts \? \[pdfChoice, \.\.\.choices\] : choices/);
  assert.match(web, /error instanceof PdfContentError/);
  assert.doesNotMatch(web, /\b(?:window|fetch)\b/);
  const fonts = read("services/export/document/loadPdfFonts.web.ts");
  assert.match(fonts, /url\.origin !== location\.origin/);
  assert.match(fonts, /credentials: "omit", redirect: "error"/);
  assert.doesNotMatch(read("services/export/document/loadPdfFonts.native.ts"), /\b(?:fetch|FileReader|window|document)\b/);
  assert.match(web, /aria-label=\{t\("export\.export"\)\}/);
  assert.match(web, /minHeight: 44, minWidth: 44/);
  assert.match(web, /flexShrink: 0, marginLeft: "auto"/);
  assert.match(web, /\.mnemo-export-icon \{ display: none; \}/);
  assert.match(web, /@media \(width < 600px\)[\s\S]*\.mnemo-export-label \{ display: none; \}[\s\S]*\.mnemo-export-icon \{ display: flex; \}/);
  assert.match(web, /className="mnemo-export-icon" aria-hidden="true"><ExportIcon color=\{palette\.text\}/);
  assert.match(web, /createPortal\(\s*<div ref=\{options\}/);
  assert.match(web, /host: trigger\.current\.ownerDocument\.body/);
  assert.match(web, /position: "fixed", zIndex: 100, overflowY: "auto"/);
  assert.match(web, /backgroundColor: palette\.panel/);
  assert.match(web, /\.mnemo-export-trigger:focus-visible,[\s\S]*outline: 2px solid currentColor/);
  assert.match(web, /page\.addEventListener\("pointerdown", onOutside, true\)/);
  assert.match(web, /!button\.contains\(target\) && !panel\.contains\(target\)/);
  assert.match(web, /view\.addEventListener\("scroll", reposition, true\)/);
  assert.match(web, /visual\?\.addEventListener\("resize", reposition\)/);
  assert.match(web, /view\.removeEventListener\("scroll", reposition, true\)/);
  assert.match(web, /panel\.querySelector\("button"\)\?\.focus/);
  assert.match(web, /event\.key === "Tab"[\s\S]*closeAndFocusTrigger\(\)/);
  assert.match(web, /border: "1px solid " \+ palette\.borderStrong, color: palette\.text, background: palette\.card/);
  const { THEME_PALETTES } = require("../src/theme/palette.ts");
  assert.deepEqual(Object.keys(THEME_PALETTES), ["classic", "classicInverted", "nightBlue", "warmBeige"]);
  for (const palette of Object.values(THEME_PALETTES)) {
    for (const token of ["text", "card", "panel", "borderStrong", "danger"]) assert.ok(palette[token]);
  }
  assert.match(web, /\.mnemo-export-option \{ background-color: transparent; border: 0; box-shadow: none; \}/);
  assert.match(web, /\.mnemo-export-option:hover \{ background-color: var\(--mnemo-export-hover\); \}/);
  assert.match(web, /\.mnemo-export-option:active/);
  assert.match(web, /display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 44/);
  assert.match(native, /option: \{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44[^\n]*\}/);
  assert.doesNotMatch(native, /option: \{[^\n]*(?:borderWidth|backgroundColor|shadow)/);
  assert.match(native, /pressed && \{ backgroundColor: palette\.border \}/);
  assert.match(native, /focusedFormat === format && \{ outlineColor: palette\.text/);
  for (const component of [web, native]) assert.match(component, /<ExportFormatIcon format=\{format\} palette=\{palette\}/);
  checkFormatIconColors(Object.values(THEME_PALETTES));
  const icon = read("components/export/ExportIcon.tsx");
  assert.match(icon, /from "expo-symbols"/);
  assert.match(icon, /ios: "square.and.arrow.up", android: "ios_share", web: "ios_share"/);

  const regular = read("app/index.tsx");
  const major = read("app/major/list.tsx");
  assert.match(regular, /style=\{styles\.listHeader\}[\s\S]*<Text style=\{\[styles\.listName, compactPhone && styles\.phoneTitle\]\}>[\s\S]*<ListDownload[\s\S]*<SymbolCategorySelector/);
  assert.match(regular, /listHeader: \{[^}]*flexDirection: "row",\s*alignItems: "center",\s*justifyContent: "space-between"/);
  assert.match(regular, /listTitleArea: \{ flex: 1, minWidth: 0/);
  assert.match(major, /<View style=\{styles\.titleRow\}>\s*<Text[^\n]*majorList[^\n]*<\/Text>\s*<ListDownload/);
  assert.match(major, /titleRow: \{ flexDirection: "row", alignItems: "center", justifyContent: "space-between"/);
  assert.match(major, /title: \{ \.\.\.typography\.sectionTitle, flex: 1, minWidth: 0/);
  for (const screen of [regular, major]) {
    assert.equal([...screen.matchAll(/<ListDownload\b/g)].length, 1);
    assert.doesNotMatch(screen, /<Text[^\n]*(?:styles\.listName|styles\.title)[^\n]*numberOfLines/);
  }
  assert.match(regular, /createSymbolExportSnapshot\(\{[\s\S]*inheritanceMode, items,/);
  assert.match(read("app/major/list.tsx"), /createMajorExportSnapshot\(\{[\s\S]*entries, drafts: draftsRef.current, profiles,/);
  for (const file of ["createExportSnapshot.ts", "exportList.ts", "exportFile.web.ts"]) {
    assert.doesNotMatch(read("services/export/" + file), /\b(?:fetch|AsyncStorage|OpenAI|requestListTemplate)\b/);
  }
  console.log("Browser and native delivery mocks, static safety and editor wiring passed.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
