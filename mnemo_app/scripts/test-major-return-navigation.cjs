const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');
const home = read('app/index.tsx');
const drawer = read('components/navigation/MnemoDrawer.tsx');
const context = read('context/Mode1DrawerNavigationContext.tsx');
const controller = read('hooks/useMode1Controller.ts');

// If the normal screen is remounted after an MJ route, an explicit click must
// take precedence over the previous normal-list selection stored in context.
assert.match(home, /useMode1Controller\(request\s*\?\?\s*active\)/);
assert.match(drawer, /navigateTo\("\/", \(\) => requestList\(node\.listType, subtype\)\)/);
assert.match(drawer, /navigateTo\("\/"\)/);
assert.match(context, /setRequest\(\{ id: \+\+nextRequestId\.current, listType, subtype \}\)/);

// A completed click must become the persisted active list BEFORE its request
// is dismissed, including when returning from a separate MJ screen.
assert.match(home, /const opened\s*=\s*await selectListDestination\(listType, subtype\)/);
assert.match(home, /if \(opened\)\s*\{[\s\S]*?setActiveList\(listType, subtype\);\s*\}/);
assert.match(home, /finally\s*\{\s*finishRequest\(id\)/);
assert.match(controller, /async function selectListDestination\([\s\S]*?\): Promise<boolean>\s*\{/);
assert.match(context, /current\?\.id === id \? null : current/);

console.log('M7.2.4a: navigation request wins after returning from an MJ route.');
