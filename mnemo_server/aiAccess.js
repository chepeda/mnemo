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
  const source = env.AI_CLIENT_IP_SOURCE ?? "trusted-proxy";
  const retired = source === "render-forwarded";
  const free = source === "render-cloudflare-free";
  const cloudflare = source === "render-cloudflare" || free;
  // Render identifies the service type, but cannot attest to the plan here.
  // The operator must revoke this confirmation before any compute upgrade.
  if (free) {
    if (env.NODE_ENV !== "production" || env.RENDER !== "true" || env.RENDER_SERVICE_TYPE !== "web") {
      invalid("AI_CLIENT_IP_SOURCE");
    }
    if (env.AI_RENDER_FREE_CONFIRMED !== "true") invalid("AI_RENDER_FREE_CONFIRMED");
  }
  // A disabled legacy deployment can still serve the public app during migration.
  if ((retired && enabled) || (source !== "trusted-proxy" &&
      ((!cloudflare && !retired) || mode === "development"))) {
    invalid("AI_CLIENT_IP_SOURCE");
  }
  if ((free || retired) && env.AI_TRUSTED_PROXY_CIDRS?.trim()) invalid("AI_TRUSTED_PROXY_CIDRS");
  const entries = name => {
    if (!restricted) {
      if (env[name]?.trim()) invalid(name);
      return [];
    }
    // Explicit empty verification lists authorize nobody. Activation still requires a list.
    if ((retired || cloudflare) && mode === "verify" && name === "AI_ALLOWED_IPS" && env[name] === "") return [];
    // With no confirmed ingress, verification can report the blocker but cannot match.
    if (cloudflare && mode === "verify" && name === "AI_TRUSTED_PROXY_CIDRS" && !env[name]) return [];
    const values = (env[name] ?? "").split(",").map(value => value.trim());
    if (values.length > 256 || values.includes("")) invalid(name);
    return values;
  };
  const networks = [];
  const trusted = ip => networks.some(net => net.bits === ip.bits &&
    (ip.value >> net.shift) === net.prefix);
  for (const range of free || retired ? [] : entries("AI_TRUSTED_PROXY_CIDRS")) {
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

  if (env.AI_VERIFY_DIAGNOSTICS !== undefined && !["true", "false"].includes(env.AI_VERIFY_DIAGNOSTICS)) {
    invalid("AI_VERIFY_DIAGNOSTICS");
  }
  const diagnostics = !enabled && env.AI_ENABLED === "false" && mode === "verify" &&
    env.AI_VERIFY_DIAGNOSTICS === "true";

  function client(req, logger) {
    // Only the rate-limited health route supplies a logger. Never interpolate request data.
    function decision(reason, identity = null) {
      if (diagnostics && logger) logger.log("AI verification: " + reason);
      return identity;
    }
    if (mode === "deny") return null;
    const peer = address(req.socket?.remoteAddress);
    if (mode === "development") return peer ? key(peer) : null;
    if (!peer) return decision("invalid_address");
    if (retired) return decision("retired_source");
    if (!free) {
      if (cloudflare && networks.length === 0) return decision("ingress_unconfigured");
      if (!trusted(peer)) return decision("untrusted_proxy");
    }
    if (!Array.isArray(req.rawHeaders) || req.rawHeaders.length % 2 !== 0) return decision("invalid_fields");
    // Node combines repeated fields in req.headers. Inspect the original field names.
    const identityHeader = cloudflare ? "cf-connecting-ip" : "x-forwarded-for";
    let forwarded;
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      if (typeof req.rawHeaders[i] !== "string" || typeof req.rawHeaders[i + 1] !== "string") return decision("invalid_fields");
      const name = req.rawHeaders[i].toLowerCase();
      if (cloudflare && name === "cf-connecting-ipv6") return decision("ambiguous_cf");
      if (!cloudflare && ["forwarded", "x-real-ip", "cf-connecting-ip"].includes(name)) {
        return decision("competing_header");
      }
      if (name !== identityHeader) continue;
      if (forwarded !== undefined) return decision(cloudflare ? "duplicate_cf" : "duplicate_xff");
      forwarded = req.rawHeaders[i + 1];
    }
    if (forwarded === undefined) return decision(cloudflare ? "missing_cf" : "missing_xff");
    if (cloudflare) {
      // Only a bare IP from the verified ingress. No list parsing or header fallback.
      const ip = forwarded.length <= 45 && address(forwarded);
      if (!ip) return decision("invalid_address");
      const identity = key(ip);
      return clients.has(identity) ? decision("match", identity) : decision("not_allowed");
    }
    if (!forwarded || forwarded.length > 1024 || /[^0-9a-fA-F:., \t]/.test(forwarded)) return decision("invalid_address");
    const chain = forwarded.split(",");
    if (chain.length > 16) return decision("multi_address_chain");
    const seen = new Set([key(peer)]);
    // Strict mode authenticates each hop before comparing the first address.
    for (let i = chain.length - 1; i >= 0; i--) {
      const ip = address(chain[i].trim());
      if (!ip) return decision("invalid_address");
      if (seen.has(key(ip))) return decision("repeated_address");
      if (i === 0) return clients.has(key(ip)) ? decision("match", key(ip)) : decision("not_allowed");
      if (!trusted(ip)) return decision("untrusted_proxy");
      seen.add(key(ip));
    }
    return null;
  }
  return { client, verify: mode === "verify" };
}
