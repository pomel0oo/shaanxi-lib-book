/**
 * 古籍修复案台触感声景引擎（纯离线合成，零外部音频文件）
 * - 排笔拂尘（羊毫轻扫宣纸）
 * - 润湿展卷（微雾轻喷与水露清响）
 * - 挑纸补缺（浆糊溜口与补纸抚平）
 * - 压平钤印（木压平滑过与寿山石印落纸）
 * - 礼成五声古琴泛音与远磬余韵
 */

(function () {
  class ConservationAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.enabled = true;
      this.lastBrushTime = 0;
      this.lastMistTime = 0;
    }

    ensure() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.38;
        this.master.connect(this.ctx.destination);

        const len = this.ctx.sampleRate * 2;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        let prev = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          prev = (prev + 0.06 * w) / 1.06;
          data[i] = prev * 2.6 + w * 0.14;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensure();
        this.playGuqinNote(392.0, 0, 1.5, 0.14);
      }
      return this.enabled;
    }

    playBrushStroke() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastBrushTime < 0.09) return;
      this.lastBrushTime = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1600 + Math.random() * 500, now);
      bp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(now, Math.random() * 0.8, 0.16);
    }

    playMistSpray() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastMistTime < 0.11) return;
      this.lastMistTime = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(2400 + Math.random() * 900, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      src.connect(hp); hp.connect(g); g.connect(this.master);
      src.start(now, Math.random() * 0.6, 0.2);

      // occasional delicate dewdrop ping
      if (Math.random() < 0.35) {
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        const f = 1150 + Math.random() * 480;
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.32, now + 0.08);
        og.gain.setValueAtTime(0.0001, now);
        og.gain.linearRampToValueAtTime(0.055, now + 0.01);
        og.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
        osc.connect(og); og.connect(this.master);
        osc.start(now); osc.stop(now + 0.18);
      }
    }

    playPaperPatch() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "bandpass";
      lp.frequency.setValueAtTime(860, now);
      lp.frequency.exponentialRampToValueAtTime(420, now + 0.22);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      src.connect(lp); lp.connect(g); g.connect(this.master);
      src.start(now, 0.2, 0.28);
      this.playGuqinNote(440.0, 0.04, 1.3, 0.11);
    }

    playPressSmooth() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastBrushTime < 0.12) return;
      this.lastBrushTime = now;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 620;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      src.connect(lp); lp.connect(g); g.connect(this.master);
      src.start(now, Math.random() * 0.5, 0.2);
    }

    playSealStamp() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 0.24);
    }

    playGuqinNote(freq, offset = 0, dur = 2.2, vol = 0.18) {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime + offset;
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      o1.type = "sine";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq, t0);
      o2.frequency.setValueAtTime(freq * 2, t0);
      const g1 = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      g1.gain.setValueAtTime(0.0001, t0);
      g1.gain.linearRampToValueAtTime(vol, t0 + 0.02);
      g1.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(vol * 0.18, t0 + 0.012);
      g2.gain.exponentialRampToValueAtTime(0.0005, t0 + dur * 0.5);
      o1.connect(g1); o2.connect(g2);
      g1.connect(this.master); g2.connect(this.master);
      o1.start(t0); o2.start(t0);
      o1.stop(t0 + dur + 0.08); o2.stop(t0 + dur + 0.08);
    }

    playStepComplete(stepIndex) {
      const notes = [
        [261.63, 329.63],
        [293.66, 392.00],
        [329.63, 440.00],
        [392.00, 523.25]
      ][stepIndex] || [329.63, 440.00];
      notes.forEach((f, i) => this.playGuqinNote(f, i * 0.14, 2.0, 0.16));
    }

    playGrandReveal() {
      const chord = [261.63, 329.63, 392.00, 440.00, 523.25, 659.25];
      chord.forEach((f, i) => this.playGuqinNote(f, i * 0.16, 3.4, 0.17 - i * 0.012));
    }
  }

  window.ConservationAudioEngine = ConservationAudioEngine;
})();
