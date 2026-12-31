"""Học cách edit từ nhiều clip mẫu. Mỗi clip được đo thành một phiếu số liệu, không lưu hình hay nhạc của clip.

python hoc.py            đo mọi clip mới trong 'Video mẫu' rồi tổng hợp
python hoc.py --xem      in bảng tổng hợp
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

from chung import (AN, CACHE, DUOI_VIDEO, GOC, MAU, NGUYEN_TAC, PY, VIDEO_MAU, chay_con, doc, doc_khung, ghi, ma_file, noi, thong_tin)

FPS = 15


def vung_chu(k):
    """Mặt nạ thô của chữ chồng lên hình: nét nhỏ, tương phản mạnh, xếp thành hàng ngang."""
    x = cv2.cvtColor(k, cv2.COLOR_RGB2GRAY)
    h, w = x.shape
    g = cv2.morphologyEx(x, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
    b = (g > 90).astype(np.uint8)
    b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, np.ones((3, max(9, w // 22)), np.uint8))
    m = np.zeros_like(b)
    n, _, st, _ = cv2.connectedComponentsWithStats(b)
    for x0, y0, bw, bh, s in st[1:]:
        if .012 * h < bh < .13 * h and bw > 1.8 * bh and bw > .1 * w and s > .5 * bw * bh and (g[y0:y0 + bh, x0:x0 + bw] > 90).mean() > .28:
            m[y0:y0 + bh, x0:x0 + bw] = 1
    return m


def do_clip(f):
    tt = thong_tin(f)
    ty = 480 / max(tt["w"], tt["h"])
    w, h = int(tt["w"] * ty) // 2 * 2, int(tt["h"] * ty) // 2 * 2
    khung, chu, his = [], [], []
    for i, k in enumerate(doc_khung(f, FPS, w, h)):
        khung.append(cv2.resize(k, (48, 48), interpolation=cv2.INTER_AREA).astype(np.int16))
        hs = cv2.calcHist([cv2.cvtColor(cv2.resize(k, (96, 96)), cv2.COLOR_RGB2HSV)], [0, 1, 2], None, [8, 4, 4], [0, 180, 0, 256, 0, 256]).ravel()
        his.append(hs / hs.sum())
        if i % 3 == 0:
            chu.append(cv2.resize(vung_chu(k), (27, 48), interpolation=cv2.INTER_AREA))
    F, H = np.stack(khung), np.stack(his)
    d = np.abs(np.diff(F, axis=0)).mean((1, 2, 3)) / 255
    c = 1 - np.minimum(H[1:], H[:-1]).sum(1)
    cung = []
    for i in range(len(d)):
        lan = np.delete(d[max(0, i - 6):i + 7], min(i, 6))
        if d[i] > .05 and d[i] > 3 * np.median(lan) + .015 and d[i] >= .95 * lan.max() and c[i] > .16:
            if not cung or (i + 1) / FPS - cung[-1] > .2:
                cung.append((i + 1) / FPS)
    mem, buoc = [], FPS // 2
    for i in range(0, len(F) - 2 * buoc, 2):
        t0, t1 = i / FPS, (i + buoc) / FPS
        kh = 1 - np.minimum(H[i], H[i + buoc]).sum()
        yen = d[max(0, i - 4):i + 1].mean() if i else 0
        if kh > .5 and yen < .05 and not any(t0 - .15 <= q <= t1 + .15 for q in cung) and (not mem or t0 - mem[-1] > .9):
            mem.append((t0 + t1) / 2)
    # chữ: có mặt, vị trí, số lần đổi
    C = np.stack(chu).astype(np.float32)
    co = C.sum((1, 2)) > 6
    doi = [i * 3 / FPS for i in range(1, len(C)) if co[i] and np.abs(C[i] - C[i - 1]).sum() > .6 * max(6, C[i].sum())]
    doi = [t for i, t in enumerate(doi) if i == 0 or t - doi[i - 1] > .3]
    hang = C.sum(2).sum(0)
    su_kien = sorted(cung + mem + doi)
    su_kien = [t for i, t in enumerate(su_kien) if i == 0 or t - su_kien[i - 1] > .35]
    moc = [0, *sorted(cung + mem), tt["dai"]]
    canh = np.diff(moc)
    p = {"nguon": f.name, "cach_do": "máy đo", "dai": round(tt["dai"], 2), "doc": tt["h"] > tt["w"],
         "canh_tb": round(float(canh.mean()), 2), "canh_giua": round(float(np.median(canh)), 2),
         "canh_bien_thien": round(float(canh.std() / canh.mean()), 2) if len(canh) > 2 else None,
         "canh_dau": round(float(canh[0]), 2), "so_canh": len(canh), "luc_cat": [round(q, 2) for q in cung], "luc_mem": [round(q, 2) for q in mem], "luc_doi_chu": [round(q, 2) for q in doi],
         "nhip_hinh": round(tt["dai"] / (len(su_kien) + 1), 2),
         "ti_le_chuyen_mem": round(len(mem) / max(1, len(mem) + len(cung)), 2),
         "chu_phu": round(float(co.mean()), 2), "chu_dau": round(float(np.argmax(co) * 3 / FPS), 2) if co.any() else None,
         "chu_y": round(float((hang * (np.arange(len(hang)) + .5)).sum() / hang.sum() / len(hang)), 2) if co.mean() > .1 else None,
         "sang": round(float(F.mean() / 255), 2), "mau": round(float(((F.max(3) - F.min(3)) / np.maximum(F.max(3), 1)).mean()), 2)}
    if tt["co_tieng"]:
        am_thanh(f, p, sorted(cung + mem))
    return p, [cv2.resize(x.astype(np.uint8), (224, 224)) for x in F[FPS // 2::FPS]], tt


def am_thanh(f, p, cat):
    import subprocess
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-vn", "-af", "ebur128", "-f", "null", "-"], capture_output=True, creationflags=AN)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode("utf-8", "replace"))
    p["lufs"] = float(m[-1]) if m else None
    ra = CACHE / f"nhip_{ma_file(f)}.json"
    r = subprocess.run([str(PY), str(GOC / "beats.py"), str(f), "-o", str(ra)], capture_output=True, creationflags=AN)
    if r.returncode == 0 and (b := doc(ra)):
        p["bpm"] = b["bpm"]
        nh = np.array(b["beats"])
        if len(cat) >= 4 and len(nh) > 4:
            trung = np.mean([np.abs(nh - t).min() < .09 for t in cat])
            ngau = min(1, .18 * b["bpm"] / 60)         # tỉ lệ trùng nếu cắt ngẫu nhiên
            p["cat_theo_nhac"] = round(float(max(0, (trung - ngau) / (1 - ngau))), 2)


def do_mot(f):
    """Đo một clip và lưu phiếu. Chạy được song song vì mỗi clip một file riêng."""
    p, _, _ = do_clip(Path(f))
    p["dang"] = Path(f).parent.name
    p["ma"] = ma_file(f)
    ghi(MAU / f"{p['ma']}.json", p)
    return p["nguon"]


def hoc():
    files = [f for f in VIDEO_MAU.rglob("*") if f.suffix.lower() in DUOI_VIDEO]
    CACHE.mkdir(parents=True, exist_ok=True)
    moi = [f for f in files if not (MAU / f"{ma_file(f)}.json").exists()]
    with ProcessPoolExecutor(2) as ex:
        for i, ten in enumerate(ex.map(do_mot, map(str, moi))):
            noi(.7 * (i + 1) / len(moi), f"Đã đo {ten[:50]}")
    viec = [{"file": str(f), "ra": str(CACHE / f"mau_{ma_file(f)}.json"), "tieng": "vi"} for f in files]
    viec = [v for v in viec if not Path(v["ra"]).exists()]
    if viec:
        ghi(CACHE / "viec_mau.json", viec)
        chay_con("nghe.py", CACHE / "viec_mau.json", bao=lambda s: noi(.7 + .25 * float(s.split()[1]), s.split(" ", 2)[2]) if s.startswith("@@") else None)
    for f in files:
        ho_so, loi = MAU / f"{ma_file(f)}.json", doc(CACHE / f"mau_{ma_file(f)}.json", {"cau": []})
        p = doc(ho_so)
        tu = [w for c in loi["cau"] for w in c["tu"]]
        p["ti_le_noi"] = round(min(1, sum(w["e"] - w["s"] for w in tu) / p["dai"]), 2)
        if len(tu) > 15:
            g = np.array([b["s"] - a["e"] for a, b in zip(tu, tu[1:])])
            p["tu_moi_giay"] = round(len(tu) / max(1, tu[-1]["e"] - tu[0]["s"]), 2)
            p["lang_giu_lai"] = round(float(np.percentile(np.maximum(g, 0), 95)), 2)
        ghi(ho_so, p)
    tong_hop()
    noi(1, f"Đã học {len(moi)} clip mới, tổng cộng {len(files)} clip")

TEN = {"nhip_hinh": "Đổi hình hoặc chữ mỗi (giây)", "canh_giua": "Độ dài cảnh ở giữa (giây)", "canh_dau": "Cảnh đầu dài (giây)",
       "ti_le_chuyen_mem": "Tỉ lệ chuyển cảnh mềm", "chu_phu": "Phần thời lượng có chữ", "chu_dau": "Chữ đầu tiên hiện lúc (giây)",
       "chu_y": "Vị trí chữ (0 đỉnh, 1 đáy)", "bpm": "Nhịp nhạc (BPM)", "cat_theo_nhac": "Mức cắt theo nhạc", "lang_giu_lai": "Khoảng lặng giữ lại (giây)",
       "tu_moi_giay": "Tốc độ nói (từ/giây)", "dai": "Thời lượng (giây)", "lufs": "Độ to (LUFS)"}


def tong_hop():
    ds = [doc(f) for f in sorted(MAU.glob("*.json"))]
    nhom = {n: [d for d in ds if d.get("dang") == n] for n in sorted({d.get("dang") or "khac" for d in ds})}
    ra = {"so_clip": len(ds), "nhom": {}}
    for n, l in nhom.items():
        ra["nhom"][n] = {"so_clip": len(l), "nguon": [d["nguon"] for d in l], "so_lieu": {}}
        for k, ten in TEN.items():
            v = [float(d[k]) for d in l if d.get(k) is not None]
            if v:
                ra["nhom"][n]["so_lieu"][k] = {"ten": ten, "tu": round(float(np.percentile(v, 20)), 2), "giua": round(float(np.median(v)), 2),
                                               "den": round(float(np.percentile(v, 80)), 2), "so_clip": len(v)}
    ghi(NGUYEN_TAC, ra)
    return ra


def tham_khao(khoa, ti_le_noi, nhung=None, dai=None, tran=.35):
    """Giá trị nên dùng cho video mới: trung vị có trọng số theo độ giống về nội dung.
    Không clip nào được chiếm quá `tran` trọng số, nên kết quả không thể là bản sao của một clip."""
    v, w, ten = [], [], []
    for f in MAU.glob("*.json"):
        d = doc(f)
        if d.get(khoa) is None:
            continue
        x = np.exp(-((d.get("ti_le_noi", 0) - ti_le_noi) / .3) ** 2)
        if nhung is not None and d.get("nhung"):
            x *= np.exp((float(np.dot(nhung, d["nhung"])) - .75) * 6)
        if dai:
            x *= np.exp(-(np.log(d["dai"] / dai) / 1.2) ** 2)
        v.append(float(d[khoa])); w.append(x + 1e-3); ten.append(d["nguon"])
    if not v:
        return None
    w = np.array(w) / sum(w)
    for _ in range(20):
        w = np.minimum(w, max(tran, 1 / len(w)))
        w /= w.sum()
    o = np.argsort(v)
    vs, ws = np.array(v)[o], w[o]
    tl = np.cumsum(ws) - ws / 2
    q = lambda p: float(np.interp(p, tl, vs))
    return {"giua": q(.5), "tu": q(.2), "den": q(.8), "so_clip": len(v), "gan_nhat": [ten[i] for i in np.argsort(-w)[:3]]}


if __name__ == "__main__":
    if "--xem" in sys.argv:
        print(json.dumps(tong_hop(), ensure_ascii=False, indent=1))
    else:
        hoc()
