import { isIP } from "node:net";

// Parse only numeric literals. Canonicalize mapped IPv4 before comparing identities.
function address(text) {
  if (typeof text !== "string" || text.includes("%")) return null;
  const version = isIP(text);
  if (!version) return null;
  if (version === 4) {
    return { bits: 32, value: text.split(".").reduce((n, octet) => n * 256n + BigInt(octet), 0n) };
  }
  const normalized = new URL("http://[" + text + "]/").hostname.slice(1, -1);
  const [left, right] = normalized.split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const words = [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail];
  const value = BigInt("0x" + words.map(word => word.padStart(4, "0")).join(""));
  return value >> 32n === 65535n ? { bits: 32, value: value & 0xffffffffn } : { bits: 128, value };
}

const key = ip => ip.bits + "-" + ip.value.toString(16);
function invalid(name) {
  throw new Error(name + " is invalid or incomplete.");
}

export function aiAccess(env, production, enabled) {
  const mode = env.AI_ACCESS_MODE ?? (production ? "deny" : "development");
  if (!["deny", "development", "allowlist", "verify"].includes(mode) ||
      (production && mode === "development") || (enabled && ["deny", "verify"].includes(mode))) {
    invalid("AI_ACCESS_MODE");
  }
  const restricted = mode === "allowlist" || mode === "verify";
  const entries = name => {
    if (!restricted) {
      if (env[name]?.trim()) invalid(name);
      return [];
    }
    const values = (env[name] ?? "").split(",").map(value => value.trim());
    if (values.length > 256 || values.includes("")) invalid(name);
    return values;
  };
  const networks = [];
  const trusted = ip => networks.some(net => net.bits === ip.bits &&
    (ip.value >> net.shift) === net.prefix);
  for (const range of entries("AI_TRUSTED_PROXY_CIDRS")) {
    const [host, length, extra] = range.split("/");
    const ip = address(host);
    if (!ip || extra !== undefined || !/^[1-9]\d*$/.test(length) ||
        Number(length) > ip.bits || (ip.bits === 32 && host.includes(":"))) invalid("AI_TRUSTED_PROXY_CIDRS");
    const shift = BigInt(ip.bits - Number(length));
    const prefix = ip.value >> shift;
    if ((prefix << shift) !== ip.value || trusted(ip) ||
        networks.some(net => net.bits === ip.bits && (net.value >> shift) === prefix)) {
      invalid("AI_TRUSTED_PROXY_CIDRS");
    }
    networks.push({ ...ip, shift, prefix });
  }
  const clients = new Set();
  for (const literal of entries("AI_ALLOWED_IPS")) {
    const ip = address(literal);
    if (!ip || trusted(ip) || clients.has(key(ip))) invalid("AI_ALLOWED_IPS");
    clients.add(key(ip));
  }

  function client(req) {
    if (mode === "deny") return null;
    const peer = address(req.socket?.remoteAddress);
    if (mode === "development") return peer ? key(peer) : null;
    if (!peer || !trusted(peer) || !Array.isArray(req.rawHeaders)) return null;
    // Node merges duplicate XFF fields. Require exactly one original field.
    let forwarded;
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const name = req.rawHeaders[i].toLowerCase();
      if (["forwarded", "x-real-ip", "cf-connecting-ip"].includes(name)) return null;
      if (name !== "x-forwarded-for") continue;
      if (forwarded !== undefined) return null;
      forwarded = req.rawHeaders[i + 1];
    }
    if (!forwarded || forwarded.length > 1024 || /[^0-9a-fA-F:., \t]/.test(forwarded)) return null;
    const chain = forwarded.split(",");
    if (chain.length > 16) return null;
    const seen = new Set([key(peer)]);
    // Only a sanitized chain of client, then zero or more verified proxies.
    for (let i = chain.length - 1; i >= 0; i--) {
      const ip = address(chain[i].trim());
      if (!ip || seen.has(key(ip))) return null;
      if (i === 0) return clients.has(key(ip)) ? key(ip) : null;
      if (!trusted(ip)) return null;
      seen.add(key(ip));
    }
    return null;
  }
  return { client, verify: mode === "verify" };
}
