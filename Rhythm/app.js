/* 今晚怎麼睡：睡眠週期 + 咖啡因 + 睡前呼吸，共用同一個上床時間 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 無痕模式 */ } }
  var tt; function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toMin(t) { var a = t.split(":"); return (+a[0]) * 60 + (+a[1]); }
  function toStr(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function dur(min) { var h = Math.floor(min / 60), m = min % 60; return h + " 小時" + (m ? " " + m + " 分" : ""); }

  /* ================= 睡眠週期（原「睡眠週期計算」） ================= */
  var PKEY = "dssass-sleepplan-v1";
  var P = { mode: "wake", time: "07:00", fall: 15, cyc: 90, sel: null };
  (function () {
    var o = load(PKEY, null); if (o) for (var k in P) if (k in o) P[k] = o[k];
    var q = new URLSearchParams(location.search);
    var m = q.get("mode"); if (m === "wake" || m === "bed") P.mode = m;
    var t = q.get("t"); if (t && /^\d{2}:\d{2}$/.test(t)) P.time = t;
    var f = parseInt(q.get("fall"), 10); if (f >= 0 && f <= 45) P.fall = f;
    var c = parseInt(q.get("cyc"), 10); if (c >= 80 && c <= 110) P.cyc = c;
  })();
  function savePlan() { store(PKEY, P); }
  function options() {
    var base = toMin(P.time), out = [];
    [6, 5, 4, 3].forEach(function (n) {
      var sleep = n * P.cyc, bed = P.mode === "wake" ? base - P.fall - sleep : base, wake = P.mode === "wake" ? base : base + P.fall + sleep;
      out.push({ n: n, sleep: sleep, bed: toStr(bed), wake: toStr(wake), show: P.mode === "wake" ? toStr(bed) : toStr(wake) });
    });
    return out;
  }
  function plan() {
    var o = options();
    if (P.sel == null || !o.some(function (x) { return x.n === P.sel; })) P.sel = P.cyc * 5 >= 420 ? 5 : 6;
    return o.filter(function (x) { return x.n === P.sel; })[0];
  }
  function renderOpts() {
    $("timeLbl").textContent = P.mode === "wake" ? "明天起床時間" : "今晚上床時間";
    $("nowBtn").hidden = P.mode !== "bed";
    $("timeIn").value = P.time; $("fallIn").value = P.fall; $("fallOut").textContent = P.fall + " 分鐘";
    $("cycIn").value = P.cyc; $("cycOut").textContent = P.cyc + " 分鐘";
    document.querySelectorAll(".mode button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === P.mode); });
    var sel = plan();
    $("opts").innerHTML = options().map(function (o) {
      var good = o.sleep >= 420 && o.sleep <= 600;
      return '<button type="button" class="opt' + (good ? " good" : "") + '" data-n="' + o.n + '" aria-pressed="' + (o.n === sel.n) + '"><div class="c">' + (P.mode === "wake" ? "上床" : "鬧鐘") + '</div><div class="tm">' + o.show + '</div><div class="c">' + o.n + " 個週期・睡 " + dur(o.sleep) + '</div><span class="tag">' + (good ? "睡滿 7 小時" : o.sleep > 600 ? "睡很久" : "睡太少") + "</span></button>";
    }).join("");
  }
  function drawNight(o) {
    var total = P.fall + o.sleep, W = 1000, k = W / total, svg = "", x = 0;
    function rect(x0, w, y, h, c) { return '<rect x="' + x0.toFixed(2) + '" y="' + y + '" width="' + Math.max(w, 0).toFixed(2) + '" height="' + h + '" fill="' + c + '"/>'; }
    if (P.fall) { svg += rect(0, P.fall * k, 6, 54, "#3b3f78"); x = P.fall * k; }
    for (var i = 0; i < o.n; i++) {
      var f = o.n > 1 ? i / (o.n - 1) : 0, deep = 0.35 - 0.27 * f, rem = 0.15 + 0.2 * f, light = 1 - deep - rem, cw = P.cyc * k;
      svg += rect(x, cw * light * 0.5, 22, 38, "#8a7cf0") + rect(x + cw * light * 0.5, cw * deep, 38, 22, "#5b4bd1") + rect(x + cw * (light * 0.5 + deep), cw * light * 0.5, 22, 38, "#8a7cf0") + rect(x + cw * (light + deep), cw * rem, 6, 54, "#ff9ec7");
      if (i > 0) svg += '<line x1="' + x.toFixed(2) + '" x2="' + x.toFixed(2) + '" y1="0" y2="66" stroke="#14173b" stroke-width="3"/>';
      x += cw;
    }
    $("bar").innerHTML = svg;
    var title = o.bed + " 上床 → " + o.wake + " 起床，" + o.n + " 個週期";
    $("bar").setAttribute("aria-label", title); $("nightTitle").textContent = title + "（簡化示意）";
    var ax = ""; for (var j = 0; j <= 4; j++) ax += "<span>" + toStr(toMin(o.bed) + Math.round(total * j / 4)) + "</span>";
    $("axis").innerHTML = ax;
  }

  /* ================= 咖啡因（原「咖啡因時鐘」，資料格式相同） ================= */
    var ICONS = {
    cup: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3c-.8 1 .8 2 0 3M12 3c-.8 1 .8 2 0 3"/></svg>',
    shot: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h9v3a4.5 4.5 0 0 1-9 0z"/><path d="M16 11h1.5a1.8 1.8 0 0 1 0 3.6H16"/><path d="M4 20h15"/></svg>',
    jar: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="15" rx="2"/><path d="M8 3h8v3H8z"/><path d="M9 12h6"/></svg>',
    tea: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h12v3a6 6 0 0 1-12 0z"/><path d="M17 11.5h1.5a2 2 0 0 1 0 4H17"/><path d="M11 10V5"/><rect x="9.5" y="2.5" width="3" height="3" rx=".5"/><path d="M3 21h16"/></svg>',
    leaf: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19l8-8"/></svg>',
    can: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5h10l-1 2v11l1 2H7l1-2V7z"/><path d="M10 3h4"/><path d="M8 10h8"/></svg>',
    bolt: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v16H7z"/><path d="M12.5 7l-3 5h4l-3 5"/></svg>',
    vial: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v4l-2 2v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-2V3"/><path d="M8 13h8"/></svg>',
    pen: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>'
  };
  // Caffeine per serving: Mayo Clinic table (custom = user-entered)
  var DRINKS = [
    { id: "brew", mg: 96, ml: 237, oz: "8", ic: "cup" },
    { id: "esp", mg: 63, ml: 30, oz: "1", ic: "shot" },
    { id: "inst", mg: 62, ml: 237, oz: "8", ic: "jar" },
    { id: "black", mg: 48, ml: 237, oz: "8", ic: "tea" },
    { id: "green", mg: 29, ml: 237, oz: "8", ic: "leaf" },
    { id: "cola", mg: 33, ml: 237, oz: "8", ic: "can" },
    { id: "energy", mg: 79, ml: 237, oz: "8", ic: "bolt" },
    { id: "eshot", mg: 200, ml: 60, oz: "2", ic: "vial" },
    { id: "custom", mg: 0, ml: 0, oz: "", ic: "pen" }
  ];

  var NAMES = { brew: "美式／濾泡咖啡", esp: "義式濃縮一份", inst: "即溶咖啡", black: "紅茶", green: "綠茶", cola: "可樂", energy: "能量飲料", eshot: "能量小瓶（shot）", custom: "自訂" };
  var LASTFOR = { brew: "一杯美式／濾泡咖啡", esp: "一份義式濃縮", black: "一杯紅茶", green: "一杯綠茶" };
  var DAY0 = 360, ABS = 45, DKEY = "dssass-caffeineclock-data";
  var C = { drinks: [], bed: "23:00", hl: 5, thr: 50, sel: "brew", mult: 1 };
  function todayKey() { var d = new Date(); if (d.getHours() < 6) d.setDate(d.getDate() - 1); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function parseHM(s) { var m = /^(\d{1,2}):(\d{2})/.exec(s || ""); if (!m) return null; var v = (+m[1]) * 60 + (+m[2]); if (v < DAY0) v += 1440; return v; }
  function fmt(min) { min = Math.round(min) % 1440; if (min < 0) min += 1440; return Math.floor(min / 60) + ":" + pad(min % 60); }
  function nowMin() { var d = new Date(), v = d.getHours() * 60 + d.getMinutes(); if (v < DAY0) v += 1440; return v; }
  (function () {
    var o = load(DKEY, null);
    if (o && typeof o === "object") {
      if (o.hl >= 3 && o.hl <= 7) C.hl = +o.hl;
      if (o.thr >= 5 && o.thr <= 300) C.thr = +o.thr;
      if (o.day === todayKey() && Array.isArray(o.drinks)) C.drinks = o.drinks.filter(function (d) { return d && typeof d.t === "number" && d.mg > 0; });
    }
  })();
  function saveCaf() { store(DKEY, { day: todayKey(), drinks: C.drinks, bed: C.bed, hl: C.hl, thr: C.thr }); }
  function one(mg, t0, t) { var dt = t - t0; if (dt <= 0) return 0; return mg * (dt < ABS ? dt / ABS : 1) * Math.pow(2, -dt / (C.hl * 60)); }
  function level(t, extra) { var s = 0; C.drinks.forEach(function (d) { s += one(d.mg, d.t, t); }); if (extra) s += one(extra.mg, extra.t, t); return s; }
  function bedMin() { var b = parseHM(C.bed); return b === null ? 1380 : b; }
  function nightPeak(extra) { var b = bedMin(), m = 0; for (var t = b; t <= b + 90; t += 5) { var v = level(t, extra); if (v > m) m = v; } return m; }
  function dropTime(thr) { var last = DAY0; C.drinks.forEach(function (d) { if (d.t + ABS > last) last = d.t + ABS; }); for (var t = Math.max(last, bedMin()); t <= 1800; t += 5) if (level(t) <= thr) return t; return null; }
  function lastCall(id) {
    var d = DRINKS.filter(function (x) { return x.id === id; })[0];
    if (nightPeak() > C.thr) return null;
    for (var tm = bedMin(); tm >= DAY0; tm -= 5) if (nightPeak({ mg: d.mg, t: tm }) <= C.thr) return tm;
    return null;
  }
  function curMg() { var d = DRINKS.filter(function (x) { return x.id === C.sel; })[0]; if (d.id === "custom") return Math.max(0, Math.min(1000, Math.round(+$("mgIn").value || 0))); return Math.round(d.mg * C.mult); }
  function renderDrinks() {
    $("drinks").innerHTML = DRINKS.map(function (d) { return '<button type="button" data-id="' + d.id + '" aria-pressed="' + (d.id === C.sel) + '">' + ICONS[d.ic] + "<b>" + NAMES[d.id] + "</b><span>" + (d.id === "custom" ? "自己輸入" : d.ml + " ml・" + d.mg + " 毫克") + "</span></button>"; }).join("");
    $("mgWrap").hidden = C.sel !== "custom"; $("multWrap").hidden = C.sel === "custom";
    document.querySelectorAll("#mult button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.m === C.mult); });
  }
  function renderCaf() {
    var now = nowMin(), bed = bedMin(), tot = C.drinks.reduce(function (a, d) { return a + d.mg; }, 0), atBed = nightPeak();
    $("nowMg").innerHTML = Math.round(level(now)) + "<small>毫克</small>"; $("bedMg").innerHTML = Math.round(atBed) + "<small>毫克</small>"; $("totMg").innerHTML = tot + "<small>毫克</small>";
    var v = $("verdict");
    if (!C.drinks.length) { v.className = "verdict none"; v.textContent = "今天還沒有咖啡因紀錄。"; }
    else if (atBed <= C.thr) { v.className = "verdict"; v.textContent = "上床時低於 " + C.thr + " 毫克，咖啡大致已經退了。" + (tot > 400 ? " 不過今天總量已超過 FDA 的 400 毫克。" : ""); }
    else { var dt = dropTime(C.thr); v.className = "verdict " + (dt ? "mid" : "bad"); v.textContent = dt ? "上床時還高於門檻，大約 " + fmt(dt) + " 才會降到門檻以下。" : "上床時還高於門檻，而且要到明天 6:00 以後才會降下來。"; }
    var arr = C.drinks.slice().sort(function (a, b) { return a.t - b.t; });
    $("log").innerHTML = arr.length ? arr.map(function (d) { return '<li><span class="tm">' + fmt(d.t) + "</span><span>" + esc(NAMES[d.kind] || "自訂") + (d.mult && d.mult !== 1 ? " ×" + d.mult : "") + '</span><span class="mg">' + d.mg + ' 毫克</span><button type="button" data-uid="' + d.uid + '" aria-label="刪除這杯">✕</button></li>'; }).join("") : '<li class="empty">還沒有紀錄。選一種飲料、設好時間，按「加入」。</li>';
    $("lastcall").innerHTML = ["brew", "esp", "black", "green"].map(function (id) {
      var t = lastCall(id), d = DRINKS.filter(function (x) { return x.id === id; })[0];
      return "<div><span>" + LASTFOR[id] + "（" + d.mg + " 毫克）</span>" + (t === null ? '<b class="no">今天不要再喝了</b>' : "<b>" + (t >= bed ? "睡前都可以" : fmt(t)) + "</b>") + "</div>";
    }).join("");
    $("thrOut").textContent = C.thr + " 毫克"; $("hlOut").textContent = C.hl + " 小時"; $("thrIn").value = C.thr; $("hlIn").value = C.hl;
    drawChart();
  }
  function drawChart() {
    var c = $("chart"), W = Math.round(Math.min(720, Math.max(300, c.parentNode.clientWidth || 640))), H = W < 500 ? 200 : 230, L = 34, R = 10, Tp = 10, B = 24;
    c.setAttribute("viewBox", "0 0 " + W + " " + H);
    var x0 = DAY0, x1 = DAY0 + 1440, pts = [], maxV = 0;
    for (var m = x0; m <= x1; m += 5) { var v = level(m); pts.push([m, v]); if (v > maxV) maxV = v; }
    var top = Math.max(100, C.thr * 1.6, Math.ceil(maxV * 1.15 / 50) * 50);
    function X(m) { return L + (m - x0) / (x1 - x0) * (W - L - R); }
    function Y(v) { return Tp + (1 - v / top) * (H - Tp - B); }
    var s = "";
    for (var g = 0; g <= top; g += top > 200 ? 100 : 50) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="rgba(255,255,255,.07)"/><text x="' + (L - 6) + '" y="' + (Y(g) + 4) + '" fill="rgba(239,237,255,.45)" font-size="11" text-anchor="end">' + g + "</text>";
    for (var h = 6; h <= 30; h += 6) s += '<text x="' + X(h * 60) + '" y="' + (H - 6) + '" fill="rgba(239,237,255,.45)" font-size="11" text-anchor="middle">' + (h % 24) + ":00</text>";
    var bed = bedMin(), wake = parseHM(plan().wake);
    s += '<rect x="' + X(bed) + '" y="' + Tp + '" width="' + Math.max(0, X(Math.min(x1, wake < bed ? wake + 1440 : wake)) - X(bed)) + '" height="' + (H - Tp - B) + '" fill="rgba(185,180,255,.08)"/>';
    s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(C.thr) + '" y2="' + Y(C.thr) + '" stroke="#8fdcb4" stroke-dasharray="4 4"/>';
    var d = "M" + pts.map(function (p) { return X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join("L");
    s += '<path d="' + d + "L" + X(x1) + " " + Y(0) + "L" + X(x0) + " " + Y(0) + 'Z" fill="rgba(255,182,97,.18)"/><path d="' + d + '" fill="none" stroke="#ffb661" stroke-width="2"/>';
    s += '<line x1="' + X(bed) + '" x2="' + X(bed) + '" y1="' + Tp + '" y2="' + (H - B) + '" stroke="#b9b4ff" stroke-width="1.5"/><text x="' + (X(bed) + 4) + '" y="' + (Tp + 12) + '" fill="#b9b4ff" font-size="11">上床</text>';
    var n = nowMin(); s += '<circle cx="' + X(n) + '" cy="' + Y(level(n)) + '" r="4" fill="#fff"/>';
    c.innerHTML = s;
  }
  function bindCaf() {
    $("drinks").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (!b) return; C.sel = b.dataset.id; renderDrinks(); });
    $("mult").addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (!b) return; C.mult = +b.dataset.m; renderDrinks(); });
    var n = new Date(); $("dTime").value = pad(n.getHours()) + ":" + pad(n.getMinutes());
    $("addDrink").addEventListener("click", function () {
      var mg = curMg(), tm = parseHM($("dTime").value);
      if (!(mg > 0)) { toast("請輸入咖啡因毫克數"); return; }
      if (tm === null) { toast("請選擇時間"); return; }
      C.drinks.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind: C.sel, mult: C.sel === "custom" ? 1 : C.mult, mg: mg, t: tm });
      saveCaf(); renderAll(); toast("已加入" + NAMES[C.sel] + "（" + mg + " 毫克）");
    });
    $("log").addEventListener("click", function (e) { var b = e.target.closest("[data-uid]"); if (!b) return; C.drinks = C.drinks.filter(function (d) { return d.uid !== b.dataset.uid; }); saveCaf(); renderAll(); });
    $("thrIn").addEventListener("input", function () { C.thr = +this.value; saveCaf(); renderAll(); });
    $("hlIn").addEventListener("input", function () { C.hl = +this.value; saveCaf(); renderAll(); });
    addEventListener("resize", function () { clearTimeout(drawChart.t); drawChart.t = setTimeout(drawChart, 150); });
  }

  /* ================= 今晚時間表 ================= */
  function renderLine() {
    var o = plan(), now = nowMin(), bed = parseHM(o.bed), wake = parseHM(o.wake); if (wake <= bed) wake += 1440;
    var lc = lastCall("brew"), items = [];
    if (lc === null) items.push({ t: null, cls: "caf", b: "今天不要再喝咖啡了", s: "照目前的紀錄，上床時體內咖啡因已經超過你的門檻。", a: "#caffeine" });
    else if (lc < bed) items.push({ t: lc, cls: "caf", b: "最後一杯咖啡", s: "這之後再喝一杯美式，上床時就會超過 " + C.thr + " 毫克。", a: "#caffeine" });
    items.push({ t: bed - 20, cls: "", b: "放下手機，做幾分鐘呼吸", s: "4-7-8 呼吸做 4 次大約 1 分半。", a: "#breath" });
    items.push({ t: bed, cls: "bed", b: "上床", s: "預計 " + P.fall + " 分鐘內睡著" });
    items.push({ t: bed + P.fall, cls: "", b: "睡著", s: o.n + " 個週期・睡 " + dur(o.sleep) });
    items.push({ t: wake, cls: "wake", b: "起床", s: "剛好在第 " + o.n + " 個週期結束時", a: "#cycles" });
    $("line").innerHTML = items.map(function (it) {
      var past = it.t !== null && it.t < now && it.cls !== "wake" && P.mode === "wake";
      return '<li class="' + it.cls + (past ? " past" : "") + '"><span class="tm">' + (it.t === null ? "—" : toStr(it.t)) + '</span><span class="pip"></span><span><b>' + it.b + "</b><small>" + it.s + "</small>" + (it.a ? '<a href="' + it.a + '">看細節</a>' : "") + "</span></li>";
    }).join("");
    $("tnSub").textContent = (P.mode === "wake" ? "明天 " + o.wake + " 起床" : "今晚 " + o.bed + " 上床") + "，睡 " + o.n + " 個週期。";
  }

  /* ================= 睡前呼吸（原「呼吸節奏練習」） ================= */
  var PRESETS = { "478": [4, 7, 8, 0], box: [4, 4, 4, 4], slow: [5, 0, 5, 0] };
  var PATNAME = { "478": "4-7-8", box: "箱式", slow: "慢呼吸" };
  var PATDESC = {
    "478": "<strong>4-7-8 呼吸</strong>：用鼻子安靜吸氣 4 拍、憋氣 7 拍、用嘴巴吐氣 8 拍。由 Andrew Weil 醫師推廣，一般一回做 4 次。憋不住的話可以數快一點，維持 4:7:8 的比例就好。",
    box: "<strong>箱式呼吸</strong> 4·4·4·4：吸 4 秒、停 4 秒、吐 4 秒、再停 4 秒。4 秒太長的話，可以先從每段 2 或 3 秒開始。",
    slow: "<strong>慢呼吸</strong> 5·5：吸 5 秒、吐 5 秒，等於每分鐘 6 次。"
  };
  var BKEY = "dssass-breathpace-set", B = { p: "478", custom: [4, 2, 6, 0], len: "c4", sound: false };
  (function () { var o = load(BKEY, null); if (o && typeof o === "object") { if (o.p in PRESETS) B.p = o.p; if (Array.isArray(o.custom) && o.custom.length === 4) B.custom = o.custom; if (["c4", "60", "180", "300"].indexOf(o.len) >= 0) B.len = o.len; B.sound = !!o.sound; } })();
  function saveB() { store(BKEY, B); }
  var LENS = [["c4", "4 次"], ["60", "1 分鐘"], ["180", "3 分鐘"], ["300", "5 分鐘"]];
  function pat() { return PRESETS[B.p].slice(); }
  function cycLen(p) { return p[0] + p[1] + p[2] + p[3]; }
  function target(p) { return B.len === "c4" ? 4 : Math.max(1, Math.round(+B.len / cycLen(p))); }
  function phaseAt(t, p) { var Lc = cycLen(p), cy = Math.floor(t / Lc), r = t - cy * Lc, acc = 0; for (var i = 0; i < 4; i++) { if (p[i] <= 0) continue; if (r < acc + p[i]) return { phase: i, frac: (r - acc) / p[i], remain: p[i] - (r - acc), cycle: cy }; acc += p[i]; } return { phase: 3, frac: 1, remain: 0, cycle: cy }; }
  function scaleFor(ph) { var lo = .55, hi = 1, e = function (x) { return .5 - .5 * Math.cos(Math.PI * x); }; return ph.phase === 0 ? lo + (hi - lo) * e(ph.frac) : ph.phase === 1 ? hi : ph.phase === 2 ? hi - (hi - lo) * e(ph.frac) : lo; }
  var PH = ["吸氣", "停住", "吐氣", "停住"], TONES = [392, 523.25, 329.63, 523.25], CIRC = 295.3, LEAD = 3;
  var running = false, t0 = 0, raf = 0, lastKey = "", audio = null;
  function tone(f) { if (!B.sound) return; try { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); var o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.12, n + .08); g.gain.exponentialRampToValueAtTime(.0001, n + 1.1); o.connect(g); g.connect(audio.destination); o.start(n); o.stop(n + 1.2); } catch (e) { /* 不支援 */ } }
  function mmss(s) { s = Math.floor(s); return Math.floor(s / 60) + ":" + pad(s % 60); }
  function frame() {
    if (!running) return;
    var p = pat(), el = (performance.now() - t0) / 1000, orb = $("orb");
    if (el < LEAD) { $("phase").textContent = "準備"; $("count").textContent = String(Math.ceil(LEAD - el)); raf = requestAnimationFrame(frame); return; }
    var bt = el - LEAD, end = target(p) * cycLen(p);
    if (bt >= end) { stop(true, target(p), end); return; }
    var ph = phaseAt(bt, p), key = ph.cycle + ":" + ph.phase;
    if (key !== lastKey) { lastKey = key; tone(TONES[ph.phase]); $("phase").textContent = PH[ph.phase]; }
    $("count").textContent = String(Math.max(1, Math.ceil(ph.remain - 1e-6)));
    orb.style.transform = "translate(-50%,-50%) scale(" + scaleFor(ph).toFixed(4) + ")";
    $("ring").style.strokeDashoffset = (CIRC * (1 - bt / end)).toFixed(2);
    $("elapsed").textContent = mmss(bt); $("cyc").textContent = ph.cycle + (ph.phase >= 2 ? 1 : 0);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (B.sound && !audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } } running = true; lastKey = ""; t0 = performance.now(); $("go").textContent = "停止"; raf = requestAnimationFrame(frame); }
  function stop(done, c, secs) {
    running = false; cancelAnimationFrame(raf); $("go").textContent = done ? "再來一次" : "開始";
    $("orb").style.transform = "translate(-50%,-50%) scale(.55)"; $("ring").style.strokeDashoffset = done ? 0 : CIRC;
    $("phase").textContent = done ? "完成" : "準備好了"; $("count").textContent = "";
    if (done) { $("cyc").textContent = c; $("elapsed").textContent = mmss(secs); tone(261.63); toast("完成：" + mmss(secs) + " 內呼吸了 " + c + " 次。"); }
  }
  function renderBreath() {
    $("pats").innerHTML = Object.keys(PRESETS).map(function (k) { return '<button type="button" data-p="' + k + '" aria-pressed="' + (B.p === k) + '">' + PATNAME[k] + "</button>"; }).join("");
    $("patdesc").innerHTML = PATDESC[B.p];
    $("lens").innerHTML = LENS.map(function (l) { return '<button type="button" data-l="' + l[0] + '" aria-pressed="' + (B.len === l[0]) + '">' + l[1] + "</button>"; }).join("");
    $("snd").checked = B.sound;
  }
  function bindBreath() {
    $("pats").addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (!b) return; if (running) stop(false); B.p = b.dataset.p; saveB(); renderBreath(); });
    $("lens").addEventListener("click", function (e) { var b = e.target.closest("[data-l]"); if (!b) return; if (running) stop(false); B.len = b.dataset.l; saveB(); renderBreath(); });
    $("snd").addEventListener("change", function () { B.sound = this.checked; saveB(); });
    $("go").addEventListener("click", function () { if (running) stop(false); else start(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden && running) stop(false); });
  }

  /* ================= 啟動 ================= */
  function renderAll() {
    var o = plan(); C.bed = o.bed; saveCaf(); savePlan();
    renderOpts(); drawNight(o); renderCaf(); renderLine();
  }
  document.querySelector(".mode").addEventListener("click", function (e) { var b = e.target.closest("[data-mode]"); if (!b) return; P.mode = b.dataset.mode; P.sel = null; if (P.mode === "bed") { var d = new Date(); P.time = pad(d.getHours()) + ":" + pad(d.getMinutes()); } else P.time = "07:00"; renderAll(); });
  $("timeIn").addEventListener("change", function () { if (/^\d{2}:\d{2}$/.test(this.value)) { P.time = this.value; renderAll(); } });
  $("nowBtn").addEventListener("click", function () { var d = new Date(); P.time = pad(d.getHours()) + ":" + pad(d.getMinutes()); renderAll(); toast("上床時間設為現在"); });
  $("fallIn").addEventListener("input", function () { P.fall = +this.value; renderAll(); });
  $("cycIn").addEventListener("input", function () { P.cyc = +this.value; renderAll(); });
  $("opts").addEventListener("click", function (e) { var b = e.target.closest("[data-n]"); if (!b) return; P.sel = +b.dataset.n; renderAll(); });
  bindCaf(); bindBreath(); renderDrinks(); renderBreath(); renderAll();
  setInterval(function () { renderCaf(); renderLine(); }, 60000);
})();
