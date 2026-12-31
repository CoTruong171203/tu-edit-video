import React from "react";
import { Easing, interpolate, random } from "remotion";

/* Chữ theo số đo dự án gốc: vàng #FFDC00, bóng đen 50% lệch 5 góc -45, cỡ CapCut 15 = 64 px chữ phụ đề trên khung 1080. */
export const VANG = "#FFDC00";
export const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const tu01 = (t: number, a: number, b: number, e: (x: number) => number = (x) => x) => interpolate(t, [a, Math.max(b, a + 1e-4)], [0, 1], { ...cl, easing: e });
export const ra = Easing.bezier(0.16, 1, 0.3, 1), nay = Easing.bezier(0.3, 1.6, 0.5, 1);
const rnd = (s: string | number) => random(`c${s}`);

export type Manh = { chu: string; mau?: string; kieu?: Kieu; co?: number; font?: string; dam?: number; gian?: number };      // font: tệp riêng trong thư mục dự án
export type Kieu = "nghieng" | "dung" | "dung_nghieng" | "viet" | "phu_de" | "nhan" | "manh" | "mont" | "mont_dam" | "inter";
export type Vao = "cat" | "go" | "quet" | "lap_lanh" | "va_cham" | "lan" | "moc_len" | "bat_len" | "khoi" | "phong_to" | "truot_len" | "truot_xuong" | "truot_trai" | "truot_phai" | "mo" | "tung_chu";
export type Dong = Manh & { doan?: Manh[]; luc?: number; vao?: Vao; dai?: number; ra?: "mo" | "vo_vun" | "truot_phai" | "cat"; gach?: number };
export type Chu = { luc: number; den: number; x?: number; y?: number; xoay?: number; dong: Dong[]; mui_ten?: boolean; sau_dau?: boolean };

const FONT: Record<Kieu, React.CSSProperties> = {
  nghieng: { fontFamily: "Nghieng" }, dung: { fontFamily: "Dung" }, dung_nghieng: { fontFamily: "Dung", transform: "skewX(-12deg)" },
  viet: { fontFamily: "Viet" }, phu_de: { fontFamily: "PhuDe" }, nhan: { fontFamily: "Nhan" }, manh: { fontFamily: "Manh" },
  mont: { fontFamily: "Mont", fontWeight: 300, letterSpacing: "0.04em" }, mont_dam: { fontFamily: "Mont", fontWeight: 700, letterSpacing: "0.04em" }, inter: { fontFamily: "Inter", fontWeight: 600, letterSpacing: "0.06em" },
};
const PHANG = ["mont", "mont_dam", "inter"];      // chữ của video sản phẩm: nhỏ, không bóng
const CO: Record<Kieu, number> = { nghieng: 138, dung: 127, dung_nghieng: 127, viet: 83, phu_de: 64, nhan: 56, manh: 66, mont: 44, mont_dam: 44, inter: 62 };
const DAI: Record<Vao, number> = { cat: 0, go: 0.8, quet: 0.5, lap_lanh: 0.95, va_cham: 1, lan: 0.5, moc_len: 0.9, bat_len: 0.5, khoi: 0.7, phong_to: 0.3, truot_len: 0.5, truot_xuong: 0.5, truot_trai: 0.5, truot_phai: 0.5, mo: 0.3, tung_chu: 0.22 };
export const BONG = "drop-shadow(3.5px 3.5px 2.5px rgba(0,0,0,.5)) drop-shadow(1px 2px 9px rgba(0,0,0,.28))";

const kieuChu = (vao: Vao, i: number, n: number, s: number, D: number, ngoai: number): React.CSSProperties => {
  if (ngoai >= 0) { // vỡ vụn: từng chữ bay ra xa rồi mất
    const d = rnd(i + 5) * 0.35, k = tu01(ngoai, d, 1, Easing.in(Easing.quad)), g = rnd(i) * Math.PI * 2, r = 420 + rnd(i + 9) * 520;
    return { transform: `translate(${Math.cos(g) * r * k}px, ${Math.sin(g) * r * k + 260 * k * k}px) rotate(${(rnd(i + 3) - 0.5) * 900 * k}deg) scale(${1 - 0.45 * k})`, opacity: 1 - tu01(k, 0.75, 1) };
  }
  const p = i / Math.max(1, n);
  if (vao === "go") return { opacity: s >= p * D ? 1 : 0 };
  if (vao === "tung_chu") { const a = rnd(i + 700) * D; return { opacity: s < a ? 0 : s < a + 1 / 30 ? 0.45 : 1 }; }
  if (vao === "quet") return { opacity: tu01(s, p * D * 0.8, p * D * 0.8 + D * 0.25) };
  if (vao === "lap_lanh") { const k = tu01(s, p * D * 0.6, p * D * 0.6 + 0.2, ra); return { opacity: k, transform: `translateY(${(1 - k) * 34}%) scaleY(${0.25 + 0.75 * k})`, filter: k < 1 ? `brightness(${2.4 - 1.4 * k})` : undefined }; }
  if (vao === "va_cham") { const k = tu01(s, p * D * 0.85, p * D * 0.85 + 0.13, Easing.in(Easing.quad)); return { opacity: k < 1 ? k * 0.55 : 1, transform: `scale(${3.4 - 2.4 * k})`, zIndex: k < 1 ? 2 : 0 }; }
  if (vao === "lan") { const k = tu01(s, 0, D, Easing.bezier(0.3, 0.7, 0.35, 1)), b = i < n / 2 ? -1 : 1, x = b * (430 - Math.abs(i - n / 2) * 24) * (1 - k); return { opacity: tu01(s, 0, 0.05), transform: `translateX(${x}px) rotate(${b * 340 * (1 - k)}deg)`, color: k < 0.45 ? "#fff" : undefined, filter: k < 0.9 ? `drop-shadow(0 0 ${22 * (1 - k)}px #fff)` : undefined }; }
  if (vao === "moc_len") { const d = rnd(i + 21) * D * 0.55, k = tu01(s, d, d + D * 0.4, nay); return { clipPath: k < 0.99 ? "inset(-40% -20% 0% -20%)" : undefined, opacity: s > d ? 1 : 0, transform: `translateY(${(1 - k) * 85}%)` }; }
  return {};
};
const caDong = (vao: Vao, s: number, D: number): React.CSSProperties => {
  const k = tu01(s, 0, D, ra), o = tu01(s, 0, Math.min(D, 0.12));
  if (vao === "bat_len") return { opacity: tu01(s, 0, 0.08), transform: `translateY(${interpolate(s, [0, 0.1, 0.24, 0.36, D], [-300, 90, -46, 16, 0], cl)}px)` };
  if (vao === "khoi") { const y = interpolate(s, [0, 0.16], [-70, 0], { ...cl, easing: Easing.in(Easing.quad) }); return { opacity: tu01(s, 0, 0.08), transform: `translateY(${y}px) scaleY(${interpolate(s, [0.14, 0.2, 0.32], [1, 0.9, 1], cl)})`, transformOrigin: "50% 100%" }; }
  if (vao === "phong_to") return { opacity: o, transform: `scale(${tu01(s, 0, D, nay)})` };
  if (vao === "truot_len") return { opacity: o, transform: `translateY(${(1 - k) * 90}px)`, filter: k < 0.9 ? `blur(${(1 - k) * 8}px)` : undefined };
  if (vao === "truot_xuong") return { opacity: o, transform: `translateY(${(k - 1) * 90}px)` };
  if (vao === "truot_trai") return { opacity: o, transform: `translateX(${(1 - k) * 420}px)`, filter: k < 0.9 ? `blur(${(1 - k) * 8}px)` : undefined };
  if (vao === "truot_phai") return { opacity: o, transform: `translateX(${(k - 1) * 420}px)`, filter: k < 0.9 ? `blur(${(1 - k) * 8}px)` : undefined };
  if (vao === "mo") return { opacity: tu01(s, 0, D) };
  return {};
};

const Sao: React.FC<{ s: number; D: number }> = ({ s, D }) => s > D * 1.6 ? null : <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: "-4%", top: "-25%", width: "108%", height: "160%", overflow: "visible" }}>
  {Array.from({ length: 46 }, (_, i) => {
    const x = rnd(i + 100) * 100, a = (x / 100) * D * 0.6 + rnd(i + 200) * 0.25, k = tu01(s, a, a + 0.5), o = Math.sin(k * Math.PI), r = 1.2 + rnd(i + 300) * 3.4, y = 52 + (rnd(i + 400) - 0.4) * 60 + k * 14;
    return o > 0.02 ? <path key={i} transform={`translate(${x} ${y}) scale(${r * 0.3 * o} ${r * 2.1 * o})`} d="M0 -3 Q.25 -.25 3 0 Q.25 .25 0 3 Q-.25 .25 -3 0 Q-.25 -.25 0 -3Z" fill="#fff" opacity={o} style={{ filter: "drop-shadow(0 0 2px #fff)" }} /> : null;
  })}
</svg>;
const Khoi: React.FC<{ s: number }> = ({ s }) => s < 0.12 || s > 0.85 ? null : <div style={{ position: "absolute", inset: 0 }}>
  {Array.from({ length: 12 }, (_, i) => { const k = tu01(s, 0.14, 0.75, ra), b = i % 2 ? 1 : -1, r = 26 + rnd(i + 60) * 44; return <div key={i} style={{ position: "absolute", left: `${50 + b * (14 + rnd(i + 40) * 36) * (0.55 + k * 0.6)}%`, bottom: -46 + rnd(i + 80) * 20 + k * 8, width: r, height: r * 0.8, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #fff, #e9e6df 65%, #d5d0c6)", transform: `translate(-50%,0) scale(${0.6 + k * 0.7})`, opacity: 1 - tu01(s, 0.38, 0.8) }} />; })}
</div>;

const DongChu: React.FC<{ d: Dong; t: number; luc: number; den: number }> = ({ d, t, luc, den }) => {
  const manh = d.doan ?? [d], vao = d.vao ?? "cat", D = d.dai ?? DAI[vao], s = t - (d.luc ?? luc), kieuRa = d.ra ?? (vao === "cat" ? "cat" : "mo");
  const n = manh.reduce((x, m) => x + [...m.chu].length, 0), con = den - t;
  const ngoai = kieuRa === "vo_vun" && con < 0.8 ? 1 - con / 0.8 : -1, mo = kieuRa === "mo" ? tu01(con, 0, 0.12) : (kieuRa as string) === "mo_som" ? tu01(con, 0.5, 0.8) : 1, tr = kieuRa === "truot_phai" ? tu01(con, 0, 0.35, ra) : 1;
  let q = 0;
  return <div style={{ position: "relative", whiteSpace: "nowrap", lineHeight: 1.16, marginBottom: d.kieu === "viet" ? 26 : 0, visibility: s < -1e-3 ? "hidden" : "visible", opacity: mo * tr }}>
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: PHANG.includes(d.kieu ?? "") ? (d.co ?? 44) * 0.3 : "0.24em", ...caDong(vao, s, D), ...(tr < 1 ? { transform: `translateX(${(1 - tr) * 300}px)` } : {}), filter: PHANG.includes(d.kieu ?? "") ? undefined : BONG }}>
      {manh.map((m, j) => {
        const kieu = m.kieu ?? d.kieu ?? "nghieng", mau = (m.mau ?? d.mau) === "vang" ? VANG : (m.mau ?? d.mau) === "den" ? "#1A1A1A" : (m.mau ?? d.mau)?.[0] === "#" ? (m.mau ?? d.mau) : "#fff", font = m.font ?? d.font, dam = m.dam ?? d.dam, gian = m.gian ?? d.gian;
        return <span key={j} style={{ ...FONT[kieu], ...(font ? { fontFamily: font } : {}), ...(dam ? { fontWeight: dam } : {}), ...(gian != null ? { letterSpacing: `${gian}em` } : {}), fontSize: m.co ?? d.co ?? CO[kieu], color: mau, display: "inline-block" }}>
          {m.chu.split(" ").map((tu, z, ds) => <React.Fragment key={z}><span style={{ display: "inline-block" }}>
            {kieu === "viet" || !["go", "quet", "lap_lanh", "va_cham", "lan", "moc_len", "tung_chu"].includes(vao) && ngoai < 0 ? (() => { const st = kieu === "viet" ? { opacity: vao === "cat" ? 1 : tu01(s, (q / n) * D * 0.7, (q / n) * D * 0.7 + 0.2) } : {}; q += [...tu].length; return <span style={["go", "quet", "lap_lanh", "va_cham", "lan", "moc_len", "tung_chu"].includes(vao) ? st : {}}>{tu}</span>; })()
              : [...tu].map((c, i) => <span key={i} style={{ display: "inline-block", position: "relative", ...kieuChu(vao, q++, n, s, D, ngoai) }}>{c}</span>)}
          </span>{z < ds.length - 1 && (q++, " ")}</React.Fragment>)}
        </span>;
      })}
      {vao === "go" && s < D + 0.35 && <span style={{ width: 9, alignSelf: "stretch", margin: "10% 0", background: "#fff", marginLeft: -8, opacity: s < D || Math.sin(s * 22) > 0 ? 1 : 0, position: "relative", left: `-${Math.max(0, 1 - s / D) * 0}%` }} />}
    </div>
    {vao === "lap_lanh" && s > 0 && <Sao s={s} D={D} />}
    {vao === "khoi" && <Khoi s={s} />}
    {d.gach !== undefined && t > d.gach && <div style={{ position: "absolute", left: "-3%", top: "52%", height: 7, width: `${106 * tu01(t, d.gach, d.gach + 0.25, ra)}%`, background: "#fff", boxShadow: "0 2px 6px rgba(0,0,0,.5)" }} />}
  </div>;
};

export const ChuNhan: React.FC<{ c: Chu; t: number }> = ({ c, t }) => <div style={{ position: "absolute", left: 0, right: 0, top: `${(c.y ?? 0.66) * 100}%`, transform: `translate(${((c.x ?? 0.5) - 0.5) * 1080}px, -50%) rotate(${c.xoay ?? 0}deg)`, display: "flex", flexDirection: "column", alignItems: "center" }}>
  {c.dong.map((d, i) => <DongChu key={i} d={c.dong.some((x) => x.ra === "vo_vun") && d.ra !== "vo_vun" ? { ...d, ra: "mo_som" as any } : d} t={t} luc={c.luc} den={c.den} />)}
  {c.mui_ten && <MuiTen p={tu01(t, c.luc + 0.2, c.luc + 0.6, ra)} />}
</div>;
export const MuiTen: React.FC<{ p: number }> = ({ p }) => <svg width={210} height={150} viewBox="0 0 140 100" style={{ position: "absolute", left: 155, top: -118, filter: BONG }}>
  <g fill="none" stroke="#fff" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 22 C 50 6, 96 22, 118 80" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} opacity={p ? 1 : 0} />
    <path d="M90 66 L120 84 L132 52" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tu01(p, 0.7, 1)} opacity={p > 0.7 ? 1 : 0} />
  </g>
</svg>;

/* Phụ đề: "*...*" vàng chữ phụ đề, "^...^" vàng nghiêng Barlow IN HOA. Đổi thẳng, không hiệu ứng. */
export const PhuDe: React.FC<{ chu: string; y: number; kieu?: Kieu; vien?: boolean }> = ({ chu, y, kieu = "phu_de", vien }) => <div style={{ position: "absolute", left: 40, right: 40, top: `${y * 100}%`, transform: "translateY(-50%)", textAlign: "center", ...FONT[kieu], fontSize: CO[kieu], lineHeight: 1.22, color: "#fff", filter: BONG, WebkitTextStroke: vien ? "1.4px rgba(0,0,0,.55)" : undefined, paintOrder: "stroke" }}>
  {chu.split(/(\*[^*]+\*|\^[^^]+\^)/).map((s, i) => s[0] === "*" ? <span key={i} style={{ color: VANG }}>{s.slice(1, -1)}</span> : s[0] === "^" ? <span key={i} style={{ color: VANG, fontFamily: "Nghieng", fontSize: "1.33em", lineHeight: 0.9 }}>{s.slice(1, -1)}</span> : s)}
</div>;
