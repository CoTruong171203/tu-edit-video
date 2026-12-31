/* Đọc kế hoạch dựng: đổi mốc sang giây thành phẩm và ra thuộc tính cho bộ dựng hình, cùng luật với dung.py. */
import { FPS } from "./phim";
export type KeHoach = any;
export const tron = (x: number) => Math.round(x * 1000) / 1000, kep = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function taoMoc(doan: any[]) {
  let k = 0; for (const d of doan) { d.khung = Math.max(1, Math.round((d.den - d.tu) * FPS)); d.luc = k / FPS; k += d.khung; } const tong = k / FPS;
  const f = (x: any): number => {
    if (typeof x === "number") return x; const m = /^(\w+)@([\d.]+)([+-][\d.]+)?$/.exec(x), t = m ? +m[2] : 0, ds = m ? doan.filter((d) => d.clip === m[1]) : []; if (!ds.length) return 0;
    const xa = (d: any) => Math.max(d.tu - t, t - d.den, 0), d = ds.reduce((a, b) => (xa(b) < xa(a) ? b : a)); return kep(d.luc + kep(t, d.tu, d.den) - d.tu + (+m![3] || 0), 0, tong);
  };
  return Object.assign(f, { tong });
}

export function thuocTinh(goc: KeHoach, tepChen: string[]) {
  const K = structuredClone(goc), moc = taoMoc(K.doan), tong = moc.tong, nhom = (n: string) => (K[n] ?? []) as any[];
  for (const n of ["chu", "phong", "lop", "chuyen", "the_ten", "chen"]) for (const x of nhom(n)) { for (const k of ["luc", "den"]) if (k in x) x[k] = moc(x[k]); for (const d of x.dong ?? []) for (const k of ["luc", "gach"]) if (k in d) d[k] = moc(d[k]); }
  let pd = nhom("phu_de").map(([a, c]) => ({ luc: moc(a), chu: c, den: tong, y: undefined as number | undefined })).sort((a, b) => a.luc - b.luc); pd.forEach((p, i) => (p.den = pd[i + 1]?.luc ?? tong));
  const chan = nhom("chu").filter((c) => c.thay_phu_de ?? true).map((c) => [c.luc, c.den]);
  for (const p of pd) for (const [a, b] of chan) if (a - 0.05 <= p.luc && p.luc < b - 0.05 && p.den - b > 0.35) p.luc = b;
  pd = pd.filter((p) => p.chu && !chan.some(([a, b]) => a - 0.05 <= p.luc && p.luc < b - 0.05));
  for (const p of pd) for (const [a] of chan) if (p.luc < a && a < p.den) p.den = a;
  for (const n of nhom("the_ten")) if (n.day_phu_de) for (const p of pd) if (p.luc < n.den && n.luc < p.den) p.y = (n.y ?? 0.77) - 0.045;
  return { tong, doan: K.doan.map(({ luc, khung, z0, z1, x, y, x1, y1 }: any) => ({ luc, khung, z0: z0 ?? undefined, z1: z1 ?? undefined, x: x ?? undefined, y: y ?? undefined, x1: x1 ?? undefined, y1: y1 ?? undefined })), chen: nhom("chen").map((c, i) => ({ ...c, tep: tepChen[i] })), chu: nhom("chu"), phu_de: pd, phong: nhom("phong"), lop: nhom("lop").filter((l) => !l.anh), chuyen: nhom("chuyen"), nguoi: [], the_ten: nhom("the_ten"), phu_de_y: K.phu_de_y ?? 0.7515, phu_de_kieu: K.phu_de_kieu ?? "phu_de", vien_phu_de: !!K.vien_phu_de, ket: K.ket ?? "ho_den", logo_mau: K.logo_mau ?? "den", logo_doi: (K.logo_doi ?? []).map(([a, b]: any) => [moc(a), moc(b)]) };
}

/* Các giây đáng xem trước khi xuất, giống moc_soat trong app.py */
export function mocSoat(K: KeHoach) {
  const doan = structuredClone(K.doan), m = taoMoc(doan), t = [0.3, 0.9, m.tong - 0.9];
  for (const c of K.chu ?? []) t.push((Math.max(...c.dong.map((d: any) => m(d.luc ?? c.luc))) + m(c.den)) / 2 + 0.1);
  for (const c of K.chuyen ?? []) t.push(m(c.luc) + 0.12);
  for (const c of K.chen ?? []) t.push((m(c.luc) + m(c.den)) / 2);
  for (const c of K.the_ten ?? []) t.push(m(c.luc) + 2);
  if (K.dang === "san_pham") for (const d of doan) t.push(d.luc + d.khung / 60);
  return [...new Set(t.map((x) => Math.round(kep(x, 0, m.tong - 0.05) * 10) / 10))].sort((a, b) => a - b).slice(0, 32);
}
