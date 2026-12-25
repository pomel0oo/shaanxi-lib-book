/**
 * 四步古籍修复互动案台引擎
 * 工序 0：排笔拂尘（拖动/轻扫清除浮尘霉斑）
 * 工序 1：润湿展卷（湿度递进柔化板结深折痕）
 * 工序 2：挑纸补缺（逐一点击/涂抹修补 4 处虫蛀残洞）
 * 工序 3：压平钤印（施压抚平后，点击左下角印位钤盖「碛砂重光」朱文印，触发礼成金辉）
 */

(function () {
  const W = 1200;
  const H = 760;

  const STEP_META = [
    {
      tag: "第一道工序",
      title: "排笔拂尘",
      instruction: "按住或轻扫经叶表面，以软羊毫排笔拂去积尘、烟炱与陈年霉点。",
      hint: "在经叶上滑动拂尘，清除浮灰后自动进入下一工序",
      notes: "《碛砂藏》历经七百余载，纸面常附着灰尘与霉斑。陕西省图书馆修复师遵循“最小干预”原则，先以软羊毫排笔顺着帘纹轻扫干除浮尘，切忌来回用力揉搓，以免损伤宋代脆弱的麻纸纤维。"
    },
    {
      tag: "第二道工序",
      title: "润湿展卷",
      instruction: "沿书叶上的板结深折痕滑动喷雾，以“湿度递进法”柔化纸张使其舒展。",
      hint: "滑动润湿 5 道深色板结折痕，令经叶由硬脆重归柔韧",
      notes: "陕西本《碛砂藏》部分经卷曾出现严重板结、酸化与粘连。修复团队创新采用“干揭法”与“湿度递进法”，精确控制微雾湿度逐层润透纸纤维，使粘连板结的经叶缓缓舒展而不伤墨迹。"
    },
    {
      tag: "第三道工序",
      title: "挑纸补缺",
      instruction: "点击（或轻触）经叶上 4 处闪烁标记的虫蛀残洞，以同色竹纸溜口补缺。",
      hint: "点击 4 处虫蛀缺损，选用近色仿古补纸一一修补",
      notes: "修补缺损讲究“整旧如旧、补纸薄于原纸”。修复师先调配出与原叶色泽相近的染黄竹纸，再以小麦淀粉稀浆沿残洞边缘做“溜口”搭接，既恢复书页完整，又确保后世可逆辨识。"
    },
    {
      tag: "第四道工序",
      title: "压平钤印",
      instruction: "先滑动施压抚平书叶，待左下角朱印框亮起后轻点，钤盖「碛砂重光」纪念印。",
      hint: "先滑动压平书叶，再轻点左下角虚线框落印礼成",
      notes: "经叶补齐后须夹入吸湿宣纸与木夹板中加压定型，使其平整如初而不起皱。礼成后钤盖修复守护纪念印，便象征这一叶承载千年文脉的宋刻善本重获新生。"
    }
  ];

  // Fixed positions for 5 stiff vertical fold creases (Step 2)
  const CREASE_XS = [210, 395, 600, 810, 995];

  // Fixed positions for 4 wormhole/tear cavities (Step 3)
  const HOLES = [
    { id: 0, x: 292, y: 242, rx: 46, ry: 34, seed: 11, patched: false, anim: 0 },
    { id: 1, x: 472, y: 505, rx: 52, ry: 36, seed: 23, patched: false, anim: 0 },
    { id: 2, x: 765, y: 218, rx: 48, ry: 32, seed: 37, patched: false, anim: 0 },
    { id: 3, x: 965, y: 468, rx: 54, ry: 40, seed: 51, patched: false, anim: 0 }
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

  function makeIrregularPath(ctx, cx, cy, rx, ry, seed) {
    const rnd = mulberry32(seed);
    ctx.beginPath();
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 0.72 + rnd() * 0.42;
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  class QishaRestorationWorkbench {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext("2d");
      this.audio = opts.audio;
      this.onStepChange = opts.onStepChange || (() => {});
      this.onProgress = opts.onProgress || (() => {});
      this.onComplete = opts.onComplete || (() => {});
      this.onToast = opts.onToast || (() => {});

      this.baseSutra = window.QishaSutraRenderer.renderRestoredSutraLeaf();

      // Offscreen dust mask (Step 1)
      this.dustCanvas = document.createElement("canvas");
      this.dustCanvas.width = W;
      this.dustCanvas.height = H;
      this.dustCtx = this.dustCanvas.getContext("2d");

      this.step = 0;
      this.completed = [false, false, false, false];
      this.progress = 0;
      this.pointer = { x: W / 2, y: H / 2, down: false, inside: false };

      this.dustGrid = new Uint8Array(20 * 12);
      this.creaseHealth = CREASE_XS.map(() => 1.0); // 1 = stiff dark crease, 0 = flat hydrated
      this.holes = HOLES.map((h) => ({ ...h }));
      this.pressProgress = 0; // 0..1 before seal stamp
      this.sealStamped = false;
      this.sealStampAnim = 0;
      this.revealSweep = -1; // >=0 during golden reveal

      this.motes = [];
      this.demoTimer = null;
      this.stepLock = false;

      this.initDustLayer();
      this.bindEvents();
      this.emitState();
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    initDustLayer() {
      const d = this.dustCtx;
      d.clearRect(0, 0, W, H);
      d.globalCompositeOperation = "source-over";
      const rnd = mulberry32(909);

      // Aged grime veil
      d.fillStyle = "rgba(86, 68, 46, 0.56)";
      d.fillRect(0, 0, W, H);

      // Darker soot & mildew patches
      for (let i = 0; i < 65; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const r = 34 + rnd() * 98;
        const rg = d.createRadialGradient(x, y, 4, x, y, r);
        rg.addColorStop(0, rnd() < 0.4 ? "rgba(56, 44, 30, 0.55)" : "rgba(116, 94, 62, 0.36)");
        rg.addColorStop(1, "rgba(86, 68, 46, 0)");
        d.fillStyle = rg;
        d.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Scattered dusty specks
      for (let i = 0; i < 520; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const s = 1.5 + rnd() * 4.5;
        d.fillStyle = rnd() < 0.5 ? "rgba(214, 198, 168, 0.35)" : "rgba(58, 46, 32, 0.45)";
        d.beginPath();
        d.arc(x, y, s, 0, Math.PI * 2);
        d.fill();
      }
      this.dustGrid.fill(0);
    }

    resetAll() {
      this.stopDemo();
      this.step = 0;
      this.completed = [false, false, false, false];
      this.progress = 0;
      this.creaseHealth = CREASE_XS.map(() => 1.0);
      this.holes = HOLES.map((h) => ({ ...h, patched: false, anim: 0 }));
      this.pressProgress = 0;
      this.sealStamped = false;
      this.sealStampAnim = 0;
      this.revealSweep = -1;
      this.motes = [];
      this.stepLock = false;
      this.initDustLayer();
      this.emitState();
    }

    goToStep(target) {
      if (target < 0 || target > 3) return;
      this.stopDemo();
      // allow revisiting completed steps or advancing up to current frontier
      const maxUnlocked = this.completed.filter(Boolean).length;
      if (target > maxUnlocked) return;
      this.step = target;
      this.syncStepProgress();
      this.emitState();
    }

    syncStepProgress() {
      if (this.step === 0) {
        const cleaned = this.dustGrid.reduce((a, b) => a + b, 0);
        this.progress = this.completed[0] ? 100 : Math.min(100, Math.round((cleaned / (this.dustGrid.length * 0.78)) * 100));
      } else if (this.step === 1) {
        const avg = this.creaseHealth.reduce((a, b) => a + (1 - b), 0) / this.creaseHealth.length;
        this.progress = this.completed[1] ? 100 : Math.min(100, Math.round((avg / 0.82) * 100));
      } else if (this.step === 2) {
        const done = this.holes.filter((h) => h.patched).length;
        this.progress = Math.round((done / this.holes.length) * 100);
      } else {
        this.progress = this.sealStamped ? 100 : Math.min(72, Math.round(this.pressProgress * 72));
      }
      this.onProgress(this.progress);
    }

    emitState() {
      const meta = STEP_META[this.step];
      this.onStepChange(this.step, meta, this.completed);
      this.syncStepProgress();
    }

    canvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * W,
        y: ((e.clientY - rect.top) / rect.height) * H
      };
    }

    bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.audio) this.audio.ensure();
        this.pointer.down = true;
        const pt = this.canvasPoint(e);
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.handleInteract(pt.x, pt.y, true);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const pt = this.canvasPoint(e);
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.inside = true;
        if (this.pointer.down || this.step === 0) {
          // For Step 0 (dusting) allow effortless sweeping even without holding mouse down
          this.handleInteract(pt.x, pt.y, false);
        }
      });

      window.addEventListener("pointerup", () => {
        this.pointer.down = false;
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.pointer.inside = false;
      });
    }

    spawnMote(x, y, kind) {
      if (this.motes.length > 90) return;
      for (let i = 0; i < (kind === "mist" ? 2 : 1); i++) {
        this.motes.push({
          x: x + (Math.random() - 0.5) * 40,
          y: y + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 1.4,
          vy: kind === "mist" ? -0.6 - Math.random() * 1.0 : -0.8 - Math.random() * 1.6,
          r: kind === "mist" ? 5 + Math.random() * 10 : 2 + Math.random() * 4,
          life: 1.0,
          kind
        });
      }
    }

    handleInteract(x, y, isClick) {
      if (this.stepLock) return;

      if (this.step === 0 && !this.completed[0]) {
        this.sweepDust(x, y);
      } else if (this.step === 1 && !this.completed[1]) {
        this.hydrateCreases(x, y);
      } else if (this.step === 2 && !this.completed[2]) {
        this.tryPatchHole(x, y);
      } else if (this.step === 3 && !this.sealStamped) {
        if (this.pressProgress >= 0.99 && isClick) {
          if (
            x >= SEAL_BOX.x - 24 &&
            x <= SEAL_BOX.x + SEAL_BOX.size + 24 &&
            y >= SEAL_BOX.y - 24 &&
            y <= SEAL_BOX.y + SEAL_BOX.size + 24
          ) {
            this.stampFinalSeal();
            return;
          }
        }
        if (this.pressProgress < 1.0) {
          this.pressProgress = Math.min(1.0, this.pressProgress + (isClick ? 0.14 : 0.055));
          this.spawnMote(x, y, "gold");
          if (this.audio) this.audio.playPressSmooth();
          this.syncStepProgress();
          if (this.pressProgress >= 1.0) {
            this.onToast("书叶已平整定型 · 请轻点左下角朱印框落印礼成");
          }
        }
      }
    }

    sweepDust(x, y) {
      const d = this.dustCtx;
      d.save();
      d.globalCompositeOperation = "destination-out";
      const r = 92;
      const rg = d.createRadialGradient(x, y, r * 0.2, x, y, r);
      rg.addColorStop(0, "rgba(0,0,0,1)");
      rg.addColorStop(0.7, "rgba(0,0,0,0.85)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      d.fillStyle = rg;
      d.beginPath();
      d.arc(x, y, r, 0, Math.PI * 2);
      d.fill();
      d.restore();

      // Mark grid cells within brush radius
      const cw = W / 20;
      const ch = H / 12;
      for (let gy = 0; gy < 12; gy++) {
        for (let gx = 0; gx < 20; gx++) {
          const cx = (gx + 0.5) * cw;
          const cy = (gy + 0.5) * ch;
          if (Math.hypot(cx - x, cy - y) < r * 0.9) {
            this.dustGrid[gy * 20 + gx] = 1;
          }
        }
      }

      this.spawnMote(x, y, "dust");
      if (this.audio) this.audio.playBrushStroke();
      this.syncStepProgress();

      if (this.progress >= 100 && !this.completed[0]) {
        this.finishStep(0, "浮尘已净 · 自动进入「二 · 润湿展卷」");
      }
    }

    hydrateCreases(x, y) {
      let touched = false;
      CREASE_XS.forEach((cx, i) => {
        if (Math.abs(x - cx) < 92 && this.creaseHealth[i] > 0) {
          this.creaseHealth[i] = Math.max(0, this.creaseHealth[i] - 0.10);
          touched = true;
        }
      });
      if (touched || Math.random() < 0.35) {
        this.spawnMote(x, y, "mist");
        if (this.audio) this.audio.playMistSpray();
      }
      this.syncStepProgress();
      if (this.progress >= 100 && !this.completed[1]) {
        this.creaseHealth = CREASE_XS.map(() => 0);
        this.finishStep(1, "板结已舒展 · 自动进入「三 · 挑纸补缺」");
      }
    }

    tryPatchHole(x, y) {
      let changed = false;
      this.holes.forEach((h) => {
        if (!h.patched && Math.hypot(x - h.x, y - h.y) < Math.max(h.rx, h.ry) + 34) {
          h.patched = true;
          h.anim = 0.01;
          changed = true;
          if (this.audio) this.audio.playPaperPatch();
          this.spawnMote(h.x, h.y, "gold");
        }
      });
      if (changed) {
        this.syncStepProgress();
        if (this.holes.every((h) => h.patched)) {
          this.finishStep(2, "缺损已补齐 · 自动进入「四 · 压平钤印」");
        }
      }
    }

    stampFinalSeal() {
      if (this.sealStamped) return;
      this.sealStamped = true;
      this.sealStampAnim = 0.01;
      this.revealSweep = 0;
      this.completed[3] = true;
      if (this.audio) {
        this.audio.playSealStamp();
        setTimeout(() => this.audio.playGrandReveal(), 180);
      }
      for (let i = 0; i < 24; i++) {
        this.spawnMote(SEAL_BOX.x + SEAL_BOX.size / 2, SEAL_BOX.y + SEAL_BOX.size / 2, "gold");
      }
      this.syncStepProgress();
      this.emitState();
      this.onToast("《碛砂藏》经叶修复礼成 · 守护纪念书签已解锁");
      setTimeout(() => {
        this.onComplete();
      }, 1100);
    }

    finishStep(idx, toastMsg) {
      this.completed[idx] = true;
      this.stepLock = true;
      if (this.audio) this.audio.playStepComplete(idx);
      this.onToast(toastMsg);
      this.syncStepProgress();
      if (idx === 0) this.dustCtx.clearRect(0, 0, W, H);
      setTimeout(() => {
        this.step = idx + 1;
        this.stepLock = false;
        this.emitState();
      }, 780);
    }

    stopDemo() {
      if (this.demoTimer) {
        clearInterval(this.demoTimer);
        this.demoTimer = null;
      }
    }

    autoDemoCurrentStep() {
      this.stopDemo();
      if (this.audio) this.audio.ensure();
      if (this.stepLock) return;

      if (this.step === 0 && !this.completed[0]) {
        let t = 0;
        this.demoTimer = setInterval(() => {
          t += 0.045;
          const x = 90 + (t % 1) * (W - 180);
          const row = Math.floor(t);
          const y = 110 + row * 125;
          this.sweepDust(x, Math.min(H - 90, y));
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
          this.hydrateCreases(cx, 200 + Math.random() * 340);
        }, 45);
      } else if (this.step === 2 && !this.completed[2]) {
        let i = 0;
        this.demoTimer = setInterval(() => {
          while (i < this.holes.length && this.holes[i].patched) i++;
          if (i < this.holes.length) {
            const h = this.holes[i];
            this.tryPatchHole(h.x, h.y);
            i++;
          } else {
            this.stopDemo();
          }
        }, 420);
      } else if (this.step === 3 && !this.sealStamped) {
        this.demoTimer = setInterval(() => {
          if (this.pressProgress < 1.0) {
            this.handleInteract(W * 0.48 + (Math.random() - 0.5) * 320, H * 0.48, false);
          } else {
            this.stopDemo();
            setTimeout(() => this.stampFinalSeal(), 280);
          }
        }, 50);
      }
    }

    drawHoleCavities(ctx, now) {
      this.holes.forEach((h) => {
        if (!h.patched) {
          // Dark cedar mat peeking through wormhole tear
          ctx.save();
          makeIrregularPath(ctx, h.x, h.y, h.rx, h.ry, h.seed);
          ctx.fillStyle = "#3E342B";
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = "rgba(88, 60, 32, 0.72)";
          ctx.stroke();

          // Soft pulsing gold repair guide ring (only active on Step 2)
          if (this.step === 2) {
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.006 + h.seed);
            ctx.strokeStyle = `rgba(196, 152, 74, ${0.42 + pulse * 0.45})`;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.ellipse(h.x, h.y, h.rx + 14 + pulse * 6, h.ry + 14 + pulse * 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          // Feathered antique mulberry repair patch (整旧如旧)
          if (h.anim < 1) h.anim = Math.min(1, h.anim + 0.08);
          ctx.save();
          ctx.globalAlpha = h.anim;
          makeIrregularPath(ctx, h.x, h.y, h.rx * 1.16, h.ry * 1.16, h.seed);
          ctx.fillStyle = "#E4CFA6";
          ctx.fill();
          ctx.strokeStyle = "rgba(130, 96, 54, 0.34)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Tiny restored paper-fiber cross sheen
          ctx.strokeStyle = "rgba(255, 248, 232, 0.25)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(h.x - h.rx * 0.7, h.y - 4);
          ctx.lineTo(h.x + h.rx * 0.7, h.y - 4);
          ctx.moveTo(h.x - h.rx * 0.6, h.y + 8);
          ctx.lineTo(h.x + h.rx * 0.6, h.y + 8);
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    drawFoldCreases(ctx) {
      CREASE_XS.forEach((cx, i) => {
        const hp = this.creaseHealth[i];
        if (hp <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = hp * 0.76;
        const g = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
        g.addColorStop(0, "rgba(74, 52, 28, 0)");
        g.addColorStop(0.45, "rgba(54, 38, 20, 0.72)");
        g.addColorStop(0.55, "rgba(255, 245, 224, 0.42)");
        g.addColorStop(1, "rgba(74, 52, 28, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - 26, 40, 52, H - 80);

        // Crisp brittle fold line
        ctx.strokeStyle = `rgba(48, 34, 18, ${hp * 0.65})`;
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

    loop(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, W, H);

      // 1. Base restored Song sutra leaf
      ctx.drawImage(this.baseSutra, 0, 0);

      // 2. Wormholes / restored bamboo-paper patches
      this.drawHoleCavities(ctx, now);

      // 3. Stiff brittle fold creases (visible before Step 2 finishes)
      this.drawFoldCreases(ctx);

      // 4. Aged dust & soot mask (erased in Step 1)
      if (!this.completed[0]) {
        ctx.drawImage(this.dustCanvas, 0, 0);
      }

      // 5. Step 4 seal box highlight & stamped conservation seal
      if (this.step === 3 && this.pressProgress >= 0.99 && !this.sealStamped) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
        ctx.save();
        ctx.strokeStyle = `rgba(168, 50, 38, ${0.55 + pulse * 0.45})`;
        ctx.lineWidth = 3.5;
        ctx.strokeRect(SEAL_BOX.x - 4, SEAL_BOX.y - 4, SEAL_BOX.size + 8, SEAL_BOX.size + 8);
        ctx.fillStyle = `rgba(168, 50, 38, ${0.10 + pulse * 0.08})`;
        ctx.fillRect(SEAL_BOX.x, SEAL_BOX.y, SEAL_BOX.size, SEAL_BOX.size);
        ctx.fillStyle = "#A83226";
        ctx.font = `700 18px "Noto Serif SC", "Songti SC", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("轻点落印", SEAL_BOX.x + SEAL_BOX.size / 2, SEAL_BOX.y + SEAL_BOX.size / 2);
        ctx.restore();
      }

      if (this.sealStamped) {
        if (this.sealStampAnim < 1) this.sealStampAnim = Math.min(1, this.sealStampAnim + 0.14);
        ctx.save();
        const sc = 1.25 - 0.25 * this.sealStampAnim;
        const cx = SEAL_BOX.x + SEAL_BOX.size / 2;
        const cy = SEAL_BOX.y + SEAL_BOX.size / 2;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);
        ctx.globalAlpha = this.sealStampAnim;
        window.QishaSutraRenderer.drawAntiqueSeal(ctx, SEAL_BOX.x, SEAL_BOX.y, SEAL_BOX.size, "碛砂重光", "#A83226");
        ctx.restore();
      }

      // 6. Grand golden reveal sheen wave on completion
      if (this.revealSweep >= 0 && this.revealSweep <= 1.35) {
        this.revealSweep += 0.018;
        const sx = (this.revealSweep - 0.2) * W;
        const sg = ctx.createLinearGradient(sx - 180, 0, sx + 180, 0);
        sg.addColorStop(0, "rgba(244, 214, 134, 0)");
        sg.addColorStop(0.5, "rgba(244, 214, 134, 0.34)");
        sg.addColorStop(1, "rgba(244, 214, 134, 0)");
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
      }

      // 7. Interactive dust/mist/gold motes
      for (let i = this.motes.length - 1; i >= 0; i--) {
        const m = this.motes[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= m.kind === "mist" ? 0.025 : 0.022;
        if (m.life <= 0) {
          this.motes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = m.life * (m.kind === "mist" ? 0.42 : 0.72);
        ctx.fillStyle =
          m.kind === "mist" ? "#EEF6F4" :
          m.kind === "gold" ? "#E8C778" : "#C8B392";
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Subtle circular tool reticle following pointer
      if (this.pointer.inside) {
        ctx.save();
        ctx.strokeStyle =
          this.step === 0 ? "rgba(232, 218, 190, 0.75)" :
          this.step === 1 ? "rgba(182, 224, 218, 0.78)" :
          this.step === 2 ? "rgba(228, 192, 114, 0.80)" : "rgba(168, 50, 38, 0.65)";
        ctx.lineWidth = 2;
        const rr = this.step === 0 ? 48 : this.step === 1 ? 38 : this.step === 2 ? 22 : 28;
        ctx.beginPath();
        ctx.arc(this.pointer.x, this.pointer.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      requestAnimationFrame(this.loop);
    }
  }

  window.QishaRestorationWorkbench = QishaRestorationWorkbench;
})();
