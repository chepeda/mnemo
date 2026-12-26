const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname, '../src/components/mode1/MnemonicListEditor.tsx'), 'utf8');
const compiled = ts.transpileModule(source, {
  fileName: 'MnemonicListEditor.tsx', reportDiagnostics: true,
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
assert.deepEqual(compiled.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error), []);
let language = 'de';
let platform = 'android', width = 390, help = false;
let palette = { id: 'warmBeige', text: '#241915', danger: '#A93422' };
const calls = [];
const makeNode = (type, props) => ({ type, props });
const rn = { Platform: { get OS() { return platform; } }, useWindowDimensions: () => ({ width }),
  StyleSheet: { create: styles => styles }, View: 'View', Text: 'Text', TextInput: 'TextInput', Pressable: 'Pressable', ActivityIndicator: 'ActivityIndicator' };
const mocks = {
  '../../utils/phoneLayout': require('../src/utils/phoneLayout.ts'),
  'react/jsx-runtime': { jsx: makeNode, jsxs: makeNode, Fragment: 'Fragment' },
  'react-native': rn,
  '../../theme/useThemeStyles': { useThemedStyles: x => x, useThemePalette: () => palette },
  '../../styles/typography': { typography: {} },
  '../../i18n': { useI18n: () => ({ t: key => key, language }) },
  '../../context/HelpContext': { useHelp: () => ({ isHelpMode: help }) },
  '../help/HelpSpot': { __esModule: true, default: 'HelpSpot' },
  '../../i18n/scienceMetadata': require('../src/i18n/scienceMetadata.ts'),
  '../../utils/inheritanceMode': { canChangeIndividualInheritance: mode => mode === 'custom', isSharedInheritanceEnabled: (item, mode) => Boolean(item.sharedOperatorKey) && (mode === 'allOn' || (mode !== 'allOff' && item.sharedInheritanceEnabled !== false)) },
  '../../utils/mnemonicValidation': { getMnemonicConflict: () => undefined },
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputText)(id => { assert.ok(id in mocks, id); return mocks[id]; }, mod, mod.exports);
const Editor = mod.exports.default;
const base = { aiAvailable:true, items: [{ id: 'x', value: '+', meaning: 'Addition', sharedOperatorKey: 'addition', mnemonics: ['a','b','c'] }],
  selectedListType: 'science', selectedSubtype: 'mathematicalSymbols', inheritanceMode: 'custom', settingsLoaded: true,
  savedLists: [], majorSymbols: new Set(), regeneratingItemIds: new Set(), editingListId: null, loading: false,
  onAddMnemonic: (...args) => calls.push(['add', ...args]), onRemoveMnemonic: (...args) => calls.push(['remove', ...args]),
  onRegenerateMnemonic: (item, index) => calls.push(['new', item.id, index]), onToggleSharedInheritance: (...args) => calls.push(['inherit', ...args]), onChangeMnemonic: () => {} };
function children(n) { return [n?.props?.children].flat(Infinity).filter(x => x && typeof x === 'object'); }
function all(n, predicate) { return n && typeof n === 'object' ? [...(predicate(n) ? [n] : []), ...children(n).flatMap(x => all(x, predicate))] : []; }
function text(n) { return typeof n === 'string' ? n : [n?.props?.children].flat(Infinity).map(x => typeof x === 'string' ? x : x && typeof x === 'object' ? text(x) : '').join(''); }
function flatStyle(n) { return Object.assign({}, ...[n.props.style].flat(Infinity).filter(Boolean)); }
function rowActions(n) { return all(n, x => x.type === 'Pressable' || x.type === 'TextInput').map(x => x.type === 'TextInput' ? 'field' : text(x)); }
function buttons(n, label) { return all(n, x => x.type === 'Pressable' && text(x) === label); }
const N = '↻', W = 'mode1.regenerateMnemonic', A = 'mode1.addMnemonic', I = 'settings.inheritance', S = 'mode1.inheritanceStatus', X = '×';
let tree = Editor(base);
assert.deepEqual(rowActions(tree), [I,'field',N,'field',X,N,'field',A,X,N]);
assert.equal(buttons(tree, A).length, 1);
assert.equal(buttons(tree, X).length, 2);
assert.equal(buttons(tree, N).length, 3);
assert.ok(buttons(tree, N).every(n => n.props.accessibilityLabel === 'mode1.regenerateAssociation'));
for (const colors of [
  {id:'warmBeige', text:'#241915', danger:'#A93422'},
  {id:'classic', text:'#242424', danger:'#B91C1C'},
  {id:'nightBlue', text:'#F8F9FF', danger:'#FF9B9B'},
  {id:'classicInverted', text:'#F9F9F9', danger:'#FFA8A8'},
]) {
  palette = colors;
  const green = ['nightBlue','classicInverted'].includes(colors.id) ? '#86EFAC' : '#15803D';
  for (const [mode, individual, expected] of [
    ['custom',true,green], ['custom',false,colors.danger],
    ['allOn',false,green], ['allOff',true,colors.danger],
  ]) {
    const state = Editor({...base, inheritanceMode:mode, items:[{...base.items[0], sharedInheritanceEnabled:individual}]});
    const button = buttons(state,I)[0];
    assert.equal(flatStyle(button).borderWidth,1.5);
    assert.equal(flatStyle(button).backgroundColor,'transparent');
    assert.equal(button.props.accessibilityLabel,S);
    assert.equal(buttons(state,S).length,0);
    assert.equal(flatStyle(button).borderColor,expected);
    assert.equal(button.props.disabled,mode !== 'custom');
  }
}
const busy = Editor({...base, regeneratingItemIds:new Set(['x:1'])});
const spinner = all(busy,n => n.type === 'Pressable' && children(n).some(c => c.type === 'ActivityIndicator'));
assert.equal(spinner.length,1);
assert.equal(spinner[0].props.disabled,true);
assert.equal(spinner[0].props.accessibilityLabel,'mode1.regenerateAssociation');

const headers = n => all(n, x => {
  const style = flatStyle(x);
  return style.flexDirection === 'row' && style.justifyContent === 'space-between' && style.gap === 8 &&
    style.flexWrap === 'wrap' && flatStyle(children(x)[0]).flexDirection === 'row-reverse';
});
const actionRows = n => all(n, x => {
  const style = flatStyle(x);
  return style.flexDirection === 'row' && style.justifyContent === 'space-between' && style.gap === 6;
});
const top = headers(tree);
assert.equal(top.length, 1); assert.deepEqual(rowActions(top[0]), [I]);
assert.equal(text(children(top[0])[0]), 'Addition+'); // native row-reverse displays + first
assert.equal(flatStyle(children(top[0])[0]).flexDirection, 'row-reverse');
assert.equal(flatStyle(children(top[0])[1]).marginLeft, 'auto');
const final = actionRows(tree);
assert.deepEqual(final.map(rowActions), [[N],[X,N],[A,X,N]]);
assert.equal(flatStyle(children(final[2])[1]).marginLeft, 'auto');
assert.ok(final.every(n => flatStyle(n).flexWrap === 'wrap'));
assert.ok(all(tree, n => flatStyle(n).flexDirection === 'column' && flatStyle(n).alignItems === 'stretch').length >= 3);
buttons(tree, X)[1].props.onPress(); buttons(tree, A)[0].props.onPress(); buttons(tree, N)[2].props.onPress(); buttons(tree, I)[0].props.onPress();
assert.deepEqual(calls, [['remove','x',2], ['add','x'], ['new','x',2], ['inherit','x']]);
for (const [selectedListType, selectedSubtype, meaning] of [['letters','latinUppercase',undefined], ['science','chemicalSymbols','Helium'], ['science','bashCommands','List files']]) {
  tree = Editor({...base, selectedListType, selectedSubtype, items: [{id:'x', value:'A', meaning, mnemonics:['a','b']}]});
  assert.deepEqual(rowActions(tree), ['field',N,'field',A,X,N]);
  assert.deepEqual(actionRows(tree).map(rowActions), [[N],[A,X,N]]);
  assert.equal(headers(tree).length, 0);
}
tree = Editor({...base, items: [{...base.items[0], mnemonics:['a']}]});
assert.deepEqual(rowActions(tree), [I,'field',A,N]);
assert.deepEqual(actionRows(tree).map(rowActions), [[A,N]]);
assert.equal(text(children(headers(tree)[0])[0]), 'Addition+');
for (const w of [320, 360, 390]) {
  width = w;
  const single = Editor({...base, items: [{...base.items[0], mnemonics:['a']}]});
  assert.deepEqual(actionRows(single).map(rowActions), [[A,N]]);
  assert.deepEqual(rowActions(headers(single)[0]), [I]);
  const multiple = Editor(base);
  assert.deepEqual(actionRows(multiple).map(rowActions), [[N],[X,N],[A,X,N]]);
}
width = 390;
// Numbers use the same stacked native field/action layout, with additional mnemonic controls.
for (const [selectedSubtype, value, formatted] of [
  ['zeroToHundred','0000','0000'], ['zeroToHundred','1','1'], ['zeroToHundred','100','100'], ['thousands','1000','1.000'], ['thousands','20000','20.000'],
]) {
  const numberProps = {...base, selectedListType:'numbers', selectedSubtype, items:[{id:'x', value, mnemonics:['a']}]};
  for (const os of ['web','android','ios']) for (const w of [320,360,375,390,412,430,480]) {
    platform = os;
    width = w; tree = Editor(numberProps);
    assert.deepEqual(rowActions(tree), ['field',A,N]);
    const card = children(tree)[0];
    assert.equal(flatStyle(card).flexDirection,'column');
    assert.equal(flatStyle(card).alignItems,'stretch');
    const [label, column] = children(card);
    assert.equal(text(label),formatted);
    assert.equal(flatStyle(label).width,'100%');
    assert.equal(flatStyle(column).width,'100%');
    const fieldRow = children(children(column)[0])[0];
    assert.equal(flatStyle(fieldRow).flexDirection,'column');
    assert.equal(flatStyle(fieldRow).alignItems,'stretch');
    const [fieldAnchor, actions] = children(fieldRow);
    assert.equal(flatStyle(fieldAnchor).width,'100%');
    assert.deepEqual(rowActions(fieldAnchor),['field']);
    assert.deepEqual(rowActions(actions),[A,N]);
    assert.equal(flatStyle(children(actions)[1]).marginLeft,'auto');
    assert.equal(buttons(tree,N)[0].props.accessibilityLabel,'mode1.regenerateAssociation');
    assert.equal(buttons(tree,A).length,1);
    assert.equal(buttons(tree,X).length,0);
    assert.equal(buttons(tree,I).length,0);
  }
  calls.length = 0;
  buttons(tree,N)[0].props.onPress();
  assert.deepEqual(calls,[['new','x',0]]);
  const offline = Editor({...numberProps,aiAvailable:false});
  assert.ok(buttons(offline,N)[0].props.disabled);
  assert.ok(!buttons(offline,A)[0].props.disabled);
  assert.ok(all(offline,n=>n.type==='TextInput')[0].props.editable);
  const extra = Editor({...numberProps, items:[{id:'x',value,mnemonics:['a','b']}]});
  buttons(extra,A)[0].props.onPress();
  buttons(extra,X)[0].props.onPress();
  assert.deepEqual(calls.slice(-2), [['add','x'], ['remove','x',1]]);
  const busyNumber = Editor({...numberProps, regeneratingItemIds:new Set(['x:0'])});
  const busyButton = all(busyNumber,n => n.props.accessibilityLabel === 'mode1.regenerateAssociation')[0];
  assert.equal(busyButton.props.disabled,true);
  assert.equal(children(busyButton)[0].type,'ActivityIndicator');
  for (const [os,w] of [['web',600],['web',1200],['android',600]]) {
    platform = os; width = w; tree = Editor(numberProps);
    assert.deepEqual(rowActions(tree),['field',W,A]);
    assert.equal(flatStyle(children(tree)[0]).flexDirection,'row');
    assert.equal(actionRows(tree).length,0);
  }
  platform = 'android'; width = 390;
}
for (const [os, w] of [['web',600], ['web',1200], ['android',600]]) {
  platform = os; width = w; tree = Editor(base);
  assert.deepEqual(rowActions(tree), os === 'web'
    ? ['field',W,X,'field',W,X,'field',W,A,S]
    : ['field',W,S,'field',W,X,'field',W,X,A]);
  if (os === 'web') {
    for (const mnemonics of [['a'], ['a','b','c','d']]) {
      const web = Editor({...base, items:[{...base.items[0], mnemonics}]});
      const card = children(web)[0];
      const column = children(card)[1];
      const entries = children(column);
      const footer = entries.at(-1);
      assert.equal(entries.length, mnemonics.length + 1);
      assert.deepEqual(rowActions(footer), [A,S]);
      assert.equal(flatStyle(footer).flexDirection, 'row');
      assert.equal(flatStyle(footer).justifyContent, 'space-between');
      assert.equal(flatStyle(footer).alignItems, 'center');
      assert.equal(flatStyle(children(footer)[0]).alignSelf, 'center');
      assert.equal(flatStyle(children(footer)[1]).marginLeft, 'auto');
      assert.equal(buttons(web,S).length, 1);
      assert.ok(entries.slice(0,-1).every(entry => buttons(entry,S).length === 0));
      assert.deepEqual(entries.slice(0,-1).map(rowActions), mnemonics.map((_,i) => i ? [X,'field',W] : ['field',W]));
      // The remove control occupies the existing label gutter (absolute),
      // so the input and the fixed-width new button keep their original columns.
      assert.equal(buttons(web,X).length, mnemonics.length - 1);
      const label = children(card)[0];
      const cardGap = flatStyle(card).gap;
      const symbolWidth = flatStyle(all(label,n => n.type === 'Text').at(-1)).width;
      for (const [i, entry] of entries.slice(0,-1).entries()) {
        const row = children(entry)[0];
        const controls = children(row);
        assert.equal(flatStyle(row).flexDirection, 'row');
        const flowControls = controls.filter(n => flatStyle(n).position !== 'absolute');
        assert.equal(flowControls.length, 2);
        assert.equal(flatStyle(flowControls[0]).flex, 1);
        assert.deepEqual(rowActions(flowControls[1]), [W]);
        if (mnemonics.length > 1) {
          assert.equal(flatStyle(buttons(flowControls[1],W)[0]).width,80);
          assert.equal(flatStyle(row).position,'relative');
        }
        if (i > 0) {
          const slot = controls[0];
          const slotStyle = flatStyle(slot);
          assert.deepEqual(rowActions(slot),[X]);
          assert.equal(slotStyle.position,'absolute');
          assert.equal(slotStyle.left,-symbolWidth-cardGap);
          assert.equal(slotStyle.width,symbolWidth);
          assert.equal(slotStyle.top,0);
          assert.equal(slotStyle.bottom,0);
          assert.equal(slotStyle.justifyContent,'center');
          calls.length = 0;
          buttons(slot,X)[0].props.onPress();
          assert.deepEqual(calls,[['remove','x',i]]);
        }
      }
      assert.equal(flatStyle(footer).marginLeft,undefined);
      assert.equal(all(web,n => n.type === 'HelpSpot' && n.props.id === 'mode1.removeMnemonic').length, mnemonics.length > 1 ? 1 : 0);
      calls.length = 0;
      buttons(footer,A)[0].props.onPress(); buttons(footer,S)[0].props.onPress();
      assert.deepEqual(calls,[['add','x'],['inherit','x']]);
      const global = Editor({...base, inheritanceMode:'allOff', items:[{...base.items[0], mnemonics}]});
      assert.equal(buttons(global,S)[0].props.disabled,true);
      assert.equal(all(web,n => n.type === 'HelpSpot' && n.props.id === 'mode1.inheritance').length,1);
    }
    const plain = Editor({...base, items:[{id:'x', value:'A', mnemonics:['a','b']}]});
    assert.deepEqual(rowActions(plain), ['field',W,X,'field',W,A]);
    const plainCard = children(plain)[0];
    const plainRow = children(children(children(plainCard)[1])[1])[0];
    assert.equal(flatStyle(children(plainRow)[0]).left,-flatStyle(children(plainCard)[0]).width-flatStyle(plainCard).gap);
    const webBusy = Editor({...base, regeneratingItemIds:new Set(['x:1'])});
    const webSpinner = all(webBusy,n => n.type === 'Pressable' && children(n).some(c => c.type === 'ActivityIndicator'))[0];
    assert.equal(flatStyle(webSpinner).width,80);
    assert.equal(webSpinner.props.disabled,true);
    const empty = Editor({...base, items:[{...base.items[0], mnemonics:[]}]});
    assert.deepEqual(rowActions(empty), [A]);
  }
  assert.equal(actionRows(tree).length, 0);
  assert.equal(headers(tree).length, 0);
  assert.equal(flatStyle(buttons(tree,S)[0]).borderColor, undefined);
}
platform = 'android'; width = 390; help = true; tree = Editor(base);
assert.ok(all(tree, n => n.type === 'Pressable').every(n => n.props.disabled));
assert.equal(all(tree, n => n.type === 'HelpSpot' && n.props.id === 'mode1.removeMnemonic').length, 1);
// Yoga uses a zero basis for positive flex even when flexBasis is auto.
// Check the composed styles on both levels, including the no-inheritance path.
const operators = [
  ['≤', 'Kleiner oder gleich'], ['≥', 'Größer oder gleich'], ['≠', 'Ungleich'],
  ['=', 'Gleich'], ['+', 'Addition'], ['−', 'Subtraktion'], ['×', 'Multiplikation'],
  ['÷', 'Division'], ['√', 'Wurzel'],
];
help = false;
for (platform of ['android', 'ios', 'web']) for (language of ['de', 'en']) {
  for (width of [320, 360, 375, 390, 412, 430, 480]) {
    for (const [value, meaning] of operators) {
      const shared = value !== '√';
      const item = { ...base.items[0], value, meaning, sharedOperatorKey: shared ? value : undefined };
      const rendered = Editor({ ...base, items: [item] });
      const description = mocks['../../i18n/scienceMetadata'].getLocalizedItemDescription(item, base.selectedSubtype, language);
      assert.ok(description);
      if (value === '≤') assert.equal(description, language === 'de' ? meaning : 'Less than or equal to');
      const [area] = all(rendered, n => flatStyle(n).flexDirection === 'row-reverse');
      const [caption] = all(area, n => n.type === 'Text' && text(n) === description);
      assert.ok(caption);
      for (const node of [area, caption]) {
        const style = flatStyle(node);
        assert.equal(style.flex, undefined);
        assert.equal(style.flexShrink, 1);
        assert.equal(style.height, undefined);
        assert.equal(style.minWidth, 0);
      }
      assert.equal(flatStyle(caption).flexBasis, 'auto');
      assert.equal(headers(rendered).length, Number(shared));
      assert.equal(flatStyle(area).width, shared ? 'auto' : '100%');
      assert.deepEqual(actionRows(rendered).map(rowActions), [[N],[X,N],[A,X,N]]);
    }
  }
}

console.log('OK: native button order, shared inheritance, extra symbols, callbacks, help, numbers, web inheritance footer and unchanged wide native layout.');
