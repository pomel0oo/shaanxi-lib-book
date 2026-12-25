/**
 * 《碛砂藏》经折装宋刻善本程序化绘叶引擎 (1200 × 760)
 * 搭载烘焙老麻纸肌理贴图（帘纹、链纹、纤维、氧化茶斑）
 * 与木刻雕版吸墨效果（四周双边、黑口鱼尾、乌丝栏、卧龙古刹藏印、飞白朱砂印）。
 */

(function () {
  const W = 1200;
  const H = 760;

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

  let cachedPaperImg = null;
  let paperLoading = false;
  const readyCallbacks = [];

  function ensurePaperImage(cb) {
    if (cachedPaperImg && cachedPaperImg.complete) {
      if (cb) cb(cachedPaperImg);
      return;
    }
    if (cb) readyCallbacks.push(cb);
    if (paperLoading) return;
    const src = window.QISHA_TEXTURES && window.QISHA_TEXTURES.paperAlbedo;
    if (!src) return;
    paperLoading = true;
    const img = new Image();
    img.onload = () => {
      cachedPaperImg = img;
      readyCallbacks.splice(0).forEach((fn) => fn(img));
    };
    img.src = src;
  }

  function createSeededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function paintSutraInto(canvas, paperImg) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const rand = createSeededRandom(1231);

    // 1. Real Song hemp-paper albedo substrate (with procedural fallback before image decodes)
    if (paperImg) {
      ctx.drawImage(paperImg, 0, 0, W, H);
    } else {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#EBD9B7");
      bg.addColorStop(0.5, "#E2C99C");
      bg.addColorStop(1, "#D5B684");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle warm edge patina
    const edgeVig = ctx.createRadialGradient(W / 2, H / 2, W * 0.30, W / 2, H / 2, W * 0.68);
    edgeVig.addColorStop(0, "rgba(95, 68, 34, 0)");
    edgeVig.addColorStop(1, "rgba(95, 68, 34, 0.22)");
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, W, H);

    // Render woodblock ink onto an offscreen ink layer so we can multiply + add microscopic paper-tooth wear
    const inkCanvas = document.createElement("canvas");
    inkCanvas.width = W;
    inkCanvas.height = H;
    const ic = inkCanvas.getContext("2d");

    const inkColor = "#231B15";
    const ox = 56;
    const oy = 56;
    const ow = W - ox * 2;
    const oh = H - oy * 2;

    // 2. 四周双边 (outer thick + inner thin woodblock border)
    ic.strokeStyle = inkColor;
    ic.lineWidth = 5.2;
    ic.strokeRect(ox, oy, ow, oh);
    ic.lineWidth = 1.6;
    ic.strokeRect(ox + 9, oy + 9, ow - 18, oh - 18);

    const ix = ox + 9;
    const iy = oy + 9;
    const iw = ow - 18;
    const ih = oh - 18;

    // 3. Central 版心 (黑口 + 上下鱼尾 + 刊名)
    const cx = W / 2;
    const heartW = 74;
    const hl = cx - heartW / 2;
    const hr = cx + heartW / 2;

    ic.strokeStyle = inkColor;
    ic.lineWidth = 2;
    ic.beginPath();
    ic.moveTo(hl, iy); ic.lineTo(hl, iy + ih);
    ic.moveTo(hr, iy); ic.lineTo(hr, iy + ih);
    ic.stroke();

    ic.fillStyle = inkColor;
    ic.fillRect(hl + 14, iy + 26, heartW - 28, 36);
    ic.fillRect(hl + 14, iy + ih - 62, heartW - 28, 36);

    function drawFishTail(yPos, flip) {
      ic.beginPath();
      if (!flip) {
        ic.moveTo(hl + 10, yPos);
        ic.lineTo(hr - 10, yPos);
        ic.lineTo(hr - 10, yPos + 28);
        ic.lineTo(cx, yPos + 14);
        ic.lineTo(hl + 10, yPos + 28);
      } else {
        ic.moveTo(hl + 10, yPos);
        ic.lineTo(cx, yPos + 14);
        ic.lineTo(hr - 10, yPos);
        ic.lineTo(hr - 10, yPos + 28);
        ic.lineTo(hl + 10, yPos + 28);
      }
      ic.closePath();
      ic.fill();
    }
    drawFishTail(iy + 88, false);
    drawFishTail(iy + ih - 116, true);

    ic.fillStyle = inkColor;
    ic.font = `700 22px "Noto Serif SC", "Songti SC", "STSong", serif`;
    ic.textAlign = "center";
    ic.textBaseline = "middle";
    ["碛", "砂", "藏", "·", "陕", "西", "本"].forEach((ch, idx) => {
      ic.fillText(ch, cx, iy + 185 + idx * 42);
    });

    // 4. 乌丝栏 vertical grid lines
    const rightWidth = (ix + iw) - hr;
    const leftWidth = hl - ix;
    const colW = rightWidth / RIGHT_COLS.length;

    ic.strokeStyle = "rgba(35, 27, 21, 0.62)";
    ic.lineWidth = 1.15;
    for (let i = 1; i < RIGHT_COLS.length; i++) {
      const rx = hr + i * colW;
      ic.beginPath(); ic.moveTo(rx, iy); ic.lineTo(rx, iy + ih); ic.stroke();
      const lx = ix + i * (leftWidth / LEFT_COLS.length);
      ic.beginPath(); ic.moveTo(lx, iy); ic.lineTo(lx, iy + ih); ic.stroke();
    }

    // Engraved Song woodblock calligraphy
    ic.fillStyle = inkColor;
    ic.textAlign = "center";
    ic.textBaseline = "middle";
    function drawCols(cols, startRightX, widthPerCol, isColophonSide) {
      cols.forEach((text, cIdx) => {
        const colCenterX = startRightX - widthPerCol * (cIdx + 0.5);
        const chars = Array.from(text);
        const topPad = isColophonSide && cIdx >= 4 ? iy + 68 : iy + 48;
        const availH = ih - (topPad - iy) - 46;
        const stepY = Math.min(50, availH / Math.max(chars.length, 10));
        const isTitle = !isColophonSide && cIdx === 0;
        ic.font = `${isTitle ? 700 : 600} ${isTitle ? 27 : 26}px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif`;
        ic.globalAlpha = (isColophonSide && cIdx >= 4 ? 0.86 : 0.94) * (0.94 + rand() * 0.06);
        chars.forEach((ch, rIdx) => {
          const jx = (rand() - 0.5) * 1.1;
          const jy = (rand() - 0.5) * 1.1;
          ic.fillText(ch, colCenterX + jx, topPad + rIdx * stepY + stepY * 0.35 + jy);
        });
      });
      ic.globalAlpha = 1;
    }
    drawCols(RIGHT_COLS, ix + iw, colW, false);
    drawCols(LEFT_COLS, hl, leftWidth / LEFT_COLS.length, true);

    // Subtle woodblock wear / paper-tooth ink dropout so ink looks authentically absorbed into hemp fibers
    ic.save();
    ic.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 650; i++) {
      const wx = rand() * W;
      const wy = rand() * H;
      const wr = 0.6 + rand() * 1.9;
      ic.fillStyle = `rgba(0,0,0,${(0.14 + rand() * 0.28).toFixed(2)})`;
      ic.beginPath();
      ic.arc(wx, wy, wr, 0, Math.PI * 2);
      ic.fill();
    }
    ic.restore();

    // Composite ink with multiply blend so paper fibers & bamboo laid lines shine naturally through ink
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.90;
    ctx.drawImage(inkCanvas, 0, 0);
    ctx.restore();

    // Soft natural center accordion spine valley shading
    const foldGrad = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
    foldGrad.addColorStop(0, "rgba(72, 48, 24, 0)");
    foldGrad.addColorStop(0.5, "rgba(62, 40, 20, 0.20)");
    foldGrad.addColorStop(1, "rgba(72, 48, 24, 0)");
    ctx.fillStyle = foldGrad;
    ctx.fillRect(cx - 24, 0, 48, H);

    // Faint accordion crease hints at the 6-panel boundaries (200, 400, 600, 800, 1000)
    [200, 400, 800, 1000].forEach((fx) => {
      const fg = ctx.createLinearGradient(fx - 10, 0, fx + 10, 0);
      fg.addColorStop(0, "rgba(72, 48, 24, 0)");
      fg.addColorStop(0.5, "rgba(72, 48, 24, 0.11)");
      fg.addColorStop(1, "rgba(72, 48, 24, 0)");
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 10, 0, 20, H);
    });

    // 5. Antique collector's vermilion seal on upper-right margin (卧龙古刹)
    drawAntiqueSeal(ctx, ix + iw - 54, iy + 22, 42, "卧龙古刹", "rgba(156, 48, 38, 0.72)", true);

    // 6. Subtle designated colophon seal frame on lower-left (Step 4)
    ctx.save();
    ctx.strokeStyle = "rgba(168, 50, 38, 0.26)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(86, 560, 82, 82);
    ctx.restore();
  }

  function renderRestoredSutraLeaf(onReady) {
    const canvas = document.createElement("canvas");
    paintSutraInto(canvas, cachedPaperImg);
    ensurePaperImage((img) => {
      paintSutraInto(canvas, img);
      if (onReady) onReady(canvas);
    });
    return canvas;
  }

  function drawAntiqueSeal(ctx, x, y, size, text, color, aged = true) {
    const clean = Array.from((text || "善本").replace(/\s+/g, "")).slice(0, 4);
    const sc = document.createElement("canvas");
    sc.width = Math.ceil(size + 8);
    sc.height = Math.ceil(size + 8);
    const sctx = sc.getContext("2d");

    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.roundRect(4, 4, size, size, 3);
    sctx.fill();
    sctx.strokeStyle = "rgba(245, 236, 218, 0.88)";
    sctx.lineWidth = 2;
    sctx.strokeRect(8, 8, size - 8, size - 8);
    sctx.fillStyle = "rgba(245, 236, 218, 0.94)";
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.font = `700 ${Math.round(size * 0.31)}px "Noto Serif SC", "Songti SC", serif`;
    if (clean.length === 4) {
      const p = size * 0.29;
      sctx.fillText(clean[0], 4 + size - p, 4 + p);
      sctx.fillText(clean[1], 4 + size - p, 4 + size - p);
      sctx.fillText(clean[2], 4 + p, 4 + p);
      sctx.fillText(clean[3], 4 + p, 4 + size - p);
    } else if (clean.length === 2) {
      sctx.fillText(clean[0], 4 + size / 2, 4 + size * 0.32);
      sctx.fillText(clean[1], 4 + size / 2, 4 + size * 0.68);
    } else {
      sctx.fillText(clean.join(""), 4 + size / 2, 4 + size / 2);
    }

    // Authentic cinnabar ink-paste texture & carved stone 飞白 grain
    if (aged) {
      const r = createSeededRandom(551);
      sctx.save();
      sctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 65; i++) {
        sctx.fillStyle = `rgba(0,0,0,${(0.18 + r() * 0.42).toFixed(2)})`;
        sctx.beginPath();
        sctx.arc(4 + r() * size, 4 + r() * size, 0.6 + r() * 1.4, 0, Math.PI * 2);
        sctx.fill();
      }
      sctx.restore();
    }

    ctx.save();
    ctx.drawImage(sc, x - 4, y - 4);
    ctx.restore();
  }

  window.QishaSutraRenderer = {
    width: W,
    height: H,
    renderRestoredSutraLeaf,
    drawAntiqueSeal
  };
})();
