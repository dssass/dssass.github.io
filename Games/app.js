/* 遊戲廳：大廳、今日進度與遊戲切換。各遊戲本體在 play/<id>/ */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式 */ } }
  function json(k) { try { return JSON.parse(get(k)) || {}; } catch (e) { return {}; } }
  function pad(n) { return String(n).padStart(2, "0"); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function taipei() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }

  /* ---------- 遊戲清單：新增遊戲＝加一項，並放一個 play/<id>/ ---------- */
  function rects(list) { return list.map(function (r) { return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="' + r[4] + '" fill="' + r[5] + '"/>'; }).join(""); }
  var GAMES = [
    { id: "lights", b: "#191f45", t: "#f3eedf", zh: "全部關燈", en: "All Dark", s: ["關燈", "Lights"],
      d: ["點一扇窗，上下左右會一起切換。把整棟樓關暗。", "Tap a window and its neighbours flip too. Turn the whole building dark."],
      art: function () { var o = [], on = "1010001101110100101"; for (var i = 0; i < 20; i++) o.push([(i % 5) * 30, Math.floor(i / 5) * 30, 25, 25, 4, on[i] === "1" ? "#ffc34d" : "#0d1230"]); return '<svg viewBox="0 0 145 115">' + rects(o) + "</svg>"; },
      today: function () { var d = json("dssass-alldark-daily"); return d.date === key(new Date()) && d.done && d.result ? [d.result.moves + " 步（標準 " + d.result.par + "）", d.result.moves + " taps (par " + d.result.par + ")"] : null; } },
    { id: "states", b: "#1d4738", t: "#f4f1e6", zh: "美國 50 州", en: "50 States", s: ["50 州", "States"],
      d: ["看州名找位置。每天十題，還有 60 秒衝刺和錯題複習。", "Find each state on the map. Ten a day, plus a 60-second sprint."],
      art: function () { return '<svg viewBox="0 0 170 115"><path d="M6 14l34-6 52 4 24 8 12-6 10 8 20-10 6 10-14 16-4 18-12 14 2 12 8 20-8 2-12-18-20 2-12 0-8 14-12-14-18-8-24-4-18-22z" fill="#31604d" stroke="#9ce7b2" stroke-width="2" stroke-linejoin="round"/><path d="M60 11l2 24 28 1 0-25z" fill="#ffe183"/><path d="M62 35l2 22 30 0 0-21M36 9l4 24 22 2M40 33l-8 28M94 57l2 24M118 20l-2 36 18-2M90 36l26 2" fill="none" stroke="#9ce7b2" stroke-width="1.4" opacity=".6"/><circle cx="75" cy="23" r="4.5" fill="#1d4738"/></svg>'; },
      today: function () { var d = json("dssass-statequiz-daily"); return d.date === key(new Date()) ? [d.score + "/30 分", d.score + "/30 points"] : null; } },
    { id: "code", b: "#b6f23c", t: "#12160a", zh: "猜數字 1A2B", en: "CodeBreak", s: ["1A2B", "Code"],
      d: ["靠 A、B 提示破解四位數密碼，最多猜十次。", "Crack the four-digit code from A/B clues in ten guesses."],
      art: function () { return '<svg viewBox="0 0 168 100" font-family="Space Grotesk,monospace" font-weight="700" text-anchor="middle">' + rects([[0, 4, 37, 46, 8, "#12160a"], [43, 4, 37, 46, 8, "#12160a"], [86, 4, 37, 46, 8, "#12160a"], [129, 4, 37, 46, 8, "#12160a"]]) + '<g fill="#b6f23c" font-size="28"><text x="18.500" y="37">4</text><text x="61.500" y="37">2</text><text x="104.500" y="37">7</text><text x="147.500" y="37">?</text></g><g fill="#12160a" font-size="24"><text x="52" y="86">1A</text><text x="114" y="86">2B</text></g></svg>'; },
      today: function () { var d = json("dssass-codebreak-day"); return d.d === key(new Date()) && d.done ? (d.w ? ["第 " + d.g.length + " 次猜中", "Solved in " + d.g.length] : ["今天沒破解", "Not cracked today"]) : null; } },
    { id: "fingers", b: "#ffe263", t: "#25251f", zh: "手指碰碰", en: "Chopsticks", s: ["手指", "Fingers"],
      d: ["手指加法對戰：每日三個殘局、闖關、雙人同機。", "The finger-adding duel: three daily puzzles, a campaign and two-player."],
      art: function () { function h(x, c, w, n) { var o = ""; for (var i = 0; i < 4; i++) o += '<rect x="' + (x + 5 + i * 13) + '" y="' + (i < n ? 8 : 38) + '" width="11" height="44" rx="5.500" fill="' + c + '" stroke="#25251f" stroke-width="2.500"/>'; return o + '<rect x="' + x + '" y="44" width="60" height="44" rx="14" fill="' + c + '" stroke="#25251f" stroke-width="2.500"/><rect x="' + (x + 9) + '" y="86" width="42" height="12" rx="4" fill="' + w + '" stroke="#25251f" stroke-width="2.500"/>'; } return '<svg viewBox="0 0 150 104">' + h(4, "#ffc7a3", "#f66c51", 2) + h(84, "#b8ece4", "#20887d", 3) + "</svg>"; },
      today: function () { var d = json("dssass-chopsticks-club-v2").daily; if (!d || d.date !== taipei() || !Array.isArray(d.stars) || d.stars.filter(Boolean).length < 3) return null; var n = d.stars.reduce(function (a, b) { return a + b; }, 0); return [n + "/9 星", n + "/9 stars"]; } },
    { id: "brain", b: "#e7ebf5", t: "#161b33", zh: "腦力測驗", en: "Brain Check", s: ["腦力", "Brain"],
      d: ["反應、色感、數字記憶連測三關，約三分鐘。", "Reaction, colour and memory in about three minutes. In Chinese only."],
      art: function () { return '<svg viewBox="0 0 160 104"><circle cx="80" cy="52" r="46" fill="none" stroke="#c6cde0" stroke-width="9"/><g fill="none" stroke-width="9" stroke-linecap="round"><path d="M80 6a46 46 0 0 1 40 69" stroke="#ff5a3c"/><path d="M112 85a46 46 0 0 1-64 0" stroke="#4f63ff"/><path d="M37 68a46 46 0 0 1 14-52" stroke="#12a37a"/></g><path d="M58 54h12l7-17 9 32 6-15h11" fill="none" stroke="#161b33" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; },
      today: function () { var a = json("dssass-brainlab-v1").sessions, k = key(new Date()); if (!Array.isArray(a)) return null; a = a.filter(function (s) { return s.d === k; }); if (!a.length) return null; var s = a[a.length - 1], n = Math.round(s.rx); return [n + " 毫秒・色感 " + s.col + "・記憶 " + s.mem, n + " ms, colour " + s.col + ", memory " + s.mem]; } }
  ];
  var BY = {}; GAMES.forEach(function (g) { BY[g.id] = g; });

  var T = {
    zh: { title: "遊戲廳", doc: "遊戲廳｜每天五關，點亮整排燈｜DSSASS", lead: "五個小遊戲，每天各一關。過一關亮一盞燈，看你今天能不能全亮。",
      n: function (n) { return n === 0 ? "今天還沒開燈" : n === 5 ? "今天五盞全亮" : "今天亮了 " + n + " 盞，剩 " + (5 - n) + " 盞"; },
      st: function (n) { return n ? "連續 " + n + " 天有亮燈" : "選一個遊戲開始"; }, share: "分享今天的成績", play: "玩今天這關", copied: "已複製成績", fail: "無法自動複製", back: "遊戲廳",
      foot: "紀錄只存在這個瀏覽器。之前在各遊戲留下的成績都還在。" },
    en: { title: "Game Hall", doc: "Game Hall: Five Daily Games | DSSASS", lead: "Five small games, one round of each per day. Every round you finish lights a bulb.",
      n: function (n) { return n === 0 ? "No bulbs lit yet" : n === 5 ? "All five lit today" : n + " lit, " + (5 - n) + " to go"; },
      st: function (n) { return n ? n + "-day streak" : "Pick a game to start"; }, share: "Share today's result", play: "Play today's round", copied: "Result copied", fail: "Could not copy", back: "Game Hall",
      foot: "Progress stays in this browser. Your earlier scores in each game are still here." }
  };
  var q = new URLSearchParams(location.search), LK = "dssass-games-lang", LOG = "dssass-games-log";
  var lang = [q.get("lang"), get(LK)].filter(function (l) { return l === "zh" || l === "en"; })[0] || (/^zh/i.test(navigator.language || "") ? "zh" : "en");
  var cur = null, L = function () { return lang === "zh" ? 0 : 1; };

  /* ---------- 今日進度 ---------- */
  function streak(log) {
    var d = new Date(), n = 0; if (!log[key(d)]) d.setDate(d.getDate() - 1);
    while (log[key(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function status() {
    var r = {}, n = 0; GAMES.forEach(function (g) { r[g.id] = g.today(); if (r[g.id]) n++; });
    var log = json(LOG), k = key(new Date());
    if (n && log[k] !== n) { log[k] = n; Object.keys(log).sort().slice(0, -400).forEach(function (x) { delete log[x]; }); set(LOG, JSON.stringify(log)); }
    return { r: r, n: n, streak: streak(log) };
  }
  var CHECK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', GO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var last = "";
  function render() {
    var t = T[lang], s = status(), sig = lang + cur + JSON.stringify(s);
    if (sig === last) return; last = sig;
    document.documentElement.lang = lang === "zh" ? "zh-Hant-TW" : "en";
    document.title = cur ? BY[cur][lang] + (lang === "zh" ? "｜遊戲廳｜DSSASS" : " | Game Hall | DSSASS") : t.doc;
    $("h1").textContent = t.title; $("lead").textContent = t.lead; $("foot").textContent = t.foot;
    $("sumT").textContent = t.n(s.n); $("sumS").textContent = t.st(s.streak); $("share").textContent = t.share; $("share").hidden = !s.n;
    $("bulbs").innerHTML = GAMES.map(function (g) { return '<a class="bulb' + (s.r[g.id] ? " done" : "") + '" href="#' + g.id + '"><i></i>' + g.s[L()] + "</a>"; }).join("");
    $("tabs").innerHTML = GAMES.map(function (g) { return '<a class="tab' + (s.r[g.id] ? " done" : "") + '" href="#' + g.id + '"' + (g.id === cur ? ' aria-current="page"' : "") + "><i></i>" + g.s[L()] + "</a>"; }).join("");
    $("cabs").innerHTML = GAMES.map(function (g) { var r = s.r[g.id]; return '<a class="cab" href="#' + g.id + '" style="--b:' + g.b + ";--t:" + g.t + '"><div class="art" aria-hidden="true">' + g.art() + '</div><div class="txt"><h2>' + g[lang] + "</h2><p>" + g.d[L()] + '</p><div class="st">' + (r ? CHECK + r[L()] : t.play + GO) + "</div></div></a>"; }).join("");
    document.querySelectorAll("[data-l]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.l === lang)); });
    $("backT").textContent = cur ? t.back : "dssass.com"; $("back").href = cur ? "#" : "/"; $("back").setAttribute("aria-label", cur ? t.back : "dssass.com");
    var c = document.querySelector(".tab[aria-current]"); if (c) $("tabs").scrollLeft = c.offsetLeft - $("tabs").clientWidth / 2 + c.clientWidth / 2;
  }

  /* ---------- 切換遊戲 ---------- */
  var first = true, MODE = { states: "daily", fingers: "daily" };
  function open(force) {
    var id = location.hash.slice(1); if (!BY[id]) id = null;
    if (id === cur && !force) return;
    cur = id; document.body.classList.toggle("playing", !!id); $("room").textContent = "";
    if (id) {
      var p = first ? new URLSearchParams(location.search) : new URLSearchParams();   // 挑戰連結的參數只給第一個開啟的遊戲
      p.set("lang", lang); if (MODE[id] && !p.has("mode")) p.set("mode", MODE[id]);
      var f = document.createElement("iframe"); f.title = BY[id][lang]; f.src = "play/" + id + "/?" + p; f.allow = "clipboard-write; web-share; autoplay";
      f.onload = function () { try { f.contentWindow.focus(); } catch (e) { /* ignore */ } };
      $("room").appendChild(f);
    } else window.scrollTo(0, 0);
    if (!first && location.search) history.replaceState(null, "", location.pathname + location.hash);
    first = false; render();
  }
  addEventListener("hashchange", function () { open(); });
  addEventListener("storage", render);              // 遊戲存檔時，燈號立刻更新
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });

  document.querySelectorAll("[data-l]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (lang === b.dataset.l) return;
      lang = b.dataset.l; set(LK, lang);
      var f = document.querySelector("#room iframe"), n = f && f.contentDocument && f.contentDocument.querySelector('[data-lang="' + lang + '"]');
      if (n) n.click();                             // 交給遊戲自己切語言，進行中的局不會重來
      render();
    });
  });

  var tt;
  function toast(m) { $("toast").textContent = m; $("toast").classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { $("toast").classList.remove("show"); }, 1800); }
  $("share").addEventListener("click", function () {
    var s = status(), t = T[lang], lines = [t.title + " " + key(new Date()).replace(/-/g, "/") + "  " + s.n + "/5"];
    GAMES.forEach(function (g) { lines.push((s.r[g.id] ? "● " : "○ ") + g.s[L()] + (s.r[g.id] ? "  " + s.r[g.id][L()] : "")); });
    if (s.streak > 1) lines.push(t.st(s.streak));
    lines.push("https://www.dssass.com/Games/");
    var text = lines.join("\n"), touch = matchMedia("(pointer:coarse)").matches;
    if (navigator.share && touch) { navigator.share({ text: text }).catch(function () { /* 取消 */ }); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(t.copied); }, function () { toast(t.fail); }); else toast(t.fail);
  });
  open(true);
})();
