// 實際走勢圖：每一根都是交易所的歷史 K 線，資料在 real-data.js 的 REAL。
// k 每根 [開,高,低,收]；path 連起來的轉折點 [根,價]；box 區間 [起,迄,上,下,名稱]；
// line 水平線 [價,起,迄,名稱,淡色]；mark 標記 [根,價,名稱,在下方]；after 答完才出現的標記；tag 只有字 [根,價,字,對齊]；cut 練習題先畫到第幾根；macd 柱
const fmtP = v => v.toLocaleString('en-US', { maximumFractionDigits: v < 1000 ? 1 : 0 });
function drawReal(svg, S, o = {}) {
  const W = svg.clientWidth; if (!W) return;
  const n = S.k.length, upto = o.upto ?? S.show ?? n - 1, m = S.macd ? 74 : 0, H = Math.round(Math.min(400, Math.max(300, W * .5))) + m;
  const lines = (S.line || []).filter(l => l[1] <= upto), R = Math.max(50, S.pad ? tw(S.pad, 13) + 12 : 0, ...lines.map(l => tw(tr(l[3]), 13) + 12)), L = 8, T = 32, B = 46 + m;
  const cw = (W - L - R) / n, x = i => L + (i + .5) * cw;
  const seen = S.k.slice(0, upto + 1), all = S.steady ? S.k : seen, lv = lines.map(l => l[0]); // 練習題只用看得到的部分定比例，不洩漏後面；steady 讓每一步的比例不變
  const lo = Math.min(...all.map(k => k[2]), ...lv), hi = Math.max(...all.map(k => k[1]), ...lv);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  let s = '';
  const text = (tx, ty, t, c = '', a = 'middle') => {
    const w = tw(t, c === 'm' ? 13 : c === 'k' ? 15 : 14); let l = a === 'middle' ? tx - w / 2 : a === 'end' ? tx - w : tx;
    s += `<text x="${Math.max(4, Math.min(W - w - 3, l)).toFixed(1)}" y="${ty.toFixed(1)}" class="${c}">${t}</text>`; };
  const later = [];
  for (const [a, b, h, l, t] of S.box || []) if (a <= upto) {
    const e = Math.min(b, upto);
    s += `<rect x="${x(a) - cw / 2}" y="${y(h)}" width="${(e - a + 1) * cw}" height="${Math.max(2, y(l) - y(h))}" fill="var(--box)" stroke="var(--boxl)" stroke-width="1.5"/>`;
    if (t) later.push(() => text((x(a) + x(e)) / 2, y(l) + 17, tr(t), 'm'));
  }
  seen.forEach((k, i) => {
    const c = k[3] >= k[0] ? 'var(--up)' : 'var(--dn)', w = Math.max(1.6, Math.min(12, cw * .68)), t = y(Math.max(k[0], k[3]));
    s += `<path d="M${x(i).toFixed(1)} ${y(k[1]).toFixed(1)}V${y(k[2]).toFixed(1)}" stroke="${c}" stroke-width="1.2"/><rect x="${(x(i) - w / 2).toFixed(1)}" y="${t.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1.2, y(Math.min(k[0], k[3])) - t).toFixed(1)}" fill="${c}"/>`;
  });
  const P = (S.path || []).filter(p => p[0] <= upto);
  if (P.length > 1) s += `<polyline points="${P.map(p => x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round" opacity=".8"/>`;
  // 右側文字太近時往下錯開
  const tags = lines.map(l => ({ l, y: y(l[0]) + 4.5 })).sort((a, b) => a.y - b.y);
  tags.forEach((t, i) => { if (i && t.y - tags[i - 1].y < 15) t.y = tags[i - 1].y + 15; });
  for (const { l: [v, a, b, t, soft], y: ty } of tags) {
    s += `<path d="M${x(a)} ${y(v)}H${W - R + 2}" stroke="var(${soft ? '--mute' : '--ink'})" stroke-width="1.4" stroke-dasharray="${soft ? '2 5' : '7 4'}"/>`;
    later.push(() => text(W - R + 5, ty, tr(t), 'm', 'start'));
  }
  if (S.macd) {
    const mid = H - 62, big = Math.max(...S.macd.map(Math.abs));
    s += `<path d="M${L} ${mid}H${W - R}" stroke="var(--mute)"/>`;
    S.macd.slice(0, upto + 1).forEach((v, i) => { const h = Math.abs(v) / big * 34; s += `<rect x="${(x(i) - cw * .34).toFixed(1)}" y="${(v > 0 ? mid - h : mid).toFixed(1)}" width="${(cw * .68).toFixed(1)}" height="${Math.max(.8, h).toFixed(1)}" fill="var(${v > 0 ? '--up' : '--dn'})"/>`; });
    text(W - R + 5, mid + 4, 'MACD', 'm', 'start');
  }
  for (const [i, v, t, below, dy = 0] of [...S.mark || [], ...(upto === n - 1 && S.after || [])]) if (i <= upto) {
    const cx = x(i), cy = y(v), no = '①②③④⑤'.indexOf(t) + 1;
    if (no) { later.push(() => { const Y = cy + (below ? 17 : -17) + dy; s += `<circle cx="${cx}" cy="${Y}" r="9" fill="var(--hl)" stroke="var(--ink)" stroke-width="1.6"/><text x="${cx}" y="${Y + 4.5}" text-anchor="middle" style="fill:#12201f;stroke:none;font-size:12px;font-weight:700">${no}</text>`; }); continue; }
    later.push(() => { s += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="var(--hl)" stroke="var(--ink)" stroke-width="1.6"/>`; text(cx, below ? cy + 22 + dy : cy - 11 + dy, tr(t), 'k'); });
  }
  for (const [i, v, t, a = 'middle'] of S.tag || []) if (i <= upto) later.push(() => text(x(i), y(v), tr(t), 'k', a));
  later.forEach(f => f());
  text(L, H - 8, S.from, 'm', 'start'); text(W - R, H - 8, S.to, 'm', 'end');
  svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
