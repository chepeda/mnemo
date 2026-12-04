import { randomUUID } from "node:crypto";

export class ApiError extends Error {
  constructor(status, code, message, retryAfter) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export function identifyRequest(req, res, next) {
  req.mnemoRequest = { id: randomUUID(), started: Date.now(), calls: 0 };
  res.setHeader("X-Request-Id", req.mnemoRequest.id);
  res.setHeader("X-Content-Type-Options", "nosniff");
  return next();
}

export function sendApiError(error, req, res, logger = console) {
  if (res.destroyed || res.headersSent) return;
  let controlled = error;
  if (!(error instanceof ApiError)) {
    switch (error?.type) {
      case "entity.too.large":
        controlled = new ApiError(413, "PAYLOAD_TOO_LARGE", "The request body exceeds the allowed size.");
        break;
      case "encoding.unsupported":
      case "charset.unsupported":
        controlled = new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Use uncompressed UTF-8 JSON.");
        break;
      case "entity.parse.failed":
      case "request.aborted":
      case "request.size.invalid":
        controlled = new ApiError(400, "INVALID_REQUEST", "The JSON request body is malformed.");
        break;
      default:
        controlled = error?.name === "URIError" && error.status === 400
          ? new ApiError(400, "INVALID_REQUEST", "The request path is malformed.")
          : new ApiError(500, "INTERNAL_ERROR", "The request could not be completed.");
    }
  }
  const { status, code, message, retryAfter } = controlled;
  res.setHeader("Cache-Control", "no-store");
  if (retryAfter !== undefined) res.setHeader("Retry-After", String(retryAfter));
  const trace = req.mnemoRequest;
  if (status >= 500) {
    logger.error(JSON.stringify({
      requestId: trace?.id, route: typeof req.route?.path === "string" ? req.route.path : undefined,
      status, code, durationMs: trace && Date.now() - trace.started, providerCalls: trace?.calls,
    }));
  }
  return res.status(status).json({ error: message, code, requestId: trace?.id });
}

export function invalidAiResponse() {
  return new ApiError(502, "AI_INVALID_RESPONSE", "The AI service could not produce valid symbols.");
}

export function readAiJson(response) {
  try {
    const data = JSON.parse(response.output_text);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // Provider data never belongs in the API error or log.
  }
  throw invalidAiResponse();
}

export function readAiSymbol(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 256) throw invalidAiResponse();
  return value.trim();
}
