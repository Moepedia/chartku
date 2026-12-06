/* 17-tv-panels-pro: DOM Order Book Ladder, News Feed, Trade Journal Notes, Enhanced Object Tree */
(function () {
  /* Extend TABT and selectTab to support dom, news, notes */
  TABT.dom = "Depth of Market (DOM)";
  TABT.news = "Berita Pasar";
  TABT.notes = "Catatan & Jurnal";
  var ALL_TABS = ["watch", "alerts", "trade", "info", "objs", "data", "screen", "events", "dom", "news", "notes"];
  var prevSelectTab = selectTab;
  selectTab = function (t) {
    S.tab = t;
    ALL_TABS.forEach(function (k) { var el = $("#p-" + k); if (el) el.hidden = k !== t; });
    var st2 = $("#sideTitle"); if (st2) st2.textContent = TABT[t] || t;
    var sd = $("#side"); if (sd) sd.classList.toggle("is-watch", t === "watch");
    syncPanel();
    if (t === "objs") renderProObjs();
    if (t === "events") renderEvents();
    if (t === "screen") renderScreener();
    if (t === "data") renderDataWindow(bars.length - 1);
    if (t === "dom") renderDOM();
    if (t === "news") renderNews();
    if (t === "notes") renderNotes();
  };

  /* ---------- 1. DOM (Depth of Market / Order Book) ---------- */
  function renderDOM() {
    var el = $("#domBody"); if (!el || S.tab !== "dom") return;
    $("#domSym").textContent = S.sym.id;
    var p = curPrice(); if (!isFinite(p) || p <= 0) return;
    var d = S.sym.dec, step = Math.pow(10, -Math.min(d, 2)) * (p > 1000 ? 0.5 : p > 50 ? 0.1 : 0.01);
    if (step <= 0) step = p * 0.0002;
    var r = rng(hash(S.sym.id + Math.floor(Date.now() / 3000)));
    var rows = [], i;
    for (i = 6; i >= -6; i--) {
      var px = p + i * step, isAsk = i > 0, isMid = i === 0;
      var sz = isMid ? 0 : Math.round((5 + r() * 95) * (Math.abs(i) === 1 ? 0.7 : 1.1));
      rows.push({ px: px, isAsk: isAsk, isMid: isMid, sz: sz });
    }
    var h = "<div class='dom-wrap'><div class='dom-hdr'><span>Bid Size</span><span style='text-align:center'>Harga</span><span style='text-align:right'>Ask Size</span></div>";
    rows.forEach(function (rw) {
      var pct = Math.min(100, rw.sz);
      h += "<div class='dom-row" + (rw.isMid ? " mid" : "") + "'>" +
        "<div class='dom-cell bid' data-dom='buy' data-px='" + rw.px + "' title='Klik untuk Buy Limit @ " + fmt(rw.px, d) + "'>" + (!rw.isAsk && !rw.isMid ? "<span class='dom-bar' style='width:" + pct + "%'></span>" + rw.sz : "") + "</div>" +
        "<div class='dom-px'>" + fmt(rw.px, d) + "</div>" +
        "<div class='dom-cell ask' data-dom='sell' data-px='" + rw.px + "' title='Klik untuk Sell Limit @ " + fmt(rw.px, d) + "'>" + (rw.isAsk ? "<span class='dom-bar' style='width:" + pct + "%'></span>" + rw.sz : "") + "</div>" +
        "</div>";
    });
    h += "<small style='display:block;color:var(--muted);padding-top:8px;font-size:11px'>Klik sisi Bid untuk pasang <b>Buy Limit</b> atau sisi Ask untuk <b>Sell Limit</b>.</small></div>";
    el.innerHTML = h;
  }
  if ($("#domBody")) {
    $("#domBody").addEventListener("click", function (e) {
      var c = e.target.closest("[data-dom]"); if (!c) return;
      var px = parseFloat(c.dataset.px);
      if (isFinite(px) && window.placePendingOrder) window.placePendingOrder(c.dataset.dom, "limit", px);
    });
  }
  setInterval(function () { if (!document.hidden && S.tab === "dom") renderDOM(); }, 2500);

  /* ---------- 2. Market News & Headlines ---------- */
  var NEWS_POOL = {
    Metals: [
      ["Reuters", "Harga emas spot menguat di tengah ekspektasi penurunan suku bunga acuan global"],
      ["FXStreet", "XAU/USD mempertahankan momentum di atas level support teknikal utama"],
      ["Bloomberg", "Permintaan bank sentral terhadap cadangan emas fisik mencatat rekor kuartalan"],
      ["TradingView News", "Analisis rasio Emas/Perak: volatilitas logam mulia meningkat menjelang rilis CPI"]
    ],
    Forex: [
      ["FXStreet", "Indeks Dolar AS (DXY) berkonsolidasi menjelang pidato pejabat bank sentral"],
      ["Reuters", "Pasangan mata uang mayor bergerak dalam rentang ketat menanti data tenaga kerja"],
      ["Bloomberg", "Arus modal institusional memicu fluktuasi likuiditas pada sesi London dan New York"],
      ["TradingView News", "Prospek teknikal mingguan untuk EUR/USD, GBP/USD, dan USD/JPY"]
    ],
    Crypto: [
      ["CoinDesk", "Arus masuk ETF kripto spot kembali positif sepanjang sesi perdagangan pekan ini"],
      ["TradingView News", "Volume derivatif Bitcoin dan altcoin utama melonjak di bursa global"],
      ["Reuters", "Likuiditas pasar aset digital meningkat seiring adopsi institusional"],
      ["Bloomberg", "Analisis on-chain menunjukkan akumulasi jangka panjang pada level support kunci"]
    ],
    Stocks: [
      ["Bloomberg", "Saham teknologi berkapitalisasi besar memimpin penguatan indeks Wall Street"],
      ["Reuters", "Laporan laba kuartalan emiten melampaui konsensus analis pasar"],
      ["TradingView News", "Rotasi sektor berlanjut menjelang musim rilis laporan keuangan berikutnya"],
      ["CNBC", "Imbal hasil obligasi AS memengaruhi valuasi saham pertumbuhan pekan ini"]
    ]
  };
  function renderNews() {
    var ul = $("#newsList"); if (!ul || S.tab !== "news") return;
    $("#newsSym").textContent = S.sym.id;
    var list = NEWS_POOL[S.sym.cat] || NEWS_POOL.Metals;
    var mins = [8, 27, 54, 118];
    ul.innerHTML = list.map(function (n, i) {
      return "<li class='news-item'><div class='nm-meta'><span>" + n[0] + "</span><span>" + mins[i] + " menit lalu</span></div><div class='nm-ttl'>" + n[1] + "</div></li>";
    }).join("");
  }

  /* ---------- 3. Trade Journal & Notes ---------- */
  var NOTEK = "aurum.notes";
  function notesGet() { try { return JSON.parse(localStorage.getItem(NOTEK) || "{}") || {}; } catch (e) { return {}; } }
  function notesSet(o) { try { localStorage.setItem(NOTEK, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function renderNotes() {
    var el = $("#notesBody"); if (!el || S.tab !== "notes") return;
    $("#notesSym").textContent = S.sym.id;
    var all = notesGet(), arr = all[S.sym.id] || [];
    el.innerHTML =
      "<textarea id='noteInp' rows='3' placeholder='Tulis rencana trading, level kunci, atau evaluasi untuk " + esc(S.sym.id) + "...' style='width:100%;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:8px;font-size:12.5px;resize:vertical'></textarea>" +
      "<div style='display:flex;justify-content:flex-end;margin-top:6px'><button type='button' class='btn' id='noteAdd' style='background:var(--accent);color:#fff;height:28px'>Simpan Catatan</button></div>" +
      (arr.slice().reverse().map(function (nt, idx) {
        var realIdx = arr.length - 1 - idx;
        return "<div class='note-card'><small><span>" + esc(nt.t) + " &middot; @" + esc(nt.px) + "</span><button type='button' data-ndel='" + realIdx + "' style='border:0;background:transparent;color:var(--muted)'>&times;</button></small><div>" + esc(nt.txt) + "</div></div>";
      }).join("") || "<p class='empty' style='padding:10px 0'>Belum ada catatan untuk simbol ini.</p>");
    $("#noteAdd", el).addEventListener("click", function () {
      var v = ($("#noteInp", el).value || "").trim(); if (!v) return;
      var o = notesGet(); o[S.sym.id] = o[S.sym.id] || [];
      o[S.sym.id].push({ t: new Date().toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" }), px: fmt(curPrice(), S.sym.dec), txt: v });
      notesSet(o); renderNotes(); toast("Catatan tersimpan.");
    });
    $$("[data-ndel]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var o = notesGet(); if (o[S.sym.id]) { o[S.sym.id].splice(+b.dataset.ndel, 1); notesSet(o); renderNotes(); }
      });
    });
  }

  /* ---------- 4. Enhanced Object Tree (Indicators + Drawings) ---------- */
  function renderProObjs() {
    if (S.tab !== "objs") return;
    $("#objSym").textContent = S.sym.label;
    var h = "";
    /* Active built-in indicators */
    XBUILT.forEach(function (x) {
      if (!S.ind[x[0]]) return;
      h += "<li><span><b>" + esc(x[1]) + "</b> <span class='dim'>Indikator</span></span><span><button type='button' data-oi-eye='" + x[0] + "' title='Sembunyikan/Tampilkan'>" + (S.ihide[x[0]] ? "&#9676;" : "&#9673;") + "</button><button type='button' data-oi-rm='" + x[0] + "' title='Hapus'>&times;</button></span></li>";
    });
    /* Active extra indicators */
    S.xi.forEach(function (x) {
      h += "<li><span><b>" + esc(xTitle(x)) + "</b> <span class='dim'>Indikator</span></span><span><button type='button' data-ox-rm='" + x.u + "' title='Hapus'>&times;</button></span></li>";
    });
    /* Drawings */
    var dl = S.drawings[S.sym.id] || [];
    dl.forEach(function (d) {
      h += "<li><span><button type='button' class='btn' data-sel='" + d.id + "' aria-pressed='" + (S.sel === d.id) + "'>" + esc(TN[d.type] || DN[d.type] || d.type) + (d.lock ? " &#128274;" : "") + "</button></span><button type='button' class='btn' data-rm='" + d.id + "' aria-label='Delete'>&times;</button></li>";
    });
    $("#objList").innerHTML = h || "<li class='empty'>Belum ada indikator atau gambar aktif pada simbol ini.</li>";
  }
  var origRenderObjs = renderObjs;
  renderObjs = renderProObjs;
  $("#objList").addEventListener("click", function (e) {
    var b = e.target.closest("[data-oi-eye]");
    if (b) { S.ihide[b.dataset.oiEye] = !S.ihide[b.dataset.oiEye]; legendHtml = null; draw(); save(); renderProObjs(); return; }
    var r = e.target.closest("[data-oi-rm]");
    if (r) { S.ind[r.dataset.oiRm] = false; legendHtml = null; syncUI(); draw(); save(); renderProObjs(); return; }
    var xr = e.target.closest("[data-ox-rm]");
    if (xr) { xRemove(+xr.dataset.oxRm); renderProObjs(); return; }
  });
})();
