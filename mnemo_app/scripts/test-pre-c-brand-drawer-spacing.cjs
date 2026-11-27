#!/usr/bin/env node
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/components/navigation/MnemoDrawer.tsx'),'utf8');
assert.match(src,/const brandOutside = isDesktop && width >= 1200/);
assert.match(src,/const drawerOffset = isDesktop && desktopExpanded \? DRAWER_WIDTH : 0/);
assert.match(src,/left: -drawerOffset, width/);
assert.match(src,/styles\.headerBrandOutside/);
assert.match(src,/alignItems:\s*"flex-end"/);
console.log('Drawer-Abstand: 5 Prüfungen bestanden.');
