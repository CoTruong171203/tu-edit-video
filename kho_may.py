"""Phần máy chủ cho giao diện: sóng nhạc, dung lượng và dọn kho tạm, kiểm video sau khi xuất."""
import re
import shutil
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from chung import AN, CONG_CU, DU_AN, GOC, XUAT_RA, Path, doc, doc_tieng, ghi, ma_file, thong_tin
from dung import FONT, Moc, tim_am, tim_font

SONG = GOC / "am_thanh" / "song.json"
KHOA_SONG, KHOA_XOA = threading.Lock(), threading.Lock()
DUNG = DU_AN / "_dung"
CO_CHU = {"nghieng": 138, "dung": 127, "dung_nghieng": 127, "viet": 83, "phu_de": 64, "nhan": 56, "manh": 66, "mont": 44, "mont_dam": 44, "inter": 62}      # cỡ mặc định, giống dung_hinh/chu.tsx


# ===== Sóng nhạc =====
def do_song(f):
    """Độ to từng 1/5 giây, 0 đến 99, để vẽ sóng nhạc."""
    x = np.abs(doc_tieng(f, 4000))
    n = 800
    x = x[:len(x) // n * n].reshape(-1, n)
    p = np.sqrt((x ** 2).mean(1))
    return [int(v) for v in np.clip(p / max(1e-5, np.percentile(p, 98)) * 90, 3, 99)]


def song(bai=None):
    """Sóng của cả kho nhạc, đo một lần rồi nhớ lại. bai là đường dẫn nhạc riêng của dự án (đã kiểm ở app.py)."""
    with KHOA_SONG:
        so = doc(SONG, {})
        ds = [bai] if bai else list(doc(GOC / "am_thanh" / "danh_muc.json", {"nhac": {}})["nhac"])
        thieu = [b for b in ds if b not in so]

        def mot(b):
            try:
                return do_song(b if bai else tim_am("nhac", b))
            except (Exception, SystemExit):
                return []
        if thieu:
            with ThreadPoolExecutor(3) as ex:
                kq = dict(zip(thieu, ex.map(mot, thieu)))
            if bai:
                return kq
            so.update(kq)
            ghi(SONG, so)
        return {b: so[b] for b in ds}


# ===== Dung lượng =====
def nang(p, cu_hon=0):
    """Số byte của tệp hoặc thư mục. cu_hon: chỉ tính tệp đã đứng yên chừng đó giây."""
    p, moc = Path(p), time.time() - cu_hon
    if not p.exists():
        return 0
    t = 0
    for f in [p] if p.is_file() else p.rglob("*"):
        try:
            s = f.stat()
            if f.is_file() and (not cu_hon or s.st_mtime < moc):
                t += s.st_size
        except OSError:
            pass
    return t


def du_an_co():
    return {f.stem: f for f in DU_AN.glob("*/*.json") if not f.parent.name.startswith("_") and f.stem == f.parent.name}


def chia_kho():
    """Thư mục tạm của việc đã xuất, và của dự án chưa xuất để quá 30 ngày. Tất cả đều được tạo lại khi mở hoặc xuất."""
    co, xong, nhap = du_an_co(), [DUNG / "_kho", DUNG / "_xem"], []
    for d in DUNG.iterdir() if DUNG.exists() else []:
        if not d.is_dir() or d.name.startswith("_"):
            continue
        f = co.get(d.name)
        if not f or (XUAT_RA / f"{d.name}.mp4").exists() or (doc(f) or {}).get("bot"):
            xong.append(d)
        elif time.time() - f.stat().st_mtime > 30 * 86400:
            nhap.append(d)
    return xong, nhap


NGHI = 1800      # tệp vừa ghi trong nửa giờ thì để yên, có thể bot đang dùng


def dung_luong():
    xong, nhap = chia_kho()
    with ThreadPoolExecutor(4) as ex:
        a, b, c, d1, d2 = ex.map(lambda ds: sum(nang(x) for x in ds), ([XUAT_RA], [DUNG, DU_AN / "_cache"], [x.parent for x in du_an_co().values()] + [DU_AN / "_gop_y"], [CONG_CU / "cache" / "hf"], [GOC / "mo_hinh"]))
    muc = [{"ma": "kho", "ten": "Kho tạm của dự án đã xuất", "co": sum(nang(x, NGHI) for x in xong), "chu": "tạo lại được khi cần"},
           {"ma": "nhap", "ten": "Bản nháp cũ hơn 30 ngày", "co": sum(nang(x, NGHI) for x in nhap), "chu": ""}]
    muc += [{"ma": "du_an:" + t, "ten": "Dự án " + t.replace("-", " "), "co": nang(f.parent) + nang(DUNG / t), "chu": "xoá thì không lấy lại được"} for t, f in sorted(du_an_co().items(), key=lambda x: x[1].stat().st_mtime)]
    return {"o": GOC.drive[:1], "phan": [["Video đã xuất", a], ["Kho tạm", b], ["Dự án", c], ["Mô hình", d1 + d2]], "muc": muc}


def dang_dung():
    """Có bộ dựng nào đang chạy không, kể cả bản do bot gọi."""
    r = subprocess.run(["powershell", "-NoProfile", "-Command",
                        "@(Get-CimInstance Win32_Process -Filter \"Name='node.exe' or Name='python.exe'\" | ? { $_.CommandLine -match 'remotion-cli|[\\\\/ \\\"]dung\\.py|lap_ke_hoach\\.py|nhap_bot\\.py' }).Count"],
                       capture_output=True, text=True, creationflags=AN)
    return r.stdout.strip() != "0"      # không hỏi được thì coi như đang bận


def xoa(ds):
    """Chỉ xoá đúng các mục đã tích, và chỉ trong thư mục du_an của app. Video đã xuất và video gốc không bao giờ bị đụng tới."""
    co = du_an_co()
    for m in ds:
        if m not in ("kho", "nhap") and not (m.startswith("du_an:") and m[6:] in co):
            raise ValueError("Mục cần xoá không hợp lệ")
    if not ds:
        raise ValueError("Chưa chọn mục nào")
    if not KHOA_XOA.acquire(blocking=False):
        raise ValueError("Đang xoá, đợi xong đã")
    try:
        if dang_dung():
            raise ValueError("App hoặc bot đang dựng video nên chưa xoá được. Đợi dựng xong rồi thử lại.")
        goc, truoc = DU_AN.resolve(), nang(DU_AN)
        xong, nhap = chia_kho()
        for d in (xong if "kho" in ds else []) + (nhap if "nhap" in ds else []):
            for f in sorted(d.rglob("*"), key=lambda x: -len(x.parts)) if d.exists() else []:
                try:
                    if goc not in f.resolve().parents:
                        continue
                    if f.is_dir():
                        f.rmdir()
                    elif time.time() - f.stat().st_mtime > NGHI:
                        f.unlink()
                except OSError:      # thư mục còn tệp mới, hoặc tệp đang mở
                    pass
        for m in ds:
            if m.startswith("du_an:"):
                t = m[6:]
                for d in (DU_AN / t, DUNG / t):
                    if d.exists() and d.resolve().parent in (goc, DUNG.resolve()):
                        shutil.rmtree(d, ignore_errors=True)
                (DU_AN / "_gop_y" / f"{t}.json").unlink(missing_ok=True)
        return {"da_xoa": max(0, truoc - nang(DU_AN))}
    finally:
        KHOA_XOA.release()


# ===== Kiểm video =====
def che_mat(K, goc, moc):
    """Các giây có chữ lớn đè lên mặt. Dò mặt trên hình gốc vì chữ trên bản xuất làm máy không thấy mặt."""
    import cv2
    from PIL import ImageFont

    def mot(c):
        a, b = moc(c["luc"]), moc(c["den"])
        t = (a + b) / 2
        che = next((x for x in K.get("chen", []) if (x.get("kieu") or "toan") == "toan" and moc(x["luc"]) <= t < moc(x["den"])), None)
        if che and che.get("anh"):
            return None
        d = next((x for x in reversed(K["doan"]) if x["luc"] <= t + 1e-3), K["doan"][0])
        n, s = (che, che["tu"] + (t - moc(che["luc"])) * (che.get("toc_do") or 1)) if che else (d, d["tu"] + t - d["luc"])
        r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{s:.3f}", "-i", str(goc / K["clip"][n["clip"]]["file"]), "-frames:v", "1", "-vf",
                            "scale=360:640:force_original_aspect_ratio=increase,crop=360:640", "-pix_fmt", "bgr24", "-f", "rawvideo", "-"], capture_output=True, creationflags=AN).stdout
        if len(r) != 360 * 640 * 3:
            return None
        do = cv2.FaceDetectorYN.create("onnx", np.fromfile(GOC / "mo_hinh" / "yunet.onnx", np.uint8), np.empty(0, np.uint8), (360, 640), .75)
        _, m = do.detect(np.frombuffer(r, np.uint8).reshape(640, 360, 3).copy())
        if m is None:
            return None
        q = min(1, max(0, (t - d["luc"]) * 30 / d["khung"]))
        z0 = n.get("z0") or 1
        z, zx, zy = z0 + ((n.get("z1") or z0) - z0) * q, n.get("x") if n.get("x") is not None else .5, n.get("y") if n.get("y") is not None else .36
        if not che:
            for k in K.get("phong", []):
                if moc(k["luc"]) <= t < moc(k["den"]):
                    z, zx, zy = k["z"], k.get("x", .5), k.get("y", .3)
        f = max(m, key=lambda v: v[2] * v[3])
        x0, y0, x1, y1 = f[0] + f[2] * .12, f[1] + f[3] * .22, f[0] + f[2] * .88, f[1] + f[3] * .92      # từ mắt tới miệng
        x0, x1 = ((v / 360 - zx) * z + zx for v in (x0, x1))
        y0, y1 = ((v / 640 - zy) * z + zy for v in (y0, y1))
        dong = [([p for p in g.get("doan") or [g]], g) for g in c["dong"]]
        cao = sum((g.get("co") or CO_CHU.get(g.get("kieu") or "nghieng", 100)) * 1.16 for _, g in dong) / 1920
        y = (c.get("y") or .66) - cao / 2
        for ds, g in dong:
            co = g.get("co") or CO_CHU.get(g.get("kieu") or "nghieng", 100)
            kieu = g.get("kieu") or "nghieng"
            ten = {"nghieng": "Nghieng", "dung": "Dung", "dung_nghieng": "Dung", "viet": "Viet", "phu_de": "PhuDe", "nhan": "Nhan", "manh": "Manh", "mont": "Mont", "mont_dam": "Mont", "inter": "Inter"}.get(kieu, "Nghieng")
            w = min(.98, ImageFont.truetype(str(tim_font(FONT[ten])), int(co)).getlength(" ".join(p["chu"] for p in ds)) / 1080)
            h, cx = co * .8 / 1920, c.get("x") if c.get("x") is not None else .5
            g0, g1, ya = cx - w / 2, cx + w / 2, y + co * .18 / 1920
            y += co * 1.16 / 1920
            dt = max(0, min(x1, g1) - max(x0, g0)) * max(0, min(y1, ya + h) - max(y0, ya))
            if dt > .18 * (x1 - x0) * (y1 - y0):
                return round(t, 1)
        return None
    with ThreadPoolExecutor(3) as ex:
        return [x for x in ex.map(mot, [c for c in K.get("chu", []) if not c.get("sau_dau")]) if x is not None]


def kiem(ten, video, f_ke_hoach):
    """Đo thật trên video đã xuất. Kết quả nhớ theo đúng tệp video đó."""
    luu, ma = DUNG / ten / "kiem.json", ma_file(video, "k2")
    cu = doc(luu)
    if cu and cu.get("ma") == ma:
        return cu
    tt = thong_tin(video)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-hwaccel", "auto", "-i", str(video), "-vf", "scale=180:-2,blackdetect=d=0.12:pic_th=0.98:pix_th=0.05",
                        *(["-af", "ebur128=framelog=quiet"] if tt["co_tieng"] else ["-an"]), "-f", "null", "-"], capture_output=True, creationflags=AN).stderr.decode("utf-8", "replace")
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    lufs = float(m[-1]) if m else None
    K = doc(f_ke_hoach)
    moc = Moc(K["doan"])
    den = [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r)]
    duoc = [moc(c["luc"]) for c in K.get("chuyen", []) if c["kieu"] in ("mo_den", "giay", "quat")]
    la = [round(a, 1) for a, b in den if b < tt["dai"] - .15 and not any(a - .8 <= x <= b + .8 for x in duoc) and a > .15]
    try:
        che, do_duoc = che_mat(K, f_ke_hoach.parent, moc), True
    except Exception as e:
        print("Chưa dò được mặt:", e, flush=True)
        che, do_duoc = [], False
    gio = lambda ds: ", ".join(f"{int(x // 60)}:{x % 60:04.1f}" for x in ds[:4])
    dai_du, co_tieng = abs(tt["dai"] - moc.tong) < .4, lufs is not None and lufs > -45
    kq = {"ma": ma, "dai": tt["dai"], "w": tt["w"], "h": tt["h"], "lufs": lufs, "muc": [
        {"dat": dai_du and co_tieng, "chu": "Đủ hình và tiếng" if dai_du and co_tieng else "Không nghe thấy tiếng" if not co_tieng else f"Video dài {tt['dai']:.1f} giây, dự án hiện dài {moc.tong:.1f} giây"},
        {"dat": do_duoc and not che, "chu": "Chưa dò được mặt trong video này" if not do_duoc else f"Chữ có thể che mặt ở {gio(che)}" if che else "Chữ không che mặt", "luc": che[:1]},
        {"dat": not la, "chu": f"Có khung đen ở {gio(la)}" if la else "Không có khung đen lạ", "luc": la[:1]}]}
    luu.parent.mkdir(parents=True, exist_ok=True)
    ghi(luu, kq)
    return kq
