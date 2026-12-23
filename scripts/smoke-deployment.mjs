import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { deploymentOrigin, staticPages } from "../mnemo_app/scripts/web-deployment.mjs";

const healthPath = "/api/health";
const templatePath = "/api/lists/zeroToHundred/template";
const aiPath = "/api/symbols/regenerate";
const startupTimeout = 10_000;
const requestTimeout = 30_000;

async function request(base, path, status, options) {
  const response = await fetch(base + path, {
    ...options, redirect: "error", signal: AbortSignal.timeout(requestTimeout),
  });
  if (response.status !== status) {
    await response.body?.cancel();
    throw new Error(`${options?.method ?? "GET"} ${path}: expected ${status}, got ${response.status}.`);
  }
  return response;
}

async function health(api) {
  const response = await request(api, healthPath, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.ok(body.supportedLists?.includes("zeroToHundred"));
}

async function errorResponse(response, code) {
  const body = await response.json();
  assert.deepEqual(Object.keys(body).sort(), ["code", "error", "requestId"]);
  assert.equal(body.code, code);
  assert.equal(typeof body.error, "string");
  assert.match(body.requestId, /^[0-9a-f-]{36}$/);
  assert.equal(response.headers.get("x-request-id"), body.requestId);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(body.error, /synthetic-private-input|OPENAI_API_KEY|node_modules|stack trace/i);
}

async function verifyApi(api, origin, local) {
  await health(api);
  const template = await request(api, templatePath, 200, { headers: { Origin: origin } });
  assert.equal(template.headers.get("access-control-allow-origin"), origin);
  assert.equal(template.headers.get("access-control-allow-credentials"), null);
  const body = await template.json();
  assert.equal(body.subtype, "zeroToHundred");
  assert.equal(body.items.length, 104);
  assert.deepEqual(body.items.slice(0, 5).map(item => item.value), ["0000", "000", "00", "0", "1"]);

  const denied = await request(api, templatePath, 403, { headers: { Origin: "https://unlisted.invalid" } });
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
  await errorResponse(denied, "ORIGIN_DENIED");

  const preflight = await request(api, aiPath, 204, { method: "OPTIONS", headers: {
    Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type",
  } });
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.match(preflight.headers.get("access-control-allow-methods"), /\bPOST\b/);
  assert.match(preflight.headers.get("access-control-allow-headers"), /\bcontent-type\b/i);

  const post = (body, status) => request(api, aiPath, status, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body,
  });
  if (local) {
    await errorResponse(await request(api, "/api/phase-f-unknown", 404), "NOT_FOUND");
    await errorResponse(await post('{"value":"synthetic-private-input"', 400), "INVALID_REQUEST");
    await errorResponse(await post(JSON.stringify({ value: "x".repeat(65_536) }), 413), "PAYLOAD_TOO_LARGE");
  }
  // The disabled guard precedes schema validation. If enabled accidentally, {} fails
  // validation before generation, so even the hosted probe cannot reach the provider.
  const disabled = await post("{}", 503);
  assert.equal(disabled.headers.get("access-control-allow-origin"), origin);
  await errorResponse(disabled, "AI_DISABLED");
}

async function runLocal() {
  const host = "127.0.0.1";
  const origin = "http://127.0.0.1:8081";
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));

  const entry = fileURLToPath(new URL("../mnemo_server/index.js", import.meta.url));
  // Run real Express and replace the provider with a tripwire. Any construction
  // fails the test, and the subprocess has no key or inherited application env.
  const guard = `import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
      if (specifier === "openai") return { shortCircuit: true,
        url: "data:text/javascript,export default class { constructor() { throw new Error('Unexpected provider construction'); } }" };
      return next(specifier, context);
    }});`;
  const child = spawn(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(guard), entry], {
    env: { NODE_ENV: "production", AI_ENABLED: "false", TRUSTED_PROXIES: "false",
      PORT: String(port), BIND_HOST: host, ALLOWED_ORIGINS: origin },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  const collect = chunk => { logs = (logs + chunk).slice(-16_384); };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  const closed = new Promise(resolve => child.once("close", resolve));
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Backend startup timed out.")), startupTimeout);
      child.once("error", error => { clearTimeout(timer); reject(error); });
      closed.then(code => { clearTimeout(timer); reject(new Error(`Backend exited during startup (${code}).`)); });
      function ready() {
        if (!logs.includes(`Mnemo API listening on port ${port}`)) return;
        clearTimeout(timer);
        child.stdout.off("data", ready);
        resolve();
      }
      child.stdout.on("data", ready);
    });
    await verifyApi(`http://${host}:${port}`, origin, true);
  } catch (error) {
    throw new Error(`${error.message}\n${logs.trim()}`);
  } finally {
    child.kill("SIGTERM");
    const force = setTimeout(() => child.kill("SIGKILL"), 12_000);
    await closed;
    clearTimeout(force);
  }
}

const trainingHeadings = {
  "/training": "Mode 3 · Training",
  "/training/list-trainer": "List Trainer",
  "/training/survival": "Survival Mode",
  "/training/classic": "Classic Survival",
  "/training/account-number": "Account Number Survival",
  "/training/password": "Password Survival",
};

async function runHosted(frontend, backend) {
  const origin = deploymentOrigin(frontend, "hosted", "Frontend URL");
  const api = deploymentOrigin(backend, "hosted", "Backend URL");
  assert.notEqual(origin, api, "Supply the separate frontend and backend origins.");
  await Promise.all(Object.keys(staticPages).map(async path => {
    const response = await request(origin, path, 200);
    try {
      assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i, path);
      if (Object.hasOwn(trainingHeadings, path)) {
        assert.ok((await response.text()).includes(trainingHeadings[path]), "Unexpected Training page at " + path);
      }
    } finally { if (!response.bodyUsed) await response.body?.cancel(); }
  }));
  const missing = await request(frontend, "/phase-f-missing-route", 404);
  await missing.body?.cancel();
  await verifyApi(api, origin, false);
}

const [mode, ...urls] = process.argv.slice(2);
try {
  if (mode === "local" && urls.length === 0) await runLocal();
  else if (mode === "hosted" && urls.length === 2) await runHosted(...urls);
  else throw new Error("Usage: node scripts/smoke-deployment.mjs local | hosted <frontend HTTPS origin> <backend HTTPS origin>");
  console.log(`Passed ${mode} deployment smoke checks.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
