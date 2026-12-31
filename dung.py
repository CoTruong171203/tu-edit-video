"""Dựng video từ một kế hoạch edit (JSON).

python dung.py ke_hoach.json --ra "Xuất ra/ten.mp4"
python dung.py ke_hoach.json --anh 0.5,2,3.4      chỉ xuất ảnh soát
python dung.py ke_hoach.json --nhap               bản nháp nửa độ phân giải

Mốc giây trong kế hoạch ghi theo clip gốc: "022@21.05" là giây 21,05 của clip 022.
Có thể cộng trừ: "022@21.05+0.3". Số trần là giây trên video thành phẩm. Cách ghi đầy đủ: xem KE_HOACH.md.
"""
import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import resample_poly

from chung import CONG_CU, GOC, TAI_SAN, XUAT_RA, Path, chay, doc, ghi, noi, thong_tin

REM = CONG_CU / "remotion"
W, H, FPS, SR = 1440, 2560, 30, 48000
# Đường màu đo từ cảnh thô và thành phẩm của clip Hải Phòng. Clip riêng có thể ghi đè bằng "mau" trong "clip".
MAU = "curves=all='0/0.03 0.05/0.083 0.15/0.205 0.3/0.41 0.45/0.58 0.6/0.735 0.75/0.86 0.9/0.957 1/1',eq=saturation=1.05,unsharp=5:5:0.3"
FONT = {"Nghieng": "BarlowCondensed-BlackItalic.ttf", "Dung": "Anton-Regular.ttf", "Viet": "DancingScript.ttf", "PhuDe": "BeVietnamPro-Bold.ttf",
        "Nhan": "RedRose.ttf", "Manh": "Afacad.ttf", "Mont": "Montserrat.ttf", "Inter": "Inter.ttf"}
AM = GOC / "am_thanh"
DANH_MUC = doc(AM / "danh_muc.json", {"sfx": {}, "nhac": {}})


def tim_am(nhom, ten):
    """Tên trong danh mục am_thanh, đường dẫn tuyệt đối, hoặc kho âm thanh cũ."""
    m = DANH_MUC[nhom].get(ten)
    ds = [AM / nhom / m["tep"]] if m else []
    ds += [Path(ten), AM / nhom / ten, TAI_SAN / ("sfx" if nhom == "sfx" else "music") / (ten + ".flac" if nhom == "sfx" else ten)]
    for p in ds:
        if p.is_file():
            return p
    raise SystemExit(f"Không thấy âm thanh {ten}. Tên có sẵn nằm trong am_thanh/danh_muc.json")


def ma(*a):
    return hashlib.md5("|".join(map(str, a)).encode()).hexdigest()[:12]


def tim_font(ten):
    for d in (GOC / "font", Path(os.environ["WINDIR"]) / "Fonts", Path(os.environ["LOCALAPPDATA"]) / "Microsoft/Windows/Fonts"):
        if (d / ten).exists():
            return d / ten
    print(f"CẢNH BÁO: thiếu font {ten}, dùng Montserrat")
    return GOC / "font" / "Montserrat.ttf"


class Moc:
    """Đổi mốc theo clip gốc sang giây trên video thành phẩm."""

    def __init__(self, doan):
        self.doan, t = doan, 0
        for d in doan:
            d["khung"] = max(1, round((d["den"] - d["tu"]) * FPS))
            d["luc"] = t / FPS
            t += d["khung"]
        self.tong = t / FPS

    def __call__(self, x):
        if isinstance(x, (int, float)):
            return float(x)
        m = re.fullmatch(r"(\w+)@([\d.]+)([+-][\d.]+)?", x)
        if not m:
            raise ValueError(f"Mốc sai: {x}")
        c, t, them = m[1], float(m[2]), float(m[3] or 0)
        ds = [d for d in self.doan if d["clip"] == c]
        if not ds:
            raise ValueError(f"Mốc {x}: clip {c} không có trong bản cắt")
        d = min(ds, key=lambda d: max(d["tu"] - t, t - d["den"], 0))
        return min(self.tong, max(0, d["luc"] + min(max(t, d["tu"]), d["den"]) - d["tu"] + them))


def dua_vao(tep, goc, pub):
    p = Path(tep) if Path(tep).is_absolute() else goc / tep
    if not p.exists():
        sys.exit(f"Không thấy ảnh {p}")
    t = f"{ma(p, p.stat().st_mtime)}.jpg" if p.suffix.lower() in (".avif", ".heic", ".webp") else f"{ma(p, p.stat().st_mtime)}{p.suffix.lower()}"
    if t.endswith(".jpg") and p.suffix.lower() not in (".jpg", ".jpeg"):
        chay(["ffmpeg", "-v", "error", "-y", "-i", p, "-frames:v", "1", "-q:v", "2", pub / t])
    else:
        shutil.copy2(p, pub / t)
    return t


def cat_hinh(f, tu, khung, ra, mau, rong=W, cao=H):
    if ra.exists():
        return
    tam = ra.with_name(ra.stem + "_tam.mp4")
    chay(["ffmpeg", "-v", "error", "-y", "-ss", f"{tu:.3f}", "-i", f, "-an", "-vf",
          f"fps={FPS},scale={rong}:{cao}:force_original_aspect_ratio=increase:flags=lanczos,crop={rong}:{cao},{mau},format=yuv420p",
          "-frames:v", khung, "-c:v", "h264_nvenc", "-preset", "p5", "-cq", "17", "-g", "15", "-bf", "0", "-video_track_timescale", "30000", tam])
    tam.replace(ra)


def doc_wav(f, sr=SR, loc=None):
    b = chay(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ac", "2", "-ar", sr, *(["-af", loc] if loc else []), "-f", "f32le", "-"])
    return np.frombuffer(b, np.float32).reshape(-1, 2).copy()


def lam_tieng(K, moc, clip, ra):
    n = round(moc.tong * SR)
    giong = np.zeros((n, 2), np.float32)
    goc = {}
    for d in K["doan"] if K.get("tieng_goc", True) else []:      # video sản phẩm không dùng tiếng của cảnh quay
        c = d["clip"]
        if c not in goc:   # khử ồn nhẹ, bỏ ù, nâng độ rõ, san đều câu to câu nhỏ
            goc[c] = doc_wav(clip[c]["file"], loc="highpass=f=90,afftdn=nr=10:nf=-50,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=3")
        x = goc[c][round(d["tu"] * SR):][:round(d["khung"] / FPS * SR)].copy()
        k = min(len(x) // 2, int(.012 * SR))
        x[:k] *= np.linspace(0, 1, k)[:, None]
        x[-k:] *= np.linspace(1, 0, k)[:, None]
        # Mỗi clip đứng xa máy thu khác nhau: đưa phần có tiếng về cùng một mức.
        p = np.sqrt((goc[c][:len(goc[c]) // 960 * 960].mean(1).reshape(-1, 960) ** 2).mean(1))
        x *= .12 / max(1e-5, np.sqrt((p[p > np.percentile(p, 60)] ** 2).mean()))
        a = round(d["luc"] * SR)
        giong[a:a + len(x)] += x[:n - a]
    # Nén giọng nhẹ
    e = np.sqrt(gaussian_filter1d((giong.mean(1) ** 2), .02 * SR) + 1e-9)
    giong *= np.minimum(1, (e / .09) ** -.4)[:, None] * 1.25
    muc_giong = np.sqrt((giong[e > .03] ** 2).mean()) if (e > .03).any() else .1

    nhac = np.zeros_like(giong)
    for m in K.get("nhac", []):
        x = doc_wav(tim_am("nhac", m["file"]))[round(m.get("bo_dau", 0) * SR):]
        a, b = round(moc(m["luc"]) * SR), min(n, round(moc(m["den"]) * SR))
        x = np.tile(x, (int(np.ceil((b - a) / len(x))), 1))[:b - a] if len(x) < b - a else x[:b - a]
        x = x / max(1e-5, np.sqrt((x ** 2).mean())) * muc_giong * 10 ** (m.get("db", -14) / 20)
        v, r = int(m.get("vao", .3) * SR), int(m.get("ra", .8) * SR)
        x[:v] *= np.linspace(0, 1, v)[:, None]
        x[-r:] *= np.linspace(1, 0, r)[:, None]
        nhac[a:b] += x
    # Hạ nhạc khi có giọng, lên lại khi ngừng
    noi_ = gaussian_filter1d((e > .03).astype(np.float32), .12 * SR)
    nhac *= (1 - .37 * np.clip(noi_ * 1.5, 0, 1))[:, None]

    hieu = np.zeros_like(giong)
    for s in K.get("sfx", []):
        x = doc_wav(tim_am("sfx", s["ten"]))
        x = x[int(np.argmax(np.abs(x).max(1) > .02 * np.abs(x).max())):]     # bỏ khoảng lặng đầu tệp
        if "dai" in s:
            k = int(s["dai"] * SR)
            x = x[:k] * np.minimum(1, np.linspace(6, 0, len(x[:k])))[:, None]
        dinh = np.abs(x).max()
        x *= muc_giong * 3.2 * 10 ** (s.get("db", -7) / 20) / max(dinh, 1e-5)
        a = round(max(0, moc(s["luc"]) - s.get("som", 0)) * SR)
        x = x[:max(0, n - a)]
        hieu[a:a + len(x)] += x
    tron = giong + nhac + hieu
    thu = ra.with_name("tron.wav")
    sf.write(thu, tron / max(1, np.abs(tron).max() / .98), SR)
    lufs = K.get("lufs", -10)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(thu), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True)
    do = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode("utf-8", "replace"))[-1])
    chay(["ffmpeg", "-v", "error", "-y", "-i", thu, "-af",
          f"volume={lufs - do + (1.2 if lufs > -13 else 0):.2f}dB,aresample=192000,alimiter=limit=0.84:attack=4:release=60:level=0,aresample={SR}", ra])
    # So nhạc với giọng để soát
    if not (e > .03).any():
        return
    g, h = np.sqrt((giong[e > .03] ** 2).mean()), np.sqrt((nhac[e > .03] ** 2).mean())
    print(f"Nhạc thấp hơn giọng {20 * np.log10(g / max(h, 1e-6)):.1f} dB lúc đang nói")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ke_hoach")
    ap.add_argument("--ra")
    ap.add_argument("--anh")
    ap.add_argument("--nhap", action="store_true")
    A = ap.parse_args()
    f = Path(A.ke_hoach).resolve()
    K = doc(f)
    lam = GOC / "du_an" / "_dung" / f.stem
    pub = lam / "public"
    kho = GOC / "du_an" / "_dung" / "_kho"
    for d in (pub, kho):
        d.mkdir(parents=True, exist_ok=True)
    clip = K["clip"]
    for c in clip.values():
        c["file"] = str(f.parent / c["file"])
        if not Path(c["file"]).exists():
            sys.exit(f"Không thấy {c['file']}")
    for d in K["doan"]:
        het = thong_tin(clip[d["clip"]]["file"])["dai"]
        if not 0 <= d["tu"] < d["den"] <= het + .05:
            sys.exit(f"Đoạn {d['clip']} {d['tu']}-{d['den']} nằm ngoài clip dài {het:.2f}s")
    moc = Moc(K["doan"])

    # 1. Cắt hình
    noi(.05, "Cắt cảnh")
    viec = []
    for d in K["doan"]:
        c = clip[d["clip"]]
        d["tep"] = kho / f"{ma(c['file'], d['tu'], d['khung'], c.get('mau', MAU), W)}.mp4"
        viec.append((c["file"], d["tu"], d["khung"], d["tep"], c.get("mau", MAU)))
    for x in K.get("chen", []):
        x["luc"], x["den"] = moc(x["luc"]), moc(x["den"])
        if x.get("anh"):
            x["tep"], x["anh"] = dua_vao(x["tep"], f.parent, pub), True
            continue
        k = round((x["den"] - x["luc"]) * FPS) + 12     # dư vài khung cho chuyển cảnh
        c = clip[x["clip"]]
        t = kho / f"{ma(c['file'], x['tu'], k, x.get('toc_do'), x.get('mau', c.get('mau', MAU)), W)}.mp4"
        viec.append((c["file"], x["tu"], k, t, (f"setpts=PTS/{x['toc_do']}," if x.get("toc_do") else "") + x.get("mau", c.get("mau", MAU))))
        x["tep"] = t
    with ThreadPoolExecutor(2) as ex:
        list(ex.map(lambda v: cat_hinh(*v), viec))
    ds = lam / "ghep.txt"
    ds.write_text("\n".join(f"file '{d['tep'].as_posix()}'" for d in K["doan"]), encoding="utf-8")
    chay(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", ds, "-c", "copy", "-movflags", "+faststart", pub / "nen.mp4"])
    for x in K.get("chen", []):
        if x.get("anh"):
            continue
        shutil.copy2(x["tep"], pub / x["tep"].name)
        x["tep"] = x["tep"].name

    # 2. Đổi mốc sang giây thành phẩm
    for nhom in ("chu", "phong", "lop", "chuyen", "nguoi", "the_ten"):
        for x in K.get(nhom, []):
            for k in ("luc", "den"):
                if k in x:
                    x[k] = moc(x[k])
            if "moc" in x:
                x["moc"] = [moc(v) for v in x["moc"]]
            for d in x.get("dong", []):
                for k in ("luc", "gach"):
                    if k in d:
                        d[k] = moc(d[k])
    pd = [{"luc": moc(a), "chu": c} for a, c in K.get("phu_de", [])]
    pd.sort(key=lambda x: x["luc"])
    for a, b in zip(pd, pd[1:] + [{"luc": moc.tong}]):
        a["den"] = b["luc"]
    chan = [(x["luc"], x["den"]) for x in K.get("chu", []) if x.get("thay_phu_de", True)]
    for p in pd:     # câu bắt đầu dưới chữ lớn nhưng còn kéo dài thì hiện tiếp khi chữ lớn tắt
        for a, b in chan:
            if a - .05 <= p["luc"] < b - .05 and p["den"] - b > .35:
                p["luc"] = b
    pd = [p for p in pd if p["chu"] and not any(a - .05 <= p["luc"] and p["luc"] < b - .05 for a, b in chan)]
    for p in pd:     # phụ đề đang chạy thì nhường khi chữ nhấn vào
        for a, _ in chan:
            if p["luc"] < a < p["den"]:
                p["den"] = a
    for n in K.get("the_ten", []):     # đẩy phụ đề lên trên thẻ tên
        for p in pd:
            if n.get("day_phu_de") and p["luc"] < n["den"] and n["luc"] < p["den"]:
                p["y"] = n.get("y", .77) - .045
    for x in K.get("lop", []):
        if x.get("anh"):
            x["anh"] = [dua_vao(a, f.parent, pub) for a in x["anh"]]
    for x in K.get("nguoi", []):     # tách người dẫn khỏi nền để thu nhỏ trên hình minh hoạ
        t = kho / f"nguoi_{ma(*[(d['clip'], d['tu'], d['den']) for d in K['doan']], x['luc'], x['den'])}.webm"
        if not t.exists():
            chay([sys.executable, GOC / "tach_nguoi.py", pub / "nen.mp4", x["luc"], x["den"], t])
        shutil.copy2(t, pub / t.name)
        x["tep"] = t.name
    shutil.copy2(GOC / "thuong_hieu" / K.get("logo", "logo_trang.png"), pub / "logo.png")
    for k, v in FONT.items():
        shutil.copy2(tim_font(v), pub / f"{k}.ttf")
    for t in {m["font"] for c in K.get("chu", []) for d in c["dong"] for m in (d, *d.get("doan", [])) if m.get("font")}:      # font riêng của dự án
        if re.fullmatch(r"f_\w+", t) and (f.parent / f"{t}.ttf").exists():
            shutil.copy2(f.parent / f"{t}.ttf", pub / f"{t}.ttf")
    props = {"tong": moc.tong, "doan": [{k: d.get(k) for k in ("luc", "khung", "z0", "z1", "x", "y", "x1", "y1") if k in d or k not in ("x1", "y1")} for d in K["doan"]],
             "chen": K.get("chen", []), "chu": K.get("chu", []), "phu_de": pd, "phong": K.get("phong", []), "lop": K.get("lop", []),
             "chuyen": K.get("chuyen", []), "nguoi": K.get("nguoi", []), "the_ten": K.get("the_ten", []),
             "phu_de_y": K.get("phu_de_y", .7515), "phu_de_kieu": K.get("phu_de_kieu", "phu_de"), "vien_phu_de": K.get("vien_phu_de", False),
             "ket": K.get("ket", "ho_den"), "logo_mau": K.get("logo_mau", "den"),
             "logo_doi": [[moc(a), moc(b)] for a, b in K.get("logo_doi", [])]}
    ghi(lam / "props.json", props)
    print(f"Dài {moc.tong:.2f}s, {len(K['doan'])} đoạn, {len(K.get('chen', []))} hình chèn, {len(pd)} phụ đề, {len(K.get('chu', []))} chữ nhấn")

    # 3. Render
    src = REM / "src" / "tu_edit"
    src.mkdir(parents=True, exist_ok=True)
    for t in (GOC / "dung_hinh").glob("*.tsx"):
        shutil.copy2(t, src / t.name)
    env = dict(os.environ, NODE_OPTIONS="--max-old-space-size=3072")
    cli = ["node", REM / "node_modules/@remotion/cli/remotion-cli.js"]
    chung = ["--props", lam / "props.json", "--public-dir", pub, "--gl=angle", "--log=error",
             "--offthreadvideo-cache-size-in-bytes=805306368"]      # mặc định chiếm nửa RAM, máy này hết bộ nhớ giữa chừng

    def rem(*a):
        tu_app = os.environ.get("TU_EDIT_APP")      # bot gọi thẳng thì chạy ngay như trước
        for lan in range(2 if tu_app else 1):
            if tu_app:
                doi_luot(.3, "Render hình" if not lan else "Render lại")
            r = subprocess.run([str(x) for x in (*cli, *a)], cwd=REM, env=env, capture_output=True)
            if not r.returncode:
                break
        if r.returncode:
            sys.exit("Render lỗi:\n" + (r.stdout + r.stderr).decode("utf-8", "replace")[-3000:])
    if A.anh:
        ts = [min(float(x), moc.tong - .04) for x in A.anh.split(",")]
        out = lam / "anh"
        shutil.rmtree(out, ignore_errors=True)
        shutil.rmtree(lam / "khung", ignore_errors=True)
        out.mkdir()
        ghi(lam / "props_soat.json", {**props, "soat": ts})
        rem("render", "src/tu_edit/index.tsx", "TuEdit", lam / "khung", "--sequence", "--image-format=png", *[lam / "props_soat.json" if c == lam / "props.json" else c for c in chung], "--concurrency=3", "--scale=0.5", "--timeout=120000")
        for t, p in zip(ts, sorted((lam / "khung").glob("*.png"))):
            p.replace(out / f"{round(t * FPS):05d}.png")
        ghep_anh(out, lam / "soat.jpg")
        print("Bảng soát:", lam / "soat.jpg")
        return
    noi(.2, "Trộn âm thanh")
    lam_tieng(K, moc, clip, lam / "tieng.wav")
    noi(.3, "Render hình")
    hinh = lam / "hinh.mp4"
    rem("render", "src/tu_edit/index.tsx", "TuEdit", hinh, *chung, "--concurrency=4", "--crf=17", "--pixel-format=yuv420p", "--color-space=bt709", "--muted", "--timeout=120000",
        *(["--scale=0.5"] if A.nhap else []))
    ra = Path(A.ra) if A.ra else XUAT_RA / f"{f.stem}.mp4"
    ra.parent.mkdir(parents=True, exist_ok=True)
    chay(["ffmpeg", "-v", "error", "-y", "-i", hinh, "-i", lam / "tieng.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
          "-t", f"{moc.tong:.3f}", "-movflags", "+faststart", ra])
    noi(1, f"Xong: {ra}")


def dang_render():
    """Có bản dựng khác (bot Telegram, cửa sổ khác) đang render không."""
    r = subprocess.run(["powershell", "-NoProfile", "-Command",
                        "@(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ? { $_.CommandLine -match 'remotion-cli.* TuEdit ' }).Count"],
                       capture_output=True, text=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    return r.stdout.strip() not in ("", "0")


def doi_luot(p, viec):
    """Máy 16 GB không đủ bộ nhớ cho hai bản render cùng lúc, nên việc gọi từ app thì đợi bản kia xong."""
    while dang_render():
        noi(p, "Đợi bản dựng khác xong")
        time.sleep(8)
    noi(p, viec)


def ghep_anh(thu_muc, ra, cot=8):
    from PIL import Image, ImageDraw
    fs = sorted(thu_muc.glob("*.png"))
    ims = [Image.open(x).convert("RGB") for x in fs]
    w, h = 360, 640
    o = Image.new("RGB", (cot * w, -(-len(ims) // cot) * h))
    v = ImageDraw.Draw(o)
    for i, (f, m) in enumerate(zip(fs, ims)):
        o.paste(m.resize((w, h)), (i % cot * w, i // cot * h))
        v.text((i % cot * w + 6, i // cot * h + h - 16), f"{int(f.stem) / FPS:.2f}", fill="yellow", stroke_width=2, stroke_fill="black")
    o.save(ra, quality=88)


if __name__ == "__main__":
    main()
