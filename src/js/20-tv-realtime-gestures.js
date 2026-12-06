/* 20-tv-realtime-gestures: Real-time Forex Spot Rates (CORS-open) + Native iOS/Android Kinetic Pan Inertia, Haptic Feedback & Swipe-Down Dismiss */
(function () {
  /* ---------- 1. Real-Time Live Forex Spot Rates (open.er-api.com, CORS-open, no key) ---------- */
  function fetchLiveForex() {
    fetch("https://open.er-api.com/v6/latest/USD")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.rates) return;
        var R0 = j.rates;
        var fxMap = {
          EURUSD: R0.EUR ? 1 / R0.EUR : null,
          GBPUSD: R0.GBP ? 1 / R0.GBP : null,
          AUDUSD: R0.AUD ? 1 / R0.AUD : null,
          USDJPY: R0.JPY || null,
          USDCAD: R0.CAD || null,
          USDCHF: R0.CHF || null,
          USDIDR: R0.IDR || null,
          USDINR: R0.INR || null
        };
        var updated = false;
        Object.keys(fxMap).forEach(function (id) {
          var v = fxMap[id];
          if (isFinite(v) && v > 0) {
            if (!ref[id] || !ready[id]) ref[id] = v;
            live[id] = v; ready[id] = true; updated = true;
            if (S.sym && S.sym.id === id && bars.length) {
              var last = bars[bars.length - 1];
              last.c = v; if (v > last.h) last.h = v; if (v < last.l) last.l = v;
            }
          }
        });
        if (updated) { watchUpdate(); if (S.sym && fxMap[S.sym.id]) { header(); draw(); } }
      }).catch(function () {});
  }
  setTimeout(fetchLiveForex, 600);
  setInterval(function () { if (!document.hidden) fetchLiveForex(); }, 60000);

  /* ---------- 2. Native Haptic Feedback (navigator.vibrate) ---------- */
  function haptic(pattern) {
    try { if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(pattern || 8); } catch (e) {}
  }
  window.tvHaptic = haptic;

  /* Haptics on mobile nav, drawing tool selection, and order execution */
  document.addEventListener("click", function (e) {
    if (e.target.closest("#mobNav button, #rail button")) haptic(8);
    else if (e.target.closest("#tvBuy, #tvSell, #buy, #sell, #tpBuyBtn, #tpSellBtn")) haptic([10, 20, 10]);
  }, true);

  /* ---------- 3. Native iOS / Android Kinetic Pan Inertia (60fps rAF Momentum Fling) ---------- */
  var kVelX = 0, kLastX = 0, kLastT = 0, kActive = false, kRaf = null;
  function stopInertia() {
    if (kRaf) { cancelAnimationFrame(kRaf); kRaf = null; }
    kVelX = 0; kActive = false;
  }
  cv.addEventListener("pointerdown", function (e) {
    stopInertia();
    if (e.pointerType !== "mouse" && S.tool === "cursor" && !S.boxZoom && !S.replay.pick) {
      var xy = pos(e);
      if (xy[0] < G.pw && xy[1] < G.ph) {
        kActive = true; kLastX = xy[0]; kLastT = performance.now(); kVelX = 0;
      }
    }
  }, true);
  cv.addEventListener("pointermove", function (e) {
    if (!kActive || e.pointerType === "mouse") return;
    if (ptrs.size !== 1 || (drag && drag.kind !== "pan")) { kActive = false; return; }
    var xy = pos(e), now = performance.now(), dt = now - kLastT;
    if (dt > 2) {
      var instVx = (xy[0] - kLastX) / dt; /* px per ms */
      kVelX = kVelX * 0.55 + instVx * 0.45;
      kLastX = xy[0]; kLastT = now;
    }
  }, true);
  cv.addEventListener("pointerup", function (e) {
    if (!kActive || e.pointerType === "mouse") return;
    kActive = false;
    var stale = performance.now() - kLastT;
    if (stale > 90 || Math.abs(kVelX) < 0.14) { kVelX = 0; return; }
    var prevT = performance.now();
    function step(now) {
      var dt = Math.min(34, Math.max(4, now - prevT));
      prevT = now;
      var dx = kVelX * dt;
      S.off -= dx / Math.max(1, S.barW);
      kVelX *= Math.pow(0.925, dt / 16);
      draw();
      if (Math.abs(kVelX) > 0.018) { kRaf = requestAnimationFrame(step); }
      else { kRaf = null; kVelX = 0; }
    }
    kRaf = requestAnimationFrame(step);
  }, true);
  cv.addEventListener("pointercancel", stopInertia, true);

  /* ---------- 4. Native Swipe-Down to Dismiss Bottom Sheets & Drawers on Mobile ---------- */
  var swStartY = null, swTarget = null;
  document.addEventListener("touchstart", function (e) {
    if (window.innerWidth > 640 || e.touches.length !== 1) return;
    var t = e.target;
    var sheet = t.closest(".pop") || t.closest(".side-hd") || t.closest(".bdrawer .bd-hd");
    if (sheet) { swStartY = e.touches[0].clientY; swTarget = sheet; }
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (swStartY == null || !swTarget || !e.changedTouches.length) return;
    var dy = e.changedTouches[0].clientY - swStartY;
    if (dy > 62) {
      haptic(8);
      if (swTarget.classList.contains("pop")) closeAll();
      else if (swTarget.classList.contains("side-hd") && $("#sideClose")) $("#sideClose").click();
      else if (swTarget.classList.contains("bd-hd") && window.closeBottomDrawer) window.closeBottomDrawer();
    }
    swStartY = null; swTarget = null;
  }, { passive: true });
})();
