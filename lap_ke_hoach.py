"""Đọc cảnh thô, tự lập kế hoạch edit theo skill promotion hoặc customer.

python lap_ke_hoach.py <thư mục cảnh thô> [--dang promotion|customer|san_pham] [--ten ten-video] [--them thư_mục_hình_chèn ...] [--khach "Tên - tuổi"]
Kết quả: du_an/<ten>/<ten>.json, dựng bằng dung.py. Mọi lựa chọn ghi lý do trong "ly_do".
"""
import argparse
import json
import re
import sys
import unicodedata

from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import numpy as np

from chung import DU_AN, GOC, Path, doc, doc_khung, doc_tieng, ghi, noi
if __name__ == "__main__":
    noi(.01, "Đang nạp công cụ nhận diện, chờ 1 đến 3 phút")
from dao_dien import dao_dien, mau_clip, nen_logo_toi
from phan_tich import NhinHinh, muc_giong, nhung, phan_tich, tim_file

TD = doc(GOC / "tri_thuc" / "tu_dien.json")
TEN_TH = TD.get("ten_thuong_hieu", "")
NHAT_KY = GOC / "tri_thuc" / "nhat_ky_edit.jsonl"
NOI_CAU = {"và", "thì", "mà", "là", "vừa", "để", "cho", "nhưng", "nên", "vì", "bởi", "khi", "nếu", "sau", "trước", "rồi", "như", "của", "với", "hãy", "có"}
TU_NOI = {"như", "với", "là", "chỉ", "còn", "rất", "được", "chỉ còn", "đi", "của"}
CO_HINH = [  # từ khoá trong lời -> vai cảnh cần chèn
    (r"soi|nang tóc|chân tóc yếu", "soi_da_dau"), (r"gội", "goi_dau"), (r"tinh chất|thấm|ủ kích hoạt|bộ ủ|bôi", "u_toc"),
    (r"massage|kinh lạc|thư giãn|dưỡng sinh", "massage"), (r"mềm mượt|bóng mượt|ẩm mượt|đen bóng|sợi tóc|đen tự nhiên", "ket_qua"),
    (r"chân tóc bạc|chấm chân", "chan_toc_bac"), (r"sản phẩm|dầu gội|chai", "san_pham"), (r"cửa hàng|không gian|khu vực", "khong_gian")]


def chuan(s):
    return re.sub(r"[^\w%\s]", "", unicodedata.normalize("NFC", s).lower()).strip()


def sua_tu(tu):
    """Sửa từ máy nghe sai theo từ điển, giữ mốc thời gian."""
    luat = sorted(((chuan(a).split(), b.split()) for a, b in TD["sua"].items()), key=lambda x: -len(x[0]))
    for _ in range(2):          # vài lỗi chỉ hiện ra sau khi sửa lỗi khác
        ra, i = [], 0
        while i < len(tu):
            for a, b in luat:
                n = len(a)
                if [chuan(w["c"]) for w in tu[i:i + n]] == a:
                    cham = re.search(r"[.,!?]+$", tu[i + n - 1]["c"])
                    s, e = tu[i]["s"], tu[i + n - 1]["e"]
                    for k, c in enumerate(b):
                        ra.append({"c": c + (cham[0] if cham and k == len(b) - 1 else ""), "s": s + (e - s) * k / len(b), "e": s + (e - s) * (k + 1) / len(b)})
                    i += n
                    break
            else:
                ra.append({k: tu[i][k] for k in "cse"})
                i += 1
        tu = ra
    return tu


def dao_tieng(f):
    """Các khoảng thật sự có tiếng nói, ngưỡng tự chỉnh theo từng clip."""
    d = muc_giong(f)
    p1, p2 = np.percentile(d, 8), np.percentile(d, 92)
    co = d > p1 + .38 * (p2 - p1)
    ra = []
    for i in np.flatnonzero(co):
        if ra and i - ra[-1][1] <= 5:      # ngắt dưới 0,25 giây coi như liền
            ra[-1][1] = i + 1
        else:
            ra.append([i, i + 1])
    return [(a * .05, b * .05) for a, b in ra if b - a >= 2]


def bo_vap(cau):
    """Người nói vấp rồi nói lại từ đầu cụm (lặp từ 4 từ trở lên, cách dưới 11 từ): bỏ lượt trước."""
    w = [(k, t) for k, c in enumerate(cau) for t in c]
    x, bo, i = [chuan(t["c"]) for _, t in w], set(), 0
    while i < len(x) - 7:
        j = next((j for j in range(i + 4, min(i + 11, len(x) - 3)) if x[i:i + 4] == x[j:j + 4]), None)
        if j:
            bo |= set(range(i, j))
        i = j or i + 1
    ra, truoc = [], None
    for n, (k, t) in enumerate(w):
        if n in bo:
            truoc = None
            continue
        if k != truoc:
            ra.append([])
        ra[-1].append(t)
        truoc = k
    return ra


def cac_cau(d, i):
    """Câu nói của một clip, bỏ tán gẫu trước khi quay và các lượt nói hỏng."""
    ds = []
    for tu in bo_vap([t for t in (sua_tu(c["tu"]) for c in d["loi"]["cau"]) if t]):
        ds.append({"clip": f"c{i:02d}", "tu": tu, "chu": " ".join(w["c"] for w in tu), "s": tu[0]["s"], "e": tu[-1]["e"]})
    bo = []
    for k, c in enumerate(ds):
        x = chuan(c["chu"]).split()
        if len(x) <= 8 and any(chuan(g) in chuan(c["chu"]) for g in TD["tan_gau"]):
            bo.append(k)
            continue
        sau = " ".join(chuan(y["chu"]) for y in ds[k + 1:k + 4]).split()
        if len(x) >= 2 and len(sau) >= len(x):       # nói lại câu này ngay sau đó thì giữ lượt sau
            chung = len(set(x) & set(sau[:int(len(x) * 2.2) + 4])) / len(set(x))
            dau = sau[:4]
            if chung >= .85 and (len(set(x[:4]) & set(dau)) >= min(3, len(x)) or len(x) <= 3 and x[0] in sau[:10] and k and k - 1 in bo):
                bo.append(k)
    return [c for k, c in enumerate(ds) if k not in bo]


def diem_loi(chu, nhom=None):
    x = chuan(chu)
    return sum(v for g, b in TD["nhan"].items() if nhom is None or g in nhom for t, v in b.items() if chuan(t) in x) + (4 if re.search(r"\d{3}[.\s]?000|\bnghìn\b", chu) and (nhom is None or "giá" in nhom) else 0)


def ghep_luot(chinh, phu):
    """Lượt quay khác của cùng một đoạn lời: thay vào nếu trọn vẹn, vừa đổi bối cảnh vừa tránh chỗ vấp."""
    ds, doi = list(chinh), []
    ung = []
    for p in phu:
        if not p:
            continue
        x = set(chuan(" ".join(c["chu"] for c in p)).split())
        if len(x) < 8:
            continue
        tot = (0, 0, 0)
        for a in range(len(ds)):
            for b in range(a + 1, min(len(ds), a + 6) + 1):
                y = set(chuan(" ".join(c["chu"] for c in ds[a:b])).split())
                g = len(x & y) / len(x | y)
                if g > tot[0]:
                    tot = (g, a, b)
        g, a, b = tot
        if g < .42:
            continue
        chu = " ".join(c["chu"] for c in p)
        w = [t for c in p for t in c["tu"]]
        ngung = sum(max(0, n["s"] - m["e"] - .3) for m, n in zip(w, w[1:]))
        ung.append((g - .08 * ngung - .3 * any(chuan(k) in chuan(chu) for k in TD["can_can_nhac"]) + .1 * (bool(TEN_TH) and TEN_TH in chu), id(ds[a]), id(ds[b - 1]), p, chu))
    ung.sort(key=lambda u: -u[0])
    for g, ia, ib, p, chu in ung:
        ids = [id(c) for c in ds]
        if ia in ids and ib in ids:
            a, b = ids.index(ia), ids.index(ib) + 1
            doi.append(f"{p[0]['clip']} thay cho {ds[a]['clip']} giây {ds[a]['s']:.1f}-{ds[b - 1]['e']:.1f}")
            ds[a:b] = p
    return ds, doi


def cat_doan(cau, dao, dai):
    """Từ các câu đã chọn ra đoạn cắt, bỏ khoảng ngừng giữa câu."""
    ra = []
    for c in cau:
        for a, b in dao[c["clip"]]:
            s, e = max(a, c["s"] - .3), min(b, c["e"] + .25)
            if e - s < .12:
                continue
            s, e = max(0, s - .06), min(dai[c["clip"]], e + .08)
            if ra and ra[-1]["clip"] == c["clip"] and -.7 < s - ra[-1]["den"] < .22:
                ra[-1]["den"] = max(ra[-1]["den"], e)
            elif not (ra and ra[-1]["clip"] == c["clip"] and ra[-1]["tu"] <= s and e <= ra[-1]["den"]):
                ra.append({"clip": c["clip"], "tu": round(s, 3), "den": round(e, 3)})
    for d in ra:
        d["den"] = round(d["den"], 3)
    return [d for d in ra if d["den"] - d["tu"] > .2]


def khung_mat(d, tu, den):
    m = [b["mat"] for b in d["bang"] if tu <= b["t"] <= den and b["mat"]]
    return np.median(np.array(m), 0) if m else None


class ThoiGian:
    """Vị trí trên video thành phẩm của một mốc trong clip gốc."""

    def __init__(self, doan):
        self.d, t = doan, 0
        for x in doan:
            x["_l"] = t
            t += round((x["den"] - x["tu"]) * 30) / 30
        self.tong = t

    def __call__(self, clip, t, sau=0):
        ds = [x for x in self.d[sau:] if x["clip"] == clip]
        x = min(ds, key=lambda x: max(x["tu"] - t, t - x["den"], 0))
        return round(x["_l"] + min(max(t, x["tu"]), x["den"]) - x["tu"], 3)


def tim_nhan(tu):
    """Các cụm đáng làm chữ lớn, kèm nhóm và độ mạnh."""
    x, ra = [chuan(w["c"]) for w in tu], []
    for g, b in TD["nhan"].items():
        for t, v in b.items():
            q = chuan(t).split()
            ra += [(v, g, i, i + len(q)) for i in range(len(x) - len(q) + 1) if x[i:i + len(q)] == q]
    for i, w in enumerate(tu):
        if re.fullmatch(r"\d{3}\.000[đ]?[.,]?", w["c"]):
            ra.append((6, "giá", i, i + 1))
    return ra


def chia_phu_de(tu, ngat):
    """Cụm 2-5 từ, ưu tiên ngắt trước từ nối và ở chỗ ngừng."""
    ra, c, x, giua, cum = [], [], [chuan(w["c"]) for w in tu], set(), {}
    for t in [*TD["giu_lien"], *(k for b in TD["nhan"].values() for k in b)]:      # không cắt đôi các cụm này
        q = chuan(t).split()
        for i in range(len(x) - len(q) + 1):
            if x[i:i + len(q)] == q:
                giua |= set(range(i + 1, i + len(q)))
                cum[i] = max(cum.get(i, 0), sum(len(w["c"]) + 1 for w in tu[i:i + len(q)]) - 1)
    for i, w in enumerate(tu):
        if c and (i in ngat or i not in giua):
            dai = sum(len(x["c"]) + 1 for x in c)
            nghi = w["l"] - (c[-1]["l"] + c[-1]["e"] - c[-1]["s"]) > .22
            con = len(tu) - i
            if (i in ngat or nghi or re.search(r"[.,!?]$", c[-1]["c"]) and len(c) >= 2 or dai + max(len(w["c"]), cum.get(i, 0)) > 25 or len(c) >= 6
                    or len(c) >= 3 and chuan(w["c"]) in NOI_CAU and con > 1):
                ra.append(c)
                c = []
        c.append(w)
    if c:
        ra.append(c)
    return ra


def to_mau(c):
    chu = [w["c"].rstrip(".,!?") for w in c]
    ds = sorted((n for n in tim_nhan(c) if n[1] != "mời" and n[0] >= 2), reverse=True)
    if ds:
        _, _, a, b = ds[0]
        chu[a] = "*" + chu[a]
        chu[b - 1] += "*"
    s = " ".join(chu)
    return s[0].lower() + s[1:] if not s.startswith(("THE", "*THE", "Tyro", "*Tyro")) else s


def ghi_nhat_ky():
    return [json.loads(x) for x in NHAT_KY.read_text(encoding="utf-8").splitlines() if x.strip()] if NHAT_KY.exists() else []


@lru_cache(64)
def nhip_tieng(f):
    a = doc_tieng(f, 4000, loc="highpass=f=200")
    n = len(a) // 200
    e = np.diff(np.log(np.sqrt((a[:n * 200].reshape(n, 200) ** 2).mean(1)) + 1e-5))
    return (e - e.mean()) / (e.std() + 1e-6)


def net_man_hinh(f, tu, dai):
    """Độ nét giữa màn hình soi: chân tóc cho nhiều đường nét (3 trở lên), màn hình trống thì mờ (dưới 1,7)."""
    q = [np.abs(np.diff(k[250:390, 90:270].astype(float).mean(2), axis=1)).mean() for k in doc_khung(f, 2, 360, 640, tu, dai)]
    return float(np.median(q)) if q else 0


def dong_bo(d_goc, d_man):
    """Lệch thời gian giữa hai máy quay cùng lúc, tìm bằng tiếng. Trả (lệch giây, độ tin)."""
    x, y = nhip_tieng(d_goc["file"]), nhip_tieng(d_man["file"])
    n = 1 << int(np.ceil(np.log2(len(x) + len(y))))
    c = np.fft.irfft(np.fft.rfft(x, n) * np.conj(np.fft.rfft(y, n)), n)
    i = int(np.argmax(c))
    tin = (c[i] - c.mean()) / c.std()
    return (i if i < n // 2 else i - n) * .05, float(tin)


def chon_customer(noi_, bao):
    """Mạch khách hàng: câu mở lấy từ phỏng vấn sau, rồi theo đúng thứ tự thời gian."""
    ds = [c for cs in noi_ for c in cs if 4 <= len(c["tu"]) <= 45 and c["e"] - c["s"] < 16]
    if not ds:
        return [], 0, "không có câu nào đủ dùng"
    for i, c in enumerate(ds):
        n = len(c["tu"])
        c["_d"] = diem_loi(c["chu"], ("đau", "lợi", "cách")) + (1 if re.search(r"\d+\s*(tháng|tuần|ngày|lần|buổi|sợi|phút|năm)|(mấy|nhiều|từng|cả) (tháng|năm|tuần|lần)", chuan(c["chu"])) else 0) + (1 if 8 <= n <= 25 else 0) - (1.5 if re.search(r"đúng không|hả|ạ\?$", c["chu"]) else 0)
        c["_i"] = i
    cuoi = [c for c in ds if c["clip"] == ds[-1]["clip"]] or ds
    mo = max(cuoi, key=lambda c: diem_loi(c["chu"], ("lợi",)) * 1.5 + c["_d"] - max(0, c["e"] - c["s"] - 6))
    # Chọn câu mạnh, lấy kèm câu liền kề để không cụt ý, tới khoảng 85 giây
    chon, giay = set(), 0
    phan = {}
    for c in sorted(ds, key=lambda c: -c["_d"]):
        if giay > 80 or c["_d"] < 1:
            break
        if phan.get(c["clip"], 0) > 32:
            continue
        x = set(chuan(c["chu"]).split())     # hỏi đi hỏi lại cùng một chuyện thì chỉ giữ lần tốt nhất
        if any(len(x & y) / min(len(x), len(y)) > .6 for y in (set(chuan(ds[j]["chu"]).split()) for j in chon if j != c["_i"])):
            continue
        for j in (c["_i"], c["_i"] + 1):
            if j < len(ds) and j not in chon and ds[j]["clip"] == c["clip"] and (j == c["_i"] or ds[j]["s"] - c["e"] < .6 and ds[j]["_d"] >= 0):
                chon.add(j)
                giay += ds[j]["e"] - ds[j]["s"]
                phan[c["clip"]] = phan.get(c["clip"], 0) + ds[j]["e"] - ds[j]["s"]
    return [mo] + [ds[j] for j in sorted(chon)], 1, f"câu mở lấy từ clip cuối, giây {mo['s']:.1f}: \"{mo['chu']}\""


def lap(thu_muc, dang=None, ten=None, them=(), khach=None, bao=noi):
    files = tim_file([thu_muc])
    if not files:
        raise SystemExit(f"Không có video nào trong {thu_muc}")
    ds = phan_tich(files, bao)
    phu_lieu = [d for d in (phan_tich([f for t in them for f in tim_file([t])], bao) if them else [])]
    bao(.95, "Chọn lượt nói và lập kế hoạch")
    ds.sort(key=lambda d: Path(d["file"]).stat().st_mtime)
    moi = [d for d in ds if d["loai"] == "video"]
    noi_ = [d for d in moi if d["la_nguoi_noi"] or sum(len(c["tu"]) for c in d["loi"]["cau"]) >= 12 and d["ti_le_mat"] > .4]
    # Clip quay màn hình soi cũng có tiếng và đôi khi có mặt trên màn hình: không dùng làm cảnh người nói
    la_man = lambda d: bool(d["nhin"]) and np.mean([n["vai"]["soi_da_dau"] + n["vai"]["man_hinh"] for n in d["nhin"]]) > .5
    noi_ = [d for d in noi_ if not la_man(d)] or noi_
    if not noi_:
        raise SystemExit("Không thấy clip nào có người nói rõ lời. App hiện cần ít nhất một clip nói.")
    ma = {id(d): f"c{i:02d}" for i, d in enumerate(moi + phu_lieu)}
    theo_ma = {ma[id(d)]: d for d in moi + phu_lieu}
    cau = {id(d): cac_cau(d, moi.index(d)) for d in noi_}
    if dang is None:
        t = str(thu_muc).lower()
        hoi = sum(c["chu"].count("?") for d in noi_ for c in d["loi"]["cau"])
        dang = "promotion" if "promo" in t else "customer" if "customer" in t or "khach" in t or hoi > 6 or len(moi) > 20 else "promotion"
    ly, mo = {}, 0
    if dang == "promotion":
        chinh = max(noi_, key=lambda d: sum(len(c["tu"]) for c in cau[id(d)]))
        chon, doi = ghep_luot(cau[id(chinh)], [cau[id(d)] for d in noi_ if d is not chinh])
        ly["luot_noi"] = f"Mạch chính từ {chinh['ten']}. " + ("; ".join(doi) or "Không có lượt thay")
        tat = " ".join(c["chu"] for c in chon)
        gia, free = len(re.findall(r"\d{3}\.000", tat)), chuan(tat).count("miễn phí")
        huong = "Sự kiện" if free >= 2 else "Ưu đãi giá" if gia >= 2 else "Nỗi đau, kiến thức"
        ly["huong"] = f"{huong}: lời nhắc giá {gia} lần, miễn phí {free} lần, điểm nỗi đau {diem_loi(tat, ('đau',))}"
        dau = diem_loi(" ".join(c["chu"] for c in chon[:2]))
        manh = max(chon[2:-2] or chon, key=lambda c: diem_loi(c["chu"], ("đau", "giá")) if c["e"] - c["s"] < 4.5 else 0)
        if dau < 3 and diem_loi(manh["chu"], ("đau", "giá")) >= 5:
            chon, mo = [manh] + chon, 1
            ly["moc"] = f"Câu đầu nhẹ nên đưa câu mạnh lên trước: \"{manh['chu']}\""
        else:
            ly["moc"] = f"Giữ câu mở gốc vì đã đủ mạnh (điểm {dau}): \"{chon[0]['chu']}\""
    else:
        chon, mo, ly["moc"] = chon_customer([cau[id(d)] for d in noi_], bao)
        huong = "Hành trình của khách"
        ly["huong"] = f"{len(noi_)} clip có lời, giữ thứ tự thời gian quay"
    if not chon:
        raise SystemExit("Không chọn được câu nói nào. Xem lại tiếng của clip.")

    dung_ma = {c["clip"] for c in chon}
    dao = {m: dao_tieng(theo_ma[m]["file"]) for m in dung_ma}
    dai = {m: theo_ma[m]["dai"] for m in dung_ma}
    doan = cat_doan(chon[:mo], dao, dai)
    n_mo = len(doan)
    doan += cat_doan(chon[mo:], dao, dai)
    doan[-1]["den"] = round(min(dai[doan[-1]["clip"]], doan[-1]["den"] + 1.3), 3)       # giữ nét mặt cuối
    # Cắt thêm ở đầu các câu đổi vai (phương pháp, kết quả, hết phần mở) để có chỗ đặt chuyển cảnh
    for k, c in enumerate(chon[mo + 1:], mo + 1):
        if not (k <= mo + 3 or (TEN_TH and chuan(TEN_TH) in chuan(c["chu"])[:40]) or diem_loi(c["chu"], ("cách", "lợi")) >= 3 or re.search(r"làm xong|sau khi", chuan(c["chu"]))):
            continue
        s = c["s"] - .06
        for i in range(n_mo, len(doan)):
            d = doan[i]
            if d["clip"] == c["clip"] and d["tu"] + .7 < s < d["den"] - .7:
                doan.insert(i + 1, {**d, "tu": round(s, 3), "lien": True})
                d["den"] = round(s, 3)
                break
    # Cỡ khung theo mặt, đổi nhẹ giữa các đoạn để che vết cắt; khung đứng yên như clip mẫu
    for i, d in enumerate(doan):
        m = khung_mat(theo_ma[d["clip"]], d["tu"], d["den"])
        co = 1.0 if m is None else float(np.clip(.15 / m[3], 1.0, 1.26))
        lech = doan[i - 1]["_o"] if d.pop("lien", False) else (0 if i and doan[i - 1]["_o"] else 1) if i else 0
        d["_o"] = lech
        z = round((1.0 if co < 1.05 else co) + (.06 if dang == "promotion" else .04) * lech, 3)
        d.update(z0=z, z1=z)
        if m is not None:
            d.update(x=round(float(np.clip(m[0] + m[2] / 2, .25, .75)), 3), y=round(float(np.clip(m[1] + m[3] / 2, .15, .5)), 3))
    for d in doan:
        d.pop("_o")
    T = ThoiGian(doan)

    # Danh sách từ theo giây thành phẩm
    tu = []
    for k, c in enumerate(chon):
        sau = 0 if k < mo else n_mo
        for w in c["tu"]:
            tu.append({**w, "l": T(c["clip"], w["s"], sau), "k": k, "clip": c["clip"]})
    tu.sort(key=lambda w: w["l"])
    tong = T.tong
    T_cau = [T(c["clip"], c["s"], 0 if k < mo else n_mo) for k, c in enumerate(chon)]
    if mo and n_mo < len(doan):
        T_cau[mo] = doan[n_mo]["_l"]
    # Quãng nghỉ thật trước mỗi câu: chuyển cảnh chỉ hợp ở chỗ người nói đã dứt ý
    nghi = [9 if not k or chon[k - 1]["clip"] != c["clip"] else max(0, c["s"] - chon[k - 1]["e"]) for k, c in enumerate(chon)]
    het = lambda w: w["l"] + w["e"] - w["s"]
    sach = lambda ws: " ".join(w["c"].strip(".,!?") for w in ws)

    # Cụm nhấn: từ mạnh nhất trước, cách nhau đủ xa
    chu_ung, da_dung = [], {}
    if dang == "promotion":      # móc: từ mạnh nhất trong câu đầu
        cau0 = [w for w in tu if w["k"] <= (0 if mo else 1) and w["l"] < 2.8] or tu[:5]
        n = [x for x in tim_nhan(cau0) if x[1] != "mời"]
        v, g, x, y = max(n, key=lambda q: (q[0], -q[2])) if n else (0, "", max(0, len(cau0) - 2), len(cau0))
        dau_ = max(0, x - 4)
        while dau_ < x and len(sach(cau0[dau_:x])) > 18:
            dau_ += 1
        den = min(tong, max(het(cau0[y - 1]) + .35, cau0[x]["l"] + 1.35))
        chu_ung.append({"luc": round(max(0, cau0[dau_]["l"] - .1), 3), "luc_chinh": round(cau0[x]["l"], 3), "den": round(den, 3), "cum": sach(cau0[x:y]), "nhom": "móc", "goc": g if v >= 3 else "", "manh": v, "noi": sach(cau0[dau_:x]).lower(), "a": dau_, "b": y})
        da_dung[chuan(sach(cau0[x:y]))] = 1
    ung = sorted((n for n in tim_nhan(tu) if n[0] >= (3 if dang == "promotion" else 2)), key=lambda n: (-n[0], n[2]))
    for v, g, a, b in ung:
        l, cum = tu[a]["l"], sach(tu[a:b])
        if g == "mời" and (dang == "customer" or l < tong * .7) or da_dung.get(chuan(cum), 0) >= (2 if g == "giá" else 1) or any(c["a"] < b and a < c["b"] for c in chu_ung):
            continue
        gan = 2.5 if dang == "promotion" else 1.2 if mo and tu[a]["k"] < mo else 8
        # từ nối đứng ngay trước ("khô cứng như") thành dòng viết tay
        a0 = a
        if g in ("đau", "giá", "lợi") and a and chuan(tu[a - 1]["c"]) in TU_NOI and tu[a - 1]["k"] == tu[a]["k"]:
            a0 = a - 1
            while a0 > max(0, a - 3) and tu[a0 - 1]["k"] == tu[a]["k"] and tu[a0]["l"] - het(tu[a0 - 1]) < .2 and len(sach(tu[a0 - 1:a])) <= 16:
                a0 -= 1
        l0 = tu[a0]["l"]
        if any(l0 < c["den"] + .25 and c["luc"] < het(tu[b - 1]) + .4 or abs(l - c["luc_chinh"]) < gan for c in chu_ung):
            continue
        den = max(het(tu[b - 1]) + .25, l + .85)
        if b < len(tu):
            den = min(den, max(tu[min(b + 1, len(tu) - 1)]["l"], l + .8))
        c = {"luc": round(l0, 3), "luc_chinh": round(l, 3), "den": round(min(tong, den), 3), "cum": cum, "nhom": g, "manh": v, "noi": sach(tu[a0:a]).lower(), "a": a0, "b": b}
        if g == "mời":
            c["den"] = round(tong - .7, 3)
            con = re.search(r"(giữ suất|đặt lịch|tư vấn|giữ lịch|giữ chỗ)[^.,]*", chuan(" ".join(w["c"] for w in tu[b:])))
            if con:
                c["phu"] = re.sub(r"(\s(nha|nhé|nhớ|trong|cho|để|này nha))+$", "", " ".join(con[0].split()[:6]))
                c["luc_phu"] = round(min(tong - 2, l + 1.05), 3)
            chu_ung = [o for o in chu_ung if o["luc"] < c["luc"]]
        elif any(o["nhom"] == "mời" and l > o["luc"] for o in chu_ung):
            continue
        chu_ung.append(c)
        da_dung[chuan(cum)] = da_dung.get(chuan(cum), 0) + 1
    chu_ung.sort(key=lambda c: c["luc"])
    for a, b in zip(chu_ung, chu_ung[1:]):
        a["den"] = round(min(a["den"], b["luc"]), 3)

    # Phụ đề
    ngat = {c["a"] for c in chu_ung} | {c["b"] for c in chu_ung} | {i for i in range(1, len(tu)) if tu[i]["k"] != tu[i - 1]["k"]}
    cum_pd = gop_mo_coi(chia_phu_de(tu, ngat), {id(tu[i]) for i in ngat if i < len(tu)})
    phu_de = [[round(c[0]["l"], 3), to_mau(c)] for c in cum_pd]
    lang = [i for i in range(len(phu_de) - 1) if phu_de[i + 1][0] - phu_de[i][0] > 3.2]
    for i in reversed(lang):
        phu_de.insert(i + 1, [round(phu_de[i][0] + 2.6, 3), ""])
    phu_de.append([round(max(phu_de[-1][0] + 1, tu[-1]["l"] + .7), 3), ""])
    # Mỗi vài câu mới tô vàng một từ, bỏ bớt chỗ dày
    vang, truoc_l = [], -9
    for i, (l, s) in enumerate(phu_de):
        if "*" in s and not any(c["luc"] - .05 <= l < c["den"] for c in chu_ung):
            if l - truoc_l < (1.6 if dang == "promotion" else 4):
                phu_de[i][1] = s.replace("*", "")
            else:
                truoc_l = l
                truoc_ = s.split("*")[0].split()
                w = next((c for c in cum_pd if abs(c[0]["l"] - l) < .002), None)
                vang.append(w[min(len(truoc_), len(w) - 1)]["l"] if w else l)

    # Hình chèn: đúng vai theo từ khoá, giống nghĩa nhất, không lấy khung có mặt khách khi là promotion
    kho = [d for d in moi + phu_lieu if ma[id(d)] not in dung_ma and d["loai"] == "video" and not (dang == "promotion" and d["la_nguoi_noi"])]
    chen, dung_roi, kho_nhung = [], set(), {}
    if kho:
        nh = NhinHinh()
        ban = [(x[0]["l"], het(x[-1]), " ".join(w["c"] for w in x)) for x in chia_cum(tu)]
        vec = nh.chu([b[2] for b in ban])
        for (a, b, s), v in zip(ban, vec):
            vai = next((r for q, r in CO_HINH if re.search(q, chuan(s))), None)
            if not vai or a < 4.5 or b - a < .8 or chen and a - chen[-1]["den"] < 1.2 or b > tong - 4:
                continue
            if any(c["luc"] < b and a < c["den"] and (c["nhom"] == "mời" or c["manh"] >= 4) for c in chu_ung):
                continue
            b = min(b + .1, a + 3)
            tot = (0, None, 0)
            for d in kho:
                e = kho_nhung.setdefault(id(d), nhung(d) if id(d) not in kho_nhung else None)
                for i, n in enumerate(d["nhin"]):
                    t0 = max(0, n["t"] - .4)
                    if n["vai"].get(vai, 0) <= .25 or (id(d), int(t0 // 3)) in dung_roi or t0 + b - a + .6 > d["dai"]:
                        continue
                    q = d["bang"][int(np.ceil(t0 * 4)):int((t0 + b - a) * 4) + 1]
                    if dang == "promotion" and any(k["mat"] for k in q) or not q:
                        continue
                    g = n["vai"].get(vai, 0) + 2 * float(e[i] @ v) + min(.2, np.median([k["net"] for k in q]) / 1500) - 2 * np.mean([k["lia"] for k in q]) - .15 * sum(x["clip"] == ma[id(d)] for x in chen)
                    if n["vai"].get(vai, 0) > .25 and g > tot[0]:
                        tot = (g, d, t0)
            if tot[1] is not None:
                d, t0 = tot[1:]
                dung_roi |= {(id(d), int(t0 // 3) + k) for k in (-1, 0, 1)}
                n = len(chen)
                chen.append({"clip": ma[id(d)], "tu": round(t0, 2), "luc": round(a, 3), "den": round(b, 3), "vao": "hoa" if n % 2 == 0 else "cat", "ra": "hoa" if n % 2 == 0 else "cat", "z0": 1.0 if n % 2 else 1.05, "z1": 1.05 if n % 2 else 1.0})
                ly.setdefault("hinh_chen", []).append(f"giây {a:.1f} \"{s}\": {d['ten']} giây {t0:.1f} ({vai})")
        del nh
    the_ten = []
    if dang == "customer":      # màn hình soi quay cùng lúc bằng máy khác: khớp bằng tiếng rồi đặt ô phía trên
        man = [d for d in moi if la_man(d) and d["co_tieng"] and ma[id(d)] not in dung_ma]
        khop = {}
        for m in dung_ma:
            for s in man:
                lech, tin = dong_bo(theo_ma[m], s)
                if tin > 12 and tin > khop.get(m, (0, 0, None))[1]:
                    khop[m] = (lech, tin, s)
        for x in doan[n_mo:]:
            if x["clip"] in khop:
                lech, tin, s = khop[x["clip"]]
                t0 = x["tu"] - lech
                if t0 >= 0 and t0 + x["den"] - x["tu"] + .5 < s["dai"] and x["den"] - x["tu"] > 1.2:
                    # Chỉ hiện khung khi đầu dò đang chạm da đầu; lúc màn hình trống hoặc loá thì bỏ
                    if net_man_hinh(s["file"], t0, x["den"] - x["tu"]) < 2.2:
                        continue
                    chen.append({"clip": ma[id(s)], "tu": round(t0, 2), "luc": round(x["_l"], 3), "den": round(x["_l"] + x["den"] - x["tu"], 3), "kieu": "o_tren", "y": .212, "cat_y": .61, "vao": "bat", "ra": "hoa"})
        o_ = [c for c in chen if c.get("kieu") == "o_tren"]
        chen = [c for c in chen if c.get("kieu") == "o_tren" or not any(o["luc"] < c["den"] and c["luc"] < o["den"] for o in o_)]
        for a, b in zip(o_, o_[1:]):      # khung soi đứng yên qua các vết cắt liền nhau
            if b["luc"] - a["den"] < .1:
                a["ra"], b["vao"] = "cat", "cat"
        if khop:
            ly["man_hinh_soi"] = "; ".join(f"{m} khớp {s['ten']}, lệch {a:.2f}s, độ tin {b:.0f}" for m, (a, b, s) in khop.items())
        chen.sort(key=lambda c: c["luc"])
        if khach:
            x = re.split(r"\s+[-–|]\s+", khach, maxsplit=1)
            l = (doan[n_mo]["_l"] if n_mo < len(doan) else 0) + .5
            the_ten = [{"luc": round(l, 3), "den": round(min(tong, l + 5), 3), "ten": x[0], "phu": x[1] if len(x) > 1 else "", "day_phu_de": True}]

    # Chữ, chuyển cảnh, phóng, nhạc, tiếng
    chu, phong, lop, chuyen, sfx, nhac, ly2 = dao_dien(dang, huong, tu, chon, mo, doan, theo_ma, chu_ung, chen, tong, ghi_nhat_ky(), T_cau, nghi, diem_loi, chuan, vang)
    ly.update(ly2)
    chen = [c for c in chen if c.get("kieu") == "o_tren" or not any(c["luc"] + .35 < x["luc"] < c["den"] - .35 for x in chuyen)]

    # Màu theo độ sáng của từng clip, logo đen hoặc trắng theo nền phía sau
    dung_ma |= {c["clip"] for c in chen}
    clip, sang = {}, []
    with ThreadPoolExecutor(2) as ex:
        mau_ = list(ex.map(lambda m: mau_clip(theo_ma[m]), sorted(dung_ma)))
        toi_ = list(ex.map(lambda x: nen_logo_toi(theo_ma[x["clip"]], (x["tu"] + x["den"]) / 2), doan))
    for m, (loc, s) in zip(sorted(dung_ma), mau_):
        clip[m] = {"file": theo_ma[m]["file"], "mau": loc}
        sang.append(f"{m} {s:.0%}")
    ly["mau"] = "Mức nâng sáng so với công thức gốc: " + ", ".join(sang)
    toi = [[x["_l"], round(x["_l"] + x["den"] - x["tu"], 3), t] for x, t in zip(doan, toi_)]
    da_so = sum((b - a) * (1 if t else -1) for a, b, t in toi) > 0
    doi = [[round(a, 3), b] for a, b, t in toi if t != da_so]
    for c in chen:
        if c.get("kieu", "toan") == "toan" and nen_logo_toi(theo_ma[c["clip"]], c["tu"] + .5) != da_so and not any(a <= c["luc"] and c["den"] <= b for a, b in doi):
            doi.append([c["luc"], c["den"]])

    canh = [k for k in TD["can_can_nhac"] if chuan(k) in chuan(" ".join(c["chu"] for c in chon))]
    if canh:
        ly["can_xem_lai"] = "Câu cần có căn cứ trước khi quảng cáo: " + ", ".join(canh)
    for x in doan:
        x.pop("_l")
    ten = unicodedata.normalize("NFD", ten or f"{dang}-{Path(thu_muc).name}").replace("đ", "d").replace("Đ", "D")
    ten = re.sub(r"[^A-Za-z0-9_-]+", "-", ten.encode("ascii", "ignore").decode()).strip("-") or dang
    ra = DU_AN / ten / f"{ten}.json"
    K = {"ten": ten, "dang": dang, "huong": huong, "thu_muc": str(thu_muc), "ly_do": ly, "clip": clip, "doan": doan, "phong": phong, "chen": chen, "lop": lop, "chuyen": chuyen, "chu": chu,
         "phu_de": phu_de, "the_ten": the_ten, "nhac": nhac, "sfx": sfx, "phu_de_y": .7515 if dang == "promotion" else .775, "logo_mau": "trang" if da_so else "den", "logo_doi": sorted(doi),
         "ket": "ho_den" if dang == "promotion" else "mo_den", "lufs": -10 if dang == "promotion" else -11}
    ghi(ra, K)
    bao(1, f"Xong kế hoạch: {ra}")
    return ra, K


def gop_mo_coi(ds, moc):
    """Phụ đề chỉ có một từ thì ghép vào cụm bên cạnh nếu không vướng chỗ ngắt bắt buộc và còn vừa một dòng."""
    dai = lambda c: sum(len(w["c"]) + 1 for w in c) - 1
    i = 0
    while i < len(ds):
        if len(ds[i]) == 1:
            sau = i + 1 < len(ds) and id(ds[i + 1][0]) not in moc and dai(ds[i]) + dai(ds[i + 1]) < 27
            truoc = i and id(ds[i][0]) not in moc and dai(ds[i - 1]) + dai(ds[i]) < 27
            if truoc and not (sau and ds[i + 1][0]["l"] - ds[i][0]["l"] < ds[i][0]["l"] - ds[i - 1][-1]["l"]):
                ds[i - 1:i + 1] = [ds[i - 1] + ds[i]]
                continue
            if sau:
                ds[i:i + 2] = [ds[i] + ds[i + 1]]
                continue
        i += 1
    return ds


def chia_cum(tu):
    """Cụm ý 4-9 từ để tìm hình chèn."""
    ra, c = [], []
    for w in tu:
        if c and (w["k"] != c[-1]["k"] or len(c) >= 9 or len(c) >= 5 and chuan(w["c"]) in NOI_CAU):
            ra.append(c)
            c = []
        c.append(w)
    return ra + ([c] if c else [])


def lam_lai_khi_thieu_nho(viec, lan=8, cho=75):
    """Bot xuất video cùng lúc có thể chiếm hết bộ nhớ: đợi rồi làm tiếp; clip đã xem có bộ đệm nên không mất công."""
    import gc
    import time
    for i in range(lan):
        try:
            return viec()
        except (RuntimeError, MemoryError, OSError) as e:
            loi = f"{type(e).__name__} {e}".lower()
            if i == lan - 1 or not any(k in loi for k in ("out of memory", "memoryerror", "not enough memory", "paging file", "bad allocation", "1455")):
                raise
        gc.collect()
        try:
            import torch
            torch.cuda.empty_cache()
        except Exception:
            pass
        noi(.02, f"Máy đang thiếu bộ nhớ, đợi rồi tự làm tiếp (lần {i + 1})")
        time.sleep(cho)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("thu_muc")
    ap.add_argument("--dang", choices=["promotion", "customer", "san_pham"])
    ap.add_argument("--ten")
    ap.add_argument("--them", nargs="*", default=[])
    ap.add_argument("--khach")
    ap.add_argument("--ho", choices=["lab", "tone", "dark", "science", "texture"], help="chỉ dùng với san_pham: họ phong cách, bỏ trống thì app tự chọn")
    ap.add_argument("--ten-sp", default="", help="chỉ dùng với san_pham: chữ ở cảnh kết, có thể thêm dòng phụ sau dấu |")
    ap.add_argument("--chu", default="", help="chỉ dùng với san_pham: các dòng chữ công dụng, cách nhau bằng xuống dòng, *phần đậm*")
    A = ap.parse_args()
    if A.dang == "san_pham":
        from san_pham import lap_san_pham
        ra, K = lam_lai_khi_thieu_nho(lambda: lap_san_pham(A.thu_muc, A.ten, A.them, A.ho, A.ten_sp, A.chu.splitlines(), [x for x in ghi_nhat_ky() if x.get("dang") == "san_pham"]))
        print(json.dumps(K["ly_do"], ensure_ascii=False, indent=1))
        sys.exit()
    ra, K = lam_lai_khi_thieu_nho(lambda: lap(A.thu_muc, A.dang, A.ten, A.them, A.khach))
    print(json.dumps(K["ly_do"], ensure_ascii=False, indent=1))
    print("\n".join(f"{x['clip']} {x['tu']:.2f}-{x['den']:.2f}" for x in K["doan"]))
    print("\n".join(f"{a:.2f} {c}" for a, c in K["phu_de"]))
    print("CHỮ:", *(f"{c['luc']:.2f}-{c['den']:.2f} {' / '.join(d['chu'] for d in c['dong'])}" for c in K["chu"]), sep="\n")
    print("LỚP:", [(x["kieu"], x["luc"], x["den"]) for x in K["lop"]], "\nCHUYỂN:", K["chuyen"], "\nPHÓNG:", K["phong"])
