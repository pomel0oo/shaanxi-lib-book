/**
 * 《碛砂藏》经折装宋刻善本程序化绘叶引擎 (1200 × 760)
 * 忠实还原：老麻纸帘纹肌理、四周双边、版心黑口鱼尾、乌丝栏界格、
 * 竖排雕版经文、刊刻牌记与卧龙寺藏印。
 */

(function () {
  const W = 1200;
  const H = 760;

  // Classic canonical lines & authentic Qisha Canon colophon (public-domain historical prose)
  const RIGHT_COLS = [
    "大般若波罗蜜多经卷第一",
    "唐三藏法师玄奘奉诏译",
    "如是我闻一时薄伽梵住",
    "王舍城鹫峰山中与大苾",
    "刍众千二百五十人俱皆",
    "是阿罗汉诸漏已尽无复",
    "烦恼逮得己利尽诸有结",
    "心善解脱慧善解脱如大"
  ];

  const LEFT_COLS = [
    "妙法广演如来清净藏海",
    "光照三千大千世界一切",
    "众生咸得安乐纸寿千年",
    "文脉不绝斯文在兹",
    "平江府碛砂延圣院大藏",
    "经局南宋绍定年间始刻",
    "元明递修存世稀珍善本",
    "陕西省图书馆珍藏重光"
  ];

  function createSeededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function renderRestoredSutraLeaf() {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const rand = createSeededRandom(1231);

    // 1. Aged Song hemp/mulberry paper substrate
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#EBD9B7");
    bg.addColorStop(0.5, "#E6D1A8");
    bg.addColorStop(1, "#DFC69B");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Organic aged paper mottling clouds
    for (let i = 0; i < 42; i++) {
      const cx = rand() * W;
      const cy = rand() * H;
      const r = 60 + rand() * 160;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      const dark = rand() < 0.55;
      rg.addColorStop(0, dark ? "rgba(164, 128, 76, 0.08)" : "rgba(255, 248, 232, 0.11)");
      rg.addColorStop(1, "rgba(164, 128, 76, 0)");
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // Authentic bamboo laid-paper screen lines (帘纹)
    ctx.strokeStyle = "rgba(128, 98, 56, 0.08)";
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 7) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(128, 98, 56, 0.06)";
    for (let x = 36; x < W; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Fine organic hemp fibers
    for (let i = 0; i < 240; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const ang = rand() * Math.PI * 2;
      const ln = 8 + rand() * 24;
      ctx.strokeStyle = rand() < 0.6 ? "rgba(120, 90, 50, 0.12)" : "rgba(255, 246, 224, 0.22)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * ln, y + Math.sin(ang) * ln);
      ctx.stroke();
    }

    // Gentle edge darkening like an antique folio leaf
    const edgeVig = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.68);
    edgeVig.addColorStop(0, "rgba(105, 76, 38, 0)");
    edgeVig.addColorStop(1, "rgba(105, 76, 38, 0.18)");
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, W, H);

    // 2. Authentic 四周双边 (outer thick + inner thin woodblock border)
    const inkColor = "#2A221B";
    const ox = 56;
    const oy = 56;
    const ow = W - ox * 2;
    const oh = H - oy * 2;

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(ox, oy, ow, oh);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(ox + 9, oy + 9, ow - 18, oh - 18);

    const ix = ox + 9;
    const iy = oy + 9;
    const iw = ow - 18;
    const ih = oh - 18;

    // 3. Central 版心 (spine fold strip with 黑口 + 上下鱼尾)
    const cx = W / 2;
    const heartW = 74;
    const hl = cx - heartW / 2;
    const hr = cx + heartW / 2;

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hl, iy); ctx.lineTo(hl, iy + ih);
    ctx.moveTo(hr, iy); ctx.lineTo(hr, iy + ih);
    ctx.stroke();

    // Subtle center fold shadow
    const foldGrad = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
    foldGrad.addColorStop(0, "rgba(80, 56, 30, 0)");
    foldGrad.addColorStop(0.5, "rgba(80, 56, 30, 0.14)");
    foldGrad.addColorStop(1, "rgba(80, 56, 30, 0)");
    ctx.fillStyle = foldGrad;
    ctx.fillRect(cx - 18, 0, 36, H);

    // Upper & lower 黑口 (black spine bars) + 鱼尾 (fishtail notch ornaments)
    ctx.fillStyle = inkColor;
    ctx.fillRect(hl + 14, iy + 26, heartW - 28, 36);
    ctx.fillRect(hl + 14, iy + ih - 62, heartW - 28, 36);

    function drawFishTail(yPos, flip) {
      ctx.beginPath();
      if (!flip) {
        ctx.moveTo(hl + 10, yPos);
        ctx.lineTo(hr - 10, yPos);
        ctx.lineTo(hr - 10, yPos + 28);
        ctx.lineTo(cx, yPos + 14);
        ctx.lineTo(hl + 10, yPos + 28);
      } else {
        ctx.moveTo(hl + 10, yPos);
        ctx.lineTo(cx, yPos + 14);
        ctx.lineTo(hr - 10, yPos);
        ctx.lineTo(hr - 10, yPos + 28);
        ctx.lineTo(hl + 10, yPos + 28);
      }
      ctx.closePath();
      ctx.fill();
    }
    drawFishTail(iy + 88, false);
    drawFishTail(iy + ih - 116, true);

    // Vertical spine inscription
    ctx.fillStyle = inkColor;
    ctx.font = `700 22px "Noto Serif SC", "Songti SC", "STSong", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const spineChars = ["碛", "砂", "藏", "·", "陕", "西", "本"];
    spineChars.forEach((ch, idx) => {
      ctx.fillText(ch, cx, iy + 185 + idx * 42);
    });

    // 4. Vertical 乌丝栏 columns (8 right, 8 left)
    const rightWidth = (ix + iw) - hr;
    const leftWidth = hl - ix;
    const colW = rightWidth / RIGHT_COLS.length;

    ctx.strokeStyle = "rgba(42, 34, 27, 0.56)";
    ctx.lineWidth = 1.1;
    for (let i = 1; i < RIGHT_COLS.length; i++) {
      const rx = hr + i * colW;
      ctx.beginPath(); ctx.moveTo(rx, iy); ctx.lineTo(rx, iy + ih); ctx.stroke();
      const lx = ix + i * (leftWidth / LEFT_COLS.length);
      ctx.beginPath(); ctx.moveTo(lx, iy); ctx.lineTo(lx, iy + ih); ctx.stroke();
    }

    // Engraved Song-style woodblock characters (right-to-left reading order)
    ctx.fillStyle = inkColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    function drawCols(cols, startRightX, widthPerCol, isColophonSide) {
      cols.forEach((text, cIdx) => {
        const colCenterX = startRightX - widthPerCol * (cIdx + 0.5);
        const chars = Array.from(text);
        const topPad = isColophonSide && cIdx >= 4 ? iy + 68 : iy + 48;
        const availH = ih - (topPad - iy) - 46;
        const stepY = Math.min(50, availH / Math.max(chars.length, 10));
        const isTitle = !isColophonSide && cIdx === 0;
        ctx.font = `${isTitle ? 700 : 600} ${isTitle ? 27 : 26}px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif`;
        ctx.globalAlpha = isColophonSide && cIdx >= 4 ? 0.88 : 0.94;
        chars.forEach((ch, rIdx) => {
          // Micro woodblock hand-carving offset for authentic printed feel
          const jx = (rand() - 0.5) * 0.9;
          const jy = (rand() - 0.5) * 0.9;
          ctx.fillText(ch, colCenterX + jx, topPad + rIdx * stepY + stepY * 0.35 + jy);
        });
      });
      ctx.globalAlpha = 1;
    }

    drawCols(RIGHT_COLS, ix + iw, colW, false);
    drawCols(LEFT_COLS, hl, leftWidth / LEFT_COLS.length, true);

    // 5. Antique collector's vermilion seal on upper-right margin (卧龙古刹)
    drawAntiqueSeal(ctx, ix + iw - 54, iy + 22, 42, "卧龙古刹", "rgba(156, 48, 38, 0.72)");

    // 6. Subtle designated colophon seal frame on lower-left (for Step 4 stamping!)
    ctx.save();
    ctx.strokeStyle = "rgba(168, 50, 38, 0.24)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(86, 560, 82, 82);
    ctx.restore();

    return canvas;
  }

  function drawAntiqueSeal(ctx, x, y, size, text, color) {
    const clean = Array.from((text || "善本").replace(/\s+/g, "")).slice(0, 4);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 3);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 236, 218, 0.86)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);
    ctx.fillStyle = "rgba(245, 236, 218, 0.92)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(size * 0.31)}px "Noto Serif SC", "Songti SC", serif`;
    if (clean.length === 4) {
      const p = size * 0.29;
      ctx.fillText(clean[0], x + size - p, y + p);
      ctx.fillText(clean[1], x + size - p, y + size - p);
      ctx.fillText(clean[2], x + p, y + p);
      ctx.fillText(clean[3], x + p, y + size - p);
    } else if (clean.length === 2) {
      ctx.fillText(clean[0], x + size / 2, y + size * 0.32);
      ctx.fillText(clean[1], x + size / 2, y + size * 0.68);
    } else {
      ctx.fillText(clean.join(""), x + size / 2, y + size / 2);
    }
    ctx.restore();
  }

  window.QishaSutraRenderer = {
    width: W,
    height: H,
    renderRestoredSutraLeaf,
    drawAntiqueSeal
  };
})();
