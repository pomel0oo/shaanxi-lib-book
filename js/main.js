/**
 * 《碛砂重光 · 陕西省图书馆古籍数字修复工坊》主控制器
 * 全程运行于统一 3D 立体修复案台：
 * - 3D 案台修复：立体经卷平展于红木案台，真实 3D 修复工具直接操控书叶
 * - 3D 自由观摩：一键运镜升起，360° 环视、开合折扇、侧光鉴帘纹
 */

(function () {
  const $ = (id) => document.getElementById(id);
  let toastTimer = null;

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function init() {
    const audio = new window.ConservationAudioEngine();
    const bmCanvas = $("bookmark-canvas");
    let scene3d = null;
    let currentMode = "repair";

    const openBookmarkModal = () => {
      exporter.render();
      $("bookmark-modal").classList.add("open");
    };

    const closeBookmarkModal = () => {
      $("bookmark-modal").classList.remove("open");
    };

    const workbench = new window.QishaRestorationWorkbench({
      audio,
      onToast: showToast,
      onParticleEmit: (cx, cy, kind) => {
        if (scene3d) scene3d.emit3DParticle(cx, cy, kind);
      },
      onSealStamped: () => {
        if (scene3d) scene3d.triggerStampBounce();
      },
      onStepChange: (step, meta, completed) => {
        $("sidebar-craft-tag").textContent = meta.tag;
        $("sidebar-step-title").textContent = meta.title;
        $("sidebar-step-instruction").textContent = meta.instruction;
        $("mat-hint-bar").textContent = meta.hint;
        $("notes-body").textContent = meta.notes;

        document.querySelectorAll(".step-pill").forEach((pill) => {
          const idx = Number(pill.dataset.step);
          pill.classList.toggle("active", idx === step);
          pill.classList.toggle("done", Boolean(completed[idx]) && idx !== step);
        });

        const allDone = completed.every(Boolean);
        $("btn-open-bm-side").disabled = !allDone;
        $("btn-auto-demo").disabled = allDone;
      },
      onProgress: (pct) => {
        $("sidebar-percent").textContent = `${pct}%`;
        $("progress-fill").style.width = `${pct}%`;
      },
      onActionLabelChange: (state) => {
        const btn = $("btn-touch-act");
        if (!btn) return;
        btn.textContent = state.label;
        btn.disabled = state.disabled;
        btn.classList.toggle("seal", Boolean(state.readyToSeal));
        btn.classList.toggle("primary", !state.readyToSeal);
      },
      onComplete: () => {
        $("btn-open-bm-side").disabled = false;
        $("btn-auto-demo").disabled = true;
        openBookmarkModal();
      }
    });

    scene3d = new window.Qisha3DWorkbench({
      container: $("viewer-3d-mount"),
      workbench
    });

    const exporter = new window.QishaBookmarkExporter({
      canvas: bmCanvas,
      sutraCanvas: workbench.baseSutra,
      onToast: showToast
    });

    const foldSlider = $("fold-slider");

    function setLight(mode) {
      scene3d.setLightingMode(mode);
      document.querySelectorAll("[data-light]").forEach((b) => {
        b.classList.toggle("active", b.dataset.light === mode);
      });
      $("btn-repair-raking").classList.toggle("active", mode === "raking");
    }

    function setMode(mode) {
      currentMode = mode === "inspect" ? "inspect" : "repair";
      document.body.classList.toggle("mode-inspect", currentMode === "inspect");
      $("mode-repair-btn").classList.toggle("active", currentMode === "repair");
      $("mode-inspect-btn").classList.toggle("active", currentMode === "inspect");
      $("repair-overlay").classList.toggle("hidden", currentMode !== "repair");
      $("inspect-overlay").classList.toggle("hidden", currentMode !== "inspect");
      const zoomBtn = $("btn-repair-zoom");
      if (zoomBtn) {
        zoomBtn.classList.remove("active");
        zoomBtn.textContent = "放大细修";
      }
      scene3d.setMode(currentMode);
      setTimeout(() => scene3d.resize(), 40);

      if (currentMode === "inspect") {
        foldSlider.value = "62";
        document.querySelectorAll("[data-fold]").forEach((b) => {
          b.classList.toggle("active", b.dataset.fold === "0.62");
        });
        showToast("已切换至「3D 自由观摩」· 可拖拽环视或点「侧光鉴帘纹」");
      } else {
        showToast("已回到「3D 案台修复」· 直接在立体书页上操作");
      }
    }

    // Mode toggle buttons
    $("mode-repair-btn").addEventListener("click", () => setMode("repair"));
    $("mode-inspect-btn").addEventListener("click", () => setMode("inspect"));

    // Mobile repair zoom chip
    const zoomBtn = $("btn-repair-zoom");
    if (zoomBtn) {
      zoomBtn.addEventListener("click", () => {
        const zoomed = scene3d.toggleRepairZoom();
        zoomBtn.classList.toggle("active", zoomed);
        zoomBtn.textContent = zoomed ? "还原全景" : "放大细修";
        showToast(zoomed ? "已推近案台 · 细修残洞与折痕更顺手" : "已还原经卷全景");
      });
    }

    // Mobile collapsible notes drawer toggle
    const mobileNotesBtn = $("btn-mobile-notes");
    const sidebarEl = document.querySelector(".sidebar");
    if (mobileNotesBtn && sidebarEl) {
      mobileNotesBtn.addEventListener("click", () => {
        const open = sidebarEl.classList.toggle("notes-open");
        mobileNotesBtn.setAttribute("aria-expanded", String(open));
        mobileNotesBtn.textContent = open ? "收起手记 ▾" : "修复手记 ▴";
        setTimeout(() => scene3d.resize(), 40);
      });
    }

    // Tactile craft button: tap or press-and-hold (Step 2 & final seal are single-tap safe)
    const touchActBtn = $("btn-touch-act");
    if (touchActBtn) {
      let holdTimer = null;
      const stopHold = () => {
        if (holdTimer) {
          clearInterval(holdTimer);
          holdTimer = null;
        }
      };
      touchActBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (touchActBtn.disabled) return;
        if (currentMode !== "repair") setMode("repair");
        stopHold();
        const isSingleTapStep = workbench.step === 2 || (workbench.step === 3 && workbench.pressProgress >= 1.0);
        workbench.performStepPulse();
        if (!isSingleTapStep) {
          holdTimer = setInterval(() => {
            if (touchActBtn.disabled || workbench.stepLock || workbench.step === 2 || (workbench.step === 3 && workbench.pressProgress >= 1.0)) {
              stopHold();
              return;
            }
            workbench.performStepPulse();
          }, 140);
        }
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach((evt) => {
        touchActBtn.addEventListener(evt, stopHold);
      });
      window.addEventListener("pointerup", stopHold);
      window.addEventListener("pointercancel", stopHold);
    }

    // Quick raking light button in repair mode
    $("btn-repair-raking").addEventListener("click", () => {
      const next = scene3d.lightMode === "raking" ? "warm" : "raking";
      setLight(next);
      showToast(next === "raking" ? "已开启「侧光鉴纸」· 竹帘纸纹纤毫毕现" : "已恢复馆藏暖光");
    });

    // 3D Toolbar controls
    foldSlider.addEventListener("input", () => {
      scene3d.setFoldPreset(Number(foldSlider.value) / 100);
      document.querySelectorAll("[data-fold]").forEach((b) => b.classList.remove("active"));
    });

    document.querySelectorAll("[data-fold]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.fold);
        foldSlider.value = String(Math.round(val * 100));
        scene3d.setFoldPreset(val);
        document.querySelectorAll("[data-fold]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    document.querySelectorAll("[data-light]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setLight(btn.dataset.light);
        if (btn.dataset.light === "raking") showToast("已开启「侧光鉴帘纹」低角度掠射光");
      });
    });

    let spinning = false;
    $("btn-3d-spin").addEventListener("click", () => {
      spinning = !spinning;
      scene3d.setAutoSpin(spinning);
      $("btn-3d-spin").classList.toggle("active", spinning);
    });

    // Opening curtain
    $("curtain-enter-btn").addEventListener("click", () => {
      audio.ensure();
      audio.playGuqinNote(261.63, 0, 2.0, 0.14);
      audio.playGuqinNote(392.00, 0.18, 2.2, 0.12);
      $("opening-curtain").classList.add("hidden");
      showToast("净手入坊 · 请在立体经卷上挥动排笔开始「拂尘」");
    });

    // Top stepper clicks
    document.querySelectorAll(".step-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        if (currentMode !== "repair") setMode("repair");
        workbench.goToStep(Number(pill.dataset.step));
      });
    });

    // Top actions
    $("btn-audio").addEventListener("click", () => {
      const on = audio.toggle();
      $("btn-audio").textContent = on ? "声景：开" : "声景：关";
      $("btn-audio").classList.toggle("is-active", on);
      showToast(on ? "已开启修复案台声景" : "已关闭声景");
    });

    $("btn-reset").addEventListener("click", () => {
      workbench.resetAll();
      setMode("repair");
      showToast("已重新铺展待修复立体经叶");
    });

    $("btn-auto-demo").addEventListener("click", () => {
      if (currentMode !== "repair") setMode("repair");
      workbench.autoDemoCurrentStep();
    });

    $("btn-bookmark").addEventListener("click", openBookmarkModal);
    $("btn-open-bm-side").addEventListener("click", openBookmarkModal);
    $("bookmark-close").addEventListener("click", closeBookmarkModal);
    $("bm-view-3d-btn").addEventListener("click", () => {
      closeBookmarkModal();
      setMode("inspect");
      spinning = true;
      scene3d.setAutoSpin(true);
      $("btn-3d-spin").classList.add("active", true);
    });
    $("bookmark-modal").addEventListener("click", (e) => {
      if (e.target === $("bookmark-modal")) closeBookmarkModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeBookmarkModal();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
