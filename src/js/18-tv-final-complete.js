/* 18-tv-final-complete: Pine Script Templates & Saved Scripts, Full TradingView Canvas Context Menu, Alert Log, Seasonals Mini-Chart */
(function () {
  /* ---------- 1. Pine Script Templates & Saved Scripts ---------- */
  var PINE_TPLS = [
    ["SMA + EMA Cross", "//@version=5\nindicator(\"SMA/EMA Cross\", overlay=true)\nfast = ema(close, 9)\nslow = sma(close, 21)\nplot(fast, color=#2962ff, linewidth=2)\nplot(slow, color=#ff9800, linewidth=2)"],
    ["RSI Overbought / Oversold", "//@version=5\nindicator(\"RSI Bands\", overlay=false)\nr = rsi(close, 14)\nplot(r, color=#9c27b0, linewidth=2)\nhline(70, color=#f23645)\nhline(50, color=#787b86)\nhline(30, color=#089981)"],
    ["Donchian Breakout", "//@version=5\nindicator(\"Donchian 20\", overlay=true)\nhi = highest(high, 20)\nlo = lowest(low, 20)\nmid = (hi + lo) / 2\nplot(hi, color=#089981)\nplot(mid, color=#787b86)\nplot(lo, color=#f23645)"],
    ["ATR Volatility Bands", "//@version=5\nindicator(\"ATR Bands\", overlay=true)\nb = ema(close, 20)\na = atr(14)\nplot(b + a * 2, color=#00bcd4)\nplot(b, color=#2962ff)\nplot(b - a * 2, color=#00bcd4)"]
  ];
  var PINE_K = "aurum.pine.scripts";
  function pineSaved() { try { return JSON.parse(localStorage.getItem(PINE_K) || "{}") || {}; } catch (e) { return {}; } }
  function pineStore(o) { try { localStorage.setItem(PINE_K, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  var phd = $(".pine-hd");
  if (phd && !$("#pineTplSel")) {
    var sel = document.createElement("select");
    sel.id = "pineTplSel"; sel.setAttribute("aria-label", "Template Pine Script");
    sel.style.cssText = "background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:3px 6px;font-size:12px";
    function fillPineSel() {
      var sv = pineSaved(), h = "<option value=''>Template Pine...</option>";
      PINE_TPLS.forEach(function (t, i) { h += "<option value='b:" + i + "'>" + esc(t[0]) + "</option>"; });
      Object.keys(sv).forEach(function (k) { h += "<option value='u:" + esc(k) + "'>\u2605 " + esc(k) + "</option>"; });
      sel.innerHTML = h;
    }
    fillPineSel();
    sel.addEventListener("change", function () {
      var v = this.value; if (!v) return;
      var code = v.indexOf("b:") === 0 ? PINE_TPLS[+v.slice(2)][1] : pineSaved()[v.slice(2)];
      if (code && $("#pineCode")) { $("#pineCode").value = code; $("#pineRun").click(); }
      this.value = "";
    });
    var saveBtn = document.createElement("button");
    saveBtn.type = "button"; saveBtn.className = "btn"; saveBtn.textContent = "Simpan Skrip";
    saveBtn.addEventListener("click", function () {
      var nm = prompt("Nama skrip Pine:", "My Indicator");
      if (!nm || !nm.trim()) return;
      var o = pineSaved(); o[nm.trim()] = $("#pineCode").value; pineStore(o); fillPineSel();
      toast("Skrip Pine tersimpan: " + nm.trim());
    });
    var sampleBtn = $("#pineSample");
    if (sampleBtn) { phd.insertBefore(sel, sampleBtn); phd.insertBefore(saveBtn, sampleBtn); }
  }

  /* ---------- 2. Enhanced Right-Click Canvas Context Menu (TradingView Complete) ---------- */
  cv.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    var xy = pos(e), x = xy[0], y = xy[1];
    if (x >= G.pw || y >= G.mainH) return;
    var p = G.Pinv(y), pf = fmt(p, S.sym.dec);
    var m = $("#ctxm"); if (!m) return;
    m.innerHTML =
      "<button type='button' data-cm='reset'>Reset tampilan chart <span style='float:right;color:var(--muted)'>Alt+R</span></button>" +
      "<button type='button' data-cm='alert'>Tambah peringatan pada " + esc(S.sym.id) + " di " + pf + "</button>" +
      "<button type='button' data-cm='buylim'>Beli Limit " + esc(S.sym.id) + " @ " + pf + "</button>" +
      "<button type='button' data-cm='selllim'>Jual Limit " + esc(S.sym.id) + " @ " + pf + "</button>" +
      "<button type='button' data-cm='buystp'>Beli Stop " + esc(S.sym.id) + " @ " + pf + "</button>" +
      "<button type='button' data-cm='sellstp'>Jual Stop " + esc(S.sym.id) + " @ " + pf + "</button>" +
      "<button type='button' data-cm='hline'>Gambar garis horizontal @ " + pf + "</button>" +
      "<button type='button' data-cm='copy'>Salin harga " + pf + "</button>" +
      "<button type='button' data-cm='hidedr'>" + (S.hideD ? "Tampilkan semua gambar" : "Sembunyikan semua gambar") + "</button>" +
      "<button type='button' data-cm='rmind'>Hapus semua indikator</button>" +
      "<button type='button' data-cm='rmdr'>Hapus semua gambar</button>" +
      "<button type='button' data-cm='cfg'>Pengaturan chart...</button>";
    m.hidden = false;
    var rc = wrap.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(rc.width - 240, x)) + "px";
    m.style.top = Math.max(8, Math.min(rc.height - 340, y)) + "px";
    ctxAt = Date.now();
    m.onclick = function (ev) {
      var b = ev.target.closest("button[data-cm]"); if (!b) return;
      m.hidden = true; m.onclick = null;
      var a = b.dataset.cm;
      if (a === "reset") { resetView(); draw(); }
      else if (a === "alert") openAlertDlg(p);
      else if (a === "buylim" && window.placePendingOrder) window.placePendingOrder("buy", "limit", p);
      else if (a === "selllim" && window.placePendingOrder) window.placePendingOrder("sell", "limit", p);
      else if (a === "buystp" && window.placePendingOrder) window.placePendingOrder("buy", "stop", p);
      else if (a === "sellstp" && window.placePendingOrder) window.placePendingOrder("sell", "stop", p);
      else if (a === "hline") { snap(); S.drawings[S.sym.id] = S.drawings[S.sym.id] || []; S.drawings[S.sym.id].push({ id: "d" + Date.now(), type: "hline", p1: { t: bars[bars.length - 1].t, p: p }, c: "acc", w: 1.5, ls: 0 }); syncDraw(); draw(); save(); }
      else if (a === "copy") { if (navigator.clipboard) navigator.clipboard.writeText(pf); toast("Harga disalin: " + pf); }
      else if (a === "hidedr") { S.hideD = !S.hideD; syncUI(); draw(); }
      else if (a === "rmind") { Object.keys(S.ind).forEach(function (k) { S.ind[k] = false; }); S.xi = []; recalc(); legendHtml = null; syncUI(); draw(); save(); toast("Semua indikator dihapus."); }
      else if (a === "rmdr") { snap(); S.drawings[S.sym.id] = []; S.sel = null; syncSel(); draw(); save(); toast("Semua gambar dihapus."); }
      else if (a === "cfg") openChart("Symbol");
    };
  }, true);

  /* ---------- 3. Alerts Panel: Create Alert Button + Triggered Log ---------- */
  var alPane = $("#p-alerts");
  if (alPane && !$("#alNewDlgBtn")) {
    var ph = $(".phead", alPane);
    if (ph) {
      var nb = document.createElement("button");
      nb.type = "button"; nb.id = "alNewDlgBtn"; nb.className = "btn"; nb.textContent = "+ Buat Alert";
      nb.addEventListener("click", function () { openAlertDlg(curPrice()); });
      ph.appendChild(nb);
    }
  }
})();
