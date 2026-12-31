/* Tự dựng bản đầu tiên ngay trong trình duyệt. Rút gọn từ lap_ke_hoach.py và san_pham.py: giữ luật cắt, nhịp, màu và chữ;
   phần cần mô hình lớn (nhận mặt, hiểu nội dung cảnh) được thay bằng số đo hình và tiếng. */
import { doTo, khungThua, moPhim, DUNG } from "./phim";
import { kep, tron } from "./ke";

type Khung = { t: number; sang: number; bao: number; net: number; dong: number; deu: number; noi: number; nen: number[]; mau: number[] | null; hang: [number, number][] };
export type Soi = { dai: number; khung: Khung[]; to: number[]; cau: [number, number][]; noi: boolean; cat: number[] };
export type Clip = { duong: string; ten: string; b: Blob };
export type Loi = { luc: number; den: number; chu: string };
const W = 72, H = 128, tb = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), pv = (a: ArrayLike<number>, p: number) => { const s = Array.from(a).sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };

/* Xem một clip: màu, độ nét, chuyển động, chỗ trống cho chữ, và những quãng có tiếng nói */
export async function soiClip(b: Blob, bao: (p: number) => void = () => {}): Promise<Soi> {
  const f = await moPhim(b), moi = f.dai > 120 ? 1 : f.dai > 40 ? 2 : 4, ds: Khung[] = [], cat: number[] = []; let truoc: Float32Array | null = null;
  for await (const { t, d } of khungThua(b, moi, W, H)) {
    if (DUNG.v) throw Error("Đã dừng theo yêu cầu");
    const y = new Float32Array(W * H), v = [0, 0, 0], m: number[][] = []; let sang = 0, bao_ = 0, nv = 0, vien2 = 0, vien1 = 0, giua = 0, ng = 0;
    for (let i = 0; i < W * H; i++) {
      const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, l = d[i * 4 + 2] / 255, a = Math.max(r, g, l), n = Math.min(r, g, l), s = a ? (a - n) / a : 0, x = i % W, k = (i / W) | 0, q = (y[i] = 0.299 * r + 0.587 * g + 0.114 * l);
      if (x < 9 || x >= W - 9 || k < 13 || k >= H - 13) { v[0] += r; v[1] += g; v[2] += l; nv++; vien1 += q; vien2 += q * q; bao_ += s; sang += a; } else { if (s > 0.45 && a > 0.2) m.push([r, g, l]); if (x > 22 && x < 50 && k > 40 && k < 100) { giua += q; ng++; } }
    }
    let net = 0, dong = 0; for (let k = 1; k < H - 1; k++) for (let x = 1; x < W - 1; x++) { const i = k * W + x; net += Math.abs(4 * y[i] - y[i - 1] - y[i + 1] - y[i - W] - y[i + W]); }
    if (truoc) for (let i = 0; i < W * H; i++) dong += Math.abs(y[i] - truoc[i]); dong /= W * H; if (truoc && dong > 0.13) cat.push(t); truoc = y;
    const hang: [number, number][] = []; for (let k = 0; k < 32; k++) { let a = 0, c = 0, r = 0; for (let j = k * 4; j < k * 4 + 4; j++) for (let x = 11; x < 61; x++) { const q = y[j * W + x]; a += q; c += q * q; r += Math.abs(q - y[j * W + x + 1]); } hang.push([a / 200, Math.sqrt(Math.max(0, c / 200 - (a / 200) ** 2)) + (r / 200) * 2]); }
    const tv = vien1 / nv; ds.push({ t, sang: sang / nv, bao: bao_ / nv, net: net / (W * H), dong, deu: Math.sqrt(Math.max(0, vien2 / nv - tv * tv)), noi: Math.abs(giua / ng - tv), nen: v.map((x) => x / nv), mau: m.length > 120 ? [0, 1, 2].map((k) => pv(m.map((x) => x[k]), 0.5)) : null, hang });
    if (ds.length % 6 === 0) bao((0.6 * t) / f.dai);
  }
  const to = Array.from(await doTo(b)); bao(1);
  const on = pv(to, 0.12), noi_ = pv(to, 0.9), ng = Math.max(0.006, on + (noi_ - on) * 0.16), cau: [number, number][] = []; let a = -1;
  to.forEach((x, i) => { if (x > ng) { if (a < 0) a = i; } else if (a >= 0) { cau.push([a / 50, i / 50]); a = -1; } }); if (a >= 0) cau.push([a / 50, to.length / 50]);
  const gop: [number, number][] = []; for (const c of cau) { const k = gop.at(-1); if (k && c[0] - k[1] < 0.34) k[1] = c[1]; else gop.push([...c]); }
  const co = gop.filter(([x, y]) => y - x > 0.28), tl = co.reduce((s, [x, y]) => s + y - x, 0) / Math.max(0.1, f.dai);
  // Lời nói lên xuống liên tục; nhạc nền hoặc tiếng ồn thì gần như phẳng
  return { dai: f.dai, khung: ds, to, cau: co, noi: noi_ > 0.012 && noi_ > on * 4 && tl > 0.25 && f.dai > 2.5, cat };
}

const rut = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32; };
const dayDu = (o: any) => ({ phong: [], chen: [], lop: [], chuyen: [], chu: [], phu_de: [], the_ten: [], nhac: [], sfx: [], phu_de_y: 0.7515, logo_mau: "khong", logo_doi: [], ...o });

/* ===== Video có người nói ===== */
export function lapNoi(ds: { c: Clip; s: Soi; loi?: Loi[] }[], them: { c: Clip; s: Soi }[], dang: string, ten: string, khach = "") {
  const ng = rut(ten + Date.now()), noi = ds.filter((d) => d.s.noi), phu = [...ds.filter((d) => !d.s.noi), ...them], clip: any = {}, doan: any[] = [], phu_de: any[] = [], chuyen: any[] = [], sfx: any[] = [], chen: any[] = [], z = [[1, 1.04], [1.08, 1.08], [1.04, 1], [1.12, 1.14], [1, 1.02]]; let t = 0, bo = 0;
  noi.forEach((d, i) => {
    const m = `c${i + 1}`; clip[m] = { file: d.c.duong }; const dau = t;
    for (const [x, y] of d.s.cau) {
      const tu = Math.max(0, x - 0.1), den = Math.min(d.s.dai - 0.04, y + 0.16), k = doan.at(-1); if (den - tu < 0.35) continue; if (t > 90) { bo++; continue; }
      if (k && k.clip === m && tu - k.den < 0.12) { t += den - k.den; k.den = tron(den); continue; }
      const [z0, z1] = z[doan.length % z.length]; doan.push({ clip: m, tu: tron(tu), den: tron(den), z0, z1, x: 0.5, y: 0.3 }); t += Math.round((den - tu) * 30) / 30;
    }
    if (i && dau < t) { const kieu = ["hoa", "song", "loe", "giay", "quat"][Math.floor(ng() * 5)]; chuyen.push({ kieu, luc: tron(dau) }); sfx.push({ ten: "gc_whoosh", luc: tron(dau), som: 0.12, db: -9 }); }
    for (const l of d.loi ?? []) phu_de.push([`${m}@${l.luc.toFixed(2)}`, l.chu, l.den, m]);
  });
  if (!doan.length) throw Error("Không nghe thấy lời nói trong các clip này. Hãy chọn dạng Sản phẩm, hoặc chọn clip có người nói rõ.");
  // Phụ đề: chỉ giữ câu còn nằm trong bản cắt, chỗ lặng thì để trống
  const pd: any[] = []; phu_de.filter(([k, , , m]) => { const s = +k.split("@")[1]; return doan.some((d) => d.clip === m && s >= d.tu - 0.3 && s < d.den); }).forEach(([k, c, den, m], i, a) => { pd.push([k, c]); const n = a[i + 1]; if (!n || n[3] !== m || +n[0].split("@")[1] - den > 0.5) pd.push([`${m}@${(+den).toFixed(2)}`, ""]); });
  const tong = doan.reduce((s, d) => s + Math.round((d.den - d.tu) * 30) / 30, 0);
  // Hình chèn: đặt vào giữa câu, tránh đầu và cuối video, cách nhau khoảng 6 giây
  let a = 3.2; for (let i = 0; i < phu.length && a < tong - 4; i++) { const p = phu[i], w = Math.min(2.2, p.s.dai - 0.2); if (w < 0.8) continue; const m = `b${i + 1}`, dep = quangDep(p.s, w, () => 0); clip[m] = { file: p.c.duong }; chen.push({ clip: m, tu: tron(dep), luc: tron(a), den: tron(a + w), vao: i % 2 ? "cat" : "hoa", ra: i % 2 ? "cat" : "hoa", z0: 1, z1: 1.06 }); a += Math.max(5, Math.min(9, (tong - 5) / phu.length)); }
  const kh = dang === "customer";
  return dayDu({ ten, dang: kh ? "customer" : "promotion", huong: "bản web", clip, doan, chuyen, sfx, chen, phu_de: pd, nhac: [{ file: kh ? "gc_em" : "gc_groove", luc: 0, den: 9999, db: kh ? -17 : -16, vao: 0.4, ra: 1 }], ket: "ho_den", lufs: -12,
    the_ten: kh && khach ? [{ luc: 0.6, den: tron(Math.min(4.2, tong - 0.5)), ten: khach, kieu: "tron", day_phu_de: true }] : [],
    ly_do: { cat: `Giữ ${doan.length} đoạn có lời, bỏ các quãng im${bo ? `, bỏ ${bo} đoạn cuối vì video đã quá 90 giây` : ""}`, chen: chen.length ? `${chen.length} hình chèn từ clip không lời` : "không có clip nào để chèn", nhac: "nhạc không lời" } });
}

/* Quãng nét, đủ sáng và có chuyển động vừa phải */
function quangDep(s: Soi, w: number, phat: (t: number) => number, kieu = "") {
  let tot = -1e9, o = 0;
  for (let t = 0; t <= Math.max(0, s.dai - w - 0.06) + 1e-6; t += 0.25) { if (s.cat.some((c) => c > t - 0.05 && c < t + w + 0.1)) continue; const q = s.khung.filter((k) => k.t >= t - 0.13 && k.t <= t + w + 0.13); if (!q.length) continue; const d = diem(q, kieu) - phat(t); if (d > tot) { tot = d; o = t; } }
  return o;
}
const diem = (q: Khung[], kieu: string) => { const net = tb(q.map((k) => k.net)), dong = tb(q.map((k) => k.dong)), don = Math.max(0, 1 - tb(q.map((k) => k.deu)) * 6) + Math.min(1, tb(q.map((k) => k.noi)) * 3); return Math.min(1.2, net * 14) + (kieu === "dong" ? Math.min(1, dong * 40) : kieu ? don * 1.3 - dong * 8 : -dong * 4) - (tb(q.map((k) => k.sang)) < 0.08 ? 3 : 0); };

/* ===== Video sản phẩm, không cần người nói ===== */
const MACH: Record<string, [number, string][]> = {
  lab: [[1.5, "mo"], [1.4, ""], [0.9, "dong"], [1.2, "dong"], [1.7, "dong"], [1.2, "dong"], [1.2, "dong"], [1.5, ""], [2.3, "ket"]],
  tone: [[1.8, "mo"], [1.5, ""], [1, "dong"], [1.4, "dong"], [1.1, "dong"], [1.1, "dong"], [1.3, "dong"], [1.4, ""], [1.2, "dong"], [2.5, "ket"]],
  dark: [[1.1, "mo"], [0.8, ""], [0.7, "dong"], [0.8, "dong"], [0.8, "dong"], [0.7, "dong"], [0.8, ""], [0.8, "dong"], [0.7, "dong"], [0.9, "dong"], [0.8, ""], [0.8, "dong"], [2.2, "ket"]],
  science: [[1.7, "mo"], [1.9, ""], [1.8, ""], [1.8, "dong"], [1.8, "dong"], [1.8, "dong"], [1.4, "dong"], [1.4, ""], [1.7, ""], [3.2, "ket"]],
  texture: [[2.6, "dong"], [2.2, "dong"], [2.4, "dong"], [2.6, "ket"]],
};
const NHAC: Record<string, [string, number]> = { lab: ["gc_tinh", 72], tone: ["gc_em", 84], dark: ["gc_house", 112], science: ["gc_tinh", 72], texture: ["gc_groove", 100] };
const HO: Record<string, string> = { lab: "trắng xám, tối giản", tone: "một màu theo bao bì", dark: "nền tối, cắt nhanh", science: "có chữ công dụng", texture: "cận kết cấu" };

function phuMau(c: number[], k: number) { return "curves=" + ["r", "g", "b"].map((n, i) => { const s = c[i]; return `${n}='${Array.from({ length: 7 }, (_, j) => { const b = j / 6, D = b > 0.25 ? Math.sqrt(b) : ((16 * b - 12) * b + 4) * b, v = s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * (D - b); return `${b.toFixed(3)}/${kep(b + k * (v - b), 0, 1).toFixed(3)}`; }).join(" ")}'`; }).join(":"); }

export function lapSanPham(ds: { c: Clip; s: Soi }[], ten: string, ho = "", tenSp = "", chu: string[] = []) {
  ds = ds.filter((d) => d.s.dai >= 0.8 && d.s.khung.length); if (!ds.length) throw Error("Các clip này quá ngắn để dựng video sản phẩm.");
  const ma = new Map(ds.map((d, i) => [d, `c${String(i + 1).padStart(2, "0")}`])), bao = tb(ds.flatMap((d) => d.s.khung.map((k) => k.bao))), sang = tb(ds.flatMap((d) => d.s.khung.map((k) => k.sang))); chu = chu.map((x) => x.trim()).filter(Boolean).slice(0, 6);
  if (!(ho in MACH)) ho = chu.length ? "science" : ds.length <= 1 ? "texture" : sang < 0.33 ? "dark" : bao < 0.3 ? "lab" : "tone";
  let mach = MACH[ho]; const quang = ds.reduce((s, d) => s + Math.max(1, Math.min(4, Math.floor(d.s.dai / 1.5))), 0); if (quang < mach.length) mach = [...mach.slice(0, Math.max(2, quang - 1)), mach.at(-1)!];
  const nua = 30 / NHAC[ho][1], dung: [any, number, number][] = [], doan: any[] = [], ly: string[] = [], chuK: any[] = []; let t = 0, cuoi: any = null, dongChu = 0;
  const chonKetTruoc = (() => { const w = Math.min(mach.at(-1)![0], Math.max(...ds.map((d) => d.s.dai)) - 0.1); let tot: any = null; for (const d of ds) { if (d.s.dai < w + 0.06) continue; const tu = quangDep(d.s, w, () => 0, "ket"), q = diem(d.s.khung.filter((k) => k.t >= tu && k.t <= tu + w), "ket"); if (!tot || q > tot.q) tot = { d, tu, w, q }; } return tot; })(); if (chonKetTruoc) dung.push([chonKetTruoc.d, chonKetTruoc.tu, chonKetTruoc.tu + chonKetTruoc.w]);
  mach.forEach(([w0, kieu], i) => {
    let w = ho === "dark" ? Math.max(1, Math.round(w0 / nua)) * nua : w0, tot: any = null;
    if (kieu === "ket" && chonKetTruoc) tot = { d: chonKetTruoc.d, tu: chonKetTruoc.tu }, (w = chonKetTruoc.w);
    else for (const d of ds) { const v = Math.min(w, d.s.dai - 0.08), lan = dung.filter((x) => x[0] === d).length; if (v < 0.5) continue; const phat = (a: number) => dung.reduce((s, [q, x, y]) => s + (q === d && a < y && x < a + v ? 1.6 : 0), 0), tu = quangDep(d.s, v, phat, kieu), q = diem(d.s.khung.filter((k) => k.t >= tu - 0.13 && k.t <= tu + v + 0.13), kieu) - phat(tu) - lan * 0.55 - (d === cuoi ? 2.5 : 0) - (i === mach.length - 2 && d === chonKetTruoc?.d ? 2.5 : 0); if (!tot || q > tot.q) tot = { d, tu, q, v }; }
    w = Math.min(w, tot.v ?? w); const lap = dung.some(([q, x, y]) => q === tot.d && tot.tu < y && x < tot.tu + w) && kieu !== "ket", k0 = lap ? 1.22 : 1, [z0, z1] = kieu === "mo" ? [1, 1.03] : kieu === "ket" ? [1.03, 1] : i % 2 ? [k0, k0 + 0.05] : [k0 + 0.05, k0];
    if (kieu !== "ket" || !chonKetTruoc) dung.push([tot.d, tot.tu, tot.tu + w]); doan.push({ clip: ma.get(tot.d), tu: tron(tot.tu), den: tron(tot.tu + w), z0, z1, x: 0.5, y: 0.5 }); ly.push(`giây ${t.toFixed(1)}: ${tot.d.c.ten} từ giây ${tot.tu.toFixed(1)}`); cuoi = tot.d;
    const dai = Math.round(w * 30) / 30, q = tot.d.s.khung.filter((k: Khung) => k.t >= tot.tu - 0.13 && k.t <= tot.tu + w + 0.13);
    if (kieu === "ket" && tenSp) chuK.push(khoiTen(tenSp, q, z0, t + 0.45, t + dai - 0.1)); else if (kieu !== "ket" && i && chu[dongChu]) chuK.push(khoiDong(chu[dongChu++], q, z0, t + 0.12, t + dai));
    t += dai;
  });
  const luc = t - Math.round((doan.at(-1).den - doan.at(-1).tu) * 30) / 30, bb = ds.flatMap((d) => d.s.khung.map((k) => k.mau).filter(Boolean) as number[][]), mauBb = bb.length ? [0, 1, 2].map((i) => pv(bb.map((x) => x[i]), 0.5)) : null;
  const eq: Record<string, string> = { lab: `eq=saturation=${kep(0.22 / Math.max(0.02, bao), 0.8, 1).toFixed(2)}:contrast=0.98:brightness=0.02:gamma=1.03`, tone: "eq=saturation=1:contrast=1.02:brightness=0:gamma=1", dark: "eq=saturation=1.06:contrast=1.06:brightness=-0.01:gamma=0.97", science: "eq=saturation=1:contrast=1.02:brightness=0.02:gamma=1", texture: "eq=saturation=0.97:contrast=1.01:brightness=0.01:gamma=1" };
  const mau = eq[ho] + (mauBb && (ho === "tone" || ho === "dark") ? "," + phuMau(mauBb, 0.15) : ""), dungMa = new Set(doan.map((d) => d.clip));
  return dayDu({ ten, dang: "san_pham", huong: ho, clip: Object.fromEntries(ds.filter((d) => dungMa.has(ma.get(d))).map((d) => [ma.get(d), { file: d.c.duong, mau }])), doan, chu: chuK, tieng_goc: false, ket: "mo_den", lufs: -14, lop: [{ kieu: "net_dan", luc: 0, den: 0.8 }], chuyen: luc > 1 ? [{ kieu: "loe", luc: tron(luc), dai: 0.5 }] : [],
    nhac: [{ file: NHAC[ho][0], luc: 0, den: 9999, db: -8, vao: 0.4, ra: 1.2 }], sfx: [{ ten: "gc_lap_lanh", luc: 0.3, db: -16 }, ...(luc > 1 ? [{ ten: "gc_cham", luc: tron(luc + 0.1), db: -12 }] : [])],
    ly_do: { huong: `Phong cách ${HO[ho]}: nền sáng ${Math.round(sang * 100)}%, đậm màu ${Math.round(bao * 100)}%`, canh: ly, nhac: "nhạc không lời, tự tổng hợp" } });
}

/* Dải ngang trống nhất để đặt chữ, tránh đè lên sản phẩm */
function vungTrong(q: Khung[], z: number, cao: number) {
  let tot = { y: 0.12, s: 0.5, r: 1e9 };
  for (const y of [...Array.from({ length: 13 }, (_, i) => 0.055 + i * 0.02), 0.76, 0.79, 0.82, 0.85, 0.88]) { const a = Math.floor((0.5 + (y - cao / 2 - 0.5) / z) * 32), b = Math.ceil((0.5 + (y + cao / 2 - 0.5) / z) * 32), h = q.flatMap((k) => k.hang.slice(Math.max(0, a), b)); if (!h.length) continue; const r = Math.max(...h.map((x) => x[1])) + (y > 0.5 ? 0.004 : 0), s = tb(h.map((x) => x[0])); if (r < tot.r) tot = { y, s, r }; }
  return tot;
}
function khoiTen(s: string, q: Khung[], z: number, luc: number, den: number) {
  const [ten, phu] = s.split("|").map((x) => x.trim()), v = vungTrong(q, z, phu ? 0.07 : 0.05), mau = v.s > 0.5 ? "den" : "trang", dong: any[] = [{ chu: ten, kieu: "inter", mau, co: Math.round(Math.min(66, 800 / (0.68 * Math.max(1, ten.length)))), vao: "mo", dai: 0.5 }];
  if (phu) dong.push({ chu: phu, kieu: "mont", mau, co: Math.round(Math.min(34, 860 / (0.68 * phu.length))), vao: "mo", dai: 0.5, luc: tron(luc + 0.25) }); return { luc: tron(luc), den: tron(den), y: tron(v.y), dong, nhom: "ten" };
}
function khoiDong(s: string, q: Khung[], z: number, luc: number, den: number) {
  const v = vungTrong(q, z, 0.06), mau = v.s > 0.5 ? "den" : "trang", manh = s.split(/(\*[^*]+\*)/).map((x) => ({ d: x[0] === "*", c: x.replace(/\*/g, "").trim() })).filter((x) => x.c), co = Math.round(Math.min(46, 860 / (0.7 * manh.reduce((n, x) => n + x.c.length + 1, 0))));
  return { luc: tron(luc), den: tron(den), y: tron(v.y), dong: [{ chu: manh.map((x) => x.c).join(" "), doan: manh.map((x) => ({ chu: x.c, kieu: x.d ? "mont_dam" : "mont", mau, co })), kieu: "mont", mau, co, vao: "tung_chu" }], nhom: "cong_dung" };
}
