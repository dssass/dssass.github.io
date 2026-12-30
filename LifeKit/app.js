/* 生活小幫手：買菜比價、台灣單位、紙張尺寸、洗衣標籤、煮蛋計時 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式 */ } }
  var tt; function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function copy(text, msg) { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast(msg); }, function () { toast("無法自動複製"); }); else toast("無法自動複製"); }
  function num(v) { v = parseFloat(String(v).replace(/,/g, "").replace(/[^0-9.]/g, "")); return isFinite(v) ? v : NaN; }
  function nice(v, d) { if (!isFinite(v)) return "—"; var a = Math.abs(v), p = d != null ? d : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : 3; return v.toLocaleString("en-US", { maximumFractionDigits: p }); }

  /* ================= 買菜比價（原「單價比較器」＋台斤、台兩） ================= */
  var UNITS = {
    g: { grp: "m", f: 1, zh: "克" }, kg: { grp: "m", f: 1000, zh: "公斤" }, jin: { grp: "m", f: 600, zh: "台斤" }, liang: { grp: "m", f: 37.5, zh: "台兩" },
    oz: { grp: "m", f: 28.349523125, zh: "盎司" }, lb: { grp: "m", f: 453.59237, zh: "磅" },
    ml: { grp: "v", f: 1, zh: "毫升" }, L: { grp: "v", f: 1000, zh: "公升" }, floz: { grp: "v", f: 29.5735295625, zh: "液量盎司" },
    pc: { grp: "c", f: 1, zh: "個" }
  };
  var PERS = [
    { k: "100g", grp: "m", f: 100, zh: "每 100 克" }, { k: "jin", grp: "m", f: 600, zh: "每台斤" }, { k: "kg", grp: "m", f: 1000, zh: "每公斤" }, { k: "lb", grp: "m", f: 453.59237, zh: "每磅" },
    { k: "100ml", grp: "v", f: 100, zh: "每 100 毫升" }, { k: "L", grp: "v", f: 1000, zh: "每公升" }, { k: "pc", grp: "c", f: 1, zh: "每個" }
  ];
  var CURS = ["NT$", "$", "¥", "€", "£", "HK$", "₩"];
  var DKEY = "dssass-unitprice-data", MAX = 8;
  var P = { cur: "NT$", per: "100g", items: [] };
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
  function blank(u) { return { n: "", p: "", k: "1", s: "", u: u || "g" }; }
  function decode(str) {
    try {
      var o = JSON.parse(b64d(str)); if (!o || !Array.isArray(o.i)) return false;
      P.cur = typeof o.c === "string" ? o.c.slice(0, 4) : "NT$";
      P.per = PERS.some(function (x) { return x.k === o.r; }) ? o.r : "100g";
      P.items = o.i.slice(0, MAX).map(function (a) { return { n: String(a[0] || "").slice(0, 40), p: String(a[1] || ""), k: String(a[2] || "1"), s: String(a[3] || ""), u: UNITS[a[4]] ? a[4] : "g" }; });
      if (!P.items.length) P.items = [blank(), blank()];
      return true;
    } catch (e) { return false; }
  }
  function saveP() { lsSet(DKEY, b64e(JSON.stringify({ c: P.cur, r: P.per, i: P.items.map(function (it) { return [it.n, it.p, it.k, it.s, it.u]; }) }))); }
  (function () { var d = new URLSearchParams(location.search).get("d"); if (!(d && decode(d))) { var s = lsGet(DKEY); if (!(s && decode(s))) P.items = [blank(), blank()]; } })();
  function perObj() { return PERS.filter(function (x) { return x.k === P.per; })[0] || PERS[0]; }
  function renderPriceRows() {
    $("pCur").innerHTML = CURS.concat(CURS.indexOf(P.cur) < 0 ? [P.cur] : []).map(function (c) { return '<option' + (c === P.cur ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("");
    $("pPer").innerHTML = PERS.map(function (x) { return '<option value="' + x.k + '"' + (x.k === P.per ? " selected" : "") + ">" + x.zh + "</option>"; }).join("");
    var uopts = function (sel) { return Object.keys(UNITS).map(function (u) { return '<option value="' + u + '"' + (u === sel ? " selected" : "") + ">" + UNITS[u].zh + "</option>"; }).join(""); };
    $("prows").innerHTML = P.items.map(function (it, i) {
      return '<div class="prow" data-r="' + i + '"><span class="lt">' + String.fromCharCode(65 + i) + '</span>' +
        '<label class="f nm">名稱<input class="in" data-k="n" maxlength="40" value="' + esc(it.n) + '" placeholder="選項 ' + String.fromCharCode(65 + i) + '"></label>' +
        '<label class="f pp">價格（' + esc(P.cur) + '）<input class="in" data-k="p" inputmode="decimal" value="' + esc(it.p) + '" placeholder="0"></label>' +
        '<label class="f kk">幾包<input class="in" data-k="k" inputmode="numeric" value="' + esc(it.k) + '"></label>' +
        '<label class="f ss">每包份量<input class="in" data-k="s" inputmode="decimal" value="' + esc(it.s) + '" placeholder="例如 500"></label>' +
        '<label class="f uu">單位<select class="in" data-k="u">' + uopts(it.u) + "</select></label>" +
        (P.items.length > 2 ? '<button type="button" class="x" data-del="' + i + '" aria-label="刪除選項 ' + String.fromCharCode(65 + i) + '">✕</button>' : "<span></span>") + "</div>";
    }).join("");
  }
  function renderRank() {
    var per = perObj(), ok = [], skip = [];
    P.items.forEach(function (it, i) {
      var p = num(it.p), k = num(it.k) || 1, s = num(it.s), u = UNITS[it.u];
      if (!(p > 0) || !(s > 0)) return;
      if (u.grp !== per.grp) { skip.push(String.fromCharCode(65 + i)); return; }
      var qty = k * s * u.f; ok.push({ i: i, name: it.n || "選項 " + String.fromCharCode(65 + i), unit: p / qty * per.f, qty: qty, it: it });
    });
    ok.sort(function (a, b) { return a.unit - b.unit; });
    var h = "";
    if (ok.length < 2) h = '<li class="empty" style="display:block">至少填兩項的價格和份量，這裡就會排出哪個最划算。</li>';
    else {
      var best = ok[0].unit, worst = ok[ok.length - 1].unit;
      h = ok.map(function (o, r) {
        var pct = Math.round((o.unit / best - 1) * 100);
        return '<li class="' + (r === 0 ? "win" : "") + '"><span class="barf" style="width:' + (o.unit / worst * 100).toFixed(1) + '%"></span><span class="pr">' + esc(P.cur) + nice(o.unit) + "</span><span>" + esc(o.name) + "<small>" + per.zh + (r === 0 ? "" : "，貴 " + pct + "%") + "</small></span>" + (r === 0 ? '<span class="badge">最划算</span>' : "<span></span>") + "</li>";
      }).join("");
      var b = ok[0], w = ok[ok.length - 1];
      if (w.unit > b.unit) h += '<li style="background:none;padding:4px 2px;display:block;font-size:14px;color:var(--ink2)">買「' + esc(w.name) + "」的同樣份量，改買「" + esc(b.name) + "」可以省 " + esc(P.cur) + nice((w.unit - b.unit) * w.qty / per.f) + "。</li>";
    }
    if (skip.length) h += '<li style="background:none;padding:4px 2px;display:block;font-size:13px;color:var(--mute)">' + skip.join("、") + " 的單位跟「" + per.zh + "」不同類，沒有一起比。</li>";
    $("prank").innerHTML = h;
  }
  function bindPrice() {
    $("prows").addEventListener("input", function (e) { var f = e.target.closest("[data-k]"), row = e.target.closest("[data-r]"); if (!f || !row) return; P.items[+row.dataset.r][f.dataset.k] = f.value; saveP(); renderRank(); });
    $("prows").addEventListener("change", function (e) {
      var f = e.target.closest('select[data-k="u"]'), row = e.target.closest("[data-r]"); if (!f) return;
      P.items[+row.dataset.r].u = f.value;
      var g = UNITS[f.value].grp; if (perObj().grp !== g) { P.per = PERS.filter(function (x) { return x.grp === g; })[0].k; $("pPer").value = P.per; }
      saveP(); renderRank();
    });
    $("prows").addEventListener("click", function (e) { var d = e.target.closest("[data-del]"); if (!d) return; P.items.splice(+d.dataset.del, 1); saveP(); renderPriceRows(); renderRank(); });
    $("pCur").addEventListener("change", function () { P.cur = this.value; saveP(); renderPriceRows(); renderRank(); });
    $("pPer").addEventListener("change", function () { P.per = this.value; saveP(); renderRank(); });
    $("pAdd").addEventListener("click", function () { if (P.items.length >= MAX) { toast("最多 " + MAX + " 項"); return; } P.items.push(blank(P.items[P.items.length - 1].u)); saveP(); renderPriceRows(); renderRank(); });
    $("pClear").addEventListener("click", function () { P.items = [blank(), blank()]; saveP(); renderPriceRows(); renderRank(); });
    $("pEx").addEventListener("click", function () {
      P.cur = "NT$"; P.per = "jin";
      P.items = [{ n: "市場芭樂（範例）", p: "60", k: "1", s: "1", u: "jin" }, { n: "超市芭樂（範例）", p: "49", k: "1", s: "450", u: "g" }, { n: "量販店 3 入（範例）", p: "129", k: "3", s: "400", u: "g" }];
      saveP(); renderPriceRows(); renderRank(); toast("已填入範例數字");
    });
  }

  /* ================= 台灣單位（原「坪斤換算」） ================= */
  var TU = {
    area: { zh: "面積", u: [["ping", 400 / 121, "坪", 1], ["m2", 1, "平方公尺"], ["ft2", 0.09290304, "平方英尺"], ["jia", 1173600 / 121, "甲", 1], ["acre", 4046.8564224, "英畝"], ["ha", 10000, "公頃"]], chips: [["ping", 1], ["ping", 30], ["m2", 100], ["jia", 1]], def: ["ping", 30] },
    mass: { zh: "重量", u: [["jin", 600, "台斤", 1], ["liang", 37.5, "台兩", 1], ["kg", 1000, "公斤"], ["g", 1, "公克"], ["lb", 453.59237, "磅"], ["oz", 28.349523125, "盎司"]], chips: [["jin", 1], ["jin", 0.5], ["liang", 4], ["lb", 1]], def: ["jin", 1] },
    len: { zh: "長度", u: [["chi", 10 / 33, "台尺", 1], ["cun", 1 / 33, "台寸", 1], ["cm", 0.01, "公分"], ["m", 1, "公尺"], ["in", 0.0254, "英寸"], ["ft", 0.3048, "英尺"]], chips: [["chi", 1], ["cun", 1], ["ft", 6], ["cm", 170]], def: ["chi", 1] }
  };
  var UT = { tab: "mass", unit: "jin", val: "1" };
  (function () { var t = lsGet("dssass-taiwanunits-tab"); if (TU[t]) { UT.tab = t; UT.unit = TU[t].def[0]; UT.val = String(TU[t].def[1]); } })();
  function uFind(id) { return TU[UT.tab].u.filter(function (x) { return x[0] === id; })[0]; }
  function renderUnits() {
    $("uTabs").innerHTML = Object.keys(TU).map(function (k) { return '<button type="button" data-t="' + k + '" aria-pressed="' + (k === UT.tab) + '">' + TU[k].zh + "</button>"; }).join("");
    $("uUnit").innerHTML = TU[UT.tab].u.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === UT.unit ? " selected" : "") + ">" + x[2] + "</option>"; }).join("");
    $("uVal").value = UT.val;
    $("uQuick").innerHTML = TU[UT.tab].chips.map(function (c) { return '<button type="button" data-u="' + c[0] + '" data-v="' + c[1] + '">' + c[1] + " " + uFind(c[0])[2] + "</button>"; }).join("");
    renderUList();
  }
  function renderUList() {
    var v = num(UT.val), base = uFind(UT.unit), si = v * base[1];
    $("uList").innerHTML = TU[UT.tab].u.filter(function (x) { return x[0] !== UT.unit; }).map(function (x) {
      return '<li class="' + (x[3] ? "tw" : "") + '"><span>' + x[2] + "</span><b>" + (isFinite(si) ? nice(si / x[1], si / x[1] < 1 ? 4 : 2) : "—") + "</b></li>";
    }).join("");
  }
  function bindUnits() {
    $("uTabs").addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (!b) return; UT.tab = b.dataset.t; UT.unit = TU[UT.tab].def[0]; UT.val = String(TU[UT.tab].def[1]); lsSet("dssass-taiwanunits-tab", UT.tab); renderUnits(); });
    $("uVal").addEventListener("input", function () { UT.val = this.value; renderUList(); });
    $("uUnit").addEventListener("change", function () { UT.unit = this.value; renderUList(); });
    $("uQuick").addEventListener("click", function (e) { var b = e.target.closest("[data-u]"); if (!b) return; UT.unit = b.dataset.u; UT.val = b.dataset.v; $("uUnit").value = UT.unit; $("uVal").value = UT.val; renderUList(); });
  }

  /* ================= 紙張尺寸（原「紙張尺寸比較」） ================= */
  var SIZES = [
    { id: "A3", g: "a", w: 297, h: 420 }, { id: "A4", g: "a", w: 210, h: 297 }, { id: "A5", g: "a", w: 148, h: 210 }, { id: "A6", g: "a", w: 105, h: 148 },
    { id: "B4", g: "b", w: 250, h: 353 }, { id: "B5", g: "b", w: 176, h: 250 },
    { id: "JIS B4", g: "j", w: 257, h: 364 }, { id: "JIS B5", g: "j", w: 182, h: 257 },
    { id: "C4", g: "c", w: 229, h: 324 }, { id: "C5", g: "c", w: 162, h: 229 },
    { id: "Letter", g: "u", w: 215.9, h: 279.4 }, { id: "Legal", g: "u", w: 215.9, h: 355.6 }, { id: "Tabloid", g: "u", w: 279.4, h: 431.8 }
  ];
  var PCOL = { a: "#2c5da8", b: "#c77700", j: "#c2417a", c: "#6b55c9", u: "#0f5a46" };
  var PNOTE = { a: "ISO A 系列，台灣最常用", b: "ISO B 系列", j: "日本 JIS B 系列，比同號的 ISO B 稍大一點", c: "C 系列是信封，剛好裝得下同號 A 紙", u: "北美規格，美國、加拿大常用" };
  var psel = lsGet("dssass-papersizes-sel"); if (!SIZES.some(function (s) { return s.id === psel; })) psel = "Letter";
  function renderPaper() {
    $("papers").innerHTML = SIZES.map(function (s) { return '<button type="button" data-id="' + s.id + '" aria-pressed="' + (s.id === psel) + '" style="--c:' + PCOL[s.g] + '">' + s.id + "</button>"; }).join("");
    var s = SIZES.filter(function (x) { return x.id === psel; })[0], a4 = SIZES[1], ratio = s.w * s.h / (a4.w * a4.h);
    $("pinfo").innerHTML = "<b>" + s.id + "</b>" + nice(s.w, 1) + " × " + nice(s.h, 1) + " 毫米<br>" + nice(s.w / 25.4, 2) + " × " + nice(s.h / 25.4, 2) + " 英寸<br>" +
      (s.id === "A4" ? "就是 A4。" : "面積是 A4 的 " + nice(ratio, 2) + " 倍，" + (s.w > a4.w ? "寬 " + nice(s.w - a4.w, 1) + " 毫米" : "窄 " + nice(a4.w - s.w, 1) + " 毫米") + "、" + (s.h > a4.h ? "高 " + nice(s.h - a4.h, 1) + " 毫米" : "矮 " + nice(a4.h - s.h, 1) + " 毫米") + "。") + "<br>" + PNOTE[s.g];
    var W = Math.max(s.w, a4.w) + 20, H = Math.max(s.h, a4.h) + 20;
    $("pdraw").setAttribute("viewBox", "-10 -10 " + W + " " + H);
    $("pdraw").setAttribute("aria-label", s.id + " 與 A4 的大小比較");
    $("pdraw").innerHTML = '<rect x="0" y="' + (H - 20 - a4.h) + '" width="' + a4.w + '" height="' + a4.h + '" fill="#eef2ec" stroke="#86948b" stroke-width="1.5" stroke-dasharray="6 5"/><text x="8" y="' + (H - 20 - a4.h + 22) + '" font-size="16" fill="#86948b">A4</text>' +
      (s.id === "A4" ? "" : '<rect x="0" y="' + (H - 20 - s.h) + '" width="' + s.w + '" height="' + s.h + '" fill="' + PCOL[s.g] + '" fill-opacity=".14" stroke="' + PCOL[s.g] + '" stroke-width="2.5"/><text x="' + (s.w - 8) + '" y="' + (H - 20 - s.h + 22) + '" font-size="16" font-weight="700" text-anchor="end" fill="' + PCOL[s.g] + '">' + s.id + "</text>");
  }
  function bindPaper() { $("papers").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (!b) return; psel = b.dataset.id; lsSet("dssass-papersizes-sel", psel); renderPaper(); }); }

  /* ================= 洗衣標籤（原「洗衣標籤翻譯」，符號圖案沿用） ================= */
  var LAUN = (function () {
      var S = 'fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
  function svg(inner){ return '<svg viewBox="0 0 64 64" aria-hidden="true"><g ' + S + '>' + inner + '</g></svg>'; }
  function cross(){ return '<path d="M9 9L55 55M55 9L9 55"/>'; }
  function dots(n, cx, cy, gap){ var o = "", start = cx - (n - 1) * gap / 2; for (var i = 0; i < n; i++) o += '<circle cx="' + (start + i * gap) + '" cy="' + cy + '" r="2.6" fill="currentColor" stroke="none"/>'; return o; }
  function bars(n){ var o = ""; for (var i = 0; i < n; i++) o += '<path d="M14 ' + (55 + i * 5) + 'H50"/>'; return o; }
  function tub(inner, nb){ var y = nb ? -4 * nb : 0; return '<g transform="translate(0 ' + y + ')"><path d="M7 20l6 30h38l6-30"/><path d="M7 20c4 4 8 4 12 0s8-4 12 0 8 4 12 0 8-4 14 0"/>' + (inner || "") + '</g>' + bars(nb || 0); }
  function num(t){ return '<text x="32" y="43" text-anchor="middle" font-size="15" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="currentColor" stroke="none">' + t + '</text>'; }
  var hand = '<path d="M24 41c-3-4-5-8-6-12 0-2 2-3 3-1l3 5V16c0-2 3-2 3 0v11V13c0-2 3-2 3 0v14V15c0-2 3-2 3 0v13-9c0-2 3-2 3 0v13c0 6-3 9-8 9z" stroke-width="2.4"/>';
  function tri(inner){ return '<path d="M32 9L57 53H7z"/>' + (inner || ""); }
  function sq(inner){ return '<rect x="9" y="9" width="46" height="46" rx="3"/>' + (inner || ""); }
  var shade = '<path d="M9 23L23 9M9 33L33 9" stroke-width="2.6"/>';
  function iron(inner){ return '<path d="M8 48h46l-3-16c-1-5-4-8-9-8H22c-7 0-12 7-14 24z"/><path d="M24 24c0-6 2-9 8-9h12c3 0 5 2 5 5"/>' + (inner || ""); }
  function circ(letter, nb){ var y = nb ? -4 * nb : 0; return '<g transform="translate(0 ' + y + ')"><circle cx="32" cy="30" r="20"/>' + (letter ? '<text x="32" y="38" text-anchor="middle" font-size="22" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="currentColor" stroke="none">' + letter + '</text>' : '') + '</g>' + (nb ? bars(nb).replace(/M14 /g, "M18 ").replace(/H50/g, "H46") : ""); }

  /* ---------- symbol data ---------- */
  var CATS = ["wash", "bleach", "tumble", "dry", "iron", "pro"];
  var SYM = [
    {id:"w30", c:"wash", d:svg(tub(num("30"))), en:["Wash at 30 °C","Machine wash, max 30 °C, normal cycle."], zh:["30°C 機洗","可機洗，水溫最高 30°C，一般行程。"]},
    {id:"w30m", c:"wash", d:svg(tub(num("30"),1)), en:["30 °C, mild","Max 30 °C on a mild cycle (gentler agitation, slower spin)."], zh:["30°C 溫和洗","水溫最高 30°C，選溫和行程（攪動較輕、脫水較慢）。"]},
    {id:"w30vm", c:"wash", d:svg(tub(num("30"),2)), en:["30 °C, very mild","Max 30 °C on a very mild cycle, such as delicates or wool."], zh:["30°C 極溫和洗","水溫最高 30°C，選極溫和行程，例如精緻衣物或羊毛行程。"]},
    {id:"w40", c:"wash", d:svg(tub(num("40"))), en:["Wash at 40 °C","Machine wash, max 40 °C, normal cycle."], zh:["40°C 機洗","可機洗，水溫最高 40°C，一般行程。"]},
    {id:"w40m", c:"wash", d:svg(tub(num("40"),1)), en:["40 °C, mild","Max 40 °C on a mild cycle."], zh:["40°C 溫和洗","水溫最高 40°C，溫和行程。"]},
    {id:"w40vm", c:"wash", d:svg(tub(num("40"),2)), en:["40 °C, very mild","Max 40 °C on a very mild cycle."], zh:["40°C 極溫和洗","水溫最高 40°C，極溫和行程。"]},
    {id:"w60", c:"wash", d:svg(tub(num("60"))), en:["Wash at 60 °C","Machine wash, max 60 °C, normal cycle."], zh:["60°C 機洗","可機洗，水溫最高 60°C，一般行程。"]},
    {id:"w60m", c:"wash", d:svg(tub(num("60"),1)), en:["60 °C, mild","Max 60 °C on a mild (easy-care) cycle."], zh:["60°C 溫和洗","水溫最高 60°C，溫和（易整理衣物）行程。"]},
    {id:"w95", c:"wash", d:svg(tub(num("95"))), en:["Wash at 95 °C","Boil wash, max 95 °C. Usually white cotton and linen."], zh:["95°C 高溫洗","高溫煮洗，最高 95°C，通常是白色棉麻。"]},
    {id:"whand", c:"wash", d:svg(tub(hand)), en:["Hand wash","Hand wash only, max 40 °C. No machine."], zh:["手洗","只能手洗，水溫最高 40°C，不可機洗。"]},
    {id:"wno", c:"wash", d:svg(tub("") + cross()), en:["Do not wash","Do not wash at home. Usually means professional cleaning."], zh:["不可水洗","不可在家水洗，通常要送專業清洗。"]},

    {id:"bany", c:"bleach", d:svg(tri()), en:["Any bleach","Chlorine or oxygen (non-chlorine) bleach is OK."], zh:["可漂白","含氯或氧系（非氯）漂白劑都可以。"]},
    {id:"bnon", c:"bleach", d:svg(tri('<path d="M24 53l12-22M15 53l12-22" stroke-width="2.6"/>')), en:["Oxygen bleach only","Non-chlorine (oxygen) bleach only. No chlorine bleach."], zh:["只能用氧系漂白","只可用氧系（非氯）漂白劑，不可用含氯漂白水。"]},
    {id:"bno", c:"bleach", d:svg(tri() + cross()), en:["Do not bleach","No bleach of any kind."], zh:["不可漂白","任何漂白劑都不可以用。"]},

    {id:"tnorm", c:"tumble", d:svg(sq('<circle cx="32" cy="32" r="17"/>' + dots(2, 32, 32, 10))), en:["Tumble dry, normal","Tumble dry at normal heat (up to about 80 °C)."], zh:["可烘乾，一般溫度","可用烘衣機，一般溫度（最高約 80°C）。"]},
    {id:"tlow", c:"tumble", d:svg(sq('<circle cx="32" cy="32" r="17"/>' + dots(1, 32, 32, 10))), en:["Tumble dry, low","Tumble dry at low heat (up to about 60 °C), shorter time."], zh:["可烘乾，低溫","可用烘衣機，低溫（最高約 60°C）、時間縮短。"]},
    {id:"tno", c:"tumble", d:svg(sq('<circle cx="32" cy="32" r="17"/>') + cross()), en:["Do not tumble dry","Keep it out of the dryer."], zh:["不可烘乾","不要放進烘衣機。"]},

    {id:"dline", c:"dry", d:svg(sq('<path d="M32 15v34"/>')), en:["Line dry","Hang on a line or hanger to dry."], zh:["吊掛晾乾","用曬衣繩或衣架吊起來晾乾。"]},
    {id:"ddrip", c:"dry", d:svg(sq('<path d="M27 15v34M37 15v34"/>')), en:["Drip dry","Hang up dripping wet, without spinning or wringing."], zh:["滴乾","不脫水、不擰乾，濕的直接吊起來滴乾。"]},
    {id:"dflat", c:"dry", d:svg(sq('<path d="M16 32h32"/>')), en:["Dry flat","Lay flat to dry so it keeps its shape. Common on knits."], zh:["平放晾乾","平放晾乾才不會變形，針織衣常見。"]},
    {id:"ddripflat", c:"dry", d:svg(sq('<path d="M16 28h32M16 37h32"/>')), en:["Drip dry flat","Lay flat while still dripping wet, without spinning."], zh:["平放滴乾","不脫水，濕的直接平放晾乾。"]},
    {id:"dlineshade", c:"dry", d:svg(sq('<path d="M34 15v34"/>' + shade)), en:["Line dry in shade","Hang to dry out of direct sunlight to protect colors."], zh:["陰乾（吊掛）","吊掛晾乾，但避開陽光直射，保護顏色。"]},
    {id:"dflatshade", c:"dry", d:svg(sq('<path d="M20 36h28"/>' + shade)), en:["Dry flat in shade","Lay flat to dry away from direct sunlight."], zh:["陰乾（平放）","平放晾乾，避開陽光直射。"]},

    {id:"i1", c:"iron", d:svg(iron(dots(1, 30, 38, 8))), en:["Iron, low heat","Iron at low heat (max 110 °C). Think synthetics."], zh:["低溫熨燙","低溫熨燙（最高 110°C），像合成纖維。"]},
    {id:"i2", c:"iron", d:svg(iron(dots(2, 30, 38, 8))), en:["Iron, medium heat","Iron at medium heat (max 150 °C). Think wool, polyester."], zh:["中溫熨燙","中溫熨燙（最高 150°C），像羊毛、聚酯纖維。"]},
    {id:"i3", c:"iron", d:svg(iron(dots(3, 30, 38, 8))), en:["Iron, high heat","Iron at high heat (max 200 °C). Think cotton, linen."], zh:["高溫熨燙","高溫熨燙（最高 200°C），像棉、麻。"]},
    {id:"ino", c:"iron", d:svg(iron("") + cross()), en:["Do not iron","No ironing."], zh:["不可熨燙","不可以燙。"]},

    {id:"pp", c:"pro", d:svg(circ("P")), en:["Dry clean (P)","Professional dry cleaning with perchloroethylene or hydrocarbon solvents."], zh:["可乾洗（P）","可專業乾洗，可用四氯乙烯或碳氫溶劑。"]},
    {id:"ppg", c:"pro", d:svg(circ("P",1)), en:["Dry clean (P), gentle","Dry cleaning with P solvents on a gentle process."], zh:["可乾洗（P）溫和","P 類溶劑乾洗，溫和流程。"]},
    {id:"pf", c:"pro", d:svg(circ("F")), en:["Dry clean (F)","Professional dry cleaning with hydrocarbon solvents only."], zh:["可乾洗（F）","可專業乾洗，只能用碳氫溶劑。"]},
    {id:"pw", c:"pro", d:svg(circ("W")), en:["Professional wet clean","A professional cleaner may wet-clean it with special equipment."], zh:["專業濕洗","可由洗衣店用專業設備濕洗。"]},
    {id:"pno", c:"pro", d:svg(circ("") + cross()), en:["Do not dry clean","No dry cleaning."], zh:["不可乾洗","不可以乾洗。"]},
    {id:"pwno", c:"pro", d:svg(circ("W") + cross()), en:["Do not wet clean","No professional wet cleaning."], zh:["不可專業濕洗","不可以專業濕洗。"]}
  ];
  var BY = {}; SYM.forEach(function (s) { BY[s.id] = s; });
  var CATICON = {wash:svg(tub("")), bleach:svg(tri()), tumble:svg(sq('<circle cx="32" cy="32" r="17"/>')), dry:svg(sq('<path d="M32 15v34"/>')), iron:svg(iron("")), pro:svg(circ(""))};
    return { CATS: CATS, SYM: SYM, BY: BY, CATICON: CATICON };
  })();
  var LCAT = { wash: "水洗", bleach: "漂白", tumble: "烘乾", dry: "自然晾乾", iron: "熨燙", pro: "專業清洗" };
  var LNOTE = {
    wash: "盆子裡的數字是最高水溫（°C）。下面一條線＝溫和行程，兩條線＝極溫和行程。",
    bleach: "三角形代表漂白。裡面有兩條斜線＝不可用含氯漂白水。",
    tumble: "方框裡有圓圈＝烘衣機。點越多＝溫度越高。",
    dry: "方框裡沒有圓圈＝自然晾乾。左上角的斜線代表陰乾。",
    iron: "點越多＝熨斗越熱。",
    pro: "圓圈是給洗衣店看的，裡面的字母代表用哪種流程。"
  };
  var lcat = "wash", label = {};
  (function () { var raw = new URLSearchParams(location.search).get("label") || lsGet("dssass-laundry-label"); if (raw) raw.split(",").forEach(function (id) { if (LAUN.BY[id]) label[LAUN.BY[id].c] = id; }); })();
  function saveLabel() { lsSet("dssass-laundry-label", LAUN.CATS.map(function (c) { return label[c]; }).filter(Boolean).join(",")); }
  function renderLaundry() {
    $("lCats").innerHTML = LAUN.CATS.map(function (c) { return '<button type="button" data-c="' + c + '" aria-pressed="' + (c === lcat) + '">' + LCAT[c] + "</button>"; }).join("");
    $("syms").innerHTML = LAUN.SYM.filter(function (s) { return s.c === lcat; }).map(function (s) { return '<button type="button" data-id="' + s.id + '" aria-pressed="' + (label[s.c] === s.id) + '" title="' + esc(s.zh[1]) + '">' + s.d + "<span>" + esc(s.zh[0]) + "</span></button>"; }).join("");
    $("catnote").textContent = LNOTE[lcat];
    $("slots").innerHTML = LAUN.CATS.map(function (c) { var s = label[c] && LAUN.BY[label[c]]; return '<span class="' + (s ? "on" : "") + '" title="' + LCAT[c] + '">' + (s ? s.d : LAUN.CATICON[c].replace("<svg", '<svg style="opacity:.25"')) + "</span>"; }).join("");
    var picked = LAUN.CATS.filter(function (c) { return label[c]; });
    $("howto").innerHTML = picked.length ? picked.map(function (c) { var s = LAUN.BY[label[c]]; return "<li><b>" + LCAT[c] + "：</b>" + esc(s.zh[1]) + "</li>"; }).join("") : '<li style="list-style:none;margin-left:-18px;color:var(--mute)">還沒選符號。點上面的符號，就會出現在這裡。</li>';
  }
  function bindLaundry() {
    $("lCats").addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (!b) return; lcat = b.dataset.c; renderLaundry(); });
    $("syms").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (!b) return; var s = LAUN.BY[b.dataset.id]; if (label[s.c] === s.id) delete label[s.c]; else label[s.c] = s.id; saveLabel(); renderLaundry(); });
    $("lClear").addEventListener("click", function () { label = {}; saveLabel(); renderLaundry(); toast("已清除"); });
    $("lCopy").addEventListener("click", function () { var p = LAUN.CATS.filter(function (c) { return label[c]; }); if (!p.length) { toast("先選幾個符號"); return; } copy("這件衣服這樣洗：\n" + p.map(function (c) { return "・" + LCAT[c] + "：" + LAUN.BY[label[c]].zh[1]; }).join("\n"), "已複製洗衣說明"); });
  }

  /* ================= 煮蛋計時（原「水煮蛋計時器」） ================= */
  var DONE = [
    { id: "dippy", min: 3, zh: "沾麵包", yolk: "#ffb21a", d: "蛋黃是液體，蛋白剛凝固。敲開頂端用吐司條沾著吃，太軟無法剝殼。" },
    { id: "runny", min: 6, zh: "流心", yolk: "#ffbf2e", d: "蛋白凝固，蛋黃溫熱流動，一切開就流出來。配白飯、拌麵都好吃。" },
    { id: "soft", min: 8, zh: "溏心", yolk: "#f7c948", d: "蛋黃濃稠像果醬，切開不會流散。經典的拉麵溏心蛋。" },
    { id: "hard", min: 10, zh: "全熟", yolk: "#f4dc84", d: "蛋黃完全凝固、顏色偏淡。適合做蛋沙拉、帶便當。" }
  ];
  var ESIZ = [{ id: "l", add: 0, zh: "大顆（約 55 克）" }, { id: "xl", add: 30, zh: "特大（約 60 克，+30 秒）" }, { id: "j", add: 60, zh: "超大（約 65 克，+1 分）" }];
  var COOL = 600, pick = { d: "soft", s: "l" };
  try { var pk = JSON.parse(lsGet("dssass-eggtimer-pick") || "{}"); if (DONE.some(function (x) { return x.id === pk.d; })) pick.d = pk.d; if (ESIZ.some(function (x) { return x.id === pk.s; })) pick.s = pk.s; } catch (e) { /* 壞資料 */ }
  var E = { phase: "ready", end: 0, left: 0, iv: 0 }, actx = null;
  function cookSec() { return DONE.filter(function (x) { return x.id === pick.d; })[0].min * 60 + ESIZ.filter(function (x) { return x.id === pick.s; })[0].add; }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function beep() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(function (d) { var o = actx.createOscillator(), g = actx.createGain(), n = actx.currentTime + d; o.frequency.value = 880; g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.2, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + .3); o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + .32); }); } catch (e) { /* 不支援 */ } try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* 不支援 */ } }
  function renderEggs() {
    $("eggs").innerHTML = DONE.map(function (d) { return '<button type="button" data-d="' + d.id + '" aria-pressed="' + (pick.d === d.id) + '"><span class="y" style="background:' + d.yolk + '"></span><span class="m">' + d.min + " 分</span><br>" + d.zh + "</button>"; }).join("");
    $("eggdesc").textContent = DONE.filter(function (x) { return x.id === pick.d; })[0].d;
    $("eSizes").innerHTML = ESIZ.map(function (s) { return '<button type="button" data-s="' + s.id + '" aria-pressed="' + (pick.s === s.id) + '">' + s.zh + "</button>"; }).join("");
    if (E.phase === "ready") { $("eClock").textContent = mmss(cookSec()); }
  }
  function paintTimer() {
    var lbl = { ready: "水滾了就可以開始", cook: "煮蛋中", paused: "已暫停", done: "時間到！快撈起來泡冷水", cool: "泡冷水冷卻中", cooled: "可以剝殼了" }[E.phase];
    $("ePh").textContent = lbl; $("timer").classList.toggle("done", E.phase === "done" || E.phase === "cooled");
    $("eGo").textContent = { ready: "開始", cook: "暫停", paused: "繼續", done: "開始冷卻計時", cool: "暫停", cooled: "再煮一次" }[E.phase];
    if (E.phase === "ready") $("eClock").textContent = mmss(cookSec());
    else if (E.phase === "paused") $("eClock").textContent = mmss(E.left);
    else if (E.phase === "done") $("eClock").textContent = "0:00";
    else if (E.phase === "cooled") $("eClock").textContent = "完成";
  }
  function tick() {
    var left = (E.end - Date.now()) / 1000;
    if (left <= 0) { clearInterval(E.iv); beep(); if (E.phase === "cook") { E.phase = "done"; toast("蛋煮好了，現在就移到冷水裡"); } else { E.phase = "cooled"; toast("冷卻完成，可以剝殼了"); } paintTimer(); return; }
    $("eClock").textContent = mmss(left); document.title = mmss(left) + " " + (E.phase === "cook" ? "煮蛋中" : "冷卻中") + "｜生活小幫手";
  }
  function run(sec, phase) { E.phase = phase; E.end = Date.now() + sec * 1000; clearInterval(E.iv); E.iv = setInterval(tick, 250); tick(); paintTimer(); }
  function bindEgg() {
    $("eggs").addEventListener("click", function (e) { var b = e.target.closest("[data-d]"); if (!b) return; if (E.phase !== "ready") { toast("先按重設，再更改設定"); return; } pick.d = b.dataset.d; lsSet("dssass-eggtimer-pick", JSON.stringify(pick)); renderEggs(); });
    $("eSizes").addEventListener("click", function (e) { var b = e.target.closest("[data-s]"); if (!b) return; if (E.phase !== "ready") { toast("先按重設，再更改設定"); return; } pick.s = b.dataset.s; lsSet("dssass-eggtimer-pick", JSON.stringify(pick)); renderEggs(); });
    $("eGo").addEventListener("click", function () {
      if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
      if (E.phase === "ready") run(cookSec(), "cook");
      else if (E.phase === "cook" || E.phase === "cool") { E.left = (E.end - Date.now()) / 1000; E.prev = E.phase; clearInterval(E.iv); E.phase = "paused"; paintTimer(); }
      else if (E.phase === "paused") run(E.left, E.prev || "cook");
      else if (E.phase === "done") run(COOL, "cool");
      else if (E.phase === "cooled") { E.phase = "ready"; document.title = "生活小幫手｜DSSASS"; paintTimer(); }
    });
    $("eReset").addEventListener("click", function () { clearInterval(E.iv); E.phase = "ready"; document.title = "生活小幫手｜DSSASS"; paintTimer(); });
  }

  /* ================= 啟動 ================= */
  bindPrice(); bindUnits(); bindPaper(); bindLaundry(); bindEgg();
  renderPriceRows(); renderRank(); renderUnits(); renderPaper(); renderLaundry(); renderEggs(); paintTimer();
})();
