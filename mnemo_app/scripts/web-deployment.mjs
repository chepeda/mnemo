import { isIP } from "node:net";

export const staticPages = {
  "/": "index.html",
  "/explore": "explore.html",
  "/settings": "settings.html",
  "/major/list": "major/list.html",
  "/major/assignment": "major/assignment.html",
  "/about/method": "about/method.html",
  "/about/project": "about/project.html",
  "/about/research": "about/research.html",
  "/training": "training/index.html",
  "/training/list-trainer": "training/list-trainer.html",
  "/training/survival": "training/survival.html",
  "/training/classic": "training/classic.html",
  "/training/account-number": "training/account-number.html",
  "/training/password": "training/password.html",
};

export function deploymentOrigin(raw, mode, name = "EXPO_PUBLIC_API_URL") {
  const invalid = () => new Error(`${name} must be an explicit ${mode === "local"
    ? "loopback HTTP or HTTPS origin"
    : "public HTTPS origin with a real DNS hostname"} without credentials, a path, query or fragment.`);
  if (!/^https?:\/\/(?:\[[a-f0-9:.]+\]|[a-z0-9.-]+)(?::\d+)?\/?$/i.test(raw ?? "")) throw invalid();
  let url;
  try { url = new URL(raw); } catch { throw invalid(); }
  const host = url.hostname.replace(/\.$/, "");
  const loopback = host === "localhost" || host === "[::1]" ||
    (isIP(host) === 4 && host.startsWith("127."));
  if (mode === "local" && loopback) return url.origin;
  if (mode === "hosted" && url.protocol === "https:" && !url.port && !isIP(host) &&
      /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(host) &&
      !/^(?:your-(?:api|backend|frontend|site)|placeholder)(?:\.|$)/i.test(host) &&
      !/(?:^|\.)(?:localhost|local|internal|onion|invalid|test|example|home\.arpa|example\.(?:com|org|net))$/i.test(host)) {
    return url.origin;
  }
  throw invalid();
}
