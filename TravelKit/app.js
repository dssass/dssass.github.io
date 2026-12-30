/* 旅行準備：時差、插頭電壓、日出日落、小費、打包清單、旅伴分帳 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var RAD = Math.PI / 180;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function svgI(p) { return '<svg class="i" viewBox="0 0 24 24">' + p + "</svg>"; }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 無痕模式 */ } }
  var tt;
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function copy(text, msg) {
    var done = function () { toast(msg); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("無法自動複製"); } ta.remove(); }
  }

  /* ================= 城市資料 ================= */
  var DB = window.TRAVEL_DB || { countries: {}, cities: [] };
  var zhRegion = null; try { zhRegion = new Intl.DisplayNames(["zh-TW"], { type: "region" }); } catch (e) { /* 舊瀏覽器 */ }
  var CZH = {};
  function countryZh(cc) { if (!(cc in CZH)) { var n = ""; try { n = zhRegion ? zhRegion.of(cc) : ""; } catch (e) { n = ""; } CZH[cc] = n && n !== cc ? n : ((DB.countries[cc] || [cc])[0]); } return CZH[cc]; }
  var tzOK = {};
  function tzSupported(tz) { if (!(tz in tzOK)) { try { new Intl.DateTimeFormat("en", { timeZone: tz }).format(0); tzOK[tz] = true; } catch (e) { tzOK[tz] = false; } } return tzOK[tz]; }
  function fold(v) { return String(v || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/臺/g, "台").toLowerCase(); }
  var CITIES = [], BY = {};
  DB.cities.forEach(function (r) {
    if (!tzSupported(r[5])) return;
    var c = { id: r[0], en: r[1], zh: r[2], lat: r[3], lon: r[4], tz: r[5], cc: r[6], pop: r[7], cap: !!r[9] };
    c.s = fold([r[1], r[2], r[8], r[0], countryZh(r[6]), (DB.countries[r[6]] || [""])[0], r[6]].join(" "));
    c.n1 = fold(r[1]); c.n2 = fold(r[2]);
    CITIES.push(c); BY[c.id] = c;
  });
  CITIES.sort(function (a, b) { return b.pop - a.pop; });
  function searchCities(q) {
    var f = fold(q).trim(); if (!f) return [];
    var words = f.split(/\s+/), out = [];
    for (var i = 0; i < CITIES.length && out.length < 400; i++) {
      var c = CITIES[i];
      if (words.every(function (w) { return c.s.indexOf(w) >= 0; })) out.push(c);
    }
    out.forEach(function (c) { c.rank = (c.n1 === f || c.n2 === f ? 0 : (c.n1.indexOf(f) === 0 || c.n2.indexOf(f) === 0) ? 1 : 2); });
    out.sort(function (a, b) { return a.rank - b.rank || (b.cap - a.cap) * 0 || b.pop - a.pop; });
    return out.slice(0, 8);
  }
  function cityName(c) { return c.zh || c.en; }

  /* ================= 行程 ================= */
  var TKEY = "dssass-travel-trip-v1";
  var trip = load(TKEY, { from: "taipei", to: null, start: "", end: "" });
  if (!BY[trip.from]) trip.from = "taipei";
  if (trip.to && !BY[trip.to]) trip.to = null;
  function saveTrip() { store(TKEY, trip); }
  function FROM() { return BY[trip.from] || CITIES[0]; }
  function TO() { return trip.to ? BY[trip.to] : null; }
  function parseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? [+m[1], +m[2], +m[3]] : null; }
  function tripDays() {
    var a = parseDate(trip.start), b = parseDate(trip.end); if (!a || !b) return null;
    var n = Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 864e5) + 1;
    return n >= 1 ? n : null;
  }

  /* ================= 時區工具 ================= */
  var FC = {};
  function parts(ms, tz) {
    if (!FC[tz]) FC[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" });
    var p = {}; FC[tz].formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { y: +p.year, m: +p.month, d: +p.day, h: (+p.hour) % 24, min: +p.minute, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
  }
  function offMin(tz, ms) { var p = parts(ms, tz); return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(ms / 60000) * 60000) / 60000); }
  function hhmm(ms, tz) { var p = parts(ms, tz); return pad(p.h) + ":" + pad(p.min); }
  function pad(n) { return String(n).padStart(2, "0"); }
  var WD = "日一二三四五六";
  function diffText(min) {
    if (!min) return "沒有時差";
    var h = Math.abs(min) / 60, s = (h % 1 ? h.toFixed(h * 4 % 1 ? 2 : 1).replace(/\.?0+$/, "") : String(h));
    return (min > 0 ? "快 " : "慢 ") + s + " 小時";
  }
  function signedH(min) { var h = min / 60; var s = (h % 1 ? (Math.round(h * 100) / 100) : h); return (min > 0 ? "+" : min < 0 ? "−" : "±") + Math.abs(s); }

  /* ================= 插頭資料（原「插頭與電壓」工具） ================= */
    var C = {
    TW: ["Taiwan", "台灣", "AB", [110], [60]],
    JP: ["Japan", "日本", "AB", [100], [50, 60]],
    KR: ["South Korea", "韓國", "CF", [220], [60]],
    CN: ["China (mainland)", "中國大陸", "ACI", [220], [50]],
    HK: ["Hong Kong", "香港", "G", [220], [50]],
    MO: ["Macau", "澳門", "DGM", [220], [50]],
    SG: ["Singapore", "新加坡", "G", [230], [50]],
    MY: ["Malaysia", "馬來西亞", "G", [240], [50]],
    TH: ["Thailand", "泰國", "ABCO", [230], [50]],
    VN: ["Vietnam", "越南", "ACF", [220], [50]],
    PH: ["Philippines", "菲律賓", "ABC", [220], [60]],
    ID: ["Indonesia", "印尼", "CF", [230], [50]],
    KH: ["Cambodia", "柬埔寨", "ACG", [230], [50]],
    IN: ["India", "印度", "CDM", [230], [50]],
    NP: ["Nepal", "尼泊爾", "CDM", [230], [50]],
    LK: ["Sri Lanka", "斯里蘭卡", "DG", [230], [50]],
    MV: ["Maldives", "馬爾地夫", "CDGJKL", [230], [50]],
    AE: ["United Arab Emirates", "阿拉伯聯合大公國", "CDG", [230], [50]],
    IL: ["Israel", "以色列", "CHM", [230], [50]],
    TR: ["Turkey", "土耳其", "CF", [230], [50]],
    EG: ["Egypt", "埃及", "CF", [220], [50]],
    MA: ["Morocco", "摩洛哥", "CE", [220], [50]],
    ZA: ["South Africa", "南非", "CDMN", [230], [50]],
    AU: ["Australia", "澳洲", "I", [230], [50]],
    NZ: ["New Zealand", "紐西蘭", "I", [230], [50]],
    US: ["United States", "美國", "AB", [120], [60]],
    CA: ["Canada", "加拿大", "AB", [120], [60]],
    MX: ["Mexico", "墨西哥", "AB", [127], [60]],
    BR: ["Brazil", "巴西", "CN", [127, 220], [60]],
    AR: ["Argentina", "阿根廷", "CI", [220], [50]],
    CL: ["Chile", "智利", "CL", [220], [50]],
    PE: ["Peru", "秘魯", "AC", [220], [60]],
    GB: ["United Kingdom", "英國", "G", [230], [50]],
    IE: ["Ireland", "愛爾蘭", "G", [230], [50]],
    FR: ["France", "法國", "CE", [230], [50]],
    BE: ["Belgium", "比利時", "CE", [230], [50]],
    DE: ["Germany", "德國", "CF", [230], [50]],
    NL: ["Netherlands", "荷蘭", "CF", [230], [50]],
    AT: ["Austria", "奧地利", "CF", [230], [50]],
    CH: ["Switzerland", "瑞士", "CJ", [230], [50]],
    IT: ["Italy", "義大利", "CFL", [230], [50]],
    ES: ["Spain", "西班牙", "CF", [230], [50]],
    PT: ["Portugal", "葡萄牙", "CF", [230], [50]],
    GR: ["Greece", "希臘", "CF", [230], [50]],
    CZ: ["Czechia", "捷克", "CE", [230], [50]],
    PL: ["Poland", "波蘭", "CE", [230], [50]],
    HU: ["Hungary", "匈牙利", "CF", [230], [50]],
    DK: ["Denmark", "丹麥", "CEFK", [230], [50]],
    SE: ["Sweden", "瑞典", "CF", [230], [50]],
    NO: ["Norway", "挪威", "CF", [230], [50]],
    FI: ["Finland", "芬蘭", "CF", [230], [50]],
    IS: ["Iceland", "冰島", "CF", [230], [50]]
  };
  var FITS = { A: "ABO", B: "B", C: "CEFHJKLNO", D: "D", E: "EF", F: "FE", G: "G", H: "H", I: "I", J: "J", K: "K", L: "L", M: "M", N: "N", O: "O" };
  function fits(p, sockets) { return sockets.split("").some(function (s) { return FITS[p].indexOf(s) >= 0; }); }

  function plugInfo() {
    var a = FROM(), b = TO(); if (!b) return null;
    var A = C[a.cc], B = C[b.cc];
    var r = { from: a, to: b, A: A, B: B };
    if (!A || !B) { r.missing = !A ? a.cc : b.cc; return r; }
    if (a.cc === b.cc) { r.same = true; return r; }
    var home = A[2].split(""), sockets = B[2];
    var ok = home.filter(function (p) { return fits(p, sockets); });
    r.plug = ok.length === home.length ? "ok" : ok.length ? "mid" : "bad";
    r.need = sockets.split("");
    var va = A[3], vb = B[3];
    if (vb.length > 1) r.volt = "mix";
    else if (Math.abs(va[0] - vb[0]) <= 10) r.volt = va[0] === vb[0] ? "ok" : "near";
    else r.volt = vb[0] > va[0] ? "up" : "down";
    r.hz = A[4].join("/") === B[4].join("/") ? "ok" : "diff";
    return r;
  }
  function vtxt(v) { return v.map(function (x) { return x + "V"; }).join("／"); }
  function htxt(v) { return v.map(function (x) { return x + "Hz"; }).join("／"); }
  function types(arr) { return "Type " + arr.join("／"); }

  /* ================= 日出日落（NOAA，原「世界日出日落」工具） ================= */
  function sunAt(jd) {
    var T = (jd - 2451545) / 36525;
    var L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var Cc = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * RAD) * 0.000289;
    var om = 125.04 - 1934.136 * T;
    var lam = L0 + Cc - 0.00569 - 0.00478 * Math.sin(om * RAD);
    var eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(om * RAD);
    var decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lam * RAD));
    var y = Math.pow(Math.tan(eps * RAD / 2), 2);
    var eot = 4 / RAD * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
    return { decl: decl, eot: eot };
  }
  function hourAngle(lat, decl) {
    var c = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
    if (c > 1) return -1; if (c < -1) return 999; return Math.acos(c) / RAD;
  }
  function solarDayRaw(y, m, d, c) {
    var base = Date.UTC(y, m - 1, d), jd0 = base / 86400000 + 2440587.5;
    var s = sunAt(jd0 + 0.5 - c.lon / 360), noon = 720 - 4 * c.lon - s.eot;
    s = sunAt(jd0 + noon / 1440); noon = 720 - 4 * c.lon - s.eot;
    var ha = hourAngle(c.lat, s.decl), out = { noon: base + noon * 60000, polar: null };
    if (ha < 0) { out.polar = "night"; out.len = 0; return out; }
    if (ha > 180) { out.polar = "day"; out.len = 1440; return out; }
    function edge(sign) {
      var t = noon + sign * 4 * ha;
      for (var i = 0; i < 2; i++) { var ss = sunAt(jd0 + t / 1440), h = hourAngle(c.lat, ss.decl); if (h < 0 || h > 180) break; t = 720 - 4 * c.lon - ss.eot + sign * 4 * h; }
      return t;
    }
    var r = edge(-1), st = edge(1);
    out.rise = base + r * 60000; out.set = base + st * 60000; out.len = st - r;
    return out;
  }
  // y/m/d 是目的地的當地日期
  function solarDay(y, m, d, c) {
    var res = solarDayRaw(y, m, d, c), want = Date.UTC(y, m - 1, d), cal = [y, m, d];
    for (var k = 0; k < 2; k++) {
      var p = parts(res.noon, c.tz), off = Math.round((want - Date.UTC(p.y, p.m - 1, p.d)) / 864e5);
      if (!off) break;
      var adj = new Date(Date.UTC(cal[0], cal[1] - 1, cal[2] + off)); cal = [adj.getUTCFullYear(), adj.getUTCMonth() + 1, adj.getUTCDate()];
      res = solarDayRaw(cal[0], cal[1], cal[2], c);
    }
    return res;
  }
  function lenTxt(min) { min = Math.round(min); return Math.floor(min / 60) + " 小時 " + (min % 60) + " 分"; }
  function sunDays() {
    var c = TO(); if (!c) return [];
    var a = parseDate(trip.start), n = tripDays();
    if (!a) { var p = parts(Date.now(), c.tz); a = [p.y, p.m, p.d]; n = 1; }
    n = Math.min(n || 1, 31);
    var out = [];
    for (var i = 0; i < n; i++) {
      var dt = new Date(Date.UTC(a[0], a[1] - 1, a[2] + i)), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
      out.push({ y: y, m: m, d: d, wd: dt.getUTCDay(), s: solarDay(y, m, d, c) });
    }
    return out;
  }

  /* ================= 小費資料（原「美國小費」工具） ================= */
    var TIP_ICON = {
    dine: '<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M17 3c-2 2-2 6 0 8v10"/>',
    buffet: '<path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 6V4M2 19h20"/>',
    bar: '<path d="M5 4h14l-7 8zM12 12v7M8 20h8"/>',
    takeout: '<path d="M5 8h14l-1.5 12h-11zM9 8V6a3 3 0 0 1 6 0v2"/>',
    delivery: '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h7M3 12h9l2-5h3l3 5v5"/>',
    coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3"/>',
    house: '<path d="M3 20V9l9-5 9 5v11M9 20v-6h6v6"/>',
    bell: '<path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 9V7M10 7h4"/>',
    taxi: '<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM9 3h6"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
    valet: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
    hair: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L20 18M8.5 16.5L20 6"/>'
  };
  // 數字整理自 Emily Post Institute General Tipping Guide
  var SCEN = [
    { id: "dine", t: "餐廳內用", r: "15–20%", big: "稅前金額的 15–20%", pct: true,
      pts: ["有服務生帶位、點餐、送餐的餐廳。", "用稅前金額（Subtotal）計算。", "先確認帳單沒有含服務費再給。"] },
    { id: "buffet", t: "自助餐", r: "10%", big: "稅前金額的 10%", pct: true,
      pts: ["服務生負責收盤子、補飲料的 Buffet。", "一樣用稅前金額計算。"] },
    { id: "bar", t: "酒吧", r: "$1–2／杯", big: "每杯 $1–2，或帳單的 15–20%", unit: { label: "杯數", lo: 1, hi: 2, def: 3 },
      pts: ["每點一杯就給，或開帳單（tab）時最後一起給 15–20%。"] },
    { id: "takeout", t: "外帶", r: "不需要", big: "不需要給",
      pts: ["自己去店裡拿的外帶，不需要給小費。", "如果有特別服務（例如送到車上、很大量或很複雜的訂單），可以給約 10%。"] },
    { id: "delivery", t: "外送", r: "10–15%", big: "帳單的 10–15%", pct: true,
      pts: ["披薩外送：依訂單大小和送餐難度給 $2–5。"] },
    { id: "coffee", t: "咖啡店小費罐", r: "隨意", big: "沒有義務",
      pts: ["櫃檯的小費罐沒有規定要給。", "常去的店，或店員多幫了你一些時，可以偶爾給一點。"] },
    { id: "house", t: "飯店房務", r: "$2–5／天", big: "每天 $2–5", unit: { label: "住幾晚", lo: 2, hi: 5, def: 3 },
      pts: ["每天都留，因為每天整理房間的人可能不同。", "留一張寫 Housekeeping 或 Thank you 的紙條，讓對方知道是給他的。"] },
    { id: "bell", t: "飯店行李員", r: "$2 起", big: "第一件 $2，之後每件 $1", bags: true,
      pts: ["幫忙把行李送到房間時給。", "幫你送東西到房間等額外服務：$2–3。"] },
    { id: "taxi", t: "計程車", r: "15–20%", big: "車資的 15–20%，至少 $1", pct: true, min: 1,
      pts: ["司機幫忙搬行李的話，比照行李員再加一點。"] },
    { id: "valet", t: "代客泊車", r: "$2–5", big: "$2–5", pts: ["取車、車子開回來交給你的時候給。"] },
    { id: "hair", t: "美髮", r: "15–20%", big: "費用的 15–20%", pct: true,
      pts: ["有好幾個人幫你服務（洗頭、剪髮）時，可以請櫃檯幫忙分。"] }
  ];
  var PHR = [
    ["Can I get the check, please?", "可以幫我結帳嗎？"],
    ["Could we split the check?", "我們可以分開結帳嗎？"],
    ["Is the tip included?", "小費已經包含了嗎？"],
    ["Keep the change.", "不用找了（零錢當小費）。"],
    ["Can I pay by card?", "可以刷卡嗎？"],
    ["Could I get a box for this?", "可以給我一個外帶盒嗎？"]
  ];



  /* ================= 打包資料（原「打包清單」工具） ================= */
    var PACK_ICON = {
    hot: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    mild: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z"/>',
    cold: '<path d="M12 2v20M4.9 6l14.2 12M4.9 18L19.1 6M9 3l3 3 3-3M9 21l3-3 3 3"/>',
    rain: '<path d="M7 14h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 7a3.5 3.5 0 0 0 1 7zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    city: '<path d="M3 21h18M5 21V8l6-4v17M11 21V10h8v11M8 11h.01M8 15h.01M15 14h.01M15 17h.01"/>',
    beach: '<path d="M3 21h18M12 21c0-6 1-11 6-14M18 7c-3-3-9-2-11 1 3 0 7 0 11-1zM18 7c2 3 2 7 0 9"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    hike: '<path d="M3 20l6-11 4 6 3-4 5 9z"/>',
    snow: '<path d="M4 18l16-6M8 16l-2-5M14 14l-2-5M12 21l-1 1M2 20h20"/>'
  };
  var WEATHER = [["hot", "Hot", "炎熱"], ["mild", "Mild", "溫和"], ["cold", "Cold", "寒冷"], ["rain", "Rainy", "會下雨"]];
  var KINDS = [["city", "City", "城市觀光"], ["beach", "Beach", "海邊"], ["work", "Business", "出差"], ["hike", "Hiking", "登山健行"], ["snow", "Snow", "滑雪玩雪"]];
  var CATS = {
    docs: ["Documents & money", "證件和錢", "#c8553d"], clothes: ["Clothes", "衣服", "#556b2f"], toilet: ["Toiletries", "盥洗用品", "#3f7f8c"],
    tech: ["Electronics", "電子產品", "#6c5a8e"], health: ["Health", "健康", "#b4553a"], extra: ["For this trip", "這趟特別需要", "#a57d1f"], flight: ["On the plane", "飛機上", "#4a6fa5"]
  };
  // [id, cat, en, zh, qty(fn|null), condition(fn|null)]
  var ITEMS = [
    ["passport", "docs", "Passport", "護照", null, function (s) { return s.intl; }],
    ["visa", "docs", "Visa / entry documents", "簽證、入境文件", null, function (s) { return s.intl; }],
    ["id", "docs", "ID card", "身分證", null, function (s) { return !s.intl; }],
    ["tickets", "docs", "Tickets & bookings", "機票、車票、訂房資料", null, null],
    ["cards", "docs", "Cards & some cash", "信用卡和一點現金", null, null],
    ["insurance", "docs", "Travel insurance details", "旅平險資料", null, function (s) { return s.intl; }],
    ["underwear", "clothes", "Underwear", "內衣褲", function (s) { return s.cap + 1; }, null],
    ["socks", "clothes", "Socks", "襪子", function (s) { return s.cap + 1 + (s.k.hike || s.k.snow ? 1 : 0); }, null],
    ["tops", "clothes", "T-shirts / tops", "上衣", function (s) { return Math.max(2, Math.ceil(s.cap * 0.8)); }, null],
    ["bottoms", "clothes", "Pants / shorts", "褲子", function (s) { return Math.max(1, Math.ceil(s.cap / 3)); }, null],
    ["sleep", "clothes", "Sleepwear", "睡衣", function (s) { return s.cap > 7 ? 2 : 1; }, null],
    ["shoes", "clothes", "Comfy walking shoes", "好走的鞋", null, null],
    ["jacket", "clothes", "Light jacket", "薄外套", null, function (s) { return s.w === "mild" || s.w === "rain" || s.fly; }],
    ["coat", "clothes", "Warm coat", "保暖外套", null, function (s) { return s.w === "cold" || s.k.snow; }],
    ["thermals", "clothes", "Thermal base layers", "發熱衣", function (s) { return Math.max(1, Math.ceil(s.cap / 3)); }, function (s) { return s.w === "cold" || s.k.snow; }],
    ["gloves", "clothes", "Gloves, hat & scarf", "手套、帽子、圍巾", null, function (s) { return s.w === "cold" || s.k.snow; }],
    ["formal", "clothes", "Work outfit", "正式服裝", function (s) { return Math.max(1, Math.ceil(s.n / 2)); }, function (s) { return s.k.work; }],
    ["dressshoes", "clothes", "Dress shoes", "皮鞋", null, function (s) { return s.k.work; }],
    ["toothbrush", "toilet", "Toothbrush & toothpaste", "牙刷、牙膏", null, null],
    ["skincare", "toilet", "Skincare & deodorant", "保養品、止汗劑", null, null],
    ["shampoo", "toilet", "Travel-size shampoo & body wash", "旅行用洗髮精、沐浴乳", null, null],
    ["razor", "toilet", "Razor / hair ties", "刮鬍刀／髮圈", null, null],
    ["sunscreen", "toilet", "Sunscreen", "防曬乳", null, function (s) { return s.w === "hot" || s.k.beach || s.k.hike || s.k.snow; }],
    ["phone", "tech", "Phone & charger", "手機和充電器", null, null],
    ["powerbank", "tech", "Power bank", "行動電源", null, null],
    ["adapter", "tech", "Plug adapter", "轉接頭", null, function (s) { return s.intl; }],
    ["laptop", "tech", "Laptop & charger", "筆電和充電器", null, function (s) { return s.k.work; }],
    ["earbuds", "tech", "Earbuds", "耳機", null, null],
    ["meds", "health", "Personal medicine", "個人常備藥", null, null],
    ["firstaid", "health", "Plasters & pain relief", "OK 繃、止痛藥", null, null],
    ["mask", "health", "Face masks & hand sanitizer", "口罩、乾洗手", null, null],
    ["umbrella", "extra", "Compact umbrella", "折疊傘", null, function (s) { return s.w === "rain" || s.w === "mild"; }],
    ["raincoat", "extra", "Rain jacket", "雨衣", null, function (s) { return s.w === "rain" && (s.k.hike || s.k.city); }],
    ["sunglasses", "extra", "Sunglasses & hat", "太陽眼鏡、帽子", null, function (s) { return s.w === "hot" || s.k.beach || s.k.snow; }],
    ["swim", "extra", "Swimsuit", "泳衣", null, function (s) { return s.k.beach || s.w === "hot"; }],
    ["flipflops", "extra", "Flip-flops", "拖鞋", null, function (s) { return s.k.beach; }],
    ["daybag", "extra", "Small day bag", "隨身小包", null, function (s) { return s.k.city || s.k.beach; }],
    ["bottle", "extra", "Water bottle", "水壺", null, function (s) { return s.k.hike || s.k.city; }],
    ["boots", "extra", "Hiking shoes", "登山鞋", null, function (s) { return s.k.hike; }],
    ["headlamp", "extra", "Headlamp", "頭燈", null, function (s) { return s.k.hike; }],
    ["snacks", "extra", "Trail snacks", "行動糧", null, function (s) { return s.k.hike; }],
    ["goggles", "extra", "Goggles & ski socks", "雪鏡、滑雪襪", null, function (s) { return s.k.snow; }],
    ["lipbalm", "extra", "Lip balm & hand cream", "護唇膏、護手霜", null, function (s) { return s.w === "cold" || s.k.snow; }],
    ["cards2", "extra", "Business cards", "名片", null, function (s) { return s.k.work; }],
    ["laundrybag", "extra", "Laundry bag", "髒衣袋", null, function (s) { return s.n >= 3; }],
    ["liquidbag", "flight", "Clear zip bag for liquids", "放液體的透明夾鏈袋", null, function (s) { return s.fly; }],
    ["pillow", "flight", "Neck pillow", "頸枕", null, function (s) { return s.fly && s.intl; }],
    ["pen", "flight", "Pen (for arrival forms)", "筆（填入境表）", null, function (s) { return s.fly && s.intl; }],
    ["layer", "flight", "Warm layer for the cabin", "機艙用的保暖衣物", null, function (s) { return s.fly && s.w !== "cold"; }]
  ];



  /* ================= 看板 ================= */
  function renderBoard() {
    var to = TO(), from = FROM(), cells;
    if (!to) {
      cells = [["time", "時差", "—", "先選目的地"], ["plugs", "插頭", "—", ""], ["plugs", "電壓", "—", ""], ["sun", "日出日落", "—", ""], ["tips", "小費", "—", ""]];
    } else {
      var now = Date.now(), dm = offMin(to.tz, now) - offMin(from.tz, now);
      var pi = plugInfo(), ds = sunDays()[0];
      var plugV = "—", plugS = "沒有資料", voltV = "—", voltS = "沒有資料";
      if (pi && pi.same) { plugV = "不用轉接"; plugS = "同一個國家"; voltV = vtxt(pi.A[3]); voltS = "跟家裡一樣"; }
      else if (pi && !pi.missing) {
        plugV = pi.plug === "ok" ? "不用轉接" : pi.plug === "mid" ? "部分要轉接" : "要帶轉接頭";
        plugS = types(pi.need);
        voltV = vtxt(pi.B[3]);
        voltS = { ok: "跟家裡一樣", near: "差不多，可以用", up: "比家裡高，單電壓電器要小心", down: "比家裡低", mix: "依城市不同" }[pi.volt];
      }
      var sunV = "—", sunS = "";
      if (ds) {
        if (ds.s.polar) { sunV = ds.s.polar === "day" ? "永晝" : "永夜"; sunS = ds.s.polar === "day" ? "太陽整天不下山" : "太陽整天不出來"; }
        else { sunV = hhmm(ds.s.rise, to.tz) + "–" + hhmm(ds.s.set, to.tz); sunS = "白天 " + lenTxt(ds.s.len) + (trip.start ? "（去程當天）" : "（今天）"); }
      }
      cells = [
        ["time", "時差", dm ? signedH(dm) + " 小時" : "沒有時差", "當地現在 " + hhmm(now, to.tz)],
        ["plugs", "插頭", plugV, plugS],
        ["plugs", "電壓", voltV, voltS],
        ["sun", "日出日落", sunV, sunS],
        ["tips", "小費", to.cc === "US" ? "15–20%" : "沒有資料", to.cc === "US" ? "餐廳內用，稅前金額" : "目前只整理了美國"]
      ];
    }
    $("board").innerHTML = cells.map(function (c) { return '<a href="#' + c[0] + '"><div class="k">' + c[1] + '</div><div class="v">' + esc(c[2]) + '</div><div class="s">' + esc(c[3] || " ") + "</div></a>"; }).join("");
  }

  /* ================= 票根 ================= */
  function renderTicket() {
    var f = FROM(), t = TO();
    $("fromCode").textContent = f.en; $("fromSub").textContent = cityName(f) + "・" + countryZh(f.cc);
    if (t) { $("toCode").textContent = t.en; $("toSub").textContent = cityName(t) + "・" + countryZh(t.cc); }
    else { $("toCode").textContent = "要去哪裡？"; $("toSub").textContent = "輸入城市或國家，中英文都可以"; }
    $("dStart").value = trip.start || ""; $("dEnd").value = trip.end || "";
    $("dEnd").min = trip.start || "";
    var n = tripDays();
    $("tripLen").innerHTML = n ? "<b>" + n + "</b> <span>天 " + (n - 1) + " 夜</span>" : (trip.start && trip.end ? '<span style="color:var(--bad)">回程要在去程之後</span>' : "<span>選日期後會自動算天數</span>");
  }
  function picker(inp, list, onPick) {
    var items = [], cur = -1;
    function close() { list.hidden = true; cur = -1; inp.setAttribute("aria-expanded", "false"); }
    function draw() {
      list.innerHTML = items.map(function (c, i) { return '<li role="option" id="' + list.id + i + '" aria-selected="' + (i === cur) + '" data-i="' + i + '"><span>' + esc(cityName(c)) + (c.zh && c.zh !== c.en ? " " + esc(c.en) : "") + "</span><small>" + esc(countryZh(c.cc)) + "</small></li>"; }).join("");
      list.hidden = !items.length; inp.setAttribute("aria-expanded", String(!!items.length));
      if (cur >= 0) inp.setAttribute("aria-activedescendant", list.id + cur); else inp.removeAttribute("aria-activedescendant");
    }
    inp.addEventListener("input", function () { items = searchCities(inp.value); cur = items.length ? 0 : -1; draw(); });
    inp.addEventListener("keydown", function (e) {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); cur = Math.min(items.length - 1, cur + 1); draw(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cur = Math.max(0, cur - 1); draw(); }
      else if (e.key === "Enter") { e.preventDefault(); if (items[cur]) pick(items[cur]); }
      else if (e.key === "Escape") close();
    });
    list.addEventListener("mousedown", function (e) { var li = e.target.closest("li[data-i]"); if (li) { e.preventDefault(); pick(items[+li.dataset.i]); } });
    inp.addEventListener("blur", function () { setTimeout(close, 120); });
    function pick(c) { inp.value = ""; close(); onPick(c); }
  }

  /* ================= 時差 ================= */
  function renderTime() {
    var to = TO(), from = FROM(), el = $("timeBody");
    if (!to) { el.innerHTML = '<p class="empty">選好目的地後，這裡會顯示兩地時間和適合聯絡的時段。</p>'; return; }
    var now = Date.now(), pf = parts(now, from.tz), pt = parts(now, to.tz), dm = offMin(to.tz, now) - offMin(from.tz, now);
    var h = '<div class="clocks">' +
      '<div class="clock"><div class="c">' + esc(cityName(from)) + '</div><div class="t num">' + pad(pf.h) + ":" + pad(pf.min) + '</div><div class="d">' + pf.m + "/" + pf.d + "（" + WD[pf.wd] + "）</div></div>" +
      '<div class="clock"><div class="c">' + esc(cityName(to)) + '</div><div class="t num">' + pad(pt.h) + ":" + pad(pt.min) + '</div><div class="d">' + pt.m + "/" + pt.d + "（" + WD[pt.wd] + "）</div></div></div>";
    h += '<p class="diff">' + esc(cityName(to)) + "比" + esc(cityName(from)) + " <b>" + diffText(dm) + "</b></p>";
    var a = parseDate(trip.start);
    if (a) {
      var ms = Date.UTC(a[0], a[1] - 1, a[2], 12) - offMin(to.tz, now) * 60000, dm2 = offMin(to.tz, ms) - offMin(from.tz, ms);
      if (dm2 !== dm) h += '<p class="callnote">去程那天因為日光節約時間，時差會變成 ' + diffText(dm2) + "。</p>";
    }
    // 24 小時對照：以當地時間為準
    var both = [], cells = "", lblT = "", lblF = "", baseUTC = Date.UTC(pt.y, pt.m - 1, pt.d) - offMin(to.tz, now) * 60000;
    for (var i = 0; i < 24; i++) {
      var ms2 = baseUTC + i * 3600000, fh = parts(ms2, from.tz).h;
      var awT = i >= 8 && i < 23, awF = fh >= 8 && fh < 23, ok = awT && awF;
      if (ok) both.push([i, fh]);
      cells += '<span class="' + (ok ? "both" : awT ? "awake" : "") + (i === pt.h ? " now" : "") + '" title="當地 ' + pad(i) + ":00＝" + esc(cityName(from)) + " " + pad(fh) + ':00"></span>';
      lblT += "<span>" + (i % 3 ? "" : i) + "</span>"; lblF += "<span>" + (i % 3 ? "" : fh) + "</span>";
    }
    h += '<div class="strip"><span>' + esc(cityName(to)) + '</span><div class="hours lbl">' + lblT + '</div><span></span><div class="hours">' + cells + '</div><span>' + esc(cityName(from)) + '</span><div class="hours lbl">' + lblF + "</div></div>";
    if (both.length) {
      var rng = [], s = both[0];
      for (var j = 1; j <= both.length; j++) { if (j === both.length || both[j][0] !== both[j - 1][0] + 1) { var e = both[j - 1]; rng.push("當地 " + pad(s[0]) + ":00–" + pad((e[0] + 1) % 24) + ":00（" + esc(cityName(from)) + " " + pad(s[1]) + ":00–" + pad((e[1] + 1) % 24) + ":00）"); s = both[j]; } }
      h += '<p class="callnote">綠色是兩邊都醒著的時段（早上 8 點到晚上 11 點），適合打電話回家：' + rng.join("、") + "。</p>";
    } else h += '<p class="callnote">兩地作息幾乎錯開，沒有兩邊都在早上 8 點到晚上 11 點之間的時段，聯絡前先約好。</p>';
    el.innerHTML = h;
  }

  /* ================= 插頭與電壓 ================= */
  function renderPlugs() {
    var el = $("plugBody"), r = plugInfo();
    if (!r) { el.innerHTML = '<p class="empty">選好目的地後，這裡會比對家裡和當地的插座。</p>'; return; }
    if (r.missing) { el.innerHTML = '<p class="empty">' + esc(countryZh(r.missing)) + "的插座資料還沒整理。出發前查一下當地插座類型，或帶萬國轉接頭比較保險。</p>"; return; }
    if (r.same) { el.innerHTML = '<div class="verdicts"><div class="verdict ok"><span class="dot"></span><div><b>同一個國家，不用準備</b><p>插頭和電壓都跟家裡一樣。</p></div></div></div>'; return; }
    var A = r.A, B = r.B, fromN = esc(countryZh(r.from.cc)), toN = esc(countryZh(r.to.cc));
    var pv = { ok: ["ok", "不用轉接頭", "家裡的插頭（" + types(A[2].split("")) + "）插得進" + toN + "的插座。"],
      mid: ["warn", "有些插頭要轉接", "部分插頭插得進，其他的要準備 " + types(r.need) + " 轉接頭。"],
      bad: ["bad", "要帶轉接頭", "家裡的插頭插不進" + toN + "的插座，準備 " + types(r.need) + " 的轉接頭。"] }[r.plug];
    var va = vtxt(A[3]), vb = vtxt(B[3]);
    var vv = { ok: ["ok", "電壓一樣", fromN + " " + va + "，" + toN + " " + vb + "，電器照常使用。"],
      near: ["ok", "電壓差不多", fromN + " " + va + "，" + toN + " " + vb + "，大部分電器沒問題，吹風機這類加熱電器可能稍微弱一點。"],
      up: ["bad", "當地電壓比較高，要小心", fromN + " " + va + "，" + toN + " " + vb + "。標示 100–240V 的充電器沒問題；只標 " + va + " 的吹風機、離子夾、電鍋，沒有變壓器插下去會燒壞。"],
      down: ["warn", "當地電壓比較低", fromN + " " + va + "，" + toN + " " + vb + "。標示 100–240V 的充電器沒問題；只吃 " + va + " 的電器沒有升壓器可能會很弱或不能用。"],
      mix: ["warn", "電壓依地區不同", toN + "的插座可能是 " + vb + "，插不是 100–240V 的電器前先看插座標示或問飯店。"] }[r.volt];
    var hv = r.hz === "ok" ? ["ok", "頻率一樣", "兩地都是 " + htxt(A[4]) + "。"] : ["warn", "頻率不同", fromN + " " + htxt(A[4]) + "，" + toN + " " + htxt(B[4]) + "。充電器不受影響，有些馬達或舊式計時器會變快或變慢。" + (r.to.cc === "JP" ? "日本東邊（東京）約 50Hz、西邊（大阪）約 60Hz。" : "")];
    var h = '<div class="verdicts">' + [pv, vv, hv].map(function (v) { return '<div class="verdict ' + v[0] + '"><span class="dot"></span><div><b>' + v[1] + "</b><p>" + v[2] + "</p></div></div>"; }).join("") + "</div>";
    var home = A[2].split("");
    h += '<div class="sockets" aria-label="' + toN + '的插座">' + B[2].split("").map(function (s) {
      var fit = home.some(function (p) { return FITS[p].indexOf(s) >= 0; });
      return '<span class="sock' + (fit ? " fit" : "") + '"><i>' + s + "</i>" + (fit ? "家裡插頭插得進" : "要轉接") + "</span>";
    }).join("") + "</div>";
    el.innerHTML = h;
  }

  /* ================= 日出日落 ================= */
  function renderSun() {
    var el = $("sunBody"), to = TO();
    if (!to) { el.innerHTML = '<p class="empty">選好目的地和日期後，這裡會列出每天的日出、日落和白天長度。</p>'; return; }
    var days = sunDays(), first = days[0], h = "";
    var lbl = trip.start ? first.m + "/" + first.d + "（去程當天）" : "今天";
    if (first.s.polar) {
      h += '<p class="empty">' + lbl + "在" + esc(cityName(to)) + (first.s.polar === "day" ? "是永晝，太陽整天不下山。" : "是永夜，太陽整天不出來。") + "</p>";
    } else {
      var rp = parts(first.s.rise, to.tz), sp = parts(first.s.set, to.tz), a = (rp.h * 60 + rp.min) / 1440 * 100, b = (sp.h * 60 + sp.min) / 1440 * 100;
      h += '<div class="sunrow"><div><div class="k">日出・' + lbl + '</div><div class="v">' + hhmm(first.s.rise, to.tz) + '</div></div><div><div class="k">日落</div><div class="v">' + hhmm(first.s.set, to.tz) + '</div></div><div><div class="k">白天長度</div><div class="v">' + lenTxt(first.s.len) + "</div></div></div>";
      h += '<div class="daybar" aria-hidden="true"><i style="left:' + a.toFixed(2) + "%;width:" + Math.max(0, b - a).toFixed(2) + '%"></i></div><div class="daylbl"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>';
    }
    if (days.length > 1) {
      var last = days[days.length - 1];
      if (!first.s.polar && !last.s.polar) {
        var d = Math.round(last.s.len - first.s.len);
        h += '<p class="callnote">旅行期間白天' + (Math.abs(d) < 2 ? "長度幾乎不變" : (d > 0 ? "會變長 " : "會變短 ") + Math.abs(d) + " 分鐘") + "，回程那天日落是 " + hhmm(last.s.set, to.tz) + "。</p>";
      }
      h += "<details><summary>看每一天（共 " + days.length + " 天）</summary><table class=\"sundays\"><thead><tr><th>日期</th><th>日出</th><th>日落</th><th>白天</th></tr></thead><tbody>" + days.map(function (x) {
        return "<tr><td>" + x.m + "/" + x.d + "（" + WD[x.wd] + "）</td>" + (x.s.polar ? '<td colspan="3">' + (x.s.polar === "day" ? "永晝" : "永夜") + "</td>" : "<td>" + hhmm(x.s.rise, to.tz) + "</td><td>" + hhmm(x.s.set, to.tz) + "</td><td>" + lenTxt(x.s.len) + "</td>") + "</tr>";
      }).join("") + "</tbody></table></details>";
    }
    el.innerHTML = h;
  }

  /* ================= 小費 ================= */
  var TIPKEY = "dssass-tipusa-v1";
  var tip = { scen: "dine", sub: "", tax: "", pct: 18, custom: "", ppl: 1, round: false, unitN: 3, bags: 2 };
  (function () { var o = load(TIPKEY, null); if (o) for (var k in tip) if (k in o) tip[k] = o[k]; })();
  function saveTip() { store(TIPKEY, tip); }
  function nnum(v) { v = parseFloat(String(v).replace(/[^0-9.]/g, "")); return isFinite(v) && v >= 0 ? v : 0; }
  function usd(v) { return "$" + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function tipSvg(id) { return '<svg class="i" viewBox="0 0 24 24">' + TIP_ICON[id] + "</svg>"; }
  var tipBuilt = false;
  function buildTips() {
    var to = TO(), us = !to || to.cc === "US";
    $("tipLead").textContent = !to ? "美國的小費規矩與帳單計算。數字整理自 Emily Post Institute 的小費指南。"
      : us ? "在美國，小費算是服務費的一部分。點情境看要給多少，帳單也可以直接算。數字整理自 Emily Post Institute 的小費指南。"
      : "這裡只整理了美國的小費規矩，" + countryZh(to.cc) + "請以當地習慣為準；很多地方帳單已經含服務費。";
    if (tipBuilt) { $("tipWrap").open = us; return; }
    tipBuilt = true;
    $("tipBody").innerHTML = '<details id="tipWrap"' + (us ? " open" : "") + '><summary style="margin:0 0 12px">美國小費情境與計算機</summary><div class="tipgrid"><div>' +
      '<div class="scen" id="scen">' + SCEN.map(function (s) { return '<button type="button" data-id="' + s.id + '">' + tipSvg(s.id) + "<span>" + s.t + '</span><span class="r">' + s.r + "</span></button>"; }).join("") + "</div>" +
      '<div class="detail" id="detail"></div>' +
      '<div class="phr" id="phr">' + PHR.map(function (p, i) { return '<button type="button" data-i="' + i + '"><span><span class="en">' + p[0] + '</span><br><span class="zh">' + p[1] + "</span></span>" + svgI('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>') + "</button>"; }).join("") + "</div></div>" +
      '<div class="calc"><div class="row2"><div><label for="tSub">稅前金額</label><div class="money"><span>$</span><input id="tSub" inputmode="decimal" placeholder="0.00"></div></div>' +
      '<div><label for="tTax">稅金</label><div class="money"><span>$</span><input id="tTax" inputmode="decimal" placeholder="0.00"></div></div></div>' +
      '<label>小費比例</label><div class="pcts" id="pcts">' + [15, 18, 20, 22, 25].map(function (p) { return '<button type="button" data-p="' + p + '">' + p + "%</button>"; }).join("") + '<input id="tCustom" inputmode="decimal" placeholder="自訂" aria-label="自訂比例"></div>' +
      '<label>幾個人分</label><div class="ppl"><button type="button" id="pMinus" aria-label="少一人">−</button><b id="pplN">1</b><button type="button" id="pPlus" aria-label="多一人">+</button></div>' +
      '<label class="chk" style="color:#fff"><input type="checkbox" id="tRound">每人金額進位到整數</label>' +
      '<div class="out"><div><span>小費</span><b class="num" id="oTip"></b></div><div><span>含稅總額</span><b class="num" id="oTot"></b></div>' +
      '<div style="margin-top:8px;align-items:baseline"><span id="perLbl">你要付</span><span class="per" id="oPer"></span></div><div style="color:rgba(255,255,255,.7);font-size:13px" id="roundNote"></div></div></div></div></details>';
    $("scen").addEventListener("click", function (e) { var b = e.target.closest("button[data-id]"); if (!b) return; tip.scen = b.dataset.id; saveTip(); renderScen(); });
    $("phr").addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) copy(PHR[+b.dataset.i][0], "已複製英文句子"); });
    $("tSub").value = tip.sub; $("tTax").value = tip.tax; $("tCustom").value = tip.custom; $("tRound").checked = tip.round;
    $("tSub").addEventListener("input", function () { tip.sub = this.value; renderCalc(); });
    $("tTax").addEventListener("input", function () { tip.tax = this.value; renderCalc(); });
    $("pcts").addEventListener("click", function (e) { var b = e.target.closest("button[data-p]"); if (!b) return; tip.pct = +b.dataset.p; tip.custom = ""; $("tCustom").value = ""; renderCalc(); });
    $("tCustom").addEventListener("input", function () { tip.custom = this.value.trim(); renderCalc(); });
    $("pMinus").addEventListener("click", function () { tip.ppl = Math.max(1, tip.ppl - 1); renderCalc(); });
    $("pPlus").addEventListener("click", function () { tip.ppl = Math.min(30, tip.ppl + 1); renderCalc(); });
    $("tRound").addEventListener("change", function () { tip.round = this.checked; renderCalc(); });
    renderScen(); renderCalc();
  }
  function renderScen() {
    var s = SCEN.filter(function (x) { return x.id === tip.scen; })[0] || SCEN[0];
    Array.prototype.forEach.call($("scen").children, function (b) { b.classList.toggle("on", b.dataset.id === s.id); b.setAttribute("aria-pressed", b.dataset.id === s.id); });
    var h = "<h3>" + s.t + '</h3><div class="big">' + s.big + "</div><ul>" + s.pts.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>";
    if (s.unit) h += '<div class="mini"><label for="unitN">' + s.unit.label + '</label><span class="money"><input id="unitN" inputmode="numeric" value="' + tip.unitN + '"></span><span>大約給 <b id="unitOut" class="num"></b></span></div>';
    else if (s.bags) h += '<div class="mini"><label for="bagN">行李件數</label><span class="money"><input id="bagN" inputmode="numeric" value="' + tip.bags + '"></span><span>大約給 <b id="bagOut" class="num"></b></span></div>';
    else if (s.pct) h += '<div class="mini">要算金額的話，用右邊的計算機。</div>';
    $("detail").innerHTML = h;
    if (s.unit) { var u = function () { var n = Math.round(nnum($("unitN").value)); tip.unitN = n; saveTip(); $("unitOut").textContent = n ? usd(n * s.unit.lo) + "–" + usd(n * s.unit.hi) : "—"; }; $("unitN").addEventListener("input", u); u(); }
    if (s.bags) { var ub = function () { var n = Math.round(nnum($("bagN").value)); tip.bags = n; saveTip(); $("bagOut").textContent = n ? usd(2 + Math.max(0, n - 1)) : "—"; }; $("bagN").addEventListener("input", ub); ub(); }
  }
  function renderCalc() {
    var p = tip.custom !== "" ? nnum(tip.custom) : tip.pct, sub = nnum(tip.sub), tax = nnum(tip.tax), t = sub * p / 100, tot = sub + tax + t, n = Math.max(1, tip.ppl), per = tot / n, note = "";
    if (tip.round && tot > 0) { var r = Math.ceil(per - 1e-9); note = "進位後每人多付一點，多出的 " + usd(r * n - tot) + " 可以一起當小費。"; per = r; }
    Array.prototype.forEach.call($("pcts").querySelectorAll("button"), function (b) { b.classList.toggle("on", tip.custom === "" && +b.dataset.p === tip.pct); });
    $("pplN").textContent = n; $("oTip").textContent = usd(t) + "（" + (Math.round(p * 10) / 10) + "%）"; $("oTot").textContent = usd(tot);
    $("perLbl").textContent = n > 1 ? n + " 人，每人付" : "你要付"; $("oPer").textContent = usd(per); $("roundNote").textContent = note;
    saveTip();
  }

  /* ================= 打包清單 ================= */
  var PKEY = "dssass-packlist-v1";
  var S = { n: 5, w: "mild", k: { city: true }, fly: true, intl: true, laundry: false, done: {}, custom: [] };
  (function () { var o = load(PKEY, null); if (o) for (var x in S) if (x in o) S[x] = o[x]; })();
  function savePack() { store(PKEY, S); }
  function packCtx() {
    var n = tripDays() || S.n, to = TO();
    var intl = to ? FROM().cc !== to.cc : S.intl;
    return { n: n, cap: S.laundry ? Math.min(n, 5) : n, w: S.w, k: S.k, fly: S.fly, intl: intl };
  }
  function packList() {
    var c = packCtx(), out = [], pi = plugInfo();
    ITEMS.forEach(function (it) {
      if (it[5] && !it[5](c)) return;
      var name = it[3];
      if (it[0] === "adapter" && pi && !pi.missing) { if (pi.same || pi.plug === "ok") return; name += "（" + types(pi.need) + "）"; }
      out.push({ id: it[0], cat: it[1], name: name, qty: it[4] ? it[4](c) : null });
    });
    S.custom.forEach(function (cu, i) { out.push({ id: "c" + i, cat: "mine", name: cu, qty: null, custom: i }); });
    return out;
  }
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
  function renderPackSetup() {
    var auto = tripDays();
    $("daysOut").textContent = auto || S.n;
    $("dMinus").disabled = $("dPlus").disabled = !!auto;
    $("daysAuto").hidden = !auto; $("daysAuto").textContent = auto ? "依去程、回程日期自動計算" : "";
    $("weather").innerHTML = WEATHER.map(function (w) { return '<button type="button" data-w="' + w[0] + '" aria-pressed="' + (S.w === w[0]) + '">' + svgI(PACK_ICON[w[0]]) + w[2] + "</button>"; }).join("");
    $("kinds").innerHTML = KINDS.map(function (k) { return '<button type="button" data-k="' + k[0] + '" aria-pressed="' + !!S.k[k[0]] + '">' + svgI(PACK_ICON[k[0]]) + k[2] + "</button>"; }).join("");
    $("tFly").checked = S.fly; $("tLaundry").checked = S.laundry; $("flyRules").hidden = !S.fly;
  }
  function renderPackList() {
    var items = packList(), groups = {}, order = Object.keys(CATS).concat(["mine"]), done = 0;
    items.forEach(function (it) { (groups[it.cat] = groups[it.cat] || []).push(it); });
    $("groups").innerHTML = order.filter(function (c) { return groups[c]; }).map(function (c) {
      var g = groups[c], meta = CATS[c] || ["Mine", "我自己加的", "#7d8fa0"], d = g.filter(function (it) { return S.done[it.id]; }).length;
      done += d;
      return '<div class="group" style="--c:' + meta[2] + '"><h4>' + meta[1] + "<span>" + d + "/" + g.length + "</span></h4>" + g.map(function (it) {
        var on = !!S.done[it.id];
        return '<div class="item' + (on ? " done" : "") + '" role="checkbox" tabindex="0" aria-checked="' + on + '" data-id="' + it.id + '"><span class="box">' + CHECK + '</span><span class="name">' + esc(it.name) + "</span>" +
          (it.qty ? '<span class="qty">×' + it.qty + "</span>" : "") + (it.custom != null ? '<button type="button" class="del" data-del="' + it.custom + '" aria-label="刪除 ' + esc(it.name) + '">✕</button>' : "") + "</div>";
      }).join("") + "</div>";
    }).join("");
    $("packCount").textContent = "已打包 " + done + " / " + items.length;
    $("packBar").style.width = (items.length ? done / items.length * 100 : 0) + "%";
  }
  function renderPack() { renderPackSetup(); renderPackList(); savePack(); }
  function bindPack() {
    $("dMinus").addEventListener("click", function () { S.n = Math.max(1, S.n - 1); renderPack(); });
    $("dPlus").addEventListener("click", function () { S.n = Math.min(30, S.n + 1); renderPack(); });
    $("weather").addEventListener("click", function (e) { var b = e.target.closest("[data-w]"); if (b) { S.w = b.dataset.w; renderPack(); } });
    $("kinds").addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) { var k = b.dataset.k; if (S.k[k]) delete S.k[k]; else S.k[k] = true; renderPack(); } });
    $("tFly").addEventListener("change", function () { S.fly = this.checked; renderPack(); });
    $("tLaundry").addEventListener("change", function () { S.laundry = this.checked; renderPack(); });
    function toggle(el) { var id = el.dataset.id; if (S.done[id]) delete S.done[id]; else S.done[id] = true; renderPackList(); savePack(); var n = $("groups").querySelector('[data-id="' + id + '"]'); if (n) n.focus(); }
    $("groups").addEventListener("click", function (e) {
      var d = e.target.closest("[data-del]"); if (d) { S.custom.splice(+d.dataset.del, 1); var nd = {}; Object.keys(S.done).forEach(function (k) { if (k[0] !== "c") nd[k] = true; }); S.done = nd; renderPack(); return; }
      var it = e.target.closest(".item"); if (it) toggle(it);
    });
    $("groups").addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && e.target.classList.contains("item")) { e.preventDefault(); toggle(e.target); } });
    $("addForm").addEventListener("submit", function (e) { e.preventDefault(); var v = $("addIn").value.trim(); if (!v) return; S.custom.push(v.slice(0, 40)); $("addIn").value = ""; renderPack(); });
    $("packReset").addEventListener("click", function () { S.done = {}; renderPack(); });
    $("packCopy").addEventListener("click", function () {
      var items = packList(), to = TO(), lines = ["打包清單（" + packCtx().n + " 天" + (to ? "・" + cityName(to) : "") + "）"];
      items.forEach(function (it) { lines.push((S.done[it.id] ? "☑ " : "☐ ") + it.name + (it.qty ? " ×" + it.qty : "")); });
      copy(lines.join("\n"), "已複製清單");
    });
  }

  /* ================= 旅伴分帳（原「朋友分帳」工具，資料格式相同） ================= */
  var CUR = [{ k: "TWD", s: "NT$", d: 0, n: "新台幣" }, { k: "USD", s: "$", d: 2, n: "美元" }, { k: "JPY", s: "¥", d: 0, n: "日圓" }, { k: "KRW", s: "₩", d: 0, n: "韓元" },
    { k: "EUR", s: "€", d: 2, n: "歐元" }, { k: "GBP", s: "£", d: 2, n: "英鎊" }, { k: "HKD", s: "HK$", d: 2, n: "港幣" }, { k: "THB", s: "฿", d: 2, n: "泰銖" }];
  var EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK".split(" ");
  function curForCountry(cc) { return { TW: "TWD", US: "USD", JP: "JPY", KR: "KRW", GB: "GBP", HK: "HKD", TH: "THB" }[cc] || (EURO.indexOf(cc) >= 0 ? "EUR" : null); }
  var DKEY = "dssass-splitbill-data";
  function validD(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.p) || !Array.isArray(o.e) || o.p.length > 12) return false;
    for (var i = 0; i < o.e.length; i++) { var x = o.e[i]; if (!Array.isArray(x) || typeof x[1] !== "number" || !(x[1] > 0) || !(x[2] >= 0 && x[2] < o.p.length) || !Array.isArray(x[3]) || !x[3].length) return false; for (var j = 0; j < x[3].length; j++) if (!(x[3][j] >= 0 && x[3][j] < o.p.length)) return false; }
    return true;
  }
  function normD(o) { return { t: String(o.t || "").slice(0, 40), c: CUR.some(function (c) { return c.k === o.c; }) ? o.c : "TWD", p: o.p.map(function (n) { return String(n).slice(0, 20); }), e: o.e.map(function (x) { return [String(x[0] || "").slice(0, 40), Math.round(x[1]), x[2], x[3].filter(function (v, i, a) { return a.indexOf(v) === i; })]; }) }; }
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
  var Dt = null, importedSplit = false;
  (function () {
    var h = location.hash || "";
    if (h.indexOf("#d=") === 0) { try { var o = JSON.parse(b64d(h.slice(3))); if (validD(o)) { Dt = normD(o); importedSplit = true; } } catch (e) { /* 壞掉的連結 */ } }
    if (!Dt) { var s = load(DKEY, null); if (validD(s)) Dt = normD(s); }
    if (!Dt) Dt = { t: "", c: "TWD", p: [], e: [] };
  })();
  function saveD() { store(DKEY, Dt); }
  function cur() { return CUR.filter(function (c) { return c.k === Dt.c; })[0] || CUR[0]; }
  function money(v) { var c = cur(), x = v / Math.pow(10, c.d); return (x < 0 ? "−" : "") + c.s + Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: c.d, maximumFractionDigits: c.d }); }
  function computeSplit() {
    var n = Dt.p.length, paid = [], share = [], i;
    for (i = 0; i < n; i++) { paid[i] = 0; share[i] = 0; }
    Dt.e.forEach(function (x) { var amt = x[1], who = x[3].slice().sort(function (a, b) { return a - b; }), k = who.length; paid[x[2]] += amt; var base = Math.floor(amt / k), rem = amt - base * k; who.forEach(function (w, j) { share[w] += base + (j < rem ? 1 : 0); }); });
    var bal = paid.map(function (p, i) { return p - share[i]; });
    return { paid: paid, share: share, bal: bal, total: paid.reduce(function (a, b) { return a + b; }, 0), xfers: settle(bal) };
  }
  function settle(bal) {
    var cr = [], db = [], out = [];
    bal.forEach(function (b, i) { if (b > 0) cr.push([i, b]); else if (b < 0) db.push([i, -b]); });
    while (cr.length && db.length) {
      cr.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; }); db.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; });
      var c = cr[0], d = db[0], m = Math.min(c[1], d[1]);
      out.push({ from: d[0], to: c[0], amt: m }); c[1] -= m; d[1] -= m;
      if (!c[1]) cr.shift(); if (!d[1]) db.shift();
    }
    return out;
  }
  function renderSplit() {
    $("sTrip").value = Dt.t;
    $("sCur").innerHTML = CUR.map(function (c) { return '<option value="' + c.k + '"' + (c.k === Dt.c ? " selected" : "") + ">" + c.k + "・" + c.n + "</option>"; }).join("");
    $("sCur").disabled = Dt.e.length > 0; $("sCur").title = Dt.e.length ? "已經有帳目，要換幣別請先清空" : "";
    $("people").innerHTML = Dt.p.length ? Dt.p.map(function (n, i) { return '<span class="person">' + esc(n) + '<button type="button" data-rm="' + i + '" aria-label="移除 ' + esc(n) + '">✕</button></span>'; }).join("") : '<span style="color:var(--mute);font-size:14px">還沒有人，先加入至少兩位旅伴。</span>';
    $("ePaid").innerHTML = Dt.p.map(function (n, i) { return '<option value="' + i + '">' + esc(n) + "</option>"; }).join("");
    $("eWho").innerHTML = Dt.p.map(function (n, i) { return '<label><input type="checkbox" value="' + i + '" checked>' + esc(n) + "</label>"; }).join("");
    var r = computeSplit(), h = "<h3>" + esc(Dt.t || "這趟旅行") + '</h3><div style="color:var(--mute);font-size:13px">' + Dt.p.length + " 人・" + Dt.e.length + " 筆・合計 " + money(r.total) + "</div>";
    if (!Dt.e.length) h += '<p class="empty" style="margin-top:10px;background:#fff">還沒有帳目。左邊記一筆，這裡就會算出誰該轉給誰。</p>';
    else {
      h += '<ul class="exlist">' + Dt.e.map(function (x, i) { return "<li><span>" + esc(x[0] || "未命名") + "<small>" + esc(Dt.p[x[2]]) + " 付・" + x[3].length + " 人分</small></span><span class=\"a\">" + money(x[1]) + '</span><button type="button" data-ex="' + i + '" aria-label="刪除這筆">✕</button></li>'; }).join("") + "</ul>";
      h += '<table class="baltab"><thead><tr><th>名字</th><th>付了</th><th>該分</th><th>差額</th></tr></thead><tbody>' + Dt.p.map(function (n, i) { var b = r.bal[i]; return "<tr><td>" + esc(n) + "</td><td>" + money(r.paid[i]) + "</td><td>" + money(r.share[i]) + '</td><td class="' + (b > 0 ? "pos" : b < 0 ? "neg" : "") + '">' + (b > 0 ? "+" : "") + money(b) + "</td></tr>"; }).join("") + "</tbody></table>";
      h += "<h3 style=\"margin-top:10px\">怎麼轉帳</h3>" + (r.xfers.length ? r.xfers.map(function (x) { return '<div class="xfer">' + esc(Dt.p[x.from]) + " 轉給 " + esc(Dt.p[x.to]) + "<b>" + money(x.amt) + "</b></div>"; }).join("") : '<p class="empty" style="background:#fff">大家都扯平了，不用轉帳。</p>');
    }
    h += '<div class="btns" style="margin-top:12px"><button type="button" class="btn" id="sCopy">複製結算</button><button type="button" class="btn" id="sLink">複製分享連結</button><button type="button" class="btn" id="sReset">清空</button></div>';
    $("receipt").innerHTML = h;
  }
  function bindSplit() {
    $("sTrip").addEventListener("input", function () { Dt.t = this.value.slice(0, 40); saveD(); renderSplitReceiptOnly(); });
    $("sCur").addEventListener("change", function () { Dt.c = this.value; saveD(); renderSplit(); });
    $("pForm").addEventListener("submit", function (e) {
      e.preventDefault(); var v = $("pIn").value.trim().slice(0, 20); if (!v) return;
      if (Dt.p.length >= 12) { $("eErr").textContent = "最多 12 個人。"; return; }
      if (Dt.p.indexOf(v) >= 0) { $("eErr").textContent = "這個名字已經在名單裡了。"; return; }
      Dt.p.push(v); $("pIn").value = ""; $("eErr").textContent = ""; saveD(); renderSplit();
    });
    $("people").addEventListener("click", function (e) {
      var b = e.target.closest("[data-rm]"); if (!b) return; var i = +b.dataset.rm;
      if (Dt.e.some(function (x) { return x[2] === i || x[3].indexOf(i) >= 0; })) { $("eErr").textContent = Dt.p[i] + " 有帳目，要先刪掉那些帳目才能移除。"; return; }
      Dt.p.splice(i, 1); Dt.e.forEach(function (x) { if (x[2] > i) x[2]--; x[3] = x[3].map(function (w) { return w > i ? w - 1 : w; }); });
      $("eErr").textContent = ""; saveD(); renderSplit();
    });
    $("eForm").addEventListener("submit", function (e) {
      e.preventDefault();
      if (Dt.p.length < 2) { $("eErr").textContent = "先加入至少兩位旅伴。"; return; }
      var c = cur(), v = parseFloat(String($("eAmt").value).replace(/[^0-9.]/g, "")), amt = Math.round(v * Math.pow(10, c.d));
      if (!(amt > 0)) { $("eErr").textContent = "金額要大於 0。"; return; }
      var who = Array.prototype.map.call($("eWho").querySelectorAll("input:checked"), function (x) { return +x.value; });
      if (!who.length) { $("eErr").textContent = "至少選一個人分。"; return; }
      Dt.e.push([$("eWhat").value.trim().slice(0, 40), amt, +$("ePaid").value, who]);
      $("eWhat").value = ""; $("eAmt").value = ""; $("eErr").textContent = ""; saveD(); renderSplit(); toast("已記一筆");
    });
    $("receipt").addEventListener("click", function (e) {
      var x = e.target.closest("[data-ex]"); if (x) { Dt.e.splice(+x.dataset.ex, 1); saveD(); renderSplit(); return; }
      if (e.target.id === "sCopy") {
        var r = computeSplit(), lines = [(Dt.t || "這趟旅行") + "・合計 " + money(r.total)];
        Dt.e.forEach(function (x) { lines.push("・" + (x[0] || "未命名") + " " + money(x[1]) + "（" + Dt.p[x[2]] + " 付）"); });
        lines.push("怎麼轉帳："); if (r.xfers.length) r.xfers.forEach(function (t) { lines.push(Dt.p[t.from] + " → " + Dt.p[t.to] + " " + money(t.amt)); }); else lines.push("大家都扯平了");
        copy(lines.join("\n"), "已複製結算");
      }
      if (e.target.id === "sLink") copy(location.origin + "/TravelKit/#d=" + b64e(JSON.stringify(Dt)), "已複製分享連結，對方打開就能看到同一份帳");
      if (e.target.id === "sReset") { if (confirmReset()) { Dt = { t: "", c: Dt.c, p: [], e: [] }; saveD(); renderSplit(); toast("已清空"); } }
    });
  }
  var resetArmed = 0;
  function confirmReset() { var now = Date.now(); if (now - resetArmed < 3000) { resetArmed = 0; return true; } resetArmed = now; toast("再按一次「清空」確認"); return false; }
  function renderSplitReceiptOnly() { var h = $("receipt").querySelector("h3"); if (h) h.textContent = Dt.t || "這趟旅行"; }

  /* ================= 跳轉列 ================= */
  function bindJump() {
    var links = Array.prototype.slice.call(document.querySelectorAll("#jump a"));
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); }); });
    }, { rootMargin: "-40% 0px -55% 0px" });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) io.observe(s); });
  }

  /* ================= 啟動 ================= */
  function renderTrip() { renderTicket(); renderBoard(); renderTime(); renderPlugs(); renderSun(); buildTips(); renderPack(); }
  picker($("fromIn"), $("fromList"), function (c) { trip.from = c.id; saveTrip(); renderTrip(); });
  picker($("toIn"), $("toList"), function (c) {
    trip.to = c.id; saveTrip();
    var k = curForCountry(c.cc); if (k && !Dt.e.length && !Dt.p.length) { Dt.c = k; saveD(); renderSplit(); }
    renderTrip();
  });
  $("dStart").addEventListener("change", function () { trip.start = this.value; if (trip.end && trip.end < trip.start) trip.end = ""; saveTrip(); renderTrip(); });
  $("dEnd").addEventListener("change", function () { trip.end = this.value; saveTrip(); renderTrip(); });
  bindPack(); bindSplit(); bindJump();
  renderTrip(); renderSplit();
  setInterval(function () { if (TO()) { renderBoard(); renderTime(); } }, 30000);
  var go = new URLSearchParams(location.search).get("go");
  if (importedSplit) { saveD(); try { history.replaceState(null, "", location.pathname + "#split"); } catch (e) { /* file */ } toast("已載入分享的帳"); }
  var target = importedSplit ? "split" : (go || (location.hash || "").slice(1));
  if (target && document.getElementById(target)) setTimeout(function () { document.getElementById(target).scrollIntoView(); }, 60);
})();
