/* 腦力測驗室：反應速度 → 色感 → 數字記憶，最後產生狀態卡 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); } catch (e) { /* 無痕模式 */ } }
  var tt; function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }
  var TESTS = { rx: { name: "反應速度", color: "var(--rx)", hex: "#ff5a3c" }, col: { name: "色感", color: "var(--col)", hex: "#4f63ff" }, mem: { name: "數字記憶", color: "var(--mem)", hex: "#12a37a" } };
  var ORDER = ["rx", "col", "mem"];
  function scoreOf(k, v) { if (v == null) return null; return k === "rx" ? clamp((500 - v) / 300 * 100) : k === "col" ? clamp(v / 33 * 100) : clamp((v - 3) / 9 * 100); }
  function valTxt(k, v) { return v == null ? "—" : k === "rx" ? Math.round(v) + " 毫秒" : k === "col" ? v + " 關" : v + " 個"; }

  /* ================= 紀錄（沿用原本三個遊戲的最佳成績） ================= */
  var HKEY = "dssass-brainlab-v1";
  var H = load(HKEY, { sessions: [] }); if (!Array.isArray(H.sessions)) H.sessions = [];
  var oldRx = load("dssass-reflexlab-best", {}), oldCol = parseInt((function () { try { return localStorage.getItem("dssass-coloreye-best"); } catch (e) { return 0; } })(), 10) || 0, oldMem = load("dssass-numbertrail-stats", {});
  var BEST = { rx: oldRx && oldRx.sight ? oldRx.sight : null, col: oldCol || null, mem: oldMem && oldMem.bestC ? oldMem.bestC : null };
  H.sessions.forEach(function (s) { ORDER.forEach(function (k) { updBest(k, s[k], true); }); });
  function updBest(k, v, quiet) {
    if (v == null) return false;
    var better = BEST[k] == null || (k === "rx" ? v < BEST[k] : v > BEST[k]);
    if (!better) return false;
    BEST[k] = v;
    if (!quiet) {
      if (k === "rx") { var b = load("dssass-reflexlab-best", {}) || {}; b.sight = Math.round(v); store("dssass-reflexlab-best", b); }
      if (k === "col") store("dssass-coloreye-best", String(v));
      if (k === "mem") { var st = load("dssass-numbertrail-stats", { bestC: 0, bestF: { 670: null, 210: null }, hist: [] }) || {}; st.bestC = v; store("dssass-numbertrail-stats", st); }
    }
    return true;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function total(s) { var a = ORDER.map(function (k) { return scoreOf(k, s[k]); }).filter(function (x) { return x != null; }); return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; }
  function renderRecords() {
    $("best").innerHTML = ORDER.map(function (k) { return '<div><div class="k">' + TESTS[k].name + '最佳</div><div class="v" style="color:' + TESTS[k].color + '">' + valTxt(k, BEST[k]) + "</div></div>"; }).join("");
    var rows = H.sessions.slice(-6).reverse();
    $("hist").innerHTML = rows.length ? '<table class="hist"><thead><tr><th>日期</th><th>反應</th><th>色感</th><th>記憶</th><th>總分</th></tr></thead><tbody>' + rows.map(function (s) { return "<tr><td>" + s.d.slice(5).replace("-", "/") + "</td><td>" + Math.round(s.rx) + "</td><td>" + s.col + "</td><td>" + s.mem + "</td><td>" + total(s) + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="empty">還沒有完整測驗的紀錄。三關都做完就會出現在這裡。</p>';
  }

  /* ================= 流程 ================= */
  var run = { queue: [], res: {}, full: false }, cleanup = null;
  function setSteps(cur) { Array.prototype.forEach.call($("steps").children, function (li, i) { var k = ORDER[i]; li.classList.toggle("on", k === cur); li.classList.toggle("done", run.full && run.res[k] != null && k !== cur); }); }
  function bar(l, r) { $("barL").innerHTML = l; $("barR").innerHTML = r || ""; }
  function body(h) { if (cleanup) { cleanup(); cleanup = null; } $("body").innerHTML = h; }
  function home() {
    run = { queue: [], res: {}, full: false }; setSteps(null); bar("準備開始");
    body('<div class="intro"><h2>三關，大約三分鐘</h2><p>找個不會被打擾的時候，手機的話把螢幕亮度調高一點。</p><button class="btn" id="goAll">開始三關測驗</button><div class="solo">或只玩一項：' + ORDER.map(function (k) { return '<button class="btn ghost" data-solo="' + k + '">' + TESTS[k].name + "</button>"; }).join("") + "</div></div>");
    $("goAll").addEventListener("click", function () { run.full = true; run.queue = ORDER.slice(); next(); });
    $("body").querySelectorAll("[data-solo]").forEach(function (b) { b.addEventListener("click", function () { run.full = false; run.queue = [b.dataset.solo]; next(); }); });
  }
  var INTRO = {
    rx: ["反應速度", "一共 5 回合。畫面變成綠色就馬上點（或按空白鍵）。太早點的話，那一回合重來。"],
    col: ["色感", "每一關有一格顏色不一樣，60 秒內盡量多找幾格。越後面格子越多、差異越小，點錯扣 3 秒。"],
    mem: ["數字記憶", "數字會出現在格子裡，記好了再點 1，其他數字會變成黑色方塊，接著依序點出 2、3、4……答對下一關多一個數字，錯 3 次結束。"]
  };
  function next() {
    var k = run.queue.shift();
    if (!k) { if (run.full) results(); else home(); return; }
    setSteps(k);
    var idx = ORDER.indexOf(k) + 1;
    bar((run.full ? "第 " + idx + " 關・" : "") + TESTS[k].name);
    body('<div class="intro"><h2 style="color:' + TESTS[k].color + '">' + INTRO[k][0] + "</h2><p>" + INTRO[k][1] + '</p><button class="btn" id="goT">開始</button></div>');
    $("goT").addEventListener("click", function () { ({ rx: reaction, col: colorTest, mem: memory })[k](); });
    $("goT").focus();
  }
  function finish(k, v) {
    run.res[k] = v;
    var nb = updBest(k, v);
    if (!run.full) {
      setSteps(null); bar(TESTS[k].name + "・完成");
      body('<div class="intro"><h2 style="color:' + TESTS[k].color + '">' + valTxt(k, v) + "</h2><p>" + (nb ? "新的個人最佳！" : "你的最佳是 " + valTxt(k, BEST[k]) + "。") + " 換算 " + scoreOf(k, v) + ' 分。</p><button class="btn" id="again">再玩一次</button><div class="solo"><button class="btn ghost" id="back">回到開始</button></div></div>');
      $("again").addEventListener("click", function () { run.queue = [k]; next(); }); $("back").addEventListener("click", home);
      renderRecords(); return;
    }
    if (nb) toast(TESTS[k].name + "刷新個人最佳！");
    if (run.queue.length) {
      var nk = run.queue[0];
      bar(TESTS[k].name + "・完成");
      body('<div class="intro"><h2>' + valTxt(k, v) + '</h2><p>下一關：<b style="color:' + TESTS[nk].color + '">' + TESTS[nk].name + '</b></p><button class="btn" id="goN">繼續</button></div>');
      $("goN").addEventListener("click", next); $("goN").focus();
    } else next();
  }

  /* ================= 1. 反應速度（原「反應速度實驗室」看模式） ================= */
  function reaction() {
    var times = [], state = "idle", timer = 0, t0 = 0;
    body('<button class="rxpad" id="pad" type="button"><big id="rb">點一下開始</big><small id="rs">然後等綠色。太早點的話，這回合重來。</small></button>');
    var pad = $("pad"); pad.focus();
    function show(cls, big, small) { pad.className = "rxpad " + cls; $("rb").textContent = big; $("rs").textContent = small; }
    function stat() { bar("反應速度・第 " + Math.min(times.length + 1, 5) + " / 5 回合", times.length ? '平均 <b>' + Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length) + "</b> 毫秒" : ""); }
    function arm() { state = "wait"; show("wait", "等綠色…", "還不要點。"); timer = setTimeout(function () { state = "go"; t0 = performance.now(); show("go", "點！", ""); }, 1500 + Math.random() * 3000); }
    function hit() {
      if (state === "idle" || state === "result" || state === "early") { if (times.length >= 5) return; arm(); return; }
      if (state === "wait") { clearTimeout(timer); state = "early"; show("early", "太早了！", "點一下重來這回合。"); return; }
      if (state === "go") {
        var ms = performance.now() - t0; times.push(ms); stat();
        if (times.length >= 5) { var avg = times.reduce(function (a, b) { return a + b; }, 0) / 5; state = "done"; show("", Math.round(ms) + " 毫秒", "5 回合平均 " + Math.round(avg) + " 毫秒"); setTimeout(function () { finish("rx", Math.round(avg)); }, 1100); }
        else { state = "result"; show("", Math.round(ms) + " 毫秒", "點一下進入下一回合。"); }
      }
    }
    pad.addEventListener("pointerdown", function (e) { e.preventDefault(); hit(); });
    function key(e) { if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); hit(); } }
    pad.addEventListener("keydown", key);
    stat();
    cleanup = function () { clearTimeout(timer); };
  }

  /* ================= 2. 色感（原「色感挑戰」） ================= */
  function gridSize(n) { return n <= 1 ? 2 : n <= 3 ? 3 : n <= 6 ? 4 : n <= 10 ? 5 : n <= 15 ? 6 : n <= 21 ? 7 : 8; }
  function delta(n) { return Math.max(3, 24 - n * 0.9); }
  function colorTest() {
    var level = 1, left = 60, last = 0, raf = 0, odd = 0, paused = false, over = false;
    body('<div class="cboard" id="cb" role="group" aria-label="找出顏色不一樣的那一格"></div>');
    function stat() { bar("色感・第 <b>" + level + "</b> 關", "剩 <b>" + Math.max(0, Math.ceil(left)) + "</b> 秒"); }
    function build() {
      var g = gridSize(level), n = g * g, h = Math.floor(Math.random() * 360), sat = 55 + Math.floor(Math.random() * 30), l = 42 + Math.floor(Math.random() * 16), d = delta(level), l2 = Math.random() < .5 ? l + d : l - d;
      if (l2 > 88) l2 = l - d; if (l2 < 12) l2 = l + d;
      odd = Math.floor(Math.random() * n);
      var cb = $("cb"), base = "hsl(" + h + "," + sat + "%," + l + "%)", oc = "hsl(" + h + "," + sat + "%," + l2 + "%)", s = "";
      cb.style.gridTemplateColumns = "repeat(" + g + ",1fr)"; cb.style.gap = (g > 6 ? 4 : 6) + "px";
      for (var i = 0; i < n; i++) s += '<button type="button" data-i="' + i + '" style="background:' + (i === odd ? oc : base) + '" aria-label="第 ' + (i + 1) + ' 格"></button>';
      cb.innerHTML = s; stat();
    }
    function tick(now) { if (over) return; if (!paused) { left -= (now - last) / 1000; } last = now; stat(); if (left <= 0) { end(); return; } raf = requestAnimationFrame(tick); }
    function end() { over = true; cancelAnimationFrame(raf); left = 0; stat(); finish("col", level - 1); }
    $("cb").addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]"); if (!b || over) return;
      if (+b.dataset.i === odd) { level++; build(); }
      else { left -= 3; var cb = $("cb"); cb.classList.remove("shake"); void cb.offsetWidth; cb.classList.add("shake"); stat(); }
    });
    function vis() { paused = document.hidden; }
    document.addEventListener("visibilitychange", vis);
    build(); last = performance.now(); raf = requestAnimationFrame(tick);
    cleanup = function () { over = true; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }

  /* ================= 3. 數字記憶（原「數字足跡」經典模式） ================= */
  function memory() {
    var wide = innerWidth >= 560, COLS = wide ? 8 : 6, ROWS = wide ? 5 : 6, N = COLS * ROWS;
    var n = 4, lives = 3, bestDone = 0, pos = [], step = 0, hidden = false, lock = false, timer = 0;
    var h = '<div class="mboard" id="mb" role="group" aria-label="數字盤面" style="grid-template-columns:repeat(' + COLS + ',minmax(0,1fr))">';
    for (var i = 0; i < N; i++) h += '<button type="button" data-i="' + i + '"></button>';
    body(h + '</div><div class="msg" id="mmsg" hidden></div>');
    var cells = Array.prototype.slice.call($("mb").children);
    function stat() { bar("數字記憶・<b>" + n + "</b> 個數字", "生命 <b>" + "●".repeat(lives) + "○".repeat(3 - lives) + "</b>"); }
    function msg(t) { var m = $("mmsg"); if (!t) { m.hidden = true; return; } m.textContent = t; m.hidden = false; }
    function round() {
      lock = false; hidden = false; step = 0; msg("記好位置，點 1 開始");
      var idx = cells.map(function (_, i) { return i; });
      for (var j = idx.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = idx[j]; idx[j] = idx[r]; idx[r] = t; }
      pos = idx.slice(0, Math.min(n, N));
      cells.forEach(function (c) { c.className = ""; c.textContent = ""; c.removeAttribute("aria-label"); });
      pos.forEach(function (ci, k) { cells[ci].className = "num"; cells[ci].textContent = k + 1; cells[ci].setAttribute("aria-label", String(k + 1)); });
      stat();
    }
    $("mb").addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]"); if (!b || lock) return;
      var ci = +b.dataset.i, want = pos[step];
      if (ci === want) {
        if (!hidden) { hidden = true; msg(""); pos.forEach(function (p, k) { if (k > 0) { cells[p].className = "hid"; cells[p].removeAttribute("aria-label"); } }); }
        b.className = "ok"; b.textContent = step + 1; step++;
        if (step >= pos.length) { lock = true; bestDone = Math.max(bestDone, n); msg("答對了，下一關多一個"); n++; timer = setTimeout(round, 900); }
      } else if (pos.indexOf(ci) >= 0 || hidden) {
        lock = true; lives--; b.className = "bad";
        pos.forEach(function (p, k) { if (k >= step) { cells[p].className = "show"; cells[p].textContent = k + 1; } });
        stat(); msg(lives ? "差一點，正確位置在這裡" : "沒有生命了");
        timer = setTimeout(function () { if (lives > 0) round(); else finish("mem", bestDone); }, 1400);
      }
    });
    round();
    cleanup = function () { clearTimeout(timer); };
  }

  /* ================= 狀態卡 ================= */
  function radar(cur, ref) {
    var cx = 150, cy = 158, R = 112, ang = [-90, 30, 150].map(function (a) { return a * Math.PI / 180; });
    function pt(i, s) { return [cx + Math.cos(ang[i]) * R * s / 100, cy + Math.sin(ang[i]) * R * s / 100]; }
    function poly(vals) { return vals.map(function (v, i) { return pt(i, v).map(function (x) { return x.toFixed(1); }).join(","); }).join(" "); }
    var s = "";
    [25, 50, 75, 100].forEach(function (g) { s += '<polygon points="' + poly([g, g, g]) + '" fill="none" stroke="#d7dce8" stroke-width="1"/>'; });
    ORDER.forEach(function (k, i) { var p = pt(i, 100), l = pt(i, 122); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#d7dce8"/><text x="' + l[0] + '" y="' + (l[1] + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + TESTS[k].hex + '">' + TESTS[k].name + "</text>"; });
    if (ref) s += '<polygon points="' + poly(ref) + '" fill="none" stroke="#8c92a8" stroke-width="1.5" stroke-dasharray="5 4"/>';
    s += '<polygon points="' + poly(cur) + '" fill="rgba(22,27,51,.12)" stroke="#161b33" stroke-width="2.5" stroke-linejoin="round"/>';
    cur.forEach(function (v, i) { var p = pt(i, v); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="' + TESTS[ORDER[i]].hex + '"/>'; });
    return '<svg class="radar" viewBox="0 0 300 300" role="img" aria-label="三項分數：' + ORDER.map(function (k, i) { return TESTS[k].name + " " + cur[i] + " 分"; }).join("、") + '">' + s + "</svg>";
  }
  function results() {
    run.full = false; setSteps(null);
    var r = run.res, prev = H.sessions.slice(-5);
    var sess = { d: today(), rx: r.rx, col: r.col, mem: r.mem };
    H.sessions.push(sess); H.sessions = H.sessions.slice(-30); store(HKEY, H);
    var cur = ORDER.map(function (k) { return scoreOf(k, r[k]); }), tot = total(sess);
    var ref = prev.length ? ORDER.map(function (k) { return Math.round(prev.reduce(function (a, s) { return a + scoreOf(k, s[k]); }, 0) / prev.length); }) : null;
    var verdict;
    if (!ref) verdict = "這是你的第一張狀態卡。之後再測，就能看出今天比平常好還是差。";
    else {
      var avgT = Math.round(ref.reduce(function (a, b) { return a + b; }, 0) / 3), d = tot - avgT, hi = 0, lo = 0;
      cur.forEach(function (v, i) { if (v - ref[i] > cur[hi] - ref[hi]) hi = i; if (v - ref[i] < cur[lo] - ref[lo]) lo = i; });
      verdict = (Math.abs(d) < 4 ? "跟你最近 " + prev.length + " 次的平均差不多。" : d > 0 ? "比你最近 " + prev.length + " 次的平均高 " + d + " 分，今天狀態不錯。" : "比你最近 " + prev.length + " 次的平均低 " + (-d) + " 分，可能有點累。") +
        (cur[hi] - ref[hi] >= 8 ? "進步最多的是" + TESTS[ORDER[hi]].name + "。" : "") + (ref[lo] - cur[lo] >= 8 ? TESTS[ORDER[lo]].name + "比平常弱一些。" : "");
    }
    bar("今日狀態卡", "總分 <b>" + tot + "</b>");
    body('<div class="result">' + radar(cur, ref) + '<div><div class="scores">' + ORDER.map(function (k, i) {
      return '<div class="score"><i style="background:' + TESTS[k].color + '"></i><div class="k">' + TESTS[k].name + "<small>" + (k === "rx" ? "5 回合平均" : k === "col" ? "60 秒內過關數" : "記住的數字數量") + '</small></div><div class="v">' + cur[i] + " 分<small>" + valTxt(k, r[k]) + "</small></div></div>";
    }).join("") + '</div><p class="verdict">' + verdict + (ref ? '<br><small style="color:var(--mute)">虛線是你最近幾次的平均。</small>' : "") + '</p><div class="rbtns"><button class="btn" id="again">再測一次</button><button class="btn ghost" id="share">複製成績</button></div></div></div>');
    $("again").addEventListener("click", function () { run = { queue: ORDER.slice(), res: {}, full: true }; next(); });
    $("share").addEventListener("click", function () {
      var t = "我在 DSSASS 腦力測驗室拿到 " + tot + " 分：反應 " + Math.round(r.rx) + " 毫秒、色感 " + r.col + " 關、記住 " + r.mem + " 個數字。你也測測看 https://www.dssass.com/Games/#brain";
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast("已複製成績"); }, function () { toast("無法自動複製"); }); else toast("無法自動複製");
    });
    renderRecords();
  }

  renderRecords();
  var start = new URLSearchParams(location.search).get("t") || (location.hash || "").slice(1);
  var map = { memory: "mem", color: "col", reflex: "rx", rx: "rx", col: "col", mem: "mem" };
  if (map[start]) { run.full = false; run.queue = [map[start]]; next(); } else home();
})();
