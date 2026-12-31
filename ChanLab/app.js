{
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('chanlab-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('chanlab-' + k, JSON.stringify(v)); } catch {} } };

/* ---------- 順序與目錄 ---------- */
const X = TEXT[LANG], U = X.ui;
const UNITS = X.units;
const LIST = UNITS.flatMap(u => u[2]);
// 一頁讀到底：補充的部分接在術語表前面
const EXTRA = UNITS.at(-1)[2], TAIL = ['terms', 'limits'];
const FLOW = [...LIST.filter(c => !EXTRA.includes(c) && !TAIL.includes(c[0])), ...EXTRA, ...LIST.filter(c => TAIL.includes(c[0]))].map(c => c[0]);
document.querySelector('main').append(...FLOW.map($));
$('toc').innerHTML = [...UNITS.slice(0, -2), UNITS.at(-1), UNITS.at(-2)].map(u => `<div><b>${u[0]}</b>${u[2].map(c => `<a href="#${c[0]}" data-id="${c[0]}">${c[1]}</a>`).join('')}</div>`).join('');

/* ---------- 選擇題（練習場用） ---------- */
// [題目, 選項, 正確答案索引, 解釋]
function quiz(box, q, after) {
  const [t, opts, ok, why] = q;
  box.innerHTML = '';
  opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => {
    [...box.children].forEach((c, j) => { c.disabled = true; if (j === ok) c.classList.add('ok'); else if (j === i) c.classList.add('no'); });
    after(i === ok, (i === ok ? U.right : U.wrong) + why);
  }; box.append(b); });
}
// 四步進度列：① 方向 → ② 進場 → ③ 算價格 → ④ 出場，名稱沿用 X.at
const STEP = {};
Object.entries(X.at).forEach(([id, t]) => { const n = t.match(/[①②③④]/)[0]; STEP[n] ??= [id, t.split(/[：:]/).pop().trim()]; });
const rail = now => `<ol class="rail">${Object.keys(STEP).sort().map(n => `<li><a href="#${STEP[n][0]}"${n === now ? ' aria-current="step"' : ''}><i>${n}</i>${STEP[n][1]}</a></li>`).join('')}</ol>`;
let lastStep = '';
FLOW.forEach(id => {
  const sec = $(id), n = X.at[id]?.match(/[①②③④]/)[0];
  if (n && n !== lastStep) { sec.querySelector('h2').insertAdjacentHTML('beforebegin', rail(n)); lastStep = n; } // 只在換步驟時出現
});

/* ---------- 名詞：點一下看解釋 ---------- */
// 同一段裡每個詞只標第一次；這一段正在教的詞不標
const ALIAS = X.gl.flatMap(g => (X.alias[g[0]] || g[0].split(LANG === 'zh' ? '／' : ' / ').map(a => LANG === 'zh' ? a : a.toLowerCase())).map(a => [a, g])).sort((a, b) => b[0].length - a[0].length);
const reg = a => { const e = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return LANG === 'zh' ? e : '\\b' + (/^[a-z]/.test(e) ? `[${e[0]}${e[0].toUpperCase()}]${e.slice(1)}` : e) + (/[a-z]$/.test(e) ? 's?' : '') + '\\b'; };
const WORDS = new RegExp(ALIAS.map(a => `(${reg(a[0])})`).join('|'), 'g');
const found = m => ALIAS[m.slice(1).findIndex(x => x != null)][1];
const USED = {};
const usedIn = sec => USED[sec.id] ??= new Set([...(sec.querySelector('h2').textContent + ' ' + (sec.querySelector('.what')?.textContent || '')).matchAll(WORDS)].map(found).filter(g => g[1] === sec.id));
const word = (g, t, c) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => tip(b, g); return b; };
const link = (el, used) => { const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, n => n.parentElement.closest('a,button,label,small') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT), all = []; while (walk.nextNode()) all.push(walk.currentNode);
  all.forEach(n => { const s = n.data, out = []; let at = 0; for (const m of s.matchAll(WORDS)) { const g = found(m); if (used.has(g)) continue; used.add(g); out.push(s.slice(at, m.index), word(g, m[0], 't')); at = m.index + m[0].length; } if (at) n.replaceWith(...out, s.slice(at)); }); };
// 圖上出現、下面那句話沒提到的詞，列在圖的下方
const chips = (text, used, title) => { const gs = new Set(); for (const m of text.matchAll(WORDS)) { const g = found(m); if (!used.has(g)) { used.add(g); gs.add(g); } }
  if (!gs.size) return null; const d = document.createElement('div'); d.className = 'chips'; d.append(Object.assign(document.createElement('span'), { textContent: title }), ...[...gs].map(g => word(g, g[0], 'chip'))); return d; };
const box = document.createElement('div'); box.id = 'tip'; box.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'tipT'); document.body.append(box);
let from = null;
const shut = back => { if (box.hidden) return; box.hidden = true; from?.classList.remove('on'); if (back) from?.focus({ preventScroll: true }); from = null; };
const tip = (b, g) => { const same = from === b; shut(); if (same) return; from = b; b.classList.add('on');
  const here = b.closest('.ch')?.id === g[1];
  box.innerHTML = `<b id="tipT">${g[0]}</b><p>${g[2]}</p><div>${here ? '' : `<a href="#${g[1]}">${U.see}</a>`}<button type="button">${U.close}</button></div>`; box.hidden = false;
  box.querySelector('button').onclick = () => shut(true); box.querySelector('a')?.addEventListener('click', () => shut());
  box.style.cssText = ''; if (innerWidth > 640) { const r = b.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, up = r.bottom + h + 16 > innerHeight;
    box.style.cssText = `position:absolute;bottom:auto;right:auto;left:${Math.max(16, Math.min(document.documentElement.clientWidth - w - 16, r.left))}px;top:${scrollY + (up ? r.top - h - 8 : r.bottom + 8)}px`; }
  box.focus({ preventScroll: true }); };
addEventListener('click', e => { if (from && !box.contains(e.target) && !from.contains(e.target)) shut(); });
addEventListener('keydown', e => { if (e.key === 'Escape') shut(true); });

/* ---------- 學習順序 ---------- */
const ICON = ['<path class="g" d="M32 5v30"/><rect class="gf" x="26" y="12" width="12" height="15"/>','<path class="g" d="M16 16v18M32 5v20M48 16v18"/><rect class="gf" x="12" y="20" width="8" height="10"/><rect class="gf" x="28" y="9" width="8" height="11"/><rect class="gf" x="44" y="20" width="8" height="10"/>','<path d="M12 34 52 6"/>','<path d="M6 35 22 17l9 9L56 5"/>','<rect class="z" x="14" y="13" width="36" height="14"/><path d="M4 36 16 11l10 18 10-18 10 18L60 5"/>','<rect class="z" x="8" y="23" width="20" height="11"/><rect class="z" x="36" y="7" width="20" height="11"/><path d="M4 38l8-16 7 13 7-13 12-16 7 13 7-13 6-2"/>','<path d="M6 4 24 27l10-11 12 19 12-9"/><path class="h" d="M6 4 24 27M34 16l12 19"/>','<path d="M4 6 18 34l10-14 8 9L48 8l6 7 6-9"/><circle cx="18" cy="34" r="4"/><circle cx="36" cy="29" r="4"/><circle cx="54" cy="15" r="4"/>','<path d="M8 20h48"/><circle cx="8" cy="20" r="5"/><circle cx="24" cy="20" r="5"/><circle cx="40" cy="20" r="5"/><circle cx="56" cy="20" r="5"/>'];
$('path').innerHTML = X.path.map((p, i) => `<li><a href="#${p[0]}"><svg viewBox="0 0 64 40" aria-hidden="true">${ICON[i]}</svg><span><b>${p[1]}</b>${p[2]}</span></a></li>`).join('');

/* ---------- 畫出來的例子 ---------- */
const KIND = { '等': 'w', '算': 'w', '買': 'b', '賣': 's' };
$('exs').innerHTML = X.exs.map(([pic, title, res, steps, name, to, lead = '這種叫']) => `<figure class="fig ex" data-p="${pic}"><figcaption><div class="exh"><h3>${title}</h3><b class="res-${res === '賺' ? 'g' : res === '不做' ? 'n' : 'l'}">${res}</b></div><ol>${steps.map(([k, t]) => `<li><i class="${KIND[k]}">${k}</i>${t}</li>`).join('')}</ol><a href="#${to}">${lead}「${name}」</a></figcaption></figure>`).join('');

/* ---------- 圖 ---------- */
const redraw = new Map();
const ro = new ResizeObserver(es => es.forEach(e => redraw.get(e.target)?.()));
const watch = (svg, fn) => { let w = 0; redraw.set(svg, () => { if (svg.clientWidth && svg.clientWidth !== w) { w = svg.clientWidth; fn(); } }); ro.observe(svg.parentElement); redraw.set(svg.parentElement, redraw.get(svg)); };
document.querySelectorAll('.fig[data-w],.fig[data-c]').forEach(fig => {
  const wave = fig.dataset.w, S = wave ? FIG[wave] : CAN[fig.dataset.c], cap = fig.querySelector('figcaption'), html = cap.innerHTML;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', U.chart + cap.textContent);
  fig.prepend(svg); cap.innerHTML = `<span>${html}</span>`;
  // 小標題和說明分行
  const split = h => h.replace(/^<b>(.*?)<\/b>/, '<b>$1</b><br>');
  const base = split(html), turned = fig.dataset.flip ? split(fig.dataset.flip) : mirror(base); let flip = false; cap.firstChild.innerHTML = base;
  const draw = () => (wave ? drawWave : drawCandles)(svg, S, { flip });
  if ('flip' in fig.dataset) { const b = document.createElement('button'); b.className = 'flip'; b.textContent = U.flip; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { flip = !flip; b.setAttribute('aria-pressed', flip); cap.firstChild.innerHTML = flip ? turned : base; svg.setAttribute('aria-label', U.chart + cap.firstChild.textContent); link(cap.firstChild, new Set()); draw(); }; cap.append(b); }
  watch(svg, draw);
});

document.querySelectorAll('.fig[data-r]').forEach(fig => {
  const S = REAL[fig.dataset.r], cap = fig.querySelector('figcaption'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', cap.textContent);
  cap.innerHTML = `<span>${cap.innerHTML}<small>${U.real(S.s, S.tf, S.date)}</small></span>`; fig.prepend(svg);
  watch(svg, () => drawReal(svg, S));
});

// 流程、週期這類不是走勢的圖，資料在 pics.js
document.querySelectorAll('.fig[data-p]').forEach(fig => {
  const cap = fig.querySelector('figcaption'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', fig.querySelector('h3')?.textContent || cap.textContent); fig.prepend(svg);
  watch(svg, () => drawPic(svg, PIC[fig.dataset.p]));
});

/* ---------- 開頭：流程圖與實例 ---------- */
watch($('heroSvg'), () => drawPic($('heroSvg'), PIC.start));
// 每一步：畫到第幾根，再加上哪些標記
const LN = { hi: [85579, 38, 55, '目標價', 1], go: [84372, 45, 55, '這條線'], no: [83905, 45, 55, '認錯價', 1] }, DEMO = [
  [29], [38, [], [[38, 85579, '衝出去']]], [45, [], [[45, 83905, '守住了', true]]], [46, [LN.go], [[46, 84426, '越過了']]], [46, [LN.go, LN.no, LN.hi], [[46, 84426, '買']]], [55, [LN.go, LN.no, LN.hi], [[46, 84426, '買'], [52, 85579, '賣']]] ];
let step = 0;
const demo = () => { const [upto, line = [], mark = []] = DEMO[step], end = step === DEMO.length - 1;
  drawReal($('dSvg'), { ...REAL.demo, steady: 1, pad: '認錯價', box: [[6, 29, 83943, 82544, '一直來回']], line, mark }, { upto });
  $('dText').textContent = X.demo[step]; $('dNo').textContent = `${step + 1} / ${DEMO.length}`; $('dBack').disabled = step === 0; $('dNext').textContent = end ? U.replay : U.step; };
$('dNext').onclick = () => { step = (step + 1) % DEMO.length; demo(); };
$('dBack').onclick = () => { step = Math.max(0, step - 1); demo(); };
$('dSrc').textContent = U.real('BTC', '1h', REAL.demo.date); watch($('dSvg'), demo);
$('pairs').append(...X.named.map(([a, t]) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = a; li.append(s, word(X.gl.find(g => g[0] === t), t.split('／')[0], 'chip')); return li; }));

/* ---------- 背馳滑桿 ---------- */
const bc = () => { const L = +$('bcR').value, low = 250 - L;
  drawWave($('bcSvg'), { p: [300,200,250,low,low + 22], hot: [[0,1],[2,3]], line: [{ v: 200, a: 1, b: 4, t: '前低', m: 1 }], seg: [{ i: 0, j: 1, t: '100' }, { i: 2, j: 3, t: String(L) }], mark: [] });
  $('bcSay').textContent = U.bc[low >= 200 ? 0 : L < 80 ? 1 : L <= 105 ? 2 : 3]; };
$('bcR').oninput = bc; watch($('bcSvg'), bc);

/* ---------- 計算器 ---------- */
const num = v => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 4 }) : '—';
const fields = (box, defs, key, fn) => { const s = store.get(key, {});
  $(box).innerHTML = defs.map(d => `<div><label for="${d[0]}">${d[1]}</label><input id="${d[0]}" type="number" inputmode="decimal" step="any" value="${d[2]}"></div>`).join('');
  defs.forEach(d => { if (s[d[0]] != null) $(d[0]).value = s[d[0]]; });
  $(box).oninput = () => { store.set(key, Object.fromEntries(defs.map(d => [d[0], $(d[0]).value]))); fn(); }; fn(); };
const val = id => parseFloat($(id).value), out = (id, a) => $(id).innerHTML = a.map(r => `<div>${r[0]}<b>${r[1]}</b></div>`).join('');
fields('calcIn', [['g1',200],['d1',140],['g2',210],['d2',140],['g3',210],['d3',150],['pb',206]].map((d, i) => [d[0], U.zs[i], d[1]]), 'zs', () => {
  const g = ['g1','g2','g3'].map(val), d = ['d1','d2','d3'].map(val), pb = val('pb'), ok = [...g, ...d].every(Number.isFinite);
  const zg = Math.min(...g), zd = Math.max(...d), say = t => $('calcSay').textContent = t;
  out('calcOut', ok ? [['ZG', num(zg)],['ZD', num(zd)],[U.mid, num((zg + zd) / 2)],['GG', num(Math.max(...g))],['DD', num(Math.min(...d))]] : []);
  if (!ok) return say(U.zsay[0]);
  if (g.some((h, i) => h <= d[i])) return say(U.zsay[1]);
  if (zg <= zd) return say(U.zsay[2]);
  if (!Number.isFinite(pb)) return say(U.zsay[3]);
  say(U.zpb(num(pb), num(zg), num(zd), pb > zg ? 1 : pb >= zd ? 0 : -1));
});
// 淨 R：扣掉來回手續費後，目標距離是止損距離的幾倍
fields('rrIn', [['en',236],['sl',209],['tp',300],['rl',''],['fe',0.03],['ac','']].map((d, i) => [d[0], U.rr[i], d[1]]), 'rr', () => {
  const p = val('en'), s = val('sl'), t = val('tp'), rl = val('rl'), f = val('fe') / 100, ac = val('ac'), say = x => $('rrSay').textContent = x, S = U.rsay; out('rrOut', []);
  if (![p, s, t, f].every(Number.isFinite) || f < 0) return say(S[0]);
  if (p <= 0 || p === s || (p > s) !== (t > p) || t === p) return say(S[1]);
  const long = t > p, d = Math.abs(p - s), R = Math.abs(t - p) / d, c = 2 * f * p / d, net = (R - c) / (1 + c), pass = (t + s) / (long ? 2 + 4 * f : 2 - 4 * f), has = Number.isFinite(rl);
  const beyond = (a, b) => long ? a >= b : a <= b; // a 還在 b 的有利那一側
  out('rrOut', [[U.rout[0], long ? U.rout[1] : U.rout[2]],[U.rout[3], R.toFixed(2)],[U.rout[4], net.toFixed(2)],[U.rout[5], num(pass)], ...(ac > 0 ? [[U.rout[6], num(ac * .01 / (d + 2 * f * p))]] : [])]);
  if (has && !beyond(p, rl)) return say(S[2]);
  if (net > 1) return say(S[net >= 2 ? 4 : 3]);
  say(!has ? S[5](num(pass)) : beyond(pass, rl) ? S[6](num(pass)) : S[7](num(pass)));
});

// 方向：比較兩根已收盤的大 K 線
fields('bsIn', [['bh1',120],['bl1',100],['bh2',124],['bl2',108],['bc2',116]].map((d, i) => [d[0], U.bs[i], d[1]]), 'bias', () => {
  const [h1, l1, h2, l2, c2] = ['bh1','bl1','bh2','bl2','bc2'].map(val), say = n => $('bsSay').textContent = U.bsay[n]; out('bsOut', []);
  if (![h1, l1, h2, l2, c2].every(Number.isFinite)) return say(0);
  if (h1 <= l1 || h2 <= l2 || c2 > h2 || c2 < l2) return say(1);
  const up = h2 > h1, dn = l2 < l1, k = c2 === h1 || c2 === l1 ? 8 : c2 > h1 ? 5 : c2 < l1 ? 6 : up && dn ? 2 : up ? 3 : dn ? 4 : 7;
  const bull = k === 4 || k === 5, bear = k === 3 || k === 6;
  out('bsOut', [[U.bout[0], bull ? U.bout[1] : bear ? U.bout[2] : U.bout[3]], ...(bull || bear ? [[U.bout[4], num(bull ? h2 : l2)]] : [])]);
  say(k);
});

/* ---------- 兩派合起來看 ---------- */
const ag = [0, 0];
const agree = () => { ['agA', 'agB'].forEach((id, n) => { $(id).innerHTML = U.lean.map((t, i) => `<button aria-pressed="${ag[n] === i}" data-i="${i}">${t}</button>`).join(''); });
  const [a, b] = ag; $('agSay').textContent = U.agree[a === b ? a : a === 2 || b === 2 ? 3 : 4]; };
['agA', 'agB'].forEach((id, n) => $(id).onclick = e => { const b = e.target.closest('button'); if (b) { ag[n] = +b.dataset.i; agree(); $(id).children[ag[n]].focus(); } });
agree();

/* ---------- 進場檢查表 ---------- */
let ck = { r: 0, v: [], ...store.get('flow', {}) };
const check = () => { const C = U.ck, n = C.steps.length, at = C.steps.findIndex((_, i) => !ck.v[i]);
  $('ckR').innerHTML = C.routes.map((r, i) => `<button aria-pressed="${ck.r === i}" data-r="${i}">${r}</button>`).join('');
  const yes = C.steps.filter((_, i) => ck.v[i]).length;
  $('ckL').innerHTML = `<div class="crumb"><span>${yes} / ${n}</span><i style="--p:${yes / n}"></i></div>` + C.steps.map((s, i) => `<label${i === at ? ' class="now"' : ''}><input type="checkbox" data-i="${i}"${ck.v[i] ? ' checked' : ''}><span>${Array.isArray(s) ? s[ck.r] : s}</span></label>`).join('');
  const skip = at >= 0 && ck.v.slice(at + 1).some(Boolean), w = at < 0 ? C.ok : C.wait[at];
  $('ckSay').textContent = (Array.isArray(w) ? w[ck.r] : w) + (skip ? C.skip : ''); store.set('flow', ck); };
$('ckR').onclick = e => { const b = e.target.closest('button'); if (b) { const r = +b.dataset.r; if (r !== ck.r) { ck.r = r; ck.v[1] = ck.v[2] = ck.v[4] = false; } check(); $('ckR').children[r].focus(); } };
$('ckL').onchange = e => { const i = +e.target.dataset.i; ck.v[i] = e.target.checked; check(); $('ckL').querySelectorAll('input')[i].focus(); };
$('ckX').onclick = () => { ck.v = []; check(); };
check();

/* ---------- 練習場 ---------- */
const PR = [
  { p: [95,64,74,62.5,72,56,69,60,76], cut: 7, box: [{a:1,b:4,hi:72,lo:64}], line: [{v:72,a:1,b:8,t:'72'},{v:64,a:1,b:8,t:'64'},{v:56,a:5,b:8,t:'56',m:1}], ok: 0 },
  { p: [40,80,62,78,64,98,84,112], cut: 6, box: [{a:1,b:4,hi:78,lo:64}], line: [{v:78,a:1,b:7,t:'ZG 78'}], ok: 1 },
  { p: [40,80,62,78,64,92,72,84,66,77,67], cut: 6, box: [{a:1,b:4,hi:78,lo:64}], line: [{v:78,a:1,b:10,t:'ZG 78'}], ok: 1 },
  { p: [100,78,88,56,66,44], cut: 3, hot: [[0,1],[2,3]], ok: 1 },
  { p: [110,72,90,74,88,58,68,61,87], cut: 7.36, box: [{a:1,b:7,hi:88,lo:74}], line: [{v:88,a:1,b:8,t:'ZG 88'},{v:74,a:1,b:8,t:'ZD 74'},{v:68,a:6,b:8,t:'68',m:1}], end: [7,70.4], ok: 1 },
  { p: [90,40,70,48,76,56,75,65.5,73,57,74], cut: 7, box: [{a:4,b:10,hi:75,lo:56}], line: [{v:65.5,a:4,b:10,t:'中軸',m:1}], mark: [{i:1,t:'一買'},{i:3,t:'二買'}], ok: 1 },
  { p: [90,40,70,48,76,56,75,55,80], cut: 7, box: [{a:4,b:7,hi:75,lo:56}], line: [{v:75,a:4,b:8,t:'75'},{v:56,a:4,b:8,t:'56'}], mark: [{i:1,t:'一買'},{i:3,t:'二買'}], ok: 1 },
  { p: [100,74,84,46,66,58,70,38], cut: 6, hot: [[0,1],[2,3]], line: [{v:46,a:3,b:7,t:'前低 46',m:1}], ok: 0 },
  { p: [60,90,70,100,78,104,84,70], cut: 5, line: [{v:100,a:3,b:7,t:'100'}], end: [5,98], ok: 1 },
  { p: [120,205,165,200,170,300,222,234,210,330], cut: 8, box: [{a:1,b:4,hi:200,lo:170}], line: [{v:300,a:5,b:9,t:'300',m:1},{v:234,a:7,b:9,t:'234'},{v:200,a:4,b:9,t:'ZG 200'}], end: [8,238], ok: 0 },
  { p: [100,60,84,68,92,70,80], cut: 3, ok: 1 },
  { p: [120,205,165,200,170,280,222,330], cut: 6, box: [{a:1,b:4,hi:200,lo:170}], line: [{v:200,a:4,b:7,t:'ZG 200'},{v:280,a:5,b:7,t:'280',m:1}], ok: 1 },
  { p: [60,200,120,196,136,198,152,240], cut: 6, line: [{v:200,a:1,b:7,t:'200'},{v:152,a:6,b:7,t:'152',m:1}], end: [6,208], ok: 0 },
  { p: [60,150,110,172,130,196,150,120], cut: 6, ok: 1 },
  { p: [92,110,100,109.5,101,109.6,103], cut: 5, line: [{v:110,a:1,b:6,t:'110',m:1},{v:104.9,a:4,b:6,t:'104.9',m:1},{v:99.9,a:4,b:6,t:'99.9',m:1}], ok: 1 },
  { p: [300,215,262,220,258,180,208,196,266], cut: 7, box: [{a:1,b:4,hi:258,lo:220}], line: [{v:258,a:4,b:8,t:'258'},{v:220,a:4,b:8,t:'220'},{v:196,a:7,b:8,t:'196',m:1}], end: [7,224], ok: 2 },
  { r: 'q1', ok: 1 }, { r: 'q2', ok: 1 }, { r: 'q3', ok: 1 }, { r: 'q4', ok: 1 }, { r: 'q5', ok: 0 }, { r: 'q6', ok: 1 },
];
PR.forEach((s, i) => { const [info, t, opts, why] = X.pr[i]; s.info = info; s.q = [t, opts, s.ok, why]; });
let pi = 0; const ans = {};
const prac = () => { const s = PR[pi], a = ans[pi];
  if (s.r) drawReal($('pSvg'), REAL[s.r], a == null ? { upto: REAL[s.r].cut } : {});
  else if (a == null && s.end) { const k = s.end[0]; drawWave($('pSvg'), { ...s, p: [...s.p.slice(0, k + 1), s.end[1]] , line: s.line }, {}); }
  else drawWave($('pSvg'), s, { upto: a == null ? s.cut : s.p.length - 1 }); };
const showP = () => { const s = PR[pi], a = ans[pi];
  $('pInfo').textContent = s.info; $('pQ').textContent = U.q(pi + 1, s.q[0]); $('pWhy').textContent = a ? a[1] : '';
  quiz($('pOpts'), s.q, (ok, t) => { const picked = [...$('pOpts').children].findIndex(b => b.classList.contains('no')); ans[pi] = [ok, t, picked < 0 ? s.q[2] : picked]; $('pWhy').textContent = t; score(); prac(); });
  if (a) [...$('pOpts').children].forEach((c, j) => { c.disabled = true; if (j === s.q[2]) c.classList.add('ok'); else if (j === a[2]) c.classList.add('no'); });
  $('pPrev').disabled = pi === 0; $('pNext').textContent = pi === PR.length - 1 ? U.again : U.nextq; score(); prac(); };
const score = () => { const v = Object.values(ans); $('pScore').textContent = U.score(PR.length, v.length, v.filter(x => x[0]).length); };
$('pPrev').onclick = () => { pi--; showP(); };
$('pNext').onclick = () => { if (pi === PR.length - 1) { pi = 0; Object.keys(ans).forEach(k => delete ans[k]); } else pi++; showP(); };
showP(); watch($('pSvg'), prac);

/* ---------- 術語 ---------- */
const GL = X.gl;
const gl = () => { const q = $('q').value.trim().toLowerCase(), r = GL.filter(g => (g[0] + g[2]).toLowerCase().includes(q)); $('gl').innerHTML = r.map(g => `<tr><td><a href="#${g[1]}">${g[0]}</a></td><td data-l="${U.mean}">${g[2]}</td></tr>`).join(''); $('none').hidden = r.length > 0; };
$('q').oninput = gl; gl();
document.querySelectorAll('table.stack').forEach(t => { const h = [...t.querySelectorAll('th')].map(x => x.textContent); t.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((c, i) => c.dataset.l = h[i])); });

/* ---------- 標出名詞 ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => { // 等圖畫好，才讀得到圖上的字
  FLOW.map($).forEach(sec => { if (['practice', 'terms', 'demo', 'examples', 'named', 'map', 'basic', 'words'].includes(sec.id)) return;
    const used = usedIn(sec);
    sec.querySelectorAll('.what dd').forEach(d => link(d, used));
    sec.querySelectorAll('.fig,.tool').forEach(f => { const tool = f.matches('.tool'), cap = tool ? null : f.querySelector('figcaption span') || f.querySelector('figcaption');
      if (cap) link(cap, used); else f.querySelectorAll('p:not([aria-live])').forEach(p => link(p, used));
      const c = chips(tool ? f.innerText : [...f.querySelectorAll('svg text')].map(t => t.textContent).join('\n'), used, tool ? U.inbox : U.inpic); if (c) f.append(c); }); });
}));

/* ---------- 目錄、閱讀位置 ---------- */
const menu = open => { $('toc').classList.toggle('open', open); $('menu').setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; if (open) $('toc').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };
$('menu').onclick = () => menu(!$('toc').classList.contains('open'));
$('toc').onclick = e => { if (e.target.closest('a')) menu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && $('toc').classList.contains('open')) { menu(false); $('menu').focus(); } });
// 上次讀到哪裡，下次從那裡繼續
const last = store.get('last', ''), seen = LIST.find(c => c[0] === last);
if (seen && last !== FLOW[0]) { $('start').href = '#' + last; $('start').textContent = U.go + seen[1]; }
const bar = document.createElement('i'); bar.className = 'read'; bar.setAttribute('aria-hidden', 'true'); document.querySelector('.top').append(bar);
let here = '', tick = 0;
const where = () => { tick = 0;
  bar.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
  let now = ''; for (const id of FLOW) { if ($(id).getBoundingClientRect().top > innerHeight * .4) break; now = id; }
  if (now === here) return; here = now;
  document.querySelectorAll('#toc a').forEach(a => a.dataset.id === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  if (now) store.set('last', now); };
addEventListener('scroll', () => { tick ||= requestAnimationFrame(where); }, { passive: true });
// 圖和題目是後來才放進去的，帶著 #段落 打開時要再對一次位置，直到使用者自己捲動
const jump = () => { const t = location.hash.length > 1 && $(location.hash.slice(1)); if (t) t.scrollIntoView(); };
let mine = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, () => { mine = true; }, { once: true, passive: true }));
const settle = new ResizeObserver(() => { if (!mine) jump(); });
if (location.hash.length > 1) { settle.observe(document.querySelector('main')); setTimeout(() => settle.disconnect(), 4000); }
document.title = X.title; document.querySelector('meta[name=description]').content = X.desc;
where();
}
