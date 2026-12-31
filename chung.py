"""Phần dùng chung: đường dẫn, gọi ffmpeg, đọc ghi JSON, in tiến độ."""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

GOC = Path(__file__).resolve().parent
NHA = GOC.parent
CONG_CU = Path(os.environ.get("TU_EDIT_CONG_CU") or NHA / "Công cụ")      # Remotion, mô hình, tệp tạm; xem README
VIDEO_THO, VIDEO_MAU, XUAT_RA = NHA / "Video thô", NHA / "Video mẫu", NHA / "Xuất ra"
PY = Path(sys.executable)
TAI_SAN = Path.home() / ".claude" / "skills" / "ai-video-studio" / "assets"  # nhạc và SFX có sẵn
MAU, NGUYEN_TAC = GOC / "tri_thuc" / "mau", GOC / "tri_thuc" / "nguyen_tac.json"
DU_AN, CACHE = GOC / "du_an", GOC / "du_an" / "_cache"
DUOI_VIDEO = {".mp4", ".mov", ".mkv", ".webm", ".m4v"}
DUOI_ANH = {".png", ".jpg", ".jpeg", ".webp"}

for k, v in {"HF_HOME": CONG_CU / "cache" / "hf", "HF_HUB_OFFLINE": "1", "HF_HUB_DISABLE_SYMLINKS_WARNING": "1",
             "TEMP": CONG_CU / "tmp", "TMP": CONG_CU / "tmp", "PYTHONUTF8": "1"}.items():
    os.environ[k] = str(v)
AN = getattr(subprocess, "CREATE_NO_WINDOW", 0)


def noi(p, chu):
    """Tiến độ: dòng '@@ 0.35 việc đang làm' để app đọc."""
    print(f"@@ {p:.2f} {chu}", flush=True)


def doc(p, mac_dinh=None):
    p = Path(p)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else mac_dinh


def ghi(p, d):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    tam = p.with_suffix(p.suffix + ".tam")
    tam.write_text(json.dumps(d, ensure_ascii=False, indent=1, default=float), encoding="utf-8")
    tam.replace(p)


def ma_file(p, them=""):
    s = Path(p).stat()
    return hashlib.md5(f"{Path(p).resolve()}|{s.st_size}|{int(s.st_mtime)}|{them}".encode()).hexdigest()[:12]


def chay(lenh, **k):
    r = subprocess.run([str(x) for x in lenh], capture_output=True, creationflags=AN, **k)
    if r.returncode:
        raise RuntimeError(f"{lenh[0]} lỗi: {r.stderr.decode('utf-8', 'replace')[:300]} … {r.stderr.decode('utf-8', 'replace')[-500:]}")
    return r.stdout


def thong_tin(f):
    j = json.loads(chay(["ffprobe", "-v", "error", "-show_entries",
                         "format=duration:stream=codec_type,width,height,r_frame_rate:stream_side_data=rotation", "-of", "json", f]))
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    if not v:
        raise RuntimeError(f"{Path(f).name} không có hình")
    w, h = v["width"], v["height"]
    if any(abs(int(s.get("rotation", 0))) % 180 == 90 for s in v.get("side_data_list", [])):
        w, h = h, w
    a, b = map(float, v["r_frame_rate"].split("/"))
    return {"dai": float(j["format"]["duration"]), "w": w, "h": h, "fps": a / (b or 1),
            "co_tieng": any(s["codec_type"] == "audio" for s in j["streams"])}


def doc_khung(f, fps, w, h, tu=None, dai=None):
    """Đọc lần lượt khung RGB (w x h) với tốc độ fps."""
    lenh = ["ffmpeg", "-v", "error", "-hwaccel", "auto"]
    if tu is not None:
        lenh += ["-ss", f"{tu:.3f}"]
    lenh += ["-i", f]
    if dai is not None:
        lenh += ["-t", f"{dai:.3f}"]
    lenh += ["-an", "-vf", f"fps={fps},scale={w}:{h}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]
    p = subprocess.Popen([str(x) for x in lenh], stdout=subprocess.PIPE, creationflags=AN, bufsize=w * h * 3)
    try:
        while len(b := p.stdout.read(w * h * 3)) == w * h * 3:
            yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    finally:
        p.stdout.close()
        p.kill()
        p.wait()


def doc_tieng(f, sr=16000, loc=None, tu=None, dai=None):
    lenh = ["ffmpeg", "-v", "error"]
    if tu is not None:
        lenh += ["-ss", f"{tu:.3f}"]
    lenh += ["-i", f]
    if dai is not None:
        lenh += ["-t", f"{dai:.3f}"]
    lenh += ["-vn", "-ac", "1", "-ar", sr, *(["-af", loc] if loc else []), "-f", "f32le", "-"]
    return np.frombuffer(chay(lenh), np.float32)


def chay_con(script, *a, bao=None):
    """Chạy script con, chuyển tiếp tiến độ. Tách tiến trình để trả hết RAM và VRAM khi xong."""
    p = subprocess.Popen([str(PY), "-u", str(GOC / script), *map(str, a)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, encoding="utf-8", errors="replace", creationflags=AN)
    cuoi = []
    for d in p.stdout:
        cuoi = (cuoi + [d.rstrip()])[-25:]
        if bao:
            bao(d.rstrip())
        else:
            print(d.rstrip(), flush=True)
    if p.wait():
        raise RuntimeError(f"{script} lỗi:\n" + "\n".join(cuoi))


if sys.platform == "win32":
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8")
