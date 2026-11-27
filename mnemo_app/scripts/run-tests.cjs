/** Run each regression script in isolation with its expected working directory. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const app = path.resolve(__dirname, '..');
const server = path.resolve(app, '..', 'mnemo_server');
const selection = process.argv[2] || 'all';
if (!['all', 'frontend', 'backend'].includes(selection) || process.argv.length > 3) {
  console.error('Usage: node scripts/run-tests.cjs [all|frontend|backend]');
  process.exit(2);
}
const groups = [
  { name: 'frontend', dir: __dirname, cwd: app, pattern: /^test-.*\.cjs$/ },
  { name: 'backend', dir: server, cwd: server, pattern: /^test-.*\.mjs$/ },
].filter(group => selection === 'all' || selection === group.name);
const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mnemo-tests-'));
let passed = 0, failed = 0, skipped = 0;
const failures = [];
for (const group of groups) {
  console.log(`\n=== ${group.name.toUpperCase()} ===`);
  const files = fs.readdirSync(group.dir).filter(name => group.pattern.test(name) && fs.statSync(path.join(group.dir, name)).isFile()).sort();
  if (!files.length) {
    console.error(`No test scripts found: ${group.dir}`);
    failed++;
    failures.push(`${group.name}: no tests`);
  }
  for (const file of files) {
    if (group.name === 'frontend' && file === 'test-b7-all.cjs') {
      console.log(`SKIP: ${file} (duplicate suite)`);
      skipped++;
      continue;
    }
    const result = spawnSync(process.execPath, [path.join(group.dir, file)], {
      cwd: group.cwd, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024,
    });
    const output = [result.stdout, result.stderr, result.error?.stack, result.signal && `Signal: ${result.signal}`].filter(Boolean).join('\n');
    fs.writeFileSync(path.join(logDir, `${group.name}-${file}.log`), output);
    if (!result.error && result.status === 0) {
      console.log(`PASS: ${file}`);
      passed++;
    } else {
      console.log(`FAIL: ${file}`);
      failed++;
      failures.push(`${group.name}/${file}`);
      const lines = output.trim().split(/\r?\n/);
      console.log(lines.length > 35 ? [...lines.slice(0, 12), '... (see full log)', ...lines.slice(-20)].join('\n') : lines.join('\n'));
    }
  }
}
console.log('\n=== MNEMO TEST SUMMARY ===');
console.log(`PASSED:  ${passed}\nFAILED:  ${failed}\nSKIPPED: ${skipped}\nLOGS:    ${logDir}`);
if (failures.length) console.error(`Failed: ${failures.join(', ')}`);
process.exitCode = failed ? 1 : 0;
