/**
 * 《碛砂重光》1080×1620 宣纸裱框数字守护纪念书签渲染与导出
 */

(function () {
  const BLESSINGS = [
    "纸寿千年，文脉长存",
    "一纸补残卷，千里续书香",
    "碛砂重光，斯文在兹"
  ];

  class QishaBookmarkExporter {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext("2d");
      this.sutraCanvas = opts.sutraCanvas;
      this.onToast = opts.onToast || (() => {});

      this.state = {
        signature: "长安书生",
        sealText: "护卷留芳",
        blessing: BLESSINGS[0],
        serial: "陕图护卷 · 第 0206 号"
      };

      this.elSig = document.getElementById("bm-signature");
      this.elSeal = document.getElementById("bm-seal");
      this.elChips = document.getElementById("bm-blessing-chips");
      this.elExport = document.getElementById("bm-export-btn");
      this.elSerial = document.getElementById("guardian-serial");

      if (this.elSerial) this.elSerial.textContent = this.state.serial;

      this.elSig.addEventListener("input", () => {
        this.state.signature = this.elSig.value.trim() || "长安书生";
        this.render();
      });
      this.elSeal.addEventListener("input", () => {
        this.state.sealText = this.elSeal.value.trim() || "护卷";
        this.render();
      });
      this.elExport.addEventListener("click", () => this.exportPng());

      this.renderChips();
      this.render();
    }

    renderChips() {
      this.elChips.innerHTML = "";
      BLESSINGS.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "blessing-chip" + (this.state.blessing === b ? " active" : "");
        btn.textContent = b;
        btn.addEventListener("click", () => {
          this.state.blessing = b;
          this.renderChips();
          this.render();
        });
        this.elChips.appendChild(btn);
      });
    }

    render() {
      const ctx = this.ctx;
      const W = 1080;
      const H = 1620;

      // 1. Warm Xuan paper substrate
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#F5EFE3";
      ctx.fillRect(0, 0, W, H);

      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "rgba(255,252,244,0.35)");
      g.addColorStop(1, "rgba(182,158,120,0.16)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // 2. Refined double frame in antique gold
      ctx.strokeStyle = "rgba(158, 118, 59, 0.42)";
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, W - 84, H - 84);
      ctx.strokeStyle = "rgba(158, 118, 59, 0.20)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(56, 56, W - 112, H - 112);

      // 3. Upper restored sutra miniature window
      const ax = 82;
      const ay = 86;
      const aw = W - 164;
      const ah = 590;
      ctx.save();
      ctx.fillStyle = "#E6D1A8";
      ctx.fillRect(ax, ay, aw, ah);
      ctx.drawImage(this.sutraCanvas, ax, ay, aw, ah);
      // Soft vignette into rice paper below
      const fade = ctx.createLinearGradient(0, ay + ah - 80, 0, ay + ah);
      fade.addColorStop(0, "rgba(245,239,227,0)");
      fade.addColorStop(1, "#F5EFE3");
      ctx.fillStyle = fade;
      ctx.fillRect(ax, ay + ah - 80, aw, 80);
      ctx.restore();

      ctx.strokeStyle = "rgba(91, 82, 72, 0.24)";
      ctx.lineWidth = 2;
      ctx.strokeRect(ax, ay, aw, ah);

      // Badge on top-left of miniature
      ctx.save();
      ctx.fillStyle = "rgba(250, 244, 234, 0.88)";
      ctx.beginPath();
      ctx.roundRect(ax + 24, ay + 24, 300, 48, 24);
      ctx.fill();
      ctx.fillStyle = "#37695A";
      ctx.font = `600 21px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(this.state.serial, ax + 46, ay + 48);
      ctx.restore();

      // 4. Vertical title on right: 碛砂重光
      const titleX = W - 168;
      ctx.save();
      ctx.fillStyle = "#231E1A";
      ctx.font = `700 106px "Noto Serif SC", "Songti SC", "STSong", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      Array.from("碛砂重光").forEach((ch, i) => {
        ctx.fillText(ch, titleX, 754 + i * 124);
      });
      ctx.restore();

      // Vertical gold divider
      ctx.strokeStyle = "rgba(158, 118, 59, 0.30)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W - 280, 760);
      ctx.lineTo(W - 280, 1300);
      ctx.stroke();

      // 5. Center vertical blessing clauses (strictly separated on punctuation)
      const clauses = this.state.blessing.split(/[，,]/).map((s) => s.trim()).filter(Boolean);
      ctx.save();
      ctx.fillStyle = "#2A241E";
      ctx.font = `500 44px "LXGW WenKai", "Kaiti SC", "STKaiti", "KaiTi", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      clauses.forEach((cl, ci) => {
        const cx = W - 386 - ci * 92;
        const chars = Array.from(cl + (ci < clauses.length - 1 ? "，" : "。"));
        chars.forEach((ch, ri) => {
          const isPunct = "，。".includes(ch);
          ctx.fillText(ch, cx + (isPunct ? 18 : 0), 820 + ri * 64 - (isPunct ? 12 : 0));
        });
      });
      ctx.restore();

      // Small metadata line under blessing
      ctx.save();
      ctx.fillStyle = "#5B5248";
      ctx.font = `500 22px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("南宋刻元补明递修本 · 《碛砂藏》", W / 2 - 40, 1358);
      ctx.restore();

      // 6. Left column: Guardian signature & vermilion carved seal
      ctx.save();
      ctx.fillStyle = "#5B5248";
      ctx.font = `500 26px "LXGW WenKai", "Kaiti SC", "KaiTi", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      Array.from(`${this.state.signature}护`).slice(0, 8).forEach((ch, idx) => {
        ctx.fillText(ch, 178, 800 + idx * 36);
      });
      ctx.restore();

      window.QishaSutraRenderer.drawAntiqueSeal(ctx, 128, 1138, 100, this.state.sealText || "护卷", "#A83226");

      // 7. Bottom cultural exhibition footer
      ctx.strokeStyle = "rgba(91, 82, 72, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(96, 1412);
      ctx.lineTo(W - 96, 1412);
      ctx.stroke();

      ctx.fillStyle = "#37695A";
      ctx.font = `600 24px "Noto Serif SC", "Songti SC", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("陕西省图书馆 · 陕西省古籍保护中心", W / 2, 1472);

      ctx.fillStyle = "#5B5248";
      ctx.font = `400 18px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText("BOOK思议 · 创意陕图 · 典籍新生", W / 2, 1514);
    }

    exportPng() {
      try {
        this.render();
        const url = this.canvas.toDataURL("image/png");
        const a = document.createElement("a");
        const safe = (this.state.signature || "护卷").replace(/[\\/:*?"<>|]/g, "");
        a.download = `碛砂重光_纪念书签_${safe}.png`;
        a.href = url;
        document.body.appendChild(a);
        a.click();
        a.remove();
        this.onToast(`已典藏纪念书签：${a.download}`);
      } catch (err) {
        this.onToast("导出失败：" + (err?.message || "未知错误"));
      }
    }
  }

  window.QishaBookmarkExporter = QishaBookmarkExporter;
})();
