"""Chọn chữ lớn, chuyển cảnh, phóng, nhạc, sound effect, màu cho một bản cắt, theo số đo trong hai skill promotion và customer.

Mọi lựa chọn dựa trên lời của chính clip; kiểu đã dùng ở hai video gần nhất cùng dạng bị đẩy xuống cuối danh sách.
"""
import re
from functools import lru_cache

import numpy as np
from PIL import ImageFont

from chung import GOC, doc, doc_khung
from dung import tim_font

DANH_MUC = doc(GOC / "am_thanh" / "danh_muc.json", {"sfx": {}, "nhac": {}})
TEN_TH = doc(GOC / "tri_thuc" / "tu_dien.json", {}).get("ten_thuong_hieu", "")
FONT = {"nghieng": "BarlowCondensed-BlackItalic.ttf", "dung": "Anton-Regular.ttf", "dung_nghieng": "Anton-Regular.ttf", "viet": "DancingScript.ttf", "phu_de": "BeVietnamPro-Bold.ttf"}
TOI_DA = {"nghieng": 175, "dung": 175, "dung_nghieng": 150, "viet": 100, "phu_de": 64}
DAI_VAO = {"phong_to": .3, "quet": .5, "go": .8, "lap_lanh": .95, "va_cham": .7, "lan": .5, "bat_len": .5, "moc_len": .6, "khoi": .7, "truot_len": .5}

# nhóm nghĩa -> (font, kiểu chạy, tiếng) theo thứ tự ưu tiên
CACH = {
    "đau": (["nghieng", "nghieng", "dung_nghieng"], ["phong_to", "khoi", "va_cham"], ["sai_4", "sai_2", "tram_dap", "sai_3"]),
    "cách": (["nghieng"], ["lap_lanh", "lan", "quet"], ["lap_lanh_2", "ding_2", "phep_mau"]),
    "lợi": (["nghieng", "dung"], ["bat_len", "moc_len", "quet", "lan"], ["phep_mau", "dung_ting_vui", "ding", "thong_bao"]),
    "giá": (["dung"], ["phong_to", "moc_len", "va_cham"], ["tien_ve", "chuong_ding"]),
    "mời": (["nghieng"], ["phong_to"], ["y_tuong"]),
}
CACH_KHACH = {**CACH, "đau": (["nghieng"], ["quet", "truot_len", "phong_to"], ["pac_chu", "tich"])}     # khách kể khổ: không dùng tiếng báo sai
PHONG = {"đau": 1.2, "lợi": 1.09, "cách": 1.06, "giá": 1.1, "mời": 1.0}
TIENG_CT = {"giay": ("vo_giay", 0, -7, .9), "song": ("bong_song", .2, -7, 1.6), "song_phai": ("hut_bat", .2, -8, None), "song_trai": ("hut_bat", .2, -8, None), "chay_sang": ("tang_luc", .2, -12, .9),
            "quat": ("vut_lon", .25, -9, None), "loe": ("chup_anh", 0, -10, None), "hoa": ("vut_tram", .1, -14, 1.2), "mo_den": ("vut_tram", .3, -13, 1.6)}
TEN_CT = {"hoa": "hoà cảnh", "giay": "bóng giấy", "song": "sóng trắng", "song_trai": "sóng từ trái", "song_phai": "sóng từ phải", "chay_sang": "cháy sáng", "quat": "quật ngang", "mo_den": "mờ đen", "loe": "loé trắng"}
NHAC = {
    "Ưu đãi giá": ["bo5600", "funk_kb4", "funk_that_funky_feeling", "funk_loang_lo", "am_489k"],
    "Sự kiện": ["funk_kb4", "funk_kb1", "latin_reggaeton", "funk_loang_lo"],
    "Nỗi đau, kiến thức": ["funk_the_new_funk", "funk_that_funky_feeling", "funk_loang_lo", "latin_phuc_hoi", "bass_nay_nay", "am_489k"],
}
NHAC_KHACH = (["em_diu", "beat_tape_dreams", "calm_soft"], ["rnb_nhe", "latin_nhe", "nang_dan", "funk_uptown_bass", "afrobeat"])
DUONG = [(0, .03), (.05, .083), (.15, .205), (.3, .41), (.45, .58), (.6, .735), (.75, .86), (.9, .957), (1, 1)]


@lru_cache(None)
def _font(kieu):
    return ImageFont.truetype(str(tim_font(FONT[kieu])), 100)


def be_ngang(chu, kieu):
    """Bề ngang của chữ ở cỡ 1 px."""
    return _font(kieu).getlength(chu) / 100


def co_chu(chu, kieu, muc=860, tran=None):
    return int(min(tran or TOI_DA[kieu], muc / max(.1, be_ngang(chu, kieu))))


class Xoay:
    """Chọn lần lượt: ít dùng nhất trước, không lặp kiểu vừa dùng, kiểu của video trước xuống cuối."""

    def __init__(self, tranh=()):
        self.dem, self.cuoi, self.tranh = {}, {}, set(tranh)

    def __call__(self, nhom, ds, toi_da=99):
        co = [x for x in ds if self.dem.get(x, 0) < toi_da] or ds
        x = min(co, key=lambda x: (x == self.cuoi.get(nhom) and len(co) > 1, self.dem.get(x, 0), x in self.tranh, ds.index(x)))
        self.dem[x] = self.dem.get(x, 0) + 1
        self.cuoi[nhom] = x
        return x


def mau_clip(d):
    """Đường màu theo độ sáng da của chính clip: thô càng sáng thì nâng càng ít. Trả (bộ lọc, mức áp dụng)."""
    da = []
    for t in np.linspace(.15, .85, 6) * d["dai"]:
        b = min(d["bang"], key=lambda b: abs(b["t"] - t))
        k = next(iter(doc_khung(d["file"], 1, 270, 480, t, 1.2)), None)
        if k is None:
            continue
        x = k.astype(float).mean(2) / 255
        if b["mat"]:
            a, c, w, h = b["mat"]
            v = x[int(max(0, c + .2 * h) * 480):int((c + .8 * h) * 480), int(max(0, a + .2 * w) * 270):int((a + .8 * w) * 270)]
            if v.size:
                da.append(np.percentile(v, 70))
    x0, y0 = zip(*DUONG)
    if da:
        g = float(np.median(da))
        s = next((s for s in np.arange(1, .15, -.1) if g + s * (np.interp(g, x0, y0) - g) <= .76), .2)
    else:
        s = 1.0 if np.mean([b["sang"] for b in d["bang"]]) < .45 else .6
    diem = " ".join(f"{a:g}/{a + s * (b - a):.3f}" for a, b in DUONG)
    return f"curves=all='{diem}',eq=saturation=1.05,unsharp=5:5:0.3", round(float(s), 1)


def nen_logo_toi(d, t):
    """Vùng sau logo có tối không."""
    k = next(iter(doc_khung(d["file"], 1, 270, 480, max(0, t), 1.2)), None)
    return False if k is None else bool(np.interp(k[22:46, 98:172].mean() / 255, *zip(*DUONG)) < .45)


def cam_mat(d, doan, z=None):
    """Mép dưới của mặt trên khung thành phẩm (0 đến 1)."""
    m = [b["mat"] for b in d["bang"] if doan["tu"] <= b["t"] <= doan["den"] and b["mat"]]
    if not m:
        return .45
    y = float(np.median([q[1] + q[3] for q in m]))
    return doan.get("y", .33) + (y - doan.get("y", .33)) * (z or doan["z0"])


def dan_chu(c, dang, huong, tong, xoay, theo, doan_o, chuan):
    """Biến một cụm nhấn thành khối chữ lớn: font, cỡ theo bề ngang thật, kiểu chạy, vị trí tránh mặt."""
    g, bang = c["nhom"], CACH if dang == "promotion" else CACH_KHACH
    kieu_ds, vao_ds, _ = bang[g]
    chu, kieu = c["cum"].upper(), xoay("font", kieu_ds)
    vao = xoay("vao", vao_ds)
    dai_co = c["den"] - c["luc_chinh"]
    if DAI_VAO[vao] > dai_co * .7:
        vao = "phong_to"
    dong = []
    if c.get("noi"):
        dong.append({"chu": c["noi"], "kieu": "viet", "mau": "trang", "co": co_chu(c["noi"], "viet", 760), "vao": "quet"})
    d = {"chu": chu, "kieu": kieu, "mau": "vang", "co": co_chu(chu, kieu, 860 if dang == "promotion" else 780, None if dang == "promotion" else 134), "vao": vao}
    if vao in ("va_cham", "moc_len"):
        d["dai"] = DAI_VAO[vao]
    if c["luc_chinh"] > c["luc"] + .05:
        d["luc"] = c["luc_chinh"]
    dong.append(d)
    if c.get("phu"):
        dong.append({"chu": c["phu"], "kieu": "phu_de", "mau": "trang", "co": min(64, co_chu(c["phu"], "phu_de", 940)), "vao": "go", "luc": c["luc_phu"]})
    cao = sum(1.16 * x["co"] + (26 if x["kieu"] == "viet" else 0) for x in dong) / 1920
    o = doan_o(c["luc"])
    cam = cam_mat(theo[o["clip"]], o, o["z0"] * PHONG[g])
    y = min(max(.66, cam + .02 + cao / 2), .78 - cao / 2)
    return {"luc": c["luc"], "den": c["den"], "y": round(y, 3), "dong": dong, "nhom": g, **({"mui_ten": True} if g == "mời" else {})}


def chon_nhac(dang, huong, toc_do, da_dung, moc_doi, tong):
    """Bài hợp hướng và tốc độ nói; bỏ bài của hai video gần nhất."""
    def lay(ds, dich):
        # người dùng yêu cầu nhạc nền không lời: bỏ bài có lời hoặc còn nghi (đo bằng giai_ma/do_loi_hat.py)
        ds = [x for x in ds if DANH_MUC["nhac"].get(x, {}).get("loi_hat") == "không"] or [x for x, m in DANH_MUC["nhac"].items() if m.get("loi_hat") == "không"] or ds
        co = [x for x in ds if x in DANH_MUC["nhac"] and x not in da_dung] or ds
        return min(co, key=lambda x: (abs(DANH_MUC["nhac"][x]["bpm"] - dich), ds.index(x)))
    if dang == "promotion":
        dich = float(np.clip(99 + (toc_do - 3.7) * 22, 95, 136)) + (10 if huong != "Nỗi đau, kiến thức" else 0)
        b = lay(NHAC.get(huong, NHAC["Nỗi đau, kiến thức"]), dich)
        return [{"file": b, "luc": 0, "den": 9999, "db": -14, "ra": .8}], f"{b}: {DANH_MUC['nhac'][b]['chat']}, nhịp {DANH_MUC['nhac'][b]['bpm']}, người nói {toc_do:.1f} từ mỗi giây"
    em, co = lay(NHAC_KHACH[0], 110), lay(NHAC_KHACH[1], 100)
    if moc_doi and tong * .25 < moc_doi < tong * .8:
        return [{"file": em, "luc": 0, "den": round(moc_doi + .4, 3), "db": -12, "ra": .6}, {"file": co, "luc": round(moc_doi, 3), "den": 9999, "db": -12, "vao": .4, "ra": 1.3}], f"{em} ở phần đầu, {co} từ giây {moc_doi:.0f} khi khách nói kết quả"
    return [{"file": co, "luc": 0, "den": 9999, "db": -12, "ra": 1.3}], f"{co}: {DANH_MUC['nhac'][co]['chat']}"


def xep_tieng(ung, tong, dang):
    """ung: (ưu tiên, giây nghe thấy, tên, db, dai, som, gan). Giữ tiếng quan trọng, cách nhau 0,4 giây, mỗi tiếng tối đa 3 lần."""
    tran = int(round(tong * (.36 if dang == "promotion" else .15))) + 3
    giu, dem = [], {}
    for u in sorted(ung, key=lambda u: (u[0], u[1])):
        _, l, ten, db, dai, som, gan = u
        if len(giu) >= tran or dem.get(ten, 0) >= 3 or ten not in DANH_MUC["sfx"] or any(abs(l - x["_l"]) < .4 for x in giu):
            continue
        dem[ten] = dem.get(ten, 0) + 1
        giu.append({"ten": ten, "luc": round(l, 3), "db": db, "_l": l, **({"dai": dai} if dai else {}), **({"som": som} if som else {}), **({"gan": gan} if gan is not None else {})})
    giu.sort(key=lambda x: x["_l"])
    for x in giu:
        x.pop("_l")
    return giu


def dao_dien(dang, huong, tu, chon, mo, doan, theo, chu_ung, chen, tong, nhat_ky, T_cau, nghi, diem_loi, chuan, phu_vang):
    """Trả các mục chu, phong, lop, chuyen, sfx, nhac cùng lý do.

    chu_ung: cụm nhấn đã chọn (luc, luc_chinh, den, cum, nhom, manh, noi, phu). T_cau: giây bắt đầu từng câu trong chon."""
    truoc = [x for x in nhat_ky if x.get("dang") == dang][-2:]
    tranh = {k for x in truoc for k in x.get("chuyen_canh", []) + x.get("kieu_chu", [])}
    xoay, ly = Xoay(tranh), {}
    doan_o = lambda t: next((d for d in reversed(doan) if t >= d["_l"] - 1e-3), doan[0])
    bang = CACH if dang == "promotion" else CACH_KHACH

    # Chữ lớn, phóng vào mặt, rung
    chu, phong, lop, tieng = [], [], [], []
    for c in sorted(chu_ung, key=lambda c: c["luc"]):
        if c["nhom"] == "móc":
            chu.append(moc_chu(c, xoay, theo, doan_o))
            tieng.append((0, c["luc_chinh"], c["tieng"], -8, None, 0, c["luc"]))
            if any(d.get("ra") == "vo_vun" for d in chu[-1]["dong"]):
                tieng.append((2, max(0, c["den"] - .45), "vo_kinh", -15, None, 0, c["luc"]))
            continue
        k = dan_chu(c, dang, huong, tong, xoay, theo, doan_o, chuan)
        chu.append(k)
        vao = k["dong"][1 if c.get("noi") else 0]["vao"]
        ten = "banh_rang" if vao == "khoi" else xoay("tieng", bang[c["nhom"]][2], 3)
        tieng.append((0 if c["nhom"] == "mời" else 1, c["luc_chinh"], ten, -7 if c["nhom"] in ("mời", "giá") else -9 if dang == "promotion" else -12, 1.6 if ten.startswith("lap_lanh") else 2 if ten == "phep_mau" else None, 0, c["luc"]))
        if c.get("phu"):
            tieng.append((2, c["luc_phu"], "go_phim", -12, .85, 0, c["luc"]))
        o, z = doan_o(c["luc_chinh"]), PHONG[c["nhom"]] if dang == "promotion" else 1 + (PHONG[c["nhom"]] - 1) * .5
        che = any(h.get("kieu", "toan") == "toan" and h["luc"] < c["den"] and c["luc_chinh"] < h["den"] for h in chen)
        if z > 1 and not che and (not phong or c["luc_chinh"] - phong[-1]["den"] > 1.5):
            phong.append({"luc": round(c["luc_chinh"], 3), "den": round(min(c["den"] + .1, tong), 3), "z": round(min(1.4, o["z0"] * z), 3), "x": o.get("x", .5), "y": o.get("y", .3)})
        if c["nhom"] == "đau" and c["manh"] >= 4 and dang == "promotion" and not che and len(lop) < 3:
            lop.append({"kieu": "rung", "luc": round(c["luc_chinh"], 3), "den": round(min(tong, c["luc_chinh"] + .8), 3)})

    # Chuyển cảnh: đúng chỗ đổi vai của lời, cách nhau đủ xa
    cat = [d["_l"] for d in doan if d["_l"] > .01]
    o_cat = lambda t: min(cat, key=lambda x: abs(x - t)) if cat and min(abs(x - t) for x in cat) < .35 else None
    ung = []
    if dang == "promotion":
        het_moc = max(((min(nghi[i], .6) - .02 * t, t) for i, t in enumerate(T_cau) if i > 0 and 3.4 < t < 12 and o_cat(t)), default=(0, None))[1]
        if het_moc:
            ung.append((0, het_moc, xoay("ct", ["giay", "song_phai", "quat", "loe"]), "hết phần mở"))
        i = next((i for i, c in enumerate(chon) if i >= mo and T_cau[i] > (het_moc or 0) + 5 and o_cat(T_cau[i]) and ((TEN_TH and chuan(TEN_TH) in chuan(c["chu"])[:40]) or diem_loi(c["chu"], ("cách",)) >= 3)), None)
        if i is not None:
            ung.append((1, T_cau[i], xoay("ct", ["song", "song_trai"]), "bắt đầu nói tới phương pháp"))
        i2 = max(((min(nghi[j], .6) + .5 * bool(re.search(r"làm xong|sau khi", chuan(c["chu"]))) - .01 * T_cau[j], j) for j, c in enumerate(chon) if T_cau[j] > (T_cau[i] if i is not None else het_moc or 0) + 9 and o_cat(T_cau[j]) and T_cau[j] < tong * .85 and (diem_loi(c["chu"], ("lợi",)) >= 3 or re.search(r"làm xong|sau khi", chuan(c["chu"])))), default=(0, None))[1]
        if i2 is not None:
            ung.append((2, T_cau[i2], xoay("ct", ["chay_sang", "loe"]), "sang phần kết quả"))
        for a, b in zip(doan, doan[1:]):
            if a["clip"] != b["clip"]:
                ung.append((3, b["_l"], "hoa" if b["_l"] > tong * .7 else xoay("ct", ["quat", "hoa"]), "đổi bối cảnh quay"))
        cach, tran = 4.5, max(2, round(tong / 60 * 5))
    else:
        if mo and mo < len(T_cau):
            ung.append((0, T_cau[mo], xoay("ct", ["giay", "song", "chay_sang"]), "từ câu mở quay về đầu câu chuyện"))
        for a, b in zip(doan, doan[1:]):
            if a["clip"] != b["clip"]:
                ung.append((1, b["_l"], xoay("ct", ["hoa", "mo_den", "hoa", "song_phai"]), "sang giai đoạn khác"))
        cach, tran = 8, max(2, round(tong / 60 * 3))
    chuyen = []
    for _, t, kieu, vi in sorted(ung, key=lambda u: (u[0], u[1])):
        x = o_cat(t)
        if x is None or len(chuyen) >= tran or any(abs(x - y["luc"]) < cach for y in chuyen) or x > tong - 2 or len([y for y in chuyen if y["kieu"][:4] == kieu[:4]]) >= (3 if kieu == "hoa" else 1):
            continue
        chuyen.append({"kieu": kieu, "luc": round(x, 3), "_vi": vi})
        ten, som, db, dai = TIENG_CT[kieu]
        tieng.append((0, x - som, ten, db, dai, 0, None))
    chuyen.sort(key=lambda c: c["luc"])
    ly["chuyen_canh"] = "; ".join(f"giây {c['luc']:.1f} {TEN_CT[c['kieu']]} vì {c.pop('_vi')}" for c in chuyen) or "cắt thẳng toàn bộ"

    # Tiếng cho hình chèn, từ khoá trong phụ đề, đoạn kết
    for i, h in enumerate(chen):
        if h.get("kieu") != "o_tren":
            tieng.append((2, h["luc"], xoay("chen", ["vut_tram", "bam_chuot", "pop_mieng", "vut_ngan", "chup_anh"] if dang == "promotion" else ["chup_anh", "bam_chuot", "pop_mieng"], 3), -12, None, 0, None))
    for l in phu_vang:
        tieng.append((3, l, xoay("vang", ["pac_chu", "pop_mieng", "tich", "ding", "thong_bao_theo_doi"], 3), -11 if dang == "promotion" else -15, None, 0, None))
    if tong > 12:
        tieng.append((1, tong - .75, "chuong_ban", -13, None, 0, None))
    sfx = xep_tieng([x for x in tieng if 0 <= x[1] < tong - .1], tong, dang)

    toc = len(tu) / max(1, tong)
    ket_qua = next((T_cau[i] for i, c in enumerate(chon) if i > mo and T_cau[i] > tong * .3 and diem_loi(c["chu"], ("lợi",)) >= 3), None)
    nhac, ly["nhac"] = chon_nhac(dang, huong, toc, {b for x in truoc for b in x.get("nhac", [])}, next((c["luc"] for c in chuyen if ket_qua and abs(c["luc"] - ket_qua) < 12), ket_qua), tong)
    return chu, phong, lop, chuyen, sfx, nhac, ly


def moc_chu(c, xoay, theo, doan_o):
    """Chữ mở đầu: từ nối viết tay nhỏ, từ khoá rất to; vỡ vụn khi hết nếu còn đủ thời gian."""
    dong, giay = [], c["den"] - c["luc_chinh"]
    if c.get("noi"):
        dong.append({"chu": c["noi"], "kieu": "viet", "mau": "trang", "co": co_chu(c["noi"], "viet", 720, 112), "vao": "quet"})
    kieu, vao = {"giá": ("dung", "phong_to"), "đau": ("nghieng", "phong_to")}.get(c["goc"], ("dung", "va_cham"))
    if vao == "va_cham" and giay < 1.3:
        vao = "phong_to"
    d = {"chu": c["cum"].upper(), "kieu": kieu, "mau": "vang", "co": co_chu(c["cum"].upper(), kieu, 900, 225), "vao": vao, **({"dai": .7} if vao == "va_cham" else {})}
    if c["luc_chinh"] > c["luc"] + .05:
        d["luc"] = c["luc_chinh"]
    if giay > 1.25:
        d["ra"] = "vo_vun"
    dong.append(d)
    xoay.dem[vao] = xoay.dem.get(vao, 0) + 1
    xoay.cuoi["vao"] = vao
    c["tieng"] = {"giá": "tien_ve", "đau": "sai_4"}.get(c["goc"], "tram_dap")
    xoay.dem[c["tieng"]] = 1
    cao = sum(1.16 * x["co"] + (26 if x["kieu"] == "viet" else 0) for x in dong) / 1920
    o = doan_o(max(0, c["luc"]))
    y = min(max(.655, cam_mat(theo[o["clip"]], o) + .02 + cao / 2), .8 - cao / 2)
    return {"luc": c["luc"], "den": c["den"], "y": round(y, 3), "dong": dong, "nhom": "móc"}
