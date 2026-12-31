"""Bản xem trước nhẹ cho giao diện: hình 540x960, tiếng nói đã cân mức, dải hình cho timeline.

Khung xem trong trình duyệt chạy đúng bộ dựng dung_hinh, nên chỉ cần hình nền và hình chèn cỡ nhỏ.
Từng đoạn được lưu lại theo nội dung: sửa một đoạn thì chỉ cắt lại đoạn đó.
"""
import ctypes
import os
import re
import shutil
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf

from chung import AN, CONG_CU, DU_AN, GOC, Path, chay, doc, doc_tieng, ghi, ma_file
from dung import FONT, FPS, MAU, Moc, ma, tim_font

KHO = DU_AN / "_dung" / "_xem"
RONG, CAO, SR = 540, 960, 24000
LOC = "highpass=f=90,afftdn=nr=10:nf=-50,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=3"
TIEN_DO = {"p": 1.0}
KHOA = threading.Lock()


def ram_trong():
    """RAM còn trống, GB."""
    class M(ctypes.Structure):
        _fields_ = [("n", ctypes.c_ulong), ("tai", ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in ("tong", "trong", "tt", "tc", "a", "b", "c")]
    m = M(n=ctypes.sizeof(M))
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
    return m.trong / 2 ** 30


def cat_nho(f, tu, khung, mau, toc_do=None):
    ra = KHO / f"c_{ma(ma_file(f), round(tu, 3), khung, mau, toc_do)}.mp4"
    if not ra.exists():
        tam = ra.with_suffix(".tam.mp4")
        loc = (f"setpts=PTS/{toc_do}," if toc_do else "") + f"fps={FPS},scale={RONG}:{CAO}:force_original_aspect_ratio=increase:flags=bilinear,crop={RONG}:{CAO},{mau},format=yuv420p"
        dau = ["-ss", f"{tu:.3f}", "-i", f, "-an", "-vf", loc, "-frames:v", khung]
        cuoi = ["-g", "10", "-bf", "0", "-video_track_timescale", "30000", tam]
        try:
            chay(["ffmpeg", "-v", "error", "-y", "-hwaccel", "auto", *dau, "-c:v", "h264_nvenc", "-preset", "p3", "-cq", "25", *cuoi])
        except RuntimeError:      # card hình đang bận (ví dụ lúc xuất video): dùng CPU
            chay(["ffmpeg", "-v", "error", "-y", *dau, "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-profile:v", "high", *cuoi])
        tam.replace(ra)
    return ra


def anh_nho(p):
    ra = KHO / f"c_{ma_file(p)}.png"
    if not ra.exists():
        chay(["ffmpeg", "-v", "error", "-y", "-i", p, "-frames:v", "1", "-vf", "scale='min(1080,iw)':-2", ra])
    return ra


def muc_tieng(f):
    """Hệ số đưa tiếng của cả clip về cùng một mức, giống lúc xuất."""
    so = doc(KHO / "muc.json", {})
    k = ma_file(f)
    if k not in so:
        x = doc_tieng(f, 16000, LOC)
        p = np.sqrt((x[:len(x) // 320 * 320].reshape(-1, 320) ** 2).mean(1)) if len(x) >= 320 else np.array([.1])
        to = p[p > np.percentile(p, 60)]
        so[k] = float(.12 / max(1e-5, np.sqrt((to ** 2).mean()))) if len(to) else 1.0
        ghi(KHO / "muc.json", so)
    return so[k]


def lam_giong(doan, clip, tong, ra, co=True):
    if not co:      # video sản phẩm không dùng tiếng của cảnh quay
        return sf.write(ra, np.zeros(round(tong * SR) + SR // 10, np.float32), SR, subtype="PCM_16")
    def mot(d):
        f, dai = clip[d["clip"]]["file"], d["khung"] / FPS
        t = KHO / f"t_{ma(ma_file(f), round(d['tu'], 3), d['khung'])}.npy"
        if not t.exists():
            np.save(t, doc_tieng(f, SR, LOC, max(0, d["tu"]), dai)[:round(dai * SR)])
        return np.load(t) * muc_tieng(f)
    for f in {clip[d["clip"]]["file"] for d in doan}:
        muc_tieng(f)
    o = np.zeros(round(tong * SR) + SR // 10, np.float32)
    with ThreadPoolExecutor(4) as ex:
        ds = list(ex.map(mot, doan))
    for d, x in zip(doan, ds):
        k = min(len(x) // 2, int(.012 * SR))
        if k:
            x[:k] *= np.linspace(0, 1, k)
            x[-k:] *= np.linspace(1, 0, k)
        a = round(d["luc"] * SR)
        o[a:a + len(x)] += x[:len(o) - a]
    sf.write(ra, np.clip(o, -1, 1), SR, subtype="PCM_16")


def chuan_bi(ten, K, thu_muc):
    """K đã được app.py kiểm tra đường dẫn. Trả mã bản xem và tên tệp hình chèn."""
    with KHOA:
        KHO.mkdir(parents=True, exist_ok=True)
        TIEN_DO["p"] = 0.0
        try:
            clip, doan, chen = K["clip"], K["doan"], K.get("chen", [])
            moc = Moc(doan)
            viec = [(clip[d["clip"]]["file"], d["tu"], d["khung"], clip[d["clip"]].get("mau", MAU), None) for d in doan]
            for c in chen:
                if not c.get("anh"):
                    k = clip[c["clip"]]
                    viec.append((k["file"], c["tu"], round((moc(c["den"]) - moc(c["luc"])) * FPS) + 12, c.get("mau", k.get("mau", MAU)), c.get("toc_do")))
            xong = [0]

            def lam(v):
                for lan in range(4):      # thiếu RAM vì máy đang chạy việc khác thì đợi rồi thử lại
                    try:
                        r = cat_nho(*v)
                        break
                    except RuntimeError as e:
                        if lan == 3:
                            raise RuntimeError("Máy đang thiếu bộ nhớ nên chưa cắt được hình xem. Đóng bớt chương trình rồi mở lại dự án." if "malloc" in str(e) or "memory" in str(e).lower() else str(e))
                        time.sleep(2 + 3 * lan)
                xong[0] += 1
                TIEN_DO["p"] = .85 * xong[0] / len(viec)
                return r
            with ThreadPoolExecutor(3 if ram_trong() > 6 else 2 if ram_trong() > 3 else 1) as ex:
                tep = list(ex.map(lam, viec))
            nen, tep_chen = tep[:len(doan)], iter(tep[len(doan):])
            co = K.get("tieng_goc", True)
            ver = ma("v2" if co else "v2im", *[t.name for t in nen], *[(d["clip"], d["tu"]) for d in doan])
            goc = DU_AN / "_dung" / ten / "xem"
            cho = goc / ver
            if not (cho / "xong").exists():
                cho.mkdir(parents=True, exist_ok=True)
                (cho / "ghep.txt").write_text("\n".join(f"file '{t.as_posix()}'" for t in nen), encoding="utf-8")
                chay(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", cho / "ghep.txt", "-c", "copy", "-movflags", "+faststart", cho / "nen.mp4"])
                TIEN_DO["p"] = .88
                lam_giong(doan, clip, moc.tong, cho / "giong.wav", co)
                TIEN_DO["p"] = .96
                n = min(1800, int(np.ceil(moc.tong * 2)))
                chay(["ffmpeg", "-v", "error", "-y", "-reinit_filter", "0", "-i", cho / "nen.mp4", "-frames:v", "1", "-vf", f"fps=2,scale=36:64,tile={n}x1", "-q:v", "4", cho / "dai.jpg"])
                (cho / "xong").touch()
                cu = sorted((d for d in goc.iterdir() if d.is_dir() and d != cho), key=lambda d: -d.stat().st_mtime)
                for d in cu[4:]:      # giữ vài bản gần nhất để hoàn tác nhanh
                    shutil.rmtree(d, ignore_errors=True)
            return {"ver": ver, "tong": moc.tong,
                    "chen": [anh_nho(thu_muc / c["tep"]).name if c.get("anh") else next(tep_chen).name for c in chen],
                    "lop": [[anh_nho(thu_muc / a).name for a in x.get("anh", [])] for x in K.get("lop", [])]}
        finally:
            TIEN_DO["p"] = 1.0


def tep_xem(ten, ver, tep, logo):
    """Tệp mà khung xem trong trình duyệt xin."""
    if not re.fullmatch(r"[0-9a-f]{12}", ver) or not re.fullmatch(r"[\w.]+", tep):
        raise ValueError("Tên tệp không hợp lệ")
    if tep == "logo.png":
        return GOC / "thuong_hieu" / Path(logo).name
    if tep.removesuffix(".ttf") in FONT:
        return tim_font(FONT[tep.removesuffix(".ttf")])
    if re.fullmatch(r"f_\w+\.ttf", tep):      # font riêng của dự án
        return DU_AN / ten / tep
    return KHO / tep if tep.startswith("c_") else DU_AN / "_dung" / ten / "xem" / ver / tep


def dong_goi():
    """Gói bộ dựng dung_hinh cho trình duyệt. Chỉ chạy lại khi bộ dựng đổi, để khung xem luôn giống bản xuất."""
    ra, vao = GOC / "web" / "xem.js", GOC / "web" / "xem.tsx"
    nguon = [vao, *(GOC / "dung_hinh").glob("*.tsx")]
    if ra.exists() and ra.stat().st_mtime > max(f.stat().st_mtime for f in nguon):
        return
    nm = CONG_CU / "remotion" / "node_modules"
    r = subprocess.run(["node", str(nm / "esbuild" / "bin" / "esbuild"), str(vao), "--bundle", "--minify", "--format=iife", "--jsx=transform",
                        '--define:process.env.NODE_ENV="production"', f"--outfile={ra}"],
                       env=dict(os.environ, NODE_PATH=str(nm)), capture_output=True, creationflags=AN)
    if r.returncode:
        raise RuntimeError("Không gói được khung xem: " + r.stderr.decode("utf-8", "replace")[-1500:])
