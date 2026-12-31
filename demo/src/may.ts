/* Phần máy chủ của app, viết lại để chạy trong trình duyệt. Giao diện app.js gọi đúng các địa chỉ /api/... như bản cài máy. */
import * as kho from "./kho";
import { anhNho, catDoan, daiHinh, doTo, DUNG, FPS, ghepGiong, Manh, MAU_GOC, moPhim, mucClip, noiManh, SR_XEM, wav } from "./phim";
import { Clip, lapNoi, lapSanPham, Loi, Soi, soiClip } from "./lap";
import { mocSoat, taoMoc, thuocTinh } from "./ke";
import MAU from "./du_an_mau.json";
import AM from "../../am_thanh/danh_muc.json";
import SONG from "../../am_thanh/song.json";

const VIEC: any = { chay: false, p: 0, chu: "", loi: "", nhat_ky: [], loai: "", ten: "" };
const THU_MAU = "Cảnh mẫu", XUAT = () => import("./xuat"), hong = (s: string) => { throw Error(s); }, ma = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s)))].slice(0, 6).map((x) => x.toString(16).padStart(2, "0")).join("");
const CAI_MAY = "Phần này chỉ có trong bản cài trên máy. Bản dùng thử trên web không tạo được dự án CapCut.";

/* ===== Tệp ===== */
const TEP = new Map<string, Blob>(), CHO = new Map<string, Promise<Blob>>();
async function tepGoc(d: string): Promise<Blob> {
  const c = TEP.get(d); if (c) return c; let p = CHO.get(d);
  if (!p) { p = (async () => { let b: Blob | undefined; if (d.startsWith(THU_MAU + "/")) { const r = await fetch("/mau/" + encodeURIComponent(d.slice(THU_MAU.length + 1))); if (!r.ok) hong("Không tải được cảnh mẫu"); b = await r.blob(); } else b = (await kho.lay("tep", d))?.b; if (!b) hong(`Không còn clip ${d.split("/").pop()} trong trình duyệt. Hãy chọn lại clip.`); TEP.set(d, b!); return b!; })(); CHO.set(d, p); p.catch(() => {}).finally(() => CHO.delete(d)); }
  return p;
}
const dsTep = async () => [...(MAU as any).clip.map((x: any) => ({ duong: `${THU_MAU}/${x.ten}`, ten: x.ten, dai: x.dai, co: x.co })), ...(await kho.tatCa("tep")).map(([k, v]) => ({ duong: k, ten: k.split("/").pop()!, dai: v.dai, co: v.b.size, luc: v.luc })).sort((a, b) => b.luc - a.luc)];
const thuCua = (d: string) => d.replace(/\/[^/]+$/, "");
async function dsThu() { const m = new Map<string, any>(); for (const x of await dsTep()) { const t = thuCua(x.duong), c = m.get(t) ?? { duong: t, ten: t, so: 0, mb: 0, goc: t }; c.so++; c.mb += x.co / 1e6; m.set(t, c); } const r = [...m.values()].map((x) => ({ ...x, mb: Math.round(x.mb) })); return [...r.filter((x) => x.duong !== THU_MAU), ...r.filter((x) => x.duong === THU_MAU)]; }

/* Chọn clip từ máy. Tệp được đọc tại chỗ, không gửi đi đâu. */
function chonTep(): Promise<any> {
  return new Promise((xong, loi) => {
    const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.accept = "video/*,.mov,.mp4,.m4v,.webm,.mkv"; i.style.display = "none"; i.id = "chontep"; document.body.append(i); i.oncancel = () => { i.remove(); xong({ huy: true }); };
    i.onchange = async () => {
      const fs = [...(i.files ?? [])]; i.remove(); if (!fs.length) return xong({ huy: true }); const g = new Date(), co = new Set((await dsThu()).map((x) => x.duong)), t0 = `Clip ${g.getHours()}h${String(g.getMinutes()).padStart(2, "0")}`, t = [t0, ...Array.from({ length: 99 }, (_, k) => `${t0} (${k + 2})`)].find((x) => !co.has(x))!, hong_: string[] = []; let n = 0; navigator.storage?.persist?.().catch(() => {});
      for (const f of fs) { const d = `${t}/${f.name.replace(/[\\/]/g, "_")}`; try { const p = await moPhim(f); TEP.set(d, f); await kho.dat("tep", d, { b: f, dai: Math.round(p.dai * 100) / 100, luc: Date.now() + n }); n++; } catch (x: any) { hong_.push(`${f.name}: ${x.message}`); } }
      n ? xong({ duong: t, loi_: hong_ }) : loi(Error(hong_.join("\n") || "Không đọc được tệp nào"));
    };
    i.click();
  });
}

/* ===== Dự án ===== */
async function ke(ten: string) { const k = await kho.lay("ke", ten); if (k) return k.K; const m = (MAU as any).du_an.find((x: any) => x.ten === ten), bo = await kho.lay("ke", "\u0000bo"); return m && !bo?.includes(ten) ? structuredClone(m) : null; }
async function dsDuAn() {
  const co = new Map((await kho.tatCa("ke")).filter(([k]) => k[0] !== "\u0000")), bo = (await kho.lay("ke", "\u0000bo")) ?? [], xuat = new Map((await kho.tatCa("xuat")).filter(([k]) => !k.includes("/")));
  for (const m of (MAU as any).du_an) if (!co.has(m.ten) && !bo.includes(m.ten)) co.set(m.ten, { K: m, sua: 0 });
  return [...co].map(([ten, v]: any) => ({ ten, sua: v.sua, video: xuat.has(ten), video_luc: xuat.get(ten)?.luc ?? 0, soat: SOAT.get(ten)?.luc ?? 0, bot: "", tu_xuat: xuat.has(ten) })).sort((a, b) => b.sua - a.sua);
}
const LUU = ["phu_de", "chu", "chen", "lop", "nhac", "chuyen", "phong", "sfx", "the_ten", "doan", "clip", "phu_de_y", "vien_phu_de", "logo_mau", "logo_doi", "ket", "lufs"];
async function ghepKe(d: any) { const cu = await ke(d.ten); if (!cu) hong("Chưa có kế hoạch"); const K = { ...cu, ...Object.fromEntries(LUU.filter((k) => k in d).map((k) => [k, d[k]])) }; if (!K.doan.length) hong("Video chính phải còn ít nhất một đoạn"); return K; }

/* ===== Khung xem ===== */
const MANH = new Map<string, Manh>(), TIEN = { p: 1 }, XEM = new Map<string, Record<string, Blob>>(), CHEN = new Map<string, Blob>(), SOAT = new Map<string, { luc: number; ds: Map<number, Blob> }>(), TO = new Map<string, Float32Array>();
let luot: Promise<any> = Promise.resolve();
const xepHang = <T,>(f: () => Promise<T>): Promise<T> => { const p = luot.then(f, f); luot = p.catch(() => {}); return p; };
async function manh(d: string, tu: number, khung: number, mau: string, w: number, h: number, toc = 1, bao?: (p: number) => void) {
  const k = [d, tu.toFixed(3), khung, mau, w, toc].join("|"), c = MANH.get(k); if (c) { MANH.delete(k); MANH.set(k, c); return c; }
  const m = await catDoan(await tepGoc(d), tu, khung, mau, w, h, toc, bao); if (w < 700) { MANH.set(k, m); let n = 0; for (const x of MANH.values()) for (const g of x.goi) n += g.data.length; for (const x of MANH.keys()) { if (n < 1.6e8 || MANH.size < 3) break; for (const g of MANH.get(x)!.goi) n -= g.data.length; MANH.delete(x); } } return m;
}
async function doToNho(d: string) { let t = TO.get(d); if (!t) { const s: Soi | undefined = await kho.lay("soi", d); t = s?.to ? Float32Array.from(s.to) : await doTo(await tepGoc(d)); TO.set(d, t); } return t; }
async function lamXem(K: any, w: number, h: number, sr: number, bao: (p: number) => void) {
  const doan = structuredClone(K.doan), moc = taoMoc(doan), nho: { m: Manh; luc: number; khung: number }[] = [], chen: string[] = [], tep: Record<string, Blob> = {}, chenDs = (K.chen ?? []).filter((c: any) => !c.anh), tongKhung = doan.reduce((s: number, d: any) => s + d.khung, 0) + chenDs.reduce((s: number, c: any) => s + Math.round((moc(c.den) - moc(c.luc)) * FPS) + 12, 0); let xong = 0;
  const b1 = (k: number) => (p: number) => bao((0.9 * (xong + p * k)) / tongKhung);
  for (const d of doan) { const c = K.clip[d.clip]; if (!c) hong("Kế hoạch thiếu clip"); nho.push({ m: await manh(c.file, d.tu, d.khung, c.mau ?? MAU_GOC, w, h, 1, b1(d.khung)), luc: d.luc, khung: d.khung }); xong += d.khung; }
  if (new Set(nho.map((x) => x.m.chuKy)).size > 1) hong("Bộ nén video của trình duyệt đổi giữa chừng. Hãy tải lại trang rồi thử lại.");
  for (const c of K.chen ?? []) { if (c.anh) { chen.push(""); continue; } const k = K.clip[c.clip], n = Math.round((moc(c.den) - moc(c.luc)) * FPS) + 12, mau = c.mau ?? k.mau ?? MAU_GOC, t = `c_${await ma([k.file, c.tu, n, mau, c.toc_do, w].join("|"))}.mp4`; if (!(t in tep) && !CHEN.has(t)) tep[t] = await noiManh([await manh(k.file, c.tu, n, mau, w, h, c.toc_do ?? 1, b1(n))]); chen.push(t); xong += n; }
  tep["nen.mp4"] = await noiManh(nho.map((x) => x.m)); bao(0.93); const coTieng = K.tieng_goc !== false;
  const giong = await ghepGiong(coTieng ? await Promise.all(doan.map(async (d: any) => { const f = K.clip[d.clip].file; return { b: await tepGoc(f), tu: d.tu, luc: d.luc, khung: d.khung, muc: mucClip(await doToNho(f)) }; })) : [], moc.tong, sr); bao(0.98);
  return { moc, chen, tep, giong, nho };
}
async function chuanBi(ten: string, K: any) {
  TIEN.p = 0; try {
    const doan = structuredClone(K.doan), ver = await ma(JSON.stringify([ten, K.tieng_goc !== false, ...K.doan.map((d: any) => [K.clip[d.clip]?.file, d.tu, d.den, K.clip[d.clip]?.mau])])), r = await lamXem(K, 540, 960, SR_XEM, (p) => (TIEN.p = p)); void doan;
    for (const [t, b] of Object.entries(r.tep)) if (t[0] === "c") CHEN.set(t, b);
    const k = `${ten}/${ver}`; XEM.delete(k); XEM.set(k, { "nen.mp4": r.tep["nen.mp4"], "giong.wav": wav(r.giong), "dai.jpg": await daiHinh(r.nho, r.moc.tong) }); while (XEM.size > 6) XEM.delete(XEM.keys().next().value!);
    return { ver, tong: r.moc.tong, chen: r.chen, lop: (K.lop ?? []).map((l: any) => (l.anh ?? []).map(() => "")) };
  } finally { TIEN.p = 1; }
}

/* ===== Việc dài: lập, xuất, soát ===== */
function chayViec(loai: string, ten: string, f: (bao: (p: number, chu: string) => void) => Promise<string | void>) {
  if (VIEC.chay) hong("Đang có việc chạy, đợi xong rồi bấm lại"); DUNG.v = false; Object.assign(VIEC, { chay: true, p: 0, chu: "Bắt đầu", loi: "", loai, ten });
  xepHang(() => f((p, chu) => Object.assign(VIEC, { p, chu }))).then((t) => { if (t) VIEC.ten = t; }, (x: any) => { console.error(x); VIEC.loi = DUNG.v ? "Đã dừng theo yêu cầu" : x?.message || String(x); }).finally(() => { VIEC.chay = false; DUNG.v = false; });
}
async function soi(d: string, bao: (p: number) => void) { let s: Soi = await kho.lay("soi", d); if (!s) { s = await soiClip(await tepGoc(d), bao); await kho.dat("soi", d, s); } TO.set(d, Float32Array.from(s.to)); return s; }
async function lap(q: any, bao: (p: number, chu: string) => void) {
  const tat = await dsTep(), trong = (t: string) => tat.filter((x) => thuCua(x.duong) === t), chinh = trong(q.thu_muc), them = (q.them ?? []).flatMap(trong), ds = [...chinh, ...them]; if (!chinh.length) hong("Thư mục này không có video nào");
  const kq: { c: Clip; s: Soi }[] = []; for (const [i, x] of ds.entries()) { const b = await tepGoc(x.duong); kq.push({ c: { duong: x.duong, ten: x.ten, b }, s: await soi(x.duong, (p) => bao((0.8 * (i + p)) / ds.length, `Xem clip ${i + 1}/${ds.length}`)) }); bao((0.8 * (i + 1)) / ds.length, `Xem clip ${i + 1}/${ds.length}`); }
  const c1 = kq.slice(0, chinh.length), c2 = kq.slice(chinh.length), noi = c1.filter((x) => x.s.noi), dang = q.dang || (noi.length ? (noi.length > 2 ? "customer" : "promotion") : "san_pham");
  const g = new Date(), goc = (q.ten || (q.thu_muc === THU_MAU ? `Mẫu ${g.getHours()}h${String(g.getMinutes()).padStart(2, "0")}` : q.thu_muc.replace("Clip", "Video"))).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || dang; let ten = goc; for (let i = 2; await ke(ten); i++) ten = `${goc}-${i}`;
  bao(0.85, dang === "san_pham" ? "Chọn cảnh và ráp mạch" : "Bỏ quãng im và ráp câu"); let K: any;
  if (dang === "san_pham") K = lapSanPham(kq, ten, q.ho, q.ten_sp, String(q.chu ?? "").split("\n"));
  else { const { nghe } = await import("./nghe"), co: any[] = []; for (const [i, x] of c1.entries()) co.push({ ...x, loi: x.s.noi ? await nghe(x.c.b, x.s, (p, chu) => bao(0.85 + (0.14 * (i + p)) / c1.length, chu)).catch((e): Loi[] => { if (DUNG.v) throw e; console.warn("Chưa nghe được lời", e); return []; }) : [] }); K = lapNoi(co, c2, dang, ten, q.khach); }
  await kho.dat("ke", ten, { K, sua: Date.now() / 1000 }); return ten;
}
async function xuat(ten: string, nhap: boolean, bao: (p: number, chu: string) => void) {
  const K = await ke(ten), [w, h] = nhap ? [540, 960] : [1080, 1920], x = await XUAT(), r = await lamXem(K, w, h, 48000, (p) => bao(p * 0.25, "Cắt cảnh")), v = "aaaaaaaaaaaa"; XEM.set(`${ten}/${v}`, r.tep);
  try {
    bao(0.25, "Trộn âm thanh"); const am = await x.tronTieng(K, r.moc, r.giong, (p) => bao(0.25 + p * 0.05, "Trộn âm thanh")), hinh = await x.dungHinh(`/xem/${encodeURIComponent(ten)}/${v}`, thuocTinh(K, r.chen), nhap, (p) => bao(0.3 + p * 0.66, "Render hình")); bao(0.97, "Ghép hình và tiếng");
    const b = await x.ghepTieng(hinh, am), lufs = await x.doLufs(am); await kho.dat("xuat", ten, { b, luc: Date.now() / 1000, dai: r.moc.tong, w, h, lufs });
  } finally { XEM.delete(`${ten}/${v}`); }
}
async function soat(ten: string, bao: (p: number, chu: string) => void) {
  const K = await ke(ten), x = await XUAT(), r = await lamXem(K, 540, 960, SR_XEM, (p) => bao(p * 0.5, "Cắt cảnh")), v = "bbbbbbbbbbbb"; XEM.set(`${ten}/${v}`, r.tep);
  try { const ds = await x.dungAnh(`/xem/${encodeURIComponent(ten)}/${v}`, thuocTinh(K, r.chen), mocSoat(K), (p) => bao(0.5 + p * 0.5, "Vẽ ảnh soát")); SOAT.set(ten, { luc: Date.now() / 1000, ds: new Map(ds.map((d) => [d.khung, d.b])) }); } finally { XEM.delete(`${ten}/${v}`); }
}
/* Đo thật trên video đã xuất */
async function kiem(ten: string) {
  const v = await kho.lay("xuat", ten); if (!v) hong("Chưa có video đã xuất"); const f = await moPhim(v.b), K = await ke(ten), moc = taoMoc(structuredClone(K.doan)), den: number[] = [], duoc = (K.chuyen ?? []).filter((c: any) => ["mo_den", "giay", "quat"].includes(c.kieu)).map((c: any) => moc(c.luc)); const { khungThua } = await import("./phim");
  for await (const { t, d } of khungThua(v.b, 4, 36, 64)) { let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i], d[i + 1], d[i + 2]); if (m < 14 && t > 0.15 && t < f.dai - 0.9 && !duoc.some((x: number) => Math.abs(x - t) < 0.8)) den.push(t); }
  const gio = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`, du = Math.abs(f.dai - moc.tong) < 0.4, tieng = f.coTieng && v.lufs > -45;
  return { dai: f.dai, w: f.w, h: f.h, lufs: v.lufs > -69 ? v.lufs : null, muc: [{ dat: du && tieng, chu: du && tieng ? "Đủ hình và tiếng" : !tieng ? "Không nghe thấy tiếng" : `Video dài ${f.dai.toFixed(1)} giây, dự án hiện dài ${moc.tong.toFixed(1)} giây` }, { dat: !den.length, chu: den.length ? `Có khung đen ở ${den.slice(0, 4).map(gio).join(", ")}` : "Không có khung đen lạ", luc: den.slice(0, 1) }] };
}

/* ===== Dung lượng ===== */
async function dungLuong() { const t = await kho.tatCa("tep"), x = await kho.tatCa("xuat"), k = (await dsDuAn()).map((d) => d.ten), s = (a: number[]) => a.reduce((p, q) => p + q, 0), tam = s([...MANH.values()].flatMap((m) => m.goi.map((g) => g.data.length))); return { o: "trình duyệt", phan: [["Video đã xuất", s(x.map(([, v]) => v.b.size))], ["Kho tạm", tam], ["Clip của bạn", s(t.map(([, v]) => v.b.size))]], muc: [{ ma: "kho", ten: "Kho tạm", co: tam, chu: "tạo lại được khi cần" }, ...[...new Set(t.map(([d]) => thuCua(d)))].map((d) => ({ ma: "thu:" + d, ten: d, co: s(t.filter(([y]) => thuCua(y) === d).map(([, v]) => v.b.size)), chu: "bản sao trong trình duyệt" })), ...k.map((d) => ({ ma: "du_an:" + d, ten: "Dự án " + d.replaceAll("-", " "), co: x.find(([y]) => y === d)?.[1].b.size ?? 0, chu: "xoá thì không lấy lại được" }))] }; }
async function boThu(t: string) { for (const [d] of await kho.tatCa("tep")) if (thuCua(d) === t) { await kho.bo("tep", d); await kho.bo("soi", d); TEP.delete(d); } }
async function xoa(ds: string[]) { if (VIEC.chay) hong("Đang có việc chạy, đợi xong rồi hãy xoá."); const co = (await dungLuong()).muc; for (const m of ds) { if (m === "kho") { MANH.clear(); XEM.clear(); CHEN.clear(); } else if (m.startsWith("thu:")) await boThu(m.slice(4)); else if (m.startsWith("du_an:")) { const t = m.slice(6); await kho.bo("ke", t); await kho.bo("xuat", t); await kho.bo("gop_y", t); if ((MAU as any).du_an.some((x: any) => x.ten === t)) await kho.dat("ke", "\u0000bo", [...((await kho.lay("ke", "\u0000bo")) ?? []), t]); } } return { da_xoa: co.filter((m) => ds.includes(m.ma)).reduce((s, m) => s + m.co, 0) }; }

/* ===== Cửa /api ===== */
async function api(u: URL, d: any): Promise<any> {
  const q = Object.fromEntries(u.searchParams), v = u.pathname.slice(5);
  if (d) switch (v) {
    case "chon_thu_muc": return chonTep();
    case "bo_nguon": if (d.goc === THU_MAU) hong("Cảnh mẫu nằm sẵn trong bản dùng thử nên không bỏ được."); await boThu(d.goc); return { ok: true };
    case "luu": await kho.dat("ke", d.ten, { K: await ghepKe(d), sua: Date.now() / 1000 }); return { ok: true };
    case "xem": { const K = await ghepKe(d); return xepHang(() => chuanBi(d.ten, K)); }
    case "lap": chayViec("lap", d.ten ?? "", (b) => lap(d, b)); return { ok: true };
    case "xuat": chayViec("xuat", d.ten, (b) => xuat(d.ten, !!d.nhap, b)); return { ok: true };
    case "soat": chayViec("soat", d.ten, (b) => soat(d.ten, b)); return { ok: true };
    case "capcut": return hong(CAI_MAY);
    case "dung": DUNG.v = VIEC.chay; return { ok: true };
    case "mo": { const x = await kho.lay("xuat", d.ten); if (!x) hong("Chưa xuất video này"); taiVe(x.b, d.ten + ".mp4"); return { ok: true }; }
    case "xoa": return xoa(d.muc);
    case "gop_y": { let g: any[] = (await kho.lay("gop_y", d.ten)) ?? []; if (d.xoa) g = g.filter((x) => x.id !== d.xoa); else { const chu = String(d.chu).trim().slice(0, 2000); if (!chu) hong("Chưa ghi nội dung góp ý"); g.push({ id: String(Date.now()), luc: Math.round(Math.max(0, +d.luc) * 100) / 100, chu, cho: d.cho === "moi" ? "moi" : "clip", muc: String(d.muc ?? "").slice(0, 200), ngay: new Date().toLocaleString("vi"), xong: false }); } g.sort((a, b) => a.luc - b.luc); await kho.dat("gop_y", d.ten, g); return g; }
  }
  else switch (v) {
    case "tinh_trang": return { viec: { ...VIEC }, thu_muc: await dsThu(), du_an: await dsDuAn(), am: AM, mau_goc: MAU_GOC, san_pham: true, ban: 2, tu_xa: false, web: true };
    case "viec": return { ...VIEC };
    case "xem": return { ...TIEN };
    case "song": return SONG;
    case "canh": return (await dsTep()).filter((x) => thuCua(x.duong) === q.thu_muc).map(({ ten, duong, dai }) => ({ ten, duong, dai }));
    case "ke_hoach": { const K = await ke(q.ten); if (!K) return K; const co = new Set((await dsTep()).map((x) => x.duong)); return { ...K, thieu: Object.keys(K.clip).filter((m) => !co.has(K.clip[m].file)) }; }
    case "gop_y": return (await kho.lay("gop_y", q.ten)) ?? [];
    case "soat_anh": return [...(SOAT.get(q.ten)?.ds.keys() ?? [])].sort((a, b) => a - b);
    case "kiem": return kiem(q.ten);
    case "dung_luong": return dungLuong();
  }
  return hong(CAI_MAY);
}
const fetchGoc = window.fetch.bind(window);
window.fetch = async (r: any, o?: any) => {
  const u = new URL(typeof r === "string" ? r : r.url ?? String(r), location.href); if (u.origin !== location.origin || !u.pathname.startsWith("/api/")) return fetchGoc(r, o);
  let j: any; try { j = await api(u, o?.body ? JSON.parse(o.body) : null); } catch (x: any) { j = { loi: x?.message || String(x) }; } return new Response(JSON.stringify(j ?? null), { headers: { "content-type": "application/json" } });
};
const taiVe = (b: Blob, ten: string) => { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = ten; bamGoc.call(a); setTimeout(() => URL.revokeObjectURL(u), 60000); };
const bamGoc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { const u = new URL(this.href, location.href); if (u.pathname === "/video") { const t = u.searchParams.get("ten")!; kho.lay("xuat", t).then((x) => x && taiVe(x.b, t + ".mp4")); return; } bamGoc.call(this); };

/* ===== Ảnh, tiếng, video mà trang xin qua cầu nối ===== */
const FONT: Record<string, string> = { Nghieng: "BarlowCondensed-BlackItalic", Dung: "Anton-Regular", Viet: "DancingScript", PhuDe: "BeVietnamPro-Bold", Nhan: "RedRose", Manh: "Afacad", Mont: "Montserrat", Inter: "Inter" }, ANH = new Map<string, Promise<Blob>>();
let dangAnh: Promise<any> = Promise.resolve();
const anh = (d: string, t: number, w: number) => { const k = `${d}|${t}|${w}`; let p = ANH.get(k); if (!p) { p = dangAnh.then(async () => anhNho(await tepGoc(d), t, w)); dangAnh = p.catch(() => {}); ANH.set(k, p); p.catch(() => ANH.delete(k)); if (ANH.size > 500) ANH.delete(ANH.keys().next().value!); } return p; };
async function xin(s: string): Promise<{ b?: Blob; chuyen?: string } | null> {
  const u = new URL(s, location.origin), q = Object.fromEntries(u.searchParams), p = decodeURIComponent(u.pathname);
  if (p.startsWith("/xem/")) { const [, , ten, ver, tep] = p.split("/"); if (tep === "logo.png") return { chuyen: "/hinh/logo_mau.png" }; const f = tep.replace(/\.ttf$/, ""); if (f in FONT) return { chuyen: `/font/${FONT[f]}.ttf` }; const b = XEM.get(`${ten}/${ver}`)?.[tep] ?? CHEN.get(tep); return b ? { b } : null; }
  if (p === "/nghe") return /^[\w-]+$/.test(q.bai) && ["nhac", "sfx"].includes(q.nhom) ? { chuyen: `/am/${q.nhom}/${q.bai}.mp3` } : null;
  if (p === "/anh") return { b: await anh(q.f, +q.t || 0, q.w === "360" ? 360 : 180) };
  if (p === "/anh_du_an") { const K = await ke(q.ten), d = K?.doan[0]; return d ? { b: await anh(K.clip[d.clip].file, Math.round((d.tu + 0.3) * 100) / 100, 180) } : null; }
  if (p === "/video") { const x = await kho.lay("xuat", q.ten); return x ? { b: x.b } : null; }
  if (p === "/soat") { const b = SOAT.get(q.ten)?.ds.get(+q.khung); return b ? { b } : null; }
  return null;
}
navigator.serviceWorker?.addEventListener("message", async (e) => { if (e.data?.xin) e.ports[0].postMessage(await xin(e.data.xin).catch((x) => { console.warn(e.data.xin, x); return null; })); });

/* ===== Mở trang ===== */
const nap = (s: string) => new Promise<void>((ok, h) => { const n = document.createElement("script"); n.src = s; n.onload = () => ok(); n.onerror = () => h(Error("Không tải được " + s)); document.body.append(n); });
(async () => {
  const bao = (t: string) => { const n = document.getElementById("trong")!; n.hidden = false; n.className = ""; n.textContent = t; };
  if (!("VideoEncoder" in window) || !("serviceWorker" in navigator) || !window.OffscreenCanvas) return bao("Trình duyệt này chưa dựng được video. Hãy mở link bằng Chrome hoặc Edge bản mới trên máy tính.");
  try {
    await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true })), new Promise((ok) => setTimeout(ok, 4000))]);
    if (!navigator.serviceWorker.controller) { if (!sessionStorage.getItem("lai")) { sessionStorage.setItem("lai", "1"); return location.reload(); } return bao("Trình duyệt đang chặn phần đọc video. Hãy tắt chế độ ẩn danh hoặc mở bằng Chrome."); }
    sessionStorage.removeItem("lai"); if ((MAU as any).du_an.length && !location.hash && !(await kho.lay("ke", "\u0000mo"))) { history.replaceState(null, "", "#" + encodeURIComponent((MAU as any).du_an[0].ten)); await kho.dat("ke", "\u0000mo", 1); }
    await nap("/xem.js"); await nap("/app.js");
  } catch (x: any) { console.error(x); bao("Chưa mở được app: " + x.message); }
})();
