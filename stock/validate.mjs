/** 策略驗證報告頁＋各頁共用的「驗證等級」標籤。資料來自 validation-data.mjs（2026-10-14 計算）。 */
import {VALIDATION as V} from './validation-data.mjs?v=7.70';
import {robustHTML,bindRobust,ROBUST as RB} from './robust-view.mjs?v=7.70';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=v=>v==null?'—':`${v>=0?'+':''}${v.toFixed(2)}R`;
const P=v=>v==null?'—':(v*100).toFixed(0)+'%';
const N=v=>(v??0).toLocaleString('zh-TW');
export const isCryptoSym=t=>/-(USD|USDT)$/.test(t)||t.startsWith('CRYPTO:');

/** 預先訂好的判定規則（樣本外 ≥ 20 筆才判定）。 */
export function judge(st){
  if(!st||!st.n||st.n<20)return {level:'樣本不足',tone:'flat'};
  const p=st.p??1;
  if(st.ev>0&&st.lo>0&&p<0.05)return {level:'證據強',tone:'good'};
  if(st.ev>0&&(st.lo>0||p<0.1))return {level:'證據中等',tone:'mid'};
  if(st.ev>0)return {level:'證據弱',tone:'weak'};
  return {level:'未通過',tone:'bad'};
}
const line=st=>`${N(st.n)} 筆 · 平均 ${R(st.ev)}（95% 信賴區間 ${R(st.lo)}～${R(st.hi)}）`;

/** 依標的類型、週期、方向挑對應的驗證結果。side：1 多、-1 空、0 合計。 */
export function badgeFor(strat,symbol,tf,side=0){
  const crypto=isCryptoSym(symbol),tw=/\.TWO?$/.test(symbol);
  let st=null,ctx='',extra='';
  if(strat==='LRC'){
    if(crypto&&tf==='4h'){const h=V.crypto.LRC.holdout;st=side===1?h.long:side===-1?h.short:h.ALL;ctx=`加密貨幣 4H 保留幣${side===1?'多單':side===-1?'空單':''}`;if(side===-1)extra=`空單優勢接近 0，去掉最大 ${RB.tail.LRC.holdout.short.breakEven} 筆就轉負。`;}
    else if(!crypto&&tf==='1d'){const s=V.stocks.LRC;st=side===1?s.long:side===-1?s.short:(tw?s.tw:s.us);ctx=`股票日線${side===1?'多單':side===-1?'空單':tw?'（台股）':'（美股）'}`;if(side!==1)extra='股票上的空單長期虧損，建議只做多。';}
  }else if(strat==='HSO'){
    if(crypto&&tf==='4h'){st=V.crypto.HSO.holdout.ALL;ctx='加密貨幣 4H 保留幣';extra=`但 2025 年起保留幣為 ${R(V.crypto.HSO.holdout.P2.ev)}，近期轉弱。`;}
    else if(!crypto&&tf==='1d'){st=tw?V.stocks.HSO.tw:V.stocks.HSO.us;ctx=`股票日線（${tw?'台股':'美股'}）`;extra='隨機進場同樣賺錢，代表時機沒有優勢，報酬主要來自長期上漲。';}
  }else if(strat==='SMC'){
    if(crypto){st=V.crypto.SMC.all.ALL;ctx='加密貨幣 4H';}
    else{st=tw?V.stocks.SMC.tw:V.stocks.SMC.us;ctx=`股票日線（${tw?'台股':'美股'}）`;}
  }
  if(!st)return {level:'未驗證',tone:'flat',text:'這個週期沒有做驗證（已驗證：加密貨幣 4H、股票日線）。'};
  const j=judge(st);
  return {...j,text:`${ctx}：${line(st)}。${extra}`,st};
}
export const badgeHTML=b=>`<button type="button" class="val-badge ${b.tone}" data-action="jumpValidate" title="查看驗證報告"><b>驗證：${esc(b.level)}</b><span>${esc(b.text)}</span></button>`;

// ---------- 報告頁 ----------
const GROUPS=[['P0','2019–2021（兩套都沒用過）'],['P1','2022–2024'],['P2','2025–2026'],['ALL','全期'],['long','全期多單'],['short','全期空單']];
function rowsFor(block,keys){return keys.filter(([k])=>block[k]).map(([k,lab])=>{const s=block[k],j=judge(s);return `<tr><td class="strong">${lab}</td><td>${N(s.n)}</td><td class="${s.ev>0?'good':'bad'}">${R(s.ev)}</td><td>${R(s.lo)}～${R(s.hi)}</td><td>${s.t?.toFixed(2)??'—'}</td><td>${P(s.win)}</td><td>${R(s.base)}</td><td>${s.p==null?'—':s.p<0.001?'< 0.001':s.p.toFixed(3)}</td><td><span class="vtag ${j.tone}">${j.level}</span></td></tr>`;}).join('');}
const HEAD='<thead><tr><th>期間／方向</th><th>筆數</th><th>期望值</th><th>95% 信賴區間</th><th>t</th><th>勝率</th><th>隨機進場</th><th>p</th><th>判定</th></tr></thead>';
function forest(strat){
  const d=V.perCoin[strat],coins=Object.keys(d),W=560,rowH=24,top=26,H=top+coins.length*rowH+24,L=70,Rt=W-20;
  const vals=coins.flatMap(c=>[d[c].lo,d[c].hi]),mn=Math.min(-0.3,...vals),mx=Math.max(0.3,...vals);
  const x=v=>L+(v-mn)/(mx-mn)*(Rt-L);
  const ticks=[];const step=(mx-mn)>3?1:(mx-mn)>1.2?0.5:0.25;for(let v=Math.ceil(mn/step)*step;v<=mx+1e-9;v+=step)ticks.push(+v.toFixed(2));
  return `<svg class="forest" viewBox="0 0 ${W} ${H}" role="img" aria-label="${strat} 各幣種期望值與 95% 信賴區間">
   ${ticks.map(v=>`<line x1="${x(v)}" x2="${x(v)}" y1="${top-8}" y2="${H-20}" class="${v===0?'zero':'grid'}"/><text x="${x(v)}" y="${H-6}" text-anchor="middle" class="tick">${v>0?'+':''}${v}R</text>`).join('')}
   ${coins.map((c,i)=>{const s=d[c],y=top+i*rowH+rowH/2,hold=!['BTC','ETH','SOL'].includes(c);const tone=s.lo>0?'pos':s.hi<0?'neg':'mixed';
     return `<text x="${L-10}" y="${y+4}" text-anchor="end" class="lab${hold?' hold':''}">${c}</text><line x1="${x(s.lo)}" x2="${x(s.hi)}" y1="${y}" y2="${y}" class="ci ${tone}"/><circle cx="${x(s.ev)}" cy="${y}" r="4.5" class="pt ${tone}"/>`;}).join('')}
   <text x="${L}" y="14" class="cap">● 期望值　— 95% 信賴區間　粗體＝設計時用過的幣，其餘為保留幣</text></svg>`;
}
export function renderValidation(mount){
  const cell=(st,label='')=>{const j=judge(st);return `<td><span class="vtag ${j.tone}">${j.level}</span><b class="vnum">${R(st.ev)}</b>${label?`<small>${label}</small>`:''}</td>`;};
  const C=V.crypto,S=V.stocks;
  mount.innerHTML=`
  <section class="card vsimple"><div class="table-scroller"><table class="table vsum-t"><thead><tr><th>策略</th><th>加密貨幣 4H</th><th>股票日線</th><th>建議</th></tr></thead><tbody>
   <tr><td class="strong">LRC 通道突破</td>${cell(C.LRC.holdout.ALL)}<td><div class="vpair"><span class="vtag ${judge(S.LRC.long).tone}">${judge(S.LRC.long).level}</span><b class="vnum">${R(S.LRC.long.ev)}</b><small>多單</small></div><div class="vpair"><span class="vtag ${judge(S.LRC.short).tone}">${judge(S.LRC.short).level}</span><b class="vnum">${R(S.LRC.short.ev)}</b><small>空單</small></div></td><td class="vrec good">可參考<small>股票只看多單</small></td></tr>
   <tr><td class="strong">HSO 精簡版</td>${cell(C.HSO.holdout.ALL)}${cell(S.HSO.tw,'台股')}<td class="vrec good">可參考</td></tr>
   <tr><td class="strong">SMC 共振</td>${cell(C.SMC.all.ALL)}${cell(S.SMC.tw,'台股')}<td class="vrec bad">僅供學習</td></tr>
  </tbody></table></div><p class="vfoot">每筆平均報酬，以 R 計 · ${V.generated}</p></section>
  <details class="card vdetails"><summary>研究數據</summary>
  ${['LRC','HSO','SMC'].map(s=>`<section class="vtable"><h2>${s==='LRC'?'LRC 通道突破':s==='HSO'?'HSO 精簡版':'SMC 共振規則'} · 加密貨幣 4H</h2>
   <h3>設計幣（BTC、ETH、SOL）</h3><div class="table-scroller"><table class="table vt">${HEAD}<tbody>${rowsFor(V.crypto[s].design,GROUPS)}</tbody></table></div>
   <h3>保留幣（BNB、XRP、ADA、DOGE、AVAX、LINK、LTC）</h3><div class="table-scroller"><table class="table vt">${HEAD}<tbody>${rowsFor(V.crypto[s].holdout,GROUPS)}</tbody></table></div>
   <h3>各幣全期</h3>${forest(s)}</section>`).join('')}
  <section class="vtable"><h2>股票日線</h2>
   ${['LRC','HSO','SMC'].map(s=>`<h3>${s}</h3><div class="table-scroller"><table class="table vt">${HEAD.replace('期間／方向','市場／方向')}<tbody>${rowsFor(V.stocks[s],[['tw','台股'],['us','美股'],['long','多單'],['short','空單']])}</tbody></table></div>`).join('')}</section>
  ${robustHTML({lean:true})}
  </details>`;
  bindRobust(mount);
}
export const badgeShortHTML=b=>`<button type="button" class="vtag vtag-btn ${b.tone}" data-action="jumpValidate" title="${esc(b.text)}">驗證：${esc(b.level)}</button>`;
