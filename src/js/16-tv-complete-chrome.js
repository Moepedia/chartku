/* 16-tv-complete-chrome: Main Menu, Layout Manager + CSV Export, Publish Idea Modal, Price Scale Gear, Box-Zoom, Rail Flyout Options */
(function () {
  /* ---------- 1. CSV Export Helper ---------- */
  function exportChartCSV() {
    if (!bars.length) { toast("Tidak ada data untuk diekspor."); return; }
    var rows = ["time,open,high,low,close,volume"];
    bars.forEach(function (b) {
      rows.push([new Date(b.t * 1000).toISOString(), b.o, b.h, b.l, b.c, b.v || 0].join(","));
    });
    var bl = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(bl);
    a.download = S.sym.id + "_" + S.tf.k + ".csv"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast("Data chart diekspor: " + S.sym.id + "_" + S.tf.k + ".csv");
  }
  window.exportChartCSV = exportChartCSV;

  /* ---------- 2. Main Hamburger Menu (#menuBtn / #menuPop) ---------- */
  var railHidden = false, autoSaveOn = true;
  function renderMainMenu() {
    var pop = $("#menuPop"); if (!pop) return;
    var isDark = (document.documentElement.getAttribute("data-theme") || "light") === "dark";
    pop.innerHTML =
      "<div style='padding:8px 10px 6px;border-bottom:1px solid var(--line);margin-bottom:4px'><strong style='font-size:14px'>ChartKu Supercharts</strong><small style='padding:2px 0 0'>Replika TradingView Lengkap</small></div>" +
      "<label><input type='checkbox' id='mmDark'" + (isDark ? " checked" : "") + "> Tema gelap (Dark theme)</label>" +
      "<label><input type='checkbox' id='mmRail'" + (!railHidden ? " checked" : "") + "> Panel alat gambar</label>" +
      "<label><input type='checkbox' id='mmAuto'" + (autoSaveOn ? " checked" : "") + "> Simpan otomatis</label>" +
      "<div class='sep'></div>" +
      "<button type='button' class='opt' data-mm='fav'>Toolbar gambar favorit</button>" +
      "<button type='button' class='opt' data-mm='csv'>Ekspor data chart (CSV)</button>" +
      "<button type='button' class='opt' data-mm='set'>Pengaturan chart...</button>" +
      "<button type='button' class='opt' data-mm='keys'>Pintasan keyboard (?)</button>" +
      "<div class='sep'></div>" +
      "<button type='button' class='danger' data-mm='reset'>Reset tata letak &amp; akun</button>";
  }
  if ($("#menuBtn") && $("#menuPop")) {
    var mbClone = $("#menuBtn").cloneNode(true);
    $("#menuBtn").parentNode.replaceChild(mbClone, $("#menuBtn"));
    mbClone.addEventListener("click", function (e) {
      e.stopPropagation(); hideFly();
      var pop = $("#menuPop"), open = !pop.hidden;
      closeAll();
      if (!open) { renderMainMenu(); pop.hidden = false; mbClone.setAttribute("aria-expanded", "true"); fitPop(pop); }
    });
    $("#menuPop").addEventListener("change", function (e) {
      if (e.target.id === "mmDark") { $("#theme").click(); }
      else if (e.target.id === "mmRail") {
        railHidden = !e.target.checked;
        var r = $("#rail"), w = $("#work");
        if (r) r.style.display = railHidden ? "none" : "";
        if (w) w.style.gridTemplateColumns = railHidden ? (w.classList.contains("panel-closed") ? "minmax(0,1fr) 44px" : "minmax(0,1fr) 310px 44px") : "";
        setTimeout(resize, 0);
      } else if (e.target.id === "mmAuto") { autoSaveOn = e.target.checked; toast(autoSaveOn ? "Simpan otomatis aktif." : "Simpan otomatis nonaktif."); }
    });
    $("#menuPop").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-mm]"); if (!b) return;
      closeAll();
      var a = b.dataset.mm;
      if (a === "fav" && window.toggleFavBar) window.toggleFavBar();
      else if (a === "csv") exportChartCSV();
      else if (a === "set") openChart("Symbol");
      else if (a === "keys" && window.openShortcutsModal) window.openShortcutsModal();
      else if (a === "reset" && $("#resetAll")) $("#resetAll").click();
    });
  }

  /* ---------- 3. Save Layout Manager Dropdown (#saveBtn / #savePop) ---------- */
  var LYK2 = "aurum.layouts", curLayoutName = localStorage.getItem("aurum.curLayout") || "Simpan";
  function lyGet2() { try { return JSON.parse(localStorage.getItem(LYK2) || "{}") || {}; } catch (e) { return {}; } }
  function lySet2(o) { try { localStorage.setItem(LYK2, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function saveCurrentNamed(name) {
    var o = lyGet2();
    o[name] = { sym: S.sym.id, tf: S.tf.k, type: S.type, scale: S.scale, invert: S.invert, hilo: S.hilo, events: S.events, ind: S.ind, xi: S.xi, len: S.len, cmp: S.cmp, cmpP: S.cmpP, colOv: S.colOv, pine: S.pine };
    lySet2(o); curLayoutName = name;
    try { localStorage.setItem("aurum.curLayout", name); } catch (e) { /* ignore */ }
    if ($("#saveLbl")) $("#saveLbl").textContent = name;
    save(); toast("Tata letak tersimpan: " + name);
  }
  function renderSavePop() {
    var pop = $("#savePop"); if (!pop) return;
    var all = lyGet2(), keys = Object.keys(all);
    var h =
      "<button type='button' class='opt' data-sv='now'>Simpan sekarang <kbd style='float:right;color:var(--muted)'>Ctrl+S</kbd></button>" +
      "<button type='button' class='opt' data-sv='rename'>Ubah nama tata letak...</button>" +
      "<button type='button' class='opt' data-sv='copy'>Buat salinan...</button>" +
      "<button type='button' class='opt' data-sv='csv'>Ekspor data chart (CSV)</button>";
    if (keys.length) {
      h += "<div class='sep'></div><small>Muat tata letak tersimpan</small>";
      keys.forEach(function (k) {
        h += "<div class='tfrow'><button type='button' class='opt' data-svload='" + esc(k) + "'>" + esc(k) + "</button><button type='button' class='star' data-svdel='" + esc(k) + "' title='Hapus'>&times;</button></div>";
      });
    }
    pop.innerHTML = h;
  }
  if ($("#saveBtn") && $("#savePop")) {
    if ($("#saveLbl")) $("#saveLbl").textContent = curLayoutName;
    var sbClone = $("#saveBtn").cloneNode(true);
    $("#saveBtn").parentNode.replaceChild(sbClone, $("#saveBtn"));
    sbClone.addEventListener("click", function (e) {
      e.stopPropagation(); hideFly();
      var pop = $("#savePop"), open = !pop.hidden;
      closeAll();
      if (!open) { renderSavePop(); pop.hidden = false; sbClone.setAttribute("aria-expanded", "true"); fitPop(pop); }
    });
    $("#savePop").addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.sv === "now") { closeAll(); saveCurrentNamed(curLayoutName === "Simpan" ? "Layout Utama" : curLayoutName); }
      else if (b.dataset.sv === "rename" || b.dataset.sv === "copy") {
        closeAll();
        var nm = prompt(b.dataset.sv === "rename" ? "Nama tata letak baru:" : "Nama salinan tata letak:", curLayoutName === "Simpan" ? "Layout Utama" : curLayoutName + " (Copy)");
        if (nm && nm.trim()) saveCurrentNamed(nm.trim());
      } else if (b.dataset.sv === "csv") { closeAll(); exportChartCSV(); }
      else if (b.dataset.svload) {
        var l = lyGet2()[b.dataset.svload]; closeAll();
        if (l) {
          S.sym = N_(l.sym) || S.sym; S.tf = tfByKey(l.tf) || S.tf; S.type = l.type || S.type; S.scale = l.scale || S.scale;
          if (l.ind) S.ind = Object.assign(S.ind, l.ind); if (l.len) S.len = Object.assign(S.len, l.len);
          curLayoutName = b.dataset.svload; if ($("#saveLbl")) $("#saveLbl").textContent = curLayoutName;
          recalc(); loadData(); header(); syncUI(); draw(); save(); toast("Tata letak dimuat: " + curLayoutName);
        }
      } else if (b.dataset.svdel) {
        var o = lyGet2(); delete o[b.dataset.svdel]; lySet2(o); renderSavePop();
      }
    });
  }

  /* ---------- 4. Publish / Share Idea Modal (#pubBtn) ---------- */
  if ($("#pubBtn")) {
    $("#pubBtn").addEventListener("click", function () {
      var imgUrl = cv.toDataURL("image/png");
      dlgOpen({
        title: "Publikasikan Ide Trading — " + S.sym.id,
        tabs: [["Ide & Analisis", function () {
          return "<div style='display:grid;gap:10px;padding:6px 0'>" +
            "<img src='" + imgUrl + "' alt='Chart snapshot' style='width:100%;max-height:170px;object-fit:contain;border:1px solid var(--line);border-radius:6px;background:var(--chart-bg)'>" +
            rowH("Judul ide", "<input type='text' id='pubTitle' value='" + esc(S.sym.id + " (" + S.tf.k + ") — Analisis Teknikal") + "' style='width:100%'>") +
            rowH("Arah bias", "<select id='pubBias'><option value='Long'>Long (Bullish)</option><option value='Short'>Short (Bearish)</option><option value='Neutral'>Netral / Edukasi</option></select>") +
            rowH("Catatan", "<textarea id='pubDesc' rows='3' placeholder='Tulis skenario entry, target, dan invalidasi...' style='width:100%;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:6px'></textarea>") +
            "</div>";
        }]],
        foot: function () { return "<button type='button' class='btn' data-f='dl'>Unduh Snapshot PNG</button>"; },
        set: function (f) {
          if (f === "dl") {
            var a = document.createElement("a"); a.href = imgUrl; a.download = "idea_" + S.sym.id + "_" + S.tf.k + ".png"; a.click();
            toast("Snapshot ide berhasil diunduh.");
          }
        },
        revert: function () {}
      });
    });
  }

  /* ---------- 5. Price Scale Gear Quick Menu (#scaleGear / #scalePop) ---------- */
  function renderScalePop() {
    var pop = $("#scalePop"); if (!pop) return;
    pop.innerHTML =
      "<label><input type='radio' name='scM' value='auto'" + (S.scale === "auto" ? " checked" : "") + "> Auto (sesuai data di layar)</label>" +
      "<label><input type='radio' name='scM' value='log'" + (S.scale === "log" ? " checked" : "") + "> Logaritmik</label>" +
      "<label><input type='radio' name='scM' value='pct'" + (S.scale === "pct" ? " checked" : "") + "> Persen (%)</label>" +
      "<div class='sep'></div>" +
      "<label><input type='checkbox' data-sg='inv'" + (S.invert ? " checked" : "") + "> Balik skala (Invert)</label>" +
      "<label><input type='checkbox' data-sg='lock'" + (S.lockScale ? " checked" : "") + "> Kunci skala harga</label>" +
      "<div class='sep'></div>" +
      "<label><input type='checkbox' data-sg='cd'" + (S.sty.cd ? " checked" : "") + "> Hitung mundur penutupan bar</label>" +
      "<label><input type='checkbox' data-sg='hilo'" + (S.hilo ? " checked" : "") + "> Label harga High &amp; Low</label>" +
      "<label><input type='checkbox' data-sg='pdc'" + (S.sty.pdc === "line" ? " checked" : "") + "> Garis penutupan hari sebelumnya</label>" +
      "<div class='sep'></div>" +
      "<button type='button' class='opt' data-sg='more'>Pengaturan skala lainnya...</button>";
  }
  if ($("#scaleGear") && $("#scalePop")) {
    $("#scaleGear").addEventListener("click", function (e) {
      e.stopPropagation(); hideFly();
      var pop = $("#scalePop"), open = !pop.hidden;
      closeAll();
      if (!open) { renderScalePop(); pop.hidden = false; this.setAttribute("aria-expanded", "true"); fitPop(pop); }
    });
    $("#scalePop").addEventListener("change", function (e) {
      var t = e.target;
      if (t.name === "scM") { S.scale = t.value; }
      else if (t.dataset.sg === "inv") { S.invert = t.checked; }
      else if (t.dataset.sg === "lock") { S.lockScale = t.checked; S.lockR = null; }
      else if (t.dataset.sg === "cd") { S.sty.cd = t.checked; }
      else if (t.dataset.sg === "hilo") { S.hilo = t.checked; }
      else if (t.dataset.sg === "pdc") { S.sty.pdc = t.checked ? "line" : "hide"; }
      syncUI(); draw(); save();
    });
    $("#scalePop").addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.sg === "more") { closeAll(); openChart("Scales and lines"); }
    });
  }

  /* ---------- 6. Left Rail Context Flyouts (Magnet, Hide, Remove) & Box-Zoom ---------- */
  setTimeout(function () {
    var mag = $("#magnet"), hid = $("#hideDr"), clr = $("#clearD"), zin = $("#zoomIn");
    function openMiniFly(anchor, title, items) {
      var f = $("#fly"); if (!f) return;
      closeAll(); hideCtx();
      f.innerHTML = "<h4>" + title + "</h4>" + items.map(function (it, i) {
        return "<button type='button' data-mf='" + i + "'" + (it[2] ? " aria-pressed='true'" : "") + "><span class='nm'>" + it[0] + "</span></button>";
      }).join("");
      f.hidden = false;
      var r = anchor.getBoundingClientRect();
      f.style.left = (r.right + 6) + "px";
      f.style.top = Math.max(8, Math.min(r.top, window.innerHeight - f.offsetHeight - 8)) + "px";
      f.onclick = function (ev) {
        var b = ev.target.closest("button[data-mf]"); if (!b) return;
        f.hidden = true; f.onclick = null;
        items[+b.dataset.mf][1]();
      };
    }
    if (mag) mag.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      openMiniFly(mag, "Mode Magnet", [
        ["Mati (Off)", function () { S.magnet = false; syncUI(); save(); }, !S.magnet],
        ["Magnet Lemah (Weak)", function () { S.magnet = true; S.magStr = "weak"; syncUI(); save(); }, S.magnet && S.magStr === "weak"],
        ["Magnet Kuat (Strong)", function () { S.magnet = true; S.magStr = "strong"; syncUI(); save(); }, S.magnet && S.magStr === "strong"]
      ]);
    });
    if (hid) hid.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      openMiniFly(hid, "Opsi Sembunyikan", [
        ["Sembunyikan semua gambar", function () { S.hideD = !S.hideD; syncUI(); draw(); }, S.hideD],
        ["Sembunyikan garis posisi & order", function () { S.sty.tPos = S.sty.tPos === false ? true : false; draw(); save(); }, S.sty.tPos === false],
        ["Sembunyikan tombol Buy/Sell", function () { S.sty.tBuy = S.sty.tBuy === false ? true : false; if (window.syncChartBuySell) window.syncChartBuySell(); save(); }, S.sty.tBuy === false]
      ]);
    });
    if (clr) clr.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      openMiniFly(clr, "Hapus Objek", [
        ["Hapus semua gambar", function () { snap(); S.drawings[S.sym.id] = []; S.sel = null; syncSel(); draw(); save(); toast("Semua gambar dihapus."); }],
        ["Hapus semua indikator", function () { Object.keys(S.ind).forEach(function (k) { S.ind[k] = false; }); S.xi = []; recalc(); legendHtml = null; syncUI(); draw(); save(); toast("Semua indikator dihapus."); }],
        ["Hapus gambar & indikator", function () { snap(); S.drawings[S.sym.id] = []; Object.keys(S.ind).forEach(function (k) { S.ind[k] = false; }); S.xi = []; recalc(); legendHtml = null; syncUI(); draw(); save(); toast("Semua gambar & indikator dihapus."); }]
      ]);
    });
  }, 100);
})();
