"""Dùng chung app trong mạng nội bộ: mật khẩu, phiên đăng nhập, địa chỉ của máy này. Chỉ bật khi người dùng gạt nút trong Cài đặt, hoặc mở bằng "Mở app dùng chung.bat"."""
import base64
import hmac
import ipaddress
import re
import secrets
import socket
import threading
import time
from pathlib import Path

BAT = False
MAT_KHAU = ""
_phien = {}      # mã phiên -> {het, ip, may, vao}
_sai = {}        # địa chỉ -> [lần sai, mở khoá lúc]
_khoa = threading.Lock()
CHI_MAY_CHU = {"/api/chon_thu_muc", "/api/bo_nguon", "/api/mo", "/api/capcut", "/api/xoa", "/api/chia_se", "/api/dung_luong"}      # mở hộp thoại, xoá tệp hoặc đổi cài đặt của máy này

TRANG = """<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tự edit video</title>
<style>html{font-size:clamp(6.4px,min(100vw/192,100vh/108),14px)}body{margin:0;height:100vh;overflow:hidden;background:#101013;color:#f5f3f8;font-family:"Segoe UI",system-ui,sans-serif;position:relative}
form{position:absolute;left:36rem;top:22.2rem;width:65.4rem}h1{display:flex;align-items:center;gap:3.2rem;margin:0;font-size:7rem;line-height:1.1;letter-spacing:-.02em}h1 img{width:13.4rem;height:13rem;flex:none}
label{display:block;margin:2.6rem 0 1.9rem;font-size:3rem;font-weight:600;color:#c3c1ca}input,button{display:block;width:100%;box-sizing:border-box;font-family:inherit;border-radius:2rem}
input{height:10.8rem;padding:0 4rem;font-size:3.6rem;background:#222227;border:.2rem solid #35353d;color:#fff}input:focus-visible,button:focus-visible{outline:.3rem solid #fff;outline-offset:.3rem}
button{height:9.3rem;margin-top:3.3rem;border:0;background:#fff;color:#131318;font-size:4.2rem;font-weight:700;cursor:pointer}button:hover{background:#ddd3ea}button:disabled{background:#5d5c68;color:#b5b3bf}
p{margin:2.4rem 0 0;font-size:2.9rem;color:#7f7d88}p.sai{color:#ff8b84}
#ray{position:absolute;left:.8rem;right:.8rem;bottom:1rem;display:grid;gap:.4rem}#ray div{height:2.2rem;border-radius:.8rem;background:#1b1b20;position:relative}#ray i{position:absolute;top:0;bottom:0;border-radius:.8rem;border:.2rem solid;box-sizing:border-box}
@media(max-width:760px){html{font-size:clamp(4.4px,100vw/80,7px)}form{left:50%;transform:translateX(-50%);top:14vh}}</style></head><body>
<form><h1><img alt="" src="@@BT@@">Tự edit video</h1><label for="m">Nhập mật khẩu do người mở app gửi cho bạn.</label><input id="m" type="password" autocomplete="current-password" autofocus required><button>Vào app</button><p role="status">Chỉ dùng được trong cùng mạng nội bộ.</p></form>
<div id="ray" aria-hidden="true"></div>
<script>const R=[[[7.4,7.4,"#8a4a5e","#b9687f"],[78.6,8.6,"#6f5a4b","#a98a6c"]],[[19.5,14.9,"#7d4a62","#b57f95"]],[[39.9,9.4,"#5c4c72","#8f7cae"]],[[57,4.9,"#5b5160","#877b90"],[67.9,14.3,"#4b4a78","#7a86c4"]],[[5.2,5.4,"#7c3f5f","#a55f82"]],[[47.1,20.8,"#544a78","#7c80bd"]],[[81.3,13.7,"#46507e","#6c86c6"]]];
document.getElementById("ray").innerHTML=R.map(h=>"<div>"+h.map(b=>`<i style="left:${b[0]}%;width:${b[1]}%;background:${b[2]};border-color:${b[3]}"></i>`).join("")+"</div>").join("");
document.forms[0].onsubmit=async v=>{v.preventDefault();const p=document.querySelector("p"),n=document.querySelector("button"),l=t=>{p.textContent=t;p.className="sai"};n.disabled=true;try{const j=await(await fetch("/vao",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mk:document.getElementById("m").value.trim()})})).json();if(j.loi)l(j.loi);else location.reload()}catch{l("Không kết nối được với máy chạy app.")}n.disabled=false}</script></body></html>"""
try:
    _bt = base64.b64encode((Path(__file__).parent / "web" / "hinh" / "icon.png").read_bytes()).decode()
except OSError:
    _bt = ""
TRANG = TRANG.replace("@@BT@@", "data:image/png;base64," + _bt)


def doi_mat_khau():
    """Mật khẩu mới, và ai đang vào cũng phải nhập lại."""
    global MAT_KHAU
    with _khoa:
        MAT_KHAU = "-".join("".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(4)) for _ in range(3))
        _phien.clear()
        _sai.clear()


def bat():
    global BAT
    doi_mat_khau()
    BAT = True


def tat():
    global BAT, MAT_KHAU
    with _khoa:
        BAT, MAT_KHAU = False, ""
        _phien.clear()


def may_vao():
    """Máy nào đang vào, mỗi máy một dòng, lần vào gần nhất."""
    with _khoa:
        ds = {(p["ip"], p["may"]): p["vao"] for p in sorted(_phien.values(), key=lambda p: p["vao"]) if p["het"] > time.time()}
    return [{"ip": ip, "may": may, "vao": time.strftime("%H:%M", time.localtime(v))} for (ip, may), v in sorted(ds.items(), key=lambda x: x[1])]


def dia_chi():
    """Địa chỉ của máy này trong mạng nội bộ. Kết nối UDP chỉ để hỏi Windows chọn card mạng nào, không gửi gì."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 9))
        return s.getsockname()[0]
    except OSError:
        return ""
    finally:
        s.close()


def trong_mang(ip):
    try:
        return ipaddress.ip_address(ip).is_private
    except ValueError:
        return False


def da_vao(cookie):
    m = re.search(r"(?:^|;\s*)phien=([\w-]+)", cookie or "")
    with _khoa:
        return bool(m) and _phien.get(m[1], {}).get("het", 0) > time.time()


def vao(ip, mk, may=""):
    """Đúng mật khẩu thì trả mã phiên. Sai 5 lần thì khoá địa chỉ đó 10 phút."""
    with _khoa:
        n, mo = _sai.get(ip, (0, 0))
        if mo > time.time():
            raise PermissionError("Nhập sai quá nhiều lần. Đợi 10 phút rồi thử lại.")
        if not BAT or not hmac.compare_digest(str(mk).encode(), MAT_KHAU.encode()):
            n += 1
            _sai[ip] = (0, time.time() + 600) if n >= 5 else (n, 0)
            raise PermissionError("Mật khẩu chưa đúng.")
        _sai.pop(ip, None)
        ma = secrets.token_urlsafe(32)
        _phien[ma] = {"het": time.time() + 12 * 3600, "ip": ip, "vao": time.time(), "may": "Điện thoại" if re.search("Mobile|Android|iPhone|iPad", may) else "Máy tính"}
        return ma
