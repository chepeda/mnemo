/**
 * Mnemo B7 complete regression suite.
 * Runs all previous phase tests + B7's simulated end-to-end language tests.
 * No network access or actual OpenAI requests are performed.
 * Start: node scripts/test-b7-all.cjs
 */
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const files = [
  ['A7 – Vererbung', 'test-a7-inheritance.cjs'],
  ['B1 – i18n-Grundstruktur', 'test-b1-i18n.cjs'],
  ['B2 – Sprache speichern', 'test-b2-language.cjs'],
  ['B3 – Navigation', 'test-b3-navigation.cjs'],
  ['B4 – Listen-Editor', 'test-b4-editor.cjs'],
  ['B5 – Namen und Fachtexte', 'test-b5-names-science.cjs'],
  ['B6 – KI-Sprache', 'test-b6-ai-language.cjs'],
  ['B7 – Gesamter Sprachwechsel', 'test-b7-language-e2e.cjs'],
];
let completed = 0;
for (const [label, file] of files) {
  console.log('\n' + '='.repeat(66));
  console.log(label + ' (' + file + ')');
  console.log('='.repeat(66));
  const result = spawnSync(process.execPath, [path.join(__dirname, file)], {
    cwd: path.resolve(__dirname, '..'),
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.error || result.status !== 0) {
    console.error('\nB7-Gesamttest ABGEBROCHEN in ' + file);
    if (result.error) console.error(result.error);
    process.exit(1);
  }
  completed++;
}
console.log('\n' + '='.repeat(66));
console.log('MNEMO B7: Alle ' + completed + ' Testgruppen bestanden.');
console.log('WICHTIG: Bedienung im Browser/Geraet und echte KI-Sprache separat testen.');
console.log('='.repeat(66));
