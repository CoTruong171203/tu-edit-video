import React from "react";
import { AbsoluteFill, Composition, continueRender, delayRender, Sequence, Img, interpolate, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BONG, Chu, ChuNhan, cl, Kieu, PhuDe, ra, tu01 } from "./chu";
import { BocQuat, Chen, Chuyen, DAI_CT, HinhChen, HoDen, LopChuyen, Luoi, Nguoi, NguoiTach, TheTen } from "./canh";

/* Mọi mốc là giây trên video thành phẩm; dung.py đã đổi sẵn từ mốc clip gốc. */
type Doan = { luc: number; khung: number; z0?: number; z1?: number; x?: number; y?: number; x1?: number; y1?: number };
type Phong = { luc: number; den: number; z: number; x?: number; y?: number; vao?: number; ra?: number };
type Lop = { kieu: "toi" | "mo" | "luoi" | "khoanh" | "tron_gach" | "nhan_vung" | "rung" | "net_dan" | "sang_dan"; luc: number; den: number; do_dam?: number; anh?: string[]; cot?: number; x?: number; y?: number; rong?: number; cao?: number; chu?: string };
type P = { tong: number; doan: Doan[]; chen: Chen[]; chu: Chu[]; phu_de: { luc: number; den: number; chu: string; y?: number; kieu?: Kieu }[]; phu_de_y: number; phu_de_kieu: Kieu; vien_phu_de?: boolean; phong: Phong[]; lop: Lop[]; chuyen: Chuyen[]; nguoi: Nguoi[]; the_ten: any[]; ket: "ho_den" | "mo_den" | "cat"; logo_mau: "den" | "trang" | "khong"; logo_doi?: [number, number][] };

const useFont = () => {
  const [h] = React.useState(() => delayRender("font"));
  React.useEffect(() => {
    Promise.all(["Nghieng", "Dung", "Viet", "PhuDe", "Nhan", "Manh", "Mont", "Inter"].map((n) => new FontFace(n, `url(${staticFile(n + ".ttf")})`, n === "Nhan" ? { weight: "300 700" } : n === "Manh" ? { weight: "400 700" } : n === "Mont" || n === "Inter" ? { weight: "100 900" } : {}).load().then((f) => (document.fonts as any).add(f), () => {}))).then(() => continueRender(h));
  }, [h]);
};

/* Font riêng của một dự án (video do bot làm), tên tệp nằm ngay trong khối chữ */
const useFontRieng = (chu: Chu[]) => {
  const k = [...new Set(chu.flatMap((c) => c.dong.flatMap((d) => [d, ...(d.doan ?? [])])).map((m) => m.font).filter(Boolean))].join();
  const [h] = React.useState(() => delayRender("font riêng"));
  React.useEffect(() => { Promise.all((k ? k.split(",") : []).map((n) => new FontFace(n, `url(${staticFile(n + ".ttf")})`, { weight: "100 900" }).load().then((f) => (document.fonts as any).add(f), () => {}))).then(() => continueRender(h)); }, [h, k]);
};

const VeKhoanh: React.FC<{ l: Lop; t: number }> = ({ l, t }) => {
  const p = tu01(t, l.luc, l.luc + 0.45, ra), w = l.rong ?? 220, h = l.cao ?? 150, x = (l.x ?? 0.5) * 1080 - w / 2, y = (l.y ?? 0.2) * 1920 - h / 2, o = 1 - tu01(t, l.den - 0.15, l.den);
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "visible", opacity: o, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.4))", transform: l.kieu === "tron_gach" ? `rotate(${(t - l.luc) * 25}deg)` : undefined }}>
    {l.kieu === "khoanh" ? <path d="M58 4 C 20 0, 0 26, 3 54 C 6 88, 44 100, 70 93 C 98 85, 104 48, 90 24 C 80 8, 58 4, 40 9" fill="none" stroke="#E5141E" strokeWidth={4.5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      : <circle cx={50} cy={50} r={48} fill="none" stroke="#fff" strokeWidth={6} vectorEffect="non-scaling-stroke" strokeDasharray="22 16" strokeLinecap="round" opacity={p} />}
  </svg>;
};

export const TuEdit: React.FC<P> = (p) => {
  useFont();
  useFontRieng(p.chu);
  const { fps } = useVideoConfig(), t = useCurrentFrame() / fps, trong = (x: { luc: number; den: number }) => t >= x.luc - 1e-3 && t < x.den - 1e-3;
  const khungTai = (t: number): React.CSSProperties => {
  const d = [...p.doan].reverse().find((x) => t >= x.luc - 1e-3) ?? p.doan[0];
  const q = tu01(t, d.luc, d.luc + d.khung / 30), tron = q * q * (3 - 2 * q);
  let z = interpolate(q, [0, 1], [d.z0 ?? 1, d.z1 ?? d.z0 ?? 1]), x = d.x ?? 0.5, y = d.y ?? 0.36;
  if (d.x1 != null) x += (d.x1 - x) * tron;      // lia máy ngang, dọc
  if (d.y1 != null) y += (d.y1 - y) * tron;
  for (const k of p.phong) {
    const v = tu01(t, k.luc, k.luc + (k.vao ?? 0.2), ra) * (1 - tu01(t, k.den - (k.ra ?? 0.03), k.den));
    if (v > 0) { z += (k.z - z) * v; x += ((k.x ?? 0.5) - x) * v; y += ((k.y ?? 0.3) - y) * v; }
  }
  return { transform: `scale(${z})`, transformOrigin: `${x * 100}% ${y * 100}%` };
  };
  const mo = Math.max(0, ...p.lop.filter((l) => l.kieu === "mo" && trong(l)).map((l) => Math.min(tu01(t, l.luc, l.luc + 0.3), 1 - tu01(t, l.den - 0.3, l.den)) * (l.do_dam ?? 22)));
  const net = p.lop.find((l) => l.kieu === "net_dan" && trong(l)), nhoe = net ? 26 * (1 - tu01(t, net.luc, net.den)) : 0;      // nét dần đầu cảnh, như chỉnh tiêu cự
  const rung = p.lop.find((l) => l.kieu === "rung" && trong(l)), rx = rung ? Math.sin(t * 95) * 9 * (1 - tu01(t, rung.luc, rung.den)) : 0;
  const bien: React.CSSProperties = { ...khungTai(t), scale: nhoe > 0.3 ? `${1 + nhoe * 0.004}` : undefined, translate: `${rx}px 0`, filter: mo > 0.3 ? `blur(${mo}px) brightness(.92)` : nhoe > 0.3 ? `blur(${nhoe}px)` : undefined };
  const nen = <AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile("nen.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover", ...bien }} /></AbsoluteFill>;
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
    <BocQuat t={t} ds={p.chuyen} bien={bien}>{nen}</BocQuat>
    {p.chen.filter(trong).filter((c) => (c.kieu ?? "toan") === "toan").map((c, i) => <HinhChen key={c.tep + i} c={c} t={t} />)}
    {p.nguoi.filter(trong).map((n, i) => <NguoiTach key={i} n={n} t={t} />)}
    {p.chuyen.map((c, i) => Math.abs(t - c.luc) < 1.4 ? <LopChuyen key={i} t={t} c={c} bien={khungTai(c.luc - 1 / 30)} /> : null)}
    {p.lop.filter(trong).map((l, i) => l.kieu === "sang_dan" ? <AbsoluteFill key={i} style={{ background: "#000", opacity: 0.62 * (1 - tu01(t, l.luc, l.den)) }} /> : l.kieu === "toi" ? <AbsoluteFill key={i} style={{ background: "#0d0906", opacity: Math.min(tu01(t, l.luc, l.luc + 0.3), 1 - tu01(t, l.den - 0.3, l.den)) * (l.do_dam ?? 0.5) }} /> : l.kieu === "luoi" ? <Luoi key={i} t={t} l={l as any} /> : l.kieu === "nhan_vung" ? <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 235, textAlign: "center", fontFamily: "Dung", fontSize: 82, color: "#fff", filter: BONG, transform: `translateY(${(tu01(t, l.luc, l.luc + 0.4, ra) - 1) * 330}px)`, opacity: 1 - tu01(t, l.den - 0.2, l.den) }}>{l.chu}</div> : null)}
    {p.chen.filter(trong).filter((c) => (c.kieu ?? "toan") !== "toan").map((c, i) => <HinhChen key={c.tep + i} c={c} t={t} />)}
    {p.lop.filter(trong).filter((l) => l.kieu === "khoanh" || l.kieu === "tron_gach").map((l, i) => <VeKhoanh key={i} l={l} t={t} />)}
    {p.phu_de.filter(trong).map((c, i) => <PhuDe key={i} chu={c.chu} y={c.y ?? p.phu_de_y} kieu={c.kieu ?? p.phu_de_kieu} vien={p.vien_phu_de} />)}
    {p.the_ten.filter(trong).map((n, i) => <TheTen key={i} n={n} t={t} />)}
    {p.chu.filter(trong).map((c, i) => <ChuNhan key={i} c={c} t={t} />)}
    {p.logo_mau !== "khong" && <Img src={staticFile("logo.png")} style={{ position: "absolute", top: 99, left: "50%", width: 282, transform: "translateX(-50%)", filter: (p.logo_mau === "den") !== (p.logo_doi ?? []).some(([a, b]) => t >= a && t < b) ? "brightness(0)" : "drop-shadow(0 2px 6px rgba(0,0,0,.45))" }} />}
    {p.ket === "ho_den" && <HoDen t={t} tong={p.tong} />}
    {p.ket === "mo_den" && <AbsoluteFill style={{ background: "#000", opacity: tu01(t, p.tong - 0.6, p.tong - 0.05) }} />}
  </AbsoluteFill>;
};

/* Ảnh soát: mỗi khung của bản render là một mốc giây trong danh sách, nên chỉ vẽ đúng số khung cần xem */
const Boc: React.FC<P & { soat?: number[] }> = (p) => { const f = useCurrentFrame(); return p.soat?.length ? <Sequence from={f - Math.round(p.soat[Math.min(f, p.soat.length - 1)] * 30)} durationInFrames={1e6}><TuEdit {...p} /></Sequence> : <TuEdit {...p} />; };

const MAC = { tong: 10, doan: [], chen: [], chu: [], phu_de: [], phu_de_y: 0.7515, phu_de_kieu: "phu_de", phong: [], lop: [], chuyen: [], nguoi: [], the_ten: [], ket: "ho_den", logo_mau: "den" };
registerRoot(() => <Composition id="TuEdit" component={Boc as any} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={MAC as any} calculateMetadata={({ props }: any) => ({ durationInFrames: props.soat?.length ?? Math.round(props.tong * 30) })} />);
void DAI_CT; void cl;
