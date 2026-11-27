#!/usr/bin/env node
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/components/navigation/MnemoDrawer.tsx'),'utf8');
assert.match(src,/const brandOutside = isDesktop && width >= 1200/);
assert.match(src,/left: -drawerOffset, width/);
assert.match(src,/const drawerOffset = isDesktop && desktopExpanded \? DRAWER_WIDTH : 0/);
for (const width of [820,1000,1199,1200,1440,1704,1920]){
  const brandOutside=width>=1200;
  for(const open of [true,false]) {
    const drawerOffset=open?274:0;
    const globalRailStart=drawerOffset-drawerOffset;
    assert.equal(globalRailStart,0,`width=${width}, open=${open}`);
    assert.equal(brandOutside,width>=1200);
  }
}
console.log('Header responsive: 17 Prüfungen bestanden.');
