/**
 * 《碛砂重光 · 陕西省图书馆古籍数字修复工坊》主控制器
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
    const canvas = $("restoration-canvas");
    const bmCanvas = $("bookmark-canvas");

    const openBookmarkModal = () => {
      exporter.render();
      $("bookmark-modal").classList.add("open");
    };

    const closeBookmarkModal = () => {
      $("bookmark-modal").classList.remove("open");
    };

    const workbench = new window.QishaRestorationWorkbench({
      canvas,
      audio,
      onToast: showToast,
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
      onComplete: () => {
        $("btn-open-bm-side").disabled = false;
        $("btn-auto-demo").disabled = true;
        openBookmarkModal();
      }
    });

    const exporter = new window.QishaBookmarkExporter({
      canvas: bmCanvas,
      sutraCanvas: workbench.baseSutra,
      onToast: showToast
    });

    // Opening curtain
    $("curtain-enter-btn").addEventListener("click", () => {
      audio.ensure();
      audio.playGuqinNote(261.63, 0, 2.0, 0.14);
      audio.playGuqinNote(392.00, 0.18, 2.2, 0.12);
      $("opening-curtain").classList.add("hidden");
      showToast("净手入坊 · 请轻扫经叶开始「排笔拂尘」");
    });

    // Top stepper clicks
    document.querySelectorAll(".step-pill").forEach((pill) => {
      pill.addEventListener("click", () => workbench.goToStep(Number(pill.dataset.step)));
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
      showToast("已重新铺展待修复经叶");
    });

    $("btn-auto-demo").addEventListener("click", () => workbench.autoDemoCurrentStep());
    $("btn-bookmark").addEventListener("click", openBookmarkModal);
    $("btn-open-bm-side").addEventListener("click", openBookmarkModal);
    $("bookmark-close").addEventListener("click", closeBookmarkModal);
    $("bookmark-modal").addEventListener("click", (e) => {
      if (e.target === $("bookmark-modal")) closeBookmarkModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeBookmarkModal();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
