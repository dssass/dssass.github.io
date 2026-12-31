/* 冰箱保存期限，從 /FridgeLife/ 併進來。localStorage 的鍵名和網址參數都沿用原本的，存過的資料和舊的分享連結才讀得到 */
(function () {
  "use strict";
  // fr / fz: "a-b unit" where unit d=days w=weeks mo=months. Special fz: x = do not freeze, xw = does not freeze well, xr = not recommended. null = not listed.
  var FOODS = [
    ["pizza","left","Leftover pizza","剩下的披薩","3-4d","1-2mo","pizza slice","比薩 批薩"],
    ["leftmeat","left","Cooked meat or poultry leftovers","煮熟的肉類或禽肉剩菜","3-4d","2-6mo","leftovers chicken pork beef roast","剩菜 剩飯 雞肉 豬肉 牛肉 熟食"],
    ["nuggets","left","Chicken nuggets or patties","雞塊、雞肉排","3-4d","1-3mo","nugget patty","雞塊 炸雞"],
    ["soup","left","Soups and stews (with vegetables or meat)","湯、燉菜（加了蔬菜或肉）","3-4d","2-3mo","soup stew","湯 燉 滷"],
    ["salad","left","Egg, chicken, tuna or macaroni salad","蛋沙拉、雞肉沙拉、鮪魚沙拉、通心粉沙拉","3-4d","xw","salad tuna macaroni ham","沙拉 鮪魚 通心粉"],
    ["gravy","left","Gravy and broth","肉汁醬、高湯","1-2d","2-3mo","gravy broth stock","高湯 肉汁"],
    ["casserole","left","Casseroles with eggs (after baking)","含蛋的焗烤料理（烤好後）","3-4d","2-3mo","casserole bake","焗烤"],
    ["quiche","left","Quiche (after baking)","鹹派（烤好後）","3-5d","2-3mo","quiche","鹹派 法式鹹派"],
    ["pie","left","Pumpkin or pecan pie (after baking)","南瓜派、胡桃派（烤好後）","3-4d","1-2mo","pumpkin pecan pie","南瓜派 胡桃派 派"],
    ["custard","left","Custard or chiffon pie","卡士達派、戚風派","3-4d","x","custard chiffon pie cream","卡士達 布丁 戚風 派"],
    ["ground","meat","Raw ground meat (beef, pork, chicken, turkey)","生絞肉（牛、豬、雞、火雞）","1-2d","3-4mo","ground mince hamburger beef pork","絞肉 漢堡肉 牛絞肉 豬絞肉"],
    ["steak","meat","Raw steaks (beef, pork, lamb, veal)","生牛排、豬排等肉排","3-5d","4-12mo","steak beef pork lamb","牛排 豬排 羊排"],
    ["chops","meat","Raw chops","生帶骨肉排","3-5d","4-12mo","chop pork lamb","帶骨 豬排 羊排"],
    ["roast","meat","Raw roasts","生的大塊烤肉","3-5d","4-12mo","roast beef pork","大塊肉 烤肉"],
    ["chickenwhole","meat","Raw chicken or turkey, whole","生全雞、全火雞","1-2d","12mo","chicken turkey whole poultry","雞 全雞 火雞 生雞"],
    ["chickenparts","meat","Raw chicken or turkey, pieces","生雞肉、火雞肉（切塊）","1-2d","9mo","chicken breast thigh wing poultry","雞胸 雞腿 雞翅 雞肉 生雞"],
    ["bacon","meat","Bacon","培根","1w","1mo","bacon","培根"],
    ["sausageraw","meat","Raw sausage","生香腸","1-2d","1-2mo","sausage raw","香腸 生香腸"],
    ["sausagecooked","meat","Fully cooked sausage","全熟香腸","1w","1-2mo","sausage cooked","香腸 熟香腸"],
    ["hotdogopen","meat","Hot dogs, opened package","熱狗（已開封）","1w","1-2mo","hot dog frank","熱狗 已開封"],
    ["hotdogclosed","meat","Hot dogs, unopened package","熱狗（未開封）","2w","1-2mo","hot dog frank","熱狗 未開封"],
    ["lunchopen","meat","Lunch meat, opened or deli sliced","火腿片等冷切肉（已開封或現切）","3-5d","1-2mo","lunch meat deli ham turkey cold cuts","冷切 火腿片 熟食店 已開封"],
    ["lunchclosed","meat","Lunch meat, unopened package","冷切肉（未開封）","2w","1-2mo","lunch meat deli cold cuts","冷切 火腿片 未開封"],
    ["hamslice","meat","Cooked ham, slices or spiral cut","熟火腿（切片、螺旋切）","3-5d","1-2mo","ham spiral","火腿"],
    ["hamwhole","meat","Cooked ham, whole","熟火腿（整塊）","1w","1-2mo","ham whole","火腿 整塊"],
    ["prosciutto","meat","Prosciutto, Parma or Serrano ham, cut","帕瑪火腿、西班牙火腿（已切）","2-3mo","1mo","prosciutto parma serrano","生火腿 帕瑪"],
    ["fattyfish","sea","Fatty fish (salmon, tuna, mackerel, catfish)","油脂多的魚（鮭魚、鮪魚、鯖魚、鯰魚）","1-3d","2-3mo","salmon tuna mackerel fish","鮭魚 鮪魚 鯖魚 魚"],
    ["leanfish","sea","Lean fish (cod, halibut, flounder, sole)","白肉魚（鱈魚、比目魚等）","","6-8mo","cod halibut flounder sole fish","鱈魚 比目魚 白肉魚 魚"],
    ["shrimp","sea","Shrimp, crayfish","蝦、小龍蝦","3-5d","6-18mo","shrimp prawn crayfish","蝦 蝦仁 小龍蝦"],
    ["squid","sea","Squid","魷魚、透抽","1-3d","6-18mo","squid calamari","魷魚 透抽 小卷 花枝"],
    ["crabmeat","sea","Fresh crab meat or lobster","新鮮蟹肉、龍蝦","2-4d","2-4mo","crab lobster","螃蟹 蟹肉 龍蝦"],
    ["liveclam","sea","Live clams, mussels, oysters, scallops","活的蛤蜊、淡菜、生蠔、干貝","5-10d","xr","clam mussel oyster scallop","蛤蜊 蚵仔 生蠔 淡菜 干貝"],
    ["shucked","sea","Shucked clams, mussels, oysters, scallops","去殼的蛤蜊、淡菜、生蠔、干貝","3-10d","3-4mo","shucked clam oyster scallop","去殼 蛤蜊 蚵仔 干貝"],
    ["eggs","egg","Raw eggs in the shell","帶殼生雞蛋","3-5w","shell","egg eggs","雞蛋 蛋 生蛋"],
    ["eggparts","egg","Raw egg whites and yolks","生蛋白、生蛋黃","2-4d","12mo","egg white yolk","蛋白 蛋黃"],
    ["hardegg","egg","Hard-cooked eggs","水煮蛋（全熟）","1w","x","boiled egg hard cooked","水煮蛋 白煮蛋 茶葉蛋"],
    ["eggsub","egg","Liquid egg substitute, opened","液態蛋替代品（已開封）","3d","x","egg substitute liquid","液態蛋 蛋液"],
    ["nogstore","egg","Eggnog, store-bought","市售蛋酒（蛋奶酒）","3-5d","6mo","eggnog","蛋酒 蛋奶酒"],
    ["noghome","egg","Eggnog, homemade","自製蛋酒","2-4d","x","eggnog homemade","蛋酒 自製"],
    ["mayo","other","Mayonnaise","美乃滋","60d","x","mayonnaise mayo","美乃滋 沙拉醬"]
  ];
  var CATS = { all:["All","全部"], left:["Leftovers","剩菜熟食"], meat:["Meat & poultry","肉類禽肉"], sea:["Seafood","海鮮"], egg:["Eggs","蛋"], other:["Condiments","調味料"] };
  var I18N = {
    en: {
      h1:'How long does it <span>keep?</span>', home:"dssass.com",
      sub:"Fridge and freezer times for leftovers, meat, seafood and eggs. Pick the day you put it away and get an eat-by date.",
      ph:"Search: pizza, chicken, eggs…",
      fridge:"Fridge", freezer:"Freezer", t40:"40°F (4°C) or below", t0:"0°F (−18°C), best quality",
      x:"Do not freeze", xw:"Does not freeze well", xr:"Not recommended", shell:"Not in the shell", na:"Not listed",
      shellNote:"Don't freeze eggs in the shell. Beat the yolks and whites together, then freeze.",
      naNote:"The chart gives no fridge time for lean fish, only a freezer time.",
      stored:"Stored on", today:"Today", yday:"Yesterday", d2:"2 days ago", d3:"3 days ago",
      eatBy:"Eat by {a}", eatRange:"Best by {a} · no later than {b}", bestBy:"Best quality until {a}", bestRange:"Best quality until about {a} – {b}",
      left:"{n} days left", left1:"1 day left", lastDay:"Eat it today", soon:"Past the shorter time: eat it now or toss it", past:"Past the guideline: toss it", future:"That date is in the future",
      addF:"Add to my fridge", addZ:"Add to my freezer", share:"Share",
      mine:"In my fridge", mineEmpty:"Nothing tracked yet. Pick a food, set the day you stored it, and add it here to see what to eat first.",
      inFridge:"Fridge · since {d}", inFreezer:"Freezer · since {d}", frz:"Frozen", remove:"Remove",
      added:"Added. It's saved in this browser.", removed:"Removed", copied:"Link copied", none:"No match. Try another word, like chicken or soup.",
      shareText:"{n}: {f} in the fridge, {z} in the freezer.",
      d:["day","days"], w:["week","weeks"], mo:["month","months"],
      f1t:"Keep the fridge at 40°F (4°C) or below", f1:"The fridge times on this page assume that temperature. A warmer fridge shortens them.",
      f2t:"Freezer times are about quality", f2:"Food kept frozen at 0°F (−18°C) stays safe indefinitely. After the time shown, it may just taste worse.",
      f3t:"The shorter date wins", f3:'If the package has a "use by" date that comes sooner, follow the package. When the range is "3 to 4 days", aim for the earlier day.',
      src:'Sources: storage times from the <a href="https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts" target="_blank" rel="noopener">FoodSafety.gov Cold Food Storage Chart</a> (U.S. Department of Health &amp; Human Services, last reviewed September 19, 2023). Mayonnaise and gravy/broth from the <a href="https://www.health.mn.gov/people/foodsafety/store/cold.html" target="_blank" rel="noopener">Minnesota Department of Health storage chart</a>.',
      priv:"General guidelines, not a guarantee. No sign-up and nothing is sent anywhere: your fridge list and language choice are saved only in this browser."
    },
    zh: {
      h1:'冰箱裡的東西<span>還能放幾天？</span>', home:"dssass.com",
      sub:"剩菜、肉類、海鮮和蛋的冷藏和冷凍保存時間。選好放進去的日期，就知道最晚哪天要吃完。",
      ph:"搜尋：披薩、雞肉、蝦、雞蛋…",
      fridge:"冷藏", freezer:"冷凍", t40:"4°C（40°F）以下", t0:"−18°C（0°F），維持品質",
      x:"不要冷凍", xw:"不適合冷凍", xr:"不建議冷凍", shell:"不能帶殼冷凍", na:"資料未列",
      shellNote:"雞蛋不要帶殼冷凍。把蛋黃和蛋白打勻後再冷凍。",
      naNote:"資料只列出白肉魚的冷凍時間，沒有列冷藏天數。",
      stored:"放進去的日期", today:"今天", yday:"昨天", d2:"前天", d3:"3 天前",
      eatBy:"{a} 前吃完", eatRange:"最好 {a} 前吃完，最晚 {b}", bestBy:"{a} 前品質最好", bestRange:"大約 {a} 到 {b} 前品質最好",
      left:"還剩 {n} 天", left1:"還剩 1 天", lastDay:"今天要吃完", soon:"已過較短的建議時間：盡快吃掉或丟掉", past:"已超過建議時間：丟掉吧", future:"這個日期還沒到",
      addF:"加到我的冷藏", addZ:"加到我的冷凍", share:"分享",
      mine:"我的冰箱", mineEmpty:"還沒有記錄。選一樣食物、設定放進去的日期，加進來就知道哪個要先吃。",
      inFridge:"冷藏・{d} 放入", inFreezer:"冷凍・{d} 放入", frz:"冷凍中", remove:"移除",
      added:"已加入，記錄存在這個瀏覽器", removed:"已移除", copied:"已複製連結", none:"找不到。換個字試試，例如雞肉或湯。",
      shareText:"{n}：冷藏 {f}，冷凍 {z}。",
      d:["天","天"], w:["週","週"], mo:["個月","個月"],
      f1t:"冷藏室要保持在 4°C 以下", f1:"這頁的冷藏天數都是以 4°C（40°F）以下為準。冰箱溫度越高，能放的時間越短。",
      f2t:"冷凍時間看的是品質", f2:"持續冷凍在 −18°C（0°F）以下的食物可以一直保持安全，超過表上時間只是味道和口感變差。",
      f3t:"以比較短的日期為準", f3:"包裝上的有效日期如果比較早，就照包裝。範圍寫「3 到 4 天」時，盡量在前面那天吃完。",
      src:'資料來源：保存時間來自 <a href="https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts" target="_blank" rel="noopener">FoodSafety.gov 冷藏冷凍保存表</a>（美國衛生及公共服務部，2023 年 9 月 19 日審閱）。美乃滋、肉汁醬和高湯來自<a href="https://www.health.mn.gov/people/foodsafety/store/cold.html" target="_blank" rel="noopener">美國明尼蘇達州衛生部保存表</a>。表上的溫度是美國標準 40°F／0°F，換算成攝氏約 4°C／−18°C。',
      priv:"這是一般建議，不是保證。不用註冊，也不會傳送任何資料：你的冰箱清單和語言選擇只存在這個瀏覽器。"
    }
  };
  var MKEY = "dssass-fridgelife-items";
  var lang = "en", cat = "all", sel = "pizza", stored = todayStr(), mine = [];
  var root = document.querySelector(".r-fridge"), $ = function (s) { return document.getElementById("fr-" + s.slice(1)); };
  function T() { return I18N[lang]; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function qp(k) { return Kit.qp("fridge", k); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function todayStr() { return ymd(new Date()); }
  function parseD(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function food(id) { for (var i = 0; i < FOODS.length; i++) if (FOODS[i][0] === id) return FOODS[i]; return null; }
  function name(f) { return lang === "zh" ? f[3] : f[2]; }
  function dur(s) { var m = /^(\d+)(?:-(\d+))?(d|w|mo)$/.exec(s || ""); return m ? { a:+m[1], b:m[2] ? +m[2] : +m[1], u:m[3] } : null; }
  function durText(s) {
    var d = dur(s), t = T();
    if (!d) return t[s] || t.na;
    var n = d.a === d.b ? String(d.a) : d.a + "–" + d.b;
    if (d.u === "mo" && d.a === 12 && d.b === 12) return lang === "zh" ? "1 年" : "1 year";
    var w = t[d.u][d.b === 1 ? 0 : 1];
    return lang === "zh" ? n + " " + w : n + " " + w;
  }
  function addDur(date, n, u) {
    var d = new Date(date.getTime());
    if (u === "d") d.setDate(d.getDate() + n);
    else if (u === "w") d.setDate(d.getDate() + 7 * n);
    else { var day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); }
    return d;
  }
  function dayDiff(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
  function dstr(d, withYear) {
    var o = { month:"short", day:"numeric", weekday:"short" };
    if (withYear) o.year = "numeric";
    return new Intl.DateTimeFormat(lang === "zh" ? "zh-TW" : "en-US", o).format(d);
  }
  // status of a fridge item stored on date s
  function fridgeStatus(f, s) {
    var d = dur(f[4]), st = parseD(s), now = parseD(todayStr());
    if (!d || !st) return null;
    var a = addDur(st, d.a, d.u), b = addDur(st, d.b, d.u);
    var leftA = dayDiff(now, a), leftB = dayDiff(now, b), total = Math.max(1, dayDiff(st, b)), used = dayDiff(st, now);
    var cls = leftA > 0 ? "ok" : (leftA === 0 ? "soon" : (leftB >= 0 ? "soon" : "past"));
    return { a:a, b:b, leftA:leftA, leftB:leftB, cls:cls, pct:Math.max(0, Math.min(100, 100 - used / total * 100)), future:dayDiff(now, st) > 0 };
  }
  function statusText(s) {
    var t = T();
    if (s.leftA > 1) return fmt(t.left, { n:s.leftA });
    if (s.leftA === 1) return t.left1;
    if (s.leftA === 0) return t.lastDay;
    if (s.leftB >= 0) return t.soon;
    return t.past;
  }
  function pillText(s) {
    var t = T();
    if (s.leftA > 0) return lang === "zh" ? "剩 " + s.leftA + " 天" : s.leftA + (s.leftA === 1 ? " day" : " days");
    if (s.cls === "soon") return lang === "zh" ? "今天吃" : "Eat now";
    return lang === "zh" ? "丟掉" : "Toss";
  }
  var IC = {
    fr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M5 10h14M9 5v2M9 13v4"/></svg>',
    fz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
    plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  function renderChips() {
    var h = "";
    Object.keys(CATS).forEach(function (k) { h += '<button type="button" class="chip' + (k === cat ? " on" : "") + '" data-c="' + k + '">' + CATS[k][lang === "zh" ? 1 : 0] + "</button>"; });
    $("#chips").innerHTML = h;
  }
  function matches(f, q) {
    if (cat !== "all" && f[1] !== cat) return false;
    if (!q) return true;
    var hay = (f[2] + " " + f[3] + " " + f[6] + " " + f[7]).toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function renderList() {
    var q = $("#q").value.trim(), h = "", n = 0;
    FOODS.forEach(function (f) {
      if (!matches(f, q)) return;
      n++;
      h += '<button type="button" class="item' + (f[0] === sel ? " sel" : "") + '" data-id="' + f[0] + '"><span class="n">' + esc(name(f)) + '</span><span class="t"><span>' + IC.fr + esc(durText(f[4])) + "</span><span>" + IC.fz + esc(durText(f[5])) + "</span></span></button>";
    });
    $("#list").innerHTML = n ? h : '<p class="empty">' + T().none + "</p>";
  }
  function renderDetail() {
    var f = food(sel), t = T(); if (!f) return;
    var frz = dur(f[5]), fri = dur(f[4]);
    var h = '<div class="cat">' + CATS[f[1]][lang === "zh" ? 1 : 0] + "</div><h2>" + esc(name(f)) + "</h2>";
    h += '<div class="twin"><div class="slot f"><div class="lab">' + IC.fr + t.fridge + '</div><div class="big' + (fri ? "" : " small") + '">' + esc(durText(f[4])) + '</div><div class="temp">' + t.t40 + '</div></div>';
    h += '<div class="slot z"><div class="lab">' + IC.fz + t.freezer + '</div><div class="big' + (frz ? "" : " small") + '">' + esc(durText(f[5])) + '</div><div class="temp">' + t.t0 + "</div></div></div>";
    if (f[5] === "shell") h += '<p class="note">' + t.shellNote + "</p>";
    if (!fri) h += '<p class="note">' + t.naNote + "</p>";
    h += '<div class="dateRow"><label for="fr-sd">' + t.stored + '</label><input type="date" id="fr-sd" value="' + stored + '" max="' + todayStr() + '"><div class="quick"><button type="button" data-ago="0">' + t.today + '</button><button type="button" data-ago="1">' + t.yday + '</button><button type="button" data-ago="2">' + t.d2 + '</button><button type="button" data-ago="3">' + t.d3 + "</button></div></div>";
    h += '<div class="verdict">';
    var s = fridgeStatus(f, stored), st = parseD(stored);
    if (s && s.future) h += '<div class="vrow na"><span class="dot"></span><div><b>' + t.future + "</b></div></div>";
    else if (s) {
      var line = (s.a.getTime() === s.b.getTime()) ? fmt(t.eatBy, { a:dstr(s.a) }) : fmt(t.eatRange, { a:dstr(s.a), b:dstr(s.b) });
      h += '<div class="vrow ' + s.cls + '" id="fr-vf"><span class="dot"></span><div style="flex:1;min-width:0"><b>' + t.fridge + (lang === "zh" ? "：" : ": ") + statusText(s) + "</b><small>" + line + '</small><div class="meter"><i style="width:' + s.pct.toFixed(0) + '%"></i></div></div></div>';
    }
    if (frz && st && !(s && s.future)) {
      var za = addDur(st, frz.a, frz.u), zb = addDur(st, frz.b, frz.u);
      var zl = za.getTime() === zb.getTime() ? fmt(t.bestBy, { a:dstr(za, true) }) : fmt(t.bestRange, { a:dstr(za, true), b:dstr(zb, true) });
      h += '<div class="vrow frz" id="fr-vz"><span class="dot"></span><div><b>' + t.freezer + "</b><small>" + zl + "</small></div></div>";
    }
    h += "</div>";
    h += '<div class="actions"><button type="button" class="btn p" id="fr-addF"' + (fri ? "" : " disabled") + ">" + IC.plus + t.addF + '</button><button type="button" class="btn z" id="fr-addZ"' + (frz ? "" : " disabled") + ">" + IC.fz + t.addZ + '</button><button type="button" class="btn g" id="fr-shareBtn">' + IC.share + t.share + "</button></div>";
    $("#detail").innerHTML = h;
  }
  function renderMine() {
    var t = T(), rows = [];
    mine.forEach(function (m, i) {
      var f = food(m.id); if (!f) return;
      var sd = parseD(m.d); if (!sd) return;
      if (m.w === "z") {
        var z = dur(f[5]); var zb = z ? addDur(sd, z.b, z.u) : null;
        rows.push({ i:i, f:f, sort:1e6 + (zb ? dayDiff(parseD(todayStr()), zb) : 0), cls:"frz", pill:t.frz, sub:fmt(t.inFreezer, { d:dstr(sd) }) });
      } else {
        var s = fridgeStatus(f, m.d); if (!s) return;
        rows.push({ i:i, f:f, sort:s.leftA, cls:s.cls, pill:pillText(s), sub:fmt(t.inFridge, { d:dstr(sd) }) });
      }
    });
    rows.sort(function (a, b) { return a.sort - b.sort; });
    var h = "<h3>" + t.mine + (rows.length ? ' <span class="count">' + rows.length + "</span>" : "") + "</h3>";
    if (!rows.length) h += '<p class="mineEmpty">' + t.mineEmpty + "</p>";
    rows.forEach(function (r) {
      h += '<div class="mrow"><div class="mi"><b>' + esc(name(r.f)) + "</b><small>" + r.sub + '</small></div><span class="pill ' + r.cls + '">' + r.pill + '</span><button type="button" class="x" data-rm="' + r.i + '" aria-label="' + t.remove + '">' + IC.x + "</button></div>";
    });
    $("#mine").innerHTML = h;
  }
  function saveMine() { lsSet(MKEY, JSON.stringify(mine)); }
  function loadMine() { try { var v = JSON.parse(lsGet(MKEY) || "[]"); if (Array.isArray(v)) mine = v.filter(function (m) { return m && food(m.id) && parseD(m.d); }).slice(0, 80); } catch (e) { mine = []; } }
  var toast = Kit.toast;
  function applyLang() {
    var t = T();
    $("#h1").innerHTML = t.h1;
    root.querySelectorAll("[data-i]").forEach(function (el) { var k = el.getAttribute("data-i"); if (t[k] != null) el.innerHTML = t[k]; });
    root.querySelectorAll("[data-ip]").forEach(function (el) { el.setAttribute("placeholder", t[el.getAttribute("data-ip")]); });
    $("#q").setAttribute("aria-label", lang === "zh" ? "搜尋食物" : "Search food");
    renderAll();
  }
  function renderAll() { renderChips(); renderList(); renderDetail(); renderMine(); }
  function shareURL() { var u = new URL("https://www.dssass.com/FridgeLife/"); /* 這個網址有自己的分享預覽圖，打開會轉到這裡 */ u.searchParams.set("item", sel); u.searchParams.set("lang", lang); return u.toString(); }
  function doShare() {
    var f = food(sel), t = T(), url = shareURL();
    var text = fmt(t.shareText, { n:name(f), f:durText(f[4]), z:durText(f[5]) });
    if (navigator.share) { navigator.share({ title:lang === "zh" ? "冰箱保存期限" : "FridgeLife", text:text, url:url }).catch(function () {}); return; }
    var full = text + " " + url;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(function () { toast(t.copied); }, function () { prompt("", full); });
    else prompt("", full);
  }

  root.addEventListener("click", function (e) {
    var b;
    if ((b = e.target.closest(".chip"))) { cat = b.getAttribute("data-c"); renderChips(); renderList(); return; }
    if ((b = e.target.closest(".item"))) {
      sel = b.getAttribute("data-id"); renderList(); renderDetail();
      if (window.innerWidth < 900) $("#detail").scrollIntoView({ behavior:"smooth", block:"start" });
      return;
    }
    if ((b = e.target.closest("[data-ago]"))) { var d = new Date(); d.setDate(d.getDate() - (+b.getAttribute("data-ago"))); stored = ymd(d); renderDetail(); return; }
    if ((b = e.target.closest("#fr-addF")) || (b = e.target.closest("#fr-addZ"))) {
      if (b.disabled) return;
      mine.push({ id:sel, d:stored, w:b.id === "fr-addZ" ? "z" : "f" }); saveMine(); renderMine(); toast(T().added); return;
    }
    if ((b = e.target.closest("[data-rm]"))) { mine.splice(+b.getAttribute("data-rm"), 1); saveMine(); renderMine(); toast(T().removed); return; }
    if (e.target.closest("#fr-shareBtn")) { doShare(); }
  });
  root.addEventListener("change", function (e) { if (e.target.id === "fr-sd") { if (parseD(e.target.value)) { stored = e.target.value; renderDetail(); } } });
  $("#q").addEventListener("input", function () {
    if ($("#q").value.trim() && cat !== "all") { cat = "all"; renderChips(); }
    renderList();
  });

  lang = Kit.lang();
  Kit.on("lang", function (l) { lang = l; applyLang(); });
  var it = qp("item"); if (it && food(it)) sel = it;
  loadMine();
  applyLang();
})();
