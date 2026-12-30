// 圖解引擎：每張圖用一組價格轉折點描述，畫的時候再依螢幕寬度計算。
// p 轉折價；box 中樞 {a,b,hi,lo,t}；line 水平線 {v,a,b,t}；seg 段落名稱 {i,j,t}；
// mark 標記點 {i,t}，i 可以是小數；hot 強調的段落 [i,j]；bar 力度柱 {a,b,h}
const FIG = {
  hero: {tall: 1, p: [120,205,165,200,170,300,222,234,210,330], box: [{a:1,b:4,hi:200,lo:170,t:'中樞'}],
    line: [{v:300,a:5,b:9,t:'第一目標',m:1},{v:234,a:7,b:9,t:'理由線'},{v:200,a:4,b:9,t:'ZG'}],
    mark: [{i:8,t:'③'},{i:8.217,t:'②'},{i:8.75,t:'④'}]},
  wUp: {p: [100,170,135,230,200], line: [{v:170,a:1,b:4,m:1}], mark: [{i:1,t:'前高'},{i:2,t:'回調'},{i:2.45,t:'突破',side:-1}]},
  wDn: {p: [230,160,195,100,130], line: [{v:160,a:1,b:4,m:1}], mark: [{i:1,t:'前低'},{i:2,t:'反彈'},{i:2.45,t:'跌破',side:-1}]},
  wTrade: {p: [110,185,150,240,218], line: [{v:240,a:2,b:4,t:'第一目標'},{v:142,a:2,b:4,t:'止損'}], mark: [{i:2.25,t:'進場',side:1}]},
  leanUp: {p: [110,200,150,195,158,262,222,296], box: [{a:1,b:4,hi:195,lo:158}], line: [{v:195,a:4,b:7,t:'失效線'},{v:222,a:6,b:7,t:'上移',m:1}],
    mark: [{i:4.46,t:'轉為偏多',side:-1}]},
  leanBack: {p: [300,215,262,220,258,180,208,192,244], box: [{a:1,b:4,hi:258,lo:220}], line: [{v:220,a:4,b:8,t:'ZD'},{v:208,a:6,b:8,t:'反彈高點',m:1},{v:192,a:7,b:8,t:'失效線',m:1}],
    mark: [{i:7.6,t:'轉為偏多',side:-1}]},
  just: {tall: 1, p: [270,190,222,150,244,186,214,160], line: [{v:222,a:2,b:7,t:'失效線'}],
    mark: [{i:3.766,t:'偏空失效',side:-1},{i:5,t:'等這個低點成立'}]},
  ce3: {p: [80,200,150,190,155,290,216,250,206,285], box: [{a:1,b:4,hi:190,lo:155}], line: [{v:190,a:4,b:9,t:'ZG'},{v:250,a:7,b:9,t:'理由線'}],
    mark: [{i:8.557,t:'觸發'}]},
  ce2: {p: [290,180,230,150,268,196,224,182,262], line: [{v:230,a:2,b:4,m:1},{v:224,a:6,b:8,t:'理由線'},{v:150,a:3,b:8,t:'起點低點',m:1}],
    mark: [{i:3.678,t:'越過',side:-1},{i:7.525,t:'觸發',side:-1}]},
  tp1: {p: [60,200,120,196,136,198,152,240], line: [{v:200,a:1,b:7,t:'上緣'},{v:152,a:6,b:7,t:'止損',m:1}], mark: [{i:6.545,t:'觸發',side:-1}]},
  tp2: {p: [90,220,146,196,130,172,114,205], ray: [1,220,7,148], line: [{v:114,a:6,b:7,t:'止損',m:1}], mark: [{i:6.4,t:'觸發',side:-1}]},
  drop: {p: [92,110,100,109.5,101,109.6,106], line: [{v:109.5,a:1,b:6,t:'理由線'},{v:104.9,a:3,b:6,t:'達標價',m:1},{v:99.9,a:4,b:6,t:'止損',m:1}], mark: [{i:5,t:'觸發'}]},
  wait: {p: [92,130,104,112,101,118,114.9,133], line: [{v:130,a:1,b:7,t:'第一目標',m:1},{v:114.9,a:5,b:7,t:'達標價'},{v:112,a:3,b:7,t:'理由線',m:1},{v:100,a:4,b:7,t:'止損',m:1}], mark: [{i:5,t:'觸發'},{i:6,t:'掛單成交'}]},
  far: {p: [120,95.6,110,93.6,112,104], line: [{v:95,a:1,b:5,t:'比較近',m:1},{v:93,a:3,b:5,t:'用這個'}], mark: [{i:4,t:'同時可以進場'}]},
  out1: {p: [100,112,104,130,122], line: [{v:130,a:0,b:4,t:'第一目標'}], mark: [{i:3,t:'全部出場'}]},
  out2: {p: [100,112,104,130,118,142,130,152,139], line: [{v:130,a:0,b:8,t:'第一目標',m:1},{v:104,a:3,b:8,t:'保本'},{v:117,a:5,b:8,t:'往上搬',m:1},{v:129,a:7,b:8,t:'再往上搬',m:1}], mark: [{i:3,t:'先出一半'}]},
  wide: {p: [70,150,120,166,104,182,86,150], ray: [1,150,5.4,185], mark: [{i:3,t:'越走越寬'}]},
  up3: {p: [60,150,110,172,130,196,150,120], ray: [1,150,5.4,200], mark: [{i:1,t:'第一次'},{i:3,t:'第二次'},{i:5,t:'第三次'}]},
  pool: {p: [160,200,170,199,150,178,151,185], line: [{v:200,a:1,b:7,t:'上方止損堆'},{v:150,a:4,b:7,t:'下方止損堆'}]},
  prem: {p: [112,100,200,162,184,124,150], line: [{v:200,a:2,b:6,t:'高點',m:1},{v:150,a:1,b:6,t:'一半'},{v:100,a:1,b:6,t:'低點',m:1}],
    mark: [{i:4,t:'偏貴'},{i:5,t:'偏便宜'}]},
  push2: {p: [100,160,138,200,172,199,150], line: [{v:201,a:2,b:6,m:1}], mark: [{i:3,t:'第一次'},{i:5,t:'第二次'}]},
  bs: {tall: 1, p: [330,262,292,268,290,190,222,196,218,150,205,172,240,205,250,212,320,275,350],
    box: [{a:1,b:4,hi:290,lo:268},{a:5,b:8,hi:218,lo:196},{a:12,b:15,hi:240,lo:212}],
    seg: [{i:4,j:5,t:'前一段',left:1},{i:8,j:9,t:'較短',left:1}],
    line: [{v:240,a:15,b:17.6,t:'ZG'}],
    mark: [{i:9,t:'一買'},{i:11,t:'二買'},{i:17,t:'三買'}]},
  seg: {p: [100,160,130,190,165,220,185,205,150], hot: [[1,2],[3,4],[5,6],[7,8]],
    mark: [{i:0,t:'線段起點'},{i:5,t:'線段終點'}]},
  zs: {tall: 1, p: [100,200,140,210,150,190,165,260], box: [{a:1,b:6,hi:200,lo:150}],
    line: [{v:210,t:'GG',m:1},{v:200,t:'ZG'},{v:175,t:'中軸',m:1},{v:150,t:'ZD'},{v:140,t:'DD',m:1}],
    seg: [{i:0,j:1,t:'進入段'},{i:1,j:2,t:'①',mid:1},{i:2,j:3,t:'②',mid:1},{i:3,j:4,t:'③',mid:1},{i:6,j:7,t:'離開段'}]},
  ext: {p: [100,200,150,195,155,190,160,198,158], box: [{a:1,b:8,hi:195,lo:155,t:'一直在裡面'}]},
  born: {p: [100,200,150,195,155,290,235,280,240,310], box: [{a:1,b:4,hi:195,lo:155,t:'舊'},{a:5,b:8,hi:280,lo:240,t:'新'}]},
  merge: {p: [100,200,150,195,155,250,190,245,205,270], box: [{a:1,b:4,hi:195,lo:155},{a:5,b:8,hi:245,lo:205}],
    line: [{v:200,a:1,b:6.6,m:1},{v:190,a:1,b:6.6,m:1}], mark: [{i:6,t:'碰到了'}]},
  range: {p: [90,180,130,175,135,172,128,178,120], box: [{a:1,b:7,hi:175,lo:135,t:'只有一個中樞'}]},
  trend: {p: [60,130,105,128,108,200,172,196,176,250], box: [{a:1,b:4,hi:128,lo:108,t:'A'},{a:5,b:8,hi:196,lo:176,t:'B'}],
    seg: [{i:0,j:1,t:'a'},{i:4,j:5,t:'b'},{i:8,j:9,t:'c'}]},
  big: {p: [100,190,145,185,150,250,205,285], box: [{a:1,b:4,hi:185,lo:150}], hot: [[5,6]], mark: [{i:6,t:'三買'}]},
  zoom: {p: [250,216,232,205], hot: [[0,1],[1,2],[2,3]], seg: [{i:0,j:1,t:'前一次下跌'},{i:2,j:3,t:'後一次較短'}], mark: [{i:3,t:'小一級的一買'}]},
  macd: {tall: 1, p: [330,262,292,268,290,190,222,196,218,150,185],
    box: [{a:1,b:4,hi:290,lo:268,t:'A'},{a:5,b:8,hi:218,lo:196,t:'B'}],
    seg: [{i:4,j:5,t:'b'},{i:8,j:9,t:'c'}], mark: [{i:9,t:'價格創新低'}],
    bar: [{a:0,b:1,h:-.5},{a:1,b:4,h:.2},{a:4,b:5.3,h:-1,t:'b 的面積'},{a:5.3,b:8,h:.22},{a:8,b:9.2,h:-.45,t:'c 較小'},{a:9.2,b:10,h:.2}]},
  e1: {p: [60,130,105,128,108,200,172,196,176,232,186], box: [{a:1,b:4,hi:128,lo:108},{a:5,b:8,hi:196,lo:176}], hot: [[4,5],[8,9]], seg: [{i:4,j:5,t:'前一段'},{i:8,j:9,t:'較短'}]},
  e2: {p: [80,180,140,175,145,205,160], box: [{a:1,b:4,hi:175,lo:145,t:'只有一個中樞'}], hot: [[0,1],[4,5]], seg: [{i:0,j:1,t:'進入段'},{i:4,j:5,t:'較短'}]},
  e3: {p: [80,180,140,195,150], hot: [[0,1],[2,3]], seg: [{i:0,j:1,t:'前一段'},{i:2,j:3,t:'較短'}]},
  e4: {p: [90,130,118,220,150,170,120], hot: [[0,1],[2,3]], seg: [{i:0,j:1,t:'前一段'},{i:2,j:3,t:'更長'}], mark: [{i:3,t:'直接反轉'}]},
  again: {p: [100,180,150,210,185,262], seg: [{i:0,j:1,t:'前一段'},{i:2,j:3,t:'較短'}], mark: [{i:3,t:'背馳了'},{i:5,t:'卻又創新高'}]},
  r1: {p: [300,250,275,190,232,215,240,170,195], hot: [[0,1],[2,3]], line: [{v:190,a:3,b:7,m:1}], mark: [{i:3,t:'沒有背馳'},{i:6,t:'反彈背馳'},{i:7,t:'再破前低'}]},
  r2: {p: [300,200,245,180,225,205,240,198,262], hot: [[0,1],[2,3]], line: [{v:180,a:3,b:8,m:1}], mark: [{i:3,t:'已經背馳'},{i:6,t:'反彈背馳'},{i:7,t:'未必破前低'}]},
  l21: {p: [190,100,160,118,170,130,165,126,162,133,168], box: [{a:4,b:10,hi:165,lo:130}],
    line: [{v:147.5,a:4,b:10,t:'中軸',m:1}], mark: [{i:1,t:'一買'},{i:3,t:'二買'},{i:7,t:'類二買'},{i:9,t:'類二買'}]},
  l22: {tall: 1, p: [100,200,150,190,155,260,220,250,222,330], box: [{a:1,b:4,hi:190,lo:155,t:'舊中樞'},{a:5,b:8,hi:250,lo:222}],
    line: [{v:190,a:4,b:7.4,t:'舊 ZG'}], mark: [{i:6,t:'三買'},{i:8,t:'類二買'},{i:8.26,v:250,t:'突破',side:1}]},
  b3ok: {p: [110,200,150,195,158,255,215,290], box: [{a:1,b:4,hi:195,lo:158}], line: [{v:195,a:4,b:7,t:'ZG'}], mark: [{i:6,t:'三買'}]},
  b3no: {p: [110,200,150,195,158,245,208,232,180,205,165], box: [{a:1,b:4,hi:195,lo:158}], line: [{v:195,a:4,b:10,t:'ZG'}],
    mark: [{i:6,t:'看似三買'},{i:7,t:'沒過前高'},{i:8,t:'跌回中樞'}]},
  b23: {p: [330,235,262,238,260,190,290,268,330], box: [{a:1,b:4,hi:260,lo:238}], line: [{v:260,a:4,b:8,t:'ZG'}], mark: [{i:5,t:'一買'},{i:7,t:'2+3 買點'}]},
  only2: {p: [330,235,262,238,260,190,290,246,280], box: [{a:1,b:4,hi:260,lo:238}], line: [{v:260,a:4,b:8,t:'ZG'}], mark: [{i:5,t:'一買'},{i:7,t:'只是二買'}]},
  hound: {tall: 1, p: [300,215,262,220,258,180,208,196,266], box: [{a:1,b:8,hi:258,lo:220}],
    line: [{v:258,a:1,b:8,t:'ZG'},{v:220,a:1,b:8,t:'ZD'},{v:208,a:6,b:8,t:'關鍵高點',m:1}],
    mark: [{i:6,t:'看似三賣'},{i:7.171,v:208,t:'①'},{i:7.343,v:220,t:'②'},{i:7.886,v:258,t:'目標',side:-1}]},
};
// K 線圖：k 每根 [開,高,低,收,名稱]；null 是空格；第 6 欄 1 = 合併後的 K 線
const CAN = {
  swing: {k: [[26,27,22,22.6],[22.6,23.2,18.6,19],[19,20,15,16.4,'最低'],[16.4,19.4,16,18.8],[18.8,22.6,18.4,22,'成立'],[22,25,21.4,24.4]], line: [[20,2,5,'舊高']]},
  smc: {k: [[20.8,23.2,20.4,22.4],[22.4,22.8,19.4,20,'起點'],[20,20.4,17.6,18.2],[18.2,18.6,15,17.8,'掃'],[17.8,19.6,17.4,19.4],[19.4,24.4,19.2,24],[24,25.4,21,25],[25,25.2,20.8,21.8,'成交'],[21.8,26.6,21.6,26.2]], line: [[22.4,1,8,'轉向線'],[17,0,8,'前低']], box: [4,8,21,19.6]},
  wb: {k: [[27,27.6,22.4,23],[23,23.4,17,18.6,'左底'],[18.6,22,18.2,21.6],[21.6,24.8,21.2,24],[24,24.4,20.6,21],[21,21.4,17.8,19.6,'右底'],[19.6,23,19.2,22.6],[22.6,26.6,22.2,26.2,'觸發']], line: [[24,3,7,'頸線']]},
  body: {k: [[10,20.6,9.6,20,'趨勢K'],null,[14.4,20.6,9.6,15.4,'非趨勢K']]},
  lap: {k: [[10,15,9,14],[14,15.5,10,11],[11,15,9.5,14],[14,15.2,10,12],[12,21,11.5,20.5]], box: [0,3.5,15.5,9], group: [[0,3,'重疊'],[4,4,'突破']]},
  wick: {k: [[15,17.5,14,17],[17,22.5,16,17.6],null,[15,17.5,14,17],[17,23,16.4,22.5]], line: [[19.5,0,4,'前高']], group: [[0,1,'掃'],[3,4,'突破']]},
  crtS: {k: [[12,20,10,18,'前一根'],[18,23,13,15,'剛收完'],[15,16,12.6,13.6,'之後']], line: [[20,0,2,'前高'],[13,1,2,'目標']]},
  crtR: {k: [[12,20,10,18,'前一根'],[18,25,17,23,'剛收完'],[23,25.4,21.5,25,'之後']], line: [[20,0,2,'前高'],[25,1,2,'目標']]},
  crtI: {k: [[12,22,10,20,'前一根'],[18,20,13,15,'剛收完']], box: [0,1.5,22,10]},
  gap: {k: [[10,13,9.5,12.6,'1'],[12.6,20,12.2,19.5,'2'],[19.5,22,16,21,'3'],[21,21.5,17,17.5],[17.5,18.4,14.5,18],[18,23.5,17.6,23]], box: [1,5,16,13], line: [[16,4.5,5,'缺口']]},
  cisd: {k: [[21,25,20.5,24.5],[24.5,25,20,20.6],[20.6,23,20.2,22.5],[22.5,22.9,18,18.5,'起點'],[18.5,19,14,14.6],[14.6,15,11,13],[13,18,12.5,17.6],[17.6,24.4,17.2,24]], line: [[22.5,3,7,'轉向線']]},
  abc: {k: [[10,12.5,9.5,12],[12,16.5,11.8,16.2],[16.2,20,16,19.6],[19.6,22,19,21.5],[21.5,21.8,19.2,19.8],[19.8,20.2,18,18.6],[18.6,20.8,18.3,20.4,'訊號K'],[20.4,25,20.2,24.6]], line: [[20.8,6,7,'掛單']], group: [[0,3,'A 推動'],[4,5,'b 回調']]},
  incl: {k: [[12,16,10,15,'K1'],[15,22,14,21,'K2'],[20,21,16,17,'K3'],null,[12,16,10,15,'K1'],[17,22,16,21,'合併',1]],
    group: [[0,2,'處理前'],[4,5,'處理後']]},
  fx: {k: [[10,15,9,14,'K1'],[14,18,13,15,'K2'],[15,16,9.5,10,'K3'],null,[10,15,9,14,'K1'],[14,18,13,16,'K2'],[16,17,12.6,13,'K3']],
    line: [[12,0,2,'中線'],[12,4,6]], group: [[0,2,'強的頂分型'],[4,6,'弱的頂分型']]},
  move: {k: [[20,21,16,17],[17,18,13,16],[15.5,20,15,19.5],[19.5,23,18.5,22.5],[22.5,26,21.5,25.5],[25.5,28,24.5,26],[26,27,23,23.5]],
    group: [[0,2,'底分型'],[3,3,'獨立'],[4,6,'頂分型']], poly: [[1,13],[5,28]], tag: [[2.9,24.5,'一段上漲','end']]},
  inside: {k: [[14,26,12,24,'範圍K'],[23,24,17,18],[18,22,15,21],[21,23,16,17],[17,20,14,19],[18,19,8.5,13,'掃低點'],[13,22,12.6,21],[21,25,20,24.5]],
    box: [0,5,26,12]},
};
const SWAP = {'上下':'上下','差不多':'差不多','以上':'以上','以下':'以下','留下':'留下','掉回':'漲回','突破':'跌破','跌破':'突破','ZG':'ZD','ZD':'ZG','GG':'DD','DD':'GG','回調':'反彈','反彈':'回調','支撐':'壓力','壓力':'支撐'};
for (const [a, b] of ['買賣','上下','高低','底頂','漲跌','多空']) { SWAP[a] = b; SWAP[b] = a; }
const SWAPRE = new RegExp(Object.keys(SWAP).sort((a, b) => b.length - a.length).join('|'), 'g');
const mirror = s => s.replace(SWAPRE, x => SWAP[x]);
const tr = t => TEXT[LANG].lab[t] || t; // 圖上的字：先用中文鏡射，再換成目前語言
const tw = (s, f) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? f : f * .58), 0);

function drawWave(svg, S, o = {}) {
  const W = svg.clientWidth; if (!W) return;
  const f = o.flip, say = t => f ? mirror(t) : t, p = S.p.map(v => f ? -v : v), n = p.length;
  const upto = o.upto ?? n - 1, big = S.tall;
  const H = Math.round(big ? Math.min(400, Math.max(270, W * .44)) : Math.min(300, Math.max(210, W * .5)));
  const rows = S.bar ? 84 : 0, lab = (S.line || []).some(l => l.t);
  const lo = Math.min(...p), hi = Math.max(...p), T = 34, B = 36 + rows, L = 16, R = lab ? Math.max(...S.line.map(l => tw(tr(l.t || ''), 13))) + 20 : 22;
  const x = i => L + i * (W - L - R) / (n - 1), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const at = i => { const a = Math.min(n - 2, Math.floor(i)); return p[a] + (p[a + 1] - p[a]) * (i - a); };
  let s = '';
  const text = (tx, ty, t, c = '', anchor = 'middle') => {
    t = tr(t); const w = tw(t, c === 'm' ? 13 : c === 'k' ? 15 : 14);
    let l = anchor === 'middle' ? tx - w / 2 : anchor === 'end' ? tx - w : tx;
    l = Math.max(4, Math.min(W - w - 4, l));
    s += `<text x="${l.toFixed(1)}" y="${ty.toFixed(1)}" class="${c}">${t}</text>`;
  };
  const later = [];
  for (const b of S.box || []) if (upto >= Math.min(b.b, b.a + 3)) {
    const e = Math.min(b.b, upto), t = y(f ? -b.lo : b.hi), d = y(f ? -b.hi : b.lo);
    s += `<rect x="${x(b.a)}" y="${t}" width="${x(e) - x(b.a)}" height="${d - t}" fill="var(--box)" stroke="var(--boxl)" stroke-width="1.5"/>`;
    if (b.t) later.push(() => text((x(b.a) + x(e)) / 2, f ? t - 14 : d + 24, say(b.t)));
  }
  // 右側文字太近時往下錯開
  const tags = (S.line || []).filter(l => l.t).map(l => ({ l, y: y(f ? -l.v : l.v) + 4.5 })).sort((a, b) => a.y - b.y);
  tags.forEach((t, i) => { if (i && t.y - tags[i - 1].y < 15) t.y = tags[i - 1].y + 15; });
  for (const l of S.line || []) if (upto >= (l.a ?? 0) + .5) {
    const x1 = l.a != null ? x(l.a) : L, x2 = lab ? W - R + 2 : x(l.b ?? n - 1), v = f ? -l.v : l.v;
    s += `<line x1="${x1}" x2="${x2}" y1="${y(v)}" y2="${y(v)}" stroke="var(${l.m ? '--mute' : '--ink'})" stroke-width="1.4" stroke-dasharray="${l.m ? '2 5' : '7 4'}"/>`;
    if (l.t) later.push(() => text(x2 + 5, tags.find(t => t.l === l).y, say(l.t), 'm', 'start'));
  }
  if (S.ray && upto >= 5) { const [a, va, b, vb] = S.ray; s += `<line x1="${x(a)}" y1="${y(f ? -va : va)}" x2="${x(b)}" y2="${y(f ? -vb : vb)}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="7 4"/>`; }
  const pts = p.slice(0, Math.floor(upto) + 1).map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  s += `<polyline points="${pts}" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const [a, b] of S.hot || []) if (upto >= b)
    s += `<line x1="${x(a)}" y1="${y(p[a])}" x2="${x(b)}" y2="${y(p[b])}" stroke="var(--blue)" stroke-width="5" stroke-linecap="round"/>`;
  if (S.bar) {
    const mid = H - 42, step = 7;
    s += `<line x1="${L}" x2="${W - R}" y1="${mid}" y2="${mid}" stroke="var(--mute)"/>`;
    for (const b of S.bar) {
      const X = x(b.a), Z = x(b.b), m = Math.max(2, Math.floor((Z - X) / step)), h = f ? -b.h : b.h;
      for (let i = 0; i < m; i++) {
        const z = Math.sin(Math.PI * (i + .5) / m) * Math.abs(h) * 34;
        s += `<rect x="${X + i * (Z - X) / m + 1}" y="${h > 0 ? mid - z : mid}" width="${(Z - X) / m - 2}" height="${Math.max(1, z)}" fill="var(${h > 0 ? '--up' : '--dn'})"/>`;
      }
      if (b.t) later.push(() => text((X + Z) / 2, h > 0 ? mid + 18 : mid - 8, b.t, 'm'));
    }
  }
  for (const g of S.seg || []) if (upto >= g.j) later.push(() => {
    const rise = p[g.j] > p[g.i];
    if (g.mid) return text((x(g.i) + x(g.j)) / 2, (y(p[g.i]) + y(p[g.j])) / 2 + 5, g.t, 'k');
    if (g.left) return text((x(g.i) + x(g.j)) / 2 - 9, (y(p[g.i]) + y(p[g.j])) / 2 + (rise ? 0 : 14), say(g.t), '', 'end');
    text((x(g.i) + x(g.j)) / 2 + (rise ? -9 : 9), (y(p[g.i]) + y(p[g.j])) / 2 - 2, say(g.t), '', rise ? 'end' : 'start');
  });
  for (const m of S.mark || []) if (upto >= m.i) {
    const v = m.v != null ? (f ? -m.v : m.v) : at(m.i), cx = x(m.i), cy = y(v);
    const c = Math.round(m.i), low = (p[c - 1] ?? p[c + 1]) > p[c];
    const no = '①②③④⑤⑥⑦'.indexOf(m.t) + 1;
    s += `<circle cx="${cx}" cy="${cy}" r="${no ? 9 : 6}" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"/>`;
    if (no) { s += `<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" style="fill:#12201f;stroke:none;font-size:12px;font-weight:700">${no}</text>`; continue; }
    later.push(() => m.side ? text(cx + m.side * 11, cy + 5, say(m.t), 'k', m.side > 0 ? 'start' : 'end') : text(cx, low ? cy + 25 : cy - 13, say(m.t), 'k'));
  }
  later.forEach(fn => fn());
  svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

function drawCandles(svg, S, o = {}) {
  const W = svg.clientWidth; if (!W) return;
  const f = o.flip, say = t => f ? mirror(t) : t;
  const ks = S.k.map(k => k && (f ? [-k[0], -k[2], -k[1], -k[3], k[4], k[5]] : k)), n = ks.length;
  const H = 280, T = 24, B = 62, R = S.line ? Math.max(...S.line.map(l => tw(tr(l[3] || ''), 13))) + 12 : 12, cw = Math.min(82, (W - R - 12) / n), L = (W - R - cw * n) / 2 + 6;
  const real = ks.filter(Boolean), lo = Math.min(...real.map(k => k[2])), hi = Math.max(...real.map(k => k[1]));
  const x = i => L + (i + .5) * cw, y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  let s = '';
  const text = (tx, ty, t, c = '', a = 'middle') => s += `<text x="${tx}" y="${ty}" class="${c}" text-anchor="${a}">${tr(t)}</text>`;
  if (S.box) { const [a, b, h, l] = S.box, t = y(f ? -l : h), d = y(f ? -h : l);
    s += `<rect x="${x(a) - cw / 2}" y="${t}" width="${(b - a) * cw + cw / 2}" height="${d - t}" fill="var(--box)" stroke="var(--boxl)" stroke-width="1.5"/>`; }
  ks.forEach((k, i) => { if (!k) return;
    const c = k[5] ? 'var(--blue)' : k[3] >= k[0] ? 'var(--up)' : 'var(--dn)', bw = Math.min(30, cw * .56), t = y(Math.max(k[0], k[3])), b = y(Math.min(k[0], k[3]));
    s += `<line x1="${x(i)}" x2="${x(i)}" y1="${y(k[1])}" y2="${y(k[2])}" stroke="${c}" stroke-width="2.4"/><rect x="${x(i) - bw / 2}" y="${t}" width="${bw}" height="${Math.max(2, b - t)}" fill="${c}"/>`;
    if (k[4]) text(x(i), H - 38, say(k[4]), 'm');
  });
  for (const [v, a, b, t] of S.line || []) { const q = y(f ? -v : v);
    s += `<line x1="${x(a) - cw / 2}" x2="${x(b) + cw / 2}" y1="${q}" y2="${q}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="7 4"/>`;
    if (t) text(x(b) + cw / 2 + 3, q + 5, say(t), 'm', 'start'); }
  if (S.poly) s += `<polyline points="${S.poly.map(q => x(q[0]) + ',' + y(f ? -q[1] : q[1])).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="4" stroke-linecap="round"/>`;
  for (const [i, v, t, a] of S.tag || []) text(x(i), y(f ? -v : v), say(t), 'k', a);
  for (const [a, b, t] of S.group || []) {
    s += `<path d="M${x(a) - cw * .42} ${H - 32}v6H${x(b) + cw * .42}v-6" fill="none" stroke="var(--mute)" stroke-width="1.4"/>`;
    text((x(a) + x(b)) / 2, H - 9, say(t)); }
  svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
