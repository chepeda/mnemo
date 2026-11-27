const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'src');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const controller = read('hooks/useMode1Controller.ts');
const editor = read('components/mode1/MnemonicListEditor.tsx');
const screen = read('app/index.tsx');

// Two simultaneous requests must not replace a single shared active item ID.
assert.match(controller, /useRef<Set<string>>\(new Set\(\)\)/);
assert.match(controller, /useState<ReadonlySet<string>>\(\(\) => new Set\(\)\)/);
assert.match(controller, /if \(pendingRegenerationsRef\.current\.has\(key\)\)/);
assert.match(controller, /pendingRegenerationsRef\.current\.add\(key\)/);
assert.match(controller, /pendingRegenerationsRef\.current\.delete\(key\)/);
assert.match(controller, /setRegeneratingItemIds\(new Set\(pendingRegenerationsRef\.current\)\)/);
assert.equal((controller.match(/beginMnemonicRegeneration\(regeneratingKey\)/g) || []).length, 2);
assert.equal((controller.match(/endMnemonicRegeneration\(regeneratingKey\)/g) || []).length, 2);
assert.match(editor, /regeneratingItemIds\.has\(regeneratingKey\)/);
assert.match(screen, /regeneratingItemIds=\{/);
assert.doesNotMatch(controller, /setRegeneratingItemId\(null\)/);

console.log('Normal lists: independent simultaneous New spinners are wired correctly.');
