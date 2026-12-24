import { ApiError, identifyRequest, sendApiError } from "./apiErrors.js";
import { generationRoutes } from "./requestValidation.js";

const aiPath = new RegExp(`^/api/symbols/(?:${generationRoutes.join("|")})/?$`, "i");

function routeGroup(path) {
  if (aiPath.test(path)) return "ai";
  if (/^\/api\/health\/?$/i.test(path)) return "health";
  if (/^\/api\/lists\/[^/]+\/template\/?$/i.test(path)) return "template";
}

function allowedMethod(group, method) {
  return group === "ai" ? method === "POST" : method === "GET" || method === "HEAD";
}

function methodNotAllowed(group, res) {
  res.setHeader("Allow", group === "ai" ? "POST, OPTIONS" : "GET, HEAD, OPTIONS");
  throw new ApiError(405, "METHOD_NOT_ALLOWED", "The request method is not supported.");
}

export function createRateLimiter(config, now = Date.now) {
  let window = -1;
  const groups = { health: new Map(), template: new Map(), ai: new Map() };
  return (group, client) => {
    const clock = now();
    const period = Math.floor(clock / config.windowMs);
    if (period > window) {
      window = period;
      for (const map of Object.values(groups)) map.clear();
    }
    const map = groups[group];
    const count = map.get(client);
    if ((count === undefined && map.size >= config.clients) || count >= config[group]) {
      throw new ApiError(429, "RATE_LIMITED", "Too many requests. Try again later.",
        Math.max(1, Math.ceil(((window + 1) * config.windowMs - clock) / 1000)));
    }
    map.set(client, (count ?? 0) + 1);
  };
}

export function installHttpProtection(app, express, cors, config) {
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustedProxies);
  const take = createRateLimiter(config.rate);
  const json = express.json({ limit: config.limits.bodyBytes, strict: true, inflate: false });
  const crossOrigin = cors({
    origin: true,
    methods: ["GET", "HEAD", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    exposedHeaders: ["Retry-After", "X-Request-Id"],
    maxAge: 600,
  });
  app.use(identifyRequest);
  app.use((req, res, next) => {
    const group = routeGroup(req.path);
    if (group === "health") res.setHeader("Cache-Control", "private, no-store");
    if (group === "ai") res.setHeader("Cache-Control", "no-store");
    const origin = req.headers.origin;
    res.vary("Origin");
    if (origin === undefined) return next();
    if (!config.origins.has(origin)) {
      throw new ApiError(403, "ORIGIN_DENIED", "The browser origin is not allowed.");
    }
    if (req.method === "OPTIONS") {
      if (!group) throw new ApiError(404, "NOT_FOUND", "API route not found.");
      if (!allowedMethod(group, req.headers["access-control-request-method"])) methodNotAllowed(group, res);
      const requestHeaders = req.headers["access-control-request-headers"];
      if (requestHeaders && requestHeaders.split(",").some(header => header.trim().toLowerCase() !== "content-type")) {
        throw new ApiError(400, "INVALID_REQUEST", "The preflight requests unsupported headers.");
      }
    }
    return crossOrigin(req, res, next);
  });
  app.use((req, res, next) => {
    const group = routeGroup(req.path);
    if (!group || !allowedMethod(group, req.method)) return next();
    // Express only considers forwarded addresses when a configured proxy is trusted.
    const client = group === "ai" && config.ai.enabled
      ? config.ai.client(req) ?? "denied"
      : req.ip ?? req.socket.remoteAddress ?? "unknown";
    take(group, client);
    if (group !== "ai") return next();
    // req.is() also checks for a body, so preserve 400 for an empty JSON body.
    const type = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
    if (type !== "application/json") {
      throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Use application/json for generation requests.");
    }
    return json(req, res, next);
  });
}

export function installHttpFallback(app, logger) {
  app.use((req, res) => {
    const group = routeGroup(req.path);
    if (group) methodNotAllowed(group, res);
    throw new ApiError(404, "NOT_FOUND", "API route not found.");
  });
  app.use((error, req, res, _next) => {
    if (res.headersSent) return res.destroy();
    return sendApiError(error, req, res, logger);
  });
}
