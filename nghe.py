"""Nghe lời nói của nhiều clip một lượt. python nghe.py <viec.json>  (viec = [{file, ra}])"""
import os
import re
import sys

from chung import CONG_CU, doc, doc_tieng, ghi, noi

CUDA = CONG_CU / "python" / "Lib" / "site-packages" / "torch" / "lib"
os.environ["PATH"] = f"{CUDA};{os.environ['PATH']}"
os.add_dll_directory(str(CUDA))
from faster_whisper import WhisperModel  # noqa: E402

# Nâng dải giọng và san đều âm lượng, vì nhiều clip thu rất nhỏ.
LOC = "highpass=f=100,treble=g=10:f=1800,dynaudnorm=f=250:g=9"
# Những câu Whisper hay bịa ra khi gặp đoạn lặng.
BIA = re.compile(r"subscribe|đăng ký kênh|ghiền mì gõ|la la school|amara\.org|không bỏ lỡ những video|cảm ơn các bạn đã (theo dõi|xem)", re.I)


def main():
    viec = doc(sys.argv[1])
    kho = str(CONG_CU / "cache" / "faster-whisper")
    ten = "large-v3-turbo"
    try:
        m = WhisperModel(ten, device="cuda", compute_type="int8_float16", download_root=kho, local_files_only=True)
    except Exception as e:
        print("Không dùng được card, chuyển sang CPU:", e)
        m = WhisperModel(ten, device="cpu", compute_type="int8", download_root=kho, local_files_only=True)
    for i, v in enumerate(viec):
        noi(i / len(viec), f"Nghe lời nói: {os.path.basename(v['file'])}")
        cau = []
        ds, info = m.transcribe(doc_tieng(v["file"], loc=LOC), language=v.get("tieng", "vi"), word_timestamps=True,
                                condition_on_previous_text=False, vad_filter=True,
                                vad_parameters={"min_silence_duration_ms": 350, "speech_pad_ms": 120})
        for s in ds:
            tu = [{"c": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 2)} for w in s.words]
            if tu and not BIA.search(s.text) and s.no_speech_prob < .85:
                cau.append({"s": tu[0]["s"], "e": tu[-1]["e"], "chu": s.text.strip(), "tu": tu})
        ghi(v["ra"], {"tieng": info.language, "giay_noi": round(info.duration_after_vad, 2), "cau": cau})


main()
