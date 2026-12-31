"""Xem kỹ từng clip thô: nét, rung, sáng, mặt người, nội dung cảnh, lời nói. Kết quả lưu cache theo file.

python phan_tich.py <thư mục hoặc file> ...
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from chung import (CACHE, DUOI_ANH, DUOI_VIDEO, GOC, chay_con, doc, doc_khung, doc_tieng, ghi, ma_file, noi, thong_tin)

BAN = "4"      # đổi khi sửa cách đo, để bỏ cache cũ
FPS = 4
VAI = {        # vai trò của cảnh, dùng để xếp mạch kể
    "nguoi_noi": ["a person talking to the camera", "a person sitting and speaking, front view"],
    "soi_da_dau": ["a microscope view of a scalp with hair roots", "a hairdresser scanning a customer's scalp with a handheld camera"],
    "goi_dau": ["a person lying down having their hair washed in a salon sink", "hair being washed with foam and water"],
    "u_toc": ["applying hair dye or treatment cream to hair with a brush", "a customer wearing a plastic hair cap"],
    "massage": ["a head massage in a spa", "hands massaging a scalp"],
    "chan_toc_bac": ["a close-up of grey hair roots at the parting"],
    "ket_qua": ["a beauty shot of long shiny smooth black hair", "the back of a head with neat black hair"],
    "san_pham": ["a photo of a product bottle or package", "a hand holding a product bottle"],
    "khong_gian": ["an empty hair salon interior", "a wide shot of a shop front"],
    "man_hinh": ["a screenshot of a phone or computer screen"],
}


class NhinHinh:
    """SigLIP2: so khung hình với chữ, hiểu cả tiếng Việt."""

    def __init__(self):
        import torch
        from transformers import AutoModel, AutoProcessor
        self.t = torch
        self.d = "cuda" if torch.cuda.is_available() else "cpu"
        ten = "google/siglip2-base-patch16-224"
        self.p = AutoProcessor.from_pretrained(ten)
        self.m = AutoModel.from_pretrained(ten, dtype=torch.float16 if self.d == "cuda" else torch.float32).to(self.d).eval()

    @staticmethod
    def _ra(o):
        return o if hasattr(o, "norm") else o.pooler_output

    def hinh(self, ds):
        ra = []
        with self.t.inference_mode():
            for i in range(0, len(ds), 32):
                x = self.p(images=ds[i:i + 32], return_tensors="pt").to(self.d)
                x["pixel_values"] = x["pixel_values"].to(self.m.dtype)
                v = self._ra(self.m.get_image_features(**x)).float()
                ra.append((v / v.norm(dim=-1, keepdim=True)).cpu().numpy())
        return np.concatenate(ra)

    def chu(self, ds):
        with self.t.inference_mode():
            x = self.p(text=[s.lower() for s in ds], padding="max_length", max_length=64, truncation=True, return_tensors="pt").to(self.d)
            v = self._ra(self.m.get_text_features(**x)).float()
            return (v / v.norm(dim=-1, keepdim=True)).cpu().numpy()


def tim_file(ds):
    ra = []
    for d in map(Path, ds):
        ra += sorted(x for x in d.rglob("*") if x.suffix.lower() in DUOI_VIDEO | DUOI_ANH) if d.is_dir() else [d]
    return ra


def noi_luu(f):
    return CACHE / f"{ma_file(f, BAN)}.json"


def do_hinh(f, tt, mat_do):
    """Đo từng mẫu khung hình, trả về bảng số và các khung cần nhận nội dung."""
    ty = 480 / max(tt["w"], tt["h"])
    w, h = int(tt["w"] * ty) // 2 * 2, int(tt["h"] * ty) // 2 * 2
    do_mat = cv2.FaceDetectorYN.create("onnx", np.fromfile(GOC / "mo_hinh" / "yunet.onnx", np.uint8), np.empty(0, np.uint8), (w, h), .7)
    truoc, bang, khung = None, [], []
    for i, k in enumerate(doc_khung(f, FPS, w, h)):
        x = cv2.cvtColor(k, cv2.COLOR_RGB2GRAY)
        net = float(cv2.Laplacian(x, cv2.CV_32F).var())
        nho = cv2.resize(x, (w // 4, h // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
        lia, dong = 0., 0.
        if truoc is not None:
            (dx, dy), _ = cv2.phaseCorrelate(truoc, nho)
            lia = float(np.hypot(dx, dy) * 4 / w)                    # máy lia, tính theo bề ngang khung
            dong = float(np.abs(nho - truoc).mean() / 255)            # tổng chuyển động
        truoc = nho
        mat = None
        if i % 2 == 0 or mat_do:
            _, m = do_mat.detect(cv2.cvtColor(k, cv2.COLOR_RGB2BGR))
            if m is not None:
                a = max(m, key=lambda q: q[2] * q[3])
                mat = [round(float(v), 3) for v in (a[0] / w, a[1] / h, a[2] / w, a[3] / h)]
        elif bang:
            mat = bang[-1]["mat"]
        hsv = cv2.cvtColor(cv2.resize(k, (64, 64)), cv2.COLOR_RGB2HSV)
        bang.append({"t": i / FPS, "net": net, "lia": lia, "dong": dong, "sang": float(x.mean() / 255),
                     "chay": float((x > 250).mean()), "toi": float((x < 12).mean()), "mau": float(hsv[..., 1].mean() / 255), "mat": mat})
        if i % FPS == FPS // 2:
            khung.append((i, cv2.resize(k, (224, 224), interpolation=cv2.INTER_AREA)))
    return bang, khung


def phan_tich(files, bao=noi, nghe=True):
    thieu = [f for f in files if not noi_luu(f).exists()]
    if thieu:
        nh = NhinHinh()
        ten_vai = list(VAI)
        vv = np.stack([nh.chu(VAI[v]).mean(0) for v in ten_vai])
        for n, f in enumerate(thieu):
            bao(.05 + .6 * n / len(thieu), f"Xem clip {n + 1}/{len(thieu)}: {f.name}")
            anh = f.suffix.lower() in DUOI_ANH
            if anh:
                k = cv2.imdecode(np.fromfile(f, np.uint8), cv2.IMREAD_UNCHANGED)
                trong = k.ndim == 3 and k.shape[2] == 4 and (k[..., 3] < 20).mean() > .1
                if k.ndim == 3 and k.shape[2] == 4:
                    a = k[..., 3:] / 255.
                    k = (k[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
                k = cv2.cvtColor(k, cv2.COLOR_BGR2RGB if k.ndim == 3 else cv2.COLOR_GRAY2RGB)
                tt = {"dai": 0, "w": k.shape[1], "h": k.shape[0], "fps": 0, "co_tieng": False, "tach_nen": bool(trong)}
                bang, khung = [], [(0, cv2.resize(k, (224, 224), interpolation=cv2.INTER_AREA))]
            else:
                tt = thong_tin(f)
                bang, khung = do_hinh(f, tt, tt["dai"] < 60)
            if not khung:
                k0 = next(iter(doc_khung(f, FPS, 224, 224)))
                khung = [(0, k0)]
            e = nh.hinh([k for _, k in khung])
            d = e @ vv.T
            p = np.exp((d - d.max(1, keepdims=True)) * 60)
            p /= p.sum(1, keepdims=True)
            CACHE.mkdir(parents=True, exist_ok=True)
            np.save(noi_luu(f).with_suffix('.npy'), e.astype(np.float16))
            ghi(noi_luu(f), {"file": str(f), "ten": f.name, "loai": "anh" if anh else "video", **tt, "bang": bang,
                             "nhin": [{"t": i / FPS, "vai": dict(zip(ten_vai, map(lambda q: round(float(q), 3), r)))} for (i, _), r in zip(khung, p)]})
        del nh
        import gc
        import torch
        gc.collect()
        torch.cuda.empty_cache()
    # Lời nói: chỉ nghe clip có tiếng và chưa nghe
    viec = []
    for f in files:
        d = doc(noi_luu(f))
        if nghe and d["co_tieng"] and not noi_luu(f).with_suffix(".loi.json").exists():
            viec.append({"file": str(f), "ra": str(noi_luu(f).with_suffix(".loi.json"))})
    if viec:
        ghi(CACHE / "viec.json", viec)
        bao(.68, f"Nghe lời nói của {len(viec)} clip")
        chay_con("nghe.py", CACHE / "viec.json", bao=lambda s: bao(.68 + .27 * float(s.split()[1]), s.split(" ", 2)[2]) if s.startswith("@@") else print(s))
    ra = []
    for f in files:
        d = doc(noi_luu(f))
        d["ma"] = noi_luu(f).stem
        d["loi"] = doc(noi_luu(f).with_suffix(".loi.json"), {"cau": [], "giay_noi": 0})
        so_tu = sum(len(c["tu"]) for c in d["loi"]["cau"])
        co_mat = np.mean([b["mat"] is not None for b in d["bang"]]) if d["bang"] else 0
        d["ti_le_mat"] = float(co_mat)
        d["la_nguoi_noi"] = bool(so_tu >= 25 and so_tu / max(1, d["dai"]) > .8 and co_mat > .45)
        ra.append(d)
    return ra


def nhung(d):
    return np.load(CACHE / f"{d['ma']}.npy").astype(np.float32)


def muc_giong(f):
    """Độ to từng 50 ms (dB) của tiếng gốc, để cắt đúng chỗ lặng."""
    a = doc_tieng(f, loc="highpass=f=100")
    n = len(a) // 800
    return 10 * np.log10((a[:n * 800].reshape(n, 800) ** 2).mean(1) + 1e-10)


if __name__ == "__main__":
    for d in phan_tich(tim_file(sys.argv[1:])):
        vai = {}
        for x in d["nhin"]:
            v = max(x["vai"], key=x["vai"].get)
            vai[v] = vai.get(v, 0) + 1
        print(f"{d['ten']}: {d['dai']:.1f}s mặt {d['ti_le_mat']:.0%} người nói={d['la_nguoi_noi']} câu={len(d['loi']['cau'])} cảnh={vai}")
