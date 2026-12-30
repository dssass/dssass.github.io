/* 理財試算 MoneyKit：定期定額、發薪分配、貸款還款、目標反推、還貸還是投資 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "dssass-moneykit-v1";
  var TABS = ["invest", "payday", "loan", "goal", "versus"];
  var TITLES = { invest: "定期定額複利試算", payday: "發薪分配", loan: "貸款還款試算", goal: "存錢目標反推", versus: "先還貸款還是先投資" };
  var DEF = {
    invest: { p: 100000, m: 10000, r: 6, y: 20, i: 2, real: false },
    payday: { i: 40000, s: 20, f: 15000, h: 0, n: 6 },
    loan: { a: 10000000, r: 2.2, y: 30, g: 0, x: 0, m: "ep" },
    goal: { t: 3000000, y: 10, r: 6, p: 0 },
    versus: { a: 8000000, lr: 2.2, y: 25, x: 10000, ir: 6 }
  };
  var FIELDS = {
    invest: [
      { k: "p", label: "一開始投入", unit: "元", money: 1, lim: [0, 1e8], range: [0, 2000000, 10000] },
      { k: "m", label: "每月投入", unit: "元", money: 1, lim: [0, 1e7], range: [0, 60000, 500], presets: [[3000, "3,000"], [5000, "5,000"], [10000, "1 萬"], [20000, "2 萬"]] },
      { k: "r", label: "預估年化報酬率", unit: "%", lim: [-20, 50], range: [0, 15, 0.5], hint: "這是你自己假設的數字，不是保證報酬；可以多試幾個看差別。" },
      { k: "y", label: "投資年數", unit: "年", int: 1, lim: [1, 60], range: [1, 50, 1] },
      { k: "i", label: "預估通膨率", unit: "%", lim: [0, 20], range: [0, 6, 0.5] }
    ],
    payday: [
      { k: "i", label: "每月實領收入", unit: "元", money: 1, lim: [1, 1e8], range: [0, 200000, 1000] },
      { k: "s", label: "先存比例", unit: "%", lim: [0, 90], range: [0, 60, 1], presets: [[10, "10%"], [20, "20%"], [30, "30%"]] },
      { k: "f", label: "固定支出", unit: "元", money: 1, lim: [0, 1e8], range: [0, 100000, 500], hint: "房租、電話費、保險、訂閱這類每個月一定要付的錢。" },
      { k: "h", label: "現在有的預備金", unit: "元", money: 1, lim: [0, 1e9], range: [0, 500000, 5000] },
      { k: "n", label: "想準備幾個月生活費", unit: "個月", int: 1, lim: [1, 24], range: [1, 12, 1], presets: [[3, "3 個月"], [6, "6 個月"], [12, "12 個月"]] }
    ],
    loan: [
      { k: "a", label: "貸款金額", unit: "元", money: 1, words: 1, lim: [1, 1e10], range: [100000, 30000000, 100000] },
      { k: "r", label: "年利率", unit: "%", lim: [0, 40], range: [0, 15, 0.05] },
      { k: "y", label: "貸款年限", unit: "年", int: 1, lim: [1, 50], range: [1, 40, 1] },
      { k: "g", label: "寬限期（選填）", unit: "年", int: 1, lim: [0, 10], range: [0, 5, 1], hint: "寬限期內只繳利息，之後在剩下的年限內攤還本金。" },
      { k: "x", label: "每月多還本金（選填）", unit: "元", money: 1, lim: [0, 1e8], range: [0, 50000, 1000], hint: "開始還本金後，每月在應繳金額之外多還的錢。" }
    ],
    goal: [
      { k: "t", label: "想存到", unit: "元", money: 1, words: 1, lim: [10000, 1e10], range: [100000, 20000000, 100000], presets: [[1000000, "100 萬"], [3000000, "300 萬"], [10000000, "1,000 萬"]] },
      { k: "y", label: "給自己幾年", unit: "年", int: 1, lim: [1, 60], range: [1, 40, 1] },
      { k: "r", label: "預估年化報酬率", unit: "%", lim: [0, 50], range: [0, 15, 0.5], hint: "放定存就填定存利率；這是假設，不是保證。" },
      { k: "p", label: "現在已經有", unit: "元", money: 1, lim: [0, 1e10], range: [0, 5000000, 50000] }
    ],
    versus: [
      { k: "a", label: "剩餘貸款", unit: "元", money: 1, words: 1, lim: [1, 1e10], range: [100000, 30000000, 100000] },
      { k: "lr", label: "貸款年利率", unit: "%", lim: [0, 40], range: [0, 15, 0.05] },
      { k: "y", label: "剩餘年限", unit: "年", int: 1, lim: [1, 50], range: [1, 40, 1] },
      { k: "x", label: "每月多出來的錢", unit: "元", money: 1, lim: [0, 1e8], range: [0, 50000, 1000] },
      { k: "ir", label: "預估投資年化報酬率", unit: "%", lim: [0, 50], range: [0, 15, 0.5], hint: "你自己假設的數字，實際會上下波動。" }
    ]
  };

  /* ---------- 格式 ---------- */
  function trim(n, d) { return String(+n.toFixed(d)); }
  function wan(v) {
    var a = Math.abs(v), s = v < 0 ? "-" : "";
    if (a >= 1e8) return s + trim(a / 1e8, 2) + " 億";
    if (a >= 1e4) return s + trim(a / 1e4, a >= 1e6 ? 0 : 1) + " 萬";
    return s + Math.round(a).toLocaleString("zh-TW");
  }
  function fmt(v) { return Math.round(v).toLocaleString("zh-TW"); }
  function full(v) { return "NT$ " + fmt(v); }
  function pct(v) { return (Math.round(v * 10) / 10) + "%"; }
  function dur(months) {
    var y = Math.floor(months / 12), m = months % 12, s = "";
    if (y) s += y + " 年";
    if (m || !y) s += (s ? " " : "") + m + " 個月";
    return s;
  }
  function words(v) { return v >= 1e8 ? "約 " + trim(v / 1e8, 2) + " 億" : v >= 1e4 ? "約 " + trim(v / 1e4, 1) + " 萬" : ""; }
  function niceMax(v) {
    if (v <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }

  /* ---------- 狀態 ---------- */
  var S = {};
  function fdef(tab, k) { return FIELDS[tab].filter(function (f) { return f.k === k; })[0]; }
  function clamp(tab, k, v) {
    var f = fdef(tab, k); v = +v;
    if (!isFinite(v)) v = DEF[tab][k];
    v = Math.min(f.lim[1], Math.max(f.lim[0], v));
    return f.int || f.money ? Math.round(v) : Math.round(v * 100) / 100;
  }
  function hashTab() { var h = location.hash.replace("#", ""); return TABS.indexOf(h) >= 0 ? h : null; }
  function load() {
    TABS.forEach(function (t) { S[t] = Object.assign({}, DEF[t]); });
    try {
      var raw = localStorage.getItem(KEY), o = raw ? JSON.parse(raw) : null;
      if (o) TABS.forEach(function (t) { if (o[t]) Object.keys(DEF[t]).forEach(function (k) { if (k in o[t]) S[t][k] = o[t][k]; }); });
      else {
        var old = localStorage.getItem("dssass-compound-v1");   // 舊版「定期定額複利試算」的設定
        if (old) { old = JSON.parse(old); Object.keys(DEF.invest).forEach(function (k) { if (k in old) S.invest[k] = old[k]; }); }
      }
      if (o && o.tab && TABS.indexOf(o.tab) >= 0) S.tab = o.tab;
    } catch (e) { /* storage unavailable */ }
    var tab = hashTab(), q = new URLSearchParams(location.search);
    if (tab) {   // 分享連結：網址參數只套用到 # 指定的那個工具
      FIELDS[tab].forEach(function (f) { if (q.has(f.k)) S[tab][f.k] = q.get(f.k); });
      if (tab === "invest" && q.has("real")) S.invest.real = q.get("real") === "1";
      if (tab === "loan" && (q.get("m") === "ep" || q.get("m") === "pp")) S.loan.m = q.get("m");
      S.tab = tab;
    }
    TABS.forEach(function (t) { FIELDS[t].forEach(function (f) { S[t][f.k] = clamp(t, f.k, S[t][f.k]); }); });
    S.invest.real = !!S.invest.real;
    if (S.loan.m !== "pp") S.loan.m = "ep";
    if (!S.tab) S.tab = "invest";
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  /* ---------- 輸入欄位 ---------- */
  var syncers = {};
  function buildFields(tab) {
    var box = $(tab + "Fields"), st = S[tab];
    box.innerHTML = FIELDS[tab].map(function (f) {
      var id = tab + "-" + f.k;
      return '<div class="field"><div class="field-top"><label for="' + id + '">' + f.label + '</label><span class="num-in"><input id="' + id + '" autocomplete="off" inputmode="' + (f.money || f.int ? "numeric" : "decimal") + '"' + (f.money ? "" : ' class="short"') + "><span>" + f.unit + "</span></span></div>" +
        (f.words ? '<div class="words" id="' + id + '-w"></div>' : "") +
        '<input type="range" id="' + id + '-r" min="' + f.range[0] + '" max="' + f.range[1] + '" step="' + f.range[2] + '" aria-label="' + f.label + '">' +
        (f.presets ? '<div class="presets">' + f.presets.map(function (p) { return '<button type="button" data-k="' + f.k + '" data-v="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>" : "") +
        (f.hint ? '<p class="hint">' + f.hint + "</p>" : "") + "</div>";
    }).join("");
    function sync(k, skipRange) {
      var f = fdef(tab, k), id = tab + "-" + k, v = st[k];
      $(id).value = f.money ? Math.round(v).toLocaleString("en-US") : String(v);
      if (!skipRange) $(id + "-r").value = v;
      if (f.words) $(id + "-w").textContent = words(v);
    }
    FIELDS[tab].forEach(function (f) {
      var id = tab + "-" + f.k;
      $(id + "-r").addEventListener("input", function () { st[f.k] = clamp(tab, f.k, this.value); sync(f.k, true); update(tab); });
      $(id).addEventListener("change", function () {
        var v = this.value.replace(/[,\s]/g, "");
        st[f.k] = clamp(tab, f.k, v === "" ? f.lim[0] : v); sync(f.k); update(tab);
      });
      $(id).addEventListener("focus", function () { this.select(); });
    });
    box.querySelectorAll(".presets button").forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-k"); st[k] = +b.getAttribute("data-v"); sync(k); update(tab); });
    });
    syncers[tab] = function () { st = S[tab]; FIELDS[tab].forEach(function (f) { sync(f.k); }); };
    syncers[tab]();
  }

  /* ================= 定期定額 ================= */
  function growth(p, m, rPct, years, iPct, real) {
    var rm = Math.pow(1 + rPct / 100, 1 / 12) - 1;
    var bal = p, contrib = p, rows = [{ y: 0, bal: p, contrib: p }];
    for (var y = 1; y <= years; y++) {
      for (var k = 0; k < 12; k++) { bal = bal * (1 + rm) + m; contrib += m; }
      rows.push({ y: y, bal: bal, contrib: contrib });
    }
    if (real) { var inf = 1 + iPct / 100; rows.forEach(function (r) { var d = Math.pow(inf, r.y); r.bal /= d; r.contrib /= d; }); }
    rows.forEach(function (r) { r.gain = r.bal - r.contrib; });
    return rows;
  }
  var ivRows = [], ivGeo = null;
  function tile(k, v, d) { return '<div class="tile"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="d">' + d + "</div></div>"; }
  function renderInvest() {
    var s = S.invest;
    ivRows = growth(s.p, s.m, s.r, s.y, s.i, s.real);
    var last = ivRows[ivRows.length - 1];
    $("ivLabel").textContent = s.y + " 年後大約會有" + (s.real ? "（以今天的購買力計算）" : "");
    $("ivBig").innerHTML = wan(last.bal) + "<small>元</small>";
    $("ivBig").title = full(last.bal);
    var gp = last.bal > 0 ? last.gain / last.bal * 100 : 0;
    $("ivP").textContent = wan(last.contrib); $("ivG").textContent = wan(last.gain);
    $("ivPp").textContent = "佔 " + pct(100 - gp); $("ivGp").textContent = "佔 " + pct(gp);
    var pw = Math.max(0, Math.min(100, 100 - gp));
    $("ivBarP").style.width = pw + "%"; $("ivBarG").style.width = (100 - pw) + "%";
    drawInvest();
    // 重點卡
    var html = [], cross = null, i;
    for (i = 1; i < ivRows.length; i++) if (ivRows[i].gain > ivRows[i].contrib) { cross = ivRows[i].y; break; }
    html.push(tile("獲利超過本金", cross ? "第 " + cross + " 年" : (s.y + " 年內還沒有"), cross ? "從這一年起，錢幫你賺的比你自己存的多" : "拉長年數或提高報酬率試試看"));
    var hit = [];
    [1e6, 5e6, 1e7].forEach(function (g) { for (var j = 0; j < ivRows.length; j++) if (ivRows[j].bal >= g) { hit.push(wan(g) + "：第 " + ivRows[j].y + " 年"); return; } });
    html.push(tile("里程碑", hit.length ? hit[0].split("：")[1] : "未達 100 萬", hit.length ? hit.join("　") : "在 " + s.y + " 年內還沒到 100 萬"));
    if (s.y > 5) {
      var late = growth(s.p, s.m, s.r, s.y - 5, s.i, s.real), lb = late[late.length - 1].bal;
      if (s.real) lb = lb / Math.pow(1 + s.i / 100, 5);
      html.push(tile("晚 5 年才開始", "少 " + wan(last.bal - lb), "同樣的條件只投 " + (s.y - 5) + " 年，最後約 " + wan(lb) + " 元"));
    }
    html.push(tile("如果每年提領 4%", "每月約 " + wan(last.bal * 0.04 / 12) + " 元", "只是用最後金額 × 4% ÷ 12 換算，沒有考慮之後的報酬與通膨"));
    $("ivTiles").innerHTML = html.join("");
    // 敏感度
    var h = "<tr><th>年化報酬率</th><th>最後金額</th><th>其中獲利</th></tr>";
    [-2, -1, 0, 1, 2].forEach(function (d) {
      var r = Math.round((s.r + d) * 10) / 10; if (r < -20 || r > 50) return;
      var l = growth(s.p, s.m, r, s.y, s.i, s.real); l = l[l.length - 1];
      h += '<tr class="' + (d === 0 ? "cur" : "") + '"><td>' + r + "%" + (d === 0 ? "（目前）" : "") + '</td><td class="n">' + wan(l.bal) + '</td><td class="n">' + wan(l.gain) + "</td></tr>";
    });
    $("ivSens").innerHTML = h;
    h = "<tr><th>年</th><th>累積投入</th><th>累積獲利</th><th>總資產</th></tr>";
    ivRows.forEach(function (r) { if (r.y) h += "<tr><td>第 " + r.y + ' 年</td><td class="n">' + fmt(r.contrib) + '</td><td class="n">' + fmt(r.gain) + '</td><td class="n"><b>' + fmt(r.bal) + "</b></td></tr>"; });
    $("ivYears").innerHTML = h;
  }
  function drawInvest() {
    var svg = $("ivChart"), box = $("ivBox"), rows = ivRows;
    var W = box.clientWidth || 600, H = W < 520 ? 250 : 320, padL = 46, padR = 14, padT = 14, padB = 26;
    var iw = W - padL - padR, ih = H - padT - padB;
    var maxV = Math.max.apply(null, rows.map(function (r) { return Math.max(r.bal, r.contrib); }));
    var minG = Math.min(0, Math.min.apply(null, rows.map(function (r) { return r.bal; })));
    var top = niceMax(maxV * 1.04), n = rows.length - 1 || 1;
    var x = function (i) { return padL + iw * i / n; };
    var y = function (v) { return padT + ih * (1 - (v - minG) / (top - minG)); };
    ivGeo = { x: x, y: y, padL: padL, iw: iw, n: n, W: W };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
    var out = [], g, t;
    for (g = 0; g <= 4; g++) {
      var v = minG + (top - minG) * g / 4, gy = y(v);
      out.push('<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--grid)"/>');
      out.push('<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + (v === 0 ? "0" : wan(v)) + "</text>");
    }
    var step = n <= 10 ? 1 : n <= 20 ? 5 : 10;
    for (t = 0; t <= n; t += step) out.push('<text x="' + x(t) + '" y="' + (H - 6) + '" text-anchor="middle">' + (t === 0 ? "現在" : t + " 年") + "</text>");
    var base = y(Math.max(0, minG));
    var pTop = rows.map(function (r, i) { return x(i) + "," + y(Math.min(r.contrib, Math.max(r.bal, 0))); });
    var bTop = rows.map(function (r, i) { return x(i) + "," + y(Math.max(r.bal, r.contrib)); });
    out.push('<path d="M' + bTop.join(" L") + " L" + pTop.slice().reverse().join(" L") + ' Z" fill="var(--amber)"/>');
    out.push('<path d="M' + x(0) + "," + base + " L" + pTop.join(" L") + " L" + x(n) + "," + base + ' Z" fill="var(--brown)"/>');
    out.push('<polyline points="' + pTop.join(" ") + '" fill="none" stroke="var(--paper)" stroke-width="2"/>');
    out.push('<polyline points="' + bTop.join(" ") + '" fill="none" stroke="var(--ink)" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round"/>');
    var last = rows[n], lx = x(n) - 6;
    if (y(last.contrib) - y(last.bal) > 18) out.push('<text class="dl" x="' + lx + '" y="' + ((y(last.bal) + y(last.contrib)) / 2 + 4) + '" text-anchor="end" style="fill:#fff">獲利</text>');
    if (base - y(last.contrib) > 18) out.push('<text class="dl" x="' + lx + '" y="' + ((y(last.contrib) + base) / 2 + 4) + '" text-anchor="end" style="fill:#fff">本金</text>');
    out.push('<line id="ivXh" y1="' + padT + '" y2="' + (padT + ih) + '" stroke="var(--ink)" stroke-dasharray="3 3" opacity="0"/>');
    out.push('<circle id="ivDot" r="5" fill="var(--paper)" stroke="var(--ink)" stroke-width="2" opacity="0"/>');
    svg.innerHTML = out.join("");
    $("ivTip").classList.remove("show");
  }
  function ivShow(clientX) {
    if (!ivGeo) return;
    var rect = $("ivChart").getBoundingClientRect(), g = ivGeo;
    var i = Math.round(((clientX - rect.left) * (g.W / rect.width) - g.padL) / g.iw * g.n);
    i = Math.max(0, Math.min(g.n, i));
    var r = ivRows[i], px = g.x(i), xh = $("ivXh"), dot = $("ivDot"), tip = $("ivTip");
    xh.setAttribute("x1", px); xh.setAttribute("x2", px); xh.setAttribute("opacity", ".6");
    dot.setAttribute("cx", px); dot.setAttribute("cy", g.y(r.bal)); dot.setAttribute("opacity", "1");
    tip.innerHTML = "<div>" + (r.y === 0 ? "現在" : "第 " + r.y + " 年") + "</div><b>" + full(r.bal) + "</b>" +
      '<div class="row"><span><i style="background:var(--brown)"></i>本金</span><span>' + wan(r.contrib) + "</span></div>" +
      '<div class="row"><span><i style="background:var(--amber)"></i>獲利</span><span>' + wan(r.gain) + "</span></div>";
    tip.classList.add("show");
    var bw = $("ivBox").clientWidth, tw = tip.offsetWidth, left = px * (rect.width / g.W) + 12;
    if (left + tw > bw) left = px * (rect.width / g.W) - tw - 12;
    tip.style.left = Math.max(0, left) + "px";
  }
  function ivHide() { $("ivTip").classList.remove("show"); var a = $("ivXh"), b = $("ivDot"); if (a) a.setAttribute("opacity", "0"); if (b) b.setAttribute("opacity", "0"); }

  /* ================= 貸款 ================= */
  function amortize(a, ratePct, years, graceY, extra, method) {
    var r = ratePct / 100 / 12, n = Math.round(years * 12), g = Math.round(graceY * 12), m = n - g;
    var bal = a, months = [], totI = 0;
    var P = r === 0 ? a / m : a * r * Math.pow(1 + r, m) / (Math.pow(1 + r, m) - 1);
    var fixed = a / m;
    for (var k = 1; k <= n && bal > 1e-7; k++) {
      var interest = bal * r, prin = k <= g ? 0 : (method === "ep" ? P - interest : fixed) + extra;
      if (prin > bal) prin = bal;
      bal -= prin; totI += interest; if (bal < 1e-7) bal = 0;
      months.push({ p: prin, i: interest, b: bal, pay: prin + interest, grace: k <= g });
    }
    return { months: months, totI: totI, n: months.length, first: months[Math.min(g, months.length - 1)], last: months[months.length - 1], P: P };
  }
  var lnYears = [], lnSel = null;
  function renderLoan() {
    var s = S.loan, err = $("lnErr");
    document.querySelectorAll("#lnSeg button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-m") === s.m ? "true" : "false"); });
    $("lnHint").textContent = s.m === "ep" ? "每月繳一樣的金額，房貸最常見的方式。" : "每月還一樣的本金，再加上剩餘本金的利息。前期繳比較多，之後逐月變少。";
    if (s.g >= s.y) { err.textContent = "寬限期必須比貸款年限短。"; $("lnOut").style.opacity = ".35"; return; }
    err.textContent = ""; $("lnOut").style.opacity = "";
    var ep = amortize(s.a, s.r, s.y, s.g, s.x, "ep"), pp = amortize(s.a, s.r, s.y, s.g, s.x, "pp");
    var cur = s.m === "ep" ? ep : pp, base = amortize(s.a, s.r, s.y, s.g, 0, s.m);
    $("lnK").textContent = s.m === "ep" ? "每月還款" : "第一個月還款";
    $("lnV").innerHTML = fmt(cur.first.pay) + "<small>元</small>";
    var sub = s.m === "ep" ? "共 " + dur(cur.n) : "最後一期降到 " + fmt(cur.last.pay) + " 元・共 " + dur(cur.n);
    if (s.g > 0) sub += "・前 " + s.g + " 年寬限期只繳利息：每月 " + fmt(s.a * s.r / 1200) + " 元";
    $("lnS").textContent = sub;
    $("lnInt").textContent = wan(cur.totI); $("lnInt").title = full(cur.totI);
    $("lnTot").textContent = wan(cur.totI + s.a); $("lnTot").title = full(cur.totI + s.a);
    $("lnEnd").textContent = dur(cur.n);
    $("lnRatio").textContent = (cur.totI / s.a * 100).toFixed(1) + "%";
    $("epFirst").textContent = fmt(ep.first.pay); $("epLast").textContent = fmt(ep.last.pay); $("epInt").textContent = fmt(ep.totI);
    $("ppFirst").textContent = fmt(pp.first.pay); $("ppLast").textContent = fmt(pp.last.pay); $("ppInt").textContent = fmt(pp.totI);
    $("cEP").classList.toggle("sel", s.m === "ep"); $("cPP").classList.toggle("sel", s.m === "pp");
    var diff = ep.totI - pp.totI;
    $("lnVerdict").innerHTML = diff > 0.5 ? "本金平均攤還少付 <b>" + fmt(diff) + "</b> 元利息（少 " + (diff / ep.totI * 100).toFixed(1) + "%），但前幾年每月要繳比較多。" : "利率 0% 時兩種方式總額一樣，只差在每月金額的分配。";
    var en = $("lnExtra");
    if (s.x > 0 && base.totI - cur.totI > 0.5) { en.hidden = false; en.innerHTML = "每月多還 <b>" + fmt(s.x) + "</b> 元，可以省下 <b>" + fmt(base.totI - cur.totI) + "</b> 元利息，提早 " + dur(base.n - cur.n) + "還清。"; }
    else en.hidden = true;
    lnYears = [];
    cur.months.forEach(function (mo, idx) {
      var yi = Math.floor(idx / 12);
      if (!lnYears[yi]) lnYears[yi] = { p: 0, i: 0, b: 0, grace: true };
      lnYears[yi].p += mo.p; lnYears[yi].i += mo.i; lnYears[yi].b = mo.b; if (!mo.grace) lnYears[yi].grace = false;
    });
    if (lnSel !== null && lnSel >= lnYears.length) lnSel = null;
    drawLoan();
    $("lnBody").innerHTML = lnYears.map(function (y, i) { return "<tr" + (y.grace ? ' class="grace"' : "") + "><td>" + (i + 1) + '</td><td class="n">' + fmt(y.p) + '</td><td class="n">' + fmt(y.i) + '</td><td class="n">' + fmt(y.p + y.i) + '</td><td class="n">' + fmt(y.b) + "</td></tr>"; }).join("");
  }
  function drawLoan() {
    var svg = $("lnChart"), W = 640, H = 260, L = 8, R = 8, Tp = 12, B = 26, a = S.loan.a, years = lnYears;
    var max = 0; years.forEach(function (y) { max = Math.max(max, y.p + y.i); }); if (max <= 0) max = 1;
    var n = years.length, bw = (W - L - R) / n, gap = Math.min(4, bw * 0.25), h = H - Tp - B, out = [], pts = [L + "," + Tp];
    out.push('<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="var(--line)"/>');
    years.forEach(function (y, i) {
      var x = L + i * bw + gap / 2, w = Math.max(1, bw - gap), hp = y.p / max * h, hi = y.i / max * h;
      out.push('<g class="yb" data-y="' + i + '"><rect x="' + (L + i * bw) + '" y="' + Tp + '" width="' + bw + '" height="' + h + '" fill="' + (lnSel === i ? "rgba(201,130,42,.16)" : "transparent") + '"/>' +
        '<rect x="' + x.toFixed(2) + '" y="' + (H - B - hp).toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + hp.toFixed(2) + '" fill="var(--green)"/>' +
        '<rect x="' + x.toFixed(2) + '" y="' + (H - B - hp - hi).toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + hi.toFixed(2) + '" fill="#e7c77d"/></g>');
      pts.push((L + i * bw + bw / 2).toFixed(2) + "," + (Tp + h - y.b / a * h).toFixed(2));
    });
    out.push('<polyline points="' + pts.join(" ") + '" fill="none" stroke="var(--red)" stroke-width="2.2" stroke-linejoin="round" pointer-events="none"/>');
    for (var i = 0; i < n; i++) if ((i + 1) % (n <= 10 ? 1 : 5) === 0 || i === 0) out.push('<text x="' + (L + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + (i + 1) + "</text>");
    svg.innerHTML = out.join("");
    var y = lnSel === null ? null : years[lnSel];
    $("lnRead").textContent = y ? "第 " + (lnSel + 1) + " 年：本金 " + fmt(y.p) + "，利息 " + fmt(y.i) + "，剩餘本金 " + fmt(y.b) + "。" : "點長條看那一年的明細。";
  }

  /* ================= 發薪分配 ================= */
  function payday(i, s, f, h, n) {
    var save = Math.round(i * s / 100), free = i - save - f, living = f + Math.max(0, free), target = living * n, lack = Math.max(0, target - h);
    return { save: save, free: free, day: Math.max(0, Math.floor(free / 30)), living: living, target: target, lack: lack, months: lack === 0 ? 0 : save > 0 ? Math.ceil(lack / save) : Infinity };
  }
  function renderPayday() {
    var s = S.payday, r = payday(s.i, s.s, s.f, s.h, s.n), over = r.free < 0;
    $("pdBig").innerHTML = fmt(r.save) + "<small>元</small>";
    $("pdAfter").textContent = r.save > 0 ? "把這筆設成發薪日自動轉帳，一年會存下 " + fmt(r.save * 12) + " 元。" : "先存比例是 0%，這個月不會留下錢。";
    $("pdSave").textContent = fmt(r.save); $("pdSaveP").textContent = pct(r.save / s.i * 100);
    $("pdFix").textContent = fmt(s.f); $("pdFixP").textContent = pct(s.f / s.i * 100);
    $("pdFree").textContent = fmt(Math.max(0, r.free)); $("pdFreeP").textContent = pct(Math.max(0, r.free) / s.i * 100);
    $("pdDay").textContent = fmt(r.day);
    var sum = r.save + s.f + Math.max(0, r.free);
    $("pdBarS").style.width = (r.save / sum * 100) + "%"; $("pdBarF").style.width = (s.f / sum * 100) + "%"; $("pdBarR").style.width = (Math.max(0, r.free) / sum * 100) + "%";
    var room = Math.floor((s.i - s.f) / s.i * 100);
    $("pdErr").textContent = !over ? "" : room > 0 ? "還差 " + fmt(-r.free) + " 元才夠付固定支出。先存比例最多設到 " + room + "%，或先減少固定支出。" : "固定支出已經超過收入，要先減少固定支出，才有錢可以存。";
    var done = r.target > 0 ? Math.min(100, s.h / r.target * 100) : 100;
    $("pdEmBar").style.width = done + "%";
    $("pdEm").textContent = s.n + " 個月生活費是 " + fmt(r.target) + " 元，已經有 " + pct(done) + "。" + (over ? "" : r.lack === 0 ? "預備金存滿了，之後先存的錢可以放到長期目標。" : r.months === Infinity ? "先存比例大於 0% 才算得出要多久。" : "先存的錢全部放進來，" + dur(r.months) + "後存滿。");
    var list = [10, 15, 20, 25, 30]; if (list.indexOf(s.s) < 0) { list.push(s.s); list.sort(function (a, b) { return a - b; }); }
    $("pdGrid").innerHTML = "<tr><th>先存比例</th><th>先轉出</th><th>每天可花</th><th>預備金存滿</th></tr>" + list.map(function (p) {
      var q = payday(s.i, p, s.f, s.h, s.n), bad = q.free < 0;
      return "<tr" + (p === s.s ? ' class="cur"' : "") + "><td>" + p + '%</td><td class="n">' + fmt(q.save) + '</td><td class="n">' + (bad ? "不夠付固定支出" : fmt(q.day)) + '</td><td class="n">' + (bad ? "—" : q.lack === 0 ? "已存滿" : q.months === Infinity ? "—" : dur(q.months)) + "</td></tr>";
    }).join("");
  }

  /* ================= 目標反推 ================= */
  function needMonthly(t, p, rPct, years) {
    var n = years * 12, rm = Math.pow(1 + rPct / 100, 1 / 12) - 1, g = Math.pow(1 + rm, n), need = t - p * g;
    if (need <= 0) return 0;
    return rm === 0 ? need / n : need * rm / (g - 1);
  }
  function renderGoal() {
    var s = S.goal, m = needMonthly(s.t, s.p, s.r, s.y), n = s.y * 12;
    var end = s.p * Math.pow(1 + s.r / 100, s.y);
    if (m <= 0) {
      $("glLabel").textContent = "現有的 " + wan(s.p) + " 元放著 " + s.y + " 年就夠了";
      $("glBig").innerHTML = "0<small>元／月</small>";
      $("glAfter").textContent = "以年化 " + s.r + "% 計算，" + s.y + " 年後約有 " + wan(end) + " 元，已經超過目標。";
    } else {
      $("glLabel").textContent = s.y + " 年存到 " + wan(s.t) + " 元，每月要投入";
      $("glBig").innerHTML = fmt(m) + "<small>元／月</small>";
      $("glAfter").textContent = "等於每天約 " + fmt(m * 12 / 365) + " 元。" + (s.r > 0 ? "如果完全沒有報酬（0%），每月要存 " + fmt(needMonthly(s.t, s.p, 0, s.y)) + " 元。" : "");
    }
    var total = m <= 0 ? end : s.t, contrib = s.p + m * n, gain = Math.max(0, total - contrib);
    var gp = total > 0 ? gain / total * 100 : 0;
    $("glP").textContent = wan(contrib); $("glG").textContent = wan(gain);
    $("glPp").textContent = "佔 " + pct(100 - gp); $("glGp").textContent = "佔 " + pct(gp);
    $("glBarP").style.width = (100 - gp) + "%"; $("glBarG").style.width = gp + "%";
    var ys = [], rs = [];
    [-5, 0, 5, 10].forEach(function (d) { var y = s.y + d; if (y >= 1 && y <= 60) ys.push(y); });
    [-4, -2, 0, 2, 4].forEach(function (d) { var r = Math.round((s.r + d) * 10) / 10; if (r >= 0 && r <= 50) rs.push(r); });
    var h = "<tr><th>年數＼報酬率</th>" + rs.map(function (r) { return "<th>" + r + "%</th>"; }).join("") + "</tr>";
    ys.forEach(function (y) {
      h += "<tr><td>" + y + " 年</td>" + rs.map(function (r) { var v = needMonthly(s.t, s.p, r, y); return '<td class="n' + (y === s.y && r === s.r ? " cur" : "") + '">' + (v <= 0 ? "不用" : fmt(v)) + "</td>"; }).join("") + "</tr>";
    });
    $("glGrid").innerHTML = h;
  }

  /* ================= 還貸 vs 投資 ================= */
  function versus(a, lr, years, x, ir) {
    var n = years * 12, r = lr / 1200, im = Math.pow(1 + ir / 100, 1 / 12) - 1;
    var P = r === 0 ? a / n : a * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    var bA = a, iA = 0, tA = 0, payoff = n, bB = a, iB = 0, tB = 0, netA = [-a], netB = [-a];
    for (var k = 1; k <= n; k++) {
      iA *= 1 + im;
      if (bA > 1e-7) {
        var it = bA * r, prin = P - it + x; tA += it;
        if (prin >= bA - 1e-7) { iA += Math.max(0, P + x - (bA + it)); bA = 0; payoff = k; } else bA -= prin;
      } else iA += P + x;
      var itB = bB * r; tB += itB; bB = Math.max(0, bB - (P - itB)); iB = iB * (1 + im) + x;
      if (k % 12 === 0) { netA.push(iA - bA); netB.push(iB - bB); }
    }
    return { P: P, fvA: iA, fvB: iB, payoff: payoff, saved: tB - tA, netA: netA, netB: netB, n: n };
  }
  function renderVersus() {
    var s = S.versus, v = versus(s.a, s.lr, s.y, s.x, s.ir), diff = v.fvB - v.fvA;
    var be = (Math.pow(1 + s.lr / 1200, 12) - 1) * 100;
    $("vsLabel").textContent = "到第 " + s.y + " 年（原本的貸款到期日）";
    if (s.x <= 0 || Math.abs(diff) < 1) { $("vsBig").innerHTML = "兩邊一樣"; $("vsAfter").textContent = s.x <= 0 ? "先填每月多出來的金額，才比得出差別。" : "你假設的投資報酬率剛好等於貸款利率。"; }
    else {
      $("vsBig").innerHTML = (diff > 0 ? "投資" : "還貸款") + "多 " + wan(Math.abs(diff)) + "<small>元</small>";
      $("vsAfter").textContent = "原本每月還款 " + fmt(v.P) + " 元，再加上多出來的 " + fmt(s.x) + " 元。";
    }
    $("vsA").classList.toggle("sel", diff < -1); $("vsB").classList.toggle("sel", diff > 1);
    $("vaEnd").textContent = dur(v.payoff) + (v.payoff < v.n ? "（提早 " + dur(v.n - v.payoff) + "）" : "");
    $("vaSave").textContent = fmt(v.saved); $("vaFv").textContent = fmt(v.fvA);
    $("vbEnd").textContent = dur(v.n); $("vbIn").textContent = fmt(s.x * v.n); $("vbFv").textContent = fmt(v.fvB);
    $("vsVerdict").innerHTML = "打平點大約是年化 <b>" + be.toFixed(2) + "%</b>（貸款利率換算成的年化）。投資的長期報酬高於這個數字，拿去投資累積比較多；低於它，先還貸款比較多。差別在於還貸款省下的利息是確定的，投資報酬不是。";
    var rates = [0, 2, 4, 6, 8, 10];
    if (rates.indexOf(s.ir) < 0) { rates.push(s.ir); rates.sort(function (p, q) { return p - q; }); }
    var h = "<tr><th>投資年化報酬率</th><th>先多還貸款</th><th>拿去投資</th><th>投資多（少）</th></tr>";
    rates.forEach(function (r) {
      var t = versus(s.a, s.lr, s.y, s.x, r), d = t.fvB - t.fvA;
      h += '<tr class="' + (r === s.ir ? "cur" : "") + '"><td>' + r + "%" + (r === s.ir ? "（目前）" : "") + '</td><td class="n">' + wan(t.fvA) + '</td><td class="n">' + wan(t.fvB) + '</td><td class="n">' + (d >= 0 ? "+" : "−") + wan(Math.abs(d)) + "</td></tr>";
    });
    $("vsSens").innerHTML = h;
    drawVersus(v);
  }
  function drawVersus(v) {
    var svg = $("vsChart"), W = svg.parentNode.clientWidth || 600, H = W < 520 ? 250 : 300, padL = 52, padR = 14, padT = 14, padB = 26;
    var all = v.netA.concat(v.netB), mx = Math.max.apply(null, all), mn = Math.min.apply(null, all);
    var top = mx > 0 ? niceMax(mx * 1.04) : 0, bot = mn < 0 ? -niceMax(-mn) : 0; if (top === bot) top = 1;
    var n = v.netA.length - 1, iw = W - padL - padR, ih = H - padT - padB;
    var x = function (i) { return padL + iw * i / n; }, y = function (val) { return padT + ih * (1 - (val - bot) / (top - bot)); };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
    var out = [], g, t;
    for (g = 0; g <= 4; g++) {
      var val = bot + (top - bot) * g / 4, gy = y(val);
      out.push('<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--grid)"/>');
      out.push('<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + (Math.abs(val) < 1 ? "0" : wan(val)) + "</text>");
    }
    if (bot < 0 && top > 0) out.push('<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--ink)" stroke-opacity=".45"/>');
    var step = n <= 10 ? 1 : n <= 20 ? 5 : 10;
    for (t = 0; t <= n; t += step) out.push('<text x="' + x(t) + '" y="' + (H - 6) + '" text-anchor="middle">' + (t === 0 ? "現在" : t + " 年") + "</text>");
    [[v.netA, "var(--green)"], [v.netB, "var(--blue)"]].forEach(function (sr) {
      out.push('<polyline points="' + sr[0].map(function (val, i) { return x(i).toFixed(1) + "," + y(val).toFixed(1); }).join(" ") + '" fill="none" stroke="' + sr[1] + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>');
      out.push('<circle cx="' + x(n) + '" cy="' + y(sr[0][n]) + '" r="4" fill="' + sr[1] + '" stroke="var(--paper)" stroke-width="2"/>');
    });
    svg.innerHTML = out.join("");
  }

  /* ---------- 共用：分頁、分享、重設 ---------- */
  var RENDER = { invest: renderInvest, payday: renderPayday, loan: renderLoan, goal: renderGoal, versus: renderVersus };
  function update(tab) { save(); RENDER[tab](); }
  function setTab(tab, fromHash) {
    S.tab = tab;
    document.querySelectorAll(".tab").forEach(function (b) { var on = b.getAttribute("data-tab") === tab; b.setAttribute("aria-selected", on ? "true" : "false"); if (on && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center" }); });
    TABS.forEach(function (t) { $(t).classList.toggle("on", t === tab); });
    document.title = TITLES[tab] + "｜理財試算｜DSSASS";
    if (!fromHash) { try { history.replaceState(null, "", location.pathname + "#" + tab); } catch (e) { location.hash = tab; } }
    syncers[tab](); update(tab);
  }
  var toastT;
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function copy(text) {
    function fb() {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta); toast(ok ? "已複製連結" : "無法自動複製，請手動複製網址");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast("已複製連結"); }, fb); else fb();
  }
  function shareURL(tab) {
    var s = S[tab], q = FIELDS[tab].map(function (f) { return f.k + "=" + s[f.k]; });
    if (tab === "invest") q.push("real=" + (s.real ? 1 : 0));
    if (tab === "loan") q.push("m=" + s.m);
    var base = /^https?:/.test(location.protocol) ? location.origin + location.pathname : "https://www.dssass.com/MoneyKit/";
    return base + "?" + q.join("&") + "#" + tab;
  }
  var ICON_LINK = '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
  var ICON_RESET = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  var ICON_GO = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function addBtn(box, html, cls, fn) { var b = document.createElement("button"); b.type = "button"; b.className = "btn" + (cls ? " " + cls : ""); b.innerHTML = html; b.addEventListener("click", fn); box.appendChild(b); return b; }

  /* ---------- 啟動 ---------- */
  load();
  TABS.forEach(buildFields);
  document.querySelectorAll("[data-actions]").forEach(function (box) {
    var tab = box.getAttribute("data-actions");
    if (tab === "loan") addBtn(box, ICON_GO + "多還本金還是拿去投資？", "primary", function () {
      var l = S.loan; S.versus.a = l.a; S.versus.lr = l.r; S.versus.y = clamp("versus", "y", l.y); if (l.x > 0) S.versus.x = l.x; setTab("versus"); window.scrollTo(0, 0);
    });
    addBtn(box, ICON_LINK + "複製這組試算的連結", tab === "invest" || tab === "versus" ? "primary" : "", function () { copy(shareURL(tab)); });
    addBtn(box, ICON_RESET + "恢復預設", "", function () { S[tab] = Object.assign({}, DEF[tab]); if (tab === "loan") lnSel = null; syncers[tab](); if (tab === "invest") $("realT").checked = false; update(tab); });
  });
  $("realT").checked = S.invest.real;
  $("realT").addEventListener("change", function () { S.invest.real = this.checked; update("invest"); });
  document.querySelectorAll("#lnSeg button").forEach(function (b) { b.addEventListener("click", function () { S.loan.m = b.getAttribute("data-m"); update("loan"); }); });
  $("lnChart").addEventListener("click", function (e) { var g = e.target.closest ? e.target.closest(".yb") : null; if (!g) return; lnSel = +g.getAttribute("data-y"); drawLoan(); });
  var ivBox = $("ivBox");
  ivBox.addEventListener("pointermove", function (e) { ivShow(e.clientX); });
  ivBox.addEventListener("pointerdown", function (e) { ivShow(e.clientX); });
  ivBox.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") ivHide(); });
  $("glToInvest").addEventListener("click", function () {
    var g = S.goal, m = needMonthly(g.t, g.p, g.r, g.y);
    S.invest.p = clamp("invest", "p", g.p); S.invest.m = clamp("invest", "m", Math.ceil(m)); S.invest.r = clamp("invest", "r", g.r); S.invest.y = clamp("invest", "y", g.y);
    setTab("invest"); window.scrollTo(0, 0);
  });
  $("pdToInvest").addEventListener("click", function () {
    S.invest.m = clamp("invest", "m", S.payday.i * S.payday.s / 100); setTab("invest"); window.scrollTo(0, 0);
  });
  $("vsFromLoan").addEventListener("click", function () {
    var l = S.loan; S.versus.a = l.a; S.versus.lr = l.r; S.versus.y = clamp("versus", "y", l.y); if (l.x > 0) S.versus.x = l.x;
    syncers.versus(); update("versus"); toast("已帶入貸款數字");
  });
  document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); }); });
  window.addEventListener("hashchange", function () { var t = hashTab(); if (t && t !== S.tab) setTab(t, true); });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (S.tab === "invest") drawInvest(); if (S.tab === "versus") renderVersus(); }, 120); });
  setTab(S.tab, !!hashTab());
  window.__moneykit = { growth: growth, amortize: amortize, needMonthly: needMonthly, versus: versus };
})();
