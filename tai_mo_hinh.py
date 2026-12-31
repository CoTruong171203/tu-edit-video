import os, sys, time
os.environ["HF_HOME"]=os.path.join(os.environ.get("TU_EDIT_CONG_CU") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "Công cụ"), "cache", "hf"); os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"]="1"
t=time.time()
from huggingface_hub import snapshot_download
p=snapshot_download("google/siglip2-base-patch16-224", allow_patterns=["*.json","*.model","model.safetensors"])
print(p, time.time()-t)
