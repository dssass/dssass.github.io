/* 電視該買幾吋，從 /TVFit/ 併進來。localStorage 的鍵名和網址參數都沿用原本的，存過的資料和舊的分享連結才讀得到 */
(function () {
  "use strict";
  var I18N = {
    en: {
      title: "TVFit: What Size TV for Your Room?",
      home: "dssass.com", calcH: "Calculator",
      sub: "How far is your sofa from the wall? Get the TV size that fills your view the way film engineers recommend, and see whether 4K actually shows from your seat.",
      tabD: "I know my distance", tabS: "I have a TV",
      distL: "Eyes to screen", distHint: "Measure from where your eyes are when you sit, not from the sofa's back.",
      recK: "Best size for you", p30: "Everyday (SMPTE 30°)", p40: "Cinema (THX 40°)",
      recR: function (lo, hi, d) { return "Anything from " + lo + " to " + hi + " inches lands in the sweet spot at " + d + "."; },
      recTiny: "That's very close. A monitor-sized screen is plenty.",
      sizeL: "Your TV (diagonal, 16:9)", seatK: "Sit about this far away",
      seatR: function (cine, every) { return cine + " for a cinema feel, up to " + every + " for everyday viewing."; },
      dimK: "Screen width × height", k4K: "Full 4K detail within",
      share: "Share result", copy: "Copy link",
      roomH: "Your living room, from above (to scale)", lgA: function (a) { return "Your view angle: " + a + "°"; }, lgZ: "30°–40° sweet spot",
      tblH: "Every common size, from your seat", tblHs: "Common sizes at that sweet-spot distance",
      thS: "Size", thA: "Angle", thB: "Fill", thV: "Verdict", th4: "4K visible?",
      vSmall: "Small", vOk: "Everyday", vCine: "Cinema", vBig: "Too wide",
      k4yes: "Yes", k4no: function (d) { return "No, sit < " + d; },
      sofa: "you", tv: "TV", wall: "wall",
      whyH: "Why these numbers",
      f1h: "30° for everyday", f1p: "SMPTE, the film and TV engineering society, recommends the screen fill at least 30° of your horizontal view. Good for news, sports and mixed use.",
      f2h: "36°–40° for movies", f2p: "THX suggests 36° to 40° for a cinema feel. Go wider and you start turning your head to follow the action.",
      f3h: "When 4K stops mattering", f3p: "With normal (20/20) vision you can tell apart details about 1 arcminute wide. Sit farther than the point where one 4K pixel shrinks below that, and 4K looks the same as 1080p.",
      srcH: "Sources and method",
      s1: "Inch Calculator: SMPTE 30° and THX 36°–40° viewing angles", s2: "RTINGS: TV size to distance relationship", s3: "Wikipedia: Visual acuity (20/20 ≈ 1 arcminute)",
      meth: "Screen width = 2 × distance × tan(angle ÷ 2); a 16:9 screen is 0.872 × its diagonal wide. These are guidelines, not rules: room light, seating and taste matter too.",
      priv: "No sign-up, nothing sent anywhere. Only your language and unit choice are saved in this browser.",
      copied: "Link copied", copyFail: "Couldn't copy. Select the address bar instead.",
      shareText: function (d, lo, hi) { return "I sit " + d + " from my TV, so the sweet spot is " + lo + "–" + hi + " inches. Check yours:"; },
      shareTextS: function (s, d) { return "For a " + s + "-inch TV, sit about " + d + " away. Check yours:"; },
      inch: "in"
    },
    zh: {
      title: "電視該買幾吋",
      home: "dssass.com", calcH: "計算器",
      sub: "沙發離電視多遠？算出符合影視工程建議的電視尺寸，順便看看從你的座位到底看不看得出 4K。",
      tabD: "我知道距離", tabS: "我已經有電視",
      distL: "眼睛到螢幕的距離", distHint: "從坐下時眼睛的位置量起，不是從沙發椅背。",
      recK: "最適合你的尺寸", p30: "日常觀看（SMPTE 30°）", p40: "電影感（THX 40°）",
      recR: function (lo, hi, d) { return "距離 " + d + " 時，" + lo + " 到 " + hi + " 吋都在舒適範圍內。"; },
      recTiny: "這個距離很近，螢幕尺寸的顯示器就夠了。",
      sizeL: "你的電視（對角線，16:9）", seatK: "建議坐這麼遠",
      seatR: function (cine, every) { return "想要電影感坐 " + cine + "，日常看最遠到 " + every + "。"; },
      dimK: "螢幕寬 × 高", k4K: "看得出 4K 細節的距離",
      share: "分享結果", copy: "複製連結",
      roomH: "從上方看你的客廳（等比例）", lgA: function (a) { return "你的視角：" + a + "°"; }, lgZ: "30°–40° 舒適範圍",
      tblH: "常見尺寸在你座位的效果", tblHs: "在舒適距離下的常見尺寸",
      thS: "尺寸", thA: "視角", thB: "佔視野", thV: "評價", th4: "看得出 4K？",
      vSmall: "偏小", vOk: "日常", vCine: "電影感", vBig: "太大",
      k4yes: "看得出", k4no: function (d) { return "否，要 < " + d; },
      sofa: "你", tv: "電視", wall: "牆",
      whyH: "這些數字怎麼來的",
      f1h: "日常觀看 30°", f1p: "美國電影電視工程師協會（SMPTE）建議螢幕至少佔水平視野 30°，適合新聞、運動和一般節目。",
      f2h: "看電影 36°–40°", f2p: "THX 建議 36° 到 40°，有電影院的感覺。再寬就得轉頭才看得到畫面兩側。",
      f3h: "什麼時候 4K 就沒差了", f3p: "視力 1.0（20/20）大約能分辨 1 角分寬的細節。坐得比「一個 4K 像素小於 1 角分」的距離還遠，4K 看起來就跟 1080p 一樣。",
      srcH: "出處與計算方式",
      s1: "Inch Calculator：SMPTE 30° 與 THX 36°–40° 視角建議", s2: "RTINGS：電視尺寸與距離的關係", s3: "維基百科：視力（20/20 約 1 角分）",
      meth: "螢幕寬 = 2 × 距離 × tan(視角 ÷ 2)；16:9 螢幕的寬是對角線的 0.872 倍。這些是建議值，房間亮度、座位和個人喜好也很重要。",
      priv: "不用註冊、不傳送任何資料，只會在這個瀏覽器記住你的語言和單位。",
      copied: "已複製連結", copyFail: "無法複製，請直接複製網址列。",
      shareText: function (d, lo, hi) { return "我坐在離電視 " + d + " 的地方，最適合 " + lo + "–" + hi + " 吋。算算你家："; },
      shareTextS: function (s, d) { return s + " 吋電視建議坐 " + d + " 遠。算算你家："; },
      inch: "吋"
    }
  };
  var UKEY = "dssass-tvfit-unit";
  var SIZES = [32, 43, 50, 55, 65, 75, 85, 98, 100];
  var R16 = 16 / Math.sqrt(16 * 16 + 9 * 9), H16 = 9 / Math.sqrt(16 * 16 + 9 * 9); // width & height per diagonal
  var ARCMIN = Math.tan(Math.PI / 180 / 60);
  var lang = "en", unit = "m", mode = "dist", distCm = 250, sizeIn = 65;
  var root = document.querySelector(".r-tv"), $ = function (s) { return document.getElementById("tv-" + s.slice(1)); };
  function T() { return I18N[lang]; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function qp(k) { return Kit.qp("tv", k); }

  // math (all lengths in cm, sizes in inches)
  function widthForAngle(dCm, deg) { return 2 * dCm * Math.tan(deg * Math.PI / 360); }
  function diagForAngle(dCm, deg) { return widthForAngle(dCm, deg) / R16 / 2.54; }
  function angleFor(dCm, diagIn) { return 2 * Math.atan(diagIn * 2.54 * R16 / 2 / dCm) * 180 / Math.PI; }
  function distForAngle(diagIn, deg) { return diagIn * 2.54 * R16 / 2 / Math.tan(deg * Math.PI / 360); }
  function dist4K(diagIn, px) { return (diagIn * 2.54 * R16 / px) / ARCMIN; }

  function fmtLen(cm, short) {
    if (unit === "ft") { var ft = cm / 30.48; if (short) return ft.toFixed(1) + " ft"; var f = Math.floor(ft), i = Math.round((ft - f) * 12); if (i === 12) { f++; i = 0; } return f + " ft " + i + " in"; }
    return (cm / 100).toFixed(cm < 100 ? 2 : 1) + " m";
  }
  function fmtLenS(cm) { return unit === "ft" ? (cm / 30.48).toFixed(1) + " ft" : (cm / 100).toFixed(1) + " m"; }

  function verdict(a) {
    if (a < 30) return ["t-small", T().vSmall];
    if (a < 36) return ["t-ok", T().vOk];
    if (a <= 40.5) return ["t-cine", T().vCine];
    return ["t-big", T().vBig];
  }

  function renderTable(dCm, pick) {
    var t = T(), html = "";
    SIZES.forEach(function (s) {
      var a = angleFor(dCm, s), v = verdict(a), d4 = dist4K(s, 3840);
      var pct = Math.min(100, a / 60 * 100);
      var col = a < 30 ? "var(--muted)" : a <= 40.5 ? "var(--ok)" : "var(--hot)";
      var k4 = dCm <= d4 ? '<span class="k4">' + t.k4yes + "</span>" : '<span class="k4"><b>' + t.k4no(fmtLenS(d4)) + "</b></span>";
      html += '<tr class="' + (s === pick ? "pick" : "") + '"><td class="sz">' + s + '"</td><td>' + a.toFixed(0) + '°</td><td class="hide-s"><div class="bar"><div class="zone" style="left:50%;width:16.7%"></div><span style="width:' + pct.toFixed(1) + "%;background:" + col + '"></span></div></td><td><span class="tag ' + v[0] + '">' + v[1] + "</span></td><td>" + k4 + "</td></tr>";
    });
    $("#tb").innerHTML = html;
  }

  function renderRoom(dCm, diagIn) {
    var t = T(), svg = $("#room");
    var W = 600, H = 360, wallY = 44;
    var wCm = diagIn * 2.54 * R16;
    var span = Math.max(dCm * 1.25, wCm * 1.35, 150);
    var sc = (H - wallY - 40) / dCm; // px per cm vertically fit
    sc = Math.min(sc, (W - 60) / Math.max(wCm, widthForAngle(dCm, 40)));
    var cx = W / 2, eyeY = wallY + dCm * sc;
    var hw = wCm * sc / 2;
    var z30 = widthForAngle(dCm, 30) * sc / 2, z40 = widthForAngle(dCm, 40) * sc / 2;
    var a = angleFor(dCm, diagIn);
    var s = "";
    s += '<defs><radialGradient id="tv-gl" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#5ee6ff" stop-opacity=".35"/><stop offset="1" stop-color="#5ee6ff" stop-opacity="0"/></radialGradient></defs>';
    s += '<rect x="0" y="0" width="' + W + '" height="' + wallY + '" fill="#0e1428"/><line x1="0" y1="' + wallY + '" x2="' + W + '" y2="' + wallY + '" stroke="#24305a" stroke-width="2"/>';
    s += '<text x="12" y="28" fill="#8e98bd" font-size="18" font-family="inherit">' + t.wall + "</text>";
    // sweet zone wedge
    s += '<path d="M' + cx + " " + eyeY + " L" + (cx - z40) + " " + wallY + " L" + (cx - z30) + " " + wallY + ' Z" fill="rgba(93,242,166,.18)"/>';
    s += '<path d="M' + cx + " " + eyeY + " L" + (cx + z30) + " " + wallY + " L" + (cx + z40) + " " + wallY + ' Z" fill="rgba(93,242,166,.18)"/>';
    // view cone
    s += '<path d="M' + cx + " " + eyeY + " L" + (cx - hw) + " " + wallY + " L" + (cx + hw) + " " + wallY + ' Z" fill="url(#tv-gl)" stroke="#5ee6ff" stroke-width="1.5" stroke-dasharray="4 4"/>';
    // tv
    s += '<rect x="' + (cx - hw) + '" y="' + (wallY - 2) + '" width="' + (2 * hw) + '" height="8" rx="2" fill="#5ee6ff"/>';
    s += '<text x="' + cx + '" y="' + (wallY - 9) + '" text-anchor="middle" fill="#e8ecfb" font-size="21" font-weight="700" font-family="inherit">' + diagIn + '" ' + t.tv + "</text>";
    // distance line
    var lx = Math.max(24, cx - Math.max(hw, z40) - 26);
    s += '<line x1="' + lx + '" y1="' + (wallY + 6) + '" x2="' + lx + '" y2="' + eyeY + '" stroke="#a78bfa" stroke-width="1.5"/>';
    s += '<line x1="' + (lx - 6) + '" y1="' + eyeY + '" x2="' + (lx + 6) + '" y2="' + eyeY + '" stroke="#a78bfa" stroke-width="1.5"/>';
    s += '<text x="' + (lx + 8) + '" y="' + ((wallY + eyeY) / 2) + '" fill="#a78bfa" font-size="21" font-weight="700" font-family="inherit">' + fmtLen(dCm, true) + "</text>";
    // angle arc
    var r = Math.min(60, (eyeY - wallY) * 0.4), ang = a * Math.PI / 360;
    s += '<path d="M' + (cx - r * Math.sin(ang)) + " " + (eyeY - r * Math.cos(ang)) + " A" + r + " " + r + " 0 0 1 " + (cx + r * Math.sin(ang)) + " " + (eyeY - r * Math.cos(ang)) + '" fill="none" stroke="#5ee6ff" stroke-width="2"/>';
    s += '<text x="' + cx + '" y="' + (eyeY - r - 8) + '" text-anchor="middle" fill="#5ee6ff" font-size="22" font-weight="700" font-family="inherit">' + a.toFixed(0) + "°</text>";
    // sofa + head
    var sw = Math.max(70, 200 * sc); sw = Math.min(sw, 240);
    s += '<rect x="' + (cx - sw / 2) + '" y="' + (eyeY + 8) + '" width="' + sw + '" height="18" rx="7" fill="#24305a"/>';
    s += '<circle cx="' + cx + '" cy="' + eyeY + '" r="11" fill="#a78bfa"/>';
    s += '<text x="' + cx + '" y="' + (eyeY + 46) + '" text-anchor="middle" fill="#e8ecfb" font-size="18" font-family="inherit">' + t.sofa + "</text>";
    svg.setAttribute("viewBox", "0 0 " + W + " " + Math.ceil(eyeY + 54));
    svg.innerHTML = s;
    $("#lgA").textContent = t.lgA(a.toFixed(0));
  }

  function nearestSize(x) { var b = SIZES[0]; SIZES.forEach(function (s) { if (Math.abs(s - x) < Math.abs(b - x)) b = s; }); return b; }

  function render() {
    var t = T();
    if (mode === "dist") {
      var lo = Math.round(diagForAngle(distCm, 30)), hi = Math.round(diagForAngle(distCm, 40));
      $("#recV").innerHTML = lo + "–" + hi + "<small>" + t.inch + "</small>";
      $("#recR").textContent = hi < 30 ? t.recTiny : t.recR(lo, hi, fmtLen(distCm));
      $("#p30v").textContent = lo + '"'; $("#p40v").textContent = hi + '"';
      $("#tblH").textContent = t.tblH;
      var pick = nearestSize(Math.round(diagForAngle(distCm, 35)));
      renderTable(distCm, pick);
      renderRoom(distCm, pick);
    } else {
      var dC = distForAngle(sizeIn, 40), dE = distForAngle(sizeIn, 30), mid = distForAngle(sizeIn, 35);
      $("#seatV").textContent = fmtLen(dC) + " – " + fmtLen(dE);
      $("#seatR").textContent = t.seatR(fmtLen(dC), fmtLen(dE));
      var w = sizeIn * 2.54 * R16, h = sizeIn * 2.54 * H16;
      $("#dimV").textContent = unit === "ft" ? (w / 2.54).toFixed(0) + "×" + (h / 2.54).toFixed(0) + " in" : w.toFixed(0) + "×" + h.toFixed(0) + " cm";
      $("#k4V").textContent = fmtLen(dist4K(sizeIn, 3840));
      $("#tblH").textContent = t.tblHs;
      renderTable(mid, sizeIn);
      renderRoom(Math.round(mid), sizeIn);
    }
  }

  function syncInputs() {
    var v = unit === "ft" ? distCm / 30.48 : distCm / 100;
    $("#dist").value = v.toFixed(unit === "ft" ? 1 : 2).replace(/0$/, "");
    $("#distR").value = Math.round(distCm);
    $("#uLbl").textContent = unit;
    root.querySelectorAll(".unit button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-u") === unit); });
  }

  function setMode(m) {
    mode = m;
    $("#paneD").hidden = m !== "dist"; $("#paneS").hidden = m !== "size";
    $("#tabD").classList.toggle("on", m === "dist"); $("#tabS").classList.toggle("on", m === "size");
    $("#tabD").setAttribute("aria-selected", m === "dist"); $("#tabS").setAttribute("aria-selected", m === "size");
    render();
  }

  function applyLang() {
    var t = T();
    root.querySelectorAll("[data-i]").forEach(function (el) { var v = t[el.getAttribute("data-i")]; if (typeof v === "string") el.textContent = v; });
    $("#h1").innerHTML = lang === "zh" ? "電視該買<b>幾吋</b>？" : "TV<b>FIT</b>";
    var opts = "";
    SIZES.forEach(function (s) { opts += '<option value="' + s + '"' + (s === sizeIn ? " selected" : "") + ">" + s + " " + (lang === "zh" ? "吋" : "inch") + "</option>"; });
    $("#size").innerHTML = opts;
    render();
  }

  function shareURL() {
    var u = new URL("https://www.dssass.com/TVFit/"); // 這個網址有自己的分享預覽圖，打開會轉到這裡
    if (mode === "dist") u.searchParams.set("d", (distCm / 100).toFixed(2)); else u.searchParams.set("tv", String(sizeIn));
    if (unit === "ft") u.searchParams.set("u", "ft");
    u.searchParams.set("lang", lang);
    return u.toString();
  }
  function shareText() {
    var t = T();
    if (mode === "dist") return t.shareText(fmtLen(distCm), Math.round(diagForAngle(distCm, 30)), Math.round(diagForAngle(distCm, 40)));
    return t.shareTextS(sizeIn, fmtLen(distForAngle(sizeIn, 35)));
  }
  var toast = Kit.toast;
  function copyLink() {
    var txt = shareText() + " " + shareURL();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(T().copied); }, function () { toast(T().copyFail); });
    else toast(T().copyFail);
  }

  // events
  root.querySelectorAll(".tabs button").forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });
  root.querySelectorAll(".unit button").forEach(function (b) { b.addEventListener("click", function () { unit = b.getAttribute("data-u"); lsSet(UKEY, unit); syncInputs(); render(); }); });
  $("#dist").addEventListener("input", function () {
    var v = parseFloat(this.value); if (!isFinite(v) || v <= 0) return;
    var cm = unit === "ft" ? v * 30.48 : v * 100;
    distCm = Math.max(50, Math.min(1000, cm));
    $("#distR").value = Math.round(distCm); render();
  });
  $("#distR").addEventListener("input", function () { distCm = +this.value; syncInputs(); render(); });
  $("#size").addEventListener("change", function () { sizeIn = +this.value; render(); });
  $("#share").addEventListener("click", function () {
    if (navigator.share) navigator.share({ title: T().title, text: shareText(), url: shareURL() }).catch(function () { /* cancelled */ });
    else copyLink();
  });
  $("#copy").addEventListener("click", copyLink);

  // init
  lang = Kit.lang();
  Kit.on("lang", function (l) { lang = l; applyLang(); });
  var qu = qp("u"), su = lsGet(UKEY);
  unit = qu === "ft" || qu === "m" ? qu : (su === "ft" || su === "m" ? su : (/^en-US/i.test(navigator.language || "") ? "ft" : "m"));
  var qd = parseFloat(qp("d")); if (isFinite(qd) && qd > 0.4 && qd <= 10) distCm = qd * 100;
  var qt = parseInt(qp("tv"), 10); if (SIZES.indexOf(qt) >= 0) { sizeIn = qt; mode = "size"; }
  syncInputs();
  applyLang();
  setMode(mode);
})();
