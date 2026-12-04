import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { staticPages } from "./web-deployment.mjs";

const dist = await realpath(fileURLToPath(new URL("../dist/", import.meta.url)));
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".ico": "image/x-icon", ".webp": "image/webp",
  ".ttf": "font/ttf", ".woff": "font/woff", ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    if (pathname.split("/").some(part => part.startsWith(".")) || pathname.includes("\\")) throw new Error();
    const route = pathname.replace(/\/$/, "") || "/";
    const file = await realpath(resolve(dist, Object.hasOwn(staticPages, route) ? staticPages[route] : "." + pathname));
    if (!file.startsWith(dist + sep)) throw new Error();
    const info = await stat(file);
    if (!info.isFile()) throw new Error();
    res.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      "Content-Length": info.size,
    });
    if (req.method === "HEAD") res.end();
    else createReadStream(file).on("error", () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
  }
}).listen(8081, "127.0.0.1", () => console.log("Mnemo web preview at http://127.0.0.1:8081"));
