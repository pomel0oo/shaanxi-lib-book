# -*- coding: utf-8 -*-
"""
生成《碛砂重光 · 陕西省图书馆古籍数字修复工坊》新中式展板二维码卡片 (900×1160 PNG)
并使用 OpenCV 严格校验解码结果。
"""

import os
import shutil
import qrcode
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

URL = "https://pomel0oo.github.io/shaanxi-lib-book/"
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ASCII = os.path.join(BASE_DIR, "assets", "qr-card.png")
OUT_CN = os.path.join(BASE_DIR, "assets", "陕图扫码体验二维码.png")


def find_font(candidates, size):
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def main():
    W, H = 900, 1160
    paper = (245, 239, 227)
    ink = (35, 30, 26)
    ink_soft = (91, 82, 72)
    gold = (158, 118, 59)
    accent = (55, 105, 90)
    seal_red = (168, 50, 38)

    card = Image.new("RGB", (W, H), paper)
    rng = np.random.default_rng(2026)
    arr = np.clip(np.array(card, dtype=np.int16) + rng.integers(-4, 5, size=(H, W, 1)), 0, 255).astype(np.uint8)
    card = Image.fromarray(arr, mode="RGB")
    draw = ImageDraw.Draw(card)

    draw.rectangle([34, 34, W - 34, H - 34], outline=gold, width=2)
    draw.rectangle([44, 44, W - 44, H - 44], outline=(202, 184, 152), width=1)
    cm = 22
    for (cx, cy, sx, sy) in [
        (34, 34, 1, 1), (W - 34, 34, -1, 1),
        (34, H - 34, 1, -1), (W - 34, H - 34, -1, -1),
    ]:
        draw.line([(cx, cy), (cx + sx * cm, cy)], fill=gold, width=4)
        draw.line([(cx, cy), (cx, cy + sy * cm)], fill=gold, width=4)

    serif_paths = [r"C:\Windows\Fonts\simsun.ttc", r"C:\Windows\Fonts\STSONG.TTF", r"C:\Windows\Fonts\msyhbd.ttc"]
    kai_paths = [r"C:\Windows\Fonts\simkai.ttf", r"C:\Windows\Fonts\STKAITI.TTF", r"C:\Windows\Fonts\simsun.ttc"]
    sans_paths = [r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"]

    f_eyebrow = find_font(sans_paths, 20)
    f_title = find_font(serif_paths, 58)
    f_sub = find_font(kai_paths, 26)
    f_seal = find_font(serif_paths, 21)
    f_tip = find_font(sans_paths, 21)
    f_url = find_font(sans_paths, 19)

    draw.text((W // 2, 108), "陕西省图书馆 · 《碛砂藏》典籍活化", fill=gold, font=f_eyebrow, anchor="mm")
    draw.text((W // 2 - 22, 182), "碛砂重光", fill=ink, font=f_title, anchor="mm")
    sx0, sy0, sz = W // 2 + 118, 152, 56
    draw.rounded_rectangle([sx0, sy0, sx0 + sz, sy0 + sz], radius=6, fill=seal_red)
    draw.rounded_rectangle([sx0 + 4, sy0 + 4, sx0 + sz - 4, sy0 + sz - 4], radius=4, outline=(250, 244, 234), width=2)
    draw.text((sx0 + sz // 2, sy0 + sz // 2 + 1), "善本", fill=(250, 244, 234), font=f_seal, anchor="mm")

    draw.text((W // 2, 248), "拂尘 · 润湿 · 补缺 · 压平钤印", fill=ink_soft, font=f_sub, anchor="mm")
    draw.line([(160, 290), (W - 160, 290)], fill=(204, 190, 166), width=2)

    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=14, border=4)
    qr.add_data(URL)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="#231E1A", back_color="#FFFFFF").convert("RGB").resize((500, 500), Image.Resampling.NEAREST)

    qx, qy = (W - 500) // 2, 342
    draw.rounded_rectangle([qx - 22, qy - 22, qx + 522, qy + 522], radius=12, fill=(255, 255, 255), outline=(204, 190, 166), width=2)
    card.paste(qr_img, (qx, qy))

    draw.text((W // 2, 922), "扫码体验古籍数字修复", fill=ink, font=find_font(serif_paths, 30), anchor="mm")
    draw.text((W // 2, 968), "建议开启声音 · 礼成可典藏专属纪念书签", fill=ink_soft, font=f_tip, anchor="mm")

    draw.rounded_rectangle([120, 1018, W - 120, 1068], radius=25, fill=(235, 227, 210), outline=(204, 190, 166), width=1)
    draw.text((W // 2, 1043), URL, fill=accent, font=f_url, anchor="mm")

    os.makedirs(os.path.dirname(OUT_ASCII), exist_ok=True)
    card.save(OUT_ASCII, format="PNG", optimize=True)
    shutil.copyfile(OUT_ASCII, OUT_CN)

    cv_img = cv2.imdecode(np.fromfile(OUT_ASCII, dtype=np.uint8), cv2.IMREAD_COLOR)
    decoded, _, _ = cv2.QRCodeDetector().detectAndDecode(cv_img)
    print(f"OpenCV decoded: {decoded!r}")
    assert decoded == URL, f"Mismatch: {decoded!r}"
    print("QR card saved & verified:", OUT_ASCII)


if __name__ == "__main__":
    main()
