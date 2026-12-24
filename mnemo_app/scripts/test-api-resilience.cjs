const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

function source(file) {
  return stripTypeScriptTypes(readFileSync(path.join(__dirname, '../src', file), 'utf8'))
    .replace(/^export /gm, '');
}

const client = source('services/mnemonicApi.ts');
const translate = runInNewContext(source('i18n/translations.ts') + '\ntranslate');
const sensitive = 'synthetic-provider-detail';
const ok = data => ({ ok: true, status: 200, json: async () => data });
const rejectJson = async () => { throw new Error(sensitive); };

function load(fetch, setTimer = setTimeout, clearTimer = clearTimeout) {
  return runInNewContext(client + '\n({ requestAiAvailability, requestListTemplate, requestGeneratedList, requestMnemonicPair, ' +
    'requestMnemonicPairPartner, requestRegeneratedMnemonic, mnemonicApiErrorKey })', {
    URL, AbortController, setTimeout: setTimer, clearTimeout: clearTimer, fetch,
    __DEV__: false, process: { env: { EXPO_PUBLIC_API_URL: 'https://api.example.test/' } },
  });
}

async function assertClientError(api, operation, key) {
  await assert.rejects(operation, error => {
    assert.equal(api.mnemonicApiErrorKey(error), 'mode1.api.' + key);
    assert.ok(!error.stack.includes(sensitive));
    for (const language of ['de', 'en']) assert.ok(translate(language, api.mnemonicApiErrorKey(error)).trim());
    assert.notEqual(translate('de', api.mnemonicApiErrorKey(error)), translate('en', api.mnemonicApiErrorKey(error)));
    return true;
  });
}

async function main() {
  for (const value of [true, false, undefined, "true", 1]) {
    const api = load(async (url, options) => {
      assert.equal(url, "https://api.example.test/api/health");
      assert.equal(options.cache, "no-store");
      return ok({ ok: true, aiEnabled: value, aiEligible: true });
    });
    assert.equal(await api.requestAiAvailability(), value === true);
  }
  assert.equal(await load(rejectJson).requestAiAvailability(), false);
  const controls = readFileSync(path.join(__dirname, "../src/components/mode1/ListGenerationControls.tsx"), "utf8");
  assert.match(controls, /fillAllDisabled = aiBlocked/);
  assert.match(controls, /disabled=\{isHelpMode \|\| aiBlocked/);
  assert.match(controls, /disabled=\{isHelpMode \|\| loading \|\| !hasAssignedMnemonics/);
  assert.match(readFileSync(path.join(__dirname, "../src/components/mode1/MnemonicListEditor.tsx"), "utf8"),
    /disabled=\{isHelpMode \|\| !aiAvailable \|\| regenerating/);
  const requests = [];
  const success = load(async (url, options) => {
    requests.push({ url, options });
    if (url.endsWith('/template')) return ok({ items: [{ value: '1' }] });
    if (url.endsWith('/generate')) return ok({ items: [{ value: '1', symbol: 'leaf' }] });
    if (url.endsWith('/generate-pair')) return ok({ openingSymbol: 'leaf', closingSymbol: 'tree' });
    return ok({ value: '1', symbol: 'tree' });
  });
  assert.equal((await success.requestListTemplate('zeroToHundred'))[0].value, '1');
  assert.equal((await success.requestGeneratedList('zeroToHundred', ['1'], [], [], 'de'))[0].symbol, 'leaf');
  assert.equal((await success.requestMnemonicPair('1', '2', [], [], 'en')).closingSymbol, 'tree');
  assert.equal(await success.requestMnemonicPairPartner('leaf', '2', [], [], 'de'), 'tree');
  assert.equal(await success.requestRegeneratedMnemonic('1', [], [], 'en'), 'tree');
  assert.equal(requests.length, 5);
  assert.ok(requests.every(({ url }) => url.startsWith('https://api.example.test/api/')));
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    mode: 'zeroToHundred', values: ['1'], enabledCategories: [], excludedSymbols: [], language: 'de',
  });
  assert.equal(JSON.parse(requests[4].options.body).language, 'en');

  // Empty list slots and saved-list placeholders must never be sent as exclusions.
  const placeholders = [' ', 'leaf', '', ' leaf ', 'tree', '\t'];
  await success.requestGeneratedList('zeroToHundred', ['1'], [], placeholders, 'de');
  await success.requestMnemonicPair('1', '2', placeholders, [], 'en');
  await success.requestMnemonicPairPartner('leaf', '2', placeholders, [], 'de');
  await success.requestRegeneratedMnemonic('1', placeholders, [], 'en');
  for (const { options } of requests.slice(5)) {
    const body = JSON.parse(options.body);
    assert.deepEqual(body.excludedSymbols ?? body.existingSymbols, ['leaf', 'tree']);
  }
  assert.deepEqual(placeholders, [' ', 'leaf', '', ' leaf ', 'tree', '\t']);

  const network = load(async () => { throw new Error(sensitive); });
  await assertClientError(network, () => network.requestListTemplate('zeroToHundred'), 'network');
  for (const data of [null, { items: [{}] }, { items: 'text' }]) {
    const invalid = load(async () => ok(data));
    await assertClientError(invalid, () => invalid.requestListTemplate('zeroToHundred'), 'invalidResponse');
  }
  const invalidPair = load(async () => ok({ openingSymbol: {}, closingSymbol: 'tree' }));
  await assertClientError(invalidPair, () => invalidPair.requestMnemonicPair('1', '2', [], [], 'en'), 'invalidResponse');
  const invalidJson = load(async () => ({ ...ok(null), json: rejectJson }));
  await assertClientError(invalidJson, () => invalidJson.requestListTemplate('zeroToHundred'), 'invalidResponse');

  for (const [status, code, key] of [
    [400, 'INVALID_REQUEST', 'invalidRequest'], [413, 'AI_INPUT_TOO_LARGE', 'tooLarge'],
    [429, 'RATE_LIMITED', 'rateLimit'], [429, 'AI_BUSY', 'rateLimit'],
    [429, 'AI_QUOTA', 'quota'], [429, 'AI_REQUEST_BUDGET', 'requestBudget'],
    [503, 'AI_DISABLED', 'disabled'], [503, 'AI_UPSTREAM_BUSY', 'unavailable'],
    [502, 'AI_UPSTREAM_ERROR', 'unavailable'], [504, 'AI_TIMEOUT', 'timeout'],
    [500, 'toString', 'unavailable'],
  ]) {
    let attempts = 0;
    const failed = load(async () => {
      attempts++;
      return { ok: false, status, json: async () => ({ code, error: sensitive }) };
    });
    await assertClientError(failed, () => failed.requestRegeneratedMnemonic('1', [], [], 'en'), key);
    assert.equal(attempts, 1);
  }
  const gateway = load(async () => ({ ok: false, status: 503, json: rejectJson }));
  await assertClientError(gateway, () => gateway.requestListTemplate('zeroToHundred'), 'unavailable');

  for (const stallBody of [true, false]) {
    let expire, cleared, signal;
    const slow = load((_url, options) => {
      signal = options.signal;
      const stalled = () => new Promise(() => {});
      return stallBody ? { ...ok(null), json: stalled } : stalled();
    }, (callback, ms) => {
      assert.equal(ms, 310000);
      expire = callback;
      return 1;
    }, timer => { cleared = timer; });
    const request = slow.requestRegeneratedMnemonic('1', [], [], 'de');
    const checked = assertClientError(slow, () => request, 'timeout');
    expire();
    await checked;
    assert.equal(cleared, 1);
    assert.equal(signal.aborted, true);
  }
  console.log('Frontend API success, failure, cancellation and bilingual messages verified with mocks.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
