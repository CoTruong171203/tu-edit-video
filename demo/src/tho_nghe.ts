/* Nghe lời nói tiếng Việt ngay trong trình duyệt: PhoWhisper (VinAI) chạy bằng Transformers.js. Tiếng không gửi đi đâu; chỉ tải mô hình về một lần. */
import { pipeline } from "@huggingface/transformers";
let may: any = null;
onmessage = async ({ data }) => {
  try {
    if (!may) { const co: Record<string, [number, number]> = {}; may = await pipeline("automatic-speech-recognition", "huuquyet/PhoWhisper-base", { device: "wasm", dtype: { encoder_model: "quantized", decoder_model_merged: "quantized" }, progress_callback: (p: any) => { if (p.status === "progress" && p.total) { co[p.file] = [p.loaded, p.total]; const v = Object.values(co), t = Math.max(7.7e7, v.reduce((s, x) => s + x[1], 0)); postMessage({ tai: Math.min(1, v.reduce((s, x) => s + x[0], 0) / t) }); } } } as any); }
    const r = await may(data.x, { language: "vi", task: "transcribe", max_new_tokens: 120 }); postMessage({ chu: r.text });
  } catch (e: any) { postMessage({ loi: e?.message || String(e) }); }
};
