/* Chia tiếng nói thành từng câu, gửi cho thợ nghe, rồi rải chữ thành phụ đề ngắn theo đúng quãng có tiếng */
import { tiengDoan, DUNG } from "./phim";
import type { Loi, Soi } from "./lap";
// @ts-ignore
import TD from "../../tri_thuc/tu_dien.json";
/* Máy hay nghe nhầm vài từ ngành tóc: dùng chung bảng sửa với bản cài máy */
const SUA = Object.entries(TD.sua as Record<string, string>).sort((a, b) => b[0].length - a[0].length).map(([a, b]) => [new RegExp("(?<!\\p{L})" + a + "(?!\\p{L})", "giu"), b.toLowerCase()] as const);
let tho: Worker | null = null;
const gui = (x: Float32Array, bao: (p: number) => void) => new Promise<string>((ok, hong) => {
  tho ??= new Worker("/tho_nghe.js", { type: "module" }); const h = setInterval(() => { if (DUNG.v) { clearInterval(h); tho?.terminate(); tho = null; hong(Error("Đã dừng theo yêu cầu")); } }, 200);
  tho.onmessage = ({ data }) => { if ("tai" in data) return bao(data.tai); clearInterval(h); data.loi ? hong(Error(data.loi)) : ok(data.chu); }; tho.onerror = (e) => { clearInterval(h); tho = null; hong(Error(e.message || "Không mở được bộ nghe")); }; tho.postMessage({ x }, [x.buffer]);
});
export async function nghe(b: Blob, s: Soi, bao: (p: number, chu: string) => void): Promise<Loi[]> {
  const cau: [number, number][][] = []; for (const c of s.cau) { const k = cau.at(-1); if (k && c[0] - k.at(-1)![1] < 0.9 && c[1] - k[0][0] < 9) k.push(c); else cau.push([c]); }
  const ra: Loi[] = [];
  for (const [i, k] of cau.entries()) {
    const a = Math.max(0, k[0][0] - 0.15), z = Math.min(s.dai, k.at(-1)![1] + 0.2), q = await tiengDoan(b, a, z); if (!q) continue; const o = new OfflineAudioContext(1, Math.ceil((z - a) * 16000), 16000), n = o.createBufferSource(); n.buffer = q; n.connect(o.destination); n.start();
    let chu = (await gui((await o.startRendering()).getChannelData(0).slice(), (p) => bao(i / cau.length, `Tải bộ nghe tiếng Việt ${Math.round(p * 100)}%, chỉ một lần`))).trim(); for (const [a, b] of SUA) chu = chu.replace(a, b); bao((i + 1) / cau.length, "Nghe lời nói, làm phụ đề");
    const tu = chu.replace(/\s+/g, " ").split(" ").filter(Boolean); if (!tu.length || tu.length / Math.max(0.3, z - a) > 9 || /^(.+?)(\s\1){3,}/.test(chu)) continue;      // lặp vô nghĩa thì bỏ
    const noi = k.reduce((t, [x, y]) => t + y - x, 0), dai = tu.map((t) => t.length + 1.5), tong = dai.reduce((x, y) => x + y, 0), luc = (p: number) => { let t = p * noi; for (const [x, y] of k) { if (t <= y - x + 1e-6) return x + t; t -= y - x; } return k.at(-1)![1]; };
    const so = Math.max(1, Math.round(tu.length / 4)); let d = 0; for (let j = 0; j < so; j++) { const x = Math.round((j * tu.length) / so), y = Math.round(((j + 1) * tu.length) / so), w = dai.slice(x, y).reduce((p, r) => p + r, 0); if (y > x) ra.push({ luc: luc(d / tong), den: luc((d + w) / tong), chu: tu.slice(x, y).join(" ").replace(/[.,]+$/, "").toLowerCase() }); d += w; }
  }
  return ra;
}
