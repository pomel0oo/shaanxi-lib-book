# -*- coding: utf-8 -*-
"""
生成《碛砂重光》博物馆级古籍物理贴图与法线贴图：
1. assets/textures/paper_albedo.jpg  (1600×1024) 南宋老麻纸肌理（帘纹、链纹、纤维、氧化茶斑）
2. assets/textures/paper_normal.jpg  (1024×656)  切线空间法线贴图（供 3D 侧光鉴帘纹使用）
3. assets/textures/brocade_cover.jpg (1024×1024) 宋锦万字菱格织锦护板 + 象牙宣纸竖排签条
4. assets/textures/wood_desk.jpg     (1024×1024) 老红木/核桃木修复案台木纹
并同步编码为 Base64 Data URI 写入 js/textures-data.js，确保双击 file:// 与 GitHub Pages 零跨域加载。
"""

import os
import json
import math
import base64
from io import BytesIO
import numpy as np
from scipy.ndimage import gaussian_filter, sobel
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(BASE_DIR, "assets", "textures")
OUT_JS = os.path.join(BASE_DIR, "js", "textures-data.js")
os.makedirs(TEX_DIR, exist_ok=True)


def fbm_2d(h, w, octaves=(120, 48, 18, 6), weights=(0.48, 0.27, 0.16, 0.09), seed=42):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    for sigma, wt in zip(octaves, weights):
        scale = max(1, int(sigma / 6))
        sh, sw = max(4, h // scale), max(4, w // scale)
        n = rng.random((sh, sw), dtype=np.float32)
        b = gaussian_filter(n, sigma=max(1.0, sigma / scale))
        up = np.array(Image.fromarray((b * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=np.float32)
        up = (up - up.min()) / (up.max() - up.min() + 1e-6)
        acc += up * wt
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-6)


def generate_paper_textures():
    print("Generating paper_albedo.jpg & paper_normal.jpg...")
    W, H = 1600, 1024
    rng = np.random.default_rng(1234)

    # Multi-scale organic oxidation & fiber heightfield
    mottle_lg = fbm_2d(H, W, octaves=(160, 64, 24), weights=(0.55, 0.30, 0.15), seed=10)
    mottle_sm = fbm_2d(H, W, octaves=(12, 4, 2), weights=(0.45, 0.35, 0.20), seed=20)
    cockle = fbm_2d(H, W, octaves=(90, 36), weights=(0.65, 0.35), seed=30)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Authentic bamboo screen laid lines (帘纹, horizontal ridges) & chain lines (链纹, vertical seams)
    laid_period = 5.4
    laid = 0.5 + 0.5 * np.sin((yy + 1.1 * np.sin(xx * 0.008)) * (2.0 * math.pi / laid_period))
    laid = np.power(laid, 1.35)

    chain = np.zeros_like(xx)
    for cx in np.arange(44, W, 74):
        chain += np.exp(-((xx - cx) / 1.55) ** 2)
    chain = np.clip(chain, 0.0, 1.0)

    # Build base aged Song hemp-paper albedo (#E9D5B0 -> #CFAF7E oxidation)
    c_light = np.array([239.0, 222.0, 189.0], dtype=np.float32)
    c_mid = np.array([218.0, 193.0, 149.0], dtype=np.float32)
    c_dark = np.array([176.0, 142.0, 96.0], dtype=np.float32)

    img = c_light * (1 - mottle_lg[..., None]) + c_mid * mottle_lg[..., None]
    img = img * (0.94 + 0.12 * mottle_sm[..., None])
    # Subtle laid/chain line shading
    img -= laid[..., None] * 7.5
    img -= chain[..., None] * 9.5

    # Natural aged water/edge patina vignette
    nx = (xx / W - 0.5) * 2.0
    ny = (yy / H - 0.5) * 2.0
    edge = np.clip((nx**4 + ny**4) * 0.28 + (nx**2 + ny**2) * 0.10, 0.0, 0.42)
    img = img * (1 - edge[..., None]) + c_dark * edge[..., None]

    # Soft broad fBm tea-oxidation washes (no artificial round bubbles)
    tea_field = fbm_2d(H, W, octaves=(110, 42, 16), weights=(0.55, 0.30, 0.15), seed=45)
    tea_mask = np.clip((tea_field - 0.56) / 0.32, 0.0, 1.0)
    tea_mask = gaussian_filter(tea_mask, sigma=18)
    tea_color = np.array([170.0, 132.0, 82.0], dtype=np.float32)
    img = img * (1.0 - 0.22 * tea_mask[..., None]) + tea_color * (0.22 * tea_mask[..., None])

    base_rgba = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB").convert("RGBA")

    # Fine mulberry/hemp fibers baked into both albedo and heightfield
    fiber_albedo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fiber_height = np.zeros((H, W), dtype=np.float32)
    fad = ImageDraw.Draw(fiber_albedo)
    fhd = ImageDraw.Draw(Image.fromarray((fiber_height * 255).astype(np.uint8), mode="L"))
    fh_img = Image.new("L", (W, H), 0)
    fhd = ImageDraw.Draw(fh_img)

    for _ in range(1100):
        x0, y0 = rng.uniform(0, W), rng.uniform(0, H)
        ang = rng.uniform(0, 2 * math.pi)
        ln = rng.uniform(8, 38)
        x1 = x0 + math.cos(ang) * ln
        y1 = y0 + math.sin(ang) * ln
        mx = (x0 + x1) / 2 + rng.uniform(-5, 5)
        my = (y0 + y1) / 2 + rng.uniform(-5, 5)
        if rng.random() < 0.56:
            fad.line([(x0, y0), (mx, my), (x1, y1)], fill=(122, 92, 52, int(rng.uniform(18, 42))), width=1)
        else:
            fad.line([(x0, y0), (mx, my), (x1, y1)], fill=(252, 244, 224, int(rng.uniform(24, 58))), width=1)
        fhd.line([(x0, y0), (mx, my), (x1, y1)], fill=int(rng.uniform(80, 190)), width=1)

    # Subtle foxing tiny dark dots
    for _ in range(360):
        px, py = rng.uniform(0, W), rng.uniform(0, H)
        pr = rng.uniform(0.8, 2.5)
        fad.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(108, 72, 38, int(rng.uniform(26, 70))))

    fiber_albedo = fiber_albedo.filter(ImageFilter.GaussianBlur(0.35))
    albedo_final = Image.alpha_composite(base_rgba, fiber_albedo).convert("RGB")
    albedo_path = os.path.join(TEX_DIR, "paper_albedo.jpg")
    albedo_final.save(albedo_path, quality=88, optimize=True)

    # Tangent-space Normal Map from combined heightfield (laid lines + chain + fibers + cockling)
    fh_arr = np.array(fh_img.filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32) / 255.0
    height = 0.34 * laid + 0.24 * (1.0 - chain) + 0.26 * cockle + 0.22 * mottle_sm + 0.22 * fh_arr
    nw, nh = 1024, 656
    h_small = np.array(Image.fromarray((np.clip(height, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.BICUBIC), dtype=np.float32) / 255.0

    strength = 4.2
    dx = sobel(h_small, axis=1) * strength
    dy = sobel(h_small, axis=0) * strength
    dz = np.ones_like(dx)
    norm = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6
    normal_rgb = np.stack([
        (-dx / norm * 0.5 + 0.5),
        (-dy / norm * 0.5 + 0.5),
        (dz / norm * 0.5 + 0.5),
    ], axis=-1)
    normal_img = Image.fromarray(np.clip(normal_rgb * 255, 0, 255).astype(np.uint8), mode="RGB")
    normal_path = os.path.join(TEX_DIR, "paper_normal.jpg")
    normal_img.save(normal_path, quality=86, optimize=True)
    return albedo_path, normal_path


def find_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def generate_brocade_cover():
    print("Generating brocade_cover.jpg...")
    W, H = 1024, 1024
    # Deep indigo-umber Song silk brocade (宋锦书衣)
    base_rgb = np.array([46.0, 58.0, 68.0], dtype=np.float32)
    weave = fbm_2d(H, W, octaves=(60, 18, 4), weights=(0.5, 0.3, 0.2), seed=77)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    # Fine warp/weft silk thread sheen
    warp = 0.5 + 0.5 * np.sin(xx * 2.0 * math.pi / 4.0)
    weft = 0.5 + 0.5 * np.sin(yy * 2.0 * math.pi / 4.0)
    silk = 0.88 + 0.12 * (0.5 * warp + 0.5 * weft) + 0.14 * (weave - 0.5)
    img = base_rgb[None, None, :] * silk[..., None]

    canvas = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB").convert("RGBA")
    pat = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pat)

    # Traditional Song diamond lattice + subtle gold floret medallions
    step = 96
    gold_line = (182, 146, 86, 68)
    gold_dot = (206, 174, 108, 86)
    for gy in range(-step, H + step, step):
        for gx in range(-step, W + step, step):
            cx, cy = gx + step // 2, gy + step // 2
            pd.polygon([(cx, cy - 38), (cx + 38, cy), (cx, cy + 38), (cx - 38, cy)], outline=gold_line)
            pd.polygon([(cx, cy - 22), (cx + 22, cy), (cx, cy + 22), (cx - 22, cy)], outline=(146, 118, 72, 46))
            # 4-petal woven floret
            for dx, dy in [(0, -9), (9, 0), (0, 9), (-9, 0)]:
                pd.ellipse([cx + dx - 4, cy + dy - 4, cx + dx + 4, cy + dy + 4], fill=gold_dot)
            pd.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(46, 58, 68, 220))

    canvas = Image.alpha_composite(canvas, pat)

    # Subtle worn border & woven silk corners
    edge_d = ImageDraw.Draw(canvas)
    edge_d.rectangle([16, 16, W - 16, H - 16], outline=(168, 136, 84, 72), width=3)

    # Authentic mounted ivory-Xuan vertical title slip (签条) on upper-left
    sx0, sy0, sx1, sy1 = 108, 92, 232, 650
    edge_d.rectangle([sx0 - 5, sy0 - 5, sx1 + 5, sy1 + 5], fill=(32, 38, 44, 180))
    edge_d.rectangle([sx0, sy0, sx1, sy1], fill=(242, 233, 210, 255), outline=(146, 112, 62, 210), width=4)
    edge_d.rectangle([sx0 + 10, sy0 + 10, sx1 - 10, sy1 - 10], outline=(146, 112, 62, 120), width=1)

    serif = find_font([r"C:\Windows\Fonts\simsun.ttc", r"C:\Windows\Fonts\STSONG.TTF", r"C:\Windows\Fonts\msyhbd.ttc"], 56)
    small = find_font([r"C:\Windows\Fonts\simkai.ttf", r"C:\Windows\Fonts\simsun.ttc"], 26)
    scx = (sx0 + sx1) // 2
    for i, ch in enumerate("碛砂藏"):
        edge_d.text((scx, sy0 + 96 + i * 96), ch, fill=(32, 26, 20, 255), font=serif, anchor="mm")
    for i, ch in enumerate("陕西本"):
        edge_d.text((scx, sy0 + 402 + i * 44), ch, fill=(92, 74, 52, 235), font=small, anchor="mm")

    out_path = os.path.join(TEX_DIR, "brocade_cover.jpg")
    canvas.convert("RGB").save(out_path, quality=88, optimize=True)
    return out_path


def generate_wood_desk():
    print("Generating wood_desk.jpg...")
    W, H = 1024, 1024
    base_n = fbm_2d(H, W, octaves=(120, 48, 16), weights=(0.55, 0.30, 0.15), seed=99)
    base_n = gaussian_filter(base_n, sigma=(4, 24))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rings = 0.5 + 0.5 * np.sin((yy * 0.055 + base_n * 8.2) * 1.4)
    rings = np.power(rings, 0.82)

    c_dark = np.array([38.0, 27.0, 21.0], dtype=np.float32)
    c_warm = np.array([68.0, 49.0, 37.0], dtype=np.float32)
    img = c_dark * (1 - rings[..., None]) + c_warm * rings[..., None]
    # Subtle silky wood pores
    fine = gaussian_filter(np.random.default_rng(123).random((H, W), dtype=np.float32), sigma=(0.7, 9.0))
    img += (fine[..., None] - 0.5) * 10.0
    out_path = os.path.join(TEX_DIR, "wood_desk.jpg")
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB").save(out_path, quality=86, optimize=True)
    return out_path


def encode_js(paths):
    data = {}
    for key, path in paths.items():
        with open(path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        data[key] = f"data:image/jpeg;base64,{b64}"
        print(f"Encoded {key}: {len(b64)//1024} KB base64")
    content = (
        "/**\n"
        " * 内嵌博物馆级古籍物理贴图与法线贴图（由 scripts/generate_sutra_textures.py 生成）\n"
        " * 确保 file:// 与 GitHub Pages 零跨域加载。\n"
        " */\n"
        f"window.QISHA_TEXTURES = {json.dumps(data, ensure_ascii=False)};\n"
    )
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Wrote {OUT_JS} ({os.path.getsize(OUT_JS)//1024} KB)")


def main():
    albedo, normal = generate_paper_textures()
    brocade = generate_brocade_cover()
    wood = generate_wood_desk()
    encode_js({
        "paperAlbedo": albedo,
        "paperNormal": normal,
        "brocadeCover": brocade,
        "woodDesk": wood,
    })
    print("All PBR textures baked successfully!")


if __name__ == "__main__":
    main()
