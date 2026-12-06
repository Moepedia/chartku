/* 14-tv-strategy: Strategy Tester (backtest + equity curve + chart signals), Enhanced Paper Trading (Limit/Stop/TP/SL/History), Resizable Bottom Drawer */
(function () {
  /* ---------- 0. Extend Paper Trading Account State ---------- */
  if (!Array.isArray(S.acc.orders)) S.acc.orders = [];
  if (!Array.isArray(S.acc.hist)) S.acc.hist = [];

  var bd = $("#bdrawer"), bdMode = null;
  function openBottomDrawer(mode) {
    if (!bd) return;
    if (mode && bdMode === mode && !bd.hidden) { closeBottomDrawer(); return; }
    if (!mode) { closeBottomDrawer(); return; }
    bdMode = mode;
    bd.hidden = false;
    if ($("#pine") && !$("#pine").hidden) togglePine(false);
    $("#bd-scr").hidden = mode !== "scr";
    $("#bd-strat").hidden = mode !== "strat";
    $("#bd-trade").hidden = mode !== "trade";
    if ($("#scrBtnB")) $("#scrBtnB").setAttribute("aria-pressed", String(mode === "scr"));
    if ($("#stratBtn")) $("#stratBtn").setAttribute("aria-pressed", String(mode === "strat"));
    if ($("#tradeBtnB")) $("#tradeBtnB").setAttribute("aria-pressed", String(mode === "trade"));
    if (mode === "scr") renderBottomScreener();
    if (mode === "strat") runStrategyAndRender();
    if (mode === "trade") renderBottomTrade();
    setTimeout(resize, 0);
  }
  function closeBottomDrawer() {
    if (!bd) return;
    bd.hidden = true; bdMode = null;
    if ($("#scrBtnB")) $("#scrBtnB").setAttribute("aria-pressed", "false");
    if ($("#stratBtn")) $("#stratBtn").setAttribute("aria-pressed", "false");
    if ($("#tradeBtnB")) $("#tradeBtnB").setAttribute("aria-pressed", "false");
    setTimeout(resize, 0);
  }
  window.openBottomDrawer = openBottomDrawer;
  window.closeBottomDrawer = closeBottomDrawer;

  /* Full-width Market Screener inside Bottom Drawer */
  var bScrCat = "All", bScrQ = "";
  function renderBottomScreener() {
    var pane = $("#bd-scr"); if (!pane || pane.hidden) return;
    var cats = ["All", "Metals", "Forex", "Crypto", "Stocks", "Index", "Energy", "India"];
    var rows = SYMS.filter(function (s) {
      if (bScrCat !== "All" && s.cat !== bScrCat) return false;
      return !bScrQ || s.label.toLowerCase().indexOf(bScrQ) >= 0 || s.name.toLowerCase().indexOf(bScrQ) >= 0;
    }).map(function (s) {
      var p = live[s.id] || s.base, rf = ref[s.id] || p, ch = p - rf, pc = rf ? (ch / rf) * 100 : 0;
      var rating = pc >= 1.2 ? "Strong Buy" : pc >= 0.25 ? "Buy" : pc <= -1.2 ? "Strong Sell" : pc <= -0.25 ? "Sell" : "Neutral";
      var rcol = pc >= 0.25 ? "up" : pc <= -0.25 ? "down" : "";
      return { s: s, p: p, ch: ch, pc: pc, rating: rating, rcol: rcol };
    });
    pane.innerHTML = "<div class='bd-hd'><strong>Market Screener</strong>" +
      "<input id='bScrInp' type='search' placeholder='Filter simbol...' value='" + esc(bScrQ) + "' style='width:150px'>" +
      "<select id='bScrCat'>" + cats.map(function (c) { return "<option value='" + c + "'" + (c === bScrCat ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select>" +
      "<span class='spacer'></span><button type='button' class='btn ic' id='bScrClose' title='Tutup'>&times;</button></div>" +
      "<div class='bd-body'><table class='tv-tbl'><thead><tr><th>Symbol</th><th>Description</th><th>Category</th><th class='r'>Last</th><th class='r'>Chg</th><th class='r'>Chg %</th><th>Tech Rating</th></tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr data-bsym='" + r.s.id + "' style='cursor:pointer'><td><b>" + esc(r.s.label) + "</b></td><td style='font-family:var(--font-body);color:var(--muted)'>" + esc(r.s.name) + "</td><td>" + esc(r.s.cat) + "</td><td class='r'>" + fmt(r.p, r.s.dec) + "</td><td class='r " + (r.ch >= 0 ? "up" : "down") + "'>" + (r.ch >= 0 ? "+" : "") + fmt(r.ch, r.s.dec) + "</td><td class='r " + (r.pc >= 0 ? "up" : "down") + "'>" + (r.pc >= 0 ? "+" : "") + r.pc.toFixed(2) + "%</td><td class='" + r.rcol + "' style='font-family:var(--font-body);font-weight:600'>" + r.rating + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    $("#bScrClose", pane).addEventListener("click", closeBottomDrawer);
    $("#bScrCat", pane).addEventListener("change", function () { bScrCat = this.value; renderBottomScreener(); });
    $("#bScrInp", pane).addEventListener("input", function () { bScrQ = this.value.trim().toLowerCase(); renderBottomScreener(); });
    $$("tr[data-bsym]", pane).forEach(function (tr) { tr.addEventListener("click", function () { selectSym(N_(tr.dataset.bsym)); }); });
  }

  /* Wire bottom tab buttons */
  if ($("#scrBtnB")) $("#scrBtnB").addEventListener("click", function () { openBottomDrawer("scr"); });
  if ($("#stratBtn")) $("#stratBtn").addEventListener("click", function () { openBottomDrawer("strat"); });
  if ($("#tradeBtnB")) {
    var tbClone = $("#tradeBtnB").cloneNode(true);
    $("#tradeBtnB").parentNode.replaceChild(tbClone, $("#tradeBtnB"));
    tbClone.addEventListener("click", function () { openBottomDrawer("trade"); });
  }
  /* Close bottom drawer when Pine Editor opens */
  if ($("#pineBtn")) {
    $("#pineBtn").addEventListener("click", function () {
      if (!$("#pine").hidden && bd && !bd.hidden) closeBottomDrawer();
    });
  }

  /* Drag-to-resize bottom drawer */
  if ($("#bdRes") && bd) {
    $("#bdRes").addEventListener("pointerdown", function (e) {
      e.preventDefault();
      var startY = e.clientY, startH = bd.getBoundingClientRect().height;
      function mv(ev) {
        var nh = Math.max(140, Math.min(window.innerHeight * 0.65, startH + (startY - ev.clientY)));
        bd.style.height = Math.round(nh) + "px";
        resize();
      }
      function up() { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); }
      window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    });
  }

  /* ---------- 1. Strategy Tester Engine ---------- */
  var STRATS = [
    { id: "macross", name: "MA Cross Strategy (EMA 9 / 21)" },
    { id: "rsi", name: "RSI Mean Reversion (14, 30 / 70)" },
    { id: "bb", name: "Bollinger Bands Breakout (20, 2)" },
    { id: "macd", name: "MACD Signal Cross (12, 26, 9)" },
    { id: "st", name: "Supertrend Following (10, 3)" }
  ];
  var stState = { id: "macross", tab: "overview", cap: 100000, comm: 0.05, showSignals: false, result: null };

  function evalStrategy(id) {
    var n = bars.length;
    if (n < 30) return null;
    var closes = bars.map(function (b) { return b.c; });
    var sigs = new Array(n).fill(0); /* +1 = long, -1 = short */
    var i;
    if (id === "macross") {
      var f = emaOf(closes, 9), s = emaOf(closes, 21);
      for (i = 1; i < n; i++) {
        if (f[i] != null && s[i] != null && f[i - 1] != null && s[i - 1] != null) {
          if (f[i - 1] <= s[i - 1] && f[i] > s[i]) sigs[i] = 1;
          else if (f[i - 1] >= s[i - 1] && f[i] < s[i]) sigs[i] = -1;
        }
      }
    } else if (id === "rsi") {
      var r = xrsi(closes, 14);
      for (i = 1; i < n; i++) {
        if (r[i] != null && r[i - 1] != null) {
          if (r[i - 1] < 30 && r[i] >= 30) sigs[i] = 1;
          else if (r[i - 1] > 70 && r[i] <= 70) sigs[i] = -1;
        }
      }
    } else if (id === "bb") {
      var m = xsma(closes, 20), sd = xstd(closes, 20);
      for (i = 1; i < n; i++) {
        if (m[i] != null && sd[i] != null) {
          if (closes[i] > m[i] + 2 * sd[i]) sigs[i] = 1;
          else if (closes[i] < m[i] - 2 * sd[i]) sigs[i] = -1;
        }
      }
    } else if (id === "macd") {
      var e12 = emaOf(closes, 12), e26 = emaOf(closes, 26);
      var ml = e12.map(function (v, k) { return v == null || e26[k] == null ? null : v - e26[k]; });
      var sl = emaOf(ml, 9);
      for (i = 1; i < n; i++) {
        if (ml[i] != null && sl[i] != null && ml[i - 1] != null && sl[i - 1] != null) {
          if (ml[i - 1] <= sl[i - 1] && ml[i] > sl[i]) sigs[i] = 1;
          else if (ml[i - 1] >= sl[i - 1] && ml[i] < sl[i]) sigs[i] = -1;
        }
      }
    } else if (id === "st") {
      var atr = atrOf(10), dir = 1, upper = 0, lower = 0;
      for (i = 1; i < n; i++) {
        if (atr[i] == null) continue;
        var hl2 = (bars[i].h + bars[i].l) / 2;
        var bu = hl2 + 3 * atr[i], bl = hl2 - 3 * atr[i];
        upper = (bu < upper || bars[i - 1].c > upper) ? bu : upper;
        lower = (bl > lower || bars[i - 1].c < lower) ? bl : lower;
        var nd = dir;
        if (dir === 1 && bars[i].c < lower) nd = -1;
        else if (dir === -1 && bars[i].c > upper) nd = 1;
        if (nd !== dir) { sigs[i] = nd; dir = nd; }
      }
    }

    var cap = stState.cap, eq = cap, peak = cap, maxDD = 0, maxDDPct = 0;
    var pos = null, trades = [], eqCurve = [], markers = [];
    var grossWin = 0, grossLoss = 0, wins = 0;
    var commRate = stState.comm / 100;

    for (i = 0; i < n; i++) {
      var b = bars[i], sg = sigs[i];
      if (sg !== 0 && (!pos || pos.dir !== sg)) {
        if (pos) {
          var pnl = (b.c - pos.entry) * pos.qty * pos.dir - (b.c * pos.qty * commRate);
          eq += pnl;
          if (pnl >= 0) { grossWin += pnl; wins++; } else { grossLoss += Math.abs(pnl); }
          trades.push({
            num: trades.length + 1, dir: pos.dir, entryI: pos.i, exitI: i,
            entryT: pos.t, exitT: b.t, entry: pos.entry, exit: b.c,
            pnl: pnl, pct: (pnl / (pos.entry * pos.qty)) * 100, cum: eq - cap
          });
        }
        var qty = (eq * 0.25) / b.c;
        eq -= b.c * qty * commRate;
        pos = { dir: sg, entry: b.c, qty: qty, i: i, t: b.t };
        markers.push({ i: i, dir: sg, p: b.c });
      }
      var mtm = eq + (pos ? (b.c - pos.entry) * pos.qty * pos.dir : 0);
      if (mtm > peak) peak = mtm;
      var dd = peak - mtm, ddp = peak > 0 ? (dd / peak) * 100 : 0;
      if (dd > maxDD) { maxDD = dd; maxDDPct = ddp; }
      eqCurve.push(mtm);
    }
    var wins = 0, losses = 0, maxWin = 0, maxLoss = 0;
    trades.forEach(function (t) {
      if (t.pnl >= 0) { wins++; if (t.pnl > maxWin) maxWin = t.pnl; }
      else { losses++; if (t.pnl < maxLoss) maxLoss = t.pnl; }
    });
    var net = eq - cap, netPct = (net / cap) * 100;
    var winRate = trades.length ? (wins / trades.length) * 100 : 0;
    var pf = grossLoss > 0 ? grossWin / grossLoss : (grossWin > 0 ? 99.9 : 0);
    var avg = trades.length ? net / trades.length : 0;
    var avgWin = wins ? grossWin / wins : 0, avgLoss = losses ? grossLoss / losses : 0;
    var bhPct = bars[0] && bars[0].c ? ((bars[n - 1].c / bars[0].c) - 1) * 100 : 0;
    return { net: net, netPct: netPct, grossWin: grossWin, grossLoss: grossLoss, wins: wins, losses: losses, maxWin: maxWin, maxLoss: maxLoss, avgWin: avgWin, avgLoss: avgLoss, bhPct: bhPct, trades: trades, winRate: winRate, pf: pf, maxDD: maxDD, maxDDPct: maxDDPct, avg: avg, eqCurve: eqCurve, markers: markers, cap: cap };
  }

  function drawEqCanvas(cvEq, res) {
    if (!cvEq || !res || !res.eqCurve.length) return;
    var rc = cvEq.getBoundingClientRect();
    var w = Math.max(200, Math.floor(rc.width)), h = Math.max(80, Math.floor(rc.height));
    var dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    cvEq.width = w * dpr0; cvEq.height = h * dpr0;
    var c = cvEq.getContext("2d");
    c.setTransform(dpr0, 0, 0, dpr0, 0, 0);
    var C0 = colors();
    c.fillStyle = C0.bg; c.fillRect(0, 0, w, h);
    var arr = res.eqCurve, lo = res.cap, hi = res.cap, i;
    for (i = 0; i < arr.length; i++) { if (arr[i] < lo) lo = arr[i]; if (arr[i] > hi) hi = arr[i]; }
    var pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
    var X = function (idx) { return (idx / Math.max(1, arr.length - 1)) * (w - 16) + 8; };
    var Y = function (v) { return h - 10 - ((v - lo) / (hi - lo)) * (h - 20); };
    var by = Y(res.cap);
    c.strokeStyle = C0.line; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, by); c.lineTo(w, by); c.stroke(); c.setLineDash([]);
    var col = res.net >= 0 ? C0.up : C0.down;
    c.beginPath();
    for (i = 0; i < arr.length; i++) { if (i === 0) c.moveTo(X(i), Y(arr[i])); else c.lineTo(X(i), Y(arr[i])); }
    c.strokeStyle = col; c.lineWidth = 1.8; c.stroke();
    c.lineTo(X(arr.length - 1), by); c.lineTo(X(0), by); c.closePath();
    c.globalAlpha = 0.14; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
  }

  function runStrategyAndRender() {
    var pane = $("#bd-strat"); if (!pane) return;
    stState.result = evalStrategy(stState.id);
    var res = stState.result, d = S.sym.dec;
    var hd = "<div class='bd-hd'>" +
      "<strong>Strategy Tester</strong>" +
      "<select id='stSel'>" + STRATS.map(function (s) { return "<option value='" + s.id + "'" + (s.id === stState.id ? " selected" : "") + ">" + s.name + "</option>"; }).join("") + "</select>" +
      "<label style='display:inline-flex;align-items:center;gap:5px;font-size:12px'><input type='checkbox' id='stSigChk'" + (stState.showSignals ? " checked" : "") + "> Sinyal di chart</label>" +
      "<div class='bd-tabs'><button type='button' data-stt='overview' aria-pressed='" + (stState.tab === "overview") + "'>Overview</button><button type='button' data-stt='perf' aria-pressed='" + (stState.tab === "perf") + "'>Performance Summary</button><button type='button' data-stt='trades' aria-pressed='" + (stState.tab === "trades") + "'>List of Trades (" + (res ? res.trades.length : 0) + ")</button></div>" +
      "<span class='spacer'></span><button type='button' class='btn ic' id='stClose' title='Tutup'>&times;</button></div>";
    var body = "";
    if (!res) {
      body = "<div class='bd-body'><p class='empty'>Data bar belum cukup untuk backtest.</p></div>";
    } else if (stState.tab === "overview") {
      body = "<div class='bd-body'><div class='st-kpis'>" +
        "<div class='st-kpi'><small>Net Profit</small><b class='" + (res.net >= 0 ? "up" : "down") + "'>" + (res.net >= 0 ? "+" : "") + fmt(res.net, 2) + " (" + (res.netPct >= 0 ? "+" : "") + res.netPct.toFixed(2) + "%)</b></div>" +
        "<div class='st-kpi'><small>Total Closed Trades</small><b>" + res.trades.length + "</b></div>" +
        "<div class='st-kpi'><small>Percent Profitable</small><b>" + res.winRate.toFixed(1) + "%</b></div>" +
        "<div class='st-kpi'><small>Profit Factor</small><b>" + res.pf.toFixed(2) + "</b></div>" +
        "<div class='st-kpi'><small>Max Drawdown</small><b class='down'>-" + fmt(res.maxDD, 2) + " (-" + res.maxDDPct.toFixed(2) + "%)</b></div>" +
        "<div class='st-kpi'><small>Avg Trade</small><b class='" + (res.avg >= 0 ? "up" : "down") + "'>" + (res.avg >= 0 ? "+" : "") + fmt(res.avg, 2) + "</b></div>" +
        "</div><canvas class='st-eq' id='stEqCv'></canvas></div>";
    } else if (stState.tab === "perf") {
      var ratioWL = res.avgLoss > 0 ? (res.avgWin / res.avgLoss).toFixed(2) : "—";
      var rowsP = [
        ["Net Profit", (res.net >= 0 ? "+" : "") + fmt(res.net, 2) + " (" + res.netPct.toFixed(2) + "%)", res.net >= 0 ? "up" : "down"],
        ["Gross Profit", "+" + fmt(res.grossWin, 2), "up"],
        ["Gross Loss", "-" + fmt(res.grossLoss, 2), "down"],
        ["Buy & Hold Return", (res.bhPct >= 0 ? "+" : "") + res.bhPct.toFixed(2) + "%", res.bhPct >= 0 ? "up" : "down"],
        ["Max Equity Drawdown", "-" + fmt(res.maxDD, 2) + " (-" + res.maxDDPct.toFixed(2) + "%)", "down"],
        ["Profit Factor", res.pf.toFixed(2), ""],
        ["Total Closed Trades", String(res.trades.length), ""],
        ["Winning / Losing Trades", res.wins + " / " + res.losses, ""],
        ["Percent Profitable", res.winRate.toFixed(2) + "%", ""],
        ["Avg Winning / Losing Trade", "+" + fmt(res.avgWin, 2) + " / -" + fmt(res.avgLoss, 2), ""],
        ["Ratio Avg Win / Avg Loss", ratioWL, ""],
        ["Largest Winning / Losing Trade", "+" + fmt(res.maxWin, 2) + " / " + fmt(res.maxLoss, 2), ""]
      ];
      body = "<div class='bd-body'><table class='tv-tbl'><thead><tr><th>Metric</th><th class='r'>All</th></tr></thead><tbody>" +
        rowsP.map(function (rw) { return "<tr><td style='font-family:var(--font-body)'>" + rw[0] + "</td><td class='r " + rw[2] + "'>" + rw[1] + "</td></tr>"; }).join("") +
        "</tbody></table></div>";
    } else {
      body = "<div class='bd-body'><table class='tv-tbl'><thead><tr><th>#</th><th>Type</th><th>Entry Time</th><th>Exit Time</th><th class='r'>Entry</th><th class='r'>Exit</th><th class='r'>P&amp;L</th><th class='r'>Cum. P&amp;L</th></tr></thead><tbody>" +
        (res.trades.slice().reverse().map(function (t) {
          return "<tr><td>" + t.num + "</td><td class='" + (t.dir > 0 ? "up" : "down") + "'>" + (t.dir > 0 ? "Long" : "Short") + "</td><td>" + fullTime(t.entryT) + "</td><td>" + fullTime(t.exitT) + "</td><td class='r'>" + fmt(t.entry, d) + "</td><td class='r'>" + fmt(t.exit, d) + "</td><td class='r " + (t.pnl >= 0 ? "up" : "down") + "'>" + (t.pnl >= 0 ? "+" : "") + fmt(t.pnl, 2) + " (" + t.pct.toFixed(2) + "%)</td><td class='r " + (t.cum >= 0 ? "up" : "down") + "'>" + (t.cum >= 0 ? "+" : "") + fmt(t.cum, 2) + "</td></tr>";
        }).join("") || "<tr><td colspan='8' class='empty'>Belum ada transaksi backtest pada rentang ini.</td></tr>") + "</tbody></table></div>";
    }
    pane.innerHTML = hd + body;
    $("#stSel", pane).addEventListener("change", function () { stState.id = this.value; runStrategyAndRender(); draw(); });
    $("#stSigChk", pane).addEventListener("change", function () { stState.showSignals = this.checked; draw(); });
    $("#stClose", pane).addEventListener("click", closeBottomDrawer);
    $$("[data-stt]", pane).forEach(function (b) { b.addEventListener("click", function () { stState.tab = b.dataset.stt; runStrategyAndRender(); }); });
    if (stState.tab === "overview" && res) setTimeout(function () { drawEqCanvas($("#stEqCv", pane), res); }, 0);
  }

  window.drawStrategyMarkers = function (C) {
    if (!stState.showSignals || !stState.result || !stState.result.markers) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, G.pw, G.mainH); ctx.clip();
    ctx.font = "700 10px " + css("--font-body"); ctx.textAlign = "center";
    stState.result.markers.forEach(function (m) {
      if (m.i < G.iL || m.i > G.iR || !bars[m.i]) return;
      var x = G.X(m.i), b = bars[m.i];
      if (m.dir > 0) {
        var y = Math.min(G.mainH - 14, G.Yp(b.l) + 14);
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fill();
        ctx.fillText("L", x, y + 10);
      } else {
        var y2 = Math.max(T + 14, G.Yp(b.h) - 14);
        ctx.fillStyle = C.down;
        ctx.beginPath(); ctx.moveTo(x, y2 + 8); ctx.lineTo(x - 5, y2); ctx.lineTo(x + 5, y2); ctx.closePath(); ctx.fill();
        ctx.fillText("S", x, y2 - 4);
      }
    });
    ctx.restore();
  };

  /* ---------- 2. Enhanced Paper Trading (Limit / Stop / TP / SL / History) ---------- */
  var tpTab = "pos";
  function placePendingOrder(side, kind, price, qty, tp, sl) {
    qty = qty || parseFloat($("#qty").value) || S.sym.lot;
    if (!(qty > 0) || !(price > 0)) { toast("Masukkan jumlah dan harga yang valid."); return; }
    S.acc.orders.push({
      id: "o" + Date.now().toString(36), sym: S.sym.id, side: side, kind: kind,
      price: price, qty: qty, tp: tp > 0 ? tp : null, sl: sl > 0 ? sl : null, t: Math.floor(Date.now() / 1000)
    });
    save(); draw(); renderBottomTrade();
    toast((side === "buy" ? "Buy " : "Sell ") + kind.toUpperCase() + " " + qty + " " + S.sym.label + " @ " + fmt(price, S.sym.dec));
  }
  window.placePendingOrder = placePendingOrder;

  /* Wrap closePos to log into Trade History */
  var origClosePos = closePos;
  closePos = function (id) {
    var ps = S.acc.pos[id], s = N_(id);
    if (ps && s) {
      var px = (id === S.sym.id ? curPrice() : live[id]) * (ps.q > 0 ? 1 - SPREAD : 1 + SPREAD);
      var pnl = (px - ps.avg) * ps.q;
      S.acc.hist.push({ sym: id, side: ps.q > 0 ? "Long" : "Short", qty: Math.abs(ps.q), entry: ps.avg, exit: px, pnl: pnl, t: Math.floor(Date.now() / 1000) });
    }
    origClosePos(id);
    renderBottomTrade();
  };

  /* Check pending Limit/Stop orders & TP/SL on tick */
  function checkOrdersAndTPSL() {
    var changed = false;
    if (S.acc.orders && S.acc.orders.length) {
      S.acc.orders = S.acc.orders.filter(function (o) {
        var p = o.sym === S.sym.id ? curPrice() : live[o.sym];
        if (!isFinite(p)) return true;
        var hit = (o.kind === "limit" && ((o.side === "buy" && p <= o.price) || (o.side === "sell" && p >= o.price))) ||
                  (o.kind === "stop" && ((o.side === "buy" && p >= o.price) || (o.side === "sell" && p <= o.price)));
        if (!hit) return true;
        var s = N_(o.sym); if (!s) return false;
        var sq = o.side === "buy" ? o.qty : -o.qty;
        var pos = S.acc.pos[o.sym] || { q: 0, avg: 0 }, nq = pos.q + sq;
        S.acc.pos[o.sym] = { q: nq, avg: o.price, tp: o.tp, sl: o.sl };
        toast("Order terisi: " + o.side.toUpperCase() + " " + o.qty + " " + s.label + " @ " + fmt(o.price, s.dec));
        changed = true; return false;
      });
    }
    Object.keys(S.acc.pos).forEach(function (id) {
      var ps = S.acc.pos[id]; if (!ps || (!ps.tp && !ps.sl)) return;
      var p = id === S.sym.id ? curPrice() : live[id]; if (!isFinite(p)) return;
      var hitTP = ps.tp && ((ps.q > 0 && p >= ps.tp) || (ps.q < 0 && p <= ps.tp));
      var hitSL = ps.sl && ((ps.q > 0 && p <= ps.sl) || (ps.q < 0 && p >= ps.sl));
      if (hitTP || hitSL) {
        toast((hitTP ? "Take Profit" : "Stop Loss") + " terpicu pada " + N_(id).label);
        closePos(id); changed = true;
      }
    });
    if (changed) { renderTrade(); renderBottomTrade(); draw(); save(); }
  }
  setInterval(function () { if (!document.hidden) checkOrdersAndTPSL(); }, 1500);

  window.drawPendingOrders = function (C) {
    if (S.sty.tPos === false) return;
    ctx.save();
    ctx.font = "600 10.5px " + css("--font-mono");
    /* Pending Limit/Stop lines */
    (S.acc.orders || []).forEach(function (o) {
      if (o.sym !== S.sym.id) return;
      var y = G.Yp(o.price); if (!(y > T && y < G.mainH)) return;
      var col = o.side === "buy" ? C.acc : C.down;
      ctx.setLineDash([4, 4]); ctx.strokeStyle = col;
      ctx.beginPath(); ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(G.pw, Math.round(y) + 0.5); ctx.stroke();
      ctx.setLineDash([]);
      var txt = o.side.toUpperCase() + " " + o.kind.toUpperCase() + " " + o.qty;
      var w = ctx.measureText(txt).width + 12;
      ctx.fillStyle = col; ctx.fillRect(10, y - 9, w, 18);
      ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(txt, 16, y + 0.5);
      G.tags.push({ y: y, text: fmt(o.price, S.sym.dec), bg: col, fg: "#fff" });
    });
    /* Active position TP / SL lines */
    var ps = S.acc.pos[S.sym.id];
    if (ps) {
      [["tp", "TP", C.up], ["sl", "SL", C.down]].forEach(function (it) {
        var pv = ps[it[0]]; if (!pv) return;
        var y = G.Yp(pv); if (!(y > T && y < G.mainH)) return;
        ctx.setLineDash([2, 3]); ctx.strokeStyle = it[2];
        ctx.beginPath(); ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(G.pw, Math.round(y) + 0.5); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = it[2]; ctx.fillRect(10, y - 9, 34, 18);
        ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(it[1], 17, y + 0.5);
        G.tags.push({ y: y, text: fmt(pv, S.sym.dec), bg: it[2], fg: "#fff" });
      });
    }
    ctx.restore();
  };

  function renderBottomTrade() {
    var pane = $("#bd-trade"); if (!pane || pane.hidden) return;
    var p = curPrice(), un = 0, posKeys = Object.keys(S.acc.pos);
    posKeys.forEach(function (id) { var ps = S.acc.pos[id], pr = id === S.sym.id ? p : live[id]; un += (pr - ps.avg) * ps.q; });
    var bal = 100000 + S.acc.real, eq = bal + un;
    var hd = "<div class='bd-hd'>" +
      "<strong>Paper Trading</strong>" +
      "<div class='bd-tabs'>" +
      "<button type='button' data-tpt='pos' aria-pressed='" + (tpTab === "pos") + "'>Positions (" + posKeys.length + ")</button>" +
      "<button type='button' data-tpt='ord' aria-pressed='" + (tpTab === "ord") + "'>Orders (" + (S.acc.orders || []).length + ")</button>" +
      "<button type='button' data-tpt='hist' aria-pressed='" + (tpTab === "hist") + "'>History (" + (S.acc.hist || []).length + ")</button>" +
      "</div><span class='spacer'></span>" +
      "<div class='tp-bar'><span>Balance<b>" + fmt(bal, 2) + "</b></span><span>Equity<b>" + fmt(eq, 2) + "</b></span><span>Open P&amp;L<b class='" + (un >= 0 ? "up" : "down") + "'>" + (un >= 0 ? "+" : "") + fmt(un, 2) + "</b></span></div>" +
      "<button type='button' class='btn' id='tpReset' style='height:24px;border:1px solid var(--line);font-size:11px'>Reset Akun</button>" +
      "<button type='button' class='btn ic' id='tpClose' title='Tutup'>&times;</button></div>";

    var orderRow = "<div class='tp-order-row'>" +
      "<select id='tpKind'><option value='market'>Market</option><option value='limit'>Limit</option><option value='stop'>Stop</option></select>" +
      "<input id='tpQty' type='number' step='any' placeholder='Qty' value='" + S.sym.lot + "'>" +
      "<input id='tpPx' type='number' step='any' placeholder='Harga' value='" + fmt(p, S.sym.dec) + "'>" +
      "<input id='tpTp' type='number' step='any' placeholder='Take Profit'>" +
      "<input id='tpSl' type='number' step='any' placeholder='Stop Loss'>" +
      "<button type='button' class='btn' id='tpBuyBtn' style='background:var(--accent);color:#fff;height:28px'>Buy " + esc(S.sym.label) + "</button>" +
      "<button type='button' class='btn' id='tpSellBtn' style='background:var(--down);color:#fff;height:28px'>Sell " + esc(S.sym.label) + "</button></div>";

    var tbl = "";
    if (tpTab === "pos") {
      tbl = "<table class='tv-tbl'><thead><tr><th>Symbol</th><th>Side</th><th class='r'>Qty</th><th class='r'>Avg Price</th><th class='r'>Last</th><th class='r'>TP / SL</th><th class='r'>Unrealized P&amp;L</th><th></th></tr></thead><tbody>" +
        (posKeys.map(function (id) {
          var ps = S.acc.pos[id], sy = N_(id), pr = id === S.sym.id ? p : live[id], pnl = (pr - ps.avg) * ps.q;
          return "<tr><td><b>" + sy.label + "</b></td><td class='" + (ps.q > 0 ? "up" : "down") + "'>" + (ps.q > 0 ? "Long" : "Short") + "</td><td class='r'>" + Math.abs(ps.q) + "</td><td class='r'>" + fmt(ps.avg, sy.dec) + "</td><td class='r'>" + fmt(pr, sy.dec) + "</td><td class='r'>" + (ps.tp ? fmt(ps.tp, sy.dec) : "-") + " / " + (ps.sl ? fmt(ps.sl, sy.dec) : "-") + "</td><td class='r " + (pnl >= 0 ? "up" : "down") + "'>" + (pnl >= 0 ? "+" : "") + fmt(pnl, 2) + "</td><td class='r'><button type='button' class='btn' data-cpos='" + id + "' style='height:22px;border:1px solid var(--line);font-size:11px'>Close</button></td></tr>";
        }).join("") || "<tr><td colspan='8' class='empty'>Tidak ada posisi terbuka.</td></tr>") + "</tbody></table>";
    } else if (tpTab === "ord") {
      tbl = "<table class='tv-tbl'><thead><tr><th>Symbol</th><th>Side</th><th>Type</th><th class='r'>Qty</th><th class='r'>Order Price</th><th class='r'>TP / SL</th><th></th></tr></thead><tbody>" +
        ((S.acc.orders || []).map(function (o) {
          var sy = N_(o.sym); if (!sy) return "";
          return "<tr><td><b>" + sy.label + "</b></td><td class='" + (o.side === "buy" ? "up" : "down") + "'>" + o.side.toUpperCase() + "</td><td>" + o.kind.toUpperCase() + "</td><td class='r'>" + o.qty + "</td><td class='r'>" + fmt(o.price, sy.dec) + "</td><td class='r'>" + (o.tp ? fmt(o.tp, sy.dec) : "-") + " / " + (o.sl ? fmt(o.sl, sy.dec) : "-") + "</td><td class='r'><button type='button' class='btn' data-cord='" + o.id + "' style='height:22px;border:1px solid var(--line);font-size:11px'>Cancel</button></td></tr>";
        }).join("") || "<tr><td colspan='7' class='empty'>Tidak ada pending order.</td></tr>") + "</tbody></table>";
    } else {
      tbl = "<table class='tv-tbl'><thead><tr><th>Time</th><th>Symbol</th><th>Side</th><th class='r'>Qty</th><th class='r'>Entry</th><th class='r'>Exit</th><th class='r'>Realized P&amp;L</th></tr></thead><tbody>" +
        ((S.acc.hist || []).slice().reverse().map(function (h) {
          var sy = N_(h.sym); if (!sy) return "";
          return "<tr><td>" + fullTime(h.t) + "</td><td><b>" + sy.label + "</b></td><td class='" + (h.side === "Long" ? "up" : "down") + "'>" + h.side + "</td><td class='r'>" + h.qty + "</td><td class='r'>" + fmt(h.entry, sy.dec) + "</td><td class='r'>" + fmt(h.exit, sy.dec) + "</td><td class='r " + (h.pnl >= 0 ? "up" : "down") + "'>" + (h.pnl >= 0 ? "+" : "") + fmt(h.pnl, 2) + "</td></tr>";
        }).join("") || "<tr><td colspan='7' class='empty'>Belum ada riwayat transaksi.</td></tr>") + "</tbody></table>";
    }
    pane.innerHTML = hd + "<div class='bd-body'>" + orderRow + "<div id='tpTblWrap'>" + tbl + "</div></div>";
    $("#tpClose", pane).addEventListener("click", closeBottomDrawer);
    $("#tpReset", pane).addEventListener("click", function () {
      S.acc = { real: 0, pos: {}, orders: [], hist: [] };
      renderTrade(); renderBottomTrade(); draw(); save(); toast("Akun Paper Trading direset ke $100,000.");
    });
    $$("[data-tpt]", pane).forEach(function (b) { b.addEventListener("click", function () { tpTab = b.dataset.tpt; renderBottomTrade(); }); });
    function submitOrder(side) {
      var kind = $("#tpKind", pane).value, qty = parseFloat($("#tpQty", pane).value), px = parseFloat($("#tpPx", pane).value);
      var tp = parseFloat($("#tpTp", pane).value), sl = parseFloat($("#tpSl", pane).value);
      if (kind === "market") {
        $("#qty").value = qty; trade(side);
        if (S.acc.pos[S.sym.id]) { if (tp > 0) S.acc.pos[S.sym.id].tp = tp; if (sl > 0) S.acc.pos[S.sym.id].sl = sl; save(); draw(); }
        renderBottomTrade();
      } else {
        placePendingOrder(side, kind, px, qty, tp, sl);
      }
    }
    $("#tpBuyBtn", pane).addEventListener("click", function () { submitOrder("buy"); });
    $("#tpSellBtn", pane).addEventListener("click", function () { submitOrder("sell"); });
    $("#tpTblWrap", pane).addEventListener("click", function (e) {
      var cb = e.target.closest("[data-cpos]"); if (cb) { closePos(cb.dataset.cpos); return; }
      var co = e.target.closest("[data-cord]"); if (co) {
        S.acc.orders = S.acc.orders.filter(function (o) { return o.id !== co.dataset.cord; });
        save(); draw(); renderBottomTrade(); toast("Pending order dibatalkan.");
      }
    });
  }
  function updateBottomTradeLive() {
    var pane = $("#bd-trade"); if (!pane || pane.hidden) return;
    var bar = $(".tp-bar", pane), wrap0 = $("#tpTblWrap", pane);
    if (!bar || !wrap0) return;
    var p = curPrice(), un = 0, posKeys = Object.keys(S.acc.pos);
    posKeys.forEach(function (id) { var ps = S.acc.pos[id], pr = id === S.sym.id ? p : live[id]; un += (pr - ps.avg) * ps.q; });
    var bal = 100000 + S.acc.real, eq = bal + un;
    bar.innerHTML = "<span>Balance<b>" + fmt(bal, 2) + "</b></span><span>Equity<b>" + fmt(eq, 2) + "</b></span><span>Open P&amp;L<b class='" + (un >= 0 ? "up" : "down") + "'>" + (un >= 0 ? "+" : "") + fmt(un, 2) + "</b></span>";
    if (tpTab === "pos") {
      wrap0.innerHTML = "<table class='tv-tbl'><thead><tr><th>Symbol</th><th>Side</th><th class='r'>Qty</th><th class='r'>Avg Price</th><th class='r'>Last</th><th class='r'>TP / SL</th><th class='r'>Unrealized P&amp;L</th><th></th></tr></thead><tbody>" +
        (posKeys.map(function (id) {
          var ps = S.acc.pos[id], sy = N_(id), pr = id === S.sym.id ? p : live[id], pnl = (pr - ps.avg) * ps.q;
          return "<tr><td><b>" + sy.label + "</b></td><td class='" + (ps.q > 0 ? "up" : "down") + "'>" + (ps.q > 0 ? "Long" : "Short") + "</td><td class='r'>" + Math.abs(ps.q) + "</td><td class='r'>" + fmt(ps.avg, sy.dec) + "</td><td class='r'>" + fmt(pr, sy.dec) + "</td><td class='r'>" + (ps.tp ? fmt(ps.tp, sy.dec) : "-") + " / " + (ps.sl ? fmt(ps.sl, sy.dec) : "-") + "</td><td class='r " + (pnl >= 0 ? "up" : "down") + "'>" + (pnl >= 0 ? "+" : "") + fmt(pnl, 2) + "</td><td class='r'><button type='button' class='btn' data-cpos='" + id + "' style='height:22px;border:1px solid var(--line);font-size:11px'>Close</button></td></tr>";
        }).join("") || "<tr><td colspan='8' class='empty'>Tidak ada posisi terbuka.</td></tr>") + "</tbody></table>";
    }
  }
  window.renderBottomTrade = renderBottomTrade;
  setInterval(function () { if (!document.hidden && bdMode === "trade") updateBottomTradeLive(); }, 2000);
})();
