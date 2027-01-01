// 複製文販賣機：每一罐一頁（/CopyPasta/<id>），外加一頁總表（/CopyPasta/list）。
// 內容讀 CopyPasta/texts.js，罐子的畫法讀 CopyPasta/index.html 裡「畫飲料」那一段，兩邊永遠一樣。
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { esc, clip, head, CLIENT } from './util.mjs';

const DCARD = ['Dcard 複製文圖書館', 'https://www.dcard.tw/@jandp'];
const CATS = { eat: '吃的', fight: '吵架', love: '感情', work: '上班上課', money: '投資', junk: '幹話' };
const FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&family=Chiron+GoRound+TC:wght@900&display=swap';
const RESERVED = ['index', 'list', 'texts', 'og'];

function read(root) {
  const box = { window: {} };
  vm.runInNewContext(readFileSync(`${root}/CopyPasta/texts.js`, 'utf8'), box);
  const html = readFileSync(`${root}/CopyPasta/index.html`, 'utf8');
  const a = html.indexOf('/* ---- 畫飲料 ---- */'), b = html.indexOf('/* ---- 狀態 ---- */');
  if (a < 0 || b < a) throw new Error('CopyPasta/index.html 裡找不到「畫飲料」到「狀態」那一段，罐子畫不出來');
  const cans = JSON.parse(JSON.stringify(box.window.COPYPASTA)), seen = new Set();
  for (const k of cans) {
    if (!/^[a-z0-9-]+$/i.test(k.id || '') || RESERVED.includes(k.id)) throw new Error(`texts.js：id「${k.id}」不能用，請用英文、數字或 -`);
    if (seen.has(k.id)) throw new Error(`texts.js：id「${k.id}」重複了`);
    if (!k.see || !k.text) throw new Error(`texts.js：「${k.id}」少了 see 或 text`);
    seen.add(k.id);
  }
  const draw = vm.runInNewContext(html.slice(a, b) + '\n;draw', { CANS: cans, esc });
  return { cans, draw };
}

const WALL = `background-color:#93bdaa;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='48'%3E%3Cpath fill='%2386b19e' d='M0 0h72v2H0zM0 24h72v2H0zM0 0h2v24H0zM36 24h2v24h-2z'/%3E%3Cpath fill='%23a6cdbb' d='M2 2h70v1.5H2zM38 26h34v1.5H38zM0 26h36v1.5H0z'/%3E%3C/svg%3E")`;
const RED = 'background:linear-gradient(90deg,#ee5a4a 0,#dc392f 3%,#d8322a 40%,#c62a24 94%,#9d1b18 100%)';
const SIGN = '"Chiron GoRound TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const TEXT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
const ZIG = (side, from) => `conic-gradient(from ${from}deg at ${side},#0000,#000 1deg 89deg,#0000 90deg)`;

const CSS = `:root{color-scheme:light;--red:#d8322a;--red-d:#a51d1a;--ink:#2b1411;--sign:${SIGN};--text:${TEXT}}
*{box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%}
body{margin:0;color:var(--ink);font:16px/1.6 var(--text);overflow-x:clip;${WALL}}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
:focus-visible{outline:3px solid #14378a;outline-offset:3px;border-radius:6px}
.street{max-width:1060px;margin:0 auto;padding:12px 12px 0}
.plate{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 15px 0 10px;border-radius:5px;background:#1d5b9a;color:#fff;text-decoration:none;font:900 18px/1 var(--sign);letter-spacing:.04em;box-shadow:inset 0 0 0 2px #1d5b9a,inset 0 0 0 3px #dbe9f5,0 2px 0 #123a63,0 5px 8px rgba(30,60,48,.3)}
.plate svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.machine{position:relative;z-index:2;margin-top:12px;border-radius:18px 18px 8px 8px;padding:12px 12px 0;${RED};box-shadow:inset 0 2px 0 #ff9281,inset 0 -3px 0 #6f100f,0 14px 22px -10px rgba(24,50,40,.55)}
.front{display:grid;grid-template-columns:116px minmax(0,1fr);gap:12px}
.glass{position:relative;display:grid;place-items:end center;height:190px;border-radius:8px;overflow:hidden;background:linear-gradient(#fdfefd,#dcebe7);box-shadow:0 0 0 3px #7c1411,inset 0 0 30px rgba(120,170,165,.35)}
.glass::before{content:"";position:absolute;left:0;right:0;bottom:0;height:13px;background:linear-gradient(#c8dcd8,#eef6f4)}
.glass::after{content:"";position:absolute;inset:0;background:linear-gradient(112deg,transparent 0 17%,rgba(255,255,255,.34) 17% 27%,transparent 27% 32%,rgba(255,255,255,.22) 32% 36%,transparent 36%)}
.glass svg{position:relative;height:168px;width:auto;margin-bottom:7px;filter:drop-shadow(5px 2px 3px rgba(30,60,60,.3))}
.head{display:flex;flex-direction:column;justify-content:center;border-radius:10px;padding:14px;color:var(--red-d);background:linear-gradient(#fffbee,#ffedbd);box-shadow:inset 0 0 0 2px #fff,inset 0 -10px 22px rgba(255,186,73,.4),0 0 0 3px var(--red-d),0 0 26px rgba(255,236,178,.55)}
h1{margin:0;font:900 clamp(27px,8.4vw,42px)/1.14 var(--sign);text-wrap:balance}
.head p{margin:9px 0 0;font-weight:500;font-size:14.5px;line-height:1.45;color:#74231b}
.slot{height:20px;margin:13px 2px 11px;border-radius:10px;background:linear-gradient(#54413c,#231513);box-shadow:inset 0 2px 0 #8c736c}
.slot::after{content:"";display:block;position:relative;top:8px;height:5px;margin:0 14px;border-radius:3px;background:#0b0504}
.machine{padding-bottom:1px}
.feed{position:relative;z-index:3;max-width:620px;margin:-22px auto 0;padding:0 20px;filter:drop-shadow(0 10px 8px rgba(24,50,40,.38))}
.paper{background:#fffdf6;padding:26px 22px 30px;-webkit-mask:${ZIG('bottom', -45)} bottom/16px 9px repeat-x,linear-gradient(#000 0 0) 0 -8.5px/100% 100% no-repeat;mask:${ZIG('bottom', -45)} bottom/16px 9px repeat-x,linear-gradient(#000 0 0) 0 -8.5px/100% 100% no-repeat}
.say{margin:0;padding:0 0 18px;border-bottom:2px dashed #d9c9b4;white-space:pre-line;font-size:18px;line-height:1.75;font-weight:500;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}
.gloss,.src{margin:14px 0 0;font-size:15px;line-height:1.55;color:#6b4a43}
.src{margin-top:8px;font-size:14px;color:#79574f}.src a{color:#8c231c;text-underline-offset:3px}
.act{position:sticky;bottom:0;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;margin:2px -22px 0;padding:16px 22px calc(12px + env(safe-area-inset-bottom,0px));background:#fffdf6}
.copy{min-height:60px;border-radius:10px;background:linear-gradient(#e8493c,#cf2c25);color:#fff;font:900 26px/1 var(--sign);letter-spacing:.06em;box-shadow:inset 0 2px 0 #ff9b8b,0 5px 0 #861512;transition:transform .08s,box-shadow .08s}
.copy:active{transform:translateY(4px);box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 1px 0 rgba(0,0,0,.4)}
.share{min-height:60px;padding:0 16px;border-radius:10px;border:2px solid #c9b59c;font-weight:700;font-size:15px}
.msg{margin:4px 0 0;min-height:22px;font-size:14px;color:#79574f;overflow-wrap:anywhere}
.more{position:relative;z-index:2;margin-top:30px;border-radius:14px 14px 8px 8px;padding:14px 12px 18px;${RED};box-shadow:inset 0 2px 0 #ff9281,inset 0 -3px 0 #6f100f,0 20px 30px -12px rgba(24,50,40,.6)}
.more h2{margin:0 4px 11px;color:#fff3da;font:900 21px/1.2 var(--sign)}
.rack{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-radius:8px;overflow:hidden;box-shadow:0 0 0 3px #7c1411;background:linear-gradient(#fdfefd,#e4f1ee)}
.rack a{display:flex;flex-direction:column;height:100%;text-decoration:none}
.rack a:focus-visible{outline-offset:-4px}
.bay{display:grid;place-items:end center;height:112px;background:linear-gradient(#c8dcd8,#eef6f4) bottom/100% 9px no-repeat,linear-gradient(rgba(20,70,70,.2),rgba(20,70,70,0) 26px)}
.bay svg{height:100px;width:auto;margin-bottom:5px;transition:transform .16s}
.rack b{flex:1;display:grid;place-items:center;min-height:46px;padding:3px 5px;background:linear-gradient(#3c1a17,#2b100e);color:#fff;font-weight:700;font-size:13.5px;line-height:1.28;text-align:center;border-right:1px solid #55302b;text-wrap:balance}
.any{display:grid;place-items:center;min-height:62px;margin:16px 2px 4px;padding:0 12px;border-radius:10px;background:linear-gradient(#ffe07a,#f6b62c);color:#4b1b07;text-decoration:none;font:900 21px/1.15 var(--sign);box-shadow:inset 0 2px 0 #fff3c0,0 5px 0 #a3600d,0 8px 10px rgba(60,0,0,.4)}
.walk{position:relative;margin-top:-34px;padding:66px 16px calc(24px + env(safe-area-inset-bottom,0px));text-align:center;font-size:14px;color:#fff3e4;background:#9c4f40 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Cpath fill='%23b35f4d' d='M1 1h46v22H1z'/%3E%3Cpath fill='%23a85545' d='M1 25h22v22H1z'/%3E%3Cpath fill='%23ad5a49' d='M25 25h22v22H25z'/%3E%3C/svg%3E");box-shadow:inset 0 7px 0 #d8d2c4,inset 0 10px 0 #a39c8d,inset 0 34px 26px -10px rgba(40,10,5,.45)}
.walk p{margin:0 auto;display:inline-block;padding:7px 14px;border-radius:6px;background:rgba(52,18,12,.78);font-weight:500}
.walk a{color:#ffe3a0;text-underline-offset:3px}
@media(min-width:620px){.rack{grid-template-columns:repeat(6,minmax(0,1fr))}.front{grid-template-columns:150px minmax(0,1fr)}.glass{height:220px}.glass svg{height:196px}.head{padding:20px 26px}.head p{font-size:16px}}
@media(min-width:900px){
  .street{padding:18px 24px 0}
  .stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:38px;align-items:start;margin-top:16px}
  .machine{position:sticky;top:18px;margin:0;padding:16px}.front{grid-template-columns:minmax(0,1fr)}.glass{order:1;height:330px}.glass svg{height:300px}.slot{display:none}
  h1{font-size:clamp(34px,3.6vw,46px)}
  .feed{max-width:none;margin:0;padding:0}
  .feed::before{content:"";display:block;position:relative;z-index:2;height:26px;margin:0 -12px -13px;border-radius:13px;background:linear-gradient(#0b0504,#0b0504) 50% 11px/calc(100% - 32px) 6px no-repeat,linear-gradient(#54413c,#231513);box-shadow:inset 0 2px 0 #8c736c}
  .paper{padding:36px 32px 36px}.act{position:static;margin:0;padding:18px 0 12px}.say{font-size:19px}
}
@media(hover:hover){.rack a:hover svg{transform:translateY(-3px) scale(1.05)}.copy:hover,.any:hover{filter:brightness(1.06)}.share:hover{background:#f6ecdc}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;

const LIST_CSS = CSS + `
.list{max-width:760px;margin:0 auto;padding-bottom:50px}
.sheet{margin:16px 0 0;background:#fffdf6;border-radius:10px;padding:22px 20px 10px;box-shadow:0 12px 20px -8px rgba(24,50,40,.45)}
.sheet h1{color:var(--red-d)}.sheet>p{margin:8px 0 4px;color:#79574f}
.sheet h2{margin:26px 0 2px;color:var(--red-d);font:900 23px/1.2 var(--sign)}
.sheet ul{list-style:none;margin:0;padding:0}
.sheet li a{display:grid;grid-template-columns:40px minmax(0,1fr);gap:14px;align-items:center;padding:11px 0;border-top:2px dashed #e4d7c3;color:inherit;text-decoration:none}
.sheet li:first-child a{border-top:0}
.sheet li svg{height:68px;width:auto}
.sheet li b{display:block;font-size:17px;line-height:1.35}
.sheet li span span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px;font-size:14.5px;line-height:1.5;color:#6b4a43}
@media(hover:hover){.sheet li a:hover b{color:var(--red)}}`;

const IMG_CSS = `*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;color:#2b1411;font-family:${TEXT};${WALL}}
.m{position:absolute;left:44px;top:42px;width:404px;height:640px;border-radius:28px;${RED};box-shadow:inset 0 3px 0 #ff9281,0 24px 40px -10px rgba(24,50,40,.6)}
.g{position:absolute;inset:22px 22px 0;border-radius:14px 14px 0 0;background:linear-gradient(#fdfefd,#d8e9e4);box-shadow:0 0 0 5px #7c1411;overflow:hidden}
.g svg{position:absolute;left:50%;top:26px;height:530px;width:auto;transform:translateX(-50%);filter:drop-shadow(14px 5px 7px rgba(30,60,60,.32))}
.g::after{content:"";position:absolute;inset:0;background:linear-gradient(112deg,transparent 0 12%,rgba(255,255,255,.36) 12% 21%,transparent 21% 25%,rgba(255,255,255,.24) 25% 28%,transparent 28%)}
.r{position:absolute;left:492px;right:44px;top:42px;bottom:-30px;filter:drop-shadow(0 16px 14px rgba(24,50,40,.4))}
.p{height:100%;overflow:hidden;padding:46px 46px 0;background:#fffdf6;-webkit-mask:${ZIG('top', 135)} top/32px 17px repeat-x,linear-gradient(#000 0 0) 0 16.5px/100% 100% no-repeat;mask:${ZIG('top', 135)} top/32px 17px repeat-x,linear-gradient(#000 0 0) 0 16.5px/100% 100% no-repeat}
h1{font:900 76px/1.14 ${SIGN};color:#a51d1a;text-wrap:balance}
.t{margin-top:22px;padding-top:24px;border-top:4px dashed #d9c9b4;font-size:35px;line-height:1.62;font-weight:700;white-space:pre-line;overflow-wrap:anywhere}
.f{position:absolute;left:0;right:0;bottom:30px;height:200px;background:linear-gradient(rgba(255,253,246,0),#fffdf6 58%)}
.w{position:absolute;left:46px;right:46px;bottom:58px;display:flex;justify-content:space-between;align-items:center;font:900 28px/1 ${SIGN};color:#a51d1a}
.w b{padding:12px 20px 14px;border-radius:8px;background:#1d5b9a;color:#fff;box-shadow:inset 0 0 0 3px #1d5b9a,inset 0 0 0 5px #dbe9f5}
.all{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;gap:6px}`;

const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
const line = s => s.replace(/\s+/g, ' ').trim();

export function cans(root) {
  const { cans: all, draw } = read(root), n = all.length, url = k => `/CopyPasta/${k.id}`;
  // 每罐往後數六罐，同類的先挑，這樣每一罐都會被別的罐子連到
  const near = (k, i) => {
    const rest = all.slice(i + 1).concat(all.slice(0, i)), kind = k.cat.find(c => CATS[c]);
    return [...new Set([rest[0], ...rest.filter(o => o.cat.includes(kind)), ...rest])].filter(Boolean).slice(0, 6);
  };
  const shelf = list => `<ul class="rack">${list.map(o => `<li><a href="${url(o)}"><span class="bay">${draw(o)}</span><b>${esc(o.tag || o.see)}</b></a></li>`).join('')}</ul>`;

  const pages = all.map((k, i) => {
    const src = k.src === 'dcard' ? DCARD : k.src, gloss = k.en?.[k.en.length - 1], text = line(k.text);
    return {
      path: url(k), file: `CopyPasta/${k.id}.html`, fallback: '/CopyPasta/og.png',
      img: { file: `CopyPasta/og/${k.id}.jpg`, css: IMG_CSS, fonts: FONTS,
        html: `<div class="m"><div class="g">${draw(k).replace(/\bg\d+([a-z])\b/g, 'g$1')}</div></div><div class="r"><div class="p"><h1 data-fit="48,76,176">${esc(k.see)}</h1><p class="t" data-fit="35,60,330">${esc(clip(k.text.replace(/\n\s*\n/g, '\n'), 260))}</p></div><div class="f"></div><p class="w">複製文販賣機<b>dssass.com</b></p></div>` },
      html: img => `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
${head({ title: `${k.see}｜複製文全文，一鍵複製`, desc: clip(text, 110), path: url(k), img, alt: `${k.see}，複製文販賣機`, color: '#93bdaa', crumbs: [['複製文販賣機', '/CopyPasta/'], [k.see, url(k)]] })}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${esc(FONTS)}" rel="stylesheet">
<style>
${CSS}
</style>
</head>
<body>
<div class="street">
  <header><a class="plate" href="/CopyPasta/">${BACK}複製文販賣機</a></header>
  <main class="stage">
    <div class="machine"><div class="front"><div class="glass">${draw(k)}</div><div class="head"><h1>${esc(k.see)}</h1>${k.note ? `<p>${esc(k.note)}</p>` : ''}</div></div><div class="slot"></div></div>
    <div class="feed"><div class="paper">
      <p class="say" id="say">${esc(k.text)}</p>
      <div class="act"><button type="button" class="copy" id="copy">複製</button><button type="button" class="share" id="share" data-name="${esc(k.see)}">分享這罐</button></div>
      <p class="msg" id="msg" role="status"></p>${src ? `
      <p class="src">出處 <a href="${esc(src[1])}" target="_blank" rel="noopener">${esc(src[0])}</a></p>` : ''}${gloss ? `
      <p class="gloss" lang="en">${esc(gloss)}</p>` : ''}
    </div></div>
  </main>
  <nav class="more" aria-labelledby="next"><h2 id="next">旁邊還有</h2>
    ${shelf(near(k, i))}
    <a class="any" href="/CopyPasta/">看整台販賣機，共 ${n} 罐</a>
  </nav>
</div>
<footer class="walk"><p>內容皆為玩笑，貼之前先看一下對象。<a href="/CopyPasta/list">全部清單</a></p></footer>
<script>
{
${CLIENT}
document.getElementById('copy').addEventListener('click', async () => {
  const p = document.getElementById('say');
  if (await put(p.textContent)) return say('複製好了，去貼吧。');
  const r = document.createRange(), s = getSelection(); r.selectNodeContents(p); s.removeAllRanges(); s.addRange(r);
  say('這個瀏覽器不讓網頁複製，文字已經幫你選好，長按再點「拷貝」。');
});
}
</script>
</body>
</html>
` };
  });

  const groups = Object.entries(CATS).map(([c, name]) => [name, all.filter(k => k.cat.find(x => CATS[x]) === c)]).filter(g => g[1].length);
  const rest = all.filter(k => !k.cat.some(c => CATS[c]));
  if (rest.length) groups.push(['其他', rest]);
  pages.push({
    path: '/CopyPasta/list', file: 'CopyPasta/list.html', fallback: '/CopyPasta/og.png',
    html: img => `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
${head({ title: `複製文大全，${n} 篇全文｜複製文販賣機`, desc: clip(`網路上大家在貼的複製文，${n} 篇全文照分類排好：${all.map(k => k.see).join('、')}`, 120), path: '/CopyPasta/list', img, alt: '複製文販賣機', color: '#93bdaa', crumbs: [['複製文販賣機', '/CopyPasta/'], ['全部清單', '/CopyPasta/list']] })}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${esc(FONTS)}" rel="stylesheet">
<style>
${LIST_CSS}
</style>
</head>
<body>
<div class="street list">
  <header><a class="plate" href="/CopyPasta/">${BACK}複製文販賣機</a></header>
  <main class="sheet"><h1>全部 ${n} 罐</h1><p>點一罐看全文，可以直接複製。</p>
${groups.map(([name, list]) => `  <h2>${name}</h2>
  <ul>${list.map(k => `<li><a href="${url(k)}">${draw(k)}<span><b>${esc(k.see)}</b><span>${esc(clip(line(k.text), 70))}</span></span></a></li>`).join('')}</ul>`).join('\n')}
  </main>
</div>
<footer class="walk"><p>內容皆為玩笑，貼之前先看一下對象。</p></footer>
</body>
</html>
` });
  return pages;
}
