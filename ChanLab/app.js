{
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('chanlab-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('chanlab-' + k, JSON.stringify(v)); } catch {} } };

/* ---------- 課程目錄 ---------- */
const X = TEXT[LANG], U = X.ui;
const UNITS = X.units;
const LIST = UNITS.flatMap(u => u[2]);
const done = new Set(store.get('done', []));
$('units').innerHTML = UNITS.map(u => `<section class="unit"><div><h3>${u[0]}</h3><p>${u[1]}</p></div><ol>${u[2].map(c => `<li><a href="#${c[0]}" data-id="${c[0]}"><b>${c[1]}</b><span>${c[2]}</span></a></li>`).join('')}</ol></section>`).join('');
$('toc').innerHTML = UNITS.map(u => `<b>${u[0]}</b>` + u[2].map(c => `<a href="#${c[0]}" data-id="${c[0]}">${c[1]}</a>`).join('')).join('');
const paintDone = () => {
  document.querySelectorAll('[data-id]').forEach(a => { a.classList.toggle('done', done.has(a.dataset.id)); a.dataset.done = U.done; });
  const next = LIST.find(c => !done.has(c[0]));
  if (done.size && next) { $('start').href = '#' + next[0]; $('start').textContent = U.go + next[1]; }
};

/* ---------- 每章一題 ---------- */
// [題目, 選項, 正確答案索引, 解釋]
const ASK = X.ask;
function quiz(box, q, after) {
  const [t, opts, ok, why] = q;
  box.innerHTML = '';
  opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => {
    [...box.children].forEach((c, j) => { c.disabled = true; if (j === ok) c.classList.add('ok'); else if (j === i) c.classList.add('no'); });
    after(i === ok, (i === ok ? U.right : U.wrong) + why);
  }; box.append(b); });
}
LIST.forEach(([id], n) => {
  const sec = $(id);
  if (X.at[id]) sec.querySelector('h2').insertAdjacentHTML('afterend', `<p class="at"><a href="#system">${X.at[id]}</a></p>`);
  if (ASK[id]) {
    const d = document.createElement('div'); d.className = 'ask';
    d.innerHTML = `<h3>${U.think}</h3><p>${ASK[id][0]}</p><div class="opts"></div><p class="why" aria-live="polite"></p>`;
    quiz(d.querySelector('.opts'), ASK[id], (_, t) => d.querySelector('.why').textContent = t);
    sec.append(d);
  }
  if (id !== 'practice') { const p = LIST[n - 1], x = LIST[n + 1], nav = document.createElement('div'); nav.className = 'pn';
    nav.innerHTML = (p ? `<a class="btn alt" href="#${p[0]}">${U.prev}${p[1]}</a>` : '') + (x ? `<a class="btn" href="#${x[0]}" data-from="${id}">${U.next}${x[1]}</a>` : `<a class="btn" href="#home">${U.back}</a>`);
    sec.append(nav); }
});
document.addEventListener('click', e => { const a = e.target.closest('[data-from]'); if (a) { done.add(a.dataset.from); store.set('done', [...done]); paintDone(); } });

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
    b.onclick = () => { flip = !flip; b.setAttribute('aria-pressed', flip); cap.firstChild.innerHTML = flip ? turned : base; svg.setAttribute('aria-label', U.chart + cap.firstChild.textContent); draw(); }; cap.append(b); }
  watch(svg, draw);
});

document.querySelectorAll('.fig[data-r]').forEach(fig => {
  const S = REAL[fig.dataset.r], cap = fig.querySelector('figcaption'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', cap.textContent);
  cap.innerHTML = `<span><b>${U.real(S.s, S.tf, S.date)}</b><br>${cap.innerHTML}</span>`; fig.prepend(svg);
  watch(svg, () => drawReal(svg, S));
});

/* ---------- 首頁走勢 ---------- */
const TELL = [4,5,6,8,9,9,9].map((n, i) => [n, X.tell[i]]);
let step = TELL.length - 1;
const hero = () => { drawWave($('heroSvg'), FIG.hero, { upto: TELL[step][0] }); $('heroText').textContent = TELL[step][1]; $('heroBack').disabled = step === 0; $('heroNext').textContent = step === TELL.length - 1 ? U.replay : U.step; };
$('heroNext').onclick = () => { step = (step + 1) % TELL.length; hero(); };
$('heroBack').onclick = () => { step = Math.max(0, step - 1); hero(); };
watch($('heroSvg'), hero);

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
const check = () => { const C = U.ck, n = C.steps.length;
  $('ckR').innerHTML = C.routes.map((r, i) => `<button aria-pressed="${ck.r === i}" data-r="${i}">${r}</button>`).join('');
  $('ckL').innerHTML = C.steps.map((s, i) => `<label><input type="checkbox" data-i="${i}"${ck.v[i] ? ' checked' : ''}><span>${Array.isArray(s) ? s[ck.r] : s}</span></label>`).join('');
  const at = C.steps.findIndex((_, i) => !ck.v[i]), skip = at >= 0 && ck.v.slice(at + 1).some(Boolean), w = at < 0 ? C.ok : C.wait[at];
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

/* ---------- 切換章節 ---------- */
const menu = open => { $('toc').classList.toggle('open', open); $('menu').setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; };
$('menu').onclick = () => { if ($('shell').hidden) { $('shell').hidden = false; $('homeview').hidden = true; } menu(!$('toc').classList.contains('open')); if (!$('toc').classList.contains('open')) route(false); };
$('toc').onclick = e => { if (e.target.closest('a')) menu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); route(false); } });
function route(move = true) {
  const id = location.hash.slice(1), hit = LIST.find(c => c[0] === id);
  $('homeview').hidden = !!hit; $('shell').hidden = !hit;
  document.querySelectorAll('.ch').forEach(s => s.classList.toggle('on', !!hit && s.id === id));
  document.querySelectorAll('#toc a').forEach(a => a.dataset.id === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (move) { scrollTo(0, 0); requestAnimationFrame(() => scrollTo(0, 0)); if (hit) { const h = $(id).querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
addEventListener('hashchange', () => { menu(false); route(); });
/* ---------- 語言 ---------- */
document.title = X.title; document.querySelector('meta[name=description]').content = X.desc;
document.querySelectorAll('[data-lang]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.lang === LANG); b.onclick = () => {
  if (b.dataset.lang === LANG) return;
  store.set('lang', b.dataset.lang);
  const u = new URL(location); u.searchParams.set('lang', b.dataset.lang); history.replaceState(null, '', u); location.reload(); }; });
paintDone(); route();
}
