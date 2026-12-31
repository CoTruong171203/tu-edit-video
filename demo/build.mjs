/* node build.mjs: gói bản web vào demo/dist. Giao diện lấy nguyên từ ../web, chỉ đổi vài câu chỉ đúng với bản cài máy. */
import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const O = dirname(fileURLToPath(import.meta.url)), G = resolve(O, ".."), R = `${O}/dist`, doc = (f) => readFileSync(f, "utf8");
rmSync(R, { recursive: true, force: true }); mkdirSync(R, { recursive: true });

const THAY = [
  ['bao("Chọn thư mục ở cửa sổ Windows vừa mở. Nếu không thấy, tìm ở thanh tác vụ.", { giu: true }); try {', "try {"],
  ['if (r.huy) return; await taiDs(); xong(r.duong); }', 'if (r.huy) return; await taiDs(); xong(r.duong); if (r.loi_?.length) hopLoi("Có clip chưa dùng được", r.loi_.join("\\n")); }'],
  ['Bấm đúp tệp Mở app.bat để mở lại, việc đang sửa ở đây vẫn còn.', "Hãy tải lại trang, dự án đã lưu vẫn còn.", 0], ["Cửa sổ đen của app đã đóng. ", "Trang bị mất kết nối. ", 0],
  ['$("capcut").hidden = !!S.tu_xa;', '$("capcut").hidden = true;'],
  ['!S.tu_xa && t === ten && nut("Tạo dự án CapCut"', 'false && nut("Tạo dự án CapCut"'],
  ['S.tu_xa ? nut("Tải video về máy"', 'true ? nut("Tải video về máy"'], ['S.tu_xa ? d?.video && nut("Tải video đã xuất về máy"', 'true ? d?.video && nut("Tải video đã xuất về máy"'],
  ['"Chọn thư mục chứa cảnh quay của video."', '"Chọn các clip cảnh quay của video."'], ['"Chọn thư mục cảnh thô, app sẽ dựng bản đầu tiên."', '"Chọn clip cảnh thô, app sẽ dựng bản đầu tiên."'],
  ['"Đang chuẩn bị khung xem. Lần đầu mở dự án mất khoảng nửa phút."', '"Đang chuẩn bị khung xem. Lần đầu mở dự án mất vài giây."'],
  ['nut("Chọn thư mục", ', 'nut("Chọn clip trên máy", '], ['nut("Thêm thư mục", ', 'nut("Thêm clip", '], ['"Thêm thư mục hình chèn"', '"Thêm hình chèn"'],
  ['dau("Thư mục cảnh"), p_("App lấy cảnh quay từ các thư mục này. Bỏ khỏi danh sách không xoá tệp nào.")', 'dau("Cảnh quay"), p_("Clip bạn chọn được giữ trong trình duyệt này, không gửi lên mạng. Bỏ khỏi danh sách không xoá clip gốc trên máy.")'],
  ["App đang dùng ${gb(tongB)} trên ổ ${CD.o}.", "App đang dùng ${gb(tongB)} trong trình duyệt này."], ['p_("Video gốc của bạn không nằm trong danh sách này.")', 'p_("Clip gốc trên máy của bạn không bị đụng tới.")'],
  ['"Chưa có góp ý nào. Ghi xong thì nhắn Claude đọc góp ý của dự án này."', '"Chưa có góp ý nào. Bản dùng thử chỉ lưu góp ý trong trình duyệt này."'],
];
let js = doc(`${G}/web/app.js`);
for (const [a, b] of THAY) { if (!js.includes(a)) throw Error("app.js đã đổi, không còn câu: " + a); js = js.replaceAll(a, b); }
js = js.replaceAll('nut("Chọn thư mục khác"', 'nut("Chọn clip khác trên máy"');
const re = /\["mang",[^\]]*\],?\s*|mang:\s*"Chia sẻ trong mạng",?\s*/g; if (!re.test(js)) console.warn("CẢNH BÁO: không bỏ được mục Chia sẻ trong mạng"); js = js.replace(re, "");
writeFileSync(`${R}/app.js`, js);

const web = { name: "remotion-web", setup(b) { b.onResolve({ filter: /^remotion$/ }, (a) => (/dung_hinh/.test(a.importer) ? { path: `${O}/src/remotion_web.tsx` } : undefined)); } };
const chung = { bundle: true, minify: true, jsx: "transform", target: "chrome120", define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [`${O}/node_modules`], logLevel: "error" };
await build({ ...chung, entryPoints: [`${G}/web/xem.tsx`], outfile: `${R}/xem.js`, format: "iife" });
await build({ ...chung, entryPoints: { may: `${O}/src/may.ts` }, outdir: R, format: "esm", splitting: true, chunkNames: "goi/[name]-[hash]", plugins: [web], loader: { ".wasm": "file" } });
await build({ ...chung, entryPoints: [`${O}/src/tho_nghe.ts`], outfile: `${R}/tho_nghe.js`, format: "esm", target: "es2022" });
await build({ ...chung, entryPoints: [`${O}/src/sw.js`], outfile: `${R}/sw.js` });

let html = doc(`${G}/web/index.html`); const cu = '<script src="/xem.js"></script><script src="/app.js"></script>'; if (!html.includes(cu)) throw Error("index.html đã đổi");
html = html.replace(cu, '<script type="module" src="/may.js"></script>').replace("<title>", '<meta name="robots" content="noindex"><meta name="description" content="Dùng thử app tự edit video ngay trong trình duyệt. Clip của bạn không rời khỏi máy."><title>'); writeFileSync(`${R}/index.html`, html);
cpSync(`${G}/web/app.css`, `${R}/app.css`); cpSync(`${G}/web/hinh`, `${R}/hinh`, { recursive: true }); cpSync(`${O}/public`, R, { recursive: true }); mkdirSync(`${R}/font`);
for (const f of ["BarlowCondensed-BlackItalic", "Anton-Regular", "DancingScript", "BeVietnamPro-Bold", "RedRose", "Afacad", "Montserrat", "Inter"]) cpSync(`${G}/font/${f}.ttf`, `${R}/font/${f}.ttf`);
for (const f of readdirSync(`${G}/font`).filter((x) => /^OFL/.test(x))) cpSync(`${G}/font/${f}`, `${R}/font/${f}`);
for (const n of ["nhac", "sfx"]) cpSync(`${G}/am_thanh/${n}`, `${R}/am/${n}`, { recursive: true });
writeFileSync(`${R}/_headers`, "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n/sw.js\n  Cache-Control: no-cache\n/mau/*\n  Cache-Control: public, max-age=86400\n/font/*\n  Cache-Control: public, max-age=604800\n");
if (!existsSync(`${R}/hinh/logo_mau.png`)) throw Error("Thiếu logo_mau.png");
console.log("Đã gói xong demo/dist");
