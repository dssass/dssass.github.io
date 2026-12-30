/* 倒數日，從 /DayCount/ 併進來。localStorage 的鍵名和網址參數都沿用原本的，存過的資料和舊的分享連結才讀得到 */
(function () {
  "use strict";
  var I18N = {
    en: {
      kick: "Countdown to anything", h1: "How long until…",
      until: "Counting down", since: "Already happened · counting up",
      d: function (n) { return n === 1 ? "day" : "days"; }, h: "hours", m: "min", s: "sec",
      sleeps: function (n) { return n === 1 ? "sleep to go" : "sleeps to go"; },
      sleepsPast: "days since",
      weeks: function (w, d) { return "weeks" + (d ? " + " + d + (d === 1 ? " day" : " days") : ""); },
      work: "weekdays in between (Mon–Fri)", we: function (n) { return n === 1 ? "weekend in between" : "weekends in between"; },
      dotsH: "Every day until then", lgWd: "weekday", lgWe: "Sat / Sun", lgEnd: "the day",
      dotsMore: function (n) { return "Showing the first 364 days; " + n.toLocaleString("en-US") + " more after that."; },
      dotsPast: "The date has passed, so there are no days left to draw.",
      makeH: "Make your own", nameL: "What are you waiting for?", dateL: "Date", timeL: "Time (optional)",
      namePh: "e.g. Summer trip to Japan",
      pNY: "New Year", pXmas: "Christmas", pFri: "Next Friday", p100: "100 days from now", pBday: "My birthday",
      nyName: "New Year's Day", xmasName: "Christmas", friName: "Friday", d100Name: "100 days from today", bdayName: "My birthday",
      bdayAsk: "Pick your birthday in the date box (any year). The countdown jumps to the next one.",
      defName: "My countdown",
      share: "Copy share link", save: "Save on this device",
      savedH: "Saved countdowns", none: "Nothing saved yet. Saved countdowns stay only in this browser.",
      left: "left", ago: "ago", del: "Delete",
      saved: "Saved", removed: "Removed", copied: "Link copied. Anyone who opens it sees this countdown.",
      copyFail: "Couldn't copy. Here's the link:", shareText: function (n, d) { return d >= 0 ? d + (d === 1 ? " day" : " days") + " until " + n + ":" : n + " was " + (-d) + " days ago:"; },
      noStore: "This browser won't let the page save. Use the share link instead.",
      how: "Days are counted by calendar date in your own time zone. “Sleeps” is the number of nights left; weekdays and weekends count only the full days in between, not today or the day itself.",
      priv: "Nothing is sent anywhere. Saved countdowns and your language choice stay in this browser only; a share link carries the name and date in the URL.",
      privacy: "Privacy", toggle: "Language", locale: "en-US"
    },
    zh: {
      kick: "什麼都能倒數", h1: "還有多久…",
      until: "倒數中", since: "已經過了・正在累計",
      d: function () { return "天"; }, h: "時", m: "分", s: "秒",
      sleeps: function () { return "還要睡幾覺"; },
      sleepsPast: "已經過了幾天",
      weeks: function (w, d) { return "週" + (d ? "又 " + d + " 天" : ""); },
      work: "中間的上班日（週一到週五）", we: function () { return "中間的週末"; },
      dotsH: "到那天之前的每一天", lgWd: "平日", lgWe: "週六日", lgEnd: "當天",
      dotsMore: function (n) { return "只畫出前 364 天，之後還有 " + n.toLocaleString("zh-TW") + " 天。"; },
      dotsPast: "日子已經過了，沒有剩下的天數可以畫。",
      makeH: "做一個自己的", nameL: "你在等什麼？", dateL: "日期", timeL: "時間（可不填）",
      namePh: "例如：暑假去日本",
      pNY: "元旦", pXmas: "聖誕節", pFri: "這個星期五", p100: "100 天後", pBday: "我的生日",
      nyName: "元旦", xmasName: "聖誕節", friName: "星期五", d100Name: "今天起第 100 天", bdayName: "我的生日",
      bdayAsk: "在日期欄選你的生日（年份隨便），會自動跳到下一個生日。",
      defName: "我的倒數",
      share: "複製分享連結", save: "存在這台裝置",
      savedH: "已儲存的倒數", none: "還沒有儲存的倒數。儲存的內容只會留在這個瀏覽器。",
      left: "天後", ago: "天前", del: "刪除",
      saved: "已儲存", removed: "已刪除", copied: "已複製連結，打開的人會看到同一個倒數。",
      copyFail: "沒辦法複製，連結在這裡：", shareText: function (n, d) { return d >= 0 ? "距離「" + n + "」還有 " + d + " 天：" : "「" + n + "」已經過了 " + (-d) + " 天："; },
      noStore: "這個瀏覽器不讓網頁儲存，請改用分享連結。",
      how: "天數依你所在時區的日曆日期計算。「睡幾覺」是剩下的夜晚數；上班日和週末只算中間完整的日子，不含今天和當天。",
      priv: "不會傳送任何資料。儲存的倒數和語言選擇只留在這個瀏覽器；分享連結會把名稱和日期放在網址裡。",
      privacy: "隱私權", toggle: "語言", locale: "zh-TW"
    }
  };

  var SKEY = "dssass-daycount-saved";
  var lang = "en";
  var ev = { n: "", d: "", t: "00:00", preset: "" };
  function T() { return I18N[lang]; }
  var root = document.querySelector(".r-days");
  function $(id) { return document.getElementById("dc-" + id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function qp(k) { return Kit.qp("days", k); }
  var toast = Kit.toast;

  function pad(n) { return String(n).padStart(2, "0"); }
  function ymd(dt) { return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()); }
  function parseD(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d) ? null : d; }
  function validT(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s || ""); }
  function dayIndex(dt) { return Math.round(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) / 86400000); }

  /* Calendar maths: calendar-day difference, weekdays and weekend count strictly between today and target */
  function calc(today, target) {
    var a = dayIndex(today), b = dayIndex(target), days = b - a;
    var work = 0, sats = 0;
    if (days > 1) {
      for (var i = a + 1; i < b; i++) { var wd = new Date(i * 86400000).getUTCDay(); if (wd === 6) sats++; if (wd >= 1 && wd <= 5) work++; }
    }
    return { days: days, work: work, weekends: sats };
  }

  function defaultEvent() { var n = new Date(); return { n: "", d: (n.getFullYear() + 1) + "-01-01", t: "00:00", preset: "ny" }; }

  function nextOf(month, day, base) { var y = base.getFullYear(), c = new Date(y, month, day); if (dayIndex(c) < dayIndex(base)) c = new Date(y + 1, month, day); return c; }
  function preset(p) {
    var t = T(), now = new Date(), d;
    if (p === "ny") d = new Date(now.getFullYear() + 1, 0, 1);
    else if (p === "xmas") d = nextOf(11, 25, now);
    else if (p === "fri") { var add = (5 - now.getDay() + 7) % 7; if (add === 0) add = 7; d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add); }
    else if (p === "d100") d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 100);
    else if (p === "bday") { ev.preset = "bday"; ev.n = ""; $("inName").value = ""; toast(t.bdayAsk); try { $("inDate").focus(); if ($("inDate").showPicker) $("inDate").showPicker(); } catch (e) { /* ignore */ } render(); return; }
    ev = { n: "", d: ymd(d), t: "00:00", preset: p };
    $("inName").value = ""; $("inDate").value = ev.d; $("inTime").value = ev.t;
    render();
  }
  function presetName(p) { var t = T(); return { ny: t.nyName, xmas: t.xmasName, fri: t.friName, d100: t.d100Name, bday: t.bdayName }[p] || ""; }
  function evName() { return (ev.n || "").trim() || presetName(ev.preset) || T().defName; }

  function targetDate() {
    var d = parseD(ev.d); if (!d) return null;
    var tt = validT(ev.t) ? ev.t.split(":") : ["00", "00"];
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +tt[0], +tt[1], 0);
  }

  var lastDots = "";
  function render() {
    var t = T(), tgt = targetDate(), now = new Date();
    if (!tgt) { ev = defaultEvent(); tgt = targetDate(); }
    var loc = t.locale;
    $("evname").textContent = evName();
    var dateStr = tgt.toLocaleDateString(loc, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    if (ev.t && ev.t !== "00:00") dateStr += " · " + tgt.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
    $("evdate").textContent = dateStr;

    var diff = tgt - now, past = diff < 0, ad = Math.abs(diff);
    var D = Math.floor(ad / 86400000), H = Math.floor(ad / 3600000) % 24, M = Math.floor(ad / 60000) % 60, S = Math.floor(ad / 1000) % 60;
    $("mode").textContent = past ? t.since : t.until;
    $("fD").textContent = D.toLocaleString(loc); $("fH").textContent = pad(H); $("fM").textContent = pad(M); $("fS").textContent = pad(S);
    $("lD").textContent = t.d(D); $("lH").textContent = t.h; $("lM").textContent = t.m; $("lS").textContent = t.s;

    var c = calc(now, tgt), days = c.days;
    if (days >= 0) { $("xSleeps").textContent = days.toLocaleString(loc); $("tSleeps").textContent = t.sleeps(days); }
    else { $("xSleeps").textContent = (-days).toLocaleString(loc); $("tSleeps").textContent = t.sleepsPast; }
    var ab = Math.abs(days);
    $("xWeeks").textContent = Math.floor(ab / 7).toLocaleString(loc); $("tWeeks").textContent = t.weeks(Math.floor(ab / 7), ab % 7);
    $("xWork").textContent = c.work.toLocaleString(loc); $("tWork").textContent = t.work;
    $("xWe").textContent = c.weekends.toLocaleString(loc); $("tWe").textContent = t.we(c.weekends);

    var key = lang + "|" + dayIndex(now) + "|" + ev.d;
    if (key !== lastDots) {
      lastDots = key;
      var box = $("dots"), html = "", base = dayIndex(now), cap = 364;
      if (days <= 0) { box.innerHTML = ""; $("dotsMore").textContent = days < 0 ? t.dotsPast : ""; if (days === 0) box.innerHTML = '<i class="end"></i>'; }
      else {
        var shown = Math.min(days, cap);
        for (var i = 1; i <= shown; i++) {
          var wd = new Date((base + i) * 86400000).getUTCDay();
          html += i === days ? '<i class="end"></i>' : (wd === 0 || wd === 6 ? '<i class="we"></i>' : "<i></i>");
        }
        box.innerHTML = html;
        $("dotsMore").textContent = days > cap ? t.dotsMore(days - cap) : "";
      }
    }
  }

  function readSaved() { try { var a = JSON.parse(lsGet(SKEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return x && parseD(x.d); }).slice(0, 30) : []; } catch (e) { return []; } }
  var DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function renderSaved() {
    var t = T(), list = readSaved(), ul = $("saved");
    if (!list.length) { ul.innerHTML = '<li class="empty">' + esc(t.none) + "</li>"; return; }
    var now = new Date();
    ul.innerHTML = list.map(function (x, i) {
      var d = parseD(x.d), dd = calc(now, d).days;
      var nm = (x.n || "").trim() || presetName(x.p) || t.defName;
      return '<li><button type="button" class="go" data-i2="' + i + '"><b>' + esc(nm) + "</b><span>" + esc(d.toLocaleDateString(t.locale, { year: "numeric", month: "short", day: "numeric" })) + "</span></button>" +
        '<span class="num">' + Math.abs(dd).toLocaleString(t.locale) + '</span><span style="font-size:12px;color:var(--mut)">' + (dd >= 0 ? t.left : t.ago) + "</span>" +
        '<button type="button" class="x" data-del="' + i + '" aria-label="' + esc(t.del) + '">' + DEL + "</button></li>";
    }).join("");
  }
  $("saved").addEventListener("click", function (e) {
    var g = e.target.closest("[data-i2]"), x = e.target.closest("[data-del]"), list = readSaved();
    if (x) { list.splice(+x.getAttribute("data-del"), 1); lsSet(SKEY, JSON.stringify(list)); renderSaved(); toast(T().removed); return; }
    if (g) { var it = list[+g.getAttribute("data-i2")]; if (!it) return; ev = { n: it.n || "", d: it.d, t: validT(it.t) ? it.t : "00:00", preset: it.p || "" }; syncInputs(); lastDots = ""; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  $("save").addEventListener("click", function () {
    var list = readSaved();
    var item = { n: (ev.n || "").trim() || evName(), d: ev.d, t: ev.t, p: ev.preset };
    list = list.filter(function (x) { return !(x.n === item.n && x.d === item.d && (x.t || "00:00") === item.t); });
    list.unshift(item);
    if (lsSet(SKEY, JSON.stringify(list.slice(0, 30)))) { renderSaved(); toast(T().saved); } else toast(T().noStore);
  });

  function shareUrl() {
    var u = new URL("https://www.dssass.com/DayCount/"); // 這個網址有自己的分享預覽圖，打開會轉到這裡
    if ((ev.n || "").trim()) u.searchParams.set("n", ev.n.trim()); else if (ev.preset) u.searchParams.set("p", ev.preset); else u.searchParams.set("n", evName());
    u.searchParams.set("d", ev.d);
    if (ev.t && ev.t !== "00:00") u.searchParams.set("t", ev.t);
    u.searchParams.set("lang", lang);
    return u.toString();
  }
  $("share").addEventListener("click", function () {
    var t = T(), url = shareUrl(), dd = calc(new Date(), targetDate()).days, txt = t.shareText(evName(), dd) + " " + url;
    function fallback() { toast(t.copyFail + " " + url); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(t.copied); }, fallback);
    else fallback();
  });

  function syncInputs() { $("inName").value = ev.n || ""; $("inDate").value = ev.d; $("inTime").value = ev.t || "00:00"; }
  $("inName").addEventListener("input", function () { ev.n = this.value; render(); });
  $("inDate").addEventListener("change", function () {
    var d = parseD(this.value); if (!d) return;
    if (ev.preset === "bday") { var nx = nextOf(d.getMonth(), d.getDate(), new Date()); ev.d = ymd(nx); this.value = ev.d; }
    else { ev.d = this.value; if (!ev.n) ev.preset = ""; }
    lastDots = ""; render();
  });
  $("inTime").addEventListener("change", function () { ev.t = validT(this.value) ? this.value : "00:00"; render(); });
  $("chips").addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b) { lastDots = ""; preset(b.getAttribute("data-p")); } });

  function applyLang() {
    var t = T();
    root.querySelectorAll("[data-i]").forEach(function (el) { var v = t[el.getAttribute("data-i")]; if (typeof v === "string") el.textContent = v; });
    $("inName").placeholder = t.namePh;
    lastDots = ""; render(); renderSaved();
  }

  function initEvent() {
    var d = qp("d");
    if (d && parseD(d)) { var n = qp("n") || ""; var pp = qp("p"); ev = { n: n.slice(0, 60), d: d, t: validT(qp("t")) ? qp("t") : "00:00", preset: /^(ny|xmas|fri|d100|bday)$/.test(pp || "") ? pp : "" }; }
    else ev = defaultEvent();
    syncInputs();
  }

  lang = Kit.lang(); initEvent(); applyLang();
  Kit.on("lang", function (l) { lang = l; applyLang(); });
  Kit.on("open", function (id) { if (id === "days") { render(); renderSaved(); } });
  setInterval(function () { if (Kit.now() === "days") render(); }, 1000);
})();
