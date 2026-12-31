/* Xuất MP4 trong trình duyệt: hình do @remotion/web-renderer dựng từ đúng bộ dựng hình của app, tiếng trộn bằng Web Audio, ghép bằng Mediabunny. */
import { renderMediaOnWeb, renderStillOnWeb } from "@remotion/web-renderer";
import { AudioBufferSource, BlobSource, BufferTarget, EncodedPacketSink, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output, ALL_FORMATS, canEncodeAudio } from "mediabunny";
import React from "react";
import { Sequence, useCurrentFrame } from "remotion";
import { TuEdit } from "../../dung_hinh/index";
import { DUNG, FPS } from "./phim";

const Boc: React.FC<any> = (p) => { const f = useCurrentFrame(); return p.soat ? <Sequence from={f - Math.round(p.soat[Math.min(f, p.soat.length - 1)] * FPS)} durationInFrames={1e6}><TuEdit {...p} /></Sequence> : <TuEdit {...p} />; };
const canh = (dai: number, id = "TuEdit") => ({ component: Boc as any, durationInFrames: Math.max(1, dai), fps: FPS, width: 1080, height: 1920, id, calculateMetadata: null });
const theo = (dung: AbortController) => { const id = setInterval(() => DUNG.v && dung.abort(), 200); return () => clearInterval(id); };

export async function dungHinh(goc: string, props: any, nhap: boolean, bao: (p: number) => void): Promise<Blob> {
  (window as any).remotion_staticBase = goc; const ac = new AbortController(), thoi = theo(ac);
  try {
    const r = await renderMediaOnWeb({ composition: canh(Math.round(props.tong * FPS)) as any, inputProps: props, muted: true, container: "mp4", videoCodec: "h264", videoBitrate: nhap ? 3e6 : 1.2e7, scale: nhap ? 0.5 : 1, signal: ac.signal, logLevel: "error", hardwareAcceleration: "no-preference", delayRenderTimeoutInMilliseconds: 60000, onProgress: (p) => bao(p.progress), licenseKey: "free-license" } as any);
    return await r.getBlob();
  } finally { thoi(); }
}
export async function dungAnh(goc: string, props: any, giay: number[], bao: (p: number) => void): Promise<{ khung: number; b: Blob }[]> {
  (window as any).remotion_staticBase = goc; const ra = [];
  for (const [i, t] of giay.entries()) { if (DUNG.v) throw Error("Đã dừng theo yêu cầu"); const r: any = await renderStillOnWeb({ composition: canh(Math.round(props.tong * FPS), "Soat") as any, inputProps: props, frame: Math.round(t * FPS), scale: 0.4, logLevel: "error", licenseKey: "free-license" } as any); ra.push({ khung: Math.round(t * FPS), b: r.blob ? await (typeof r.blob === "function" ? r.blob({ format: "jpeg", quality: 0.85 }) : r.blob) : await r.getBlob?.() }); bao((i + 1) / giay.length); }
  return ra;
}

/* ===== Trộn tiếng, cùng công thức với dung.py ===== */
const nap = async (u: string) => { const r = await fetch(u); if (!r.ok) throw Error("Không tải được âm thanh"); return new OfflineAudioContext(2, 1, 48000).decodeAudioData(await r.arrayBuffer()); };
const rms = (x: Float32Array, loc: (i: number) => boolean = () => true) => { let s = 0, n = 0; for (let i = 0; i < x.length; i++) if (loc(i)) { s += x[i] * x[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };

/* Độ to theo ITU-R BS.1770, có hai cổng chặn */
export async function doLufs(b: AudioBuffer) {
  const ac = new OfflineAudioContext(b.numberOfChannels, b.length, b.sampleRate), s = ac.createBufferSource(), k = ac.createBiquadFilter(), h = ac.createBiquadFilter(); s.buffer = b; k.type = "highshelf"; k.frequency.value = 1500; k.gain.value = 4; h.type = "highpass"; h.frequency.value = 38; h.Q.value = -6; s.connect(k).connect(h).connect(ac.destination); s.start();
  const y = await ac.startRendering(), n = Math.round(b.sampleRate * 0.4), q: number[] = []; for (let a = 0; a + n <= y.length; a += n >> 2) { let e = 0; for (let c = 0; c < y.numberOfChannels; c++) { const x = y.getChannelData(c); let t = 0; for (let i = a; i < a + n; i++) t += x[i] * x[i]; e += t / n; } q.push(e); }
  const L = (e: number) => -0.691 + 10 * Math.log10(Math.max(1e-12, e)), tb = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), g1 = q.filter((e) => L(e) > -70); if (!g1.length) return -70; const ng = L(tb(g1)) - 10; return L(tb(g1.filter((e) => L(e) > ng)));
}
export async function tronTieng(K: any, moc: any, giong: AudioBuffer, bao: (p: number) => void) {
  const SR = 48000, tong = moc.tong, n = Math.round(tong * SR), g = giong.getChannelData(0), o = Math.round(SR / 100), e = new Float32Array(Math.ceil(n / o)); for (let i = 0; i < e.length; i++) { let s = 0; for (let j = i * o; j < Math.min(n, (i + 1) * o); j++) s += (g[j] ?? 0) ** 2; e[i] = Math.sqrt(s / o); }
  const ac = new OfflineAudioContext(2, n, SR), ra = ac.createGain(), nen = new Float32Array(e.length), ha = new Float32Array(e.length); let v = 0, u = 0;
  for (let i = 0; i < e.length; i++) { u += (e[i] - u) * 0.45; nen[i] = Math.min(1, Math.pow(Math.max(1e-4, u) / 0.09, -0.4)) * 1.25; } for (let i = 0; i < e.length; i++) { v += ((e[Math.min(e.length - 1, i + 8)] > 0.03 ? 1 : 0) - v) * 0.09; ha[i] = 1 - 0.37 * Math.min(1, v * 1.5); }
  let q = 0, d = 0; e.forEach((x, i) => { if (x > 0.03) { q += (x * nen[i]) ** 2; d++; } }); const muc = d ? Math.sqrt(q / d) : 0.1; ra.connect(ac.destination);
  if (d) { const s = ac.createBufferSource(), k = ac.createGain(); s.buffer = giong; k.gain.setValueCurveAtTime(nen, 0, tong); s.connect(k).connect(ra); s.start(); }
  for (const m of K.nhac ?? []) {
    const b = await nap(`/am/nhac/${encodeURIComponent(m.file)}.mp3`), a = moc(m.luc), k = Math.min(tong, moc(m.den)); if (k - a < 0.05) continue; const bo = m.bo_dau ?? 0, s = ac.createBufferSource(), w = ac.createGain(), h = muc * 10 ** ((m.db ?? -14) / 20) / Math.max(1e-5, rms(b.getChannelData(0))), N = Math.max(2, Math.ceil((k - a) * 50)), c = new Float32Array(N), vao = m.vao ?? 0.3, r = m.ra ?? 0.8;
    for (let i = 0; i < N; i++) { const x = a + ((k - a) * i) / (N - 1); c[i] = h * ha[Math.min(ha.length - 1, Math.floor(x * 100))] * Math.min(1, Math.max(0, (x - a) / Math.max(0.01, vao))) * Math.min(1, Math.max(0, (k - x) / Math.max(0.01, r))); }
    s.buffer = b; s.loop = b.duration - bo < k - a; s.loopStart = bo; s.loopEnd = b.duration; w.gain.setValueCurveAtTime(c, a, k - a); s.connect(w).connect(ra); s.start(a, bo); s.stop(k);
  }
  for (const x of K.sfx ?? []) {
    const b = await nap(`/am/sfx/${encodeURIComponent(x.ten)}.mp3`).catch(() => null); if (!b) continue; const c = b.getChannelData(0); let dinh = 1e-5, k = 0; for (const y of c) dinh = Math.max(dinh, Math.abs(y)); while (k < c.length && Math.abs(c[k]) <= 0.02 * dinh) k++;
    const a = Math.max(0, moc(x.luc) - (x.som ?? 0)), s = ac.createBufferSource(), w = ac.createGain(), l = Math.min(b.duration - k / b.sampleRate, x.dai ?? 99); if (a >= tong || l <= 0) continue; w.gain.value = (muc * 3.2 * 10 ** ((x.db ?? -7) / 20)) / dinh; s.buffer = b; s.connect(w).connect(ra); s.start(a, k / b.sampleRate, l);
  }
  bao(0.5); const tho = await ac.startRendering(), do_ = await doLufs(tho), dich = K.lufs ?? -10, ac2 = new OfflineAudioContext(2, n, SR), s = ac2.createBufferSource(), k = ac2.createGain(), nn = ac2.createDynamicsCompressor(); s.buffer = tho; k.gain.value = do_ > -69 ? 10 ** ((dich - do_) / 20) : 1; nn.threshold.value = -3; nn.knee.value = 0; nn.ratio.value = 20; nn.attack.value = 0.003; nn.release.value = 0.06; s.connect(k).connect(nn).connect(ac2.destination); s.start();
  const xong = await ac2.startRendering(), l1 = await doLufs(xong), bu = do_ > -69 ? 10 ** ((dich - l1) / 20) : 1; for (let c = 0; c < 2; c++) { const x = xong.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = Math.max(-0.89, Math.min(0.89, x[i] * bu)); } bao(1); return xong;
}

export async function ghepTieng(hinh: Blob, tieng: AudioBuffer): Promise<Blob> {
  const vao = new Input({ source: new BlobSource(hinh), formats: ALL_FORMATS }), tr = (await vao.getPrimaryVideoTrack())!, ra = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() }), v = new EncodedVideoPacketSource("avc");
  if (!(await canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000 } as any))) { const { registerAacEncoder } = await import("@mediabunny/aac-encoder"); registerAacEncoder(); }
  const a = new AudioBufferSource({ codec: "aac", bitrate: 192000 }); ra.addVideoTrack(v, { frameRate: FPS }); ra.addAudioTrack(a); await ra.start(); const cau = (await tr.getDecoderConfig())!; let dau = true;
  const p = (async () => { for await (const g of new EncodedPacketSink(tr).packets()) { await v.add(g, dau ? { decoderConfig: cau } : undefined); dau = false; } v.close(); })();
  await a.add(tieng); a.close(); await p; await ra.finalize(); return new Blob([(ra.target as BufferTarget).buffer!], { type: "video/mp4" });
}
