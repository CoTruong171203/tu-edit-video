/* node canh_mau/lam.mjs [soat]: dựng cảnh mẫu vào public/mau. Cần Chrome và puppeteer-core (đặt PUPPETEER, CHROME nếu nằm chỗ khác). */
import { build } from "esbuild";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const pp = createRequire(import.meta.url)(process.env.PUPPETEER ?? "puppeteer-core");
const js = (await build({ entryPoints: ["canh_mau/canh.js"], bundle: true, write: false, format: "esm" })).outputFiles[0].text, font = readFileSync("../font/Montserrat.ttf");
const s = createServer((q, a) => { const [k, d] = q.url === "/a.js" ? ["text/javascript", js] : q.url === "/f.ttf" ? ["font/ttf", font] : ["text/html", '<meta charset=utf8><style>@font-face{font-family:Montserrat;src:url(/f.ttf);font-weight:100 900}</style><body><script type=module src=/a.js></script>']; a.writeHead(200, { "content-type": k }); a.end(d); }).listen(0, "127.0.0.1");
await new Promise((x) => s.once("listening", x));
const b = await pp.launch({ executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"], protocolTimeout: 6e5 });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("LỖI", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForFunction("window.san", { timeout: 30000 });
  const soat = process.argv[2] === "soat", ra = soat ? process.argv[3] : "public/mau"; mkdirSync(ra, { recursive: true });
  for (const t of await p.evaluate("window.ten")) { const t0 = Date.now(); if (soat) writeFileSync(`${ra}/${t}.jpg`, Buffer.from((await p.evaluate((t) => window.lam(t, 0.5), t)).split(",")[1], "base64")); else writeFileSync(`${ra}/${t}.mp4`, Buffer.from(await p.evaluate((t) => window.lam(t), t), "base64")); console.log(t, Date.now() - t0, "ms"); }
} finally { await b.close(); s.close(); }
