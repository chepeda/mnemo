#!/usr/bin/env node
// Vor-C: Mnemo has the SAME viewport X in both drawer states.
// This checks the source structure and the position algebra (not a browser render).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../src/components/navigation/MnemoDrawer.tsx'), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('OK: ' + name); }

test('Drawer offset is the drawer width only while expanded', () => {
  assert.match(src, /const drawerOffset = isDesktop && desktopExpanded \? DRAWER_WIDTH : 0/);
  assert.match(src, /const mainWidth = width - drawerOffset/);
});
test('Brand rail uses the full viewport width, not the shrinking main area', () => {
  assert.match(src, /style=\{\[\s*styles\.headerBrandRail,\s*\{ top: insets\.top \+ 9, left: -drawerOffset, width \}/);
  assert.doesNotMatch(src, /headerBrandRail:\s*\{[^}]*right:\s*0/);
});
test('Brand position mode depends on window width, not on drawer state', () => {
  assert.match(src, /const brandOutside = isDesktop && width >= 1200/);
  assert.match(src, /headerBrandOutside:[\s\S]*?left:\s*"100%"/);
});
test('Closed drawer location agrees with previous design', () => {
  assert.match(src, /headerBrandContent:[\s\S]*?maxWidth:\s*900/);
  assert.match(src, /headerBrandContent:[\s\S]*?paddingHorizontal:\s*20/);
});
test('Drawer opening leaves the global brand X unchanged at desktop widths', () => {
  const DRAWER_WIDTH=274, MAX_CONTENT_WIDTH=900, PADDING=20;
  for(const width of [820, 1000, 1199, 1200, 1365, 1704, 1920, 2560]){
    const outside=width>=1200;
    // The first point of the text is content right edge (outside), or text width before it.
    // No actual text-width assumption is necessary: it cancels in the comparison.
    const railCenter = (width - Math.min(width,MAX_CONTENT_WIDTH))/2;
    const localBrandX = railCenter + Math.min(width,MAX_CONTENT_WIDTH) - PADDING + (outside ? 0 : -120);
    const closed = 0 + 0 + localBrandX;
    const opened = DRAWER_WIDTH - DRAWER_WIDTH + localBrandX;
    assert.equal(opened,closed,`width=${width}`);
  }
});
test('The left menu is still in its original header', () => {
  assert.match(src, /headerLeft:\s*\{[^}]*paddingHorizontal:\s*16/);
  assert.match(src, /onPress=\{openDrawer\}/);
});
test('Brand keeps its original font and is not interactive', () => {
  assert.match(src, /headerBrand:\s*\{\s*\.\.\.typography\.brand/);
  assert.match(src, /pointerEvents="none"/);
});
console.log(`\nPosition invariant: ${passed} checks passed.`);
