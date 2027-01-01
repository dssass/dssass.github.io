// 台南美食選擇器：每家店一頁（/tainanfood/<代號>）、每個分類一頁（/tainanfood/ramen…）和全部店家（/tainanfood/all）。
// 店家和分類都讀 tainanfood.html 裡的 restaurants、subCategoryData 和主分類選單，不用另外維護。
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { esc, clip, head, CLIENT, SITE } from './util.mjs';
import { art } from './art.mjs';

const BASE = '/tainanfood', FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap';
const FALLBACK = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&h=630&fit=crop&fm=jpg&q=80';
const plain = s => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();

/* ---- 讀資料 ---- */
function cut(html, from, to) {
  const a = html.indexOf(from), b = html.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`tainanfood.html 裡找不到「${from.trim()}」`);
  return html.slice(a + from.length, b + to.length - 1);
}
function read(root) {
  const html = readFileSync(`${root}/tainanfood.html`, 'utf8'), run = s => JSON.parse(JSON.stringify(vm.runInNewContext(`(${s})`)));
  const shops = run(cut(html, 'const restaurants = ', '];')), subs = run(cut(html, 'const subCategoryData = ', '};'));
  const mains = [...cut(html, 'id="mainCategorySelect"', '</select>').matchAll(/<option value="([^"]+)">([^<]+)</g)].map(m => [m[1], plain(m[2])]).filter(m => m[0] !== 'all');
  return { shops, subs, mains };
}

/* ---- 分類：午餐和晚餐底下的菜色合成一類，其他照選單的兩層 ---- */
function kinds({ subs, mains }) {
  const map = new Map(), put = (key, name, tag, rank) => { const k = map.get(key) || { key, name, tags: [], rank }; k.tags.push(tag); map.set(key, k); };
  for (const [main, name] of mains) {
    const meal = main === 'lunch' || main === 'dinner';
    if (main !== 'misc') put(main, name, main, { beef: 2, snack: 3, dessert: 3, cafe: 3, drink: 3, bar: 3, 'night-market': 3, brunch: 4, tourist: 6, 'late-night': 7, ncku: 8, lunch: 9, dinner: 9 }[main] || 5);
    for (const { val, text } of subs[main] || []) {
      const sub = plain(text);
      if (val === 'all' || val === 'others' || (meal && val === 'ncku')) continue;
      if (meal) put(val, sub, `${main}-${val}`, 1);
      else if (main === 'misc' || val === 'hungover') put(val, sub, val, 5);
      else put(`${main}-${val}`, `${name}・${sub}`, `${main}-${val}`, { ncku: 5.5, brunch: 3.5, tourist: 5.8, snack: 2.5, beef: 1.5 }[main] || 2.8);
    }
  }
  return [...map.values()];
}

// 標題裡的說法：「咖啡廳・深夜」寫成「咖啡廳（深夜）」；店家標題只用大類，成大的店直接寫街名
const nice = n => n.replace(/・(.+)$/, '（$1）');
const noun = k => k.key.startsWith('ncku') ? '成大' + (k.name.split('・')[1] || '').replace('專區', '') + '美食' : k.name.split('・')[0];

/* ---- 店名、地區、備註 ---- */
const AREA = /^(中西區|東區|南區|北區|安平區?|安南區?|永康區?|佳里區?|成大附近|成大周遭|南大周遭)(.*)$/;
function name(raw) {
  const full = plain(raw), m = full.match(/^(.+?)\s*[（(]([^（()）]+)[)）]$/);
  if (!m) return { full, big: full, small: '', area: '' };
  const a = m[2].match(AREA), area = a ? a[1].replace('周遭', '附近').replace(/^(安平|安南|永康|佳里)$/, '$1區') : '';
  return { full, big: m[1], small: a ? a[2] : m[2], area };
}
const HOURS = /\d{1,2}\s*[:：]\s*\d{2}|24\s*hr|公休|營業/i;
const strip = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// 只留連結和換行以外的文字，標籤一律重寫，資料裡少寫一個 </a> 也不會弄壞整頁
const tidy = h => h.split(/(<a\b[^>]*>[\s\S]*?<\/a>)/i).map(s => {
  const m = s.match(/^<a\b[^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*)<\/a>$/i);
  return m ? `<a href="${esc(m[1].replace(/&amp;/g, '&'))}" target="_blank" rel="noopener">${esc(strip(m[2]))}</a>` : esc(s.replace(/<[^>]+>/g, ''));
}).join('');
function info(raw) {
  const hours = [], notes = [];
  for (let l of raw.split(/<br\s*\/?>/i)) {
    const cut = l.match(/^\s*([^\d<]{1,12}?)\s\/\s(.+)$/);           // 「國華街 / 每日 09:45–19:00」拆成兩行
    for (const s of cut ? [cut[1], cut[2]] : [l]) if (strip(s)) (HOURS.test(strip(s)) ? hours : notes).push(s.trim());
  }
  return { hours: hours.map(h => tidy(h.replace(/^營業時間\s*[:：]\s*/, ''))), notes: notes.map(tidy) };
}

/* ---- 插圖：菜色明確的看分類，其他先看店名寫了什麼，再看分類 ---- */
const BY_NAME = [[/咖啡|珈琲|coffee/i, 'coffee'], [/牛肉湯|溫體牛/, 'beef'], [/牛肉火鍋|火鍋|鍋物|麻辣鍋/, 'hotpot'], [/冰室|冰店|冰品|冰鄉|冰菓|冰ㄉ|豆花|豆腐冰|綿綿冰|雪花冰|圓仔/, 'ice'], [/關東煮|麻辣燙/, 'oden'], [/滷味|魯味|香腸熟肉/, 'luwei'], [/披薩|比薩|pizza/i, 'pizza'], [/漢堡|burger|熱狗/i, 'burger'],
  [/蛋餅|豆漿|早點/, 'eggroll'], [/吐司|土司/, 'toast'], [/鍋貼|餃|小籠/, 'dumpling'], [/魚皮|魚湯|魚羹|虱目魚/, 'fish'], [/羊肉|當歸|麻油雞|鴨血|豬腳/, 'stew'], [/丼|壽司|生魚片/, 'donburi'], [/拉麵/, 'ramen'], [/麵|冬粉/, 'noodle'], [/米粿|碗粿|肉圓/, 'ball'], [/飯|便當|米糕/, 'rice'], [/鮮果|果汁/, 'juice'], [/串燒|鳥燒|燒烤/, 'skewer']];
const BY_KIND = { beef: 'beef', 'beef-hotpot': 'hotpot', 'taiwanese-rice': 'rice', 'taiwanese-noodle': 'noodle', fish: 'fish', american: 'burger', pasta: 'pasta', 'sashimi-donburi': 'donburi', ramen: 'ramen', hotpot: 'hotpot', hongkong: 'steamer', 'pork-cutlet': 'cutlet', thai: 'thai', curry: 'curry', 'winter-food': 'stew', luwei: 'luwei', drypot: 'wok', izakaya: 'skewer',
  snack: 'ball', 'snack-minced-pork-rice': 'rice', 'snack-rice-cake': 'rice', dessert: 'cake', cafe: 'coffee', 'cafe-cat': 'cat', drink: 'drink', bar: 'bar', hungover: 'fish', 'night-market': 'market', brunch: 'brunch', 'brunch-traditional': 'eggroll', 'mid-price': 'dome', 'high-end': 'dome', 'group-meal': 'feast', tourist: 'market', 'late-night': 'night', lunch: 'rice', dinner: 'noodle', ncku: 'rice' };
const kindArt = key => BY_KIND[key] || BY_KIND[key.split('-')[0]] || 'rice';
const BY_DISH = ['ramen', 'curry', 'pork-cutlet', 'thai', 'pasta', 'sashimi-donburi', 'hongkong', 'izakaya', 'drypot', 'hotpot', 'luwei'];
const shopArt = s => BY_DISH.includes(s.main.key) ? kindArt(s.main.key) : BY_NAME.find(([re]) => re.test(s.full))?.[1] || kindArt(s.main.key);

/* ---- 樣式：沿用台南美食選擇器的顏色、圓角和陰影 ---- */
const SANS = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
const CSS = `:root{color-scheme:light;--c:#D4A373;--d:#8b5e3c;--cream:#FDF4E3;--bg:#FEFBF6;--ink:#4A4A4A;--shadow:0 8px 25px rgba(0,0,0,.08)}
*{margin:0;padding:0;box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%}
body{font:16px/1.7 ${SANS};background:var(--bg);color:var(--ink);overflow-x:clip}
a{color:inherit}button{font:inherit;cursor:pointer}
:focus-visible{outline:3px solid var(--d);outline-offset:3px;border-radius:12px}
.main-header{position:sticky;top:0;z-index:5;padding:14px 16px;text-align:center;background:rgba(254,251,246,.88);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);border-bottom:1px solid rgba(212,163,115,.2)}
.main-header a{color:#b5834f;font-size:22px;font-weight:900;text-decoration:none;letter-spacing:1px}
.wrap{max-width:1080px;margin:0 auto;padding:14px 16px 0}
.crumbs{display:flex;flex-wrap:wrap;gap:0 8px;margin-bottom:8px;font-size:14px;color:#8a7b6c}
.crumbs a{display:inline-block;padding:8px 0;text-decoration:none}.crumbs span{padding:8px 0;color:#c9b8a4}
.hero{background:var(--cream);border-radius:20px;box-shadow:var(--shadow);padding:14px 20px 24px;text-align:center}
.hero svg{display:block;width:min(290px,80%);height:auto;margin:0 auto -4px}
h1{color:var(--d);font-weight:900;font-size:clamp(30px,8.6vw,44px);line-height:1.22;text-wrap:balance;overflow-wrap:anywhere}
h1 small{display:block;margin-top:4px;font-size:16px;font-weight:500;color:#9a7b5c}
.hero p{margin-top:8px;color:#7d6c5b}
.hero .tags{margin-top:14px}
.tags{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.tags a,.tags b{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:18px;background:#fff;color:#a06d3c;font-size:14px;font-weight:500;text-decoration:none}
.tags b{background:var(--d);color:#fff}
.act{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;margin-top:20px}
.act a,.act button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:0 10px;border:0;border-radius:27px;background:var(--d);color:#fff;font-size:17px;font-weight:700;text-decoration:none}
.act button{background:#fff;color:var(--d);box-shadow:inset 0 0 0 2px rgba(212,163,115,.55)}
.act svg{width:20px;height:20px;margin:0;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.msg{min-height:0;font-size:14px;overflow-wrap:anywhere}.msg:empty{display:none}
.facts{display:grid;gap:14px;margin-top:16px}
.card{background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:20px;box-shadow:var(--shadow);padding:20px 22px}
.card h2{display:flex;align-items:center;gap:9px;color:#a06d3c;font-size:17px;font-weight:700;margin-bottom:6px}
.card h2 svg{width:21px;height:21px;fill:none;stroke:var(--c);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.card p{font-size:18px;line-height:1.65;font-weight:500}.card p a{color:#a06d3c;text-underline-offset:3px}
.card .soft{margin-top:8px;font-size:14px;font-weight:400;color:#857668}
.sec{margin-top:38px}.sec>h2{color:#a06d3c;font-size:22px;font-weight:700;line-height:1.3;margin-bottom:14px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;list-style:none}
.grid a{display:flex;flex-direction:column;height:100%;padding:14px 15px 16px;background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:20px;box-shadow:var(--shadow);text-decoration:none;transition:transform .3s,box-shadow .3s}
.grid svg{width:84px;height:63px;margin:-2px 0 6px -8px}
.grid b{font-size:16.500px;font-weight:700;line-height:1.4;color:#4f4339;overflow-wrap:anywhere}
.grid i{font-style:normal;font-size:13.500px;color:#b5834f}
.grid span{margin-top:6px;font-size:13.500px;line-height:1.5;color:#77695c;overflow-wrap:anywhere}
.all{display:inline-flex;align-items:center;min-height:48px;margin-top:16px;padding:0 24px;border-radius:24px;background:var(--cream);color:var(--d);font-weight:700;text-decoration:none}
.names{display:flex;flex-wrap:wrap;gap:9px;list-style:none}
.names a{display:inline-flex;align-items:center;min-height:42px;padding:6px 15px;border-radius:21px;background:#fff;box-shadow:0 2px 9px rgba(0,0,0,.06);font-size:15px;line-height:1.35;text-decoration:none}
.sec>h2 a{text-decoration:none}.sec>h2 small{font-size:15px;font-weight:500;color:#9a8b7c}
.footer{margin-top:48px;padding:26px 16px calc(28px + env(safe-area-inset-bottom,0px));text-align:center;font-size:14px;color:#857668;background:var(--cream);border-top:1px solid rgba(212,163,115,.2)}
.footer a{display:inline-block;padding:8px 10px;color:#a06d3c;font-weight:500}
@media(min-width:760px){
  .wrap{padding:18px 32px 0}
  .shop .hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:center;gap:20px;padding:26px 40px;text-align:left}
  .shop .hero svg{width:100%}.shop .tags{justify-content:flex-start}.shop .act svg{width:20px}
  .facts{grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin-top:22px}
  .grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.grid a{padding:18px 20px 20px}
  .list .hero{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:26px;padding:16px 36px;text-align:left}.list .hero svg{width:210px}.list .tags{justify-content:flex-start}
}
@media(hover:hover){.grid a:hover{transform:translateY(-5px);box-shadow:0 15px 35px rgba(0,0,0,.1)}.names a:hover,.tags a:hover{color:var(--d);background:#fff8ee}.act a:hover{background:#77492a}.all:hover{background:#F5E5D5}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;

const IMG_CSS = `*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:#FDF4E3;color:#8b5e3c;font-family:${SANS}}
.o{position:absolute;right:-150px;top:-60px;width:760px;height:760px;border-radius:50%;background:#F6E2C4}
svg{position:absolute;right:26px;top:104px;width:540px;height:405px}
.k{position:absolute;left:64px;top:62px;display:flex;gap:12px;font-weight:700;font-size:30px;line-height:1}
.k b{padding:14px 24px 16px;border-radius:32px;background:#8b5e3c;color:#fff;font-weight:700}.k b+b{background:#fff;color:#a06d3c}
.n{position:absolute;left:64px;top:150px;width:570px;height:346px;display:flex;flex-direction:column;justify-content:center}
h1{font-weight:900;line-height:1.2;text-wrap:balance;overflow-wrap:anywhere}
.s{margin-top:16px;color:#7d6c5b;font-weight:700;font-size:29px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.w{position:absolute;left:64px;bottom:52px;font-weight:900;font-size:28px;color:#b5834f}.w span{margin-left:18px;font-weight:700;color:#a98e73}`;
const picture = (key, chips, title, sub) => ({ css: IMG_CSS, fonts: FONTS, html: `<div class="o"></div>${art(key)}<p class="k">${chips.filter(Boolean).map(c => `<b>${esc(c)}</b>`).join('')}</p><div class="n"><h1 data-fit="40,92,${sub ? 226 : 330}">${esc(title)}</h1>${sub ? `<p class="s">${esc(sub)}</p>` : ''}</div><p class="w">台南美食選擇器<span>dssass.com</span></p>` });

const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500s7-6.200 7-11.500a7 7 0 0 0-14 0c0 5.300 7 11.500 7 11.500z"/><circle cx="12" cy="10" r="2.500"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M7.500 7.500L12 3l4.500 4.500M5 12.500V19a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-6.500"/></svg>';
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.300l3.500 2"/></svg>';
const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4a2 2 0 0 1 3 0l.5.500a2 2 0 0 1 0 3L8.500 19z"/></svg>';

const page = (cls, h, body, script = '') => `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
${h}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${esc(FONTS)}" rel="stylesheet">
<style>
${CSS}
</style>
</head>
<body class="${cls}">
<header class="main-header"><a href="${BASE}">台南美食選擇器</a></header>
<div class="wrap">
${body}
</div>
<footer class="footer"><p>時間和備註是整理清單時記下的，出發前先看一下地圖上的最新資訊。</p><p><a href="${BASE}">回選擇器</a><a href="${BASE}/all">全部店家</a><a href="/">DSSASS 首頁</a></p></footer>${script}
</body>
</html>
`;

export function food(root) {
  const data = read(root), all = kinds(data), codes = new Set(all.map(k => k.key).concat('all', 'og', 'index'));
  const code = s => parseInt(createHash('sha1').update(s).digest('hex').slice(0, 10), 16).toString(36).slice(-6).padStart(6, '0');
  const links = new Map();
  for (const r of data.shops) links.set(r.link, (links.get(r.link) || 0) + 1);
  const shops = data.shops.map(r => {
    if (!r.name || !r.link || !Array.isArray(r.tags)) throw new Error(`tainanfood.html：有一家店少了 name、link 或 tags：${JSON.stringify(r).slice(0, 120)}`);
    if (!/^https?:\/\//.test(r.link)) throw new Error(`tainanfood.html：「${r.name}」的 link 不是網址`);
    const n = name(r.name), i = info(r.info || ''), mine = all.filter(k => k.tags.some(t => r.tags.includes(t))).sort((a, b) => a.rank - b.rank);
    // 網址代號由地圖連結算出來，所以改店名、時間、分類或順序都不會換網址。兩家店共用同一個連結時，再加上店名分開。
    // 要換地圖連結又想留住舊網址，就在那家店加 id: '原本的代號'
    const id = r.id || code(r.link + (links.get(r.link) > 1 ? n.full : ''));
    if (!/^[a-z0-9-]+$/.test(id) || codes.has(id)) throw new Error(`tainanfood.html：「${r.name}」的網址代號「${id}」重複或不能用`);
    codes.add(id);
    const s = { ...n, ...i, id, link: r.link, kinds: mine, main: mine[0] || { key: 'other', name: '其他', rank: 99 }, path: `${BASE}/${id}` };
    if (!s.area && /佳里區/.test(r.info)) s.area = '佳里區';
    s.art = shopArt(s); s.brief = strip([...s.notes, ...s.hours][0] || '');
    return s;
  });
  const lists = all.map(k => ({ ...k, path: `${BASE}/${k.key}`, shops: shops.filter(s => s.kinds.includes(k)) })).filter(k => k.shops.length > 1);
  const listOf = new Map(lists.map(l => [l.key, l]));
  const card = s => `<li><a href="${s.path}">${art(s.art)}<b>${esc(s.big)}</b>${s.area || s.small ? `<i>${esc([s.area, s.small].filter(Boolean).join('，'))}</i>` : ''}${s.brief ? `<span>${esc(clip(strip(s.hours[0] || s.notes[0]), 46))}</span>` : ''}</a></li>`;
  const after = (list, s, n) => { const i = list.indexOf(s); return list.slice(i + 1).concat(list.slice(0, i)).slice(0, n); };

  const shopPages = shops.map(s => {
    const mainList = listOf.get(s.main.key) || s.kinds.map(k => listOf.get(k.key)).find(Boolean), same = mainList ? after(mainList.shops, s, 6) : [];
    const near = s.area ? after(shops.filter(o => o.area === s.area), s, 50).filter(o => !same.includes(o)).slice(0, 6) : [];
    const text = [...s.notes, ...s.hours].map(strip).join('，'), where = s.area || '台南', ig = /instagram\.com|facebook\.com/.test(s.link);
    const crumbs = [['台南美食選擇器', BASE], ...(mainList ? [[mainList.name, mainList.path]] : []), [s.big, s.path]];
    const img = picture(s.art, [s.main.name, s.area], s.big, strip(s.hours[0] || s.notes[0] || '').replace(/&amp;/g, '&'));
    return {
      path: s.path, file: `tainanfood/${s.id}.html`, fallback: FALLBACK, img: { ...img, file: `tainanfood/og/${s.id}.jpg` },
      html: og => page('shop', head({ title: `${s.big}｜台南${s.main.key.startsWith('ncku') ? '' : s.area}${noun(s.main)}，${s.hours.length ? '營業時間和地圖' : '地圖和同類的店'}`, desc: clip(`${s.full}：${text || s.main.name}。收在台南美食選擇器的「${s.main.name}」，附 Google 地圖和同類的店。`, 150), path: s.path, img: og, alt: `${s.big}，台南美食選擇器`, color: '#FDF4E3', crumbs }),
`<nav class="crumbs" aria-label="位置"><a href="${BASE}/all">全部店家</a>${mainList ? `<span>›</span><a href="${mainList.path}">${esc(mainList.name)}</a>` : ''}</nav>
<main>
<section class="hero">${art(s.art)}<div>
  <h1>${esc(s.big)}${s.small ? `<small>${esc(s.small)}</small>` : ''}</h1>
  <p class="tags">${s.area ? `<b>${s.area}</b>` : ''}${s.kinds.filter(k => listOf.has(k.key)).slice(0, 6).map(k => `<a href="${BASE}/${k.key}">${esc(k.name)}</a>`).join('')}</p>
  <div class="act"><a href="${esc(s.link)}" target="_blank" rel="noopener">${PIN}${ig ? '開店家社群' : 'Google 地圖'}</a><button type="button" id="share" data-name="${esc(s.big)}">${SHARE}分享</button></div>
  <p class="msg" id="msg" role="status"></p>
</div></section>
<section class="facts">
${s.hours.length ? `<div class="card"><h2>${CLOCK}營業時間</h2>${s.hours.map(h => `<p>${h}</p>`).join('')}</div>` : ''}
${s.notes.length ? `<div class="card"><h2>${PEN}筆記</h2>${s.notes.map(h => `<p>${h}</p>`).join('')}</div>` : ''}
</section>
</main>
${same.length ? `<section class="sec"><h2>${/^(ncku|tourist)/.test(mainList.key) ? '也在' : '同樣是'}${esc(nice(mainList.name))}</h2><ul class="grid">${same.map(card).join('')}</ul>${mainList.shops.length > 7 ? `<a class="all" href="${mainList.path}">看全部 ${mainList.shops.length} 家</a>` : ''}</section>` : ''}
${near.length ? `<section class="sec"><h2>也在${s.area}</h2><ul class="grid">${near.map(card).join('')}</ul></section>` : ''}`, `
<script>
{
${CLIENT}
}
</script>`) };
  });

  const chips = now => `<p class="tags">${lists.filter(l => l.key !== now && !l.name.includes('・')).map(l => `<a href="${l.path}">${esc(l.name)}</a>`).join('')}</p>`;
  const itemList = list => ({ '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.big, url: SITE + s.path })) });
  const listPages = lists.map(l => ({
    path: l.path, file: `tainanfood/${l.key}.html`, fallback: FALLBACK,
    img: { ...picture(kindArt(l.key), [`${l.shops.length} 家`], `台南${nice(l.name)}`, l.shops.slice(0, 5).map(s => s.big).join('、')), file: `tainanfood/og/${l.key}.jpg` },
    html: og => page('list', head({ title: `台南${nice(l.name)} ${l.shops.length} 家｜營業時間和地圖`, desc: clip(`台南${nice(l.name)}整理了 ${l.shops.length} 家：${l.shops.map(s => s.big).join('、')}。`, 150), path: l.path, img: og, alt: `台南${l.name}，台南美食選擇器`, color: '#FDF4E3', crumbs: [['台南美食選擇器', BASE], [l.name, l.path]], extra: [itemList(l.shops)] }),
`<nav class="crumbs" aria-label="位置"><a href="${BASE}/all">全部店家</a></nav>
<main><section class="hero">${art(kindArt(l.key))}<div><h1>台南${esc(nice(l.name))}</h1><p>${l.shops.length} 家，點店名看時間和地圖。</p></div></section>
<section class="sec"><ul class="grid">${l.shops.map(card).join('\n')}</ul></section></main>
<section class="sec"><h2>換個分類</h2>${chips(l.key)}</section>`) }));

  const groups = lists.map(l => [l, shops.filter(s => (listOf.get(s.main.key) || s.kinds.map(k => listOf.get(k.key)).find(Boolean)) === l)]).filter(g => g[1].length);
  const left = shops.filter(s => !groups.some(g => g[1].includes(s)));
  const allPage = {
    path: `${BASE}/all`, file: 'tainanfood/all.html', fallback: FALLBACK,
    img: { ...picture('feast', [`${shops.length} 家`], '台南美食全部店家', '牛肉湯、小吃、咖啡廳、宵夜，照分類排好'), file: 'tainanfood/og/all.jpg' },
    html: og => page('list', head({ title: `台南美食 ${shops.length} 家全部店家｜照分類看`, desc: clip(`台南美食 ${shops.length} 家，照${data.mains.filter(m => listOf.has(m[0])).map(m => m[1]).join('、')}排好，每家都有營業時間和地圖。`, 150), path: `${BASE}/all`, img: og, alt: '台南美食全部店家', color: '#FDF4E3', crumbs: [['台南美食選擇器', BASE], ['全部店家', `${BASE}/all`]] }),
`<nav class="crumbs" aria-label="位置"><a href="${BASE}">台南美食選擇器</a></nav>
<main><section class="hero">${art('feast')}<div><h1>全部 ${shops.length} 家</h1>${chips()}</div></section>
${groups.map(([l, list]) => `<section class="sec"><h2><a href="${l.path}">${esc(l.name)}</a></h2><ul class="names">${list.map(s => `<li><a href="${s.path}">${esc(s.big)}</a></li>`).join('')}</ul></section>`).join('\n')}
${left.length ? `<section class="sec"><h2>其他</h2><ul class="names">${left.map(s => `<li><a href="${s.path}">${esc(s.big)}</a></li>`).join('')}</ul></section>` : ''}</main>`) };
  return [allPage, ...listPages, ...shopPages];
}
