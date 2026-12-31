/* node chay.mjs [cổng]: mở bản web đã gói trên máy này, http://localhost:5197 */
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const G = join(dirname(fileURLToPath(import.meta.url)), "dist"), K = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".ttf": "font/ttf", ".wasm": "application/wasm" }, C = +process.argv[2] || 5197;
createServer((q, a) => {
  const p = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)), f = join(G, p.endsWith("\\") || p.endsWith("/") ? p + "index.html" : p); if (!f.startsWith(G)) return a.writeHead(403).end();
  let s; try { s = statSync(f); } catch { return a.writeHead(404).end(); } if (!s.isFile()) return a.writeHead(404).end(); const h = { "content-type": K[extname(f)] ?? "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-cache" }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? "");
  if (m) { const x = +m[1], y = Math.min(m[2] ? +m[2] : s.size - 1, s.size - 1); a.writeHead(206, { ...h, "content-length": y - x + 1, "content-range": `bytes ${x}-${y}/${s.size}` }); return createReadStream(f, { start: x, end: y }).pipe(a); }
  a.writeHead(200, { ...h, "content-length": s.size }); createReadStream(f).pipe(a);
}).listen(C, "127.0.0.1", () => console.log(`http://localhost:${C}`));
