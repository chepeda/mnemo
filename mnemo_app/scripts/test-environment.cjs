const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

const source = readFileSync(path.join(__dirname, '../src/services/mnemonicApi.ts'), 'utf8');
const js = stripTypeScriptTypes(source).replace(/^export /gm, '');

function loadApi(configuredUrl, development) {
  const requests = [];
  const api = runInNewContext(`${js}\n({
    requestListTemplate, requestGeneratedList, requestMnemonicPair,
    requestMnemonicPairPartner, requestRegeneratedMnemonic,
  });`, {
    URL,
    AbortController, setTimeout, clearTimeout,
    __DEV__: development,
    process: { env: configuredUrl === undefined ? {} : { EXPO_PUBLIC_API_URL: configuredUrl } },
    fetch: async url => {
      requests.push(url);
      return { ok: true, json: async () => ({ items: [] }) };
    },
  });
  return { api, requests };
}

async function main() {
  const accepted = [
    ['https://api.example.test', false, 'https://api.example.test'],
    ['https://api.example.test/base///', false, 'https://api.example.test/base'],
    [undefined, true, 'http://localhost:3001'],
    ['http://localhost:4000', true, 'http://localhost:4000'],
    ['http://192.168.1.20:3001', true, 'http://192.168.1.20:3001'],
    ['http://localhost:3001', false, 'http://localhost:3001'],
    ['http://127.0.0.1:3001', false, 'http://127.0.0.1:3001'],
    ['http://[::1]:3001', false, 'http://[::1]:3001'],
  ];
  for (const [configuredUrl, development, expected] of accepted) {
    const { api, requests } = loadApi(configuredUrl, development);
    await api.requestListTemplate('zeroToHundred');
    assert.deepEqual(requests, [`${expected}/api/lists/zeroToHundred/template`]);
  }

  const rejected = [
    [undefined, /required in production/],
    ['', /HTTP or HTTPS/],
    ['   ', /HTTP or HTTPS/],
    ['not a URL', /HTTP or HTTPS/],
    ['https://a.example:65536', /HTTP or HTTPS/],
    ['ftp://a.example', /HTTP or HTTPS/],
    ['https://user:dummy@a.example', /without credentials/],
    ['https://a.example?query=value', /a query/],
    ['https://a.example#fragment', /a fragment/],
    ['https://a.example?', /a query/],
    ['https://a.example#', /a fragment/],
    ['http://a.example', /must use HTTPS/],
    ['http://192.168.1.20:3001', /must use HTTPS/],
    ['http://localhost.example', /must use HTTPS/],
  ];
  for (const [configuredUrl, error] of rejected) {
    // Loading the module must succeed even when a request would fail.
    const { api, requests } = loadApi(configuredUrl, false);
    for (const request of Object.values(api)) {
      await assert.rejects(() => request('zeroToHundred'), error);
    }
    assert.deepEqual(requests, []);
  }

  const directories = ['', 'mnemo_app/', 'mnemo_server/', 'mnemo_server/nested/'];
  const privatePaths = directories.flatMap(dir =>
    ['.env', '.env.local', '.env.production', '.env.private-test'].map(file => dir + file));
  const templates = directories.map(dir => dir + '.env.example');
  const result = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], {
    cwd: path.join(__dirname, '../..'),
    input: [...privatePaths, ...templates].join('\n') + '\n',
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), privatePaths);
  console.log('Frontend configuration and repository ignore checks passed.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
