#!/usr/bin/env node
// Static layout regression for full-viewport anchoring. Not a browser screenshot test.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const base=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
const header=read('src/components/navigation/MnemoDrawer.tsx');
const editor=read('src/app/index.tsx');
let count=0;
function check(label, fn){fn();count++;console.log('OK '+label)}
const style=name=>{const m=header.match(new RegExp(`\\b${name}:\\s*\\{([\\s\\S]*?)\\n\\s*\\},`));assert.ok(m,name);return m[1]};
check('Editor and brand reference have the same max width',()=>{assert.match(editor,/container:\s*\{[\s\S]*?maxWidth:\s*900/);assert.match(style('headerBrandContent'),/maxWidth:\s*900/)});
check('Closed position keeps matching editor padding',()=>{assert.match(editor,/container:\s*\{[\s\S]*?padding:\s*20/);assert.match(style('headerBrandContent'),/paddingHorizontal:\s*20/)});
check('Brand mode never depends on opened state',()=>assert.match(header,/const brandOutside = isDesktop && width >= 1200/));
check('Open drawer cancels its own global offset',()=>{assert.match(header,/const drawerOffset = isDesktop && desktopExpanded \? DRAWER_WIDTH : 0/);assert.match(header,/left: -drawerOffset, width/)});
check('Brand remains within a full-width virtual header',()=>{assert.match(style('headerBrandRail'),/position:\s*"absolute"/);assert.doesNotMatch(style('headerBrandRail'),/right:\s*0/)});
check('No old 78 percent padding hack',()=>assert.doesNotMatch(header,/paddingLeft:\s*"78%"/));
check('Left menu remains unchanged',()=>{assert.match(style('headerLeft'),/paddingHorizontal:\s*16/);assert.match(header,/onPress=\{openDrawer\}/)});
check('TSX parsing',()=>{const ast=ts.createSourceFile('MnemoDrawer.tsx',header,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(ast.parseDiagnostics.length,0)});
console.log(`\nHeader safe layout: ${count} checks passed.`);
