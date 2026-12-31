"""Tách người khỏi nền một đoạn video, ra webm có kênh trong suốt.  python tach_nguoi.py vao.mp4 tu den ra.webm"""
import io
import subprocess
import sys
from pathlib import Path

import numpy as np
import torch

from chung import AN, GOC, doc_khung

vao, tu, den, ra = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), Path(sys.argv[4])
W, H = 1080, 1920
m = torch.jit.load(io.BytesIO((GOC / "mo_hinh/rvm_mobilenetv3_fp32.torchscript").read_bytes())).cuda().eval()
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p",
                      "-b:v", "0", "-crf", "20", "-deadline", "realtime", "-cpu-used", "6", "-row-mt", "1", "-g", "15", "-auto-alt-ref", "0", str(ra)], stdin=subprocess.PIPE, creationflags=AN)
r = [None] * 4
with torch.inference_mode():
    for k in doc_khung(vao, 30, W, H, tu, den - tu + .1):
        x = torch.from_numpy(k.copy()).cuda().permute(2, 0, 1)[None].float() / 255
        f, a, *r = m(x, *r, downsample_ratio=.25)
        p.stdin.write((torch.cat([f, a], 1)[0].clamp(0, 1).permute(1, 2, 0) * 255).byte().cpu().numpy().tobytes())
p.stdin.close()
sys.exit(p.wait())
