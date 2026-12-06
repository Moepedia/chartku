/* 15-tv-technicals: Technicals Speedometer Gauge, Watchlist Sorting & Color Flags, Symbol Details Card, Multi-Chart TF & Crosshair Sync */
(function () {
  /* ---------- 1. TradingView Technicals Summary Engine ---------- */
  var techTab = "sum";
  function computeTechnicals(mode) {
    mode = mode || techTab || "sum";
    var n = bars.length;
    if (n < 30) return { buy: 0, sell: 0, neutral: 0, score: 0, label: "Neutral", col: "var(--muted)" };
    var closes = bars.map(function (b) { return b.c; });
    var last = closes[n - 1], mBuy = 0, mSell = 0, mNeu = 0, oBuy = 0, oSell = 0, oNeu = 0;
    function vMA(v) { if (v > 0) mBuy++; else if (v < 0) mSell++; else mNeu++; }
    function vOsc(v) { if (v > 0) oBuy++; else if (v < 0) oSell++; else oNeu++; }

    /* Moving Averages: SMA 10, 20, 50, 100, 200 + EMA 10, 20, 50 */
    [10, 20, 50, 100, 200].forEach(function (p) {
      if (n < p) return;
      var a = xsma(closes, p), v = a[n - 1];
      if (v != null) vMA(last > v * 1.0002 ? 1 : last < v * 0.9998 ? -1 : 0);
    });
    [10, 20, 50].forEach(function (p) {
      if (n < p) return;
      var a = emaOf(closes, p), v = a[n - 1];
      if (v != null) vMA(last > v * 1.0002 ? 1 : last < v * 0.9998 ? -1 : 0);
    });

    /* Oscillators: RSI(14), MACD, Momentum(10), Williams %R(14) */
    var rsi = xrsi(closes, 14), rv = rsi[n - 1];
    if (rv != null) vOsc(rv < 35 ? 1 : rv > 65 ? -1 : 0);

    var e12 = emaOf(closes, 12), e26 = emaOf(closes, 26);
    if (e12[n - 1] != null && e26[n - 1] != null) {
      var macd = e12[n - 1] - e26[n - 1];
      vOsc(macd > 0 ? 1 : macd < 0 ? -1 : 0);
    }
    if (n > 10) {
      var mom = last - closes[n - 11];
      vOsc(mom > 0 ? 1 : mom < 0 ? -1 : 0);
    }
    var hh = Math.max.apply(null, bars.slice(-14).map(function (b) { return b.h; }));
    var ll = Math.min.apply(null, bars.slice(-14).map(function (b) { return b.l; }));
    if (hh > ll) {
      var wr = (hh - last) / (hh - ll) * -100;
      vOsc(wr < -80 ? 1 : wr > -20 ? -1 : 0);
    }

    var buy = mode === "osc" ? oBuy : mode === "ma" ? mBuy : (oBuy + mBuy);
    var sell = mode === "osc" ? oSell : mode === "ma" ? mSell : (oSell + mSell);
    var neutral = mode === "osc" ? oNeu : mode === "ma" ? mNeu : (oNeu + mNeu);
    var tot = Math.max(1, buy + sell + neutral);
    var score = (buy - sell) / tot;
    var label = "Neutral", col = "var(--muted)";
    if (score >= 0.45) { label = "Strong Buy"; col = "var(--accent)"; }
    else if (score >= 0.12) { label = "Buy"; col = "var(--up)"; }
    else if (score <= -0.45) { label = "Strong Sell"; col = "var(--down)"; }
    else if (score <= -0.12) { label = "Sell"; col = "#ff6d00"; }
    return { buy: buy, sell: sell, neutral: neutral, score: score, label: label, col: col };
  }

  function gaugeHtml(t) {
    var deg = Math.max(-78, Math.min(78, Math.round(t.score * 78)));
    return "<div class='tech-card'>" +
      "<h5><span>Technicals (" + esc(S.tf.k) + ")</span><span>" + esc(S.sym.id) + "</span></h5>" +
      "<div class='tech-tabs'><button type='button' data-tt='osc' aria-pressed='" + (techTab === "osc") + "'>Oscillators</button><button type='button' data-tt='sum' aria-pressed='" + (techTab === "sum") + "'>Summary</button><button type='button' data-tt='ma' aria-pressed='" + (techTab === "ma") + "'>Moving Averages</button></div>" +
      "<svg class='tech-svg' viewBox='0 0 200 112' aria-label='Technical rating " + t.label + "'>" +
      "<path d='M 20 98 A 80 80 0 0 1 52 34' fill='none' stroke='#f23645' stroke-width='9' stroke-linecap='round'/>" +
      "<path d='M 56 31 A 80 80 0 0 1 96 18' fill='none' stroke='#ff9800' stroke-width='9'/>" +
      "<path d='M 104 18 A 80 80 0 0 1 144 31' fill='none' stroke='#089981' stroke-width='9'/>" +
      "<path d='M 148 34 A 80 80 0 0 1 180 98' fill='none' stroke='#2962ff' stroke-width='9' stroke-linecap='round'/>" +
      "<g transform='translate(100,98) rotate(" + deg + ")'>" +
      "<line x1='0' y1='0' x2='0' y2='-64' stroke='var(--ink)' stroke-width='2.5' stroke-linecap='round'/>" +
      "<circle cx='0' cy='0' r='5' fill='var(--ink)'/></g>" +
      "</svg>" +
      "<div class='tech-rating' style='color:" + t.col + "'>" + t.label + "</div>" +
      "<div class='tech-counts'>" +
      "<div><b class='down'>" + t.sell + "</b>Sell</div>" +
      "<div><b>" + t.neutral + "</b>Neutral</div>" +
      "<div><b class='up'>" + t.buy + "</b>Buy</div>" +
      "</div></div>";
  }

  function renderTechnicalsAndDetail() {
    var t = computeTechnicals(), gh = gaugeHtml(t);
    var gw = $("#techGaugeWrap"); if (gw) gw.innerHTML = gh;
    var wd = $("#wlDetail");
    if (wd && bars.length) {
      var b = bars[bars.length - 1], d = S.sym.dec, p = curPrice(), rf = ref[S.sym.id] || b.o;
      var ch = p - rf, pc = rf ? (ch / rf) * 100 : 0, cls = ch >= 0 ? "up" : "down";
      var loAll = Infinity, hiAll = -Infinity, i;
      for (i = 0; i < bars.length; i++) { if (bars[i].l < loAll) loAll = bars[i].l; if (bars[i].h > hiAll) hiAll = bars[i].h; }
      var dayPct = b.h > b.l ? Math.max(0, Math.min(100, (b.c - b.l) / (b.h - b.l) * 100)) : 50;
      var allPct = hiAll > loAll ? Math.max(0, Math.min(100, (b.c - loAll) / (hiAll - loAll) * 100)) : 50;
      var nowT = b.t, perfDefs = [["1W", 7 * 86400], ["1M", 30 * 86400], ["3M", 91 * 86400], ["6M", 182 * 86400], ["YTD", Math.max(86400, nowT - Date.UTC(new Date(nowT * 1000).getUTCFullYear(), 0, 1) / 1000)], ["1Y", 365 * 86400]];
      var perfHtml = "<div class='perf-grid'>" + perfDefs.map(function (pd) {
        var tgt = nowT - pd[1], baseB = bars[0], k;
        for (k = bars.length - 1; k >= 0; k--) { if (bars[k].t <= tgt) { baseB = bars[k]; break; } }
        var pv = baseB && baseB.c ? ((p / baseB.c) - 1) * 100 : 0, pc0 = pv >= 0 ? "up" : "down";
        return "<div class='perf-cell " + pc0 + "'><b class='" + pc0 + "'>" + (pv >= 0 ? "+" : "") + pv.toFixed(2) + "%</b><small>" + pd[0] + "</small></div>";
      }).join("") + "</div>";
      var avgVol = bars.slice(-30).reduce(function (a, x) { return a + (x.v || 0); }, 0) / Math.max(1, Math.min(30, bars.length));
      var volHtml = "<div class='wld-vol'><div class='wl-range-lbl'><span>Volume</span><span>Volume rata-rata (30D)</span></div><div class='wl-range-lbl' style='color:var(--ink);font-weight:600'><span>" + fmt(b.v || 0, 0) + "</span><span>" + fmt(avgVol, 0) + "</span></div><div class='wld-vol-bar'></div></div>";
      wd.innerHTML =
        "<h4><span style='display:inline-flex;align-items:center;gap:7px;font-size:15px'>" + symIcon(S.sym.id, 22) + " " + esc(S.sym.id) + "</span><small style='color:var(--muted);font-weight:400'>" + esc(S.sym.cat) + "</small></h4>" +
        "<div style='font-size:12px;color:var(--muted);margin-bottom:6px'>" + esc(S.sym.name) + " &middot; " + esc(curSrc ? curSrc.toUpperCase() : (S.sym.cat === "Forex" ? "ER-API" : S.sym.cat.toUpperCase())) + "</div>" +
        "<div class='wld-top'><span class='wld-px'>" + fmt(p, d) + "<small style='font-size:11px;font-weight:500;color:var(--muted);margin-left:3px'>USD</small></span><span class='wld-chg " + cls + "'>" + (ch >= 0 ? "+" : "") + fmt(ch, d) + " " + (pc >= 0 ? "+" : "") + pc.toFixed(2) + "%</span></div>" +
        volHtml +
        "<div class='wl-range'><div class='wl-range-lbl'><span>" + fmt(b.l, d) + "</span><span>Rentang Hari</span><span>" + fmt(b.h, d) + "</span></div><div class='wl-range-bar'><span class='wl-range-dot' style='left:" + dayPct.toFixed(1) + "%'></span></div></div>" +
        "<div class='wl-range'><div class='wl-range-lbl'><span>" + fmt(loAll, d) + "</span><span>Rentang 52M</span><span>" + fmt(hiAll, d) + "</span></div><div class='wl-range-bar'><span class='wl-range-dot' style='left:" + allPct.toFixed(1) + "%'></span></div></div>" +
        perfHtml + gh;
    }
  }
  window.renderTechnicalsAndDetail = renderTechnicalsAndDetail;
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tt]"); if (!b) return;
    techTab = b.dataset.tt; renderTechnicalsAndDetail();
  });
  setInterval(function () { if (!document.hidden && bars.length) renderTechnicalsAndDetail(); }, 3000);
  setTimeout(renderTechnicalsAndDetail, 400);

  /* ---------- 2. Watchlist Color Flags & Column Sorting ---------- */
  var FLK = "aurum.wlflags", FLAGS = ["", "red", "blue", "green", "orange"];
  var wlFlags = (function () { try { return JSON.parse(localStorage.getItem(FLK) || "{}") || {}; } catch (e) { return {}; } })();
  var wlSort = { k: null, dir: 1 }, wlFilter = "";
  function saveFlags() { try { localStorage.setItem(FLK, JSON.stringify(wlFlags)); } catch (e) { /* ignore */ } }

  function enhanceWatchlistRows() {
    var ul = $("#wl"); if (!ul) return;
    $$("li[data-id]", ul).forEach(function (li) {
      var id = li.dataset.id, fl = wlFlags[id] || "";
      li.style.display = (wlFilter && fl !== wlFilter) ? "none" : "";
      var pick = $(".pick", li); if (!pick) return;
      var fb = $(".wl-flag", li);
      if (!fb) {
        fb = document.createElement("button");
        fb.type = "button"; fb.className = "wl-flag"; fb.title = "Tandai bendera warna";
        fb.setAttribute("aria-label", "Tandai bendera warna " + id);
        fb.addEventListener("click", function (e) {
          e.stopPropagation();
          var cur = wlFlags[id] || "", nxt = FLAGS[(FLAGS.indexOf(cur) + 1) % FLAGS.length];
          if (nxt) wlFlags[id] = nxt; else delete wlFlags[id];
          saveFlags(); enhanceWatchlistRows();
        });
        var logo = $(".wl-logo", pick);
        if (logo) { logo.style.position = "relative"; pick.insertBefore(fb, logo); pick.style.gridTemplateColumns = "10px 20px minmax(0,1fr) 64px 50px 52px"; }
      }
      fb.dataset.fl = fl;
    });
  }

  if ($("#wlPreset")) {
    $("#wlPreset").addEventListener("change", function () {
      var v = this.value;
      if (v === "custom") { S.watch = (saved.watch || ["XAUUSD", "XAGUSD", "EURUSD", "USDJPY", "USDIDR", "WTI", "BTCUSD", "SPX"]).filter(function (id) { return N_(id); }); }
      else { S.watch = SYMS.filter(function (s) { return s.cat === v; }).map(function (s) { return s.id; }); }
      buildWatch(); enhanceWatchlistRows();
    });
  }
  if ($("#wlFlagF")) {
    $("#wlFlagF").addEventListener("change", function () { wlFilter = this.value; enhanceWatchlistRows(); });
  }
  if ($("#wlCols")) {
    $("#wlCols").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-ws]"); if (!b) return;
      var k = b.dataset.ws;
      wlSort = { k: k, dir: wlSort.k === k ? -wlSort.dir : (k === "label" ? 1 : -1) };
      S.watch.sort(function (a, b2) {
        var sa = N_(a), sb = N_(b2); if (!sa || !sb) return 0;
        if (k === "label") return sa.label.localeCompare(sb.label) * wlSort.dir;
        if (k === "p") return ((live[a] || 0) - (live[b2] || 0)) * wlSort.dir;
        if (k === "ch") return (((live[a] || 0) - (ref[a] || 0)) - ((live[b2] || 0) - (ref[b2] || 0))) * wlSort.dir;
        var pca = ref[a] ? (live[a] / ref[a] - 1) : 0, pcb = ref[b2] ? (live[b2] / ref[b2] - 1) : 0;
        return (pca - pcb) * wlSort.dir;
      });
      buildWatch(); enhanceWatchlistRows(); save();
    });
  }
  var origBuildWatch = buildWatch;
  buildWatch = function () { origBuildWatch(); enhanceWatchlistRows(); };
  enhanceWatchlistRows();

  /* ---------- 3. Multi-Chart Crosshair & Timeframe Sync ---------- */
  if (EMBED && window.parent !== window) {
    cv.addEventListener("pointermove", function () {
      if (S.cx !== null && G && G.fiAtX) {
        var idx = Math.round(G.fiAtX(S.cx)), b = bars[idx];
        if (b) { try { window.parent.postMessage({ t: "aurum-mc-cross", time: b.t, from: PANE_ID }, "*"); } catch (e) { /* ignore */ } }
      }
    });
  }
  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.t === "aurum-mc-cross" && MC && mcGet().sync) {
      $$("iframe", MC).forEach(function (f) {
        if (f.contentWindow && f.contentWindow !== e.source) {
          try { f.contentWindow.postMessage({ t: "aurum-mc-cross-set", time: d.time }, "*"); } catch (er) { /* ignore */ }
        }
      });
    } else if (d.t === "aurum-mc-cross-set" && EMBED && bars.length && G && G.X) {
      var best = 0, bestD = Infinity, i;
      for (i = 0; i < bars.length; i++) { var dd = Math.abs(bars[i].t - d.time); if (dd < bestD) { bestD = dd; best = i; } }
      S.cx = G.X(best); S.cy = G.mainH * 0.5; draw();
    }
  });
})();
