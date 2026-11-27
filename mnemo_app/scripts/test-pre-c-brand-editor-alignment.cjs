#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const get = f => fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const src=get('src/components/navigation/MnemoDrawer.tsx');
const editor=get('src/app/index.tsx');
assert.match(editor,/container:\s*\{[\s\S]*?maxWidth:\s*900/);
assert.match(src,/headerBrandContent:\s*\{[\s\S]*?maxWidth:\s*900/);
assert.match(src,/headerBrandContent:\s*\{[\s\S]*?paddingHorizontal:\s*20/);
assert.match(src,/headerBrandOutside:\s*\{[\s\S]*?left:\s*"100%"/);
assert.match(src,/headerBrandContent:\s*\{[\s\S]*?alignItems:\s*"flex-end"/);
console.log('Editor-Brand-Ausrichtung: 5 Prüfungen bestanden.');
