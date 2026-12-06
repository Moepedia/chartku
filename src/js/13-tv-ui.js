/* 13-tv-ui: Floating Buy/Sell, Chart Nav, Axis +, Indicator Templates, Snapshot Menu, Command Palette (Ctrl+K), Search Tabs, Favorite Drawings Bar, Shortcuts */
(function () {
  /* ---------- 1. Floating Buy / Sell buttons on chart ---------- */
  function syncChartBuySell() {
    var box = $("#tvBs"), cb = $(".chartbox");
    if (!box) return;
    var show = S.sty.tBuy !== false && !EMBED;
    box.classList.toggle("off", !show);
    if (cb) cb.classList.toggle("has-bs", show);
    if (!show) return;
    var p = curPrice();
    if (!isFinite(p) || p <= 0) return;
    var d = S.sym.dec, bid = p * (1 - SPREAD), ask = p * (1 + SPREAD), spr = ask - bid;
    $("#tvBid").textContent = fmt(bid, d);
    $("#tvAsk").textContent = fmt(ask, d);
    $("#tvSpr").textContent = fmt(spr, d);
  }
  window.syncChartBuySell = syncChartBuySell;
  if ($("#tvSell")) $("#tvSell").addEventListener("click", function () { trade("sell"); });
  if ($("#tvBuy")) $("#tvBuy").addEventListener("click", function () { trade("buy"); });
  setInterval(function () { if (!document.hidden) syncChartBuySell(); }, 1000);

  /* ---------- 2. Floating Chart Navigation Bar ---------- */
  if ($("#tvNav")) {
    $("#tvNav").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-nav]"); if (!b) return;
      var a = b.dataset.nav;
      if (a === "in") { S.barW = Math.min(80, S.barW * 1.25); draw(); }
      else if (a === "out") { S.barW = Math.max(S.sty.extZ ? 0.8 : 2, S.barW / 1.25); draw(); }
      else if (a === "left") { S.off -= Math.max(5, Math.round((G.pw / S.barW) * 0.2)); draw(); }
      else if (a === "right") { S.off += Math.max(5, Math.round((G.pw / S.barW) * 0.2)); draw(); }
      else if (a === "reset") { resetView(); draw(); }
    });
  }

  /* ---------- 3. Right Price Axis '+' Quick-Action Button ---------- */
  var axisPlus = $("#axisPlus"), axisPrice = null;
  function updateAxisPlus() {
    if (!axisPlus || !G || !G.pw) return;
    if (S.cx !== null && S.cy !== null && S.cx < G.pw + R && S.cy > T + 12 && S.cy < G.mainH - 12 && !(S.pend && S.pend.down)) {
      axisPrice = G.Pinv(S.cy);
      axisPlus.style.top = Math.round(S.cy) + "px";
      axisPlus.hidden = false;
    } else {
      axisPlus.hidden = true;
    }
  }
  cv.addEventListener("pointermove", updateAxisPlus);
  cv.addEventListener("pointerleave", function (e) {
    if (e.relatedTarget !== axisPlus && axisPlus) axisPlus.hidden = true;
  });
  if (axisPlus) {
    axisPlus.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!isFinite(axisPrice) || axisPrice <= 0) return;
      var p = axisPrice, pf = fmt(p, S.sym.dec);
      var m = $("#ctxm"); if (!m) return;
      m.innerHTML =
        "<button type='button' data-ap='alert'>Add alert on " + esc(S.sym.label) + " at " + pf + "</button>" +
        "<button type='button' data-ap='buylim'>Buy Limit " + esc(S.sym.label) + " @ " + pf + "</button>" +
        "<button type='button' data-ap='selllim'>Sell Limit " + esc(S.sym.label) + " @ " + pf + "</button>" +
        "<button type='button' data-ap='hline'>Draw Horizontal Line @ " + pf + "</button>";
      m.hidden = false;
      var rc = wrap.getBoundingClientRect();
      m.style.left = Math.max(8, G.pw - 220) + "px";
      m.style.top = Math.max(8, Math.min(rc.height - 160, (S.cy || 80) - 10)) + "px";
      ctxAt = Date.now();
      m.onclick = function (ev) {
        var b = ev.target.closest("button[data-ap]"); if (!b) return;
        m.hidden = true; m.onclick = null;
        if (b.dataset.ap === "alert") { openAlertDlg(p); }
        else if (b.dataset.ap === "buylim" && window.placePendingOrder) { window.placePendingOrder("buy", "limit", p); }
        else if (b.dataset.ap === "selllim" && window.placePendingOrder) { window.placePendingOrder("sell", "limit", p); }
        else if (b.dataset.ap === "hline") {
          snap();
          S.drawings[S.sym.id] = S.drawings[S.sym.id] || [];
          S.drawings[S.sym.id].push({ id: "d" + Date.now(), type: "hline", p1: { t: bars[bars.length - 1].t, p: p }, c: "acc", w: 1.5, ls: 0 });
          syncDraw(); draw(); save();
        }
      };
    });
  }

  /* ---------- 4. Indicator Templates Dropdown ---------- */
  var TPLK = "aurum.ind.templates";
  var BUILTIN_TPLS = [
    { name: "Swing Trader (EMA + RSI + MACD)", ind: { ema: true, rsi: true, macd: true }, xi: [] },
    { name: "Scalping (VWAP + Bollinger + Stoch)", ind: { vwap: true, bb: true, stoch: true, vol: true }, xi: [] },
    { name: "Trend Rider (Supertrend + Ichimoku)", ind: { st: true, ichi: true }, xi: [] },
    { name: "Moving Average Ribbon + Volume", ind: { vol: true }, xi: [{ id: "ribbon", p: { len: 20 } }] },
    { name: "Clean Chart (Hapus semua indikator)", ind: {}, xi: [] }
  ];
  function tplGet() { try { return JSON.parse(localStorage.getItem(TPLK) || "[]") || []; } catch (e) { return []; } }
  function tplSet(a) { try { localStorage.setItem(TPLK, JSON.stringify(a)); } catch (e) { /* ignore */ } }
  function applyIndTpl(t) {
    Object.keys(S.ind).forEach(function (k) { S.ind[k] = !!(t.ind && t.ind[k]); });
    S.xi = (t.xi || []).filter(function (x) { return XIND[x.id]; }).map(function (x) { return { u: ++xUid, id: x.id, p: Object.assign({}, x.p || {}), c: Object.assign({}, x.c || {}), h: false }; });
    recalc(); legendHtml = null; syncUI(); draw(); save();
    toast("Template diterapkan: " + t.name);
  }
  function renderTplPop() {
    var pop = $("#tplPop"); if (!pop) return;
    var userTpls = tplGet();
    var h = "<div style='padding:4px 6px;display:flex;gap:4px'><input id='tplNewName' placeholder='Simpan template baru...' maxlength='32' style='flex:1;min-width:0;background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:4px 6px;font-size:12px'><button type='button' class='btn' id='tplSaveBtn' style='height:26px;border:1px solid var(--line)'>Simpan</button></div><div class='sep'></div>";
    if (userTpls.length) {
      h += "<small>Template Anda</small>";
      userTpls.forEach(function (t, i) {
        h += "<div class='tfrow'><button type='button' class='opt' data-utpl='" + i + "'>" + esc(t.name) + "</button><button type='button' class='star' data-dtpl='" + i + "' title='Hapus'>&times;</button></div>";
      });
      h += "<div class='sep'></div>";
    }
    h += "<small>Template Bawaan TradingView</small>";
    BUILTIN_TPLS.forEach(function (t, i) {
      h += "<button type='button' class='opt' data-btpl='" + i + "'>" + esc(t.name) + "</button>";
    });
    pop.innerHTML = h;
  }
  if ($("#tplBtn") && $("#tplPop")) {
    renderTplPop();
    wireDd($("#tplBtn"), $("#tplPop"));
    $("#tplPop").addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest("button"); if (!b) return;
      if (b.id === "tplSaveBtn") {
        var nm = ($("#tplNewName").value || "").trim();
        if (!nm) { toast("Ketik nama template dulu."); return; }
        var a = tplGet();
        a.push({ name: nm, ind: Object.assign({}, S.ind), xi: S.xi.map(function (x) { return { id: x.id, p: x.p, c: x.c }; }) });
        tplSet(a); renderTplPop(); toast("Template tersimpan: " + nm);
      } else if (b.dataset.btpl != null) {
        applyIndTpl(BUILTIN_TPLS[+b.dataset.btpl]); closeAll();
      } else if (b.dataset.utpl != null) {
        applyIndTpl(tplGet()[+b.dataset.utpl]); closeAll();
      } else if (b.dataset.dtpl != null) {
        var a2 = tplGet(); a2.splice(+b.dataset.dtpl, 1); tplSet(a2); renderTplPop();
      }
    });
  }

  /* ---------- 5. Snapshot Camera Menu ---------- */
  if ($("#shot") && $("#shotPop")) {
    $("#shotPop").innerHTML =
      "<button type='button' class='opt' data-sh='dl'>Unduh gambar (PNG)</button>" +
      "<button type='button' class='opt' data-sh='copy'>Salin gambar ke clipboard</button>" +
      "<button type='button' class='opt' data-sh='tab'>Buka gambar di tab baru</button>";
    var shotBtn = $("#shot"), shotPop = $("#shotPop");
    var shotClone = shotBtn.cloneNode(true);
    shotBtn.parentNode.replaceChild(shotClone, shotBtn);
    wireDd(shotClone, shotPop);
    shotPop.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-sh]"); if (!b) return;
      closeAll();
      var act = b.dataset.sh;
      cv.toBlob(function (bl) {
        if (!bl) { toast("Gagal membuat snapshot."); return; }
        if (act === "dl") {
          var a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = S.sym.id + "_" + S.tf.k + ".png"; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
          toast("Chart disimpan sebagai PNG.");
        } else if (act === "copy") {
          if (navigator.clipboard && window.ClipboardItem) {
            navigator.clipboard.write([new ClipboardItem({ "image/png": bl })]).then(function () { toast("Gambar chart disalin ke clipboard."); }, function () { toast("Browser tidak mengizinkan salin gambar."); });
          } else { toast("Clipboard gambar tidak didukung browser ini."); }
        } else if (act === "tab") {
          window.open(URL.createObjectURL(bl), "_blank");
        }
      });
    });
  }

  /* ---------- 6. Symbol Search Category Filter Tabs ---------- */
  var srchCat = "All";
  var SRCH_CATS = ["All", "Metals", "Forex", "Crypto", "Stocks", "Index", "Energy", "India"];
  function buildSrchTabs() {
    var el = $("#srchTabs"); if (!el) return;
    el.innerHTML = SRCH_CATS.map(function (c) {
      return "<button type='button' role='tab' data-sc='" + c + "' aria-pressed='" + (c === srchCat) + "'>" + c + "</button>";
    }).join("");
  }
  if ($("#srchTabs")) {
    buildSrchTabs();
    var origRenderSearch = renderSearch;
    renderSearch = function () {
      var q = $("#sq").value.trim().toLowerCase();
      sList = SYMS.filter(function (s) {
        if (srchCat !== "All" && s.cat !== srchCat) return false;
        return !q || s.label.toLowerCase().indexOf(q) >= 0 || s.id.toLowerCase().indexOf(q) >= 0 || s.name.toLowerCase().indexOf(q) >= 0 || s.cat.toLowerCase().indexOf(q) >= 0;
      });
      sIdx = Math.min(sIdx, Math.max(0, sList.length - 1));
      var h = "";
      sList.forEach(function (s, i) {
        h += "<li><button type='button' data-i='" + i + "' class='" + (i === sIdx ? "hl" : "") + "'><span class='a'>" + s.label + "</span><span class='b'>" + s.name + "</span><span class='c'>" + s.cat + "</span></button></li>";
      });
      $("#sl").innerHTML = h || "<li class='empty'>Tidak ada hasil untuk filter ini.</li>";
    };
    $("#srchTabs").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-sc]"); if (!b) return;
      srchCat = b.dataset.sc; sIdx = 0; buildSrchTabs(); renderSearch(); $("#sq").focus();
    });
  }

  /* ---------- 7. Quick Search / Command Palette (Ctrl+K) ---------- */
  var cmdEl = null, cmdItems = [], cmdIdx = 0;
  function getCmdCatalog() {
    var out = [];
    SYMS.forEach(function (s) { out.push({ k: "sym", title: s.label + " — " + s.name, tag: s.cat, run: function () { selectSym(s); } }); });
    XBUILT.forEach(function (x) { out.push({ k: "ind", title: x[1], tag: "Indikator", run: function () { S.ind[x[0]] = !S.ind[x[0]]; recalc(); syncUI(); draw(); save(); } }); });
    XORDER.forEach(function (id) { out.push({ k: "ind", title: XIND[id].n, tag: "Indikator", run: function () { xAdd(id); } }); });
    [["Strategy Tester", "Panel", function () { if (window.openBottomDrawer) window.openBottomDrawer("strat"); }],
     ["Trading Panel (Paper Trading)", "Panel", function () { if (window.openBottomDrawer) window.openBottomDrawer("trade"); }],
     ["Pine Editor", "Panel", function () { togglePine(true); }],
     ["Bar Replay", "Aksi", function () { setReplay(!S.replay.on); }],
     ["Create Alert", "Aksi", function () { openAlertDlg(curPrice()); }],
     ["Chart Settings", "Aksi", function () { openChart("Symbol"); }],
     ["Toggle Dark / Light Theme", "Aksi", function () { $("#theme").click(); }],
     ["Reset Chart View", "Aksi", function () { resetView(); draw(); }],
     ["Multi-Chart 2 Side by Side", "Layout", function () { mcEnter("2h"); }],
     ["Multi-Chart 4 Grid", "Layout", function () { mcEnter("4"); }],
     ["Favorite Drawing Toolbar", "Aksi", function () { toggleFavBar(); }],
     ["Keyboard Shortcuts", "Bantuan", function () { openShortcutsModal(); }]
    ].forEach(function (a) { out.push({ k: "act", title: a[0], tag: a[1], run: a[2] }); });
    return out;
  }
  function openQuickSearch() {
    if (cmdEl) { cmdEl.remove(); cmdEl = null; }
    closeAll(); hideCtx(); hideFly();
    cmdEl = document.createElement("div"); cmdEl.className = "modal"; cmdEl.setAttribute("role", "dialog"); cmdEl.setAttribute("aria-modal", "true");
    cmdEl.innerHTML = "<div class='box cmdbox'><div class='hd'><input id='cmdQ' type='text' autocomplete='off' placeholder='Cari simbol, indikator, alat, atau perintah... (Ctrl+K)'><small>Quick Search</small></div><ul id='cmdList'></ul></div>";
    document.body.appendChild(cmdEl);
    var cat = getCmdCatalog(), inp = $("#cmdQ", cmdEl), ul = $("#cmdList", cmdEl);
    cmdIdx = 0;
    function paint() {
      var q = inp.value.trim().toLowerCase();
      cmdItems = cat.filter(function (c) { return !q || c.title.toLowerCase().indexOf(q) >= 0 || c.tag.toLowerCase().indexOf(q) >= 0; }).slice(0, 40);
      cmdIdx = Math.min(cmdIdx, Math.max(0, cmdItems.length - 1));
      ul.innerHTML = cmdItems.map(function (c, i) {
        return "<li><button type='button' class='cmd-item" + (i === cmdIdx ? " hl" : "") + "' data-ci='" + i + "'><span>" + esc(c.title) + "</span><span class='cmd-tag'>" + esc(c.tag) + "</span></button></li>";
      }).join("") || "<li class='empty'>Tidak ada perintah atau simbol yang cocok.</li>";
    }
    function closeCmd() { if (cmdEl) { cmdEl.remove(); cmdEl = null; } }
    inp.addEventListener("input", function () { cmdIdx = 0; paint(); });
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") closeCmd();
      else if (e.key === "ArrowDown") { cmdIdx = Math.min(cmdItems.length - 1, cmdIdx + 1); paint(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { cmdIdx = Math.max(0, cmdIdx - 1); paint(); e.preventDefault(); }
      else if (e.key === "Enter") { e.preventDefault(); if (cmdItems[cmdIdx]) { var fn = cmdItems[cmdIdx].run; closeCmd(); fn(); } }
    });
    ul.addEventListener("click", function (e) { var b = e.target.closest("button[data-ci]"); if (!b) return; var fn = cmdItems[+b.dataset.ci].run; closeCmd(); fn(); });
    cmdEl.addEventListener("click", function (e) { if (e.target === cmdEl) closeCmd(); });
    paint(); inp.focus();
  }
  if ($("#qsBtn")) {
    var qsClone = $("#qsBtn").cloneNode(true);
    $("#qsBtn").parentNode.replaceChild(qsClone, $("#qsBtn"));
    qsClone.addEventListener("click", openQuickSearch);
  }

  /* ---------- 8. Favorite Drawings Floating Toolbar ---------- */
  var FAV_TOOLS = [
    ["trend", "Trend Line", "<path d='M4 18L18 4'/><circle cx='5' cy='17' r='1.5'/><circle cx='17' cy='5' r='1.5'/>"],
    ["hline", "Horizontal Line", "<path d='M3 11h16'/><circle cx='11' cy='11' r='1.8'/>"],
    ["fib", "Fib Retracement", "<path d='M3 5h16M3 10h16M3 14h16M3 18h16'/>"],
    ["rect", "Rectangle", "<rect x='4' y='5' width='14' height='12' rx='1'/>"],
    ["longpos", "Long Position", "<rect x='4' y='4' width='14' height='6'/><rect x='4' y='10' width='14' height='8'/>"],
    ["text", "Text", "<path d='M5 5h12M11 5v12'/>"],
    ["measure", "Measure", "<path d='M4 15L15 4l3 3L7 18z'/>"]
  ];
  var favOn = false;
  function renderFavBar() {
    var fb = $("#favbar"); if (!fb) return;
    fb.hidden = !favOn;
    if (!favOn) return;
    fb.innerHTML = "<span class='fav-drag' title='Seret toolbar'>&#8942;&#8942;</span>" + FAV_TOOLS.map(function (t) {
      return "<button type='button' data-ft='" + t[0] + "' title='" + t[1] + "' aria-pressed='" + (S.tool === t[0]) + "'><svg viewBox='0 0 22 22'>" + t[2] + "</svg></button>";
    }).join("");
  }
  function toggleFavBar(force) {
    favOn = force == null ? !favOn : !!force;
    renderFavBar();
    var sb = $("#favRailBtn"); if (sb) sb.setAttribute("aria-pressed", String(favOn));
  }
  window.toggleFavBar = toggleFavBar;
  if ($("#favbar")) {
    $("#favbar").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-ft]"); if (!b) return;
      setTool(b.dataset.ft); renderFavBar();
    });
    /* draggable favorite toolbar */
    var fdx = 0, fdy = 0;
    $("#favbar").addEventListener("pointerdown", function (e) {
      if (!e.target.closest(".fav-drag")) return;
      var fb = $("#favbar"), sx = e.clientX - fdx, sy = e.clientY - fdy;
      function mv(ev) { fdx = ev.clientX - sx; fdy = ev.clientY - sy; fb.style.transform = "translate(" + fdx + "px," + fdy + "px)"; }
      function up() { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); }
      window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    });
  }
  /* add star button at bottom of left drawing rail */
  setTimeout(function () {
    var rail = $("#rail"); if (!rail || $("#favRailBtn")) return;
    var sep = document.createElement("span"); sep.className = "sepv"; rail.appendChild(sep);
    var btn = document.createElement("button"); btn.type = "button"; btn.id = "favRailBtn";
    btn.title = "Tampilkan Toolbar Alat Gambar Favorit"; btn.setAttribute("aria-label", "Toolbar favorit"); btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = "<svg viewBox='0 0 22 22'><path d='M11 3.5l2.3 4.7 5.2.7-3.8 3.6.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.6 5.2-.7z'/></svg>";
    btn.addEventListener("click", function () { toggleFavBar(); });
    rail.appendChild(btn);
  }, 0);

  /* ---------- 9. Keyboard Shortcuts Modal & Global Hotkeys ---------- */
  function openShortcutsModal() {
    var keys = [
      ["Quick Search / Command Palette", "Ctrl + K"],
      ["Create Alert", "Alt + A"],
      ["Save Layout", "Ctrl + S"],
      ["Undo / Redo Drawing", "Ctrl + Z / Ctrl + Y"],
      ["Reset Chart View", "Alt + R"],
      ["Trend Line", "Alt + T"],
      ["Horizontal Line", "Alt + H"],
      ["Vertical Line", "Alt + V"],
      ["Horizontal Ray", "Alt + J"],
      ["Fib Retracement", "Alt + F"],
      ["Rectangle", "Alt + B"],
      ["Crosshair / Eraser", "Alt + C / Alt + E"],
      ["Delete Selected Drawing", "Delete / Backspace"],
      ["Cancel / Return to Cursor", "Escape"],
      ["Open Symbol Search", "Ketik simbol (a-z)"]
    ];
    dlgOpen({
      title: "Pintasan Keyboard TradingView",
      tabs: [["Semua Pintasan", function () {
        return "<div class='ksgrid'>" + keys.map(function (k) {
          return "<div class='ksrow'><span>" + k[0] + "</span><kbd>" + k[1] + "</kbd></div>";
        }).join("") + "</div>";
      }]],
      set: function () {}, revert: function () {}
    });
  }
  window.openShortcutsModal = openShortcutsModal;
  if ($("#helpKeysBtn")) $("#helpKeysBtn").addEventListener("click", openShortcutsModal);

  document.addEventListener("keydown", function (e) {
    var tg = e.target, typing = tg && (tg.tagName === "INPUT" || tg.tagName === "SELECT" || tg.tagName === "TEXTAREA");
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openQuickSearch(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); toast("Tata letak tersimpan."); return; }
    if (typing) return;
    if (e.altKey && e.key.toLowerCase() === "a") { e.preventDefault(); openAlertDlg(curPrice()); return; }
    if (e.key === "?") { e.preventDefault(); openShortcutsModal(); return; }
  });

  syncChartBuySell();

  /* ---------- 10. Top Symbol Pill Icon + Watchlist Header Sync + TradingView Rail Hover Tooltips ---------- */
  function syncSymBtnIcon() {
    var sb = $("#symBtn"); if (!sb || typeof symIcon !== "function") return;
    sb.innerHTML = symIcon(S.sym.id, 17) + "<span>" + esc(S.sym.id) + "</span>";
  }
  var origHeader = header;
  header = function () { origHeader(); syncSymBtnIcon(); };
  syncSymBtnIcon();

  /* Top Trade pill + Theme pill label sync */
  if ($("#topTradeBtn")) {
    $("#topTradeBtn").addEventListener("click", function () {
      if (window.openBottomDrawer) window.openBottomDrawer("trade");
      else openPanel("trade");
    });
  }
  function syncThemePill() {
    var tb = $("#theme"); if (!tb) return;
    var cur = document.documentElement.getAttribute("data-theme") || "light";
    tb.textContent = cur === "dark" ? "Light" : "Dark";
  }
  if ($("#theme")) $("#theme").addEventListener("click", function () { setTimeout(syncThemePill, 0); });
  syncThemePill();

  var origSelectTab = selectTab;
  selectTab = function (t) {
    origSelectTab(t);
    var sd = $("#side"); if (sd) sd.classList.toggle("is-watch", t === "watch");
  };
  if ($("#side")) $("#side").classList.toggle("is-watch", S.tab === "watch");

  /* TradingView-style dark hover tooltip on left drawing rail */
  var rtip = document.createElement("div"); rtip.className = "tv-rtip"; rtip.hidden = true;
  document.body.appendChild(rtip);
  var SHIFT_TOOLS = { trend: 1, ray: 1, extended: 1, arrow: 1, channel: 1, angle: 1, infoline: 1 };
  var railEl = $("#rail");
  if (railEl) {
    railEl.addEventListener("pointerover", function (e) {
      var b = e.target.closest("button"); if (!b) { rtip.hidden = true; return; }
      var t = b.dataset.tool, nm = (t && TN[t]) || b.getAttribute("aria-label") || b.title || "";
      if (!nm) { rtip.hidden = true; return; }
      var extra = (t && SHIFT_TOOLS[t]) ? "<kbd>Shift</kbd><span>menggambar garis lurus sudut 45&deg;</span>" : (t && TK[t] ? "<kbd>" + TK[t] + "</kbd>" : "");
      rtip.innerHTML = "<strong>" + esc(nm) + "</strong>" + extra;
      rtip.hidden = false;
      var r = b.getBoundingClientRect();
      rtip.style.left = Math.round(r.right + 8) + "px";
      rtip.style.top = Math.round(r.top + (r.height - rtip.offsetHeight) / 2) + "px";
    });
    railEl.addEventListener("pointerleave", function () { rtip.hidden = true; });
    railEl.addEventListener("click", function () { rtip.hidden = true; });
  }
})();
