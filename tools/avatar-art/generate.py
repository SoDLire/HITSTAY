"""Draws the missing pictures of jobs.json with a local ComfyUI (free, nothing leaves the computer).

usage: python generate.py [picture name ...]     ComfyUI must be listening on 127.0.0.1:8188
Models: Qwen-Image-Edit 2511 (GGUF Q4_K_M) with its 4-step Lightning LoRA.
"""
import io
import json
import sys
import time
import urllib.request
import uuid
from pathlib import Path
from PIL import Image

SERVER = "http://127.0.0.1:8188"
HERE = Path(__file__).parent
PICTURES = HERE / "pictures"


def post(path, body, kind="application/json"):
    request = urllib.request.Request(SERVER + path, body, {"Content-Type": kind})
    return json.load(urllib.request.urlopen(request))


def upload(path):
    png = io.BytesIO()
    Image.open(path).convert("RGB").save(png, "PNG")
    mark = uuid.uuid4().hex
    head = (f'--{mark}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{mark}\r\n'
            f'Content-Disposition: form-data; name="image"; filename="hitstay_{path.stem}.png"\r\nContent-Type: image/png\r\n\r\n')
    body = head.encode() + png.getvalue() + f"\r\n--{mark}--\r\n".encode()
    return post("/upload/image", body, f"multipart/form-data; boundary={mark}")["name"]


def graph(job):
    nodes = {
        "unet": ("UnetLoaderGGUF", {"unet_name": "qwen-image-edit-2511-Q4_K_M.gguf"}),
        "lora": ("LoraLoaderModelOnly", {"model": ["unet", 0], "lora_name": "Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors", "strength_model": 1.0}),
        "shift": ("ModelSamplingAuraFlow", {"model": ["lora", 0], "shift": 3.0}),
        "norm": ("CFGNorm", {"model": ["shift", 0], "strength": 1.0}),
        "clip": ("CLIPLoader", {"clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image", "device": "default"}),
        "vae": ("VAELoader", {"vae_name": "qwen_image_vae.safetensors"}),
        "empty": ("EmptySD3LatentImage", {"width": job.get("w", 1024), "height": job.get("h", 1024), "batch_size": 1}),
        "prompt": ("TextEncodeQwenImageEditPlus", {"clip": ["clip", 0], "vae": ["vae", 0], "prompt": job["prompt"]}),
        "none": ("ConditioningZeroOut", {"conditioning": ["prompt", 0]}),
        "draw": ("KSampler", {"model": ["norm", 0], "positive": ["prompt", 0], "negative": ["none", 0], "latent_image": ["empty", 0], "seed": job["seed"],
                              "steps": 4, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0}),
        "pixels": ("VAEDecode", {"samples": ["draw", 0], "vae": ["vae", 0]}),
        "out": ("SaveImage", {"images": ["pixels", 0], "filename_prefix": f"hitstay/{job['name']}"}),
    }
    for index, image in enumerate(job["images"], 1):
        nodes[f"image{index}"] = ("LoadImage", {"image": upload((HERE / image).resolve())})
        nodes["prompt"][1][f"image{index}"] = [f"image{index}", 0]
    return {key: {"class_type": kind, "inputs": inputs} for key, (kind, inputs) in nodes.items()}


def draw(job):
    ticket = post("/prompt", json.dumps({"prompt": graph(job)}).encode())["prompt_id"]
    while True:
        done = json.load(urllib.request.urlopen(f"{SERVER}/history/{ticket}")).get(ticket)
        if done:
            break
        time.sleep(1)
    if done["status"]["status_str"] != "success":
        raise SystemExit(f"{job['name']}: {json.dumps(done['status'])[-600:]}")
    image = done["outputs"]["out"]["images"][0]
    url = f"{SERVER}/view?filename={image['filename']}&subfolder={image['subfolder']}&type=output"
    Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert("RGB").save(PICTURES / f"{job['name']}.webp", lossless=True)


if __name__ == "__main__":
    wanted = sys.argv[1:]
    for job in json.loads((HERE / "jobs.json").read_text(encoding="utf8")):
        missing = not (PICTURES / f"{job['name']}.webp").exists()
        if job["name"] in wanted or (missing and not wanted):
            draw(job)
            print(job["name"], "drawn", flush=True)
