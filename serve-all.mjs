// Serves the built frontend and proxies /api to the backend on one port.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "frontend", "dist");
const PORT = Number(process.env.PORT || 8088);
const BACKEND = { host: "127.0.0.1", port: Number(process.env.BACKEND_PORT || 8080) };

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json",
};

const API_PREFIXES = ["/api/", "/actuator", "/v3/api-docs", "/swagger-ui"];

function proxy(req, res) {
  const headers = { ...req.headers };
  delete headers.origin; // same-origin through this proxy; avoids CORS rejection
  headers.host = `${BACKEND.host}:${BACKEND.port}`;
  const up = http.request({ ...BACKEND, method: req.method, path: req.url, headers }, (r) => {
    const outHeaders = { ...r.headers };
    delete outHeaders["access-control-allow-origin"];
    res.writeHead(r.statusCode || 502, outHeaders);
    r.pipe(res);
  });
  up.on("error", () => {
    res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ message: "Backend is not reachable." }));
  });
  req.pipe(up);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/") rel = "/index.html";
  let file = path.join(DIST, path.normalize(rel));
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // SPA fallback to index.html
    file = path.join(DIST, "index.html");
  }
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] || "application/octet-stream";
  const stat = fs.statSync(file);
  const headers = { "content-type": type, "content-length": stat.size };
  if (rel.startsWith("/assets/")) headers["cache-control"] = "public, max-age=31536000, immutable";
  else headers["cache-control"] = "no-cache";
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  const url = req.url || "/";
  if (API_PREFIXES.some((p) => url.startsWith(p))) return proxy(req, res);
  serveStatic(req, res, url);
}).listen(PORT, "0.0.0.0", () => console.log(`serve-all listening on ${PORT}`));
