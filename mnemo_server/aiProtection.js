import { AsyncLocalStorage } from "node:async_hooks";
import { ApiError } from "./apiErrors.js";

const MINUTE = 60000;
const DAY = 86400000;
const timedOut = () => new ApiError(504, "AI_TIMEOUT", "AI generation timed out.");
const cancelled = () => new ApiError(499, "REQUEST_CANCELLED", "The request was cancelled.");

export function createAiProtection(config, provider, now = Date.now) {
  const context = new AsyncLocalStorage();
  let concurrent = 0;
  let minute = -1, requests = 0;
  const quotas = [
    { duration: MINUTE, maximum: config.callsPerMinute, period: -1, used: 0 },
    { duration: DAY, maximum: config.callsPerDay, period: -1, used: 0 },
  ];

  function reserveCall(request) {
    if (request.calls >= config.callsPerRequest) {
      throw new ApiError(429, "AI_REQUEST_BUDGET", "The AI request exceeded its call budget.");
    }
    const clock = now();
    let wait = 0;
    for (const quota of quotas) {
      const period = Math.floor(clock / quota.duration);
      if (period > quota.period) {
        quota.period = period;
        quota.used = 0;
      }
      if (quota.used >= quota.maximum) {
        wait = Math.max(wait, Math.ceil(((quota.period + 1) * quota.duration - clock) / 1000));
      }
    }
    if (wait) throw new ApiError(429, "AI_QUOTA", "The server AI allowance is exhausted.", wait);
    // Reserve all counters synchronously, before yielding to the SDK.
    for (const quota of quotas) quota.used++;
    request.calls++;
    if (request.trace) request.trace.calls = request.calls;
  }

  async function run(req, res, generate) {
    if (!config.enabled) throw new ApiError(503, "AI_DISABLED", "AI generation is disabled.");
    if (!config.client(req)) throw new ApiError(403, "AI_DENIED", "AI generation is unavailable.");
    const period = Math.floor(now() / MINUTE);
    if (period > minute) {
      minute = period;
      requests = 0;
    }
    if (requests >= config.requestsPerMinute) throw new ApiError(429, "RATE_LIMITED", "Too many requests.", 60);
    requests++;
    if (concurrent >= config.concurrent) throw new ApiError(429, "AI_BUSY", "The AI service is busy.", 1);
    const controller = new AbortController();
    const deadline = now() + config.requestTimeout;
    const abort = () => controller.abort(cancelled());
    const timeout = setTimeout(() => controller.abort(timedOut()), config.requestTimeout);
    concurrent++;
    req.once("aborted", abort);
    res.once("close", abort);
    try {
      if (req.aborted || res.destroyed) abort();
      controller.signal.throwIfAborted();
      const result = await context.run({ signal: controller.signal, deadline, calls: 0, trace: req.mnemoRequest }, generate);
      controller.signal.throwIfAborted();
      if (now() >= deadline) throw timedOut();
      return result;
    } finally {
      clearTimeout(timeout);
      req.removeListener("aborted", abort);
      res.removeListener("close", abort);
      concurrent--;
    }
  }

  async function create(payload) {
    const request = context.getStore();
    request.signal.throwIfAborted();
    const remaining = request.deadline - now();
    if (remaining <= 0) throw timedOut();
    if (Buffer.byteLength(JSON.stringify(payload.input)) > config.inputBytes) {
      throw new ApiError(413, "AI_INPUT_TOO_LARGE", "The AI input exceeds the allowed size.");
    }
    reserveCall(request);
    const timeout = AbortSignal.timeout(Math.min(remaining, config.callTimeout));
    const signal = AbortSignal.any([request.signal, timeout]);
    try {
      const response = await provider.responses.create(
        { ...payload, max_output_tokens: config.outputTokens },
        { signal, timeout: Math.min(remaining, config.callTimeout), maxRetries: 0 }
      );
      signal.throwIfAborted();
      if (response?.status === "incomplete" || typeof response?.output_text !== "string") {
        throw new ApiError(502, "AI_INVALID_RESPONSE", "The AI service returned an incomplete response.");
      }
      return response;
    } catch (error) {
      request.signal.throwIfAborted();
      if (timeout.aborted || error?.name === "APIConnectionTimeoutError") throw timedOut();
      if (error instanceof ApiError) throw error;
      if (error?.status === 429) throw new ApiError(503, "AI_UPSTREAM_BUSY", "The AI service is temporarily busy.", 15);
      throw new ApiError(502, "AI_UPSTREAM_ERROR", "The AI service could not complete generation.");
    }
  }

  return { run, create };
}
