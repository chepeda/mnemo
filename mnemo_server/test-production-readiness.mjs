import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { createAiProtection } from "./aiProtection.js";
import { createRateLimiter } from "./httpProtection.js";
import { readRuntimeConfig } from "./runtimeConfig.js";
import { generationRoutes } from "./requestValidation.js";
import { mockServer } from "./testSupport.mjs";

const dummyKey = "dummy-e6-key";
const sensitive = "synthetic-sensitive-input";
const dev = { AI_ENABLED: "true", OPENAI_API_KEY: dummyKey };
const prod = { NODE_ENV: "production" };
const api = "/api/symbols/";
const origin = "https://demo.example.test";
const output = data => ({ output_text: JSON.stringify(data) });
const render = readFileSync(new URL("../render.yaml", import.meta.url), "utf8");
assert.match(render, /- key: AI_ENABLED\s+value: "false"/);

function provider(payload, _options, call) {
  const format = payload.text.format.name;
  if (format === "mnemonic_pair") return output({ openingSymbol: "lock", closingSymbol: "key" });
  if (format === "mnemonic_partner") return output({ symbol: "arch" });
  assert.equal(format, "value_symbols");
  const { values } = JSON.parse(payload.input[1].content);
  return output({ items: values.map((value, i) => ({ value, symbol: `word-${call}-${i}` })) });
}

function start(env = dev, generate = provider) {
  const server = mockServer({ env, provider: generate });
  server.run();
  return server;
}

async function post(server, route, body, options) {
  return server.request("POST", api + route, { body, ...options }).done;
}

function checkError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.payload.code, code);
  assert.equal(typeof response.payload.error, "string");
  assert.match(response.payload.requestId, /^[0-9a-f-]{36}$/);
  assert.equal(response.headers["x-request-id"], response.payload.requestId);
  assert.equal(response.headers["cache-control"], "no-store");
}

const regular = start();
const health = await regular.request("GET", "/api/health").done;
assert.equal(health.status, 200);
assert.equal(health.payload.ok, true);
assert.equal(health.payload.aiEnabled, true);
assert.equal(health.headers["x-content-type-options"], "nosniff");
assert.equal(regular.settings.get("x-powered-by"), false);
for (const subtype of health.payload.supportedLists) {
  const template = await regular.request("GET", `/api/lists/${subtype}/template`).done;
  assert.equal(template.status, 200);
  assert.ok(template.payload.items.length > 0);
}
assert.equal(regular.calls.length, 0);
const full = await post(regular, "generate", { mode: "zeroToHundred" });
assert.equal(full.status, 200);
assert.equal(full.payload.items.length, 104);
assert.deepEqual(Array.from(full.payload.items.slice(0, 5), item => item.value), ["0000", "000", "00", "0", "1"]);
assert.equal(full.payload.mode, "zeroToHundred");
assert.equal(full.payload.subtype, "zeroToHundred");
assert.equal(regular.calls.length, 6);
assert.equal(full.headers["cache-control"], "no-store");
assert.ok(regular.calls.every(call => call.payload.max_output_tokens === 4096 &&
  call.options.maxRetries === 0 && !call.options.signal.aborted));
const thousands = await post(regular, "generate", { subtype: "thousands" });
assert.equal(thousands.status, 200);
assert.equal(thousands.payload.items.at(-1).value, "20000");
const bash = await post(regular, "generate", { subtype: "bashCommands" });
assert.equal(bash.status, 200);
assert.equal(bash.payload.items.length, 168);
const beforeEmpty = regular.calls.length;
const empty = await post(regular, "generate", { subtype: "thousands", values: [] });
assert.equal(empty.status, 200);
assert.deepEqual(empty.payload.items, []);
assert.equal(regular.calls.length, beforeEmpty);
const legacy = await post(regular, "generate", { subtype: "zeroToHundred", mode: "zeroToHundred", values: [2, "2", 1] });
assert.deepEqual(legacy.payload.items.map(item => item.value), ["2", "1"]);
assert.deepEqual((await post(regular, "generate-pair", { openingValue: 1, closingValue: "2", language: "en" })).payload,
  { openingSymbol: "lock", closingSymbol: "key" });
assert.deepEqual((await post(regular, "generate-pair-partner", { fixedSymbol: "lock", missingValue: 2 })).payload, { symbol: "arch" });
assert.deepEqual((await post(regular, "generate-pair-partner", { fixedSymbol: sensitive, missingValue: "2" })).payload, { symbol: "arch" });
assert.ok(!regular.calls.at(-1).payload.input[0].content.includes(sensitive));
assert.ok(regular.calls.at(-1).payload.input[1].content.includes(sensitive));
assert.equal((await post(regular, "regenerate", { value: 10, language: "legacy" })).payload.value, "10");
assert.match(regular.calls.at(-1).payload.input[0].content, /AUSGABESPRACHE: DEUTSCH/);
assert.ok(regular.calls.some(call => call.payload.input[0].content.includes("OUTPUT LANGUAGE: ENGLISH")));

const invalid = start({ ...dev, API_BODY_BYTES: "4096", API_MAX_SYMBOLS: "3" });
for (const [route, body] of [
  ["generate", {}], ["generate", { subtype: "unknown" }], ["generate", { subtype: null, mode: "thousands" }],
  ["generate", { subtype: "thousands", mode: "zeroToHundred" }],
  ["generate", { subtype: "thousands", values: ["9999"] }],
  ["generate", { subtype: "thousands", values: [[1000]] }], ["generate-pair", { openingValue: 0 }],
  ["generate-pair", { openingValue: 1, closingValue: "1" }],
  ["generate-pair-partner", { fixedSymbol: " ", missingValue: "2" }], ["regenerate", []],
  ["regenerate", { value: null }], ["regenerate", { value: {} }], ["regenerate", { value: "  " }],
  ["regenerate", { value: "2", language: ["en"] }], ["regenerate", { value: "2", language: null }],
  ["regenerate", { value: "2", enabledCategories: ["constructor"] }],
  ["regenerate", { value: "2", enabledCategories: ["unknown"] }],
  ["regenerate", { value: "2", enabledCategories: ["general", "general"] }],
  ["regenerate", { value: "2", existingSymbols: [""] }], ["regenerate", { value: "2", existingSymbols: null }],
  ["regenerate", { value: "2", existingSymbols: [{ nested: true }] }],
  ["regenerate", { value: "2", extras: { nested: true } }],
]) checkError(await post(invalid, route, body), 400, "INVALID_REQUEST");
for (const subtype of ["__proto__", "toString", "constructor"]) {
  checkError(await invalid.request("GET", `/api/lists/${subtype}/template`).done, 400, "INVALID_REQUEST");
  checkError(await post(invalid, "generate", { mode: subtype }), 400, "INVALID_REQUEST");
}
checkError(await post(invalid, "regenerate", undefined, { raw: "{not json" }), 400, "INVALID_REQUEST");
checkError(await post(invalid, "regenerate", undefined), 400, "INVALID_REQUEST");
checkError(await post(invalid, "regenerate", { value: "2" }, { headers: { "content-type": "text/plain" } }), 415, "UNSUPPORTED_MEDIA_TYPE");
checkError(await post(invalid, "regenerate", { value: "2" }, { headers: { "content-encoding": "gzip" } }), 415, "UNSUPPORTED_MEDIA_TYPE");
checkError(await post(invalid, "regenerate", { value: "a".repeat(4096) }), 413, "PAYLOAD_TOO_LARGE");
checkError(await post(invalid, "generate-pair-partner", { fixedSymbol: "a".repeat(513), missingValue: "2" }), 413, "PAYLOAD_TOO_LARGE");
checkError(await post(invalid, "regenerate", { value: "2", existingSymbols: ["a", "b", "c", "d"] }), 413, "PAYLOAD_TOO_LARGE");
checkError(await invalid.request("GET", "/api/not-found").done, 404, "NOT_FOUND");
const method = await invalid.request("PUT", "/api/health").done;
checkError(method, 405, "METHOD_NOT_ALLOWED");
assert.match(method.headers.allow, /GET/);
assert.equal(invalid.calls.length, 0);

for (const env of [
  { NODE_ENV: "" }, { NODE_ENV: "staging" }, { AI_ENABLED: "TRUE" }, { AI_CALLS_PER_DAY: "0" },
  { BIND_HOST: "" }, { BIND_HOST: "localhost" },
  { ...prod, AI_ENABLED: "true", RATE_AI: "31" },
  { AI_CALLS_PER_MINUTE: "Infinity" }, { AI_MAX_CONCURRENT: "17" }, { AI_CALL_TIMEOUT_MS: "-1" },
  { AI_REQUEST_TIMEOUT_MS: "50" }, { RATE_MAX_CLIENTS: "0" }, { API_BODY_BYTES: "" }, { AI_MAX_VALUES: "102" },
  { ALLOWED_ORIGINS: "" }, { ALLOWED_ORIGINS: "*" }, { ALLOWED_ORIGINS: "file://domain" },
  { ALLOWED_ORIGINS: "https://example.test/route" }, { ALLOWED_ORIGINS: "https://example.test:99999" },
  { ALLOWED_ORIGINS: "https://example.test:" },
  { ALLOWED_ORIGINS: "https://user@example.test" }, { ALLOWED_ORIGINS: "https://example.test, https://EXAMPLE.test:443" },
  { ...prod, ALLOWED_ORIGINS: "http://example.test" }, { TRUSTED_PROXIES: "true" },
  { TRUSTED_PROXIES: "0.0.0.0/0" }, { TRUSTED_PROXIES: "10.0.0.1/33" }, { TRUSTED_PROXIES: "10.0.0.1,10.0.0.1" },
]) assert.throws(() => readRuntimeConfig({ ...dev, ...env }, 101));
assert.throws(() => readRuntimeConfig({ ...prod, AI_ENABLED: "true" }, 101), /OPENAI_API_KEY/);
assert.equal(readRuntimeConfig({ ...prod, BIND_HOST: "0.0.0.0", PORT: "10000" }, 101).host, "0.0.0.0");
assert.deepEqual(readRuntimeConfig({ ...dev, TRUSTED_PROXIES: "192.0.2.1, 2001:db8::/64" }, 101).trustedProxies,
  ["192.0.2.1", "2001:db8::/64"]);

const localhost = await regular.request("GET", "/api/health", { headers: { origin: "http://localhost:8081" } }).done;
assert.equal(localhost.headers["access-control-allow-origin"], "http://localhost:8081");
const desktopEnv = { ...dev, NODE_ENV: "development", BIND_HOST: "127.0.0.1", PORT: "3001",
  ALLOWED_ORIGINS: "http://localhost:8081,http://127.0.0.1:8081", TRUSTED_PROXIES: "false" };
const desktopConfig = readRuntimeConfig(desktopEnv, 101);
assert.equal(desktopConfig.host, "127.0.0.1");
assert.equal(desktopConfig.port, 3001);
assert.equal(desktopConfig.ai.enabled, true);
const desktop = start(desktopEnv);
for (const desktopOrigin of desktopConfig.origins) {
  const result = await post(desktop, "regenerate", { value: "1" }, { headers: { origin: desktopOrigin } });
  assert.equal(result.status, 200);
  assert.equal(result.headers["access-control-allow-origin"], desktopOrigin);
}
checkError(await post(desktop, "regenerate", { value: "1" }, { headers: { origin } }), 403, "ORIGIN_DENIED");
assert.equal(desktop.calls.length, 2);
const lan = start({ ...dev, ALLOWED_ORIGINS: "http://192.168.1.50:8081" });
assert.equal((await lan.request("GET", "/api/health", { headers: { origin: "http://192.168.1.50:8081" } }).done).status, 200);
const publicServer = start({ ...prod, ALLOWED_ORIGINS: `${origin},http://[::1]:8081` });
assert.equal(publicServer.clients.length, 0);
assert.equal((await publicServer.request("GET", "/api/health").done).payload.aiEnabled, false);
assert.equal((await publicServer.request("GET", "/api/lists/zeroToHundred/template").done).status, 200);
const preflight = await publicServer.request("OPTIONS", api + "regenerate", { headers: {
  origin, "access-control-request-method": "POST", "access-control-request-headers": "content-type",
} }).done;
assert.equal(preflight.status, 204);
assert.equal(preflight.headers["access-control-allow-origin"], origin);
assert.equal(preflight.headers["access-control-allow-credentials"], undefined);
checkError(await publicServer.request("GET", "/api/health", { headers: { origin: "https://unlisted.example.test" } }).done, 403, "ORIGIN_DENIED");
const disabled = await post(publicServer, "regenerate", { value: 1 }, { headers: { origin } });
checkError(disabled, 503, "AI_DISABLED");
assert.equal(disabled.headers["access-control-allow-origin"], origin);
checkError(await post(publicServer, "generate", { mode: "zeroToHundred" }), 503, "AI_DISABLED");
assert.equal(publicServer.calls.length, 0);
assert.equal(start({ AI_ENABLED: "false" }).clients.length, 0);
const noOptIn = start({ OPENAI_API_KEY: dummyKey, BIND_HOST: "127.0.0.1" });
assert.equal(noOptIn.clients.length, 0);
checkError(await post(noOptIn, "regenerate", { value: "1" }, { headers: { origin: "http://localhost:8081" } }), 503, "AI_DISABLED");
assert.equal(noOptIn.calls.length, 0);
const publicAi = start({ ...prod, ...dev, AI_ACCESS_MODE: "allowlist",
  AI_ALLOWED_IPS: "198.51.100.2", AI_TRUSTED_PROXY_CIDRS: "192.0.2.1/32" });
const publicPost = (route, body) => post(publicAi, route, body, { headers: { "x-forwarded-for": "198.51.100.2" } });
checkError(await publicPost("regenerate", {}), 400, "INVALID_REQUEST");
checkError(await publicPost("generate", { mode: "zeroToHundred" }), 413, "PAYLOAD_TOO_LARGE");
assert.equal(publicAi.calls.length, 0);
assert.equal((await publicPost("regenerate", { value: "1" })).status, 200);
assert.equal(publicAi.calls[0].payload.max_output_tokens, 3072);

// Documentation-only address ranges. No network or provider is involved.
const access = { ...prod, ...dev, AI_ACCESS_MODE: "allowlist",
  AI_ALLOWED_IPS: "198.51.100.10,2001:db8:1::a",
  AI_TRUSTED_PROXY_CIDRS: "192.0.2.0/28,2001:db8:2::/64" };
for (const override of [
  { AI_ACCESS_MODE: undefined }, { AI_ACCESS_MODE: "development" }, { AI_ACCESS_MODE: "verify" },
  { AI_ALLOWED_IPS: "" }, { AI_ALLOWED_IPS: undefined }, { AI_ALLOWED_IPS: "*" },
  { AI_ALLOWED_IPS: "198.51.100.10/32" }, { AI_ALLOWED_IPS: "198.51.100.10," },
  { AI_ALLOWED_IPS: "198.51.100.10,::ffff:c633:640a" }, { AI_ALLOWED_IPS: "192.0.2.1" },
  { AI_ALLOWED_IPS: "2001:db8::1%scope" }, { AI_TRUSTED_PROXY_CIDRS: undefined },
  { AI_TRUSTED_PROXY_CIDRS: "192.0.2.1/24" }, { AI_TRUSTED_PROXY_CIDRS: "::/0" },
  { AI_TRUSTED_PROXY_CIDRS: "192.0.2.0/28,192.0.2.2/32" }, { AI_TRUSTED_PROXY_CIDRS: "true" },
]) assert.throws(() => readRuntimeConfig({ ...access, ...override }, 168));
assert.throws(() => readRuntimeConfig({ ...dev, RENDER: "true" }, 168));
const via = value => ({ headers: { "x-forwarded-for": value } });
const allowed = via("198.51.100.10");
const v6 = via("2001:0DB8:0001:0:0:0:0:000A, 2001:db8:2::1, 192.0.2.3");
const healthFor = (server, options) => server.request("GET", "/api/health", options).done;
const disabledAi = start({ ...access, AI_ENABLED: "false" });
const probe = start({ ...access, AI_ACCESS_MODE: "verify", AI_ENABLED: "false", OPENAI_API_KEY: undefined });
for (const server of [disabledAi, probe]) {
  const response = await healthFor(server, allowed);
  assert.equal(response.payload.aiEnabled, false);
  assert.equal(response.headers["cache-control"], "private, no-store");
  checkError(await post(server, "regenerate", { value: "1" }, allowed), 503, "AI_DISABLED");
  assert.equal(server.calls.length + server.clients.length, 0);
}
assert.equal((await healthFor(probe, allowed)).payload.aiEligible, true);
assert.equal((await healthFor(probe, via("198.51.100.11"))).payload.aiEligible, false);
const bodies = {
  generate: { mode: "zeroToHundred", values: ["1"] },
  regenerate: { value: "1" },
  "generate-pair": { openingValue: "1", closingValue: "2" },
  "generate-pair-partner": { fixedSymbol: "lock", missingValue: "2" },
};
assert.deepEqual(Object.keys(bodies).sort(), [...generationRoutes].sort());
const guarded = start({ ...access, RATE_AI: "30", TRUSTED_PROXIES: "192.0.2.0/24" });
for (const options of [
  {}, via("198.51.100.100"), via("198.51.100.10, 198.51.100.11"), via("198.51.100.10,"),
  via("198.51.100.10, 192.0.2.1"), via("198.51.100.10:443"), via("unknown"), via("\u00a0198.51.100.10"),
  via("198.51.100.10, bad"), { ...allowed, ip: "192.0.2.88" }, { ...allowed, ip: "invalid" },
  { rawHeaders: ["X-Forwarded-For", "198.51.100.10", "x-forwarded-for", "192.0.2.2"] },
  ...["forwarded", "x-real-ip", "cf-connecting-ip"].map(name => ({
    headers: { ...allowed.headers, [name]: "198.51.100.10" } })),
]) {
  const response = await healthFor(guarded, options);
  assert.equal(response.payload.aiEnabled, false);
  assert.deepEqual(Object.keys(response.payload).sort(), ["aiEnabled", "ok", "supportedLists"]);
  checkError(await post(guarded, "regenerate", bodies.regenerate, options), 403, "AI_DENIED");
}
for (const [route, body] of Object.entries(bodies)) {
  checkError(await post(guarded, route, body, via("198.51.100.11")), 403, "AI_DENIED");
}
assert.equal(guarded.calls.length, 0);
assert.ok(!JSON.stringify(guarded.messages).includes("198.51.100"));
for (const options of [allowed, v6, via("::ffff:198.51.100.10"), { ...allowed, ip: "::ffff:c000:201" }]) {
  assert.equal((await healthFor(guarded, options)).payload.aiEnabled, true);
}
for (const [route, body] of Object.entries(bodies)) {
  assert.equal((await post(guarded, route, body, allowed)).status, 200);
}
assert.equal(guarded.calls.length, 4);
const perClient = start({ ...access, RATE_AI: "1" });
const regenerate = (server, options) => post(server, "regenerate", bodies.regenerate, options);
assert.equal((await regenerate(perClient, allowed)).status, 200);
checkError(await regenerate(perClient, via("::ffff:c633:640a, 192.0.2.4")), 429, "RATE_LIMITED");
assert.equal((await regenerate(perClient, v6)).status, 200);
// Reserved documentation networks only. A trusted peer models an isolated ingress.
const retired = { ...access, AI_CLIENT_IP_SOURCE: "render-forwarded", AI_TRUSTED_PROXY_CIDRS: undefined };
assert.throws(() => start(retired), /AI_CLIENT_IP_SOURCE/);
const legacySource = start({ ...retired, AI_ENABLED: "false", AI_ACCESS_MODE: "verify" });
assert.equal((await healthFor(legacySource, allowed)).payload.aiEligible, false);
assert.equal(legacySource.clients.length, 0);
const cfConfig = { ...access, AI_CLIENT_IP_SOURCE: "render-cloudflare", TRUSTED_PROXIES: "false" };
const verification = { ...cfConfig, AI_ENABLED: "false", AI_ACCESS_MODE: "verify", OPENAI_API_KEY: undefined };
const cf = value => ({ headers: { "cf-connecting-ip": value } });
const good = cf("198.51.100.10");
const mixed = { headers: { ...good.headers, "x-forwarded-for": "198.51.100.11, 192.0.2.3",
  forwarded: sensitive, "x-real-ip": "198.51.100.11" } };
const forged = { headers: { ...allowed.headers, ...cf("198.51.100.11").headers } };
const direct = { ...good, ip: "192.0.2.88" };
const privatePeer = { ...good, ip: "10.0.0.7" };
for (const override of [
  { AI_CLIENT_IP_SOURCE: "forwarded" }, { AI_CLIENT_IP_SOURCE: "" },
  { AI_ALLOWED_IPS: "" }, { AI_ALLOWED_IPS: undefined }, { AI_ALLOWED_IPS: "*" },
  { AI_TRUSTED_PROXY_CIDRS: undefined }, { AI_TRUSTED_PROXY_CIDRS: "" },
  { AI_TRUSTED_PROXY_CIDRS: "::/0" }, { AI_VERIFY_DIAGNOSTICS: "yes" },
]) assert.throws(() => readRuntimeConfig({ ...cfConfig, ...override }, 168));
const isolated = start({ ...verification, AI_TRUSTED_PROXY_CIDRS: undefined, AI_VERIFY_DIAGNOSTICS: "true" });
assert.equal((await healthFor(isolated, good)).payload.aiEligible, false);
assert.equal(isolated.messages.at(-1), "AI verification: ingress_unconfigured");
assert.equal((await healthFor(start({ ...verification, AI_ALLOWED_IPS: "" }), good)).payload.aiEligible, false);
const diagnosticProbe = start({ ...verification, AI_VERIFY_DIAGNOSTICS: "true" });
assert.equal(diagnosticProbe.settings.get("trust proxy"), false);
const cases = [
  [{}, "missing_cf"], [allowed, "missing_cf"], [forged, "not_allowed"],
  [direct, "untrusted_proxy"], [privatePeer, "untrusted_proxy"],
  [{ ...good, ip: "::ffff:10.0.0.7" }, "untrusted_proxy"],
  [{ ...good, ip: "127.0.0.1" }, "untrusted_proxy"],
  [{ rawHeaders: ["CF-Connecting-IP", "198.51.100.10", "cf-connecting-ip", "198.51.100.10"] }, "duplicate_cf"],
  [{ rawHeaders: ["CF-Connecting-IP", sensitive, "CF-CONNECTING-IP", "198.51.100.10"] }, "duplicate_cf"],
  [{ rawHeaders: ["CF-Connecting-IP"] }, "invalid_fields"],
  [{ rawHeaders: ["CF-Connecting-IP", null] }, "invalid_fields"],
  [{ headers: { ...good.headers, "cf-connecting-ipv6": "2001:db8:1::a" } }, "ambiguous_cf"],
  ...["", "unknown", sensitive, "198.51.100.10:443", "198.51.100.10,", "198.51.100.10, 192.0.2.3",
    " 198.51.100.10", "198.051.100.10", "2001:db8:1::a%zone", "[2001:db8:1::a]"].map(value =>
      [{ headers: { ...allowed.headers, ...cf(value).headers } }, "invalid_address"]),
  [cf("198.51.100.100"), "not_allowed"], [cf("2001:db8:1::b"), "not_allowed"],
  [mixed, "match"], [good, "match"], [cf("::ffff:c633:640a"), "match"],
  [cf("::ffff:198.51.100.10"), "match"], [cf("2001:0DB8:0001:0:0:0:0:A"), "match"],
  [{ ...good, ip: "::ffff:192.0.2.1" }, "match"],
];
for (const [options, reason] of cases) {
  const before = diagnosticProbe.messages.length;
  const response = await healthFor(diagnosticProbe, options);
  assert.equal(response.payload.aiEligible, reason === "match");
  assert.equal(response.payload.aiEnabled, false);
  assert.equal(response.headers["cache-control"], "private, no-store");
  assert.deepEqual(Object.keys(response.payload).sort(), ["aiEligible", "aiEnabled", "ok", "supportedLists"]);
  assert.deepEqual(diagnosticProbe.messages.slice(before), ["AI verification: " + reason]);
}
for (const silent of [start(verification), start({ ...cfConfig, AI_VERIFY_DIAGNOSTICS: "true" }),
  start({ ...cfConfig, AI_ENABLED: "false", AI_VERIFY_DIAGNOSTICS: "true" }),
  start({ ...verification, AI_ENABLED: undefined, AI_VERIFY_DIAGNOSTICS: "true" })]) {
  const before = silent.messages.length;
  await healthFor(silent, mixed);
  assert.equal(silent.messages.length, before);
}
const renderActive = start({ ...cfConfig, RATE_AI: "30" });
for (const [route, body] of Object.entries(bodies)) {
  checkError(await post(diagnosticProbe, route, body, mixed), 503, "AI_DISABLED");
  for (const denied of [forged, allowed, direct, privatePeer]) {
    checkError(await post(renderActive, route, body, denied), 403, "AI_DENIED");
  }
}
assert.equal(diagnosticProbe.clients.length + diagnosticProbe.calls.length + renderActive.calls.length, 0);
for (const [route, body] of Object.entries(bodies)) {
  assert.equal((await post(renderActive, route, body, mixed)).status, 200);
}
const renderRates = start({ ...cfConfig, RATE_AI: "1" });
assert.equal((await regenerate(renderRates, good)).status, 200);
checkError(await regenerate(renderRates, cf("::ffff:198.51.100.10")), 429, "RATE_LIMITED");
assert.equal((await regenerate(renderRates, cf("2001:db8:1::a"))).status, 200);
assert.equal((await healthFor(start({ ...access, AI_CLIENT_IP_SOURCE: "trusted-proxy" }), v6)).payload.aiEnabled, true);

// Simulated Render web-service indicators do not establish the billing plan.
const freeConfig = { ...cfConfig, AI_CLIENT_IP_SOURCE: "render-cloudflare-free",
  AI_TRUSTED_PROXY_CIDRS: undefined, RENDER: "true", RENDER_SERVICE_TYPE: "web",
  AI_RENDER_FREE_CONFIRMED: "true" };
const freeVerify = { ...freeConfig, AI_ACCESS_MODE: "verify", AI_ENABLED: "false",
  AI_VERIFY_DIAGNOSTICS: "true", OPENAI_API_KEY: undefined };
for (const config of [freeVerify, freeConfig]) {
  for (const override of [
    { AI_RENDER_FREE_CONFIRMED: undefined }, { AI_RENDER_FREE_CONFIRMED: "false" },
    { AI_RENDER_FREE_CONFIRMED: "TRUE" }, { RENDER: undefined }, { RENDER: "false" },
    { RENDER_SERVICE_TYPE: undefined }, { RENDER_SERVICE_TYPE: "worker" },
    { NODE_ENV: undefined }, { NODE_ENV: "development" }, { NODE_ENV: "test" },
    { AI_TRUSTED_PROXY_CIDRS: access.AI_TRUSTED_PROXY_CIDRS },
  ]) assert.throws(() => readRuntimeConfig({ ...config, ...override }, 168));
}
assert.throws(() => start({ ...freeConfig, AI_ALLOWED_IPS: "" }), /AI_ALLOWED_IPS/);
assert.throws(() => start({ ...freeConfig, AI_CLIENT_IP_SOURCE: "render-forwarded" }), /AI_CLIENT_IP_SOURCE/);
assert.throws(() => start({ ...freeConfig, AI_CLIENT_IP_SOURCE: "render-cloudflare" }), /AI_TRUSTED_PROXY_CIDRS/);
assert.throws(() => start({ ...freeConfig, AI_CLIENT_IP_SOURCE: undefined }), /AI_TRUSTED_PROXY_CIDRS/);
const freeProbe = start(freeVerify);
assert.equal(freeProbe.settings.get("trust proxy"), false);
for (const [options, reason] of cases) {
  // Free depends on platform isolation instead of authenticating the socket peer.
  const expected = reason === "untrusted_proxy" ? "match" : reason;
  const response = await healthFor(freeProbe, options);
  assert.equal(response.payload.aiEligible, expected === "match");
  assert.equal(response.payload.aiEnabled, false);
  assert.equal(response.headers["cache-control"], "private, no-store");
  assert.deepEqual(Object.keys(response.payload).sort(), ["aiEligible", "aiEnabled", "ok", "supportedLists"]);
  assert.equal(freeProbe.messages.at(-1), "AI verification: " + expected);
}
const freeActive = start({ ...freeConfig, RATE_AI: "30" });
for (const [route, body] of Object.entries(bodies)) {
  checkError(await post(freeProbe, route, body, mixed), 503, "AI_DISABLED");
  for (const options of [allowed, forged, cf("198.51.100.10, 192.0.2.3")]) {
    checkError(await post(freeActive, route, body, options), 403, "AI_DENIED");
  }
}
assert.equal(freeProbe.clients.length + freeProbe.calls.length + freeActive.calls.length, 0);
for (const [route, body] of Object.entries(bodies)) {
  assert.equal((await post(freeActive, route, body, mixed)).status, 200);
}
const freeRates = start({ ...freeConfig, RATE_AI: "1" });
assert.equal((await regenerate(freeRates, good)).status, 200);
checkError(await regenerate(freeRates, cf("::ffff:c633:640a")), 429, "RATE_LIMITED");
assert.equal((await regenerate(freeRates, cf("2001:db8:1::a"))).status, 200);

const globalLimit = start({ ...access, AI_REQUESTS_PER_MINUTE: "1" });
assert.equal((await regenerate(globalLimit, v6)).status, 200);
checkError(await regenerate(globalLimit, allowed), 429, "RATE_LIMITED");
assert.equal(globalLimit.calls.length, 1);

let clock = 0;
const limit = createRateLimiter({ windowMs: 2000, clients: 2, health: 3, template: 2, ai: 1 }, () => clock);
limit("ai", "one");
assert.throws(() => limit("ai", "one"), { status: 429, retryAfter: 2 });
limit("ai", "two");
assert.throws(() => limit("ai", "three"), { code: "RATE_LIMITED" });
limit("health", "three");
clock = 2000;
limit("ai", "three");
const rates = start({ ...dev, RATE_AI: "1" });
assert.equal(rates.settings.get("trust proxy"), false);
assert.equal((await post(rates, "regenerate", { value: "1" }, { headers: { "x-forwarded-for": "1.1.1.1" } })).status, 200);
const throttled = await post(rates, "generate-pair", { openingValue: "1", closingValue: "2" }, { headers: { "x-forwarded-for": "2.2.2.2" } });
checkError(throttled, 429, "RATE_LIMITED");
assert.ok(Number(throttled.headers["retry-after"]) > 0);
assert.equal((await rates.request("GET", "/api/health").done).status, 200);
assert.equal(rates.calls.length, 1);

const quota = start({ ...dev, AI_CALLS_PER_MINUTE: "1", AI_CALLS_PER_DAY: "1" }, () => {
  throw Object.assign(new Error(sensitive), { status: 500 });
});
checkError(await post(quota, "regenerate", { value: sensitive }), 502, "AI_UPSTREAM_ERROR");
const exhausted = await post(quota, "generate-pair", { openingValue: 1, closingValue: 2 }, { ip: "192.0.2.2" });
checkError(exhausted, 429, "AI_QUOTA");
assert.ok(Number(exhausted.headers["retry-after"]) > 0);
assert.equal(quota.calls.length, 1);
assert.ok(!JSON.stringify(quota.messages).includes(sensitive));
assert.ok(!JSON.stringify(quota.messages).includes(dummyKey));

const batch = start({ ...dev, AI_CALLS_PER_REQUEST: "2" }, (payload, options, call) => {
  if (call === 1) {
    const { values } = JSON.parse(payload.input[1].content);
    return output({ items: values.map(value => ({ value, symbol: "excluded" })) });
  }
  return provider(payload, options, call);
});
checkError(await post(batch, "generate", {
  mode: "zeroToHundred", values: Array.from({ length: 21 }, (_, i) => i), excludedSymbols: ["excluded"],
}), 429, "AI_REQUEST_BUDGET");
assert.equal(batch.calls.length, 2);
assert.equal(JSON.parse(batch.calls[1].payload.input[1].content).values.length, 20);
const input = start({ ...dev, AI_MAX_INPUT_BYTES: "4096" });
checkError(await post(input, "regenerate", { value: "2", existingSymbols: Array.from({ length: 40 }, (_, i) => i + "a".repeat(300)) }),
  413, "AI_INPUT_TOO_LARGE");
assert.equal(input.calls.length, 0);

for (const [upstreamStatus, status, code] of [[429, 503, "AI_UPSTREAM_BUSY"], [401, 502, "AI_UPSTREAM_ERROR"], [500, 502, "AI_UPSTREAM_ERROR"]]) {
  const failing = start(dev, () => { throw Object.assign(new Error(sensitive), { status: upstreamStatus, body: dummyKey }); });
  const response = await post(failing, "regenerate", { value: sensitive });
  checkError(response, status, code);
  assert.equal(failing.calls.length, 1);
  const publicData = JSON.stringify([response.payload, failing.messages]);
  assert.ok(!publicData.includes(sensitive) && !publicData.includes(dummyKey));
  assert.equal(JSON.parse(failing.messages.at(-1)).providerCalls, 1);
}
const malformed = start(dev, () => ({ output_text: "not json " + sensitive }));
checkError(await post(malformed, "regenerate", { value: "2" }), 502, "AI_INVALID_RESPONSE");
assert.equal(malformed.calls.length, 1);
const internal = start();
checkError(await internal.request("GET", "/api/lists/%G1/template").done, 400, "INVALID_REQUEST");
internal.routes.set("GET /api/health", () => { throw new Error(sensitive); });
const failedHealth = await internal.request("GET", "/api/health").done;
checkError(failedHealth, 500, "INTERNAL_ERROR");
assert.ok(!JSON.stringify([failedHealth.payload, internal.messages]).includes(sensitive));

function untilCancelled(_payload, { signal }) {
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}
const concurrent = start({ ...dev, AI_MAX_CONCURRENT: "1" }, (payload, options, call) =>
  call === 1 ? untilCancelled(payload, options) : provider(payload, options, call));
const pending = concurrent.request("POST", api + "regenerate", { body: { value: "1" } });
assert.equal(concurrent.calls.length, 1);
checkError(await post(concurrent, "regenerate", { value: "2" }), 429, "AI_BUSY");
pending.res.emit("close");
checkError(await pending.done, 499, "REQUEST_CANCELLED");
assert.ok(concurrent.calls[0].options.signal.aborted);
assert.equal((await post(concurrent, "regenerate", { value: "2" })).status, 200);
const slow = start({ ...dev, AI_MAX_CONCURRENT: "1", AI_CALL_TIMEOUT_MS: "15", AI_REQUEST_TIMEOUT_MS: "90" },
  (payload, options, call) => call === 1 ? untilCancelled(payload, options) : provider(payload, options, call));
checkError(await post(slow, "regenerate", { value: "1" }), 504, "AI_TIMEOUT");
assert.ok(slow.calls[0].options.signal.aborted);
assert.equal((await post(slow, "regenerate", { value: "2" })).status, 200);
const deadline = start({ ...dev, AI_CALL_TIMEOUT_MS: "10", AI_REQUEST_TIMEOUT_MS: "10" }, untilCancelled);
checkError(await post(deadline, "regenerate", { value: "1" }), 504, "AI_TIMEOUT");
const recovery = start({ ...dev, AI_MAX_CONCURRENT: "1" }, (payload, options, call) => {
  if (call === 1) throw new Error(sensitive);
  return provider(payload, options, call);
});
checkError(await post(recovery, "regenerate", { value: "1" }), 502, "AI_UPSTREAM_ERROR");
assert.equal((await post(recovery, "regenerate", { value: "2" })).status, 200);

let time = 0;
const config = readRuntimeConfig({ ...dev, AI_CALLS_PER_MINUTE: "1", AI_CALLS_PER_DAY: "2" }, 101).ai;
const protection = createAiProtection(config, { responses: { create: () => output({}) } }, () => time);
const attempt = () => protection.run(Object.assign(new EventEmitter(), { socket: { remoteAddress: "192.0.2.1" } }), new EventEmitter(), () => protection.create({ input: [] }));
const reservations = await Promise.allSettled([attempt(), attempt()]);
assert.equal(reservations.filter(result => result.status === "fulfilled").length, 1);
assert.equal(reservations.find(result => result.status === "rejected").reason.code, "AI_QUOTA");
time = 60000;
await attempt();
time = 120000;
await assert.rejects(attempt, { code: "AI_QUOTA" });
time = 86400000;
await attempt();
console.log("Production configuration, ingress, validation, budgets, redaction and cancellation verified with mocks.");
