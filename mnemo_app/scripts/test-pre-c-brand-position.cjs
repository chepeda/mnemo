#!/usr/bin/env node
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/components/navigation/MnemoDrawer.tsx'),'utf8');
assert.match(src,/headerLeft:\s*\{[\s\S]*?paddingHorizontal:\s*16/);
assert.match(src,/const brandOutside = isDesktop && width >= 1200/);
assert.match(src,/const drawerOffset = isDesktop && desktopExpanded \? DRAWER_WIDTH : 0/);
assert.match(src,/headerBrandContent:\s*\{[\s\S]*?maxWidth:\s*900/);
assert.match(src,/brand:\s*\{\s*\.\.\.typography\.brand/);
assert.match(src,/headerBrand:\s*\{\s*\.\.\.typography\.brand/);
console.log('Header Position: 6 Prüfungen bestanden.');
