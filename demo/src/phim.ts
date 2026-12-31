/* Đọc, cắt và nối clip ngay trong trình duyệt bằng Mediabunny (WebCodecs). Không clip nào rời khỏi máy người dùng. */
import { ALL_FORMATS, AudioBufferSink, BlobSource, BufferTarget, EncodedPacket, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output, VideoSampleSink } from "mediabunny";
import { BoMau, docMau } from "./mau";

export const FPS = 30, SR_XEM = 24000, MAU_GOC = "curves=all='0/0.03 0.05/0.083 0.15/0.205 0.3/0.41 0.45/0.58 0.6/0.735 0.75/0.86 0.9/0.957 1/1',eq=saturation=1.05,unsharp=5:5:0.3";
export type Phim = { dau: Input; hinh: any; tieng: any; dai: number; w: number; h: number; coTieng: boolean };
const DANG_MO = new Map<Blob, Promise<Phim>>();

export function moPhim(b: Blob): Promise<Phim> {
  let p = DANG_MO.get(b);
  if (!p) {
    p = (async () => {
      const dau = new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
      let hinh: any; try { hinh = await dau.getPrimaryVideoTrack(); } catch { throw Error("Không đọc được tệp này. Hãy dùng video MP4, MOV hoặc WebM."); }
      if (!hinh) throw Error("Tệp này không có hình.");
      if (!(await hinh.canDecode())) throw Error(`Trình duyệt này không giải mã được video ${String((await hinh.getCodec?.()) ?? hinh.codec ?? "").toUpperCase()}. Hãy mở bằng Chrome hoặc Edge bản mới, hoặc quay ở chế độ tương thích nhất (H.264).`);
      const t = await dau.getPrimaryAudioTrack().catch(() => null), nghe = !!t && (await t.canDecode().catch(() => false));
      const w = (await hinh.getDisplayWidth?.()) ?? hinh.displayWidth, h = (await hinh.getDisplayHeight?.()) ?? hinh.displayHeight;
      return { dau, hinh, tieng: nghe ? t : null, dai: await hinh.computeDuration(), w, h, coTieng: nghe };
    })();
    DANG_MO.set(b, p); p.catch(() => DANG_MO.delete(b));
  }
  return p;
}

/* Vẽ một khung hình lấp đầy khung đích, cắt phần thừa ở giữa */
const phu = (x: any, s: any, w: number, h: number) => { const a = s.displayWidth, b = s.displayHeight, k = Math.max(w / a, h / b); s.draw(x, (w - a * k) / 2, (h - b * k) / 2, a * k, b * k); };
const jpg = (c: OffscreenCanvas, q = 0.82) => c.convertToBlob({ type: "image/jpeg", quality: q });

export async function anhNho(b: Blob, t: number, rong: number) {
  const f = await moPhim(b), s = await new VideoSampleSink(f.hinh).getSample(Math.min(Math.max(0, t) + (await f.hinh.getFirstTimestamp()), Math.max(0, f.dai - 0.05)));
  if (!s) throw Error("Không lấy được hình");
  const c = new OffscreenCanvas(rong, Math.round((rong * f.h) / f.w)); s.draw(c.getContext("2d")!, 0, 0, c.width, c.height); s.close(); return jpg(c);
}

/* Các khung thưa, cỡ nhỏ, để app xem nội dung clip */
export async function* khungThua(b: Blob, moiGiay: number, w: number, h: number) {
  const f = await moPhim(b), c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true })!, n = Math.max(1, Math.floor(f.dai * moiGiay)), t = Array.from({ length: n }, (_, i) => i / moiGiay + 0.02); let i = 0;
  for await (const s of new VideoSampleSink(f.hinh).samplesAtTimestamps(t)) { const u = t[i++]; if (!s) continue; phu(x, s, w, h); s.close(); yield { t: u, d: x.getImageData(0, 0, w, h).data }; }
}

export type Manh = { goi: { data: Uint8Array; key: boolean }[]; cau: any; nho: OffscreenCanvas[]; chuKy: string };
export const DUNG = { v: false };      // người dùng bấm Dừng
const kiem = () => { if (DUNG.v) throw Error("Đã dừng theo yêu cầu"); };
const BO: Record<string, BoMau> = {};

/* Cắt một đoạn ra khung dọc 9:16, lên màu, nén sẵn. Đoạn nào không đổi thì dùng lại, nên sửa một chỗ chỉ phải cắt lại chỗ đó. */
export async function catDoan(b: Blob, tu: number, khung: number, mau: string, w: number, h: number, toc = 1, bao: (p: number) => void = () => {}): Promise<Manh> {
  const f = await moPhim(b), goc = await f.hinh.getFirstTimestamp(), buoc = docMau(mau), bo = (BO[w] ??= new BoMau(w, h)), c = new OffscreenCanvas(w, h), x = c.getContext("2d", { alpha: false })!, nho: OffscreenCanvas[] = [], goi: Manh["goi"] = [];
  x.imageSmoothingQuality = "high"; let cau: any = null, loi: any = null;
  const lon = w > 700, may = new VideoEncoder({ output: (g, m) => { const d = new Uint8Array(g.byteLength); g.copyTo(d); goi.push({ data: d, key: g.type === "key" }); if (m?.decoderConfig) cau ??= m.decoderConfig; }, error: (e) => (loi = e) });
  may.configure({ codec: lon ? "avc1.420028" : "avc1.42001f", width: w, height: h, framerate: FPS, bitrate: lon ? 2.2e7 : 3e6, avc: { format: "avc" }, latencyMode: "realtime", bitrateMode: "variable" });
  const ts = Array.from({ length: khung }, (_, i) => Math.min(goc + tu + (i / FPS) * toc + 0.002, goc + f.dai - 0.02)); let i = 0, co = false;
  try {
    for await (const s of new VideoSampleSink(f.hinh).samplesAtTimestamps(ts)) {
      kiem(); if (loi) throw loi;
      if (s) { phu(x, s, w, h); s.close(); co = true; } else if (!co) { x.fillStyle = "#000"; x.fillRect(0, 0, w, h); }
      const r = bo.ap(c, buoc), v = new VideoFrame(r as any, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) }); may.encode(v, { keyFrame: i % 10 === 0 }); v.close();
      if (i % 5 === 0) { const t = new OffscreenCanvas(36, 64); t.getContext("2d")!.drawImage(r, 0, 0, 36, 64); nho.push(t); }
      i++; if (i % 15 === 0) bao(i / khung); while (may.encodeQueueSize > 12) await new Promise((q) => setTimeout(q, 2));
    }
    await may.flush(); if (loi) throw loi;
  } finally { if (may.state !== "closed") may.close(); }
  return { goi, cau, nho, chuKy: cau?.description ? [...new Uint8Array(cau.description.buffer ?? cau.description)].join() : "" };
}

export async function noiManh(ds: Manh[]): Promise<Blob> {
  const o = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() }), v = new EncodedVideoPacketSource("avc"); o.addVideoTrack(v, { frameRate: FPS }); await o.start(); let k = 0;
  for (const m of ds) for (const g of m.goi) { await v.add(new EncodedPacket(g.data, g.key ? "key" : "delta", k / FPS, 1 / FPS), k ? undefined : { decoderConfig: m.cau }); k++; }
  await o.finalize(); return new Blob([(o.target as BufferTarget).buffer!], { type: "video/mp4" });
}

export async function daiHinh(ds: { m: Manh; luc: number; khung: number }[], tong: number) {
  const n = Math.max(1, Math.min(1800, Math.ceil(tong * 2))), c = new OffscreenCanvas(36 * n, 64), x = c.getContext("2d", { alpha: false })!;
  for (let i = 0; i < n; i++) { const t = Math.min(i / 2 + 0.25, tong - 0.02), d = ds.findLast((q) => q.luc <= t + 1e-3) ?? ds[0], a = d.m.nho[Math.min(d.m.nho.length - 1, Math.max(0, Math.round(((t - d.luc) * FPS) / 5)))]; if (a) x.drawImage(a, i * 36, 0); }
  return jpg(c, 0.8);
}

/* ===== Tiếng ===== */
export async function tiengDoan(b: Blob, tu: number, den: number): Promise<AudioBuffer | null> {
  const f = await moPhim(b); if (!f.tieng) return null;
  const goc = await f.hinh.getFirstTimestamp(); let ra: AudioBuffer | null = null, sr = 0;
  for await (const { buffer: q, timestamp: t } of new AudioBufferSink(f.tieng).buffers(goc + tu, goc + den)) {
    if (!ra) { sr = q.sampleRate; ra = new AudioBuffer({ numberOfChannels: 1, sampleRate: sr, length: Math.max(1, Math.round((den - tu) * sr)) }); }
    const o = ra.getChannelData(0), a = Math.round((t - goc - tu) * sr), n = q.numberOfChannels;
    for (let k = 0; k < n; k++) { const x = q.getChannelData(k); for (let i = Math.max(0, -a); i < x.length && a + i < o.length; i++) o[a + i] += x[i] / n; }
  }
  return ra;
}
const locGiong = (ac: BaseAudioContext) => { const ds = ([["highpass", 90, 0], ["peaking", 250, -2], ["peaking", 3500, 3]] as const).map(([t, f, g]) => { const n = ac.createBiquadFilter(); n.type = t; n.frequency.value = f; n.gain.value = g; n.Q.value = t === "highpass" ? 0.7 : 1; return n; }); ds[0].connect(ds[1]).connect(ds[2]); return [ds[0], ds[2]] as const; };

/* Độ to từng 20 ms, đã lọc như lúc xuất */
export async function doTo(b: Blob): Promise<Float32Array> {
  const f = await moPhim(b), n = Math.max(1, Math.floor(f.dai * 50)), ra = new Float32Array(n); if (!f.tieng) return ra;
  for (let a = 0; a < f.dai; a += 60) {      // từng phút một để clip dài không chiếm hết bộ nhớ
    kiem(); const d = Math.min(60, f.dai - a), x = await tiengDoan(b, a, a + d); if (!x) continue;
    const ac = new OfflineAudioContext(1, Math.max(1, Math.ceil(d * 16000)), 16000), s = ac.createBufferSource(), [vao, ra_] = locGiong(ac); s.buffer = x; s.connect(vao); ra_.connect(ac.destination); s.start(); const y = (await ac.startRendering()).getChannelData(0);
    for (let i = 0; i < d * 50 && a * 50 + i < n; i++) { let q = 0; for (let j = i * 320; j < (i + 1) * 320 && j < y.length; j++) q += y[j] * y[j]; ra[Math.round(a * 50) + i] = Math.sqrt(q / 320); }
  }
  return ra;
}
export const mucClip = (to: Float32Array) => { const s = [...to].sort((a, b) => a - b), n = s[Math.floor(s.length * 0.6)] ?? 0, q = s.filter((x) => x > n), r = Math.sqrt(q.reduce((a, x) => a + x * x, 0) / Math.max(1, q.length)); return q.length && r > 1e-4 ? Math.min(12, 0.12 / r) : 1; };

/* Ghép giọng của các đoạn: mỗi clip về cùng một mức, mép cắt mượt 12 ms */
export async function ghepGiong(ds: { b: Blob; tu: number; luc: number; khung: number; muc: number }[], tong: number, sr: number) {
  const ac = new OfflineAudioContext(1, Math.ceil(tong * sr) + Math.round(sr / 10), sr), [vao, ra] = locGiong(ac); ra.connect(ac.destination);
  for (const d of ds) {
    const dai = d.khung / FPS, x = await tiengDoan(d.b, d.tu, d.tu + dai); if (!x) continue;
    const s = ac.createBufferSource(), g = ac.createGain(), k = Math.min(0.012, dai / 2); s.buffer = x; g.gain.setValueAtTime(0, d.luc); g.gain.linearRampToValueAtTime(d.muc, d.luc + k); g.gain.setValueAtTime(d.muc, d.luc + dai - k); g.gain.linearRampToValueAtTime(0, d.luc + dai); s.connect(g).connect(vao); s.start(d.luc, 0, dai);
  }
  return ac.startRendering();
}
export function wav(b: AudioBuffer): Blob {
  const n = b.numberOfChannels, l = b.length, o = new DataView(new ArrayBuffer(44 + l * n * 2)), t = (p: number, s: string) => [...s].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0))), x = Array.from({ length: n }, (_, i) => b.getChannelData(i));
  t(0, "RIFF"); o.setUint32(4, 36 + l * n * 2, true); t(8, "WAVEfmt "); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, n, true); o.setUint32(24, b.sampleRate, true); o.setUint32(28, b.sampleRate * n * 2, true); o.setUint16(32, n * 2, true); o.setUint16(34, 16, true); t(36, "data"); o.setUint32(40, l * n * 2, true);
  for (let i = 0, p = 44; i < l; i++) for (let k = 0; k < n; k++, p += 2) o.setInt16(p, Math.max(-1, Math.min(1, x[k][i])) * 32767, true);
  return new Blob([o.buffer], { type: "audio/wav" });
}
