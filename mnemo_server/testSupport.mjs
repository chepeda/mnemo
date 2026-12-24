import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import * as language from "./aiLanguage.js";
import * as phonetics from "./letterPhonetics.js";
import * as apiErrors from "./apiErrors.js";
import * as runtimeConfig from "./runtimeConfig.js";
import * as requestValidation from "./requestValidation.js";
import * as aiProtection from "./aiProtection.js";
import * as httpProtection from "./httpProtection.js";

const source = readFileSync(new URL("./index.js", import.meta.url), "utf8").replace(/^import .*;\r?$/gm, "");

export function mockServer({ env, OpenAI, logger, provider } = {}) {
  const routes = new Map(), middleware = [], settings = new Map();
  const messages = [], ports = [], clients = [], calls = [];
  const log = logger ?? { log: value => messages.push(value), error: value => messages.push(value) };
  const app = {
    disable(name) { settings.set(name, false); },
    set(name, value) { settings.set(name, value); },
    use(handler) { middleware.push(handler); },
    get(path, handler) { routes.set("GET " + path, handler); },
    post(path, handler) { routes.set("POST " + path, handler); },
    listen(port, _host, ready) { ports.push(port); ready(); },
  };
  const express = Object.assign(() => app, {
    json: options => (req, res, next) => {
      if (req.headers["content-encoding"] && !options.inflate) return next({ type: "encoding.unsupported" });
      if (Buffer.byteLength(req.raw) > options.limit) return next({ type: "entity.too.large" });
      try { req.body = req.raw ? JSON.parse(req.raw) : undefined; }
      catch { return next({ type: "entity.parse.failed" }); }
      return next();
    },
  });
  const cors = options => (req, res, next) => {
    if (options.origin === true) res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
    if (req.method !== "OPTIONS") {
      res.setHeader("Access-Control-Expose-Headers", options.exposedHeaders.join(", "));
      return next();
    }
    res.setHeader("Access-Control-Allow-Methods", options.methods.join(", "));
    res.setHeader("Access-Control-Allow-Headers", options.allowedHeaders.join(", "));
    return res.status(204).end();
  };
  const run = () => runInNewContext(source, {
    ...language, ...phonetics, ...apiErrors, ...runtimeConfig, ...requestValidation, ...aiProtection,
    ...httpProtection, express, cors, dotenv: { config() {} },
    OpenAI: OpenAI ?? class {
      constructor(options) { clients.push(options); }
      responses = { create(payload, options) {
        calls.push({ payload, options });
        if (!provider) throw new Error("Unexpected provider call in test");
        return provider(payload, options, calls.length);
      }};
    },
    process: { env: env ?? { AI_ENABLED: "true", OPENAI_API_KEY: "dummy-test-only" }, once() {} }, console: log,
  }, { filename: "mnemo_server/index.js" });

  function request(method, path, { body, raw, headers, rawHeaders, ip = "192.0.2.1" } = {}) {
    const req = Object.assign(new EventEmitter(), {
      method, path, headers: { ...(method === "POST" ? { "content-type": "application/json" } : {}), ...headers },
      rawHeaders: rawHeaders ?? Object.entries(headers ?? {}).flat(),
      ip, socket: { remoteAddress: ip }, raw: raw ?? (body === undefined ? "" : JSON.stringify(body)),
    });
    const responseHeaders = {};
    let status = 200, payload;
    const res = Object.assign(new EventEmitter(), {
      status(value) { status = value; return this; },
      setHeader(name, value) { responseHeaders[name.toLowerCase()] = value; },
      vary(name) { this.setHeader("Vary", name); },
      json(value) { payload = JSON.parse(JSON.stringify(value)); return this; },
      end() { return this; },
    });
    const methodKey = method === "HEAD" ? "GET" : method;
    const template = /^\/api\/lists\/([^/]+)\/template\/?$/i.exec(path);
    const route = template ? "/api/lists/:subtype/template" : path.toLowerCase().replace(/\/$/, "");
    const handler = routes.get(methodKey + " " + route);
    const stack = [...middleware];
    if (handler) stack.splice(stack.length - 2, 0, (request, response) => {
      request.route = { path: route };
      try { request.params = template ? { subtype: decodeURIComponent(template[1]) } : {}; }
      catch (error) { throw Object.assign(error, { status: 400 }); }
      return handler(request, response);
    });
    let index = 0;
    async function next(error) {
      while (index < stack.length) {
        const step = stack[index++];
        try {
          if (error && step.length === 4) return await step(error, req, res, next);
          if (!error && step.length < 4) return await step(req, res, next);
        } catch (failure) { error = failure; }
      }
      if (error) throw error;
    }
    const done = next().then(() => ({
      status, ok: status < 400, payload, headers: responseHeaders, json: async () => payload,
    }));
    return { done, req, res };
  }
  return { run, request, routes, settings, ports, clients, calls, messages };
}
