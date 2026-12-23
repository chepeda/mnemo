const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.join(__dirname, "../src");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const { validate } = require("react-native-web/dist/cjs/exports/StyleSheet/validate");

// Walk stylesheet declarations and inline styles, excluding unrelated recall settings.
let checked = 0;
for (const file of fs.readdirSync(root, { recursive: true }).filter(f => /\.tsx?$/.test(f))) {
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  function visit(node, style = false) {
    style ||= (ts.isCallExpression(node) && node.expression.getText(tree) === "StyleSheet.create") ||
      (ts.isJsxAttribute(node) && node.name.getText(tree) === "style");
    if (ts.isPropertyAssignment(node)) {
      const key = node.name.getText(tree).replace(/['"]/g, "");
      if (key === "writingDirection" || (key === "direction" && style)) {
        const value = ts.isStringLiteral(node.initializer) ? node.initializer.text : "auto";
        const declaration = { [key]: value };
        validate(declaration);
        assert.equal(declaration[key], value, file);
        checked++;
      }
    }
    ts.forEachChild(node, child => visit(child, style));
  }
  visit(tree);
}
assert.ok(checked >= 10);
const editor = read("components/mode1/MnemonicListEditor.tsx");
assert.match(editor, /kanaGlyph: \{ writingDirection: "ltr"/);
assert.match(editor, /hebrewGlyph: \{ writingDirection: "rtl"/);
assert.match(read("app/index.tsx"), /listState === "loading"[\s\S]*ActivityIndicator[\s\S]*<MnemonicListEditor/);

const compiled = ts.transpileModule(read("hooks/useMode1Controller.ts"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
async function exercise(fail) {
  let index, reads = 0, settingsReady = false;
  const slots = [], effects = [];
  const stored = Promise.withResolvers(), template = Promise.withResolvers();
  const mocks = {
    useRef(current) {
      const i = index++;
      return slots[i] ??= { current };
    },
    useState(initial) {
      const i = index++;
      if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial;
      return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }];
    },
    useEffect(effect, deps) {
      const i = index++;
      if (slots[i] && deps?.every((d, j) => Object.is(d, slots[i].deps[j]))) return;
      slots[i]?.cleanup?.();
      slots[i] = { deps };
      effects.push(() => { slots[i].cleanup = effect(); });
    },
    useI18n: () => ({ t: key => key }),
    useAppSettings: () => ({ isLoaded: settingsReady, settings: { language: "en" } }),
    AppState: { addEventListener: () => ({ remove() {} }) },
    loadStoredLists: () => ++reads === 1 ? stored.promise : Promise.resolve([]),
    loadMode1Template: () => template.promise,
    getAutomaticListName: subtype => subtype,
    inheritSharedOperatorMnemonics: items => items,
    prepareSavedListItemsForEditing: list => list.items,
    createSymbolHistoryFromSavedList: () => ({}),
  };
  const out = {};
  new Function("require", "exports", compiled)(() => mocks, out);
  const render = () => {
    index = 0;
    const view = out.useMode1Controller({ listType: "letters", subtype: "katakana" });
    effects.splice(0).forEach(f => f());
    return view;
  };
  assert.equal(render().listState, "loading");
  assert.equal(render().listState, "loading");
  assert.equal(reads, 1);
  if (fail) {
    stored.reject(new Error("Storage unavailable"));
    await Promise.resolve();
    const view = render();
    assert.equal(view.listState, "error");
    view.retryStorage();
    assert.equal(render().listState, "loading");
  } else {
    stored.resolve([{ id: "1", listType: "letters", subtype: "katakana",
      items: [{ value: "ア", mnemonics: ["Apple"] }] }]);
  }
  await Promise.resolve();
  assert.equal(render().listState, "loading");
  settingsReady = true;
  assert.equal(render().listState, "loading");
  if (fail) {
    assert.equal(render().listState, "loading");
    template.resolve([]);
    await Promise.resolve();
    assert.equal(render().listState, "empty");
  } else {
    const view = render();
    assert.equal(view.listState, "ready");
    assert.equal(view.items[0].mnemonics[0], "Apple");
    await view.selectListDestination("letters", "hiragana");
    assert.equal(render().listState, "pending");
    template.resolve([{ value: "あ" }]);
    await Promise.resolve();
    assert.equal(render().listState, "ready");
    assert.equal(reads, 1);
  }
}
Promise.all([exercise(false), exercise(true)]).then(() =>
  console.log("List startup, failure, retry, navigation and RN Web direction validation passed."));
