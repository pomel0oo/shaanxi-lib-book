/**
 * 《碛砂重光》四步古籍修复状态与高清肌理合成引擎 (1200 × 760)
 * 直接驱动 3D 案台实时贴图、3D 物理折痕起伏、3D 真实工具切换与自动演示轨迹。
 */

(function () {
  const W = 1200;
  const H = 760;

  const STEP_META = [
    {
      tag: "第一道工序",
      title: "排笔拂尘",
      instruction: "在 3D 案台上挥动「竹柄羊毫排笔」轻扫经叶，顺帘纹拂去百年积尘与烟炱。",
      hint: "在立体经卷上轻扫拂尘 · 可随时点右侧「侧光鉴纸」观察竹帘纹",
      notes: "《碛砂藏》历经七百余载，纸面常积存烟炱与霉灰。陕图修复师遵循“最小干预”原则，先执软羊毫排笔顺竹帘纹干扫浮尘，切忌来回重揉，以免伤及脆弱宋麻纸纤维。"
    },
    {
      tag: "第二道工序",
      title: "润湿展卷",
      instruction: "执「铜嘴细雾喷壶」沿 5 道翘曲板结折痕喷润，亲眼见证立体经叶缓缓舒展平伏。",
      hint: "滑动喷润 5 道翘曲折痕，立体书页将随湿度递进逐渐平伏于案台",
      notes: "陕西本《碛砂藏》部分经卷曾板结粘连、翘曲脆硬。修复团队以“湿度递进法”控雾匀润，纸面短暂浮现微湿水晕，待纤维回软后立体折痕自然舒展而不伤墨色。"
    },
    {
      tag: "第三道工序",
      title: "挑纸补缺",
      instruction: "先执「竹镊」点击 4 处虫蛀残洞落位桑皮补纸，再切换「浆糊排笔」轻扫溜口抚平。",
      hint: "点击残洞落位补纸 → 轻扫补纸完成溜口抚平",
      notes: "修补缺损讲究“整旧如旧、补纸薄于原纸”。先用竹镊将染黄桑皮补纸对齐残洞纤维边缘，再蘸稀小麦淀粉糊用小排笔做“溜口”搭接，平整牢固且后世可逆辨识。"
    },
    {
      tag: "第四道工序",
      title: "压平钤印",
      instruction: "先推滑「红木镇纸压板」抚平全叶，再执「寿山石方印」轻点左下角印位礼成。",
      hint: "滑动红木镇纸压平定型后，轻点左下角红框落印礼成",
      notes: "经叶补齐后须夹入吸湿宣纸与木板加压定型。最后钤盖「碛砂重光」修复守护印，朱砂印泥渗透老麻纸帘纹，象征千年典籍重获新生。"
    }
  ];

  const CREASE_XS = [200, 400, 600, 800, 1000];
  const HOLES = [
    { id: 0, x: 292, y: 242, rx: 46, ry: 34, seed: 11, state: "open", paste: 0, anim: 0 },
    { id: 1, x: 472, y: 505, rx: 52, ry: 36, seed: 23, state: "open", paste: 0, anim: 0 },
    { id: 2, x: 765, y: 218, rx: 48, ry: 32, seed: 37, state: "open", paste: 0, anim: 0 },
    { id: 3, x: 965, y: 468, rx: 54, ry: 40, seed: 51, state: "open", paste: 0, anim: 0 }
  ];
  const SEAL_BOX = { x: 86, y: 560, size: 82 };

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildHoleShape(seed) {
    const rnd = mulberry32(seed);
    const steps = 22;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 0.72 + rnd() * 0.42;
      pts.push({ cosA: Math.cos(a) * wobble, sinA: Math.sin(a) * wobble });
    }
    return pts;
  }

  const HOLE_SHAPES = new Map();
  HOLES.forEach((h) => {
    HOLE_SHAPES.set(h.seed, buildHoleShape(h.seed));
  });

  function makeIrregularPath(ctx, cx, cy, rx, ry, seed, scale = 1.0) {
    let pts = HOLE_SHAPES.get(seed);
    if (!pts) {
      pts = buildHoleShape(seed);
      HOLE_SHAPES.set(seed, pts);
    }
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = cx + pts[i].cosA * rx * scale;
      const py = cy + pts[i].sinA * ry * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  class QishaRestorationWorkbench {
    constructor(opts) {
      this.audio = opts.audio;
      this.onStepChange = opts.onStepChange || (() => {});
      this.onProgress = opts.onProgress || (() => {});
      this.onComplete = opts.onComplete || (() => {});
      this.onToast = opts.onToast || (() => {});
      this.onParticleEmit = opts.onParticleEmit || (() => {});
      this.onSealStamped = opts.onSealStamped || (() => {});
      this.onActionLabelChange = opts.onActionLabelChange || (() => {});

      this.baseSutra = window.QishaSutraRenderer.renderRestoredSutraLeaf();

      this.dustCanvas = document.createElement("canvas");
      this.dustCanvas.width = W;
      this.dustCanvas.height = H;
      this.dustCtx = this.dustCanvas.getContext("2d");

      // Clean high-res texture fed directly into the 3D accordion sutra panels
      this.cleanCanvas = document.createElement("canvas");
      this.cleanCanvas.width = W;
      this.cleanCanvas.height = H;
      this.cleanCtx = this.cleanCanvas.getContext("2d");

      this.step = 0;
      this.completed = [false, false, false, false];
      this.progress = 0;
      this.showGuides = true;

      this.dustGrid = new Uint8Array(20 * 12);
      this.creaseHealth = CREASE_XS.map(() => 1.0);
      this.dampSpots = [];
      this.holes = HOLES.map((h) => ({ ...h }));
      this.pressProgress = 0;
      this.sealStamped = false;
      this.sealStampAnim = 0;
      this.revealSweep = -1;

      this.demoTimer = null;
      this.pulseCursorTimer = null;
      this.demoCursor = { x: W * 0.5, y: H * 0.5, active: false, pressing: false };
      this.stepLock = false;
      this.textureDirty = true;
      this.lastGuideFrame = 0;

      this.initDustLayer();
      this.emitState();
    }

    initDustLayer() {
      const d = this.dustCtx;
      d.clearRect(0, 0, W, H);
      d.globalCompositeOperation = "source-over";
      const rnd = mulberry32(909);

      d.fillStyle = "rgba(74, 56, 36, 0.60)";
      d.fillRect(0, 0, W, H);

      for (let i = 0; i < 68; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const r = 34 + rnd() * 102;
        const rg = d.createRadialGradient(x, y, 4, x, y, r);
        rg.addColorStop(0, rnd() < 0.42 ? "rgba(48, 36, 22, 0.58)" : "rgba(108, 84, 52, 0.40)");
        rg.addColorStop(1, "rgba(74, 56, 36, 0)");
        d.fillStyle = rg;
        d.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 560; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const s = 1.4 + rnd() * 4.2;
        d.fillStyle = rnd() < 0.5 ? "rgba(218, 200, 168, 0.38)" : "rgba(50, 38, 24, 0.48)";
        d.beginPath();
        d.arc(x, y, s, 0, Math.PI * 2);
        d.fill();
      }
      this.dustGrid.fill(0);
      this.textureDirty = true;
    }

    setShowGuides(flag) {
      const next = Boolean(flag);
      if (this.showGuides !== next) {
        this.showGuides = next;
        this.textureDirty = true;
      }
    }

    getCreaseHealth() {
      return this.creaseHealth;
    }

    getDemoCursor() {
      return this.demoCursor;
    }

    getActiveToolType() {
      if (this.completed.every(Boolean)) return "none";
      if (this.step === 0) return "brush";
      if (this.step === 1) return "sprayer";
      if (this.step === 2) {
        return this.holes.some((h) => h.state === "placed") ? "pasteBrush" : "tweezers";
      }
      if (this.step === 3) {
        return this.pressProgress < 1.0 ? "weight" : "seal";
      }
      return "none";
    }

    resetAll() {
      this.stopDemo();
      this.step = 0;
      this.completed = [false, false, false, false];
      this.progress = 0;
      this.creaseHealth = CREASE_XS.map(() => 1.0);
      this.dampSpots = [];
      this.holes = HOLES.map((h) => ({ ...h, state: "open", paste: 0, anim: 0 }));
      this.pressProgress = 0;
      this.sealStamped = false;
      this.sealStampAnim = 0;
      this.revealSweep = -1;
      this.stepLock = false;
      this.textureDirty = true;
      this.initDustLayer();
      this.emitState();
    }

    goToStep(target) {
      if (target < 0 || target > 3) return;
      this.stopDemo();
      const maxUnlocked = this.completed.filter(Boolean).length;
      if (target > maxUnlocked) return;
      this.step = target;
      this.textureDirty = true;
      this.syncStepProgress();
      this.emitState();
    }

    getTouchActionState() {
      if (this.completed.every(Boolean)) {
        return { label: "修复已礼成", readyToSeal: false, disabled: true };
      }
      if (this.step === 0) return { label: "执笔拂尘", readyToSeal: false, disabled: false };
      if (this.step === 1) return { label: "轻雾润折", readyToSeal: false, disabled: false };
      if (this.step === 2) {
        return {
          label: this.holes.some((h) => h.state === "placed") ? "排笔溜口" : "竹镊补缺",
          readyToSeal: false,
          disabled: false
        };
      }
      return this.pressProgress < 1.0
        ? { label: "镇纸压平", readyToSeal: false, disabled: false }
        : { label: "执印落款", readyToSeal: true, disabled: false };
    }

    syncStepProgress() {
      if (this.step === 0) {
        const cleaned = this.dustGrid.reduce((a, b) => a + b, 0);
        this.progress = this.completed[0] ? 100 : Math.min(100, Math.round((cleaned / (this.dustGrid.length * 0.78)) * 100));
      } else if (this.step === 1) {
        const avg = this.creaseHealth.reduce((a, b) => a + (1 - b), 0) / this.creaseHealth.length;
        this.progress = this.completed[1] ? 100 : Math.min(100, Math.round((avg / 0.82) * 100));
      } else if (this.step === 2) {
        const score = this.holes.reduce((acc, h) => acc + (h.state === "smoothed" ? 1 : h.state === "placed" ? 0.5 : 0), 0);
        this.progress = Math.round((score / this.holes.length) * 100);
      } else {
        this.progress = this.sealStamped ? 100 : Math.min(72, Math.round(this.pressProgress * 72));
      }
      this.onProgress(this.progress);
      this.onActionLabelChange(this.getTouchActionState());
    }

    emitState() {
      this.onStepChange(this.step, STEP_META[this.step], this.completed);
      this.syncStepProgress();
    }

    interactAt(x, y, isClick, isDragging, isTouch = false) {
      if (this.stepLock) return;
      if (this.audio && (isClick || isDragging)) this.audio.ensure();

      if (this.step === 0 && !this.completed[0]) {
        // Gentle sweep works on hover or drag for effortless feel
        this.sweepDust(x, y, isTouch);
      } else if (this.step === 1 && !this.completed[1] && (isClick || isDragging)) {
        this.hydrateCreases(x, y, isTouch);
      } else if (this.step === 2 && !this.completed[2]) {
        if (isClick || isDragging || this.holes.some((h) => h.state === "placed")) {
          this.interactHole(x, y, isClick, isTouch);
        }
      } else if (this.step === 3 && !this.sealStamped) {
        const margin = isTouch ? 115 : 42;
        if (this.pressProgress >= 0.99 && isClick) {
          if (
            x >= SEAL_BOX.x - margin &&
            x <= SEAL_BOX.x + SEAL_BOX.size + margin &&
            y >= SEAL_BOX.y - margin &&
            y <= SEAL_BOX.y + SEAL_BOX.size + margin
          ) {
            this.stampFinalSeal();
            return;
          }
        }
        if (this.pressProgress < 1.0 && (isClick || isDragging)) {
          const stepInc = isTouch ? (isClick ? 0.18 : 0.085) : (isClick ? 0.14 : 0.055);
          this.pressProgress = Math.min(1.0, this.pressProgress + stepInc);
          this.onParticleEmit(x, y, "gold");
          if (this.audio) this.audio.playPressSmooth();
          this.textureDirty = true;
          this.syncStepProgress();
          if (this.pressProgress >= 1.0) {
            this.onToast("红木压平定型完成 · 请轻点左下角朱印框或「执印落款」礼成");
          }
        }
      }
    }

    sweepDust(x, y, isTouch = false) {
      const d = this.dustCtx;
      d.save();
      d.globalCompositeOperation = "destination-out";
      const fanW = isTouch ? 124 : 94;
      for (let i = -5; i <= 5; i++) {
        const ox = i * (fanW / 11);
        const r = (isTouch ? 24 : 18) + (i % 2 === 0 ? 5 : 2);
        const rg = d.createRadialGradient(x + ox, y, 2, x + ox, y, r * 1.6);
        rg.addColorStop(0, "rgba(0,0,0,0.95)");
        rg.addColorStop(1, "rgba(0,0,0,0)");
        d.fillStyle = rg;
        d.beginPath();
        d.arc(x + ox, y, r * 1.6, 0, Math.PI * 2);
        d.fill();
      }
      d.restore();

      const cw = W / 20;
      const ch = H / 12;
      const gridRad = isTouch ? 106 : 76;
      for (let gy = 0; gy < 12; gy++) {
        for (let gx = 0; gx < 20; gx++) {
          const cx = (gx + 0.5) * cw;
          const cy = (gy + 0.5) * ch;
          if (Math.hypot((cx - x) * 0.82, cy - y) < gridRad) {
            this.dustGrid[gy * 20 + gx] = 1;
          }
        }
      }

      this.onParticleEmit(x, y, "dust");
      if (this.audio) this.audio.playBrushStroke();
      this.textureDirty = true;
      this.syncStepProgress();

      if (this.progress >= 100 && !this.completed[0]) {
        this.finishStep(0, "浮尘已净 · 自动进入「二 · 润湿展卷」");
      }
    }

    hydrateCreases(x, y, isTouch = false) {
      let touched = false;
      const prox = isTouch ? 144 : 96;
      const dec = isTouch ? 0.16 : 0.11;
      CREASE_XS.forEach((cx, i) => {
        if (Math.abs(x - cx) < prox && this.creaseHealth[i] > 0) {
          this.creaseHealth[i] = Math.max(0, this.creaseHealth[i] - dec);
          touched = true;
        }
      });
      if (this.dampSpots.length < 36) {
        this.dampSpots.push({ x, y, r: 46 + Math.random() * 24, life: 1.0 });
      }
      if (touched || Math.random() < 0.45) {
        this.onParticleEmit(x, y, "mist");
        if (this.audio) this.audio.playMistSpray();
      }
      this.textureDirty = true;
      this.syncStepProgress();
      if (this.progress >= 100 && !this.completed[1]) {
        this.creaseHealth = CREASE_XS.map(() => 0);
        this.finishStep(1, "翘曲板结已平伏 · 自动进入「三 · 挑纸补缺」");
      }
    }

    interactHole(x, y, isClick, isTouch = false) {
      let changed = false;
      const extra = isTouch ? 125 : 52;

      const applyToHole = (h) => {
        if (h.state === "open" && isClick) {
          h.state = "placed";
          h.anim = 0.01;
          changed = true;
          if (this.audio) this.audio.playPaperPatch();
          this.onParticleEmit(h.x, h.y, "gold");
          this.onToast("补纸已落位 · 再轻扫或点「排笔溜口」抚平");
        } else if (h.state === "placed") {
          const pasteInc = isTouch ? (isClick ? 0.54 : 0.34) : (isClick ? 0.48 : 0.26);
          h.paste = Math.min(1, h.paste + pasteInc);
          changed = true;
          if (this.audio) this.audio.playBrushStroke();
          if (h.paste >= 1) {
            h.state = "smoothed";
            this.onParticleEmit(h.x, h.y, "gold");
            if (this.audio) this.audio.playPaperPatch();
          }
        }
      };

      if (isTouch && isClick) {
        let best = null;
        let bestDist = Infinity;
        this.holes.forEach((h) => {
          if (h.state === "smoothed") return;
          const dist = Math.hypot(x - h.x, y - h.y);
          if (dist < Math.max(h.rx, h.ry) + extra && dist < bestDist) {
            best = h;
            bestDist = dist;
          }
        });
        if (best) applyToHole(best);
      } else {
        this.holes.forEach((h) => {
          const hit = Math.hypot(x - h.x, y - h.y) < Math.max(h.rx, h.ry) + extra;
          if (!hit) return;
          applyToHole(h);
        });
      }

      if (changed) {
        this.textureDirty = true;
        this.syncStepProgress();
        if (this.holes.every((h) => h.state === "smoothed")) {
          this.finishStep(2, "缺损已补齐 · 自动进入「四 · 压平钤印」");
        }
      }
    }

    performStepPulse() {
      this.stopDemo();
      if (this.audio) this.audio.ensure();
      if (this.stepLock || this.completed.every(Boolean)) return;

      clearTimeout(this.pulseCursorTimer);
      this.demoCursor.active = true;
      this.demoCursor.pressing = true;
      this.pulseCursorTimer = setTimeout(() => {
        if (!this.demoTimer) {
          this.demoCursor.active = false;
          this.demoCursor.pressing = false;
        }
      }, 380);

      if (this.step === 0 && !this.completed[0]) {
        const cw = W / 20;
        const ch = H / 12;
        let targetIdx = -1;
        for (let i = 0; i < this.dustGrid.length; i++) {
          if (this.dustGrid[i] === 0) {
            targetIdx = i;
            break;
          }
        }
        const x = targetIdx >= 0 ? ((targetIdx % 20) + 0.5) * cw : Math.random() * W;
        const y = targetIdx >= 0 ? (Math.floor(targetIdx / 20) + 0.5) * ch : Math.random() * H;
        this.demoCursor.x = x;
        this.demoCursor.y = y;
        this.sweepDust(x, y, true);
      } else if (this.step === 1 && !this.completed[1]) {
        let idx = this.creaseHealth.findIndex((hp) => hp > 0.01);
        if (idx < 0) idx = 0;
        const cx = CREASE_XS[idx];
        const cy = 240 + Math.random() * 280;
        this.demoCursor.x = cx;
        this.demoCursor.y = cy;
        this.hydrateCreases(cx, cy, true);
        if (!this.completed[1]) this.hydrateCreases(cx, cy + 40, true);
      } else if (this.step === 2 && !this.completed[2]) {
        const target = this.holes.find((h) => h.state === "placed") || this.holes.find((h) => h.state === "open");
        if (target) {
          this.demoCursor.x = target.x;
          this.demoCursor.y = target.y;
          this.interactHole(target.x, target.y, true, true);
        }
      } else if (this.step === 3 && !this.sealStamped) {
        if (this.pressProgress < 1.0) {
          const x = 280 + this.pressProgress * 640;
          const y = 380;
          this.demoCursor.x = x;
          this.demoCursor.y = y;
          this.interactAt(x, y, true, true, true);
        } else {
          this.demoCursor.x = SEAL_BOX.x + SEAL_BOX.size / 2;
          this.demoCursor.y = SEAL_BOX.y + SEAL_BOX.size / 2;
          this.stampFinalSeal();
        }
      }
    }

    stampFinalSeal() {
      if (this.sealStamped) return;
      this.sealStamped = true;
      this.sealStampAnim = 0.01;
      this.revealSweep = 0;
      this.completed[3] = true;
      this.textureDirty = true;
      if (this.audio) {
        this.audio.playSealStamp();
        setTimeout(() => this.audio.playGrandReveal(), 180);
      }
      this.onSealStamped();
      for (let i = 0; i < 6; i++) {
        this.onParticleEmit(SEAL_BOX.x + SEAL_BOX.size / 2, SEAL_BOX.y + SEAL_BOX.size / 2, "gold");
      }
      this.syncStepProgress();
      this.emitState();
      this.onToast("《碛砂藏》经叶修复礼成 · 可在「3D 自由观摩」细赏重光经卷");
      setTimeout(() => this.onComplete(), 1150);
    }

    finishStep(idx, toastMsg) {
      this.completed[idx] = true;
      this.stepLock = true;
      this.textureDirty = true;
      if (this.audio) this.audio.playStepComplete(idx);
      this.onToast(toastMsg);
      this.syncStepProgress();
      if (idx === 0) this.dustCtx.clearRect(0, 0, W, H);
      setTimeout(() => {
        this.step = idx + 1;
        this.stepLock = false;
        this.textureDirty = true;
        this.emitState();
      }, 780);
    }

    stopDemo() {
      if (this.demoTimer) {
        clearInterval(this.demoTimer);
        this.demoTimer = null;
      }
      this.demoCursor.active = false;
      this.demoCursor.pressing = false;
    }

    autoDemoCurrentStep() {
      this.stopDemo();
      if (this.audio) this.audio.ensure();
      if (this.stepLock) return;

      this.demoCursor.active = true;

      if (this.step === 0 && !this.completed[0]) {
        let t = 0;
        this.demoTimer = setInterval(() => {
          t += 0.045;
          const x = 90 + (t % 1) * (W - 180);
          const y = Math.min(H - 90, 110 + Math.floor(t) * 125);
          this.demoCursor.x = x; this.demoCursor.y = y; this.demoCursor.pressing = true;
          this.sweepDust(x, y);
          if (t >= 5.2 || this.completed[0]) this.stopDemo();
        }, 38);
      } else if (this.step === 1 && !this.completed[1]) {
        let idx = 0;
        this.demoTimer = setInterval(() => {
          while (idx < CREASE_XS.length && this.creaseHealth[idx] <= 0.01) idx++;
          if (idx >= CREASE_XS.length || this.completed[1]) {
            this.stopDemo();
            return;
          }
          const cx = CREASE_XS[idx];
          const cy = 200 + Math.random() * 340;
          this.demoCursor.x = cx; this.demoCursor.y = cy; this.demoCursor.pressing = true;
          this.hydrateCreases(cx, cy);
        }, 48);
      } else if (this.step === 2 && !this.completed[2]) {
        let i = 0;
        this.demoTimer = setInterval(() => {
          while (i < this.holes.length && this.holes[i].state === "smoothed") i++;
          if (i >= this.holes.length || this.completed[2]) {
            this.stopDemo();
            return;
          }
          const h = this.holes[i];
          this.demoCursor.x = h.x; this.demoCursor.y = h.y; this.demoCursor.pressing = true;
          this.interactHole(h.x, h.y, h.state === "open");
        }, 250);
      } else if (this.step === 3 && !this.sealStamped) {
        this.demoTimer = setInterval(() => {
          if (this.pressProgress < 1.0) {
            const x = W * 0.48 + (Math.random() - 0.5) * 380;
            const y = H * 0.48 + (Math.random() - 0.5) * 140;
            this.demoCursor.x = x; this.demoCursor.y = y; this.demoCursor.pressing = true;
            this.interactAt(x, y, false, true);
          } else {
            this.stopDemo();
            this.demoCursor.active = true;
            this.demoCursor.x = SEAL_BOX.x + SEAL_BOX.size / 2;
            this.demoCursor.y = SEAL_BOX.y + SEAL_BOX.size / 2;
            this.demoCursor.pressing = false;
            setTimeout(() => {
              this.demoCursor.pressing = true;
              this.stampFinalSeal();
              setTimeout(() => { this.demoCursor.active = false; }, 450);
            }, 300);
          }
        }, 50);
      }
    }

    drawHoleCavities(ctx, now) {
      this.holes.forEach((h) => {
        if (h.state === "open") {
          ctx.save();
          makeIrregularPath(ctx, h.x, h.y, h.rx, h.ry, h.seed, 1.08);
          ctx.fillStyle = "rgba(218, 198, 158, 0.72)";
          ctx.fill();
          makeIrregularPath(ctx, h.x, h.y, h.rx, h.ry, h.seed, 1.0);
          ctx.fillStyle = "#3B3128";
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "rgba(88, 60, 32, 0.78)";
          ctx.stroke();

          if (this.showGuides && this.step === 2) {
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.006 + h.seed);
            ctx.strokeStyle = `rgba(212, 164, 78, ${0.52 + pulse * 0.44})`;
            ctx.lineWidth = 3.0;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.ellipse(h.x, h.y, h.rx + 14 + pulse * 6, h.ry + 14 + pulse * 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          if (h.anim < 1) h.anim = Math.min(1, h.anim + 0.09);
          ctx.save();
          ctx.globalAlpha = h.anim;
          makeIrregularPath(ctx, h.x, h.y, h.rx, h.ry, h.seed, 1.15);
          ctx.fillStyle = h.state === "placed" ? "#ECDFBD" : "#DFC698";
          ctx.fill();
          ctx.strokeStyle = h.state === "placed"
            ? "rgba(184, 134, 58, 0.78)"
            : "rgba(122, 92, 50, 0.28)";
          ctx.lineWidth = h.state === "placed" ? 2.4 : 1.3;
          ctx.stroke();

          if (this.showGuides && h.state === "placed") {
            ctx.fillStyle = "#8C5D22";
            ctx.font = `700 15px "PingFang SC", "Microsoft YaHei", sans-serif`;
            ctx.textAlign = "center";
            ctx.fillText("轻扫溜口", h.x, h.y + 5);
          }
          ctx.restore();
        }
      });
    }

    drawFoldCreases(ctx) {
      CREASE_XS.forEach((cx, i) => {
        const hp = this.creaseHealth[i];
        if (hp <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = hp * 0.78;
        const g = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
        g.addColorStop(0, "rgba(74, 52, 28, 0)");
        g.addColorStop(0.45, "rgba(48, 32, 14, 0.78)");
        g.addColorStop(0.55, "rgba(255, 246, 224, 0.48)");
        g.addColorStop(1, "rgba(74, 52, 28, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - 28, 40, 56, H - 80);

        ctx.strokeStyle = `rgba(48, 34, 18, ${hp * 0.68})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let y = 56; y <= H - 56; y += 16) {
          const ox = Math.sin(y * 0.04 + i) * 3.5;
          if (y === 56) ctx.moveTo(cx + ox, y);
          else ctx.lineTo(cx + ox, y);
        }
        ctx.stroke();
        ctx.restore();
      });
    }

    drawDampSpots(ctx) {
      for (let i = this.dampSpots.length - 1; i >= 0; i--) {
        const s = this.dampSpots[i];
        s.life -= 0.008;
        if (s.life <= 0) {
          this.dampSpots.splice(i, 1);
          continue;
        }
        const rg = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r);
        rg.addColorStop(0, `rgba(92, 68, 36, ${(s.life * 0.18).toFixed(3)})`);
        rg.addColorStop(1, "rgba(92, 68, 36, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    updateFrame(now) {
      const hasDamp = this.dampSpots.length > 0;
      const hasHoleAnim = this.holes.some((h) => h.state !== "open" && h.anim < 1);
      const hasSealAnim = this.sealStamped && this.sealStampAnim < 1;
      const hasReveal = this.revealSweep >= 0 && this.revealSweep <= 1.35;
      const hasGuidePulse =
        this.showGuides &&
        ((this.step === 2 && this.holes.some((h) => h.state === "open")) ||
          (this.step === 3 && this.pressProgress >= 0.99 && !this.sealStamped));

      if (!this.textureDirty && !hasDamp && !hasHoleAnim && !hasSealAnim && !hasReveal) {
        if (!hasGuidePulse) return false;
        if (now - this.lastGuideFrame < 60) return false;
        this.lastGuideFrame = now;
      }

      const c = this.cleanCtx;
      c.clearRect(0, 0, W, H);
      c.drawImage(this.baseSutra, 0, 0);
      this.drawDampSpots(c);
      this.drawHoleCavities(c, now);
      this.drawFoldCreases(c);
      if (!this.completed[0]) c.drawImage(this.dustCanvas, 0, 0);

      if (this.showGuides && this.step === 3 && this.pressProgress >= 0.99 && !this.sealStamped) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
        c.save();
        c.strokeStyle = `rgba(168, 50, 38, ${0.62 + pulse * 0.38})`;
        c.lineWidth = 4;
        c.strokeRect(SEAL_BOX.x - 4, SEAL_BOX.y - 4, SEAL_BOX.size + 8, SEAL_BOX.size + 8);
        c.fillStyle = `rgba(168, 50, 38, ${0.12 + pulse * 0.10})`;
        c.fillRect(SEAL_BOX.x, SEAL_BOX.y, SEAL_BOX.size, SEAL_BOX.size);
        c.fillStyle = "#A83226";
        c.font = `700 18px "Noto Serif SC", "Songti SC", serif`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("轻点落印", SEAL_BOX.x + SEAL_BOX.size / 2, SEAL_BOX.y + SEAL_BOX.size / 2);
        c.restore();
      }

      if (this.sealStamped) {
        if (this.sealStampAnim < 1) this.sealStampAnim = Math.min(1, this.sealStampAnim + 0.12);
        c.save();
        c.globalAlpha = this.sealStampAnim;
        window.QishaSutraRenderer.drawAntiqueSeal(c, SEAL_BOX.x, SEAL_BOX.y, SEAL_BOX.size, "碛砂重光", "#A83226", true);
        c.restore();
      }

      if (this.revealSweep >= 0 && this.revealSweep <= 1.35) {
        this.revealSweep += 0.018;
        const sx = (this.revealSweep - 0.2) * W;
        const sg = c.createLinearGradient(sx - 180, 0, sx + 180, 0);
        sg.addColorStop(0, "rgba(244, 214, 134, 0)");
        sg.addColorStop(0.5, "rgba(244, 214, 134, 0.36)");
        sg.addColorStop(1, "rgba(244, 214, 134, 0)");
        c.fillStyle = sg;
        c.fillRect(0, 0, W, H);
      }

      this.textureDirty = false;
      return true;
    }
  }

  window.QishaRestorationWorkbench = QishaRestorationWorkbench;
})();
