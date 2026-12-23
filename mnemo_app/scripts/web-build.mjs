import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deploymentOrigin, staticPages } from "./web-deployment.mjs";

const app = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(app, "dist");
const [action, mode] = process.argv.slice(2);
const secretName = /(?:api.?key|secret|password|credential|private.?key|token)/i;
const secretContent = /\bsk-[a-zA-Z0-9_-]{20,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

const documentFontDir = join(app, "assets", "document-fonts");
const bundledFontDir = "assets/assets/document-fonts";
const documentFontNotices = {
  "NotoSansJP-Variable": "LICENSE-noto-sans-jp.txt",
  "NotoSans-Regular": "LICENSE-noto-sans.txt",
  "NotoSans-Bold": "LICENSE-noto-sans.txt",
  "NotoSansMono-Regular": "LICENSE-noto-sans-mono.txt",
  "NotoSansHebrew-Regular": "LICENSE-noto-sans-hebrew.txt",
  "NotoSansMath-Regular": "LICENSE-noto-sans-math.txt",
};

function documentFonts() {
  return Object.entries(documentFontNotices)
    .filter(([name]) => existsSync(join(documentFontDir, name + ".ttf")));
}

function documentNotices(fonts) {
  const notices = new Set(fonts.map(([, notice]) => notice));
  if (fonts.length) notices.add("FONT-ATTRIBUTION.txt");
  return notices;
}

function copyFontNotices() {
  const notices = documentNotices(documentFonts());
  if (!notices.size) return;
  const target = join(dist, bundledFontDir);
  mkdirSync(target, { recursive: true });
  for (const notice of notices) copyFileSync(join(documentFontDir, notice), join(target, notice));
}

function verifyDocumentFonts(files) {
  const fonts = documentFonts();
  assert.ok(fonts.some(([name]) => name === "NotoSansJP-Variable"), "Missing Japanese PDF font");
  for (const [name] of fonts) {
    const source = readFileSync(join(documentFontDir, name + ".ttf"));
    const hash = createHash("md5").update(source).digest("hex");
    const bundled = bundledFontDir + "/" + name + "." + hash + ".ttf";
    assert.ok(files.has(bundled), "Missing bundled document font: " + name);
    assert.ok(source.equals(readFileSync(join(dist, bundled))), "Bundled document font differs: " + name);
  }
  const notices = documentNotices(fonts);
  for (const notice of notices) {
    const bundled = bundledFontDir + "/" + notice;
    assert.ok(files.has(bundled), "Missing bundled document font notice: " + notice);
    assert.ok(readFileSync(join(documentFontDir, notice)).equals(readFileSync(join(dist, bundled))),
      "Bundled document font notice differs: " + notice);
  }
  if (fonts.length) console.log("Verified " + fonts.length + " bundled document fonts and " + notices.size + " notices.");
}

function verify(origin) {
  assert.ok(existsSync(dist), "dist is missing. Export the web app first.");
  assert.ok(lstatSync(dist).isDirectory(), "dist must be a regular directory.");
  const files = new Set();
  function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      const name = relative(dist, path).split(sep).join("/");
      // Expo copies dependency-owned fonts and images into this static asset tree.
      // Permit only media files there, never package manifests, source or symlinks.
      const dependencyAsset = name === "assets/node_modules" || name.startsWith("assets/node_modules/");
      const checkedName = dependencyAsset ? name.slice("assets/node_modules".length) : name;
      assert.ok(!/(?:^|\/)(?:\.env[^/]*|node_modules|_expo\/server|server|api)(?:\/|$)/i.test(checkedName)
        && !/\.(?:pem|key|p8|p12|jks|mobileprovision|map)$/i.test(name)
        && (!dependencyAsset || entry.isDirectory() || (entry.isFile()
          && /\.(?:ttf|otf|woff2?|png|jpe?g|gif|webp|avif|ico|svg)$/i.test(name))),
      `Unexpected file or directory in dist: ${name}`);
      if (entry.isDirectory()) walk(path);
      else {
        assert.ok(entry.isFile(), `Unexpected file type in dist: ${name}`);
        files.add(name);
      }
    }
  }
  walk(dist);
  verifyDocumentFonts(files);
  for (const route of Object.values(staticPages)) {
    assert.ok(files.has(route), `Missing static page: ${route}`);
  }

  const assets = new Set();
  function checkReference(raw, from) {
    if (!raw || /^(?:data:|https?:|\/\/|#)/i.test(raw)) return;
    const root = "https://dist.invalid/";
    const path = decodeURIComponent(new URL(raw, root + from).pathname).slice(1);
    assert.ok(files.has(path), `Missing asset referenced by ${from}: ${path}`);
    assets.add(path);
  }

  let endpointFound = false;
  for (const name of files) {
    if (!/\.(?:html|css|m?js|json|txt|svg|webmanifest)$/i.test(name)) continue;
    const source = readFileSync(join(dist, name), "utf8");
    assert.ok(!secretContent.test(source), `Possible private credential in ${name}`);
    if (name.endsWith(".js")) {
      endpointFound ||= source.includes(JSON.stringify(origin)) || source.includes(`'${origin}'`);
      if (mode === "hosted") {
        assert.ok(!/https?:\/\/(?:localhost|127(?:\.\d+){3}|\[::1\]):3001\b/i.test(source),
          `Local API default found in hosted bundle: ${name}`);
      }
    }
    if (name.endsWith(".html")) {
      for (const tag of source.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
        const attribute = /\s(?:src|href)=(["'])(.*?)\1/i.exec(tag[0]);
        if (attribute && !/\brel=["'](?:canonical|alternate)["']/i.test(tag[0])) {
          checkReference(attribute[2], name);
        }
      }
    }
    if (name.endsWith(".css")) {
      for (const url of source.matchAll(/url\(\s*["']?([^)"']+)["']?\s*\)/gi)) {
        checkReference(url[1].trim(), name);
      }
    }
  }
  assert.ok([...assets].some(name => name.endsWith(".js")), "No referenced JavaScript assets found.");
  assert.ok([...assets].some(name => name.endsWith(".css")), "No referenced CSS assets found.");
  assert.ok(endpointFound, "The configured API origin was not found in the JavaScript export.");
  console.log(`Verified ${mode} dist with ${Object.keys(staticPages).length} static pages and ${assets.size} referenced assets.`);
}

try {
  assert.ok(["build", "verify"].includes(action) && ["local", "hosted"].includes(mode),
    "Usage: node scripts/web-build.mjs <build|verify> <local|hosted>");
  const origin = deploymentOrigin(process.env.EXPO_PUBLIC_API_URL, mode);
  if (action === "build") {
    const names = Object.keys(process.env);
    assert.ok(!names.some(name => name.toUpperCase() === "OPENAI_API_KEY" ||
      (/^EXPO_PUBLIC_/i.test(name) && (secretName.test(name) || secretContent.test(process.env[name])))),
    "Remove private credentials from the frontend build environment.");
    const manifest = join(app, "node_modules", "expo", "package.json");
    assert.ok(existsSync(manifest), "The local Expo CLI is missing. Install locked dependencies in an authorized environment.");
    const { bin } = JSON.parse(readFileSync(manifest, "utf8"));
    const env = Object.fromEntries(names.filter(name => !secretName.test(name))
      .map(name => [name, process.env[name]]));
    const result = spawnSync(process.execPath, [resolve(dirname(manifest), bin.expo), "export", "--platform", "web"], {
      cwd: app,
      env: { ...env, CI: "1", EXPO_NO_DOTENV: "1", EXPO_PUBLIC_API_URL: origin, NODE_ENV: "production" },
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Expo web export failed (${result.status ?? result.signal}).`);
    copyFontNotices();
  }
  verify(origin);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
