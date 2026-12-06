/* 19-tv-audit-complete: Drawing Ctrl+C/V/D, Keyboard Arrow Pan/Zoom, Flyout Favorite Stars, Watchlist Drag-Reorder, Legend Collapse, Alert Log */
(function () {
  /* ---------- 1. Drawing Copy / Paste / Duplicate (Ctrl+C, Ctrl+V, Ctrl+D) & Arrow Navigation ---------- */
  var clipD = null;
  document.addEventListener("keydown", function (e) {
    var tg = e.target, typing = tg && (tg.tagName === "INPUT" || tg.tagName === "SELECT" || tg.tagName === "TEXTAREA");
    if (typing || !$("#srch").hidden) return;
    var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "c" && S.sel) {
      var d = getD(S.sel);
      if (d) { clipD = JSON.parse(JSON.stringify(d)); toast("Gambar disalin (Ctrl+V untuk tempel)."); e.preventDefault(); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === "v" && clipD) {
      snap();
      var n = JSON.parse(JSON.stringify(clipD));
      n.id = "d" + Date.now() + Math.floor(Math.random() * 1000);
      ["p1", "p2", "p3"].forEach(function (pk) { if (n[pk]) n[pk].p *= 1.0015; });
      if (n.pts) n.pts = n.pts.map(function (q) { return { t: q.t, p: q.p * 1.0015 }; });
      (S.drawings[S.sym.id] = S.drawings[S.sym.id] || []).push(n);
      S.sel = n.id; syncSel(); draw(); save(); toast("Gambar ditempel."); e.preventDefault(); return;
    }
    if ((e.ctrlKey || e.metaKey) && k === "d" && S.sel) {
      var d2 = getD(S.sel);
      if (d2) {
        snap();
        var c2 = JSON.parse(JSON.stringify(d2));
        c2.id = "d" + Date.now() + Math.floor(Math.random() * 1000);
        ["p1", "p2", "p3"].forEach(function (pk) { if (c2[pk]) c2[pk].p *= 1.002; });
        (S.drawings[S.sym.id] = S.drawings[S.sym.id] || []).push(c2);
        S.sel = c2.id; syncSel(); draw(); save(); e.preventDefault();
      }
      return;
    }
    /* Arrow keys pan/zoom + Home/End */
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === "ArrowLeft") { S.off -= Math.max(3, Math.round((G.pw / S.barW) * 0.12)); draw(); e.preventDefault(); }
      else if (e.key === "ArrowRight") { S.off += Math.max(3, Math.round((G.pw / S.barW) * 0.12)); draw(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { S.barW = Math.min(80, S.barW * 1.2); draw(); e.preventDefault(); }
      else if (e.key === "ArrowDown") { S.barW = Math.max(S.sty.extZ ? 0.8 : 2, S.barW / 1.2); draw(); e.preventDefault(); }
      else if (e.key === "End") { S.off = 6; draw(); e.preventDefault(); }
      else if (e.key === "Home") { S.off = -(bars.length - 10); draw(); e.preventDefault(); }
    }
  });

  /* ---------- 2. Dynamic Favorite Drawing Tools (Star inside Left Rail Flyout) ---------- */
  var FAVK = "aurum.favtools";
  var favTools = (function () {
    try { var a = JSON.parse(localStorage.getItem(FAVK) || "null"); if (Array.isArray(a) && a.length) return a; } catch (e) {}
    return ["trend", "hline", "fib", "rect", "long", "text", "measure"];
  })();
  function saveFavTools() { try { localStorage.setItem(FAVK, JSON.stringify(favTools)); } catch (e) {} }
  function renderCustomFavBar() {
    var fb = $("#favbar"); if (!fb || fb.hidden) return;
    fb.innerHTML = "<span class='fav-drag' title='Seret toolbar'>&#8942;&#8942;</span>" + favTools.map(function (t) {
      return "<button type='button' data-ft='" + t + "' title='" + esc(TN[t] || t) + "' aria-pressed='" + (S.tool === t) + "'>" + svgI(t) + "</button>";
    }).join("");
  }
  var origOpenFly = openFly;
  openFly = function (g, b) {
    origOpenFly(g, b);
    if (g.id === "icons") return;
    var f = $("#fly"); if (!f) return;
    $$("button[data-t]", f).forEach(function (btn) {
      var t = btn.dataset.t, isF = favTools.indexOf(t) >= 0;
      var st = document.createElement("span");
      st.dataset.fstar = t; st.title = isF ? "Hapus dari favorit" : "Tambah ke toolbar favorit";
      st.style.cssText = "margin-left:6px;padding:2px 4px;font-size:14px;color:" + (isF ? "#f5a623" : "var(--muted)") + ";cursor:pointer";
      st.textContent = isF ? "\u2605" : "\u2606";
      btn.appendChild(st);
    });
  };
  $("#fly").addEventListener("click", function (e) {
    var st = e.target.closest("[data-fstar]");
    if (!st) return;
    e.stopPropagation(); e.preventDefault();
    var t = st.dataset.fstar, idx = favTools.indexOf(t);
    if (idx >= 0) favTools.splice(idx, 1); else favTools.push(t);
    saveFavTools();
    st.textContent = idx < 0 ? "\u2605" : "\u2606";
    st.style.color = idx < 0 ? "#f5a623" : "var(--muted)";
    renderCustomFavBar();
  }, true);
  if ($("#favRailBtn")) {
    $("#favRailBtn").addEventListener("click", function () { setTimeout(renderCustomFavBar, 0); });
  }

  /* ---------- 3. Watchlist Drag-and-Drop Reorder ---------- */
  var dragSymId = null;
  function wireWatchDrag() {
    $$("#wl li[data-id]").forEach(function (li) {
      li.draggable = true;
      li.ondragstart = function (e) { dragSymId = li.dataset.id; li.style.opacity = "0.45"; e.dataTransfer.effectAllowed = "move"; };
      li.ondragend = function () { li.style.opacity = ""; dragSymId = null; };
      li.ondragover = function (e) { e.preventDefault(); li.style.borderTop = "2px solid var(--accent)"; };
      li.ondragleave = function () { li.style.borderTop = ""; };
      li.ondrop = function (e) {
        e.preventDefault(); li.style.borderTop = "";
        var tgt = li.dataset.id;
        if (!dragSymId || dragSymId === tgt) return;
        var a = S.watch.indexOf(dragSymId), b = S.watch.indexOf(tgt);
        if (a >= 0 && b >= 0) { S.watch.splice(a, 1); S.watch.splice(b, 0, dragSymId); buildWatch(); save(); }
      };
    });
  }
  var prevBW = buildWatch;
  buildWatch = function () { prevBW(); wireWatchDrag(); };
  wireWatchDrag();

  /* ---------- 4. Indicator Legend Collapse Toggle ---------- */
  var lw = $(".legendwrap");
  if (lw && !$("#legFoldBtn")) {
    var fb0 = document.createElement("button");
    fb0.id = "legFoldBtn"; fb0.type = "button"; fb0.title = "Lipat / buka legenda indikator";
    fb0.style.cssText = "pointer-events:auto;width:20px;height:16px;border:1px solid var(--line);border-radius:4px;background:var(--panel);color:var(--muted);font-size:10px;line-height:1;display:none;align-items:center;justify-content:center;padding:0;margin-top:2px";
    fb0.textContent = "\u25B4";
    var folded = false;
    fb0.addEventListener("click", function () {
      folded = !folded;
      $("#legend").style.display = folded ? "none" : "";
      fb0.textContent = folded ? "\u25BE" : "\u25B4";
    });
    lw.appendChild(fb0);
    setInterval(function () {
      var hasInd = $("#legend") && $("#legend").children.length > 0;
      fb0.style.display = hasInd ? "inline-flex" : "none";
    }, 1000);
  }

  /* ---------- 5. TradingView Mobile 5-Tab Bottom Navigation ---------- */
  var shell = $("#shell");
  if (shell && !$("#mobNav")) {
    var mn = document.createElement("nav");
    mn.id = "mobNav"; mn.className = "mob-nav"; mn.setAttribute("aria-label", "Navigasi mobile");
    mn.innerHTML =
      "<button type='button' data-mn='watch' aria-pressed='false'><svg viewBox='0 0 22 22'><path d='M6 4h10a1 1 0 0 1 1 1v13l-6-3.5L5 18V5a1 1 0 0 1 1-1z'/></svg><span>Pantau</span></button>" +
      "<button type='button' data-mn='chart' aria-pressed='true'><svg viewBox='0 0 22 22'><path d='M7 4v3M7 14v4M5 7h4v7H5zM15 5v3M15 15v3M13 8h4v7h-4z'/></svg><span>Chart</span></button>" +
      "<button type='button' data-mn='draw' aria-pressed='false'><svg viewBox='0 0 22 22'><path d='M4 17.5l3.5-.8L16.8 7.4a1.8 1.8 0 0 0-2.5-2.5L5 14.2z'/></svg><span>Gambar</span></button>" +
      "<button type='button' data-mn='trade' aria-pressed='false'><svg viewBox='0 0 22 22'><path d='M4 16.5l5-6 3 3 6-8'/><path d='M14 5.5h4v4'/></svg><span>Trade</span></button>" +
      "<button type='button' data-mn='more' aria-pressed='false'><svg viewBox='0 0 22 22'><circle cx='5' cy='11' r='1.5'/><circle cx='11' cy='11' r='1.5'/><circle cx='17' cy='11' r='1.5'/></svg><span>Lainnya</span></button>";
    shell.appendChild(mn);
    function setMobActive(k) {
      $$("button[data-mn]", mn).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mn === k)); });
    }
    mn.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-mn]"); if (!b) return;
      var k = b.dataset.mn, w = $("#work"), r = $("#rail");
      if (k === "watch") {
        if (r) r.classList.remove("mob-open");
        if (window.closeBottomDrawer) window.closeBottomDrawer();
        w.classList.remove("panel-closed"); selectTab("watch"); setMobActive("watch");
      } else if (k === "chart") {
        w.classList.add("panel-closed"); syncPanel();
        if (r) r.classList.remove("mob-open");
        if (window.closeBottomDrawer) window.closeBottomDrawer();
        setMobActive("chart"); setTimeout(resize, 0);
      } else if (k === "draw") {
        w.classList.add("panel-closed"); syncPanel();
        if (window.closeBottomDrawer) window.closeBottomDrawer();
        var on = r ? r.classList.toggle("mob-open") : false;
        setMobActive(on ? "draw" : "chart"); setTimeout(resize, 0);
      } else if (k === "trade") {
        w.classList.add("panel-closed"); syncPanel();
        if (r) r.classList.remove("mob-open");
        if (window.openBottomDrawer) window.openBottomDrawer("trade");
        setMobActive("trade");
      } else if (k === "more") {
        if (r) r.classList.remove("mob-open");
        if (window.closeBottomDrawer) window.closeBottomDrawer();
        w.classList.remove("panel-closed"); selectTab("dom"); setMobActive("more");
      }
    });
    if ($("#sideClose")) {
      $("#sideClose").addEventListener("click", function () { if (window.innerWidth <= 640) setMobActive("chart"); });
    }
  }
})();
