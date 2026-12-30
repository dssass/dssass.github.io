/* 生活小幫手的外框：吊牌切換工具、網址位置（#tv 這種）、中英文切換 */
window.Kit = (function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式 */ } }

  /* room：住在哪個房間；both：有中英文；font：打開時才載入的字型；old：併進來之前記住語言用的鍵名 */
  var TOOLS = {
    price: { room: "kit", zh: ["買菜比價", "買菜比價"], en: ["Prices", "Price compare"] },
    fridge: { room: "fridge", both: true, old: "dssass-fridgelife-lang", zh: ["冰箱期限", "冰箱保存期限"], en: ["Fridge", "How long does food keep?"], font: "Outfit:wght@400;500;600;700;800" },
    egg: { room: "kit", zh: ["煮蛋計時", "煮蛋計時"], en: ["Eggs", "Egg timer"] },
    laundry: { room: "kit", zh: ["洗衣標籤", "洗衣標籤"], en: ["Laundry", "Laundry symbols"] },
    units: { room: "kit", zh: ["單位換算", "台灣單位換算"], en: ["Units", "Taiwanese units"] },
    paper: { room: "kit", zh: ["紙張尺寸", "紙張尺寸"], en: ["Paper", "Paper sizes"] },
    tv: { room: "tv", both: true, old: "dssass-tvfit-lang", zh: ["電視尺寸", "電視該買幾吋"], en: ["TV size", "What size TV?"], font: "Space+Grotesk:wght@400;500;600;700" },
    days: { room: "days", both: true, old: "dssass-daycount-lang", zh: ["倒數日", "倒數日"], en: ["Days", "Countdown to any date"], font: "Fraunces:opsz,wght@9..144,400;9..144,600;9..144,800&family=Noto+Serif+TC:wght@400;600;900&family=DM+Sans:wght@400;500;700" }
  };
  var NOTE = {
    zh: { hint: ["哪包比較划算", "還能放幾天", "幾分鐘剛好", "符號看得懂", "坪、斤、台尺", "跟 A4 比大小", "該買幾吋", "還有幾天"], name: "生活小幫手", lead: "買菜、冰箱、家事、量尺寸，日常會遇到的小問題。挑一張吊牌，工具就在下面打開。" },
    en: { hint: ["Best value", "Still good?", "Just right", "What it means", "Ping, jin, chi", "Next to A4", "For your room", "Days to go"], name: "Everyday Kit", lead: "Small answers for groceries, the fridge, chores and measuring. Pick a tag and the tool opens below." }
  };
  var THEME = { kit: "#f4f6f2", fridge: "#e9f4f1", tv: "#080c1a", days: "#f3ede2" };
  var LKEY = "dssass-lifekit-lang";
  var params = new URLSearchParams(location.search), hooks = { lang: [], open: [] }, fonts = {}, badge = {}, now = "", lang = "zh", ticking = "";

  function fromHash() { var h = location.hash.slice(1); return TOOLS.hasOwnProperty(h) ? h : ""; }
  var linked = fromHash(), start = linked || "price";

  /* 語言：網址指定 → 上次選的 → 併進來之前選過的 → 有英文版的工具看瀏覽器語言，其他用中文 */
  (function () {
    var ok = function (l) { return l === "zh" || l === "en" ? l : ""; }, t = TOOLS[start];
    lang = ok(params.get("lang")) || ok(lsGet(LKEY)) || (t.both ? ok(lsGet(t.old)) || (/^zh/i.test(navigator.language || "") ? "zh" : "en") : "zh");
  })();

  function title() { if (!ticking) document.title = (linked || now !== "price" ? TOOLS[now][lang][1] + "｜" : "") + NOTE[lang].name + "｜DSSASS"; }
  function paint() {
    document.documentElement.lang = lang === "zh" ? "zh-Hant-TW" : "en";
    $("kName").textContent = $("kTitle").textContent = NOTE[lang].name; $("kLead").textContent = NOTE[lang].lead;
    Array.prototype.forEach.call($("rack").children, function (a, i) {
      var id = a.hash.slice(1);
      a.querySelector("b").textContent = badge[id] || TOOLS[id][lang][0]; a.querySelector("small").textContent = NOTE[lang].hint[i];
      a.setAttribute("aria-label", TOOLS[id][lang][1] + (badge[id] ? " " + badge[id] : ""));
      if (id === now) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    $("lang").hidden = !TOOLS[now].both && lang === "zh";
    Array.prototype.forEach.call($("lang").children, function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang); });
    $("zhonly").hidden = lang === "zh" || !!TOOLS[now].both;
    title();
  }
  function open(id, quiet) {
    var t = TOOLS[id], was = now; now = id;
    if (t.font && !fonts[id]) { fonts[id] = 1; var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + t.font + "&display=swap"; document.head.appendChild(l); }
    document.body.dataset.room = t.room;
    document.querySelector('meta[name="theme-color"]').content = THEME[t.room];
    document.querySelectorAll(".pane").forEach(function (r) { r.hidden = r.dataset.room !== t.room; if (!r.hidden && !quiet && was !== id) { r.classList.remove("enter"); void r.offsetWidth; r.classList.add("enter"); } });
    /* 同一區的卡片桌機並排，手機只顯示點到的那張 */
    document.querySelectorAll(".r-kit .zone").forEach(function (z) { z.hidden = !z.querySelector('[data-tool="' + id + '"]'); });
    document.querySelectorAll(".r-kit [data-tool]").forEach(function (c) { c.classList.toggle("on", c.dataset.tool === id); });
    paint(); hooks.open.forEach(function (f) { f(id); });
  }
  function go(id) {
    if (id === now) return;
    var keep = params.get("lang") ? "?lang=" + lang : "";
    linked = id; try { history.pushState(null, "", location.pathname + keep + "#" + id); } catch (e) { /* 內嵌預覽不給改網址 */ } open(id);
  }
  function setLang(l) {
    lang = l; lsSet(LKEY, l);
    if (params.get("lang")) { params.set("lang", l); history.replaceState(null, "", location.pathname + "?" + params.toString() + location.hash); }
    paint(); hooks.lang.forEach(function (f) { f(l); });
  }

  var tt;
  var K = {
    start: start, open: go,
    now: function () { return now; }, lang: function () { return lang; },
    /* 網址參數只給打開的那個工具讀，不同工具的 d、t 才不會互相搶 */
    qp: function (id, k) { return id === start ? params.get(k) : null; },
    on: function (ev, f) { hooks[ev].push(f); },
    /* 計時中顯示在吊牌和分頁標題上，切到別的工具也看得到 */
    badge: function (id, text, tabTitle) { ticking = tabTitle || ""; if (badge[id] !== text) { badge[id] = text; paint(); } if (ticking) document.title = ticking; },
    toast: function (m, ms) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, ms || 2000); },
    ready: function () { open(start, true); $("rack").classList.add("in"); setTimeout(function () { $("rack").classList.remove("in"); }, 1300); }
  };
  document.body.classList.toggle("direct", !!linked);
  $("rack").addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(a.hash.slice(1)); });
  $("lang").addEventListener("click", function (e) { var b = e.target.closest("[data-lang]"); if (b) setLang(b.dataset.lang); });
  window.addEventListener("popstate", function () { var id = fromHash() || "price"; if (id !== now) { linked = fromHash(); open(id); } });
  return K;
})();
