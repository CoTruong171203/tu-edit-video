import React from "react";
import { AbsoluteFill, Easing, Freeze, Img, interpolate, OffthreadVideo, random, Sequence, staticFile } from "remotion";
import { BONG, cl, nay, ra, tu01 } from "./chu";

export type Chuyen = { kieu: "hoa" | "song" | "song_trai" | "song_phai" | "giay" | "chay_sang" | "quat" | "mo_den" | "loe"; luc: number; dai?: number };
export const DAI_CT: Record<Chuyen["kieu"], number> = { hoa: 0.47, song: 0.55, song_trai: 0.5, song_phai: 0.5, giay: 0.5, chay_sang: 0.47, quat: 0.33, mo_den: 0.47, loe: 0.4 };
const rnd = (s: string | number) => random(`k${s}`);
const FULL: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

/* Khung cũ đứng hình ngay trước chỗ cắt, dùng cho các chuyển cảnh cần thấy cả hai cảnh */
const KhungCu: React.FC<{ luc: number; kieu: React.CSSProperties; bien: React.CSSProperties }> = ({ luc, kieu, bien }) => <AbsoluteFill style={kieu}>
  <Freeze frame={Math.max(0, Math.round(luc * 30) - 1)}><OffthreadVideo src={staticFile("nen.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover", ...bien }} /></Freeze>
</AbsoluteFill>;

/* Sóng trắng: chất lỏng trắng tràn chéo từ góc dưới trái (cuộn) hoặc tràn ngang, rồi rút theo cùng hướng, để lại giọt */
const Song: React.FC<{ s: number; D: number; kieu: string }> = ({ s, D, kieu }) => {
  const goc = kieu === "song" ? -52 : kieu === "song_trai" ? 180 : 0, vao = tu01(s, 0, D * 0.42, Easing.out(Easing.quad)), rut = tu01(s, D * 0.55, D * 1.05, Easing.inOut(Easing.quad));
  if (s < 0 || s > D * 1.25) return null;
  const R = 1500, canh = (u: number, h: number, lech: number) => {
    const p: [number, number][] = Array.from({ length: 11 }, (_, i) => { const v = -R + (i * 2 * R) / 10; return [u + (i % 2 ? 1 : -1) * (150 + rnd(i + h) * 330) * lech + (rnd(i + h + 40) - 0.5) * 160, v]; });
    return p.map(([x, y], i) => { if (!i) return `${x} ${y}`; const [a, b] = p[i - 1], m = (b + y) / 2; return `C ${a} ${m} ${x} ${m} ${x} ${y}`; }).join(" ");
  };
  const truoc = -R - 500 + vao * (2 * R + 1100), sau = -R - 900 + rut * (2 * R + 1700);
  const sauPath = canh(sau, 70, 1).split(" ");
  return <svg viewBox="0 0 1080 1920" style={{ ...FULL, overflow: "hidden" }}><g transform={`translate(540 960) rotate(${goc})`} fill="#FBFDFC">
    <defs><mask id={`m${kieu}`}><rect x={-3000} y={-3000} width={6000} height={6000} fill="#fff" />{rut > 0 && <path d={`M -3000 ${-R} L ${sauPath.join(" ")} L -3000 ${R} Z`} fill="#000" />}
      {vao > 0.3 && Array.from({ length: 13 }, (_, i) => <ellipse key={i} cx={-900 + rnd(i) * 1900} cy={-800 + rnd(i + 30) * 1600} rx={(16 + rnd(i + 60) * 34) * (1 - tu01(s, D * 0.12, D * 0.5))} ry={(12 + rnd(i + 90) * 22) * (1 - tu01(s, D * 0.12, D * 0.5))} fill="#000" />)}</mask></defs>
    <path d={`M -3000 ${-R} L ${canh(truoc, 10, 1)} L -3000 ${R} Z`} mask={`url(#m${kieu})`} />
    {rut > 0.2 && Array.from({ length: 22 }, (_, i) => { const k = 1 - tu01(rut, 0.45 + rnd(i) * 0.3, 1); return <ellipse key={i} cx={-700 + rnd(i + 200) * 1700 + rut * 120} cy={-800 + rnd(i + 230) * 1600} rx={(14 + rnd(i + 260) * 46) * k} ry={(9 + rnd(i + 290) * 20) * k} />; })}
  </g></svg>;
};

/* Bóng giấy: cục giấy vò hiện giữa khung, rách toang ra bốn góc, cảnh mới nằm trong lỗ rách */
const Giay: React.FC<{ s: number; D: number; luc: number; bien: React.CSSProperties }> = ({ s, D, luc, bien }) => {
  if (s < 0 || s > D) return null;
  const mo = tu01(s, D * 0.3, D, Easing.in(Easing.quad)), N = 26, hien = tu01(s, 0, D * 0.12, nay), cx = 540, cy = 900;
  const trong = (i: number) => mo * (330 + rnd(i) * 170) * (1 + mo * 3.2), dai = (i: number) => (190 + rnd(i + 50) * 60) * (0.55 + 0.45 * hien) + mo * (90 + rnd(i + 20) * 120);
  const buoc = Math.floor(s * 15), pt = (r: number, i: number): [number, number] => { const g = (i / N) * Math.PI * 2; return [cx + Math.cos(g) * r, cy + Math.sin(g) * r * 1.35]; };
  const T = Array.from({ length: N + 1 }, (_, i) => pt(trong(i % N), i)), G = Array.from({ length: N + 1 }, (_, i) => pt(trong(i % N) + dai(i % N) * (0.45 + rnd((i % N) + 7 + buoc) * 0.2), i + 0.4)), O = Array.from({ length: N + 1 }, (_, i) => pt(trong(i % N) + dai(i % N), i));
  const xam = (k: number) => { const v = 214 + Math.round(rnd(k + buoc * 100) * 40); return `rgb(${v},${v},${v + 1})`; }, d = (...p: [number, number][]) => `M${p.map((q) => q.map((x) => x.toFixed(1)).join(" ")).join("L")}Z`;
  const lo = mo > 0.02 ? `path(evenodd, "M0 0H1080V1920H0Z ${d(...T.slice(0, N))}")` : undefined;
  return <><KhungCu luc={luc} kieu={{ clipPath: lo }} bien={bien} />
    <svg viewBox="0 0 1080 1920" style={{ ...FULL, filter: "drop-shadow(0 12px 14px rgba(0,0,0,.35))" }}>{Array.from({ length: N }, (_, i) => {
      const tach = mo > 0.45 && [3, 4, 10, 11, 16, 17, 23].includes(i); // rách thành mảng ở bốn góc
      return tach ? null : <g key={i} strokeWidth={1.2}>{[d(T[i], T[i + 1], G[i]), d(T[i + 1], G[i + 1], G[i]), d(G[i], G[i + 1], O[i]), d(O[i], O[i + 1], G[i + 1])].map((p, k) => { const c = xam(i * 7 + k); return <path key={k} d={p} fill={c} stroke={c} />; })}</g>;
    })}</svg></>;
};

/* Cháy sáng: đỏ cam lan từ mép, trắng vàng phủ kín đúng lúc đổi cảnh, rồi rút ngược lại */
const ChaySang: React.FC<{ s: number; D: number }> = ({ s, D }) => {
  if (s < 0 || s > D) return null;
  const k = 1 - Math.abs(s / D - 0.5) * 2, doi = tu01(k, 0.1, 0.55), trang = tu01(k, 0.55, 0.85);
  return <><AbsoluteFill style={{ mixBlendMode: "screen", opacity: doi, background: "radial-gradient(120% 90% at 85% 75%, #ff6a1e, #d3202a 45%, rgba(150,10,20,.55) 80%)" }} />
    <AbsoluteFill style={{ opacity: trang * 0.96, background: "radial-gradient(110% 80% at 45% 35%, #fff 35%, #fff9d6 65%, #ffd97a)" }} /></>;
};

const Quat: React.FC<{ t: number; c: Chuyen; bien: React.CSSProperties; children: React.ReactNode }> = ({ t, c, bien, children }) => {
  const D = c.dai ?? DAI_CT.quat, a = tu01(t, c.luc - D * 0.45, c.luc, Easing.in(Easing.cubic)), b = tu01(t, c.luc, c.luc + D * 0.65, Easing.out(Easing.cubic)), truoc = t < c.luc, x = truoc ? -a * 78 : (1 - b) * 72, mo = truoc ? a * 34 : (1 - b) * 46;
  if (Math.abs(x) < 0.05) return <>{children}</>;
  return <><svg width={0} height={0} style={{ position: "absolute" }}><filter id="mongang" x="-10%" width="120%"><feGaussianBlur stdDeviation={`${mo.toFixed(1)} 0`} /></filter></svg>
    <AbsoluteFill style={{ transform: `translateX(${x}%)`, filter: "url(#mongang)" }}>{children}<AbsoluteFill style={{ transform: `translateX(${x < 0 ? 100 : -100}%) scaleX(-1)` }}>{children}</AbsoluteFill></AbsoluteFill></>;
};
export const BocQuat: React.FC<{ t: number; ds: Chuyen[]; bien: React.CSSProperties; children: React.ReactNode }> = ({ t, ds, bien, children }) => { const c = ds.find((x) => x.kieu === "quat" && Math.abs(t - x.luc) < 0.4); return c ? <Quat t={t} c={c} bien={bien}>{children}</Quat> : <>{children}</>; };

export const LopChuyen: React.FC<{ t: number; c: Chuyen; bien: React.CSSProperties }> = ({ t, c, bien }) => {
  const D = c.dai ?? DAI_CT[c.kieu];
  if (c.kieu === "song" || c.kieu === "song_trai" || c.kieu === "song_phai") return <Song s={t - c.luc + D * 0.46} D={D} kieu={c.kieu} />;
  if (c.kieu === "giay") return <Giay s={t - c.luc} D={D} luc={c.luc} bien={bien} />;
  if (c.kieu === "chay_sang") return <ChaySang s={t - c.luc + D / 2} D={D} />;
  if (c.kieu === "hoa") return t >= c.luc && t < c.luc + D ? <KhungCu luc={c.luc} kieu={{ opacity: 1 - tu01(t, c.luc, c.luc + D) }} bien={bien} /> : null;
  if (c.kieu === "mo_den") { const o = 1 - Math.min(1, Math.abs(t - c.luc) / (D / 2)); return o > 0 ? <AbsoluteFill style={{ background: "#000", opacity: Math.min(1, o * 1.25) }} /> : null; }
  if (c.kieu === "loe") { const o = t < c.luc ? tu01(t, c.luc - 0.1, c.luc) : 1 - tu01(t, c.luc, c.luc + D, ra); return o > 0.01 ? <AbsoluteFill style={{ background: "#fff", opacity: o * 0.95 }} /> : null; }
  return null;
};

/* Hố đen: vạch sáng quét, khung tối bóp lại thành vòng sáng rồi nhỏ dần tới mất */
export const HoDen: React.FC<{ t: number; tong: number }> = ({ t, tong }) => {
  const s = t - (tong - 0.73);
  if (s < 0) return null;
  const den = tu01(s, 0.2, 0.36), r = interpolate(s, [0.34, 0.5, 0.66, 0.72], [300, 105, 26, 0], cl), y = interpolate(s, [0, 0.12, 0.3], [18, 46, 52], cl), day = interpolate(s, [0.05, 0.25, 0.34], [4, 14, 260], cl);
  return <><AbsoluteFill style={{ background: "#000", opacity: s > 0.35 ? 1 : den * 0.9 }} />
    {s < 0.37 && [0, 1].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: `${i ? y : 60 - y * 0.6}%`, height: i ? day : 5, transform: "translateY(-50%)", background: "linear-gradient(transparent, #fff 30%, #fff 70%, transparent)", boxShadow: "0 0 40px 8px rgba(255,255,255,.6)", opacity: 0.9 }} />)}
    {s > 0.33 && r > 1 && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, #000 ${r * 0.72}px, #fff ${r}px, #fff ${r * 1.25}px, rgba(255,255,255,.42) ${r * 1.7}px, rgba(255,255,255,.12) ${r * 3}px, transparent ${r * 5}px)` }} />}</>;
};

/* ===== Hình chèn ===== */
export type Chen = { luc: number; den: number; tep: string; anh?: boolean; kieu?: "toan" | "dai_tren" | "o_tren" | "the" | "sticker"; vao?: "cat" | "hoa" | "truot_len" | "truot_phai" | "truot_trai" | "bat"; ra?: "cat" | "hoa" | "truot_xuong" | "truot_trai"; z0?: number; z1?: number; x?: number; y?: number; rong?: number; cao?: number; bo?: number; vien?: boolean; nhan?: string[]; xoay?: number; toc_do?: number; cat_x?: number; cat_y?: number; duoi?: boolean };
export const HinhChen: React.FC<{ c: Chen; t: number }> = ({ c, t }) => {
  const kieu = c.kieu ?? "toan", vao = c.vao ?? (kieu === "toan" ? "hoa" : "bat"), raK = c.ra ?? (kieu === "toan" ? "hoa" : "hoa"), v = tu01(t, c.luc, c.luc + (vao === "hoa" ? 0.3 : 0.4), vao === "bat" ? nay : ra), r = tu01(t, c.den - 0.3, c.den, Easing.in(Easing.quad));
  const z = interpolate(t, [c.luc, c.den], [c.z0 ?? 1, c.z1 ?? c.z0 ?? 1], cl), dich = vao === "truot_len" ? [0, 1 - v] : vao === "truot_phai" ? [v - 1, 0] : vao === "truot_trai" ? [1 - v, 0] : [0, 0];
  const mo = (vao === "hoa" ? v : vao === "cat" ? 1 : tu01(t, c.luc, c.luc + 0.08)) * (raK === "hoa" ? 1 - r : 1), dr = raK === "truot_xuong" ? [0, r] : raK === "truot_trai" ? [-r, 0] : [0, 0];
  const st: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", objectPosition: `${(c.cat_x ?? 0.5) * 100}% ${(c.cat_y ?? 0.5) * 100}%`, transform: `scale(${z})` };
  const noi = c.anh ? <Img src={staticFile(c.tep)} style={{ ...st, objectFit: kieu === "sticker" ? "contain" : "cover" }} /> : <Sequence from={Math.round(c.luc * 30)} layout="none"><OffthreadVideo src={staticFile(c.tep)} muted style={st} /></Sequence>;
  const nhan = c.nhan && <div style={{ position: "absolute", left: 0, right: 0, bottom: kieu === "the" ? 14 : kieu === "dai_tren" ? 42 : 12, display: "flex", justifyContent: "space-around", fontFamily: "Nhan", fontWeight: 500, fontSize: 56, color: "#fff", filter: BONG }}>{c.nhan.map((n, i) => <span key={i}>{n}</span>)}</div>;
  if (kieu === "toan") return <AbsoluteFill style={{ overflow: "hidden", opacity: mo, transform: `translate(${(dich[0] + dr[0]) * 100}%, ${(dich[1] + dr[1]) * 100}%)` }}>{noi}{nhan}</AbsoluteFill>;
  if (kieu === "dai_tren") return <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: c.cao ?? 560, opacity: mo }}><div style={{ ...FULL, overflow: "hidden", WebkitMaskImage: "linear-gradient(#000 78%, transparent)" }}>{noi}</div>{nhan}</div>;
  const w = c.rong ?? (kieu === "o_tren" ? 760 : kieu === "sticker" ? 330 : 661), h = c.cao ?? (kieu === "o_tren" ? 500 : kieu === "sticker" ? 330 : 440), x = (c.x ?? 0.5) * 1080, y = (c.y ?? (kieu === "o_tren" ? 0.19 : 0.63)) * 1920;
  return <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: mo, transform: `translate(${(dich[0] + dr[0]) * 1080}px, ${(dich[1] + dr[1]) * 1200}px) rotate(${c.xoay ?? 0}deg) scale(${vao === "bat" ? 0.35 + 0.65 * v : 1})` }}>
    <div style={{ ...FULL, overflow: "hidden", borderRadius: kieu === "sticker" ? 0 : c.bo ?? 44, border: c.vien ? "8px solid #fff" : undefined, boxShadow: kieu === "sticker" ? undefined : "0 10px 34px rgba(0,0,0,.35)", filter: kieu === "sticker" ? BONG : undefined }}>{noi}</div>{nhan}
  </div>;
};

/* Người dẫn tách nền, thu nhỏ về góc, viền trắng như dán giấy */
export type Nguoi = { luc: number; den: number; tep: string; ti_le?: number; x?: number; y?: number; vien?: boolean };
export const NguoiTach: React.FC<{ n: Nguoi; t: number }> = ({ n, t }) => {
  const v = tu01(t, n.luc, n.luc + 0.45, Easing.inOut(Easing.cubic)) * (1 - tu01(t, n.den - 0.45, n.den, Easing.inOut(Easing.cubic))), s = 1 + ((n.ti_le ?? 0.5) - 1) * v, vien = n.vien === false ? "" : [[5, 0], [-5, 0], [0, 5], [0, -5]].map(([a, b]) => `drop-shadow(${a * v}px ${b * v}px 0 #fff)`).join(" ");
  return <AbsoluteFill style={{ transform: `translate(${((n.x ?? 0.25) - 0.5) * 1080 * v}px, ${((n.y ?? 0.75) - 0.5) * 1920 * v}px) scale(${s})`, filter: vien || undefined }}><Sequence from={Math.round(n.luc * 30)} layout="none"><OffthreadVideo src={staticFile(n.tep)} transparent muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence></AbsoluteFill>;
};

/* Lưới cặp trước/sau: nền mờ, các thẻ bật vào so le 0,07 giây */
export const Luoi: React.FC<{ t: number; l: { luc: number; den: number; anh: string[]; cot?: number; nhan?: string[] } }> = ({ t, l }) => {
  const cot = l.cot ?? 2, hang = Math.ceil(l.anh.length / cot), w = 1080 / cot - 60, h = Math.min(560, 1500 / hang - 40);
  return <>{l.anh.map((a, i) => { const v = tu01(t, l.luc + i * 0.07, l.luc + i * 0.07 + 0.35, nay), r = tu01(t, l.den - 0.35 + (l.anh.length - i) * 0.03, l.den, Easing.in(Easing.quad)), c = i % cot, k = Math.floor(i / cot); return <div key={i} style={{ position: "absolute", left: 40 + c * (w + 40), top: 960 - (hang * (h + 40)) / 2 + k * (h + 40) + 20, width: w, height: h, borderRadius: 40, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,.4)", opacity: v ? 1 - r : 0, transform: `translateX(${(c < cot / 2 ? -1 : 1) * (1 - v) * 500}px) scale(${1 - r * 0.3})` }}><Img src={staticFile(a)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>; })}</>;
};

/* Thẻ tên khách: vòng xanh, thanh trắng, thanh nhỏ xanh nhạt; ký tự hiện dần 1 giây */
export type TheTen = { luc: number; den: number; ten: string; phu?: string; y?: number; kieu?: "tron" | "mui_ten" };
export const TheTen: React.FC<{ n: TheTen; t: number }> = ({ n, t }) => {
  const a = tu01(t, n.luc, n.luc + 0.35, nay), b = tu01(t, n.luc + 0.3, n.luc + 0.8, ra), r = 1 - tu01(t, n.den - 0.5, n.den - 0.1, Easing.in(Easing.cubic)), rv = tu01(t, n.den - 0.15, n.den), go = (s: string, tu: number) => [...s].map((c, i) => <span key={i} style={{ whiteSpace: "pre", opacity: tu01(t, tu + (i / s.length) * 0.75, tu + (i / s.length) * 0.75 + 0.2) }}>{c}</span>), mt = n.kieu === "mui_ten", w = Math.min(b, r);
  const thanh = (dy: number, h: number, nen: string, mau: string, chu: string, co: number, tre: number, dai: number) => <div style={{ position: "absolute", left: 86, top: dy, height: h, background: nen, color: mau, fontFamily: "PhuDe", fontSize: co, whiteSpace: "nowrap", padding: "0 40px 0 78px", display: "flex", alignItems: "center", minWidth: dai, clipPath: mt ? `polygon(0 0, calc(${w * 100}% - 30px) 0, ${w * 100}% 50%, calc(${w * 100}% - 30px) 100%, 0 100%)` : `inset(0 ${(1 - w) * 100}% 0 0)` }}>{go(chu, n.luc + tre)}</div>;
  return <div style={{ position: "absolute", left: 40, top: `${(n.y ?? 0.77) * 100}%`, height: 170 }}>
    {thanh(18, 78, "#fff", "#17181c", n.ten, 46, 0.45, 560)}{n.phu && thanh(100, 54, mt ? "linear-gradient(90deg,#ff7aa8,#ffb27a)" : "#6FA8F5", "#fff", n.phu, 31, 0.6, 480)}
    <div style={{ position: "absolute", left: 0, top: 0, width: 150, height: 150, borderRadius: "50%", background: "#fff", border: `15px solid ${mt ? "#ff8f9f" : "#1E6FEA"}`, boxSizing: "border-box", transform: `scale(${a * (1 - rv)})` }} />
  </div>;
};
