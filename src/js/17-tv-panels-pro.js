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

  /* ---------- 1. REAL-TIME DOM (Depth of Market / L2 Order Book via Binance WS / Coinbase REST) ---------- */
  var domWs = null, domWsSym = "", domData = null;
  function closeDomWs() {
    if (domWs) { try { domWs.close(); } catch (e) {} domWs = null; domWsSym = ""; }
  }
  function paintDomLadder(bids, asks, srcName) {
    var el = $("#domBody"); if (!el || S.tab !== "dom") return;
    $("#domSym").textContent = S.sym.id;
    var d = S.sym.dec;
    var topAsks = asks.slice(0, 7).reverse();
    var topBids = bids.slice(0, 7);
    var maxSz = 1e-9;
    topAsks.concat(topBids).forEach(function (r) { if (r[1] > maxSz) maxSz = r[1]; });
    var h = "<div class='dom-wrap'><div style='display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);padding:0 4px 6px'><span>Live L2 Order Book</span><span style='color:var(--up)'>\u25CF " + esc(srcName) + "</span></div>" +
      "<div class='dom-hdr'><span>Bid Size</span><span style='text-align:center'>Harga</span><span style='text-align:right'>Ask Size</span></div>";
    topAsks.forEach(function (a) {
      var pct = Math.min(100, (a[1] / maxSz) * 100);
      h += "<div class='dom-row'><div class='dom-cell bid' data-dom='buy' data-px='" + a[0] + "'></div><div class='dom-px down'>" + fmt(a[0], d) + "</div><div class='dom-cell ask' data-dom='sell' data-px='" + a[0] + "' title='Sell Limit @ " + fmt(a[0], d) + "'><span class='dom-bar' style='width:" + pct.toFixed(1) + "%'></span>" + (a[1] < 10 ? a[1].toFixed(3) : fmt(a[1], 1)) + "</div></div>";
    });
    if (topAsks.length && topBids.length) {
      var spr = topAsks[topAsks.length - 1][0] - topBids[0][0];
      h += "<div class='dom-row mid'><div class='dom-cell' style='font-size:10.5px;color:var(--muted)'>Spread</div><div class='dom-px'>" + fmt(Math.max(0, spr), d) + "</div><div class='dom-cell'></div></div>";
    }
    topBids.forEach(function (b) {
      var pct = Math.min(100, (b[1] / maxSz) * 100);
      h += "<div class='dom-row'><div class='dom-cell bid' data-dom='buy' data-px='" + b[0] + "' title='Buy Limit @ " + fmt(b[0], d) + "'><span class='dom-bar' style='width:" + pct.toFixed(1) + "%'></span>" + (b[1] < 10 ? b[1].toFixed(3) : fmt(b[1], 1)) + "</div><div class='dom-px up'>" + fmt(b[0], d) + "</div><div class='dom-cell ask' data-dom='sell' data-px='" + b[0] + "'></div></div>";
    });
    h += "<small style='display:block;color:var(--muted);padding-top:8px;font-size:11px'>Data L2 live. Klik Bid untuk <b>Buy Limit</b> atau Ask untuk <b>Sell Limit</b>.</small></div>";
    el.innerHTML = h;
  }
  function renderDOM() {
    var el = $("#domBody"); if (!el || S.tab !== "dom") { closeDomWs(); return; }
    $("#domSym").textContent = S.sym.id;
    if (S.sym.b) {
      var bSym = S.sym.b.toLowerCase();
      if (domWsSym !== bSym) {
        closeDomWs(); domWsSym = bSym;
        el.innerHTML = "<div class='empty'>Menghubungkan Order Book live Binance (" + esc(S.sym.b) + ")...</div>";
        fetch("https://api.binance.com/api/v3/depth?symbol=" + S.sym.b + "&limit=10").then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.bids && j.asks && S.sym.b && S.sym.b.toLowerCase() === bSym) {
            paintDomLadder(j.bids.map(function (x) { return [+x[0], +x[1]]; }), j.asks.map(function (x) { return [+x[0], +x[1]]; }), "Binance L2");
          }
        }).catch(function () {});
        try {
          domWs = new WebSocket("wss://stream.binance.com:9443/ws/" + bSym + "@depth10@100ms");
          domWs.onmessage = function (ev) {
            if (S.tab !== "dom") { closeDomWs(); return; }
            try {
              var d0 = JSON.parse(ev.data);
              if (d0 && d0.bids && d0.asks) {
                paintDomLadder(d0.bids.map(function (x) { return [+x[0], +x[1]]; }), d0.asks.map(function (x) { return [+x[0], +x[1]]; }), "Binance WS 100ms");
              }
            } catch (er) {}
          };
        } catch (er) {}
      }
      return;
    }
    closeDomWs();
    var p = curPrice(), d = S.sym.dec;
    if (!isFinite(p) || p <= 0) { el.innerHTML = "<div class='empty'>Menunggu kuotasi live...</div>"; return; }
    var bid = p * (1 - SPREAD), ask = p * (1 + SPREAD);
    el.innerHTML = "<div class='dom-wrap'>" +
      "<div style='font-size:11px;color:var(--muted);padding:0 4px 8px'>L2 Order Book publik bursa tidak tersedia untuk " + esc(S.sym.cat) + ". Menampilkan kuotasi Bid/Ask live:</div>" +
      "<div class='dom-row'><div class='dom-cell bid' data-dom='buy' data-px='" + bid + "'>Bid Live</div><div class='dom-px up'>" + fmt(bid, d) + "</div><div class='dom-cell'></div></div>" +
      "<div class='dom-row mid'><div class='dom-cell' style='font-size:10.5px;color:var(--muted)'>Spread</div><div class='dom-px'>" + fmt(ask - bid, d) + "</div><div class='dom-cell'></div></div>" +
      "<div class='dom-row'><div class='dom-cell'></div><div class='dom-px down'>" + fmt(ask, d) + "</div><div class='dom-cell ask' data-dom='sell' data-px='" + ask + "'>Ask Live</div></div>" +
      "<small style='display:block;color:var(--muted);padding-top:8px;font-size:11px'>Klik Bid/Ask di atas untuk pasang Limit Order.</small></div>";
  }
  if ($("#domBody")) {
    $("#domBody").addEventListener("click", function (e) {
      var c = e.target.closest("[data-dom]"); if (!c) return;
      var px = parseFloat(c.dataset.px);
      if (isFinite(px) && window.placePendingOrder) window.placePendingOrder(c.dataset.dom, "limit", px);
    });
  }

  /* ---------- 2. REAL-TIME Market News & Headlines (Live API, Zero Hardcoded News) ---------- */
  var newsCache = { t: 0, sym: "", items: [] };
  function timeAgo(ts) {
    var m = Math.max(1, Math.round((Date.now() / 1000 - ts) / 60));
    return m < 60 ? m + " menit lalu" : m < 1440 ? Math.round(m / 60) + " jam lalu" : Math.round(m / 1440) + " hari lalu";
  }
  function paintNews(items) {
    var ul = $("#newsList"); if (!ul || S.tab !== "news") return;
    if (!items || !items.length) { ul.innerHTML = "<li class='empty'>Belum ada berita live tersedia saat ini.</li>"; return; }
    ul.innerHTML = items.slice(0, 12).map(function (n) {
      return "<li class='news-item'><a href='" + esc(n.url) + "' target='_blank' rel='noopener' style='text-decoration:none;color:inherit;display:block'><div class='nm-meta'><span>" + esc(n.src) + "</span><span>" + timeAgo(n.t) + "</span></div><div class='nm-ttl'>" + esc(n.title) + "</div></a></li>";
    }).join("");
  }
  function renderNews() {
    var ul = $("#newsList"); if (!ul || S.tab !== "news") return;
    $("#newsSym").textContent = S.sym.id;
    if (newsCache.sym === S.sym.id && Date.now() - newsCache.t < 60000 && newsCache.items.length) { paintNews(newsCache.items); return; }
    ul.innerHTML = "<li class='empty'>Memuat berita pasar live...</li>";
    var rssList = S.sym.cat === "Crypto"
      ? ["https://cointelegraph.com/rss", "https://www.coindesk.com/arc/outboundfeeds/rss/"]
      : ["https://www.investing.com/rss/news.rss", "https://feeds.finance.yahoo.com/rss/2.0/headline?s=" + encodeURIComponent(S.sym.y || "GC=F")];
    function tryRss(idx) {
      if (idx >= rssList.length) { ul.innerHTML = "<li class='empty'>Berita live sedang tidak tersedia.</li>"; return; }
      fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(rssList[idx]))
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.status !== "ok" || !j.items || !j.items.length) { tryRss(idx + 1); return; }
          var src = (j.feed && j.feed.title) ? j.feed.title.split(" - ")[0].slice(0, 26) : "Market News";
          var arr = j.items.map(function (x) {
            var ts = x.pubDate ? Math.floor(new Date(x.pubDate.replace(" ", "T") + "Z").getTime() / 1000) : Math.floor(Date.now() / 1000);
            return { title: x.title, src: x.author || src, t: isFinite(ts) ? ts : Math.floor(Date.now() / 1000), url: x.link || "#" };
          });
          newsCache = { t: Date.now(), sym: S.sym.id, items: arr };
          paintNews(arr);
        }).catch(function () { tryRss(idx + 1); });
    }
    tryRss(0);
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
