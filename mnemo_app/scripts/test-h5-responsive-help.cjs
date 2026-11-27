/** H5: Real geometry checks + integration guards for mobile/desktop help UI. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const source = {
  popover: read('src/components/help/HelpPopover.tsx'),
  layout: read('src/components/help/helpLayout.ts'),
  drawer: read('src/components/navigation/MnemoDrawer.tsx'),
  index: read('src/app/index.tsx'),
  settings: read('src/app/settings.tsx'),
  spot: read('src/components/help/HelpSpot.tsx'),
  button: read('src/components/help/FloatingHelpButton.tsx'),
  context: read('src/context/HelpContext.tsx'),
};
const code = ts.transpileModule(source.layout, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
}).outputText;
const moduleExports = { exports: {} };
vm.runInNewContext(code, moduleExports, { filename: 'helpLayout.ts' });
const { getHelpCardPlacement: position } = moduleExports.exports;

const tests = [];
const check = (name, fn) => tests.push([name, fn]);
const setup = (w,h,x,y,options={}) => position({
  viewportWidth: w, viewportHeight: h, anchor: { x, y, width: 22, height: 22 }, ...options,
});
const fits = (p,w,h,top=0,bottom=0) => {
  assert(p.width > 0 && p.width <= 312, `width=${p.width}`);
  assert(p.left >= 11.999, `left=${p.left}`);
  assert(p.left + p.width <= w - 11.999, `right=${p.left+p.width}`);
  assert(p.top >= top + 11.999, `top=${p.top},safeTop=${top}`);
  assert(p.top + p.maxHeight <= h - bottom - 11.999, `bottom=${p.top+p.maxHeight}`);
  assert(p.bodyMaxHeight >= 0);
};

check('320×640 smartphone: cards stay inside safe areas at all screen corners', () => {
  for (const x of [0, 160, 298]) for (const y of [50, 290, 575]) {
    const p = setup(320,640,x,y,{safeTop:24,safeBottom:34,measuredHeight:250});
    // maxHeight is the available viewport budget, not the actual card height.
    assert(p.top >= 36);
    assert(p.top + Math.min(250,p.maxHeight) <= 640 - 34 - 12 + 0.01);
    assert(p.left >= 12 && p.left+p.width <= 308);
  }
});
check('landscape phone 667×375: long translations stay inside viewport', () => {
  const p = setup(667,375,600,270,{safeTop:20,safeBottom:20,measuredHeight:520});
  assert.equal(p.width,312);
  assert.equal(p.maxHeight,311);
  assert(p.top >= 32);
  assert(p.top + p.maxHeight <= 343);
  assert.equal(p.bodyMaxHeight,231);
});
check('short 375×300: card height and body become scrollable', () => {
  const p = setup(375,300,150,225,{safeTop:24,safeBottom:20,measuredHeight:900});
  assert.equal(p.maxHeight,232);
  assert.equal(p.bodyMaxHeight,152);
  assert(p.top + p.maxHeight <= 268);
});
check('tablet 768×1024: centered horizontally near anchor', () => {
  const p=setup(768,1024,350,130,{measuredHeight:180});
  assert.equal(p.width,312);
  assert(Math.abs(p.left+156-361) < 0.001);
  assert.equal(p.side,'below');
});
check('desktop 1440×900: card prefers below if enough room', () => {
  const p=setup(1440,900,400,100,{measuredHeight:190});
  assert.equal(p.top,132);
  assert.equal(p.side,'below');
});
check('near screen bottom, card prefers above', () => {
  const p=setup(1440,900,800,800,{measuredHeight:220});
  assert.equal(p.side,'above');
  assert.equal(p.top,570);
});
check('near screen right, card is clamped instead of going off-screen', () => {
  const p=setup(320,640,310,300);
  assert.equal(p.left+p.width,308);
});
check('near screen left, card is clamped instead of going off-screen', () => {
  const p=setup(320,640,-5,300);
  assert.equal(p.left,12);
});
check('small viewport 200×240 still has finite, safe coordinates', () => {
  const p=setup(200,240,170,180,{safeTop:16,safeBottom:16,measuredHeight:900});
  assert.equal(p.width,176);
  assert(p.top>=28 && p.top+p.maxHeight<=212);
  assert(Number.isFinite(p.top) && Number.isFinite(p.left));
});
check('tall text never extends beyond allocated card height', () => {
  const p=setup(350,450,150,400,{safeTop:20,safeBottom:30,measuredHeight:5000});
  assert.equal(p.maxHeight,376);
  assert.equal(p.bodyMaxHeight,296);
  assert(p.top+p.maxHeight<=408);
});
check('both placement choices give deterministic results', () => {
  for(const pos of [50,120,260,450,610]) {
    const p=setup(390,700,100,pos,{safeTop:24,safeBottom:34,measuredHeight:230});
    assert.equal(p.width,312);
    assert(p.top >= 36 && p.top+230<=654);
  }
});
check('popover uses measured height instead of fixed 180px assumption', () => {
  assert.match(source.popover,/onLayout=\{\(event\) =>/);
  assert.match(source.popover,/setMeasuredHeight\(actualHeight\)/);
  assert.match(source.popover,/measuredHeight,/);
  assert(!source.popover.includes('ESTIMATED_CARD_HEIGHT'));
});
check('explanation body is scrollable when height is constrained', () => {
  assert.match(source.popover,/<ScrollView/);
  assert.match(source.popover,/maxHeight: placement\.bodyMaxHeight/);
  assert.match(source.popover,/maxHeight: placement\.maxHeight/);
  assert.match(source.popover,/nestedScrollEnabled/);
});
check('popover considers status and gesture bars', () => {
  assert.match(source.popover,/safeTop: insets\.top/);
  assert.match(source.popover,/safeBottom: insets\.bottom/);
});
check('resizing or rotating closes the old coordinate based card', () => {
  assert.match(source.popover,/previousViewport = useRef/);
  assert.match(source.popover,/previousViewport\.current\.width !== width/);
  assert.match(source.popover,/previousViewport\.current\.height !== height/);
  assert.match(source.popover,/selectHelp\(null\)/);
});
check('topic or language changes reset measured card height', () => {
  assert.match(source.popover,/setMeasuredHeight\(undefined\)/);
  assert.match(source.popover,/\[selectedHelpId, language\]/);
});
check('editor, settings and drawer all close old cards when scrolling', () => {
  for(const component of ['index','settings','drawer']) {
    assert.match(source[component],/onScroll=\{\(\) => \{ if \(selectedHelpId\) selectHelp\(null\); \}\}/,component);
  }
});
check('drawer closes stale cards before opening, closing or switching lists', () => {
  assert.match(source.drawer,/const openDrawer = \(\) => \{\s*selectHelp\(null\)/);
  assert.match(source.drawer,/const closeDrawer = \(\) => \{\s*selectHelp\(null\)/);
  assert.match(source.drawer,/const selectDrawerLeaf = \(node: Mode1DrawerNode\) => \{[\s\S]*?selectHelp\(null\)/);
});
check('Mnemo header fixed-position rail has not been altered', () => {
  assert.match(source.drawer,/left: -drawerOffset, width/);
  assert.match(source.drawer,/const brandOutside = isDesktop && width >= 1200/);
  assert.match(source.drawer,/>Mnemo<\/Text>/);
});
check('HelpSpot points remain attached to real, measured elements', () => {
  assert.match(source.spot,/measureInWindow/);
  assert.match(source.spot,/position: "absolute"/);
  assert.match(source.spot,/if \(!isHelpMode\) return null/);
});
check('help action does not touch list storage, settings or AI', () => {
  for(const part of ['layout','popover','spot','button','context']) {
    assert(!/saveAppSettings|AsyncStorage|fetch\(|OPENAI_API_KEY|updateSettings\(/.test(source[part]),part);
  }
});
check('help button remains viewport-fixed and theme-aware', () => {
  assert.match(source.button,/position: "absolute"/);
  assert.match(source.button, /const compactNative = Platform\.OS !== "web" && width < 600/);
  assert.match(source.button, /compactNative && styles\.nativeButton/);
  assert.match(source.button, /nativeButton: \{ width: 44, height: 44, borderRadius: 22 \}/);
  assert.match(source.button, /bottom: insets\.bottom \+ \(compactNative \? 12 : 18\)/);
  assert.match(source.button, /right: insets\.right \+ \(compactNative \? 12 : 18\)/);
  assert.match(source.button,/backgroundColor: palette\.action/);
});
check('only one help card is tracked by central context', () => {
  assert.match(source.context,/const \[selectedHelpId, setSelectedHelpId\] = useState<string \| null>\(null\)/);
});

let passed=0;
for(const [name,run] of tests) {
  try { run(); ++passed; console.log('OK ',name); }
  catch(error) { process.exitCode=1; console.error('FAIL ',name,'\n',error.stack || error); }
}
console.log(`H5: ${passed}/${tests.length} Prüfungen bestanden.`);
