import { aiAccess } from "./aiAccess.js";
import { isIP } from "node:net";

function invalid(name, expectation) {
  throw new Error(`${name} ${expectation}.`);
}

function integer(env, name, fallback, min, max) {
  const raw = env[name];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < min || value > max) {
    invalid(name, `must be an integer between ${min} and ${max}`);
  }
  return value;
}

function trustedProxies(raw) {
  if (raw === undefined || raw === "false") return false;
  const entries = raw.split(",").map(value => value.trim());
  if (new Set(entries).size !== entries.length || entries.some(entry => {
    const [ip, prefix, extra] = entry.split("/");
    const version = isIP(ip);
    return !version || extra !== undefined ||
      (prefix !== undefined && (!/^[1-9]\d*$/.test(prefix) || Number(prefix) > (version === 4 ? 32 : 128)));
  })) invalid("TRUSTED_PROXIES", "must be false or a comma-separated list of IP addresses or nonzero-prefix CIDRs");
  return entries;
}

function allowedOrigins(raw, production) {
  const origins = new Set();
  if (raw === undefined) {
    if (!production) {
      for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
        for (const port of [8081, 19006]) origins.add(`http://${host}:${port}`);
      }
    }
    return origins;
  }
  for (const entry of raw.split(",")) {
    const value = entry.trim();
    let url;
    try { url = new URL(value); } catch { invalid("ALLOWED_ORIGINS", "must contain valid HTTP(S) origins"); }
    if (!/^https?:\/\/(?:\[[a-f0-9:.]+\]|[^:[\]/?#@*\\\s]+)(?::\d+)?$/i.test(value)) {
      invalid("ALLOWED_ORIGINS", "must contain HTTP(S) origins without paths, wildcards or credentials");
    }
    const loopback = url.hostname === "localhost" || url.hostname === "[::1]" || /^127\./.test(url.hostname) && isIP(url.hostname) === 4;
    if (production && url.protocol !== "https:" && !loopback) {
      invalid("ALLOWED_ORIGINS", "must use HTTPS for public origins in production");
    }
    if (origins.has(url.origin)) invalid("ALLOWED_ORIGINS", "must not contain duplicate origins");
    origins.add(url.origin);
  }
  return origins;
}

export function readRuntimeConfig(env, largestList) {
  const mode = env.NODE_ENV ?? "development";
  if (!["development", "test", "production"].includes(mode)) invalid("NODE_ENV", "must be development, test or production");
  const production = mode === "production" || env.RENDER === "true";
  const port = integer(env, "PORT", 3001, 1, 65535);
  const host = env.BIND_HOST;
  if (host !== undefined && !isIP(host)) invalid("BIND_HOST", "must be an IP address");
  if (env.AI_ENABLED !== undefined && !["true", "false"].includes(env.AI_ENABLED)) {
    invalid("AI_ENABLED", "must be true or false");
  }
  const aiEnabled = env.AI_ENABLED === "true";
  const apiKey = aiEnabled ? env.OPENAI_API_KEY?.trim() : undefined;
  if (aiEnabled && !apiKey) invalid("OPENAI_API_KEY", "is required when AI is enabled");
  const limit = (name, dev, prod, min, max) => integer(env, name, production ? prod : dev, min, max);
  const ai = {
    enabled: aiEnabled,
    ...aiAccess(env, production, aiEnabled),
    requestsPerMinute: limit("AI_REQUESTS_PER_MINUTE", 120, 12, 1, 500),
    concurrent: limit("AI_MAX_CONCURRENT", 4, 2, 1, 16),
    callsPerRequest: limit("AI_CALLS_PER_REQUEST", 64, 8, 1, 128),
    callsPerMinute: limit("AI_CALLS_PER_MINUTE", 180, 12, 1, 500),
    callsPerDay: limit("AI_CALLS_PER_DAY", 2000, 100, 1, 10000),
    inputBytes: limit("AI_MAX_INPUT_BYTES", 196608, 32768, 4096, 262144),
    outputTokens: limit("AI_MAX_OUTPUT_TOKENS", 4096, 3072, 256, 8192),
    callTimeout: limit("AI_CALL_TIMEOUT_MS", 30000, 20000, 10, 60000),
    requestTimeout: limit("AI_REQUEST_TIMEOUT_MS", 240000, 75000, 10, 300000),
  };
  if (ai.callTimeout > ai.requestTimeout) invalid("AI_CALL_TIMEOUT_MS", "must not exceed AI_REQUEST_TIMEOUT_MS");
  const rate = {
    windowMs: limit("RATE_WINDOW_MS", 60000, 60000, 1000, 3600000),
    clients: limit("RATE_MAX_CLIENTS", 4096, 2048, 1, 16384),
    health: limit("RATE_HEALTH", 240, 120, 1, 2000),
    template: limit("RATE_TEMPLATE", 180, 60, 1, 2000),
    ai: limit("RATE_AI", 60, 4, 1, 300),
  };
  if (production && aiEnabled && rate.ai > Math.floor(Math.min(rate.health, rate.template) / 2)) {
    invalid("RATE_AI", "must be at most half the health and template limits in production with AI enabled");
  }
  return {
    port, host, apiKey, ai,
    origins: allowedOrigins(env.ALLOWED_ORIGINS, production),
    trustedProxies: trustedProxies(env.TRUSTED_PROXIES),
    limits: {
      bodyBytes: limit("API_BODY_BYTES", 262144, 65536, 1024, 1048576),
      values: limit("AI_MAX_VALUES", largestList, Math.min(24, largestList), 1, largestList),
      symbols: limit("API_MAX_SYMBOLS", 4096, 512, 1, 8192),
      valueLength: limit("API_MAX_VALUE_LENGTH", 4096, 2048, 1, 8192),
      symbolLength: limit("API_MAX_SYMBOL_LENGTH", 512, 256, 1, 2048),
    },
    rate,
  };
}
