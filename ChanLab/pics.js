// 不是走勢的圖（流程、週期、手續費、停手線）。文字寫成 [中文, 英文]，寬度依容器計算。
const PIC = {
  // 一根 K 線的各部位
  candle: { h: () => 292, draw(g) {
    const A = Math.max(g.en ? 74 : 78, g.W * .27), B = Math.max(A + 128, g.W * .66), y = [34, 76, 186, 226];
    [[A, 1], [B, 0]].forEach(([x, up]) => { const c = up ? 'var(--up)' : 'var(--dn)';
      g.line(x, y[0], x, y[3], c, '', 3); g.rect(x - 19, y[1], 38, y[2] - y[1], c, c);
      [['最高價', 'High'], up ? ['收盤價', 'Close'] : ['開盤價', 'Open'], up ? ['開盤價', 'Open'] : ['收盤價', 'Close'], ['最低價', 'Low']].forEach((t, i) => { const a = x + (i % 3 ? 22 : 4); g.line(a, y[i], x + 32, y[i], 'var(--mute)', '2 4'); g.text(x + 36, y[i] + 5, t, i % 3 ? 'b' : '', 'start'); });
      g.text(x, 262, up ? ['綠色：漲', 'Green: rose'] : ['紅色：跌', 'Red: fell'], 'k'); });
    g.text(A - 27, 136, ['實體', 'Body'], 'k', 'end'); g.text(A - 10, 60, ['影線', 'Wick'], 'k', 'end'); g.text(A - 10, 212, ['影線', 'Wick'], 'k', 'end'); } },
  // 小週期合成大週期
  tf: { h: () => 292, draw(g) {
    const K = [[10,14,9,13],[13,15,11,12],[12,18,11.5,17],[17,20,16,19]], Y = v => 226 - (v - 9) * 17, w = Math.min(g.W, 460), o = (g.W - w) / 2, st = w * .13;
    const bar = (x, k, b) => { const c = k[3] >= k[0] ? 'var(--up)' : 'var(--dn)', t = Y(Math.max(k[0], k[3])); g.line(x, Y(k[1]), x, Y(k[2]), c, '', 2.6); g.rect(x - b / 2, t, b, Y(Math.min(k[0], k[3])) - t, c, c); };
    K.forEach((k, i) => bar(o + w * .12 + i * st, k, st * .5)); g.arrow(o + w * .61, 130, o + w * .71, 130); bar(o + w * .84, [10,20,9,19], st * .8);
    g.text(o + w * .12 + st * 1.5, 262, ['15 分，四根', 'Four 15-min'], 'k'); g.text(o + w * .84, 262, ['1 小時', '1 hour'], 'k'); } },
  // 做多與做空
  sides: { h: () => 250, draw(g) {
    const h = g.W / 2; g.line(h, 20, h, 230, 'var(--mute)', '2 5');
    [[0, 1], [h, 0]].forEach(([o, up]) => { const a = o + h * .2, b = o + h * .8, f = v => up ? v : 252 - v, P = [[a, f(172)], [o + h * .42, f(122)], [o + h * .55, f(140)], [b, f(84)]];
      g.text(o + h / 2, 34, up ? ['做多', 'Long'] : ['做空', 'Short'], 'k'); g.poly(P, 'var(--ink)', 2.8); g.dot(...P[0]); g.dot(...P[3]);
      g.text(a, up ? 200 : 64, up ? ['先買', 'Buy'] : ['先賣', 'Sell'], 'b'); g.text(b, up ? 66 : 196, up ? ['再賣', 'Sell'] : ['買回來', 'Buy back'], 'b');
      g.text(o + h / 2, 230, up ? ['漲了就賺', 'Gain if it rises'] : ['跌了就賺', 'Gain if it falls'], 'm'); }); } },
  // 開頭的流程圖，全部用白話
  start: { h: () => 510, draw(g) {
    const w = Math.min(g.W - 8, 520), x = (g.W - w) / 2, m = w * .62, sx = x + w * .73, sw = w * .27, c = x + m / 2;
    [[['大圖是往上的嗎？'], ['不是'], ['先不買']], [['衝出去再回頭，守住了嗎？'], ['沒有'], ['繼續等']], [['又開始往上了嗎？'], ['還沒'], ['再等等']], [['賺的比賠的多嗎？'], ['沒有'], ['放掉']]].forEach(([q, n, a], i) => { const y = 6 + i * 78;
      g.rect(x, y, m, 50, 'var(--box)', 'var(--boxl)'); g.text(c, y + 31, q, 'b'); g.arrow(x + m, y + 25, sx - 3, y + 25); g.text((x + m + sx) / 2 - 2, y + 17, n, 'm');
      g.rect(sx, y + 5, sw, 40, 'none', 'var(--mute)'); g.text(sx + sw / 2, y + 30, a, 'm'); g.arrow(c, y + 50, c, y + 76); g.text(c + 12, y + 69, ['是'], 'm', 'start'); });
    g.rect(x, 318, m, 50, 'var(--hl)', 'var(--ink)'); g.text(c, 349, ['買，寫好兩個價格'], 'd');
    const h = (w - 14) / 2, l = x + h / 2, q = x + w - h / 2; g.line(c, 368, c, 386, 'var(--ink)', '', 1.8); g.line(l, 386, q, 386, 'var(--ink)', '', 1.8); g.arrow(l, 386, l, 410); g.arrow(q, 386, q, 410);
    [[x, l, 'var(--up)', ['漲到目標價'], ['賣掉，賺錢收工']], [x + w - h, q, 'var(--dn)', ['跌到認錯價'], ['賣掉，賠一點就走']]].forEach(([a, b, k, t, u]) => { g.rect(a, 412, h, 66, `color-mix(in srgb,${k} 20%,transparent)`, k); g.text(b, 439, t, 'b'); g.text(b, 463, u, 'm'); });
    g.text(g.W / 2, 502, ['覺得會跌的時候，全部反過來做'], 'm'); } },
  // 四步流程
  flow: { h: () => 384, draw(g) {
    const R = [['①', ['兩派站同一邊？', 'Both agree?'], ['先等', 'Wait']], ['②', ['有一派說可以進？', 'One trigger?'], ['繼續等', 'Wait more']], ['③', ['扣掉手續費還划算？', 'Worth it?'], ['放掉', 'Let it go']], ['④', ['止損、目標寫好了？', 'Exits set?'], ['先寫好', 'Write them']]];
    const w = Math.min(g.W - 32, 560), x = (g.W - w) / 2, nw = g.en ? 104 : 80;
    R.forEach(([n, q, no], i) => { const y = 16 + i * 76;
      g.rect(x, y, w - nw - 26, 50, 'var(--box)', 'var(--boxl)'); g.num(x + 22, y + 25, n); g.text(x + 42, y + 31, q, 'b', 'start');
      g.arrow(x + w - nw - 26, y + 25, x + w - nw - 3, y + 25); g.rect(x + w - nw, y + 5, nw, 40, 'none', 'var(--mute)'); g.text(x + w - nw / 2, y + 30, no, 'm');
      g.arrow(x + 22, y + 50, x + 22, y + 74); g.text(x + 34, y + 68, ['有', 'Yes'], 'm', 'start'); });
    g.rect(x, 320, w - nw - 26, 46, 'var(--hl)', 'var(--ink)'); g.text(x + (w - nw - 26) / 2, 349, ['下單', 'Place the order'], 'd'); } },
  // 三派的說法
  names: { h: () => 420, draw(g) {
    const R = [[['兩邊拉鋸', 'Back and forth'], [0,9,3,8,1,9,2], ['中樞', 'pivot zone'], ['兩邊堆滿止損', 'stops pile up'], ['高低點擠在一起', 'tight highs, lows']],
      [['推的人沒力了', 'Out of push'], [10,3,7,1,5], ['背馳', 'divergence'], ['掃低又收回來', 'sweep, return'], ['W 底的右腳', 'W, second low']],
      [['換另一邊當家', 'Side flips'], [6,1,4,0,10], ['超過反彈高點', 'above bounce'], ['突破轉向線', 'above turn line'], ['突破頸線', 'above neckline']],
      [['第一次回頭', 'First pullback'], [0,8,4,10], ['二買、三買', 'Buy 2, Buy 3'], ['回到缺口', 'back to the gap'], ['不用等', 'no need to wait']]];
    const pw = Math.min(150, g.W * .32), x0 = 16;
    R.forEach(([t, p, ...n], i) => { const y = 14 + i * 101;
      if (i) g.line(12, y - 6, g.W - 12, y - 6, 'var(--mute)', '2 5');
      g.poly(p.map((v, j) => [x0 + 8 + j * (pw - 24) / (p.length - 1), y + 56 - v * 4.6]), 'var(--ink)', 2.6); g.text(x0 + pw / 2 - 4, y + 82, t, 'k');
      [['結構派', 'Structure'], ['SMC 派', 'SMC'], ['形態學派', 'Patterns']].forEach((s, j) => { const Y = y + 22 + j * 27; g.text(x0 + pw + 8, Y, s, 'm', 'start'); g.text(x0 + pw + (g.en ? 78 : 72), Y, n[j], '', 'start'); }); }); } },
  // 五層週期
  frames: { h: () => 344, draw(g) {
    const R = [[['背景層', 'Background'], ['SMC 派看方向', 'SMC direction'], ['週線', 'Week'], ['日線', 'Day']], [['方向層', 'Direction'], ['結構派看方向', 'Structure direction'], ['日線', 'Day'], ['4 小時', '4h']], [['結構層', 'Structure'], ['找價位和目標', 'Prices and targets'], ['4 小時', '4h'], ['1 小時', '1h']], [['進場層', 'Entry'], ['結構派、SMC 派進場', 'Structure, SMC entry'], ['1 小時', '1h'], ['15 分', '15m']], [['型態層', 'Pattern'], ['形態學派進場', 'Pattern entry'], ['15 分', '15m'], ['5 分', '5m']]];
    const w = Math.min(g.W - 24, 620), x = (g.W - w) / 2, c = 58;
    g.text(x + w - c * 1.5, 24, ['甲組', 'Set A'], 'k'); g.text(x + w - c / 2, 24, ['乙組', 'Set B'], 'k');
    R.forEach((r, i) => { const y = 36 + i * 60, d = i * 9; g.rect(x + d, y, w - 2 * c - d - 6, 50, i < 2 ? 'var(--box)' : 'none', 'var(--boxl)'); g.text(x + d + 10, y + 21, r[0], 'b', 'start'); g.text(x + d + 10, y + 41, r[1], 'm', 'start');
      g.text(x + w - c * 1.5, y + 31, r[2], 'b'); g.text(x + w - c / 2, y + 31, r[3], 'b'); }); } },
  // 三派先後喊進場
  first: { h: () => 214, draw(g) {
    const a = g.en ? 84 : 78, b = g.W - 18, at = f => a + (b - a) * f;
    [[['結構派', 'Structure'], .28, 1], [['SMC 派', 'SMC'], .55, 0], [['形態學派', 'Patterns'], .78, 0]].forEach(([t, f, ok], i) => { const y = 52 + i * 54;
      g.text(12, y + 5, t, 'm', 'start'); g.line(a, y, b, y, 'var(--mute)', '2 5');
      if (ok) { g.dot(at(f), y); g.text(at(f), y - 15, ['先成交，算這筆', 'Filled first: use it'], 'k'); } else { g.cross(at(f), y); g.text(at(f), y - 14, ['撤單', 'Cancel'], 'm'); } });
    g.arrow(a, 196, b, 196); g.text(b, 188, ['時間', 'Time'], 'm', 'end'); } },
  // 賺賠比
  ladder: { h: () => 304, draw(g) {
    const m = g.W / 2, L = Math.max(14, m - 190), R = Math.min(g.W - 14, m + 190), y = { t: 34, e: 176, r: 196, s: 256 };
    g.rect(m - 34, y.t, 68, y.e - y.t, 'color-mix(in srgb,var(--up) 28%,transparent)', 'var(--up)'); g.rect(m - 34, y.e, 68, y.s - y.e, 'color-mix(in srgb,var(--dn) 28%,transparent)', 'var(--dn)');
    g.line(L, y.t, R, y.t, 'var(--ink)', '7 4'); g.line(L, y.e, R, y.e, 'var(--ink)'); g.line(L, y.r, R, y.r, 'var(--mute)', '2 5'); g.line(L, y.s, R, y.s, 'var(--ink)', '7 4');
    g.text(L, y.t - 8, ['第一目標', 'First target'], 'k', 'start'); g.text(L, y.e - 8, ['進場', 'Entry'], 'k', 'start'); g.text(R, y.r + 17, ['理由線', 'Reason line'], 'm', 'end'); g.text(L, y.s + 19, ['止損', 'Stop'], 'k', 'start');
    g.text(m + 46, 110, ['看對賺這麼多', 'Gain if right'], 'b', 'start'); g.text(m - 46, 230, ['看錯賠 1R', 'Loss: 1R'], 'b', 'end');
    g.text(m, 292, ['扣掉手續費，賺 ÷ 賠 要大於 1', 'After fees, gain ÷ loss must be above 1'], 'k'); } },
  // 手續費
  fees: { h: () => 214, draw(g) {
    const a = g.en ? 92 : 96, w = g.W - a - 70; g.text(12, 24, ['止損多遠', 'Stop'], 'm', 'start'); g.text(a + 4, 24, ['手續費吃掉多少', g.en && g.W < 420 ? 'Eaten by fees' : 'How much fees eat'], 'm', 'start');
    [['0.1%', .6], ['0.2%', .3], ['0.3%', .2], ['0.5%', .12]].forEach(([t, v], i) => { const y = 38 + i * 42; g.text(12, y + 21, [t, t], 'b', 'start'); g.rect(a, y, w * v / .6, 28, i ? 'var(--box)' : 'var(--dn)', i ? 'var(--boxl)' : 'var(--dn)'); g.text(a + w * v / .6 + 8, y + 20, [v.toFixed(2) + 'R', v.toFixed(2) + 'R'], 'b', 'start'); }); } },
  // 面積一樣＝賠的一樣
  size: { h: () => 250, draw(g) {
    const u = Math.min(1, (g.W - 40) / 340), x1 = g.W * .25, x2 = g.W * .72, b = 196, f = 'color-mix(in srgb,var(--dn) 24%,transparent)';
    const A = [x1, 60 * u, 140], B = [x2, 168 * u, 50];
    for (const [c, w, h] of [A, B]) { g.rect(c - w / 2, b - h, w, h, f, 'var(--dn)'); g.text(c, b - h / 2 + 5, ['賠 1%', '1%'], 'b'); }
    g.text(x1, b - 152, ['止損遠', 'Far stop'], 'k'); g.text(x2, b - 62, ['止損近', 'Near stop'], 'k'); g.text(x1, b + 24, ['買少一點', 'Buy less'], 'k'); g.text(x2, b + 24, ['可以買多一點', 'Can buy more'], 'k');
    g.text(g.W / 2, b + 46, ['寬＝買多少　高＝止損多遠', 'Width = size, height = stop distance'], 'm'); } },
  // 停手線
  guard: { h: () => 262, draw(g) {
    const a = g.en ? 100 : 92, w = Math.min(64, (g.W - a - 78) / 4);
    [[['今天', 'Today'], 2, 'R'], [['這週', 'This week'], 4, 'R'], [['同一段', 'Same move'], 2, ''], [['手上的單', 'Open'], 2, '']].forEach(([t, n, r], i) => { const y = 18 + i * 60;
      g.text(12, y + 26, t, 'b', 'start');
      for (let j = 0; j < n; j++) { g.rect(a + j * (w + 4), y, w, 40, i < 3 ? 'color-mix(in srgb,var(--dn) 26%,transparent)' : 'var(--box)', i < 3 ? 'var(--dn)' : 'var(--boxl)'); g.text(a + j * (w + 4) + w / 2, y + 26, i < 3 ? (r ? ['−1R', '−1R'] : ['虧', 'Loss']) : ['單', 'Trade'], 'm'); }
      const X = a + n * (w + 4) + 4; g.line(X, y - 5, X, y + 45, 'var(--ink)', '', 3); g.text(X + 8, y + 26, i < 3 ? ['停手', 'Stop'] : ['滿了', 'Full'], 'k', 'start'); }); } },
  // 交易紀錄
  log: { h: () => 318, draw(g) {
    const w = Math.min(g.W - 28, 460), x = (g.W - w) / 2; g.rect(x, 14, w, 290, 'var(--bg)', 'var(--ink)');
    [[['方向', 'Direction'], ['兩派都偏多', 'Both lean up']], [['誰喊進場', 'Trigger'], ['結構派，三買', 'Structure, Buy 3']], [['進場', 'Entry'], ['2,006.9', '2,006.9']], [['止損', 'Stop'], ['1,972.4', '1,972.4']], [['第一目標', 'First target'], ['2,069.9', '2,069.9']], [['淨 R', 'Net R'], ['1.7', '1.7']], [['結果', 'Result'], ['−1R，有照規則做', '−1R, rules followed']]].forEach(([k, v], i) => { const y = 14 + i * 41.4;
      if (i) g.line(x, y, x + w, y, 'var(--grid)', '', 1.5); g.text(x + 14, y + 27, k, 'm', 'start'); g.text(x + (g.en ? 112 : 100), y + 27, v, i === 6 ? 'k' : 'b', 'start'); }); } },
};
// 畫出來的進出場例子：p 轉折價；box 來回的區塊；buy/out [位置,價]；stop/goal 價；綠色是看對賺的、紅色是看錯賠的；no 表示不做
const trade = o => ({ h: () => 278, draw(g) {
  const p = o.p, n = p.length, R = 62, T = 40, B = 238, lo = Math.min(...p, o.stop ?? 1e9), hi = Math.max(...p, o.goal ?? 0), L = 16;
  const at = i => i + Math.max(0, i - n + 2) * 1.4, x = i => L + at(i) * (g.W - L - R - 6) / at(n - 1), y = v => T + (hi - v) / (hi - lo) * (B - T), end = x(n - 1);
  const put = (tx, ty, t, c, a = 'middle') => { const w = tw(t, 16); g.text(a === 'middle' ? Math.max(w / 2 + 4, Math.min(g.W - w / 2 - 4, tx)) : tx, ty, [t], c, a); };
  if (o.box) g.rect(x(o.box[0]), y(o.box[2]), x(o.box[1]) - x(o.box[0]), y(o.box[3]) - y(o.box[2]), 'var(--box)', 'var(--boxl)');
  if (o.buy) { const [i, v] = o.buy, X = x(i), w = (o.out ? x(o.out[0]) : end) - X, area = (a, b, c) => g.rect(X, Math.min(y(a), y(b)), w, Math.abs(y(a) - y(b)), `color-mix(in srgb,${c} 24%,transparent)`, c);
    area(v, o.goal, 'var(--up)'); area(v, o.stop, 'var(--dn)');
    for (const [q, t] of [[o.goal, '目標價'], [o.stop, '認錯價']]) { g.line(X, y(q), end + 4, y(q), 'var(--mute)', '2 5'); g.text(end + 8, y(q) + 5, [t], 'm', 'start'); } }
  if (o.line) g.line(x(o.line[1]), y(o.line[0]), x(o.line[2]), y(o.line[0]), 'var(--ink)', '7 4');
  g.poly(p.map((v, i) => [x(i), y(v)]), 'var(--ink)', 2.8);
  for (const [i, t, side] of o.say || []) { const low = side ? side > 0 : (p[i - 1] ?? p[i + 1]) > p[i]; g.dot(x(i), y(p[i])); put(x(i), y(p[i]) + (low ? 27 : -15), t, 'k'); }
  const spot = (q, t) => { g.dot(x(q[0]), y(q[1])); put(x(q[0]) - 13, y(q[1]) + 5, t, 'k', 'end'); };
  if (o.buy) spot(o.buy, o.short ? '先賣' : o.no ? '想買' : '買'); if (o.out) spot(o.out, o.short ? '買回來' : '賣');
} });
const UPS = { p: [100,160,120,158,122,240,172,192,176,250], box: [1,4,158,122], buy: [8.24,194], out: [8.86,240], stop: 170, goal: 240, say: [[5,'衝出去'],[6,'守住了']] };
Object.assign(PIC, {
  x1: trade(UPS),
  x2: trade({ ...UPS, short: 1, p: UPS.p.map(v => 340 - v), box: [1,4,218,182], buy: [8.24,146], out: [8.86,100], stop: 170, goal: 100, say: [[5,'跌出去'],[6,'彈不回去']] }),
  x3: trade({ p: [270,175,215,140,255,165,196,178,262], buy: [7.24,198], out: [7.92,255], stop: 163, goal: 255, say: [[3,'跌不動了'],[5,'沒再破底']] }),
  x4: trade({ p: [220,150,188,138,192,168,232], line: [150,.6,4.2], buy: [5,168], out: [5.81,220], stop: 136, goal: 220, say: [[3,'跌破又拉回']] }),
  x5: trade({ p: [258,110,200,135,198,155,199,168,270], line: [200,1.6,7.4], buy: [7.34,203], out: [7.88,258], stop: 166, goal: 258, say: [[2,'一'],[4,'二'],[6,'三']] }),
  x6: trade({ p: [255,130,180,133,262], line: [180,1.5,3.5], buy: [3.39,183], out: [3.95,255], stop: 128, goal: 255, say: [[1,'第一隻腳'],[3,'第二隻腳']] }),
  x7: trade({ p: [100,160,120,158,122,240,172,192,176,206,150], box: [1,4,158,122], buy: [8.6,194], out: [9.64,170], stop: 170, goal: 240, say: [[5,'衝出去']] }),
  x8: trade({ no: 1, p: [100,160,120,158,122,220,138,170,118], box: [1,4,158,122], say: [[5,'衝出去'],[6,'掉回裡面']] }),
  x9: trade({ no: 1, p: [100,160,120,158,122,212,168,204,172,210,184], box: [1,4,158,122], buy: [8.9,206], stop: 166, goal: 212, say: [[5,'衝出去']] }),
});
function drawPic(svg, P) {
  const W = svg.clientWidth; if (!W) return;
  const en = LANG === 'en', H = P.h(W); let s = '';
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), sw = (d, w) => `stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}`;
  const g = { W, H, en,
    rect: (x, y, w, h, f, c) => { s += `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${h}" rx="4" fill="${f}" stroke="${c}" stroke-width="1.6"/>`; },
    line: (a, b, c, d, col, dash, w = 1.6) => { s += `<path d="M${a} ${b}L${c} ${d}" fill="none" stroke="${col}" ${sw(dash, w)}/>`; },
    poly: (p, col, w) => { s += `<polyline points="${p.map(q => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; },
    arrow: (a, b, c, d) => { const t = Math.atan2(d - b, c - a), q = k => `${c - 7 * Math.cos(t + k)} ${d - 7 * Math.sin(t + k)}`; s += `<path d="M${a} ${b}L${c} ${d}M${q(.5)}L${c} ${d}L${q(-.5)}" fill="none" stroke="var(--ink)" stroke-width="1.8"/>`; },
    dot: (x, y) => { s += `<circle cx="${x}" cy="${y}" r="7" class="dot" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"/>`; },
    cross: (x, y) => { s += `<path d="M${x - 6} ${y - 6}l12 12m0-12l-12 12" stroke="var(--dn)" stroke-width="3"/>`; },
    num: (x, y, n) => { s += `<circle cx="${x}" cy="${y}" r="13" fill="var(--hl)" stroke="var(--ink)" stroke-width="1.6"/><text x="${x}" y="${y + 5}" text-anchor="middle" style="fill:#12201f;stroke:none;font-size:15px;font-weight:700">${'①②③④'.indexOf(n) + 1}</text>`; },
    text: (x, y, t, c = '', a = 'middle') => { s += `<text x="${x}" y="${y}" text-anchor="${a}" class="${c === 'k' || c === 'm' ? c : ''}"${c === 'b' ? ' style="font-weight:700"' : c === 'd' ? ' style="fill:#12201f;stroke:none;font-weight:700;font-size:17px"' : ''}>${esc(en ? t[1] : t[0])}</text>`; } };
  P.draw(g); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
