/** 策略驗證頁：穩健性補充分析（2026-10-15）。資料來自 robustness-data.mjs。 */
import {ROBUST as X} from './robustness-data.mjs?v=7.40';

const R=v=>v==null?'—':`${v>=0?'+':''}${v.toFixed(2)}R`;
const R3=v=>v==null?'—':`${v>=0?'+':''}${v.toFixed(3)}R`;
const R1=v=>v==null?'—':`${v>=0?'+':''}${v.toFixed(1)}R`;
const P=v=>v==null?'—':(v*100).toFixed(0)+'%';
const P1=v=>v==null?'—':(v*100).toFixed(1)+'%';
const N=v=>(v??0).toLocaleString('zh-TW');
const DESIGN=['BTC','ETH','SOL'];
const COL={design:'#2a78d6',holdout:'#eb6834'};

/** 發散色：正＝綠、負＝紅、接近 0＝灰；文字一律用正文色，正負號另外標示。 */
function heat(ev,cap){
  if(ev==null)return 'background:#f8fafc';
  const a=Math.min(1,Math.abs(ev)/cap);
  if(Math.abs(ev)<cap*0.06)return 'background:#f1f5f9';
  return ev>0?`background:rgba(15,159,136,${(0.1+a*0.42).toFixed(2)})`:`background:rgba(224,68,92,${(0.1+a*0.42).toFixed(2)})`;
}
const cls=v=>v==null?'':v>0?'good':'bad';

// ---------- 1. 極端獲利依賴 ----------
function tailTable(){
  const T=X.tail,rows=[['LRC 設計幣 · 多單',T.LRC.design.long],['LRC 設計幣 · 空單',T.LRC.design.short],['LRC 設計幣 · 合計',T.LRC.design.all],
    ['LRC 保留幣 · 多單',T.LRC.holdout.long],['LRC 保留幣 · 空單',T.LRC.holdout.short],['LRC 保留幣 · 合計',T.LRC.holdout.all],['HSO 設計幣',T.HSO.design],['HSO 保留幣',T.HSO.holdout]];
  const share=v=>v==null?'—':v>1?`${(v*100).toFixed(0)}%（其餘合計虧損）`:P(v);
  return `<div class="table-scroller"><table class="table vt rt"><thead><tr><th>組別</th><th>筆數</th><th>期望值</th><th>中位數</th><th>最大單筆</th><th>去最大 1 筆</th><th>去 3 筆</th><th>去 5 筆</th><th>去最大 1%</th><th>去最大 5%</th><th>前 10% 交易佔總 R</th><th>去掉幾筆就轉負</th></tr></thead><tbody>
   ${rows.map(([k,s])=>`<tr><td class="strong">${k}</td><td>${N(s.n)}</td><td class="${cls(s.ev)}">${R(s.ev)}</td><td>${R(s.median)}</td><td>${R1(s.maxR)}</td><td class="${cls(s.drop1)}">${R(s.drop1)}</td><td class="${cls(s.drop3)}">${R(s.drop3)}</td><td class="${cls(s.drop5)}">${R(s.drop5)}</td><td class="${cls(s.drop1p)}">${R(s.drop1p)}<small>（${s.k1p} 筆）</small></td><td class="${cls(s.drop5p)}">${R(s.drop5p)}<small>（${s.k5p} 筆）</small></td><td>${share(s.top10Share)}</td><td><b>${s.breakEven} 筆</b><small>（${P1(s.breakEvenPct)}）</small></td></tr>`).join('')}
  </tbody></table></div>`;
}

// ---------- 2. 時間穩定性 ----------
function yearTable(){
  const S=X.stability,rows=[['LRC 設計幣',S.LRC.design,0.6],['LRC 保留幣',S.LRC.holdout,0.6],['LRC 保留幣 · 多單',S.LRC.holdout_long,0.6],['LRC 保留幣 · 空單',S.LRC.holdout_short,0.6],['HSO 設計幣',S.HSO.design,2],['HSO 保留幣',S.HSO.holdout,2]];
  const years=[2019,2020,2021,2022,2023,2024,2025,2026];
  return `<div class="table-scroller"><table class="table vt yt"><thead><tr><th>組別</th>${years.map(y=>`<th>${y}${y===2026?'<small>（至 10/15）</small>':''}</th>`).join('')}<th>負的年數</th></tr></thead><tbody>
   ${rows.map(([k,s,cap])=>{const m=new Map(s.years.map(y=>[y.y,y]));const neg=s.years.filter(y=>y.ev<=0).length;
     return `<tr><td class="strong">${k}</td>${years.map(y=>{const v=m.get(y);return v?`<td style="${heat(v.ev,cap)}"><b>${R(v.ev)}</b><small>${v.n} 筆</small></td>`:'<td>—</td>';}).join('')}<td><b>${neg}</b> / ${s.years.length}</td></tr>`;}).join('')}
  </tbody></table></div>`;
}
function clusterTable(){
  const S=X.stability,rows=[['LRC 設計幣',S.LRC.design],['LRC 保留幣',S.LRC.holdout],['LRC 保留幣 · 多單',S.LRC.holdout_long],['LRC 保留幣 · 空單',S.LRC.holdout_short],['HSO 設計幣',S.HSO.design],['HSO 保留幣',S.HSO.holdout]];
  return `<div class="table-scroller"><table class="table vt"><thead><tr><th>組別</th><th>逐筆重抽樣 95% 區間</th><th>以月分群 95% 區間</th><th>t（分群）</th><th>設計效應</th><th>有效樣本數</th><th>判讀</th></tr></thead><tbody>
   ${rows.map(([k,s])=>{const c=s.cluster,pos=c.lo>0;return `<tr><td class="strong">${k}</td><td>${R(c.iidLo)}～${R(c.iidHi)}</td><td><b>${R(c.lo)}～${R(c.hi)}</b></td><td>${c.t.toFixed(2)}</td><td>${c.deff.toFixed(2)}</td><td>${N(c.nEff)}<small>／${N(s.years.reduce((a,y)=>a+y.n,0))}</small></td><td><span class="vtag ${pos?'good':'bad'}">${pos?'下界仍 > 0':'區間含 0'}</span></td></tr>`;}).join('')}
  </tbody></table></div>`;
}
/** 滾動 12 個月期望值折線（設計幣 vs 保留幣），含十字線提示。 */
function rollChart(id,strat){
  const d=X.stability[strat].design.roll,h=X.stability[strat].holdout.roll,L=d.ev.length;
  const [sy,sm]=d.start.split('-').map(Number),label=i=>{const m=sm-1+i;return `${sy+Math.floor(m/12)}-${String(m%12+1).padStart(2,'0')}`;};
  const W=640,H=230,pl=48,pr=78,pt=14,pb=26,pw=W-pl-pr,ph=H-pt-pb;
  const vals=[...d.ev,...h.ev].filter(v=>v!=null),mn=Math.min(0,...vals),mx=Math.max(...vals);
  const step=(mx-mn)>2?1:(mx-mn)>1?0.5:0.25,lo=Math.floor(mn/step)*step,hi=Math.ceil(mx/step)*step;
  const x=i=>pl+i/(L-1)*pw,y=v=>pt+(hi-v)/(hi-lo)*ph;
  const path=a=>{let s='',on=false;a.forEach((v,i)=>{if(v==null){on=false;return;}s+=`${on?'L':'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;on=true;});return s;};
  const ticks=[];for(let v=lo;v<=hi+1e-9;v+=step)ticks.push(+v.toFixed(2));
  const yrs=[];for(let i=0;i<L;i++)if(label(i).endsWith('-01'))yrs.push(i);
  const end=(a,col,name)=>{let i=a.length-1;while(i>0&&a[i]==null)i--;return `<text x="${x(i)+6}" y="${y(a[i])+4}" class="dl" style="fill:${col}">${name}</text>`;};
  return `<figure class="rchart" id="${id}" data-strat="${strat}">
   <figcaption><span class="lg2"><i style="background:${COL.design}"></i>設計幣（BTC、ETH、SOL）</span><span class="lg2"><i style="background:${COL.holdout}"></i>保留幣（7 個）</span></figcaption>
   <div class="rwrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${strat} 滾動 12 個月期望值，設計幣與保留幣" tabindex="0">
    ${ticks.map(v=>`<line x1="${pl}" x2="${pl+pw}" y1="${y(v)}" y2="${y(v)}" class="${v===0?'zero':'grid'}"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end" class="tick">${v>0?'+':''}${v}R</text>`).join('')}
    ${yrs.map(i=>`<text x="${x(i)}" y="${H-8}" text-anchor="middle" class="tick">${label(i).slice(0,4)}</text>`).join('')}
    <path d="${path(d.ev)}" class="ln" style="stroke:${COL.design}"/><path d="${path(h.ev)}" class="ln" style="stroke:${COL.holdout}"/>
    ${end(d.ev,COL.design,'設計幣')}${end(h.ev,COL.holdout,'保留幣')}
    <line class="guide" x1="0" x2="0" y1="${pt}" y2="${pt+ph}" visibility="hidden"/>
    <circle class="dot d1" r="4.5" style="fill:${COL.design}" visibility="hidden"/><circle class="dot d2" r="4.5" style="fill:${COL.holdout}" visibility="hidden"/>
    <rect class="hit" x="${pl}" y="${pt}" width="${pw}" height="${ph}"/>
   </svg><div class="rtip" hidden></div></div></figure>`;
}
function bindRoll(fig){
  const strat=fig.dataset.strat,d=X.stability[strat].design.roll,h=X.stability[strat].holdout.roll,L=d.ev.length;
  const svg=fig.querySelector('svg'),hit=fig.querySelector('.hit'),tip=fig.querySelector('.rtip'),g=fig.querySelector('.guide'),d1=fig.querySelector('.d1'),d2=fig.querySelector('.d2');
  const [sy,sm]=d.start.split('-').map(Number),label=i=>{const m=sm-1+i;return `${sy+Math.floor(m/12)}-${String(m%12+1).padStart(2,'0')}`;};
  const vb=svg.viewBox.baseVal,pl=+hit.getAttribute('x'),pw=+hit.getAttribute('width'),pt=+hit.getAttribute('y'),ph=+hit.getAttribute('height');
  const vals=[...d.ev,...h.ev].filter(v=>v!=null),mn=Math.min(0,...vals),mx=Math.max(...vals);
  const step=(mx-mn)>2?1:(mx-mn)>1?0.5:0.25,lo=Math.floor(mn/step)*step,hi=Math.ceil(mx/step)*step;
  const X_=i=>pl+i/(L-1)*pw,Y=v=>pt+(hi-v)/(hi-lo)*ph;
  let cur=L-1;
  const show=i=>{
    cur=Math.max(0,Math.min(L-1,i));const xx=X_(cur);
    g.setAttribute('x1',xx);g.setAttribute('x2',xx);g.setAttribute('visibility','visible');
    for(const [c,a] of [[d1,d.ev],[d2,h.ev]]){if(a[cur]==null)c.setAttribute('visibility','hidden');else{c.setAttribute('cx',xx);c.setAttribute('cy',Y(a[cur]));c.setAttribute('visibility','visible');}}
    tip.replaceChildren();
    const head=document.createElement('div');head.className='th';head.textContent=`${label(cur)} 往回 12 個月`;tip.append(head);
    for(const [name,a,col] of [['設計幣',d,COL.design],['保留幣',h,COL.holdout]]){
      const row=document.createElement('div');row.className='tr';
      const sw=document.createElement('i');sw.style.background=col;
      const v=document.createElement('b');v.textContent=a.ev[cur]==null?'—':R(a.ev[cur]);
      const t=document.createElement('span');t.textContent=`${name} · ${a.n[cur]} 筆`;
      row.append(sw,v,t);tip.append(row);
    }
    tip.hidden=false;
    const box=svg.getBoundingClientRect(),sx=box.width/vb.width,left=xx*sx;
    tip.style.left=`${Math.min(Math.max(4,left+12),box.width-tip.offsetWidth-4)}px`;tip.style.top='8px';
  };
  const hide=()=>{tip.hidden=true;g.setAttribute('visibility','hidden');d1.setAttribute('visibility','hidden');d2.setAttribute('visibility','hidden');};
  hit.addEventListener('pointermove',ev=>{const box=svg.getBoundingClientRect(),vx=(ev.clientX-box.left)/box.width*vb.width;show(Math.round((vx-pl)/pw*(L-1)));});
  hit.addEventListener('pointerleave',hide);
  svg.addEventListener('focus',()=>show(cur));svg.addEventListener('blur',hide);
  svg.addEventListener('keydown',ev=>{if(ev.key==='ArrowLeft'){ev.preventDefault();show(cur-1);}else if(ev.key==='ArrowRight'){ev.preventDefault();show(cur+1);}});
}

// ---------- 3. 組合層級風險 ----------
function portfolioHTML(){
  const p=X.portfolio,L=p.LRC.conc,H=p.HSO.conc;
  const row=(k,f)=>`<tr><td class="strong">${k}</td><td>${f(L,'LRC')}</td><td>${f(H,'HSO')}</td></tr>`;
  const conc=`<div class="table-scroller"><table class="table vt"><thead><tr><th>10 個幣同時跑</th><th>LRC</th><th>HSO</th></tr></thead><tbody>
   ${row('平均同時持倉',c=>`${c.avgOpen.toFixed(1)} 檔`)}
   ${row('≥ 3 檔同時持倉的時間',c=>P(c.ge3))}
   ${row('≥ 5 檔同時持倉的時間',c=>P(c.ge5))}
   ${row('最多同時持倉（同方向）',c=>`${c.maxOpen} 檔（${c.maxSame} 檔同方向）`)}
   ${row('同一根 K 棒最多停損',c=>`${c.maxStopsSameBar} 筆`)}
   ${row('≥ 3 筆同時停損的 K 棒',c=>`${c.barsWith3Stops} 根`)}
   ${row('最差單日合計',c=>`<span class="bad">${R1(c.worstDay)}</span><small>${c.worstDayAt}</small>`)}
   ${row('最差 7 日合計',c=>`<span class="bad">${R1(c.worstWeek)}</span><small>至 ${c.worstWeekAt}</small>`)}
   ${row('最差單月合計',c=>`<span class="bad">${R1(c.worstMonth)}</span><small>${c.worstMonthAt}</small>`)}
   ${row('各幣每月 R 平均兩兩相關',c=>c.avgPairCorr.toFixed(2))}
  </tbody></table></div>`;
  const sims=[['LRC · 不設上限',p.LRC.uncapped],['LRC · 總風險上限 5%',p.LRC.cap5],['HSO · 不設上限',p.HSO.uncapped],['HSO · 總風險上限 5%',p.HSO.cap5]];
  const sim=`<div class="table-scroller"><table class="table vt"><thead><tr><th>每筆 1% 帳戶風險</th><th>進場筆數</th><th>因上限略過</th><th>同時開倉風險最高</th><th>最大回撤</th><th>最差單月</th></tr></thead><tbody>
   ${sims.map(([k,s])=>`<tr><td class="strong">${k}</td><td>${N(s.taken)}</td><td>${s.skipped?N(s.skipped)+' 筆（'+P(s.skipped/(s.taken+s.skipped))+'）':'—'}</td><td>${P(s.maxOpenRisk)}</td><td class="bad"><b>−${P1(s.maxDD)}</b></td><td class="bad">${P1(s.worstMonth)}</td></tr>`).join('')}
  </tbody></table></div>`;
  return {conc,sim};
}

// ---------- 4. 分幣種 × 分時期 ----------
function coinTable(strat,cap){
  const d=X.perCoin[strat],coins=Object.keys(d),cols=[['P0','2019–2021'],['P1','2022–2024'],['P2','2025–2026'],['ALL','全期']];
  const pos=k=>coins.filter(c=>d[c][k].ev>0).length,posH=k=>coins.filter(c=>!DESIGN.includes(c)&&d[c][k].ev>0).length;
  return `<div class="table-scroller"><table class="table vt ct"><thead><tr><th>幣</th>${cols.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>
   ${coins.map(c=>`<tr><td class="strong${DESIGN.includes(c)?'':' hold'}">${c}${DESIGN.includes(c)?'<small>設計</small>':''}</td>${cols.map(([k])=>{const v=d[c][k];return `<td style="${heat(v.ev,cap)}"><b>${R(v.ev)}</b><small>${v.n} 筆</small></td>`;}).join('')}</tr>`).join('')}
   <tr class="sum"><td class="strong">期望值為正</td>${cols.map(([k])=>`<td><b>${pos(k)}</b> / 10<small>保留幣 ${posH(k)} / 7</small></td>`).join('')}</tr>
  </tbody></table></div>`;
}

// ---------- 5. SMC 診斷 ----------
function smcHTML(){
  const s=X.smc;
  const v=`<div class="table-scroller"><table class="table vt"><thead><tr><th>規則變體</th><th>筆數</th><th>期望值（95% 區間）</th><th>未扣手續費</th><th>勝率</th><th>停損出場率</th><th>平均持有</th><th>平均停損距離</th><th>每筆手續費</th></tr></thead><tbody>
   ${s.variants.map(r=>`<tr${r.key==='A'?' class="base"':''}><td class="strong">${r.key}. ${r.label}</td><td>${N(r.n)}</td><td class="${cls(r.ev)}"><b>${R3(r.ev)}</b><small>${R3(r.lo)}～${R3(r.hi)}</small></td><td class="${cls(r.gross)}">${R3(r.gross)}</td><td>${P(r.win)}</td><td>${P(r.stopRate)}</td><td>${r.hold.toFixed(1)} 根</td><td>${r.riskAtr.toFixed(2)} ATR</td><td>${r.feeR.toFixed(3)}R</td></tr>`).join('')}
  </tbody></table></div>`;
  const b=`<div class="table-scroller"><table class="table vt"><thead><tr><th>原規則：停損距離</th><th>筆數</th><th>期望值</th><th>未扣手續費</th><th>勝率</th><th>停損出場率</th><th>每筆手續費</th></tr></thead><tbody>
   ${s.buckets.map(r=>`<tr><td class="strong">${r.label}</td><td>${N(r.n)}</td><td class="${cls(r.ev)}">${R3(r.ev)}</td><td class="${cls(r.gross)}">${R3(r.gross)}</td><td>${P(r.win)}</td><td>${P(r.stopRate)}</td><td>${r.feeR.toFixed(3)}R</td></tr>`).join('')}
  </tbody></table></div>`;
  return {v,b};
}

export function robustHTML(opt={}){const html=robustFull();if(!opt.lean)return html;
  return html.replace(/<section class="card vmethod rob-intro"[\s\S]*?<\/section>/,'').replace(/<p class="detail">[\s\S]*?<\/p>/g,'').replace(/<ul class="rob-find">[\s\S]*?<\/ul>/g,'').replace(/<span class="right">[\s\S]*?<\/span>/g,'').replace(/class="card vtable"/g,'class="vtable"');
}
function robustFull(){
  const T=X.tail,S=X.stability,p=portfolioHTML(),smc=smcHTML(),sv=X.smc.variants,best=sv.filter(r=>r.key!=='E').reduce((a,r)=>r.ev>a.ev?r:a);
  const hP2=Object.entries(X.perCoin.HSO).filter(([c])=>!DESIGN.includes(c)),hP2neg=hP2.filter(([,v])=>v.P2.ev<=0).map(([c])=>c);
  return `
  <section class="card vmethod rob-intro" id="rob"><div class="card-head"><h2>穩健性補充分析</h2><span class="right">${X.generated} 計算 · Binance 4H 至 ${X.dataEnd} · 10 個幣</span></div>
   <p class="detail">以下五項都只分析既有規則產生的交易，沒有改 LRC、HSO、SMC 的任何規則或參數；SMC 的停損／出場變體只用來找出虧損原因，不會取代原規則上線。</p>
   <nav class="rob-nav" aria-label="補充分析目錄"><a href="#rob1">1. 極端獲利依賴</a><a href="#rob2">2. 年度穩定性</a><a href="#rob3">3. 組合層級風險</a><a href="#rob4">4. 分幣種 × 分時期</a><a href="#rob5">5. SMC 停損與出場</a></nav></section>

  <section class="card vtable" id="rob1"><div class="card-head"><h2>1. 極端獲利交易依賴度</h2><span class="right">把最賺的幾筆拿掉，期望值還剩多少</span></div>
   ${tailTable()}
   <ul class="rob-find">
    <li><b>LRC 保留幣空單非常脆弱</b>：854 筆只要去掉最大 ${T.LRC.holdout.short.breakEven} 筆就轉負（${R(T.LRC.holdout.short.drop3)}），中位數 ${R(T.LRC.holdout.short.median)}。原本的 ${R(T.LRC.holdout.short.ev)} 幾乎全靠少數大賺的單。</li>
    <li><b>LRC 保留幣整體</b>：去掉最大 ${T.LRC.holdout.all.breakEven} 筆（${P1(T.LRC.holdout.all.breakEvenPct)}）就轉負；設計幣多單較穩，要去掉 ${P1(T.LRC.design.long.breakEvenPct)}（${T.LRC.design.long.breakEven} 筆）。</li>
    <li><b>HSO</b>：設計幣要去掉 ${P1(T.HSO.design.breakEvenPct)} 才轉負，保留幣 ${P1(T.HSO.holdout.breakEvenPct)}；去掉最大 5% 後保留幣只剩 ${R(T.HSO.holdout.drop5p)}。</li>
    <li>LRC、HSO 都是「多數小虧、少數大賺」的趨勢型分布（中位數都是負的）。這本身不是缺點，但代表錯過幾筆大行情就會讓整年白做，下單時不能挑單。</li>
   </ul></section>

  <section class="card vtable" id="rob2"><div class="card-head"><h2>2. 年度穩定性與滾動期望值</h2><span class="right">以進場年份分組；2026 年只到 10/15</span></div>
   ${yearTable()}
   <div class="rcharts"><div><h3>LRC 滾動 12 個月期望值</h3>${rollChart('roll-lrc','LRC')}</div><div><h3>HSO 滾動 12 個月期望值</h3>${rollChart('roll-hso','HSO')}</div></div>
   <p class="detail">滾動值以「出場月份」往回 12 個月計算，少於 10 筆的月份不畫。滑鼠移到圖上（或用鍵盤左右鍵）可看每個月的數值與筆數。</p>
   <h3>考慮同時期交易互相關聯的信賴區間</h3>${clusterTable()}
   <p class="detail">同一個月裡不同幣的交易常一起賺、一起賠，逐筆重抽樣會把它們當成獨立事件，信賴區間偏窄。「以月分群」是把同一個月的所有交易綁在一起重抽 2,000 次。設計效應＝變異數放大倍數，有效樣本數＝筆數 ÷ 設計效應。</p>
   <ul class="rob-find">
    <li><b>HSO 2025–2026 的衰退是集中在保留幣</b>：保留幣 2025 年 ${R(S.HSO.holdout.years.find(y=>y.y===2025).ev)}、2026 年 ${R(S.HSO.holdout.years.find(y=>y.y===2026).ev)}，滾動值從 2024 年的 +0.8R 以上一路降到 0 以下；設計幣同期仍是 ${R(S.HSO.design.years.find(y=>y.y===2025).ev)}、${R(S.HSO.design.years.find(y=>y.y===2026).ev)}。2022 年兩組也都是負的，所以 HSO 本來就會有整年空轉的時候。</li>
    <li><b>LRC 保留幣有 3 個年度接近 0 或為負</b>（2019 ${R(S.LRC.holdout.years.find(y=>y.y===2019).ev)}、2023 ${R(S.LRC.holdout.years.find(y=>y.y===2023).ev)}、2025 ${R(S.LRC.holdout.years.find(y=>y.y===2025).ev)}），設計幣 8 年全為正。保留幣空單 8 年中有 4 年為負。</li>
    <li><b>改用以月分群後</b>，LRC 保留幣的區間變成 ${R(S.LRC.holdout.cluster.lo)}～${R(S.LRC.holdout.cluster.hi)}、HSO 保留幣 ${R(S.HSO.holdout.cluster.lo)}～${R(S.HSO.holdout.cluster.hi)}，下界都仍大於 0，原本的判定不變；LRC 保留幣空單 ${R(S.LRC.holdout_short.cluster.lo)}～${R(S.LRC.holdout_short.cluster.hi)}，設計效應 ${S.LRC.holdout_short.cluster.deff.toFixed(1)}，是相關性最強的一組。</li>
   </ul></section>

  <section class="card vtable" id="rob3"><div class="card-head"><h2>3. 多幣種同時停損與組合風險</h2><span class="right">10 個幣各自依規則交易，合在一起看</span></div>
   ${p.conc}
   <h3>固定風險的組合模擬</h3>${p.sim}
   <p class="detail">每筆進場時以當下帳戶的 1% 作為 1R；「總風險上限 5%」＝同時最多 5 筆開倉，超過就略過新訊號（這是常用的風控上限，不是調出來的數字）。只以出場時的已實現損益計算淨值，沒有逐根計入浮動虧損，所以真實回撤會比表上更大；被略過的訊號沒有回頭改變該幣之後的交易，屬於近似。</p>
   <ul class="rob-find">
    <li><b>相關性曝險很明顯</b>：LRC 曾經 10 個幣同時同方向持倉、同一根 4H K 棒 ${X.portfolio.LRC.conc.maxStopsSameBar} 筆一起停損，最差單月合計 ${R1(X.portfolio.LRC.conc.worstMonth)}。月度 R 的平均相關只有 ${X.portfolio.LRC.conc.avgPairCorr.toFixed(2)}，但壞的時候會一起壞。</li>
    <li><b>每筆 1% 不設上限</b>，LRC 最大回撤約 −${P(X.portfolio.LRC.uncapped.maxDD)}、最差單月 ${P1(X.portfolio.LRC.uncapped.worstMonth)}；加上 5% 總風險上限後降到 −${P(X.portfolio.LRC.cap5.maxDD)}，但會略過 ${P(X.portfolio.LRC.cap5.skipped/(X.portfolio.LRC.cap5.taken+X.portfolio.LRC.cap5.skipped))} 的訊號。HSO 從 −${P(X.portfolio.HSO.uncapped.maxDD)} 降到 −${P(X.portfolio.HSO.cap5.maxDD)}。</li>
    <li>結論：多幣種同時跑時，單筆 1% 不等於總風險 1%。實盤建議另外設「同時開倉總風險」與「同方向總風險」上限；這屬於資金管理，不改變策略規則本身。</li>
   </ul></section>

  <section class="card vtable" id="rob4"><div class="card-head"><h2>4. 分幣種 × 分時期</h2><span class="right">只呈現，不據此刪減交易標的</span></div>
   <h3>HSO 精簡版</h3>${coinTable('HSO',2)}
   <h3>LRC 通道突破</h3>${coinTable('LRC',0.6)}
   <p class="detail">HSO 每格只有 9～30 筆，單格數字雜訊很大；這張表用來看「一致性」，不是用來挑幣。依你的原則，不會因為某個幣近期轉負就把它排除。</p>
   <ul class="rob-find">
    <li><b>HSO 2025–2026 設計幣 3 個都為正，保留幣 7 個中有 ${hP2neg.length} 個為負</b>（${hP2neg.join('、')}）。差異主要來自時期而不是幣種：2019–2021 時 10 個幣全為正，到 2025–2026 才分化。</li>
    <li><b>LRC 在 30 格中只有 1 格為負</b>（XRP 2019–2021），2025–2026 十個幣全為正，跨幣種一致性比 HSO 好；但 BNB、LINK、LTC 近期接近 0。</li>
   </ul></section>

  <section class="card vtable" id="rob5"><div class="card-head"><h2>5. SMC 停損距離與出場規則的影響</h2><span class="right">獨立診斷，不與原規則混合</span></div>
   ${smc.v}
   <h3>原規則交易依停損距離分組</h3>${smc.b}
   <p class="detail">變體 B～D 使用與原規則完全相同的進場訊號，只換停損或出場；2 × ATR 取自 LRC 現有規則，不是另外調出來的倍數。E 是同一批交易不扣手續費，用來看訊號本身有沒有優勢。</p>
   <ul class="rob-find">
    <li><b>問題在進場訊號，不在停損或出場</b>：原規則不扣手續費也只有 ${R3(sv.find(r=>r.key==='E').ev)}；換成 2 × ATR 停損、取消時間出場，最好的變體也只到 ${R3(best.ev)}（區間 ${R3(best.lo)}～${R3(best.hi)}），沒有一個變體的下界大於 0。</li>
    <li><b>原規則的結構停損常常太近</b>：小於 0.5 ATR 的交易佔 ${P(X.smc.buckets[0].n/sv[0].n)}，期望值 ${R3(X.smc.buckets[0].ev)}，${P(X.smc.buckets[0].stopRate)} 被停損，光手續費就吃掉 ${X.smc.buckets[0].feeR.toFixed(2)}R。停損越寬虧損越少，但到 ≥ 2 ATR 也只是打平。</li>
    <li>結論：SMC 共振維持「教學用、未通過」。若要繼續研究，方向應該是換進場條件（例如加大時區順勢），而且要用新名稱另開驗證，不是調停損。</li>
   </ul></section>`;
}
export function bindRobust(mount){mount.querySelectorAll('.rchart').forEach(bindRoll);}
export {X as ROBUST};
