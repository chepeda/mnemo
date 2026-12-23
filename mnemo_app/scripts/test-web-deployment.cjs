const assert = require("node:assert/strict");
const { readFileSync, mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

async function main() {
  const { deploymentOrigin, staticPages } = await import("./web-deployment.mjs");
  assert.equal(deploymentOrigin("http://127.0.0.1:3001/", "local"), "http://127.0.0.1:3001");
  assert.equal(deploymentOrigin("http://[::1]:3001", "local"), "http://[::1]:3001");
  assert.equal(deploymentOrigin("https://api.unit-test.onrender.com/", "hosted"), "https://api.unit-test.onrender.com");
  for (const url of [undefined, "", "http://api.unit-test.onrender.com",
    "https://127.0.0.1", "https://127.1", "https://[::1]", "https://localhost.",
    "https://api.example.com", "https://api.invalid", "https://10.0.0.5",
    "https://api.internal", "https://your-backend.onrender.com", "https://api.unit-test.onrender.com:3001",
    "https://user:dummy@api.unit-test.onrender.com",
    "https://api.unit-test.onrender.com/v1", "https://api.unit-test.onrender.com/#",
    "https://api.unit-test.onrender.com/?"]) {
    assert.throws(() => deploymentOrigin(url, "hosted"), /EXPO_PUBLIC_API_URL/);
  }
  assert.throws(() => deploymentOrigin("https://api.unit-test.onrender.com", "local"), /loopback/);
  const blueprint = readFileSync(path.join(__dirname, "../../render.yaml"), "utf8");
  const rewrites = [...blueprint.matchAll(/source: (\S+)\s+destination: \/(\S+)/g)]
    .map(([, route, file]) => [route, file]);
  assert.deepEqual(Object.fromEntries(rewrites), Object.fromEntries(
    Object.entries(staticPages).filter(([route]) => route !== "/"),
  ));
  assert.equal(rewrites.length, Object.keys(staticPages).length - 1);

  // Exercise the real verifier against isolated Expo-shaped export fixtures.
  const fixture = mkdtempSync(path.join(tmpdir(), "mnemo-web-verifier-"));
  try {
    const scripts = path.join(fixture, "scripts");
    mkdirSync(scripts);
    for (const name of ["web-build.mjs", "web-deployment.mjs"]) {
      copyFileSync(path.join(__dirname, name), path.join(scripts, name));
    }
    function write(name, contents = "fixture") {
      const file = path.join(fixture, "dist", name);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, contents);
    }
    const origin = "http://127.0.0.1:3001";
    for (const page of Object.values(staticPages)) {
      write(page, '<link rel="stylesheet" href="/style.css"><script src="/entry.js"></script>');
    }
    write("entry.js", `const api = ${JSON.stringify(origin)};`);
    write("style.css", '@font-face{src:url(/assets/node_modules/font-package/font.ttf)}');
    write("assets/node_modules/font-package/font.ttf");
    write("assets/node_modules/icon-package/icon.png");
    function verify() {
      const result = spawnSync(process.execPath, [path.join(scripts, "web-build.mjs"), "verify", "local"], {
        env: { ...process.env, EXPO_PUBLIC_API_URL: origin }, encoding: "utf8", timeout: 10000,
      });
      assert.ifError(result.error);
      return result;
    }
    const fonts = path.join(fixture, "assets/document-fonts");
    mkdirSync(fonts, { recursive: true });
    const font = "NotoSansJP-Variable";
    const hash = require("node:crypto").createHash("md5").update("fixture").digest("hex");
    writeFileSync(path.join(fonts, font + ".ttf"), "fixture");
    write("assets/assets/document-fonts/" + font + "." + hash + ".ttf");
    for (const notice of ["FONT-ATTRIBUTION.txt", "LICENSE-noto-sans-jp.txt"]) {
      writeFileSync(path.join(fonts, notice), "fixture");
      if (notice.startsWith("LICENSE")) assert.match(verify().stderr, /Missing bundled document font notice/);
      write("assets/assets/document-fonts/" + notice);
    }
    const valid = verify();
    assert.equal(valid.status, 0, valid.stderr);
    for (const forbidden of ["node_modules/pkg/font.ttf", "assets/node_modules/pkg/package.json",
      "assets/node_modules/pkg/index.js", "assets/node_modules/pkg/.env",
      "assets/node_modules/pkg/private.key", "assets/node_modules/pkg/node_modules/font.ttf"]) {
      write(forbidden);
      const invalid = verify();
      assert.equal(invalid.status, 1, forbidden);
      assert.match(invalid.stderr, /Unexpected file or directory in dist:/);
      // Remove empty parent directories too (the directory itself may be forbidden).
      rmSync(path.join(fixture, "dist", forbidden.split("/").slice(0, forbidden.startsWith("assets/") ? 3 : 1).join("/")),
        { recursive: true, force: true });
    }
    assert.equal(verify().status, 0);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
