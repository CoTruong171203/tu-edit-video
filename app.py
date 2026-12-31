"""App tự edit: giao diện chạy trên máy này, mở ở trình duyệt. Bình thường chỉ nghe 127.0.0.1; mở kèm --chung thì máy khác trong mạng nội bộ vào được bằng mật khẩu (chia_se.py)."""
import os
import json
import mimetypes
import re
import subprocess
import sys
import threading
import time
import webbrowser
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import chia_se
import kho_may
import xem_truoc
from chung import AN, CONG_CU, DU_AN, DUOI_VIDEO, GOC, PY, VIDEO_THO, XUAT_RA, Path, doc, ghi, ma_file, thong_tin
from dung import MAU, tim_am

ThreadingHTTPServer.request_queue_size = 128      # mặc định 5: trang mở nhiều ảnh cùng lúc thì Windows từ chối bớt kết nối
CONG = int(os.environ.get("TU_EDIT_CONG", 5190))
CONG_CHUNG = CONG + 1
VIEC = {"chay": False, "p": 0, "chu": "", "loi": "", "nhat_ky": [], "loai": "", "ten": "", "tp": None}
KHOA = threading.Lock()


def trong(p, goc):
    p, goc = Path(p).resolve(), Path(goc).resolve()
    if p != goc and goc not in p.parents:
        raise PermissionError("Đường dẫn ngoài thư mục cho phép")
    return p


NGUON = DU_AN / "_nguon.json"
KHOA_CHON = threading.Lock()
HOP_CHON = """
import sys, tkinter
from tkinter import filedialog
r = tkinter.Tk(); r.withdraw(); r.attributes("-topmost", True)
sys.stdout.reconfigure(encoding="utf-8")
print(filedialog.askdirectory(parent=r, title="Chọn thư mục chứa cảnh quay", mustexist=True))
"""


def nguon_them():
    """Thư mục người dùng tự chọn thêm bằng hộp thoại Windows, mới nhất đứng đầu. Bot Telegram chỉ quét Video thô nên không đụng tới."""
    return [Path(x) for x in doc(NGUON, []) if Path(x).is_dir()]


def trong_nguon(p):
    for g in (VIDEO_THO, *nguon_them()):
        try:
            return trong(p, g)
        except PermissionError:
            pass
    raise PermissionError("Đường dẫn ngoài các thư mục đã chọn")


def thu_muc_con(d, sau):
    """Thư mục d và các thư mục con, sâu tối đa sau cấp, bỏ qua chỗ không đọc được."""
    ra = [d]
    try:
        con = sorted(x for x in d.iterdir() if x.is_dir() and x.name[0] not in ".$") if sau else []
    except OSError:
        con = []
    for x in con:
        ra += thu_muc_con(x, sau - 1)
    return ra


def ds_thu_muc():
    ra, co = [], set()
    for g in (*nguon_them(), VIDEO_THO):
        for d in thu_muc_con(g, 9 if g == VIDEO_THO else 2):
            if str(d) in co:
                continue
            try:
                n = [f for f in d.iterdir() if f.suffix.lower() in DUOI_VIDEO]
                mb = round(sum(f.stat().st_size for f in n) / 1e6)
            except OSError:
                continue
            if n:
                co.add(str(d))
                ten = str(d.relative_to(g)) if d != g else g.name
                ra.append({"duong": str(d), "ten": ten if g == VIDEO_THO or d == g else f"{g.name}\\{ten}", "so": len(n), "mb": mb, "goc": "" if g == VIDEO_THO else str(g)})
    return ra


def chon_thu_muc():
    if not KHOA_CHON.acquire(blocking=False):
        raise ValueError("Hộp chọn thư mục đang mở. Xem ở thanh tác vụ Windows.")
    try:
        r = subprocess.run([PY, "-c", HOP_CHON], capture_output=True, text=True, encoding="utf-8", creationflags=AN)
    finally:
        KHOA_CHON.release()
    if r.returncode:
        raise ValueError("Không mở được hộp chọn thư mục")
    return them_nguon(r.stdout.strip()) if r.stdout.strip() else {"huy": True}


def them_nguon(p):
    p = Path(p).resolve()
    if p == Path(p.anchor):
        raise ValueError("Chọn một thư mục, đừng chọn cả ổ đĩa")
    def co_video(d):
        try:
            return any(f.suffix.lower() in DUOI_VIDEO for f in d.iterdir())
        except OSError:
            return False
    if not any(co_video(d) for d in thu_muc_con(p, 2)):
        raise ValueError(f"Không thấy video nào trong {p}")
    if p != VIDEO_THO and VIDEO_THO not in p.parents:
        with KHOA:
            ghi(NGUON, [str(p), *(x for x in doc(NGUON, []) if x != str(p))][:20])
    return {"duong": next((x["duong"] for x in ds_thu_muc() if Path(x["duong"]) == p or p in Path(x["duong"]).parents), "")}


def tep_ke_hoach(ten):
    if not re.fullmatch(r"[\w-]+", ten or ""):
        raise ValueError("Tên dự án không hợp lệ")
    return DU_AN / ten / f"{ten}.json"



def gop_y(d):
    """Ghi, sửa hoặc xoá một góp ý. Để riêng ở du_an/_gop_y, không đụng tới kế hoạch."""
    f = DU_AN / "_gop_y" / f"{tep_ke_hoach(d['ten']).stem}.json"
    with KHOA:
        ds = doc(f, [])
        if d.get("xoa"):
            ds = [x for x in ds if x["id"] != d["xoa"]]
        else:
            chu = str(d["chu"]).strip()[:2000]
            if not chu:
                raise ValueError("Chưa ghi nội dung góp ý")
            ds.append({"id": f"{time.time_ns()}", "luc": round(max(0, float(d["luc"])), 2), "chu": chu, "cho": "moi" if d.get("cho") == "moi" else "clip",
                       "muc": str(d.get("muc", ""))[:200], "ngay": time.strftime("%Y-%m-%d %H:%M"), "xong": False})
        f.parent.mkdir(parents=True, exist_ok=True)
        ghi(f, sorted(ds, key=lambda x: x["luc"]))
    return doc(f, [])


BOT_CUA = {}


def bot_cua(f):
    """Dự án do bot làm thì có tên bot và video bot đã giao. Nhớ lại theo giờ sửa để khỏi đọc hết kế hoạch mỗi lần."""
    k = (str(f), f.stat().st_mtime)
    if k not in BOT_CUA:
        BOT_CUA[k] = (doc(f) or {}).get("bot") or {}
    return BOT_CUA[k]


def video_cua(ten):
    """Bản xuất từ app; chưa xuất thì xem bản bot đã giao."""
    v = XUAT_RA / f"{ten}.mp4"
    b = Path(bot_cua(tep_ke_hoach(ten)).get("video") or v)
    return b if not v.exists() and b.suffix.lower() == ".mp4" and b.exists() else v



def ds_du_an():
    ra = []
    for f in DU_AN.glob("*/*.json"):
        if f.parent.name.startswith("_") or f.stem != f.parent.name:
            continue
        v, bot = video_cua(f.stem), bot_cua(f)
        s = DU_AN / "_dung" / f.stem / "soat.jpg"
        ra.append({"ten": f.stem, "sua": f.stat().st_mtime, "video": v.exists(), "video_luc": v.stat().st_mtime if v.exists() else 0, "soat": s.stat().st_mtime if s.exists() else 0,
                   "bot": bot.get("ten", ""), "tu_xuat": (XUAT_RA / f"{f.stem}.mp4").exists()})
    return sorted(ra, key=lambda x: -x["sua"])


def chay_viec(loai, ten, lenh, xong=None):
    with KHOA:
        if VIEC["chay"]:
            raise RuntimeError("Đang có việc chạy, đợi xong rồi bấm lại")
        VIEC.update(chay=True, p=0, chu="Bắt đầu", loi="", nhat_ky=[], loai=loai, ten=ten)

    def lam():
        try:
            p = subprocess.Popen([str(x) for x in lenh], cwd=GOC, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", creationflags=AN, env=dict(os.environ, TU_EDIT_APP="1"))
            VIEC["tp"] = p
            for d in p.stdout:
                d = d.rstrip()
                m = re.match(r"@@ ([\d.]+) (.*)", d)
                if m:
                    VIEC.update(p=float(m[1]), chu=m[2])
                elif d and "WARN" not in d and "Loading weights" not in d and "[transformers]" not in d:
                    VIEC["nhat_ky"] = (VIEC["nhat_ky"] + [d])[-60:]
                k = re.search(r"Xong kế hoạch: (.+)$", d)
                if k:
                    VIEC["ten"] = Path(k[1]).stem
            if p.wait():
                VIEC["loi"] = VIEC["loi"] or "\n".join(VIEC["nhat_ky"][-6:]) or "Việc dừng giữa chừng"
            elif xong:
                xong()
        except Exception as e:
            VIEC["loi"] = str(e)
        finally:
            VIEC.update(chay=False, tp=None)
    threading.Thread(target=lam, daemon=True).start()


DAI_CLIP = {}
_N = r"-?[\d.]+"
_LUT = rf"lutyuv=(?:[yuv]='val\+{_N}\*(?:val|\(255-val\))\*\(0\.5-abs\(val-127\.5\)/255\)':?)+,?"      # lớp phủ màu bao bì
MAU_HOP_LE = re.compile(rf"(?:{_LUT}|(?:curves|eq|unsharp|colorbalance|hue|vibrance)=[\w=:./' +-]*,?)+")
KHOA_LUU = ("phu_de", "chu", "chen", "lop", "nhac", "chuyen", "phong", "sfx", "the_ten", "doan", "clip", "phu_de_y", "vien_phu_de", "logo_mau", "logo_doi", "ket", "lufs")


def ds_canh(thu_muc):
    fs = sorted(f for f in thu_muc.iterdir() if f.suffix.lower() in DUOI_VIDEO)

    def dai(f):
        k = ma_file(f)
        if k not in DAI_CLIP:
            try:
                DAI_CLIP[k] = round(thong_tin(f)["dai"], 2)
            except Exception:
                DAI_CLIP[k] = 0
        return {"ten": f.name, "duong": str(f), "dai": DAI_CLIP[k]}
    with ThreadPoolExecutor(4) as ex:
        return [x for x in ex.map(dai, fs) if x["dai"]]


def soat_ke_hoach(d):
    """Kiểm tra phần giao diện gửi lên: chỉ nhận clip trong các thư mục đã chọn hoặc clip đã có trong kế hoạch, và bộ lọc màu quen."""
    f = tep_ke_hoach(d["ten"])
    cu = doc(f)
    if cu is None:
        raise ValueError("Chưa có kế hoạch")
    K = {**cu, **{k: d[k] for k in KHOA_LUU if k in d}}
    for m, c in K["clip"].items():
        co = cu["clip"].get(m, {})
        if c["file"] != co.get("file"):
            trong_nguon(c["file"])
        if c.get("mau") not in (None, co.get("mau")) and not MAU_HOP_LE.fullmatch(c["mau"]):
            raise ValueError("Chỉnh màu không hợp lệ")
    if not K["doan"]:
        raise ValueError("Video chính phải còn ít nhất một đoạn")
    cu_chen = [x for x in cu.get("chen", [])]
    for x in K.get("chen", []):
        if "mau" in x and x["mau"] not in [y.get("mau") for y in cu_chen] and not MAU_HOP_LE.fullmatch(x["mau"]):
            raise ValueError("Chỉnh màu không hợp lệ")
        if x.get("anh") and x["tep"] not in [y.get("tep") for y in cu_chen]:
            trong_nguon(f.parent / x["tep"])
    co_anh = {a for x in cu.get("lop", []) for a in x.get("anh", [])}
    for a in {a for x in K.get("lop", []) for a in x.get("anh", [])} - co_anh:
        trong_nguon(f.parent / a)
    K["doan"] = [{k: v for k, v in x.items() if k not in ("khung", "luc") and k[0] != "_"} for x in K["doan"]]
    return f, K


def thieu_tep(ten, K):
    """Mã clip mà tệp gốc không còn ở chỗ cũ, để timeline báo đỏ."""
    goc = tep_ke_hoach(ten).parent
    return [m for m, c in (K or {}).get("clip", {}).items() if not (goc / c["file"]).exists()]


def anh_cat(f, t, rong=180):
    r = DU_AN / "_cache" / "anh" / f"{ma_file(f, t if rong == 180 else (t, rong))}.jpg"
    if not r.exists():
        r.parent.mkdir(parents=True, exist_ok=True)
        tam = r.with_name(f"{r.stem}_{threading.get_ident()}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(f), "-frames:v", "1", "-vf", f"scale={rong}:-2", str(tam)], creationflags=AN, check=True)
        tam.replace(r)
    return r


MAY_CHUNG = {"s": None, "ip": "", "cong": 0}


def mo_chung():
    """Mở thêm một cửa cho máy khác trong mạng. Cửa của máy này vẫn chỉ nghe 127.0.0.1."""
    with KHOA:
        if MAY_CHUNG["s"]:
            return
        ip = chia_se.dia_chi()
        if not ip:
            raise ValueError("Máy này chưa nối mạng nên máy khác chưa vào được.")
        for cong in range(CONG_CHUNG, CONG_CHUNG + 9):
            try:
                s = ThreadingHTTPServer((ip, cong), May)
                break
            except OSError:
                continue
        else:
            raise ValueError("Không mở được cổng để chia sẻ.")
        chia_se.bat()
        MAY_CHUNG.update(s=s, ip=ip, cong=cong)
        threading.Thread(target=s.serve_forever, daemon=True).start()


def tat_chung():
    with KHOA:
        s = MAY_CHUNG["s"]
        chia_se.tat()
        MAY_CHUNG.update(s=None, ip="", cong=0)
    if s:
        s.shutdown()
        s.server_close()


def tt_chung():
    m = MAY_CHUNG
    return {"bat": bool(m["s"]), "link": f"http://{m['ip']}:{m['cong']}" if m["s"] else "", "mk": chia_se.MAT_KHAU, "may": chia_se.may_vao()}


def ghi_nhat_ky(ten):
    K = doc(tep_ke_hoach(ten))
    f = GOC / "tri_thuc" / "nhat_ky_edit.jsonl"
    cu = [x for x in (f.read_text(encoding="utf-8").splitlines() if f.exists() else []) if x.strip() and json.loads(x)["ten"] != ten]
    cu.append(json.dumps({"ngay": time.strftime("%Y-%m-%d"), "ten": ten, "dang": K.get("dang", ""), "huong": K.get("huong", ""), "moc": K.get("ly_do", {}).get("moc", ""),
                          "ky_thuat": sorted({x["kieu"] for x in K.get("lop", [])} | ({"phóng mặt"} if K.get("phong") else set()) | ({"hình chèn"} if K.get("chen") else set())),
                          "chuyen_canh": [x["kieu"] for x in K.get("chuyen", [])], "kieu_chu": sorted({d.get("vao", "cat") for c in K.get("chu", []) for d in c["dong"]}), "nhac": [x["file"] for x in K.get("nhac", [])], "ket": K.get("ket", "ho_den")}, ensure_ascii=False))
    f.write_text("\n".join(cu) + "\n", encoding="utf-8")


def moc_soat(K):
    """Các giây đáng xem trước khi xuất: mở đầu, chữ lớn, quanh chuyển cảnh, hình chèn, kết."""
    from dung import Moc
    m = Moc(K["doan"])
    t = [.3, .9, m.tong - .9]
    for c in K.get("chu", []):
        t.append((max(m(d.get("luc", c["luc"])) for d in c["dong"]) + m(c["den"])) / 2 + .1)
    for c in K.get("chuyen", []):
        t += [m(c["luc"]) + .12]
    for c in K.get("chen", []):
        t.append((m(c["luc"]) + m(c["den"])) / 2)
    for c in K.get("the_ten", []):
        t.append(m(c["luc"]) + 2)
    if K.get("dang") == "san_pham":
        t += [d["luc"] + d["khung"] / 60 for d in K["doan"]]
    return ",".join(f"{x:.2f}" for x in sorted({round(min(max(0, x), m.tong - .05), 1) for x in t})[:32])


def capcut_dang_mo():
    r = subprocess.run(["tasklist", "/FI", "IMAGENAME eq CapCut.exe", "/NH"], capture_output=True, creationflags=AN).stdout
    return b"CapCut.exe" in r


class May(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def tra(self, d, ma=200):
        b = json.dumps(d, ensure_ascii=False).encode()
        self.send_response(ma)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def tep(self, f, moi=False):
        """Trả file, có hỗ trợ tua video."""
        n = f.stat().st_size
        m = re.match(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        a, b = (int(m[1]), min(int(m[2] or n - 1), n - 1)) if m else (0, n - 1)
        if a >= n:
            self.send_error(416)
            return
        self.send_response(206 if m else 200)
        self.send_header("Content-Type", mimetypes.guess_type(f.name)[0] or "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache" if moi else "max-age=3600")
        self.send_header("Content-Length", str(b - a + 1))
        if m:
            self.send_header("Content-Range", f"bytes {a}-{b}/{n}")
        self.end_headers()
        with f.open("rb") as h:
            h.seek(a)
            con = b - a + 1
            while con > 0 and (x := h.read(min(1 << 18, con))):
                self.wfile.write(x)
                con -= len(x)

    def tu_xa(self):
        return self.client_address[0] != "127.0.0.1"

    def dang_nhap(self):
        """Trang nhập mật khẩu và nhận mật khẩu, cho máy khác chưa đăng nhập."""
        if self.command == "GET":
            if urlparse(self.path).path != "/":
                return self.send_error(401)
            b, ma = chia_se.TRANG.encode(), ""
        else:
            n = int(self.headers.get("Content-Length") or 0)
            if self.path != "/vao" or not 0 < n < 1000:
                return self.send_error(401)
            try:
                ma, b = chia_se.vao(self.client_address[0], json.loads(self.rfile.read(n)).get("mk", ""), self.headers.get("User-Agent", "")), b"{}"
            except PermissionError as e:
                return self.tra({"loi": str(e)}, 403)
            except (ValueError, AttributeError):
                return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8" if not ma else "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        if ma:
            self.send_header("Set-Cookie", f"phien={ma}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200")
        self.end_headers()
        self.wfile.write(b)

    def hop_le(self):
        # Chặn trang web lạ gọi vào app qua trình duyệt
        g = self.headers.get("Origin")
        if self.tu_xa():      # máy khác: phải gọi đúng địa chỉ của máy này, từ trong mạng nội bộ
            h = self.headers.get("Host", "")
            return chia_se.BAT and chia_se.trong_mang(self.client_address[0]) and h == f"{self.connection.getsockname()[0]}:{self.server.server_port}" and (not g or g == f"http://{h}")
        return self.headers.get("Host", "").split(":")[0] in ("127.0.0.1", "localhost") and (not g or urlparse(g).hostname in ("127.0.0.1", "localhost"))

    def do_GET(self):
        if not self.hop_le():
            return self.send_error(403)
        if self.tu_xa() and not chia_se.da_vao(self.headers.get("Cookie")):
            return self.dang_nhap()
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        try:
            if self.tu_xa() and u.path in chia_se.CHI_MAY_CHU:
                return self.tra({"loi": "Việc này chỉ làm được trên máy đang chạy app."}, 403)
            if u.path == "/":
                return self.tep(GOC / "web" / "index.html", True)
            if u.path in ("/app.js", "/app.css", "/xem.js"):
                return self.tep(GOC / "web" / u.path[1:], True)
            if re.fullmatch(r"/hinh/\w+\.(jpg|png)", u.path):
                return self.tep(GOC / "web" / u.path[1:])
            if u.path == "/api/song":
                b = q.get("bai")
                return self.tra(kho_may.song(str(trong(b, DU_AN)) if b else None))
            if u.path == "/api/dung_luong":
                return self.tra(kho_may.dung_luong())
            if u.path == "/api/chia_se":
                return self.tra(tt_chung())
            if u.path == "/api/kiem":
                f = tep_ke_hoach(q["ten"])
                return self.tra(kho_may.kiem(f.stem, video_cua(f.stem), f))
            if u.path == "/api/soat_anh":
                return self.tra([int(x.stem) for x in sorted((DU_AN / "_dung" / tep_ke_hoach(q["ten"]).stem / "anh").glob("*.png"))])
            if u.path == "/anh_du_an":
                f = tep_ke_hoach(q["ten"])
                K = doc(f)
                x = K["doan"][0]
                return self.tep(anh_cat(f.parent / K["clip"][x["clip"]]["file"], round(x["tu"] + .3, 2)))
            if u.path.startswith("/xem/"):
                _, _, ten, ver, tep = u.path.split("/")
                return self.tep(xem_truoc.tep_xem(ten, ver, tep, (doc(tep_ke_hoach(ten)) or {}).get("logo", "logo_trang.png")))
            if u.path == "/api/xem":
                return self.tra(xem_truoc.TIEN_DO)
            if u.path == "/api/canh":
                return self.tra(ds_canh(trong_nguon(q["thu_muc"])))
            if u.path == "/api/tinh_trang":
                return self.tra({"viec": {k: v for k, v in VIEC.items() if k != "tp"}, "thu_muc": ds_thu_muc(), "du_an": ds_du_an(), "am": doc(GOC / "am_thanh" / "danh_muc.json", {"nhac": {}, "sfx": {}}), "mau_goc": MAU, "san_pham": True, "ban": 2, "tu_xa": self.tu_xa()})
            if u.path == "/api/viec":
                return self.tra({k: v for k, v in VIEC.items() if k != "tp"})
            if u.path == "/api/ke_hoach":
                K = doc(tep_ke_hoach(q["ten"]))
                return self.tra({**K, "thieu": thieu_tep(q["ten"], K)} if K else K)
            if u.path == "/api/gop_y":
                return self.tra(doc(DU_AN / "_gop_y" / f"{tep_ke_hoach(q['ten']).stem}.json", []))
            if u.path == "/video":
                return self.tep(video_cua(tep_ke_hoach(q["ten"]).stem))
            if u.path == "/soat":
                d = DU_AN / "_dung" / tep_ke_hoach(q["ten"]).stem
                return self.tep(d / "anh" / f"{int(q['khung']):05d}.png" if "khung" in q else d / "soat.jpg")
            if u.path == "/nghe":
                if Path(q["bai"]).suffix.lower() in (".wav", ".mp3", ".m4a", ".flac", ".ogg", ".aac") and re.search(r"[\\/]", q["bai"]):
                    return self.tep(trong(q["bai"], DU_AN))      # âm thanh riêng nằm trong thư mục dự án
                if q.get("nhom") not in ("nhac", "sfx") or not re.fullmatch(r"[\w -]+(\.\w{2,4})?", q["bai"]):
                    return self.send_error(404)
                try:
                    return self.tep(tim_am(q["nhom"], q["bai"]))
                except SystemExit:
                    return self.send_error(404)
            if u.path == "/anh":
                f = Path(q["f"])
                f = trong(f, DU_AN) if DU_AN in f.resolve().parents else trong_nguon(f)      # cảnh app tự làm chậm nằm trong thư mục dự án
                return self.tep(anh_cat(f, float(q.get("t", 0)), 360 if q.get("w") == "360" else 180))
            self.send_error(404)
        except (ConnectionError, BrokenPipeError):
            pass
        except Exception as e:
            self.tra({"loi": str(e)}, 400)

    def do_POST(self):
        if not self.hop_le() or "application/json" not in self.headers.get("Content-Type", ""):
            return self.send_error(403)
        if self.tu_xa():
            if not chia_se.da_vao(self.headers.get("Cookie")):
                return self.dang_nhap()
            if self.path in chia_se.CHI_MAY_CHU:
                return self.tra({"loi": "Việc này chỉ làm được trên máy đang chạy app."}, 403)
        try:
            d = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            if self.path == "/api/lap":
                l = [PY, "-u", "lap_ke_hoach.py", trong_nguon(d["thu_muc"])]
                if d.get("dang") in ("promotion", "customer", "san_pham"):
                    l += ["--dang", d["dang"]]
                if d.get("dang") == "san_pham":
                    if d.get("ho") in ("lab", "tone", "dark", "science", "texture"):
                        l += ["--ho", d["ho"]]
                    l += [f"--ten-sp={str(d.get('ten_sp') or '')[:120]}", f"--chu={str(d.get('chu') or '')[:600]}"]
                if d.get("ten"):
                    l += [f"--ten={d['ten']}"]
                if d.get("khach"):
                    l += [f"--khach={d['khach']}"]
                if d.get("them"):
                    l += ["--them", *(trong_nguon(x) for x in d["them"])]
                chay_viec("lap", d.get("ten", ""), l)
            elif self.path == "/api/luu":
                f, K = soat_ke_hoach(d)
                ghi(f, K)
            elif self.path == "/api/xem":
                f, K = soat_ke_hoach(d)
                for c in K["clip"].values():
                    c["file"] = str(f.parent / c["file"])
                return self.tra(xem_truoc.chuan_bi(f.stem, K, f.parent))
            elif self.path == "/api/gop_y":
                return self.tra(gop_y(d))
            elif self.path == "/api/chon_thu_muc":
                return self.tra(chon_thu_muc())
            elif self.path == "/api/bo_nguon":      # chỉ bỏ khỏi danh sách, không xoá tệp nào
                with KHOA:
                    ghi(NGUON, [x for x in doc(NGUON, []) if x != d["goc"]])
            elif self.path == "/api/xuat":
                f = tep_ke_hoach(d["ten"])
                if not f.exists():
                    raise ValueError("Chưa có kế hoạch")
                l = [PY, "-u", "dung.py", f, "--ra", XUAT_RA / f"{f.stem}.mp4"]
                chay_viec("xuat", f.stem, l + (["--nhap"] if d.get("nhap") else []), lambda: ghi_nhat_ky(f.stem))
            elif self.path == "/api/soat":
                f = tep_ke_hoach(d["ten"])
                chay_viec("soat", f.stem, [PY, "-u", "dung.py", f, "--anh", moc_soat(doc(f))])
            elif self.path == "/api/capcut":
                f = tep_ke_hoach(d["ten"])
                if not (GOC / "xuat_capcut.py").exists():
                    raise ValueError("Bản mã nguồn này chưa kèm phần tạo dự án CapCut.")
                if capcut_dang_mo():
                    raise ValueError("CapCut đang mở. Lưu việc trong CapCut, đóng hẳn rồi bấm lại.")
                chay_viec("capcut", f.stem, [PY, "-u", "xuat_capcut.py", f, f"{f.stem} {time.strftime('%d-%m %Hh%M')}"])
            elif self.path == "/api/dung":
                p = VIEC["tp"]
                if p:
                    VIEC["loi"] = "Đã dừng theo yêu cầu"
                    subprocess.run(["taskkill", "/PID", str(p.pid), "/T", "/F"], capture_output=True, creationflags=AN)
            elif self.path == "/api/mo":
                v = video_cua(tep_ke_hoach(d["ten"]).stem) if d.get("ten") else None
                subprocess.Popen(f'explorer /select,"{v}"' if v and v.exists() else ["explorer", str(XUAT_RA)])
            elif self.path == "/api/xoa":
                if VIEC["chay"]:
                    raise ValueError("Đang có việc chạy, đợi xong rồi hãy xoá.")
                return self.tra(kho_may.xoa([str(x) for x in d["muc"]]))
            elif self.path == "/api/chia_se":
                if d.get("doi"):
                    if chia_se.BAT:
                        chia_se.doi_mat_khau()
                else:
                    mo_chung() if d.get("bat") else tat_chung()
                return self.tra(tt_chung())
            else:
                return self.send_error(404)
            self.tra({"ok": True})
        except Exception as e:
            self.tra({"loi": str(e)}, 400)


if __name__ == "__main__":
    (CONG_CU / "tmp").mkdir(exist_ok=True)
    ThreadingHTTPServer.allow_reuse_address = False      # Windows cho hai bản cùng giữ một cổng: mở lần hai chỉ mở trang
    chung = "--chung" in sys.argv
    try:
        s = ThreadingHTTPServer(("127.0.0.1", CONG), May)
    except OSError:
        if chung:
            print("App đang mở ở cửa sổ khác. Vào Cài đặt, Chia sẻ trong mạng để bật cho máy khác vào.")
        webbrowser.open(f"http://127.0.0.1:{CONG}")
        sys.exit(1 if chung else 0)
    xem_truoc.dong_goi()
    print(f"App đang chạy ở http://127.0.0.1:{CONG}. Đóng cửa sổ này là tắt app.")
    if chung:
        try:
            mo_chung()
            t = tt_chung()
            print(f"\n  ĐANG DÙNG CHUNG TRONG MẠNG NỘI BỘ\n  Link gửi người khác: {t['link']}\n  Mật khẩu:            {t['mk']}\n\nMật khẩu đổi mỗi lần mở app. Máy khác phải cùng mạng với máy này.", flush=True)
        except ValueError as e:
            print(f"\n{e}", flush=True)
    if "--im" not in sys.argv:
        webbrowser.open(f"http://127.0.0.1:{CONG}")
    s.serve_forever()
