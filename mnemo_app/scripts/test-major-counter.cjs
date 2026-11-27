const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const file=fs.readFileSync(path.join(root,'src/app/major/list.tsx'),'utf8');
const i18n=fs.readFileSync(path.join(root,'src/i18n/translations.ts'),'utf8');
assert.match(file,/count:\s*populatedInBlock/,'Block count must derive from saved entries');
assert.match(file,/count:\s*populated\s*\}/,'Total count must derive from saved entries');
for(const key of ['major.listBlockCount','major.listTotalCount']) {
  assert.equal((i18n.match(new RegExp(`"${key}"`,'g'))||[]).length,2,'DE/EN translations required');
}
console.log('M7.6: saved-symbol counters and translations passed.');
