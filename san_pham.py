"""Video sản phẩm không người nói, kể bằng chất liệu, cắt thẳng, màu theo bao bì, ít hoặc không chữ.

Không dùng lời nói. App xem từng clip, tìm quãng đẹp cho từng vai cảnh (mở đầu, cận nhãn, kết cấu, chảy, lên da, kết),
rồi ráp theo họ phong cách hợp với màu của chính tư liệu. Kết quả cùng dạng kế hoạch với promotion và customer.
"""
import re
import unicodedata
from functools import lru_cache

import cv2
import numpy as np

from chung import CACHE, DU_AN, GOC, Path, chay, doc, doc_khung, doc_tieng, ghi, noi
from dao_dien import DANH_MUC
from phan_tich import NhinHinh, nhung, phan_tich, tim_file

VAI = {
    "hero": ["a cosmetic bottle standing alone on a clean background, product shot", "a skincare product on a pedestal in a studio"],
    "nhan": ["an extreme close-up of the label and logo on a cosmetic bottle", "a macro shot of the cap and pump of a skincare bottle"],
    "ket_cau": ["a macro shot of thick cream texture with swirls and ridges", "a spatula spreading white cream, close-up"],
    "chay": ["serum or oil being poured in a glossy stream", "a drop of liquid falling into liquid, macro"],
    "bot": ["soap foam and bubbles, macro shot"],
    "da": ["fingers applying cream on skin", "a hand rubbing lotion on the back of a hand"],
    "toc": ["hands applying product to wet hair", "long shiny hair, close-up"],
    "nguyen_lieu": ["a macro shot of a flower blooming", "macro shot of leaves, crystals or fruit"],
    "nguoi": ["a beauty model with glowing skin"],
    "khac": ["a person talking to the camera", "a screenshot of a phone or computer screen", "an interior of a shop or a room", "people walking in a street"],
}
TEN_VAI = {"hero": "sản phẩm đứng riêng", "nhan": "cận nhãn", "ket_cau": "kết cấu kem", "chay": "chất lỏng chảy hoặc giọt rơi", "bot": "bọt", "da": "thoa lên da", "toc": "thoa lên tóc", "nguyen_lieu": "nguyên liệu", "nguoi": "người mẫu"}
HO = {"lab": "LAB, tối giản trắng xám", "tone": "TONE sáng, cả khung một màu bao bì", "dark": "TONE tối, đậm và nhanh", "science": "SCIENCE, có chữ công dụng", "texture": "TEXTURE, một cú máy kết cấu"}
# Mạch cảnh theo cong-thuc.md: (vai theo thứ tự ưu tiên, giây, ưu tiên đứng yên hay chuyển động)
MACH = {
    "lab": [("hero", 1.5, "mo"), ("nhan", 1.4, ""), ("ket_cau", .9, "dong"), ("ket_cau", 1.2, "dong"), ("chay", 1.7, "dong"), ("da|toc", 1.2, "dong"), ("da|toc|nguoi", 1.2, "dong"), ("nhan|nguyen_lieu", 1.5, ""), ("hero", 2.3, "ket")],
    "tone": [("hero", 1.8, "mo"), ("nhan", 1.5, ""), ("nguyen_lieu|chay", 1.0, "dong"), ("chay|bot", 1.4, "dong"), ("ket_cau", 1.1, "dong"), ("hero", 1.1, "dong"), ("da|toc", 1.3, "dong"), ("nhan", 1.4, ""), ("ket_cau|nguoi", 1.2, "dong"), ("hero", 2.5, "ket")],
    "dark": [("hero", 1.1, "mo"), ("nhan", .8, ""), ("ket_cau", .7, "dong"), ("hero", .8, "dong"), ("chay", .8, "dong"), ("nguyen_lieu", .7, "dong"), ("nhan", .8, ""), ("da|toc", .8, "dong"), ("bot|ket_cau", .7, "dong"), ("nguoi|hero", .9, "dong"), ("nhan", .8, ""), ("chay|ket_cau", .8, "dong"), ("hero", 2.2, "ket")],
    "science": [("hero", 1.7, "mo"), ("nhan", 1.9, ""), ("nguyen_lieu", 1.8, ""), ("ket_cau", 1.8, "dong"), ("chay", 1.8, "dong"), ("bot|ket_cau", 1.8, "dong"), ("da|toc", 1.4, "dong"), ("nguoi|da", 1.4, ""), ("hero|nhan", 1.7, ""), ("hero", 3.2, "ket")],
}
NHAC = {"lab": ["calm_soft", "beat_tape_dreams", "gc_tinh"], "tone": ["em_diu", "beat_tape_dreams", "calm_soft", "gc_em"], "dark": ["rnb_nhe", "funk_uptown_bass", "bass_nay_nay", "gc_house"],
        "science": ["calm_soft", "em_diu", "gc_tinh"], "texture": ["jazz_239", "beat_tape_dreams", "gc_groove"]}
TIENG = {"chay": ("gc_giot", -8), "ket_cau": ("gc_crunch", -15), "bot": ("chat_long", -11)}
CAN_QUAY = {"ket_cau": "lược răng cưa hoặc bay gạt qua lớp kem dày, quay từ trên xuống", "chay": "đổ kem hoặc serum thành dòng, giọt rơi, quay 60 hoặc 120 khung mỗi giây", "da": "quẹt kem lên mu bàn tay rồi xoa tán", "nhan": "cận nhãn nghiêng, máy trượt chậm", "hero": "sản phẩm đứng yên trên nền sạch, có vệt sáng quét qua"}


def mot_khung(x, w=72, h=128):
    return x[:, (x.shape[1] - w) // 2:][:, :w]


def do_mau(d):
    """Một lượt đọc nhẹ 10 khung mỗi giây: vết cắt có sẵn trong clip, màu nền và màu bao bì theo thời gian."""
    f = CACHE / f"{d['ma']}.sp1.json"
    if f.exists():
        return doc(f)
    w = max(72, round(128 * d["w"] / d["h"]))
    truoc, lech, bang = None, [], []
    for i, k in enumerate(doc_khung(d["file"], 10, w, 128)):
        k = mot_khung(k)
        x = k.astype(np.float32) / 255
        lech.append(0 if truoc is None else float(np.abs(x - truoc).mean()))
        truoc = x
        if i % 5 == 0:
            hsv = cv2.cvtColor(k, cv2.COLOR_RGB2HSV).astype(np.float32) / 255
            lab = cv2.cvtColor(x, cv2.COLOR_RGB2LAB)
            vien = np.ones((128, 72), bool)
            vien[13:115, 11:61] = False
            giua = (hsv[..., 1] > .45) & (hsv[..., 2] > .2) & ~vien
            bang.append({"t": i / 10, "nen": [float(v) for v in lab[vien].mean(0)], "bao_hoa": float(hsv[..., 1][vien].mean()), "sang": float(hsv[..., 2][vien].mean()), "mau": [float(v) for v in np.median(x[giua], 0)] if giua.sum() > 150 else None})
    lech = np.array(lech)
    cat = [i / 10 for i in range(1, len(lech)) if lech[i] > .09 and lech[i] > 3.5 * (np.median(np.r_[lech[max(1, i - 6):i], lech[i + 1:i + 7]]) + .004)]
    r = {"cat": cat, "bang": bang}
    ghi(f, r)
    return r


def gan(m, t0, t1, khoa):
    q = [b[khoa] for b in m["bang"] if t0 - .3 <= b["t"] <= t1 + .3 and b[khoa] is not None]
    return np.mean(q, 0) if q else np.mean([b[khoa] for b in m["bang"] if b[khoa] is not None] or [0], 0)


def soft_light(c, k, n=7):
    """Phủ màu bao bì kiểu soft light, viết thành đường cong từng kênh để khung xem và bản xuất dùng chung một bộ lọc."""
    ra = []
    for kenh, s in zip("rgb", c):
        diem = []
        for b in np.linspace(0, 1, n):
            D = np.sqrt(b) if b > .25 else ((16 * b - 12) * b + 4) * b
            v = b - (1 - 2 * s) * b * (1 - b) if s <= .5 else b + (2 * s - 1) * (D - b)
            diem.append(f"{b:.3f}/{np.clip(b + k * (v - b), 0, 1):.3f}")
        ra.append(f"{kenh}='{' '.join(diem)}'")
    return "curves=" + ":".join(ra)


def loc_mau(ho, bao_bi, bao_hoa_nen):
    if ho == "lab":      # nền đã xám sẵn thì giữ màu bao bì, chỉ kéo nhạt khi nền lòe loẹt
        return f"eq=saturation={np.clip(.1 / max(.02, bao_hoa_nen), .6, 1):.2f}:contrast=0.98:brightness=0.02:gamma=1.03"
    goc = {"tone": "eq=saturation=1:contrast=1.02:brightness=0:gamma=1", "dark": "eq=saturation=1.06:contrast=1.06:brightness=-0.01:gamma=0.97",
           "science": "eq=saturation=1:contrast=1.02:brightness=0.02:gamma=1", "texture": "eq=saturation=0.97:contrast=1.01:brightness=0.01:gamma=1"}[ho]
    return goc + ("," + soft_light(bao_bi, .15) if ho in ("tone", "dark") and bao_bi is not None else "")


def vung_trong(d, t, z, cao=.07, dai=1.4):
    """Dải ngang trống nhất để đặt chữ, tránh sản phẩm. Trả (vị trí dọc, độ sáng nền, độ rối)."""
    w = max(180, round(320 * d["w"] / d["h"]))
    ks = [mot_khung(k, 180, 320) for k in doc_khung(d["file"], 2, w, 320, max(0, t), max(.6, dai))]
    if not ks:
        return .12, .5, 1
    r = []
    for y in (*np.arange(.07, .3, .02), *np.arange(.74, .92, .03)):
        a, b = [int((.5 + (v - .5) / z) * 320) for v in (y - cao / 2, y + cao / 2)]
        q = [k[a:b, 28:152].astype(np.float32).mean(2) / 255 for k in ks]
        roi = max(float(np.abs(np.diff(x, axis=1)).mean() + np.abs(np.diff(x, axis=0)).mean() + .25 * x.std()) for x in q)
        for k in ks:      # khác màu với nền hai bên tức là đang đè lên sản phẩm
            v = k[a:b].astype(np.float32) / 255
            roi = max(roi, .5 * float(np.abs(v[:, 40:140].mean((0, 1)) - np.concatenate([v[:, :14], v[:, -14:]], 1).mean((0, 1))).max()))
        r.append((roi + (.004 if y > .5 else 0), float(y), float(np.mean(q))))
    roi, y, s = min(r)
    return round(y, 3), s, roi


@lru_cache(None)
def vao_nhac(ten):
    """Giây nhạc đã lên đủ, để video ngắn không mở bằng đoạn dạo gần như im."""
    x = doc_tieng(GOC / "am_thanh" / "nhac" / DANH_MUC["nhac"][ten]["tep"], 8000)
    e = np.sqrt((x[:len(x) // 4000 * 4000].reshape(-1, 4000) ** 2).mean(1))
    muc = np.median(e)
    i = next((i for i in range(len(e) - 8) if e[i:i + 8].mean() > .85 * muc and e[i] > .7 * muc), 0)
    return i / 2 if i / 2 < 60 else 0


def khoi_chu(chu, d, t, z, luc, den, tong_kieu):
    """Chữ nhỏ, không bóng, đặt vào vùng trống. *từ* là phần đậm."""
    y, s, roi = vung_trong(d, t, z, .085 if "|" in chu else .07, den - luc)
    mau = "den" if s > .5 else "trang"
    if tong_kieu == "ten":
        ten, _, phu = (x.strip() for x in chu.partition("|"))
        dong = [{"chu": ten, "kieu": "inter", "mau": mau, "co": int(min(66, 800 / (.68 * max(1, len(ten))))), "vao": "mo", "dai": .5}]
        if phu:
            dong.append({"chu": phu, "kieu": "mont", "mau": mau, "co": int(min(34, 860 / (.68 * len(phu)))), "vao": "mo", "dai": .5, "luc": round(luc + .25, 3)})
    else:
        manh = [{"chu": q.strip("* "), "kieu": "mont_dam" if q[0] == "*" else "mont", "mau": mau} for q in re.split(r"(\*[^*]+\*)", chu) if q.strip("* ")]
        co = int(min(46, 860 / (.7 * sum(len(q["chu"]) + 1 for q in manh))))
        dong = [{"chu": " ".join(q["chu"] for q in manh), "doan": [{**q, "co": co} for q in manh], "kieu": "mont", "mau": mau, "co": co, "vao": "tung_chu"}]
    return {"luc": round(luc, 3), "den": round(den, 3), "y": y, "dong": dong, "nhom": tong_kieu}, roi


def lap_san_pham(thu_muc, ten=None, them=(), ho=None, ten_sp="", chu=(), nhat_ky=(), bao=noi):
    files = [f for t in (thu_muc, *them) for f in tim_file([t])]
    ds = [d for d in phan_tich(files, bao, nghe=False) if d["loai"] == "video" and d["dai"] >= .8 and d["bang"]] if files else []
    if not ds:
        raise SystemExit(f"Không có video nào trong {thu_muc}")
    bao(.7, "Tìm quãng đẹp trong từng clip")
    nh = NhinHinh()
    ten_vai = list(VAI)
    vv = np.stack([nh.chu(VAI[v]).mean(0) for v in ten_vai])
    del nh
    for i, d in enumerate(ds):
        bao(.72 + .2 * i / len(ds), f"Đo màu và nhịp clip {i + 1}/{len(ds)}")
        d["_id"], d["_m"], d["_e"] = f"c{i:02d}", do_mau(d), nhung(d)
        q = d["_e"] @ vv.T
        p = np.exp((q - q.max(1, keepdims=True)) * 60)
        d["_v"] = p / p.sum(1, keepdims=True)
        d["_tv"] = np.array([n["t"] for n in d["nhin"]])
    bo = [d["ten"] for d in ds if d["_v"][:, ten_vai.index("khac")].mean() > .6 or d["ti_le_mat"] > .5 and d["_v"][:, ten_vai.index("nguoi")].mean() < .4]
    dung = [d for d in ds if d["ten"] not in bo]
    if not dung:
        raise SystemExit("Các clip này không giống cảnh quay sản phẩm. Nếu có người nói, hãy chọn dạng Promotion hoặc Khách hàng.")
    bao(.93, "Chọn cảnh và ráp mạch")

    # Nhóm màu chính của tư liệu: clip lệch hẳn tông sẽ ít được chọn
    nen = {d["_id"]: gan(d["_m"], 0, d["dai"], "nen") for d in dung}
    bh = {d["_id"]: float(gan(d["_m"], 0, d["dai"], "bao_hoa")) for d in dung}
    sg = {d["_id"]: float(gan(d["_m"], 0, d["dai"], "sang")) for d in dung}
    giong = lambda a, b: float(np.exp(-(np.linalg.norm((np.asarray(a) - b) * [.6, 1, 1]) / 22) ** 2))
    def hop(i):      # người dùng chọn họ thì ưu tiên nhóm clip có màu hợp họ đó
        return {"lab": 1 - 1.6 * bh[i], "dark": 1 - 1.5 * sg[i], "tone": bh[i]}.get(ho, 1)
    la_sp = lambda d: d["_v"][:, [ten_vai.index("hero"), ten_vai.index("nhan")]].sum(1).mean() > .5
    sp = [d for d in dung if la_sp(d)] or dung
    tam = max(sp, key=lambda c: sum(giong(nen[c["_id"]], nen[d["_id"]]) * min(d["dai"], 8) for d in sp) * max(.05, hop(c["_id"])))
    nhom = [d for d in dung if giong(nen[tam["_id"]], nen[d["_id"]]) > .5]
    bh_, sg_ = np.mean([bh[d["_id"]] for d in nhom]), np.mean([sg[d["_id"]] for d in nhom])
    tu_chon = not ho
    if not ho:
        vai_tb = np.mean([d["_v"].mean(0) for d in dung], 0)
        co_sp = vai_tb[ten_vai.index("hero")] + vai_tb[ten_vai.index("nhan")]
        ho = "science" if chu else "texture" if len(dung) <= 2 and co_sp < .4 else "dark" if sg_ < .33 else "lab" if bh_ < .2 else "tone"
    so_quang = lambda ds: sum(min(4, int(d["dai"] / (1 if ho == "dark" else 1.6)) or 1) for d in ds)      # số quãng khác nhau tư liệu cho được
    kho_sp = []      # cảnh sản phẩm: lấy từ clip gần tông nhất, đủ khoảng 10 quãng thì thôi
    for d in sorted(dung, key=lambda d: -giong(nen[tam["_id"]], nen[d["_id"]]) - (1 if la_sp(d) else 0)):
        if so_quang(kho_sp) >= 10 and d not in nhom:
            break
        kho_sp.append(d)
    mau_ds = [b["mau"] for d in ([d for d in nhom if la_sp(d)] or nhom) for b in d["_m"]["bang"] if b["mau"]]
    bao_bi = np.median(mau_ds, 0) if mau_ds else None

    # Nhạc trước, vì họ tối cắt theo nửa phách
    da_nghe = [b for x in nhat_ky[-3:] for b in x.get("nhac", [])]
    kho_nhac = [x for x in NHAC[ho] if DANH_MUC["nhac"].get(x, {}).get("loi_hat") == "không"]
    bai = min(kho_nhac, key=lambda x: (x in da_nghe, kho_nhac.index(x)))
    nua = 30 / DANH_MUC["nhac"][bai]["bpm"]

    def cua_so(vai, dai, kieu, dung_roi, truoc, sau_cung):
        """Quãng tốt nhất cho một vai. Trả (điểm, độ đúng vai, clip, giây)."""
        tot, iv = None, [ten_vai.index(v) for v in vai.split("|")]
        for d in dung if set(vai.split("|")) - {"hero", "nhan"} else kho_sp:
            for t in np.arange(0, d["dai"] - dai - .06, .25) if d["dai"] - dai > .06 else ():
                e = t + dai
                if any(t - .05 < c < e + .1 for c in d["_m"]["cat"]) or any(i == d["_id"] and t < b - .02 and a + .02 < e for i, a, b in dung_roi):
                    continue
                k = np.abs(d["_tv"] - (t + e) / 2).argmin()
                trong = (d["_tv"] >= t) & (d["_tv"] <= e)
                trong[k] = True
                r = float(d["_v"][trong][:, iv].sum(1).mean())
                q = [b for b in d["bang"] if t - .13 <= b["t"] <= e + .13]
                net = min(1.2, np.median([b["net"] for b in q]) / (np.percentile([b["net"] for b in d["bang"]], 75) + 1e-6))
                dong, lia = np.mean([b["dong"] for b in q[1:]] or [0]), np.mean([b["lia"] for b in q])
                sang = [b["sang"] for b in q]
                s = r + .25 * net - 1.5 * max(0, lia - .04) - .4 * np.mean([b["chay"] for b in q]) - (.5 if np.mean(sang) < .06 else 0)
                s += .6 * giong(nen[tam["_id"]], gan(d["_m"], t, e, "nen"))
                s += {"mo": .8 * min(.5, max(sang) - min(sang)) + 2 * min(.06, dong), "ket": -5 * min(.08, dong) + .15 * (e > d["dai"] * .55), "dong": 3 * min(.08, dong)}.get(kieu, 0)
                lan = sum(i == d["_id"] for i, _, _ in dung_roi)
                s -= .28 * lan + (.45 if truoc and truoc["_id"] == d["_id"] else 0) + (.45 if sau_cung and sau_cung["_id"] == d["_id"] else 0)
                if truoc:
                    s -= max(0, float(d["_e"][k] @ truoc["_ev"]) - .85) * 1.5
                if tot is None or s > tot[0]:
                    tot = (s, r, d, float(t), d["_e"][k])
        return tot

    thieu, chon, dung_roi = [], [], []
    if ho == "texture":
        for _ in range(2):
            dai_max = max(d["dai"] for d in dung)
            c = cua_so("ket_cau|chay|bot|da|toc", min(6.5, max(1.5, dai_max - .1)), "dong", dung_roi, None, None)
            if c:
                chon.append((("ket_cau", 0, "dong"), min(6.5, max(1.5, dai_max - .1)), c))
                dung_roi.append((c[2]["_id"], c[3], c[3] + chon[-1][1]))
    else:
        mach = MACH[ho]
        co_san = so_quang(dung)
        lay = lambda c: {"_id": c[2]["_id"], "_ev": c[4]}
        kq = {}
        def dat(i, vai, bat_buoc=True):
            _, dai, kieu = mach[i]
            if ho == "dark":
                dai = max(1, round(dai / nua)) * nua
            truoc = next((lay(kq[j][2]) for j in range(i - 1, -1, -1) if j in kq), None)
            sau = lay(kq[len(mach) - 1][2]) if i == len(mach) - 2 and len(mach) - 1 in kq else None
            for g in (dai, .75 * dai, .6 * dai):
                c = cua_so(vai, g, kieu, dung_roi, truoc, sau)
                if c:
                    break
            if not c or not bat_buoc and c[1] < .35:
                return False
            kq[i] = ((vai, dai, kieu), g, c)
            dung_roi.append((c[2]["_id"], c[3], c[3] + g))
            return True
        dat(0, "hero|nhan")
        dat(len(mach) - 1, "hero", False) or dat(len(mach) - 1, "hero|nhan")      # kết bằng sản phẩm hiện trọn vẹn
        trong = []
        for i in range(1, len(mach) - 1):
            if len(kq) >= co_san:
                break
            if not dat(i, mach[i][0], False):
                v = mach[i][0].split("|")[0]
                if v not in thieu:
                    thieu.append(v)
                trong.append(i)
        for i in trong:      # vai không có tư liệu: thay bằng cảnh sản phẩm khác góc, tới khi đủ khoảng 12 giây
            if sum(x[1] for x in kq.values()) >= 12 or len(kq) >= so_quang(kho_sp):
                break
            dat(i, "nhan|hero")
        chon = [kq[i] for i in sorted(kq)]
    if not chon:
        raise SystemExit("Clip quá ngắn hoặc quá ít để dựng. Cần ít nhất vài clip dài từ 2 giây.")

    ten = unicodedata.normalize("NFD", ten or f"san-pham-{Path(thu_muc).name}").replace("đ", "d").replace("Đ", "D")
    ten = re.sub(r"[^A-Za-z0-9_-]+", "-", ten.encode("ascii", "ignore").decode()).strip("-") or "san-pham"
    ra = DU_AN / ten / f"{ten}.json"
    ra.parent.mkdir(parents=True, exist_ok=True)

    # Đoạn cắt, chuyển động máy, làm chậm
    loc = loc_mau(ho, bao_bi, bh_)
    clip, doan, sfx, lan_dung, mo_ta, l = {}, [], [], {}, [], 0
    for n, ((vai_, _, kieu), dai, (diem, dung_vai, d, t, _)) in enumerate(chon):
        vai = max(vai_.split("|"), key=lambda v: float(d["_v"][np.abs(d["_tv"] - t - dai / 2).argmin()][ten_vai.index(v)]))
        if dung_vai < .35:
            vai = max((v for v in ten_vai if v != "khac"), key=lambda v: float(d["_v"][np.abs(d["_tv"] - t - dai / 2).argmin()][ten_vai.index(v)]))
        i, tu, cham = d["_id"], t, ""
        if d["fps"] >= 49 and vai in ("ket_cau", "chay", "bot") and ho != "dark":      # quay nhanh thì phát chậm một nửa cho mượt
            i, tu, cham = f"{d['_id']}s{n}", 0.0, ", phát chậm một nửa"
            tep = ra.parent / f"cham_{i}.mp4"
            chay(["ffmpeg", "-v", "error", "-y", "-ss", f"{t + dai / 4:.3f}", "-i", d["file"], "-t", f"{dai / 2 + .15:.3f}", "-an", "-vf", "setpts=2*(PTS-STARTPTS),fps=30,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,format=yuv420p", "-c:v", "h264_nvenc", "-preset", "p5", "-cq", "14", tep])
            clip[i] = {"file": str(tep), "mau": loc}
        else:
            clip[i] = {"file": d["file"], "mau": loc}
        k = round(dai * 30)
        lia = np.mean([b["lia"] for b in d["bang"] if t <= b["t"] <= t + dai])
        m = {"mo": .05, "ket": .03}.get(kieu, .05) * (.4 if lia > .012 else 1)
        lan = lan_dung[d["_id"]] = lan_dung.get(d["_id"], 0) + 1
        z = 1 if lan == 1 or kieu == "ket" else 1.22 if lan == 2 else 1.4      # dùng lại một clip thì vào gần hơn để thành cảnh khác
        a, b = (z + m, z) if n % 3 == 2 and kieu not in ("mo", "ket") else (z, z + m)
        doan.append({"clip": i, "tu": round(tu, 3), "den": round(tu + k / 30, 3), "z0": round(a, 3), "z1": round(b, 3), "x": .5, "y": .5})
        if vai in TIENG and dung_vai >= .35 and not any(abs(l - s["luc"]) < 2 for s in sfx):
            sfx.append({"ten": TIENG[vai][0], "luc": round(l + .08, 3), "db": TIENG[vai][1]})
        mo_ta.append(f"giây {l:.1f} {TEN_VAI[vai]}: {d['ten']} từ giây {t:.1f}{cham}")
        doan[-1]["_l"], doan[-1]["_d"], doan[-1]["_t"], doan[-1]["_vai"] = l, d, t, vai
        l += k / 30
    tong, cuoi = round(l, 3), doan[-1]

    # Mở, chuyển, kết theo số đo của skill
    lop, chuyen, d0 = [], [], doan[0]
    q0 = [b["sang"] for b in d0["_d"]["bang"] if d0["_t"] <= b["t"] <= d0["_t"] + 1.5]
    co_den = max(q0, default=0) - min(q0, default=0) > .06      # cảnh đã tự có đèn đổi sáng thì không thêm hiệu ứng
    if not co_den and ho != "texture":
        lop.append({"kieu": "net_dan" if ho in ("lab", "science") else "sang_dan", "luc": 0, "den": .8 if ho in ("lab", "science") else 1.0})
    if ho in ("lab", "tone", "science") and len(doan) > 4:
        chuyen.append({"kieu": "loe" if ho == "lab" else "hoa", "luc": round(cuoi["_l"], 3), "dai": .5 if ho == "lab" else .2})
    if ho == "dark":
        for x in doan[1:]:
            if len([s for s in sfx if s["ten"] == "gc_impact"]) < 3 and x["_vai"] in ("hero", "nhan") and not any(abs(x["_l"] - s["luc"]) < 1.6 for s in sfx):
                sfx.append({"ten": "gc_impact", "luc": round(x["_l"], 3), "db": -6})
    if ho != "texture":
        sfx = [s for s in sfx if abs(s["luc"] - cuoi["_l"]) > .8] + [{"ten": "gc_cham", "luc": round(cuoi["_l"] + .1, 3), "db": -12}]
        if co_den or lop and lop[0]["kieu"] == "sang_dan":
            sfx.append({"ten": "gc_lap_lanh", "luc": .35, "db": -14})
    sfx.sort(key=lambda s: s["luc"])

    # Chữ: mặc định không có. Chỉ ghi điều người dùng đã nhập
    ds_chu, can_xem = [], []
    if ten_sp.strip():
        k, roi = khoi_chu(ten_sp.strip(), cuoi["_d"], cuoi["_t"] + .6, cuoi["z1"], cuoi["_l"] + .5, tong, "ten")
        ds_chu.append(k)
        if roi > .06:
            can_xem.append("tên sản phẩm ở cảnh kết có thể chạm sản phẩm")
    giua = [x for x in doan[1:-1] if x["den"] - x["tu"] >= .7]
    chu = [c.strip() for c in chu if c.strip()]
    if len(chu) > len(giua):
        can_xem.append(f"chỉ đủ cảnh cho {len(giua)} trong {len(chu)} dòng chữ")
    if chu and giua:
        cho = sorted(giua, key=lambda x: vung_trong(x["_d"], x["_t"], x["z1"])[2] + .03 * (x["_vai"] in ("hero", "nhan")))[:len(chu)]      # cảnh có chỗ trống trước
        for c, x in zip(chu, sorted(cho, key=lambda x: x["_l"])):
            k, roi = khoi_chu(c, x["_d"], x["_t"], x["z1"], x["_l"] + .12, x["_l"] + x["den"] - x["tu"], "loi_ich")
            ds_chu.append(k)
            if roi > .06:
                can_xem.append(f"chữ ở giây {k['luc']:.1f} có thể chạm sản phẩm")

    ly = {"huong": f"Họ {HO[ho]}" + (f": nền tư liệu có độ sáng {sg_:.0%}, độ bão hoà {bh_:.0%}" if tu_chon else ", do bạn chọn"), "canh": mo_ta,
          "nhac": f"{bai}: {DANH_MUC['nhac'][bai]['chat']}, không lời", "chuyen_canh": "cắt thẳng" + (f", riêng cảnh kết {'chớp trắng' if chuyen[0]['kieu'] == 'loe' else 'hoà tan ngắn'}" if chuyen else "")}
    if bao_bi is not None and ho in ("tone", "dark"):
        ly["mau"] = "Phủ nhẹ màu bao bì #" + "".join(f"{round(v * 255):02X}" for v in bao_bi)
    thieu = [v for v in thieu if v in CAN_QUAY]
    if thieu:
        ly["thieu_canh"] = "; ".join(f"chưa có cảnh {TEN_VAI[v]}, nên quay thêm: {CAN_QUAY[v]}" for v in thieu)
    if bo:
        ly["bo_qua"] = "Không giống cảnh sản phẩm: " + ", ".join(bo)
    if can_xem:
        ly["can_xem_lai"] = "; ".join(can_xem)
    for x in doan:
        for k in ("_l", "_d", "_t", "_vai"):
            x.pop(k)
    K = {"ten": ten, "dang": "san_pham", "huong": ho, "thu_muc": str(thu_muc), "ly_do": ly, "clip": clip, "doan": doan, "phong": [], "chen": [], "lop": lop, "chuyen": chuyen, "chu": ds_chu,
         "phu_de": [], "the_ten": [], "nhac": [{"file": bai, "luc": 0, "den": 9999, "db": -8, "bo_dau": vao_nhac(bai), "vao": .4, "ra": 1.2}], "sfx": sfx, "phu_de_y": .7515,
         "logo_mau": "khong", "logo_doi": [], "tieng_goc": False, "ket": "mo_den" if ho in ("lab", "dark") else "cat", "lufs": -14}
    ghi(ra, K)
    bao(1, f"Xong kế hoạch: {ra}")
    return ra, K
