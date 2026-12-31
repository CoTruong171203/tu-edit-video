/* Cầu nối: ảnh, tiếng và video của dự án nằm trong trang, không nằm trên máy chủ. Trang xin tệp nào thì hỏi lại chính trang đó. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
const TRONG = /^\/(xem|anh|anh_du_an|video|soat|nghe)(\/|$)/;
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (u.origin === location.origin && TRONG.test(u.pathname) && e.request.method === "GET") e.respondWith(tra(e, u)); });

async function hoi(e, u) {
  const c = (e.clientId && (await self.clients.get(e.clientId))) || (await self.clients.matchAll({ type: "window" }))[0]; if (!c) return null;
  return new Promise((xong) => { const k = new MessageChannel(), h = setTimeout(() => xong(null), 120000); k.port1.onmessage = (m) => { clearTimeout(h); xong(m.data); }; c.postMessage({ xin: u.pathname + u.search }, [k.port2]); });
}
async function tra(e, u) {
  const r = await hoi(e, u); if (!r) return new Response("", { status: 404 });
  if (r.chuyen) return fetch(r.chuyen, { headers: e.request.headers });
  const b = r.b, n = b.size, m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get("range") ?? ""), h = { "content-type": b.type || "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-store" };
  if (!m) return new Response(b, { headers: { ...h, "content-length": String(n) } });
  const x = +m[1], y = Math.min(m[2] ? +m[2] : n - 1, n - 1); if (x >= n) return new Response("", { status: 416, headers: { "content-range": `bytes */${n}` } });
  return new Response(b.slice(x, y + 1), { status: 206, headers: { ...h, "content-length": String(y - x + 1), "content-range": `bytes ${x}-${y}/${n}` } });
}
