/**
 * 價格行為／SMC 工作區：K 棒圖＋結構、OB、FVG、斐波那契、諧波、背離、量價與共振檢查表。
 * 只描述歷史資料的技術狀態，不構成買賣建議。
 */
import {analyze,toBars,pivots,structure,aggregateBars,normalizeBars,CANDLE_NAMES,CANDLE_BIAS,VOLUME_NAMES,silverBullet,decide} from './pa.mjs?v=7.10';
import {LESSONS} from './lessons.mjs?v=7.10';

const C={up:'#0f9f88',down:'#e0445c',blue:'#2563eb',amber:'#c27c0e',purple:'#7c3aed',grid:'#e5eaf1',axis:'#64748b',text:'#1e293b',muted:'#64748b',bg:'#f3f5f9'};
const TF_LABEL={'1d':'日線','4h':'4 小時','1h':'1 小時','15m':'15 分'};
export const LAYERS=[['structure','結構 HH/HL'],['events','BOS / CHoCH'],['ob','訂單塊 OB'],['fvg','失衡 FVG'],['fib','斐波那契'],['harm','諧波'],['div','MACD 背離'],['candles','反轉 K 棒'],['sweep','流動性掃蕩']];
let view=null;           // 目前畫面資料（給重畫與滑鼠提示用）
let resizeBound=false,expanded=false,keyBound=false,lastPopupKey='',signal=null;
const HORIZON=10;
const POPUP_PREF='alphaSimSignalPopup';
const popupEnabled=()=>{try{return localStorage.getItem(POPUP_PREF)!=='off';}catch{return true;}};
const EXPAND_ICON='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"/></svg>';
const COLLAPSE_ICON='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4"/></svg>';

const fmtP=v=>Number.isFinite(v)?v.toLocaleString('zh-TW',{maximumFractionDigits:Math.abs(v)>=1000?1:Math.abs(v)>=1?2:6}):'—';
const fmtV=v=>!Number.isFinite(v)?'—':v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(1)+'K':String(Math.round(v));
const trendText=t=>t===1?'多頭結構':t===-1?'空頭結構':'結構不明';
const trendClass=t=>t===1?'up':t===-1?'down':'flat';
const dirText=d=>d===1?'看漲':'看跌';

/** 只算方向（多時區用）：不需完整分析。 */
function trendOf(rows,swing){
  const {bars}=toBars(rows);if(bars.length<swing*3)return null;
  const st=structure(bars,pivots(bars,swing));
  const ev=st.events.at(-1);
  return {trend:st.trend.at(-1),event:ev?{...ev,date:bars[ev.i].date}:null,last:st.swings.slice(-2).map(s=>s.label).join(' / ')};
}

export async function renderSMC(ctx){
  const {mount,symbol,daily,fetchIntraday,state,h}=ctx;
  const tf=state.smcTf,swing=Number(state.smcSwing)||5;
  if(!ctx.quiet)mount.innerHTML=`<div class="card empty"><h2>正在分析 ${h.escapeHTML(symbol)} 的價格結構…</h2><p>${tf==='1d'?'使用日線資料':'讀取日內 K 線中'}</p></div>`;
  // 多時區：日線 + 1 小時（4 小時由 1 小時合併）
  let hourly=null,hourlyErr=null,primary=null,primaryErr=null,src=daily.source,tz='';
  try{hourly=await fetchIntraday('1h');}catch(e){hourlyErr=e.message;}
  try{
    if(tf==='1d')primary=daily.rows;
    else if(tf==='1h'){if(!hourly)throw Error(hourlyErr);primary=hourly.rows;src=hourly.source;tz=hourly.tz;}
    else if(tf==='4h'){if(!hourly)throw Error(hourlyErr);primary=aggregateBars(toBars(hourly.rows).bars,4);src=hourly.source+'（由 1 小時合併）';tz=hourly.tz;}
    else if(tf==='15m'){const r=await fetchIntraday('15m');primary=r.rows;src=r.source;tz=r.tz;}
  }catch(e){primaryErr=e.message;}
  if(!primary){
    mount.innerHTML=controlsHTML(state,h)+`<section class="card empty"><h2>${TF_LABEL[tf]} 資料暫時無法取得</h2><p>${h.escapeHTML(primaryErr||'未知錯誤')}</p><div class="action-row"><button class="small-btn" data-smc="tf1d">改看日線</button><button class="small-btn" data-action="tryDemo">切換示範模式</button></div></section>`;
    bind(mount,ctx);return;
  }
  const A=analyze(primary,{swing});
  if(A.n<60){mount.innerHTML=controlsHTML(state,h)+`<section class="card empty"><h2>K 棒數量不足</h2><p>至少需要 60 根 K 棒，目前只有 ${A.n} 根。</p></section>`;bind(mount,ctx);return;}
  const mtf=[
    {tf:'1d',label:'日線',info:trendOf(daily.rows,swing)},
    {tf:'4h',label:'4 小時',info:hourly?trendOf(aggregateBars(toBars(hourly.rows).bars,4),swing):null},
    {tf:'1h',label:'1 小時',info:hourly?trendOf(hourly.rows,swing):null}
  ];
  view={A,tf,tz,symbol,count:Number(state.smcCount)||150,offset:null,layers:state.smcLayers,h};
  signal={decision:decide(A.checklist),ck:A.checklist,symbol,tf,date:A.bars[A.n-1].date,close:A.bars[A.n-1].close};
  mount.innerHTML=pageHTML(A,mtf,src,tz,hourlyErr,ctx);
  bind(mount,ctx);
  requestAnimationFrame(()=>draw());
  const key=symbol+'|'+tf+'|'+(state.dataMode||'');
  if((ctx.popup||key!==lastPopupKey)&&popupEnabled())openSignalModal(h);
  lastPopupKey=key;
  if(!resizeBound){resizeBound=true;let t;window.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{if(document.getElementById('smc-canvas'))draw();},120);});}
}

function controlsHTML(s,h){
  const sel=(id,label,opts,val)=>`<div class="field"><label for="${id}">${label}</label><select id="${id}">${opts.map(([v,t])=>`<option value="${v}" ${String(val)===String(v)?'selected':''}>${t}</option>`).join('')}</select></div>`;
  return `<section class="controls card smc-controls">
   ${sel('smcTf','K 線週期',[['1d','日線'],['4h','4 小時'],['1h','1 小時'],['15m','15 分']],s.smcTf)}
   ${sel('smcSwing','結構靈敏度（擺動點左右 K 數）',[['3','3（短線、訊號多）'],['5','5（預設）'],['8','8（波段、訊號少）']],s.smcSwing)}
  </section>`;
}

function pageHTML(A,mtf,src,tz,hourlyErr,ctx){
  const {h,state}=ctx;const e=h.escapeHTML;
  const {bars,n,fib,checklist:ck,vol,macd:m}=A,last=bars[n-1];
  const lastEv=A.structure.events.at(-1);
  const vs=vol?vol[n-1]:null;
  const hist=m.hist[n-1],histPrev=m.hist[n-2];
  const macdState=!Number.isFinite(hist)?'—':`${m.dif[n-1]>m.dea[n-1]?'DIF 在 DEA 上方':'DIF 在 DEA 下方'}，柱體${Math.abs(hist)>=Math.abs(histPrev??0)?'放大':'縮短'}`;
  const metric=(k,v,hint,tone='')=>`<div class="metric card"><span class="k">${e(k)}</span><span class="v ${tone}">${e(v)}</span></div>`;
  const warn=[];
  if(!A.hasOHLC)warn.push('只有收盤價，K 棒為推估');
  if(!A.hasVolume)warn.push('無成交量');
  const mtfCells=mtf.map(x=>`<div class="mtf-cell ${x.info?trendClass(x.info.trend):'flat'} ${x.tf===state.smcTf||(x.tf==='1d'&&state.smcTf==='1d')?'current':''}"><small>${x.label}</small><strong>${x.info?trendText(x.info.trend):'無資料'}</strong><span>${x.info?.event?`${x.info.event.type} ${x.info.event.dir===1?'向上':'向下'} · ${e(x.info.event.date)}`:'—'}</span></div>`).join('');
  const align=mtf.filter(x=>x.info).map(x=>x.info.trend);
  const mtfNote=align.length>=2&&align.every(t=>t===align[0]&&t!==0)?`三個時區同向（${trendText(align[0])}），順勢條件成立。`:'時區方向不一致：大時區決定方向，小時區只找進場點，逆大時區的訊號要更保守。';
  return `${controlsHTML(state,h)}
  ${warn.map(w=>`<div class="alert-band">${e(w)}</div>`).join('')}
  ${signalStripHTML(e)}
  <section class="card mtf"><div class="card-head"><h2>多時區結構</h2></div><div class="mtf-grid">${mtfCells}</div></section>
  <div class="metric-grid">
   ${metric('結構方向（'+TF_LABEL[state.smcTf]+'）',trendText(ck.trend),lastEv?`最近 ${lastEv.type} · ${bars[lastEv.i].date}`:'尚無結構突破',ck.trend===1?'good':ck.trend===-1?'bad':'')}
   ${metric('區間位置',fib?`${(fib.pos*100).toFixed(0)}% · ${fib.zone==='premium'?'溢價區':'折價區'}`:'—',fib?`${fmtP(fib.lo)} ～ ${fmtP(fib.hi)}${fib.inOTE?' · 位於 OTE':''}`:'無有效區間',fib?(fib.zone==='premium'?'bad':'good'):'')}
   ${metric('量價狀態',vs?.state?VOLUME_NAMES[vs.state]:'—',vs?.ratio?`量能 ${vs.ratio.toFixed(2)} 倍 20 期均量`:'無成交量')}
   ${metric('MACD 動能',Number.isFinite(hist)?(hist>=0?'多方動能':'空方動能'):'—',macdState)}
  </div>
  <div class="two-col">${checkHTML(ck.long,1,e)}${checkHTML(ck.short,-1,e)}</div>
  ${ck.noTrade.length?`<div class="notrade card"><strong>不做單</strong><ul>${ck.noTrade.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>`:''}
  ${riskHTML(ck,A,state,e)}
  <details class="card smc-more"><summary>詳細標註</summary>
  <div class="two-col">${zonesHTML(A,e)}${eventsHTML(A,e)}</div>
  <div class="two-col">${divHTML(A,e)}${harmHTML(A,e)}</div>
  ${candleTableHTML(A,e)}
  </details>
  ${lessonsHTML()}`;
}

function legendHTML(){
  const sw=(color,label,kind='box')=>`<span class="lg"><i class="lg-${kind}" style="--c:${color}"></i>${label}</span>`;
  return [sw(C.up,'多方 OB','box'),sw(C.down,'空方 OB','box'),sw(C.purple,'破壞塊 Breaker','box'),sw(C.blue,'看漲 FVG','box'),sw(C.amber,'看跌 FVG','box'),sw(C.up,'BOS / CHoCH','dash'),sw(C.amber,'斐波那契 / 延伸','line'),sw('#a21caf','諧波 XABCD','line'),sw(C.blue,'DIF','line'),sw(C.amber,'DEA','line')].join('');
}

function checkHTML(side,d,e){
  return `<section class="card check-card ${d===1?'long':'short'}"><div class="card-head"><h2>${d===1?'做多':'做空'}條件</h2><span class="score"><b>${side.score}</b> / ${side.items.length}</span></div>
   <div class="score-bar"><span style="width:${side.score/side.items.length*100}%"></span></div>
   <ul class="check-list">${side.items.map(it=>`<li class="${it.ok?'ok':''}"><span class="check-dot" aria-hidden="true"></span><div><strong>${e(it.label)}</strong></div><span class="sr-only">${it.ok?'成立':'未成立'}</span></li>`).join('')}</ul>
  </section>`;
}

function riskHTML(ck,A,s,e){
  const d=s.riskDir==='short'?-1:1,side=d===1?ck.long:ck.short;
  const entry=s.riskEntry!==''?s.riskEntry:ck.close,stop=s.riskStop!==''?s.riskStop:side.stop,target=s.riskTarget!==''?s.riskTarget:side.target;
  const f=(id,label,val,attrs='')=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" step="any" value="${Number.isFinite(Number(val))&&val!==null&&val!==''?+Number(val).toPrecision(8):''}" ${attrs}></div>`;
  return `<section class="card risk-card"><div class="card-head"><h2>風控試算</h2></div>
   <div class="controls risk-grid">
    <div class="field"><label for="riskDir">方向</label><select id="riskDir"><option value="long" ${d===1?'selected':''}>做多</option><option value="short" ${d===-1?'selected':''}>做空</option></select></div>
    ${f('riskCapital','帳戶資金',s.riskCapital,'min="0"')}${f('riskPct','單筆風險 %',s.riskPct,'min="0" max="100"')}
    ${f('riskEntry','進場價',entry)}${f('riskStop','止損價',stop)}${f('riskTarget','目標價',target)}
   </div><div id="riskOut" class="risk-out"></div>
  </section>`;
}
function updateRisk(){
  const out=document.getElementById('riskOut');if(!out)return;
  const v=id=>Number(document.getElementById(id)?.value);
  const d=document.getElementById('riskDir').value==='short'?-1:1,cap=v('riskCapital'),pct=v('riskPct'),en=v('riskEntry'),sl=v('riskStop'),tp=v('riskTarget');
  const per=(en-sl)*d,rew=(tp-en)*d;
  const msg=[];
  if(!(per>0)){out.innerHTML=`<p class="bad">止損必須在進場價的${d===1?'下':'上'}方。</p>`;return;}
  const riskAmt=cap*pct/100,qty=riskAmt/per,rr=rew/per;
  if(pct>2)msg.push('單筆風險超過 2%，高於教材建議。');
  if(rew>0&&Number.isFinite(rr)&&rr<2)msg.push('報酬風險比低於 1:2，教材建議放棄這筆或重新找位置。');
  if(!(rew>0))msg.push('目標價不在獲利方向。');
  out.innerHTML=`<div class="risk-stats"><div><small>每單位風險</small><strong>${fmtP(per)}</strong></div><div><small>可承擔虧損</small><strong>${fmtP(riskAmt)}</strong></div><div><small>建議部位（單位）</small><strong>${Number.isFinite(qty)?qty.toLocaleString('zh-TW',{maximumFractionDigits:qty<10?4:0}):'—'}</strong></div><div><small>部位金額</small><strong>${fmtP(qty*en)}</strong></div><div><small>報酬風險比</small><strong class="${rr>=2?'good':'bad'}">${Number.isFinite(rr)&&rew>0?'1 : '+rr.toFixed(2):'—'}</strong></div></div>${msg.map(m=>`<p class="warn-line">${m}</p>`).join('')}`;
}

function zonesHTML(A,e){
  const {bars,n,obs,fvgs}=A;
  const stName={active:'有效',tested:'已回測',breaker:'已跌破 → 破壞塊',reclaimed:'假跌破後收回',open:'未回補',touched:'部分回補',filled:'已回補',inverted:'反轉為 IFVG'};
  const rows=[];
  for(const o of obs.slice(-8).reverse())rows.push([bars[o.i].date,o.status==='breaker'?(o.dir===1?'看跌破壞塊':'看漲破壞塊'):(o.dir===1?'多方 OB':'空方 OB'),`${fmtP(o.bottom)} ～ ${fmtP(o.top)}`,stName[o.status]]);
  for(const g of fvgs.filter(g=>g.status==='open'||g.status==='touched'||g.status==='inverted').slice(-8).reverse())rows.push([bars[g.i].date,(g.status==='inverted'?'IFVG（原':'')+(g.dir===1?'看漲 FVG':'看跌 FVG')+(g.status==='inverted'?'）':'')+(g.silver?' · 銀彈時區':''),`${fmtP(g.bottom)} ～ ${fmtP(g.top)}`,stName[g.status]]);
  rows.sort((a,b)=>b[0].localeCompare(a[0]));
  return `<section class="card list-card"><div class="card-head"><h2>關鍵區域（OB / FVG）</h2><span class="right">最近 ${Math.min(rows.length,14)} 筆</span></div>${rows.length?table(['形成','類型','價格區間','狀態'],rows.slice(0,14),e):'<p class="detail">目前沒有偵測到有效區域。</p>'}</section>`;
}
function eventsHTML(A,e){
  const {bars,structure:st,sweeps,equal}=A;
  const rows=[...st.events.slice(-10).map(x=>[bars[x.i].date,`${x.type} ${x.dir===1?'向上':'向下'}`,fmtP(x.level)]),...sweeps.slice(-6).map(x=>[bars[x.i].date,x.dir===1?'掃下方流動性':'掃上方流動性',fmtP(x.level)]),...equal.slice(-3).map(x=>[bars[x.confirm]?.date??bars[x.i2].date,x.type==='EQH'?'等高（上方流動性）':'等低（下方流動性）',fmtP(x.level)])].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,14);
  return `<section class="card list-card"><div class="card-head"><h2>結構與流動性事件</h2><span class="right">實體收盤突破才算 BOS／CHoCH</span></div>${rows.length?table(['日期','事件','價位'],rows,e):'<p class="detail">尚無事件。</p>'}</section>`;
}
function divHTML(A,e){
  const {bars,divs}=A;
  const rows=divs.slice(-8).reverse().map(d=>[bars[d.confirm]?.date??bars[d.i2].date,`${d.dir===1?'底':'頂'}背離 · ${d.strength}`,`${bars[d.i1].date} → ${bars[d.i2].date}`,d.kind==='hidden'?'趨勢延續':'可能變盤，等結構確認']);
  return `<section class="card list-card"><div class="card-head"><h2>MACD 背離（12, 26, 9）</h2><span class="right">背離是提醒，不是進場點</span></div>${rows.length?table(['確認日','類型','擺動點','解讀'],rows,e):'<p class="detail">近期未偵測到背離。</p>'}</section>`;
}
function harmHTML(A,e){
  const {bars,harmonics:hm,forming}=A;
  const st={forming:'形成中，尚未到 D 點',inPRZ:'價格位於潛在反轉區',failed:'已穿越 D 點區，型態失效'};
  const rows=[...forming.map(f=>[bars[f.points.C.i].date+'（C 點）',`${f.pattern.name} · ${dirText(f.dir)}`,`${fmtP(f.prz.lo)} ～ ${fmtP(f.prz.hi)}`,st[f.status]]),...hm.slice(-6).reverse().map(x=>[bars[x.points.D.i].date+'（D 點）',`${x.pattern.name} · ${dirText(x.dir)}`,`${fmtP(x.prz.lo)} ～ ${fmtP(x.prz.hi)}`,`AB ${x.ratios.ab.toFixed(3)} · BC ${x.ratios.bc.toFixed(3)} · CD ${x.ratios.cd.toFixed(2)} · AD ${x.ratios.ad.toFixed(3)}`])];
  return `<section class="card list-card"><div class="card-head"><h2>諧波型態 XABCD</h2><span class="right">D 點等反應，沒反應就是賭</span></div>${rows.length?table(['日期','型態','D 點反轉區','狀態／比率'],rows,e):'<p class="detail">目前沒有符合比率的諧波型態（容許誤差 ±6%）。</p>'}</section>`;
}
function candleTableHTML(A,e){
  const {bars,n,candles,vol}=A,rows=[];
  for(let i=n-1;i>=Math.max(0,n-12);i--){const p=candles[i];const v=vol?.[i];rows.push([bars[i].date,p.length?p.map(k=>CANDLE_NAMES[k]).join('、'):'一般 K 棒',v?.state?VOLUME_NAMES[v.state]:'—',`${fmtP(bars[i].open)} / ${fmtP(bars[i].high)} / ${fmtP(bars[i].low)} / ${fmtP(bars[i].close)}`]);}
  return `<section class="card list-card"><div class="card-head"><h2>最近 12 根 K 棒的型態與量價</h2><span class="right">K 棒看過程，不看單一訊號</span></div>${table(['日期','K 棒型態','量價','開 / 高 / 低 / 收'],rows,e)}</section>`;
}
function table(heads,rows,e){return `<div class="table-scroller"><table class="table smc-table"><thead><tr>${heads.map(x=>`<th>${e(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i===0?'strong':''}">${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}

function lessonsHTML(){
  return `<section class="card lessons"><div class="card-head"><h2>交易學堂：裸 K × 量價 × SMC × 諧波 × MACD</h2><span class="right">點開章節閱讀</span></div>
   ${LESSONS.map((l,i)=>`<details><summary><span class="ch">${String(i+1).padStart(2,'0')}</span>${l.title}<small>${l.sub}</small></summary><div class="lesson-body">${l.html}</div></details>`).join('')}
   <p class="detail fine">章節內容依《韭王教材：裸K／量價／SMC／諧波／MACD 實戰教學》的觀念重新整理改寫，並補上本網站的計算規則。</p></section>`;
}

// ---------- 互動 ----------
function bind(mount,ctx){
  const {state}=ctx;
  const on=(id,ev,fn)=>{const el=mount.querySelector('#'+id);if(el)el.addEventListener(ev,fn);};
  on('smcTf','change',e=>{state.smcTf=e.target.value;ctx.rerun();});
  on('smcSwing','change',e=>{state.smcSwing=e.target.value;ctx.rerun();});
  on('smcCount','change',e=>{state.smcCount=e.target.value;if(view){view.count=Number(e.target.value);draw();}});
  mount.querySelectorAll('[data-layer]').forEach(el=>el.addEventListener('change',()=>{state.smcLayers[el.dataset.layer]=el.checked;if(view)draw();}));
  mount.querySelector('[data-smc="tf1d"]')?.addEventListener('click',()=>{state.smcTf='1d';ctx.rerun();});
  mount.querySelector('[data-smc="toOverview"]')?.addEventListener('click',()=>document.querySelector('[data-page="overview"]')?.click());
  const riskIds=['riskDir','riskCapital','riskPct','riskEntry','riskStop','riskTarget'];
  for(const id of riskIds)on(id,'input',e=>{
    const key={riskDir:'riskDir',riskCapital:'riskCapital',riskPct:'riskPct',riskEntry:'riskEntry',riskStop:'riskStop',riskTarget:'riskTarget'}[id];
    state[key]=e.target.value;
    if(id==='riskDir'){state.riskEntry='';state.riskStop='';state.riskTarget='';ctx.rerender();return;}
    updateRisk();
  });
  updateRisk();
  const wrap=mount.querySelector('#smc-wrap');
  if(wrap){
    const hideTip=()=>{wrap.querySelector('#smc-tip').hidden=true;wrap.querySelector('#smc-vline').hidden=true;};
    let drag=null;
    wrap.addEventListener('pointerdown',ev=>{
      if(ev.button!==0&&ev.pointerType==='mouse')return;
      drag={x:ev.clientX,off:view?.offset??0,moved:false,id:ev.pointerId};
      hover(ev,wrap);
    });
    wrap.addEventListener('pointermove',ev=>{
      if(drag&&view?.geo){
        const dx=ev.clientX-drag.x;
        if(Math.abs(dx)>4){if(!drag.moved){drag.moved=true;wrap.classList.add('dragging');try{wrap.setPointerCapture(drag.id);}catch{}}
          hideTip();const next=drag.off+Math.round(dx/view.geo.step);if(next!==view.offset){view.offset=next;draw();}return;}
      }
      hover(ev,wrap);
    });
    const end=()=>{if(drag?.moved)wrap.classList.remove('dragging');drag=null;};
    wrap.addEventListener('pointerup',end);wrap.addEventListener('pointercancel',end);
    wrap.addEventListener('pointerleave',()=>{if(!drag)hideTip();});
    wrap.addEventListener('wheel',ev=>{
      if(!expanded&&!ev.ctrlKey)return;          // 一般模式保留頁面捲動，展開或按住 Ctrl 才縮放
      ev.preventDefault();const r=wrap.getBoundingClientRect();
      zoom(ev.deltaY>0?1.15:1/1.15,ev.clientX-r.left);hideTip();
    },{passive:false});
  }
  mount.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.zoom;
    if(k==='in')zoom(1/1.4);else if(k==='out')zoom(1.4);
    else{view.offset=null;view.count=Number(state.smcCount)||150;draw();}
  }));
  mount.querySelector('[data-expand]')?.addEventListener('click',()=>setExpanded(!expanded));
  if(!keyBound){keyBound=true;document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;if(document.getElementById('signal-modal')){closeSignalModal();return;}if(expanded)setExpanded(false);});}
  mount.querySelector('[data-signal-open]')?.addEventListener('click',()=>openSignalModal(ctx.h));
  document.body.classList.toggle('smc-lock',expanded&&!!mount.querySelector('#smc-card'));
}
function setExpanded(on){
  expanded=on;
  const card=document.getElementById('smc-card');if(!card){document.body.classList.remove('smc-lock');return;}
  card.classList.toggle('smc-expanded',on);document.body.classList.toggle('smc-lock',on);
  const b=card.querySelector('[data-expand]');if(b){b.setAttribute('aria-pressed',String(on));b.innerHTML=on?COLLAPSE_ICON+'<span>收合</span>':EXPAND_ICON+'<span>展開</span>';}
  if(!on)card.scrollIntoView({block:'nearest'});
  requestAnimationFrame(draw);
}
/** 縮放：factor > 1 顯示更多 K 棒；px 為游標位置，縮放時保持游標下的 K 棒不動。 */
function zoom(factor,px=null){
  if(!view?.geo)return;
  const g=view.geo,N=view.A.n,old=view.count;
  const next=Math.max(20,Math.min(N,Math.round(old*factor)));if(next===old)return;
  if(px!==null){
    const frac=Math.min(1,Math.max(0,(px-g.padL)/(g.W-g.padL-g.padR)));
    const anchor=g.s+frac*old,newEnd=Math.round(anchor-frac*next+next);
    view.offset=Math.max(-Math.round(next/4),Math.min(N-next,N-newEnd));
  }
  view.count=next;draw();
}
function hover(ev,wrap){
  if(!view?.geo)return;
  const g=view.geo,r=wrap.getBoundingClientRect(),px=ev.clientX-r.left,py=ev.clientY-r.top;
  const i=g.s+Math.floor((px-g.padL)/g.step);
  const tip=wrap.querySelector('#smc-tip'),vl=wrap.querySelector('#smc-vline');
  if(i<g.s||i>=g.n||px>g.W-g.padR){tip.hidden=true;vl.hidden=true;return;}
  const {A}=view,b=A.bars[i],p=A.candles[i],v=A.vol?.[i],m=A.macd;
  const ev2=A.structure.events.filter(x=>x.i===i).map(x=>`${x.type} ${x.dir===1?'向上':'向下'}`);
  const sw=A.sweeps.filter(x=>x.i===i).map(x=>x.dir===1?'掃下方流動性':'掃上方流動性');
  const chg=i?b.close/A.bars[i-1].close-1:0;
  tip.innerHTML=`<strong>${view.h.escapeHTML(b.date)}</strong>
   <div class="tip-grid"><span>開</span><b>${fmtP(b.open)}</b><span>高</span><b>${fmtP(b.high)}</b><span>低</span><b>${fmtP(b.low)}</b><span>收</span><b class="${chg>=0?'good':'bad'}">${fmtP(b.close)}（${chg>=0?'+':''}${(chg*100).toFixed(2)}%）</b>
   ${A.hasVolume?`<span>量</span><b>${fmtV(b.volume)}${v?.ratio?` · ${v.ratio.toFixed(2)}×`:''}</b>`:''}
   ${Number.isFinite(m.dif[i])?`<span>MACD</span><b>${m.dif[i].toPrecision(4)} / ${m.dea[i].toPrecision(4)}</b>`:''}</div>
   ${p.length?`<p>${p.map(k=>CANDLE_NAMES[k]).join('、')}</p>`:''}${v?.state&&v.state!=='normal'?`<p>${VOLUME_NAMES[v.state]}</p>`:''}${[...ev2,...sw].map(x=>`<p class="tip-ev">${x}</p>`).join('')}`;
  tip.hidden=false;vl.hidden=false;
  const x=g.padL+(i-g.s+0.5)*g.step;vl.style.left=x+'px';
  const tw=tip.offsetWidth,th=tip.offsetHeight;
  tip.style.left=Math.min(Math.max(4,px+14),g.W-tw-4)+'px';
  tip.style.top=Math.min(Math.max(4,py+14),r.height-th-4)+'px';
}

// ---------- 繪圖 ----------
function draw(){
  const canvas=document.getElementById('smc-canvas');if(!canvas||!view)return;
  const {A,layers}=view,{bars}=A,N=A.n;
  const rect=canvas.getBoundingClientRect(),W=Math.max(rect.width,280),H=Math.max(rect.height,380),dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  // 可視範圍：count 根，右端距最新 K 棒 offset 根（拖曳平移／縮放）
  // 右側留白：預設把最新 K 棒放在約 3/4 的位置（右側留白 1/4）（offset 為負＝右邊空白的根數）
  const count=Math.max(Math.min(20,N),Math.min(N,view.count||150));view.count=count;
  const padMax=Math.round(count/4);
  view.offset=Math.max(-padMax,Math.min(N-count,view.offset??-padMax));
  const E=N-view.offset,s=E-count,n=Math.min(N,E);
  const padL=6,padR=W<560?54:68,axisH=22,volH=A.hasVolume?(H<520?44:62):0,macdH=H<520?78:104,gap=10;
  const priceTop=8,priceH=H-axisH-volH-macdH-gap*(A.hasVolume?2:1)-priceTop;
  const volTop=priceTop+priceH+gap,macdTop=volTop+volH+(A.hasVolume?gap:0);
  const step=(W-padL-padR)/count,x=i=>padL+(i-s+0.5)*step,cw=Math.max(1,Math.min(16,step*0.68));
  // 價格範圍
  let lo=Infinity,hi=-Infinity;for(let i=s;i<n;i++){lo=Math.min(lo,bars[i].low);hi=Math.max(hi,bars[i].high);}
  const span0=hi-lo||hi*0.01;const extra=[];
  if(layers.fib&&A.fib){for(const r of A.fib.retrace)extra.push(r.price);for(const t of A.fib.ext)extra.push(t.price);}
  if(layers.harm)for(const f of A.forming)if(f.status!=='failed')extra.push(f.prz.lo,f.prz.hi);
  for(const v of extra)if(v>lo-span0*0.35&&v<hi+span0*0.35){lo=Math.min(lo,v);hi=Math.max(hi,v);}
  const padP=(hi-lo)*0.05;lo-=padP;hi+=padP;
  const y=v=>priceTop+(hi-v)/(hi-lo)*priceH;
  view.geo={s,n,step,padL,padR,W,H};
  c.font='11px system-ui, "Noto Sans TC", sans-serif';
  // 格線與右側價格軸
  c.lineWidth=1;
  for(let k=0;k<=5;k++){const v=lo+(hi-lo)*k/5,yy=y(v);c.strokeStyle=C.grid;c.setLineDash([2,4]);c.beginPath();c.moveTo(padL,yy);c.lineTo(W-padR,yy);c.stroke();c.setLineDash([]);c.fillStyle=C.axis;c.textAlign='left';c.fillText(fmtP(v),W-padR+6,yy+4);}
  c.save();c.beginPath();c.rect(padL,priceTop,W-padL-padR,priceH);c.clip();
  // 銀彈時區（僅 15 分）
  if(view.tf==='15m'&&layers.fvg&&Number.isFinite(bars[0].time)){c.fillStyle='rgba(124,58,237,.07)';for(let i=s;i<n;i++)if(silverBullet(bars[i].time))c.fillRect(x(i)-step/2,priceTop,step,priceH);}
  // 斐波那契
  if(layers.fib&&A.fib){
    const f=A.fib,x0=Math.max(padL,x(Math.max(f.startI,s))-step/2),x1=W-padR;
    const o1=y(f.ote[0]),o2=y(f.ote[1]);c.fillStyle='rgba(194,124,14,.08)';c.fillRect(x0,Math.min(o1,o2),x1-x0,Math.abs(o2-o1));
    const used=[];const place=(yy,txt,prio)=>{if(!prio&&used.some(u=>Math.abs(u-yy)<12))return;used.push(yy);const tw=c.measureText(txt).width;c.fillStyle='rgba(255,255,255,.9)';c.fillRect(x1-tw-8,yy-13,tw+6,13);c.fillStyle='rgba(194,124,14,.95)';c.textAlign='right';c.fillText(txt,x1-4,yy-3);};
    for(const r of f.retrace){const yy=y(r.price);c.strokeStyle=r.r===0.5?'rgba(194,124,14,.85)':'rgba(194,124,14,.38)';c.lineWidth=r.r===0.5?1.3:1;c.beginPath();c.moveTo(x0,yy);c.lineTo(x1,yy);c.stroke();}
    for(const k of [0.5,0.618,0.786,0,1,0.382,0.705,0.236]){const r=f.retrace.find(q=>q.r===k);place(y(r.price),`${k}${k===0.5?' 分界':''}`,k===0.5);}
    c.setLineDash([5,4]);for(const t of f.ext){const yy=y(t.price);c.strokeStyle='rgba(194,124,14,.6)';c.beginPath();c.moveTo(x(Math.max(f.cI??s,s)),yy);c.lineTo(x1,yy);c.stroke();place(yy,'延伸 '+t.k,false);}c.setLineDash([]);
  }
  // 失衡區 FVG
  if(layers.fvg){
    const openG=A.fvgs.filter(g=>(g.status==='open'||g.status==='touched')&&g.i>=s).slice(-6);
    const invG=A.fvgs.filter(g=>g.status==='inverted'&&g.end>=s).slice(-3);
    for(const g of [...openG,...invG]){
      const endI=g.end??n-1;if(endI<s)continue;
      const open=g.status==='open'||g.status==='touched';
      if(g.status==='filled')continue;
      const col=g.dir===1?'37,99,235':'194,124,14';
      const xa=x(Math.max(g.i,s))-step/2,xb=open?W-padR:x(endI)+step/2;
      c.fillStyle=`rgba(${col},${open?0.2:0.08})`;c.fillRect(xa,y(g.top),xb-xa,Math.max(1,y(g.bottom)-y(g.top)));
      if(g.status==='inverted'&&g.end>=n-80){c.setLineDash([3,3]);c.strokeStyle=`rgba(${col},.7)`;c.strokeRect(x(g.end)-step/2,y(g.top),W-padR-x(g.end)+step/2,Math.max(1,y(g.bottom)-y(g.top)));c.setLineDash([]);c.fillStyle=`rgba(${col},.9)`;c.textAlign='left';c.fillText('IFVG',x(g.end)+2,y(g.top)-2);}
      else if(open&&step*(n-g.i)>26){c.fillStyle=`rgba(${col},.95)`;c.textAlign='left';c.fillText('FVG',xa+2,y(g.top)-2);}
    }
  }
  // 訂單塊 OB / 破壞塊
  if(layers.ob){
    const liveO=A.obs.filter(o=>o.status==='active'||o.status==='tested'||o.status==='breaker').slice(-6);
    const deadO=A.obs.filter(o=>o.status==='reclaimed'&&o.i>=s).slice(-4);
    for(const o of [...deadO,...liveO]){
      const live=o.status==='active'||o.status==='tested'||o.status==='breaker';
      const endI=live?n-1:(o.end??o.broken??n-1);if(endI<s)continue;
      const col=o.status==='breaker'||o.status==='reclaimed'?'124,58,237':o.dir===1?'15,159,136':'224,68,92';
      const xa=x(Math.max(o.i,s))-step/2,xb=live?W-padR:x(endI)+step/2;
      c.fillStyle=`rgba(${col},${live?0.2:0.07})`;c.fillRect(xa,y(o.top),xb-xa,Math.max(1,y(o.bottom)-y(o.top)));
      c.strokeStyle=`rgba(${col},${live?0.75:0.3})`;c.strokeRect(xa,y(o.top),xb-xa,Math.max(1,y(o.bottom)-y(o.top)));
      if(live){c.fillStyle=`rgba(${col},1)`;c.textAlign='left';c.fillText(o.status==='breaker'?'BB':'OB',xa+3,y(o.top)+11);}
    }
  }
  // K 棒
  for(let i=s;i<n;i++){
    const b=bars[i],up=b.close>=b.open,col=up?C.up:C.down,xx=x(i);
    c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(Math.round(xx)+.5,y(b.high));c.lineTo(Math.round(xx)+.5,y(b.low));c.stroke();
    const yo=y(b.open),yc=y(b.close);c.fillStyle=col;c.fillRect(xx-cw/2,Math.min(yo,yc),cw,Math.max(1,Math.abs(yc-yo)));
  }
  // 等高等低
  if(layers.sweep)for(const q of A.equal){if(q.i2<s)continue;c.setLineDash([1,3]);c.strokeStyle=C.amber;c.beginPath();c.moveTo(x(Math.max(q.i1,s)),y(q.level));c.lineTo(Math.min(W-padR,x(Math.min(n-1,q.i2+12))),y(q.level));c.stroke();c.setLineDash([]);c.fillStyle=C.amber;c.textAlign='left';c.fillText(q.type,x(Math.max(q.i1,s))+2,y(q.level)+(q.type==='EQH'?-3:11));}
  // 結構事件
  if(layers.events)for(const e of A.structure.events){
    if(e.i<s)continue;const col=e.dir===1?C.up:C.down,yy=y(e.level);
    c.setLineDash([4,3]);c.strokeStyle=col;c.lineWidth=1.1;c.beginPath();c.moveTo(x(Math.max(e.from,s)),yy);c.lineTo(x(e.i),yy);c.stroke();c.setLineDash([]);
    c.fillStyle=col;c.textAlign='center';c.font='bold 10px system-ui, sans-serif';c.fillText(e.type,(x(Math.max(e.from,s))+x(e.i))/2,yy+(e.dir===1?-4:12));c.font='11px system-ui, "Noto Sans TC", sans-serif';
  }
  // 擺動點標籤
  if(layers.structure)for(const p of A.structure.swings){
    if(p.i<s)continue;const isH=p.type==='H';
    c.fillStyle=p.label==='HH'||p.label==='HL'?C.up:p.label==='LH'||p.label==='LL'?C.down:C.muted;c.textAlign='center';c.font='bold 10px system-ui, sans-serif';
    c.fillText(p.label,x(p.i),isH?y(p.price)-6:y(p.price)+14);c.font='11px system-ui, "Noto Sans TC", sans-serif';
  }
  // 流動性掃蕩
  if(layers.sweep)for(const q of A.sweeps){if(q.i<s)continue;const xx=x(q.i),yy=q.dir===1?y(bars[q.i].low):y(bars[q.i].high);c.strokeStyle=C.amber;c.lineWidth=1.4;c.beginPath();c.arc(xx,yy,4,0,Math.PI*2);c.stroke();}
  // 反轉 K 棒
  if(layers.candles)for(let i=s;i<n;i++){
    const p=A.candles[i].filter(k=>['pinBull','engulfBull','pinBear','engulfBear'].includes(k));if(!p.length)continue;
    const bull=CANDLE_BIAS[p[0]]>0;
    // 只標在局部高低點（前後 3 根）出現的反轉 K，避免雜訊
    let ext=true;for(let j=Math.max(0,i-3);j<=Math.min(n-1,i+3);j++){if(j!==i&&(bull?bars[j].low<bars[i].low:bars[j].high>bars[i].high)){ext=false;break;}}
    if(!ext)continue;
    const xx=x(i),yy=bull?y(bars[i].low)+(layers.structure?18:6):y(bars[i].high)-(layers.structure?18:6);
    c.fillStyle=bull?C.up:C.down;c.beginPath();if(bull){c.moveTo(xx,yy);c.lineTo(xx-4,yy+6);c.lineTo(xx+4,yy+6);}else{c.moveTo(xx,yy);c.lineTo(xx-4,yy-6);c.lineTo(xx+4,yy-6);}c.closePath();c.fill();
  }
  // 諧波
  if(layers.harm){
    const pats=[...A.harmonics.filter(hm=>hm.points.D.i>=s).slice(-2),...A.forming.filter(f=>f.status!=='failed'&&f.points.X.i>=s).slice(0,1)];
    for(const hm of pats){
      const pts=['X','A','B','C','D'].map(k=>hm.points[k]).filter(Boolean);
      c.strokeStyle='rgba(162,28,175,.85)';c.lineWidth=1.4;c.beginPath();pts.forEach((p,k)=>{const xx=x(p.i),yy=y(p.price);k?c.lineTo(xx,yy):c.moveTo(xx,yy);});c.stroke();
      c.fillStyle='#a21caf';c.textAlign='center';c.font='bold 11px system-ui, sans-serif';
      ['X','A','B','C','D'].forEach(k=>{const p=hm.points[k];if(p)c.fillText(k,x(p.i),p.type==='H'?y(p.price)-16:y(p.price)+26);});
      c.font='11px system-ui, "Noto Sans TC", sans-serif';
      const za=hm.points.D?x(hm.points.D.i)-step*3:x(hm.points.C.i),zb=W-padR;
      c.fillStyle='rgba(162,28,175,.12)';c.fillRect(za,y(hm.prz.hi),zb-za,Math.max(2,y(hm.prz.lo)-y(hm.prz.hi)));
      c.fillStyle='#a21caf';c.textAlign='left';c.fillText(`${hm.pattern.name}${hm.status==='completed'?'':'（潛在 D 區）'}`,za+3,y(hm.prz.hi)-3);
    }
  }
  // 背離（價格圖）
  if(layers.div)for(const d of A.divs){if(d.i1<s||d.i1>=n)continue;c.strokeStyle=d.dir===1?C.up:C.down;c.lineWidth=1.6;c.setLineDash(d.kind==='hidden'?[4,3]:[]);c.beginPath();c.moveTo(x(d.i1),y(d.p1));c.lineTo(x(d.i2),y(d.p2));c.stroke();c.setLineDash([]);}
  c.restore();
  // 最新價標籤
  const lc=bars[n-1].close,ly=y(lc);c.fillStyle=bars[n-1].close>=bars[n-1].open?C.up:C.down;c.fillRect(W-padR+1,ly-8,padR-2,16);c.fillStyle='#ffffff';c.textAlign='left';c.font='bold 11px system-ui, sans-serif';c.fillText(fmtP(lc),W-padR+5,ly+4);c.font='11px system-ui, "Noto Sans TC", sans-serif';
  // 成交量
  if(A.hasVolume){
    let mv=0;for(let i=s;i<n;i++)mv=Math.max(mv,bars[i].volume||0);
    c.fillStyle=C.muted;c.textAlign='left';c.fillText('量',W-padR+6,volTop+11);
    for(let i=s;i<n;i++){
      const v=bars[i].volume||0,hh=mv?v/mv*volH:0,st=A.vol?.[i]?.state;
      c.fillStyle=st&&st.startsWith('climax')?'rgba(194,124,14,.9)':st==='expUp'?'rgba(15,159,136,.85)':st==='expDown'?'rgba(224,68,92,.85)':bars[i].close>=bars[i].open?'rgba(15,159,136,.35)':'rgba(224,68,92,.35)';
      c.fillRect(x(i)-cw/2,volTop+volH-hh,cw,hh);
    }
  }
  // MACD
  const {dif,dea,hist}=A.macd;let mm=0;for(let i=s;i<n;i++)for(const v of [dif[i],dea[i],hist[i]])if(Number.isFinite(v))mm=Math.max(mm,Math.abs(v));
  if(mm>0){
    const ym=v=>macdTop+macdH/2-v/mm*(macdH/2-4);
    c.strokeStyle=C.grid;c.beginPath();c.moveTo(padL,ym(0));c.lineTo(W-padR,ym(0));c.stroke();
    c.fillStyle=C.muted;c.textAlign='left';c.fillText('MACD',W-padR+6,macdTop+11);
    for(let i=s;i<n;i++){const v=hist[i];if(!Number.isFinite(v))continue;c.fillStyle=v>=0?'rgba(15,159,136,.55)':'rgba(224,68,92,.55)';const a=ym(0),b=ym(v);c.fillRect(x(i)-cw/2,Math.min(a,b),cw,Math.max(1,Math.abs(b-a)));}
    for(const [arr,col] of [[dif,C.blue],[dea,C.amber]]){c.strokeStyle=col;c.lineWidth=1.3;c.beginPath();let st=false;for(let i=s;i<n;i++){const v=arr[i];if(!Number.isFinite(v)){st=false;continue;}st?c.lineTo(x(i),ym(v)):c.moveTo(x(i),ym(v));st=true;}c.stroke();}
    if(layers.div)for(const d of A.divs){if(d.i1<s||d.i2>=n)continue;c.strokeStyle=d.dir===1?C.up:C.down;c.lineWidth=1.6;c.setLineDash(d.kind==='hidden'?[4,3]:[]);c.beginPath();c.moveTo(x(d.i1),ym(d.d1));c.lineTo(x(d.i2),ym(d.d2));c.stroke();c.setLineDash([]);c.fillStyle=d.dir===1?C.up:C.down;c.textAlign='center';c.fillText(d.dir===1?'底背離':'頂背離',x(d.i2),d.dir===1?ym(d.d2)+13:ym(d.d2)-5);}
  }
  // 時間軸
  c.fillStyle=C.axis;c.textAlign='center';
  const ticks=W<560?3:5;
  for(let k=0;k<ticks;k++){const i=s+Math.round((count-1)*(k+0.5)/ticks);const d=bars[i]?.date||'';c.fillText(d.length>10?d.slice(5,16):d.slice(2,10),x(i),H-6);}
}

// ---------- 訊號摘要視窗 ----------
const ACTION={long:{label:'偏多',cls:'long'},short:{label:'偏空',cls:'short'},flat:{label:'空手',cls:'flat'}};
const pct=v=>Number.isFinite(v)?(v*100).toFixed(0)+'%':'—';
const fR=v=>Number.isFinite(v)?`${v>=0?'+':''}${v.toFixed(2)}R`:'—';
function signalStripHTML(e){
  if(!signal)return '';
  const a=ACTION[signal.decision.action];
  return `<section class="card signal-strip ${a.cls}"><div><small>SMC 狀態 · 教學用</small><strong>${a.label}</strong></div><button type="button" class="small-btn" data-signal-open>開啟</button></section>`;
}
function openSignalModal(h){
  if(!signal)return;closeSignalModal();
  const e=h.escapeHTML,sig=signal,a=ACTION[sig.decision.action];
  const box=document.createElement('div');
  box.id='signal-modal';box.className='modal-backdrop';
  box.innerHTML=`<div class="modal-card ${a.cls} modal-sm" role="dialog" aria-modal="true" aria-labelledby="sig-title">
   <div class="modal-head"><div><small>${e(sig.symbol)} · ${TF_LABEL[sig.tf]} · ${e(sig.date)}</small><h2 id="sig-title">SMC 狀態</h2></div><button type="button" class="modal-x" data-close aria-label="關閉">×</button></div>
   <div class="sig-main"><div class="sig-badge ${a.cls}">${a.label}</div><span class="vtag bad">教學用 · 未通過驗證</span></div>
   <div class="modal-actions"><label class="sig-pref"><input type="checkbox" data-pref ${popupEnabled()?'':'checked'}> 不再自動跳出</label><span class="modal-btns"><button type="button" class="small-btn" data-goto-overview>看 LRC／HSO</button><button type="button" class="primary-btn" data-close>關閉</button></span></div>
  </div>`;
  document.body.appendChild(box);document.body.classList.add('modal-open');
  box.addEventListener('click',ev=>{
    if(ev.target.closest('[data-goto-overview]')){closeSignalModal();document.querySelector('[data-page="overview"]')?.click();return;}
    if(ev.target===box||ev.target.closest('[data-close]'))closeSignalModal();
  });
  box.querySelector('[data-pref]').addEventListener('change',ev=>{try{localStorage.setItem(POPUP_PREF,ev.target.checked?'off':'on');}catch{}});
  box.querySelector('.modal-x').focus({preventScroll:true});
}
export function closeSignalModal(){document.getElementById('signal-modal')?.remove();document.body.classList.remove('modal-open');}

// ---------- V6.14：圖表標註搬到個股總覽（tvchart 疊加層） ----------
/** 分析結果 A（analyze 的輸出）畫到 tvchart：under＝K 棒下方、over＝上方、pane＝MACD 副圖。 */
export function paOverlays(A,layers,tf){
  const {bars}=A;
  const F='11px Inter,"Noto Sans TC",system-ui,sans-serif',FB='bold 10px Inter,system-ui,sans-serif';
  const under=(c,g)=>{
    const {x,y,step,plotW:R,i0:s,padT,plotH}=g,n=g.i1+1;
    c.save();c.font=F;
    if(tf==='15m'&&layers.fvg&&Number.isFinite(bars[0]?.time)){c.fillStyle='rgba(124,58,237,.07)';for(let i=s;i<n;i++)if(silverBullet(bars[i].time))c.fillRect(x(i)-step/2,padT,step,plotH);}
    if(layers.fib&&A.fib){
      const f=A.fib,x0=Math.max(0,x(Math.max(f.startI,s))-step/2),x1=R;
      const o1=y(f.ote[0]),o2=y(f.ote[1]);c.fillStyle='rgba(194,124,14,.08)';c.fillRect(x0,Math.min(o1,o2),x1-x0,Math.abs(o2-o1));
      const used=[];const place=(yy,txt,prio)=>{if(!prio&&used.some(u=>Math.abs(u-yy)<12))return;used.push(yy);const tw=c.measureText(txt).width;c.fillStyle='rgba(255,255,255,.9)';c.fillRect(x1-tw-8,yy-13,tw+6,13);c.fillStyle='rgba(194,124,14,.95)';c.textAlign='right';c.fillText(txt,x1-4,yy-3);};
      for(const r of f.retrace){const yy=y(r.price);c.strokeStyle=r.r===0.5?'rgba(194,124,14,.85)':'rgba(194,124,14,.38)';c.lineWidth=r.r===0.5?1.3:1;c.beginPath();c.moveTo(x0,yy);c.lineTo(x1,yy);c.stroke();}
      c.lineWidth=1;
      for(const k of [0.5,0.618,0.786,0,1,0.382,0.705,0.236]){const r=f.retrace.find(q=>q.r===k);if(r)place(y(r.price),`${k}${k===0.5?' 分界':''}`,k===0.5);}
      c.setLineDash([5,4]);for(const t of f.ext){const yy=y(t.price);c.strokeStyle='rgba(194,124,14,.6)';c.beginPath();c.moveTo(x(Math.max(f.cI??s,s)),yy);c.lineTo(x1,yy);c.stroke();place(yy,'延伸 '+t.k,false);}c.setLineDash([]);
    }
    if(layers.fvg){
      const openG=A.fvgs.filter(q=>(q.status==='open'||q.status==='touched')&&q.i>=s).slice(-6);
      const invG=A.fvgs.filter(q=>q.status==='inverted'&&q.end>=s).slice(-3);
      for(const q of [...openG,...invG]){
        const endI=q.end??n-1;if(endI<s)continue;
        const open=q.status==='open'||q.status==='touched';
        const col=q.dir===1?'37,99,235':'194,124,14';
        const xa=x(Math.max(q.i,s))-step/2,xb=open?R:x(endI)+step/2;
        c.fillStyle=`rgba(${col},${open?0.2:0.08})`;c.fillRect(xa,y(q.top),xb-xa,Math.max(1,y(q.bottom)-y(q.top)));
        if(q.status==='inverted'&&q.end>=n-80){c.setLineDash([3,3]);c.strokeStyle=`rgba(${col},.7)`;c.strokeRect(x(q.end)-step/2,y(q.top),R-x(q.end)+step/2,Math.max(1,y(q.bottom)-y(q.top)));c.setLineDash([]);c.fillStyle=`rgba(${col},.9)`;c.textAlign='left';c.fillText('IFVG',x(q.end)+2,y(q.top)-2);}
        else if(open&&step*(n-q.i)>26){c.fillStyle=`rgba(${col},.95)`;c.textAlign='left';c.fillText('FVG',xa+2,y(q.top)-2);}
      }
    }
    if(layers.ob){
      const liveO=A.obs.filter(o=>o.status==='active'||o.status==='tested'||o.status==='breaker').slice(-6);
      const deadO=A.obs.filter(o=>o.status==='reclaimed'&&o.i>=s).slice(-4);
      for(const o of [...deadO,...liveO]){
        const live=o.status==='active'||o.status==='tested'||o.status==='breaker';
        const endI=live?n-1:(o.end??o.broken??n-1);if(endI<s)continue;
        const col=o.status==='breaker'||o.status==='reclaimed'?'124,58,237':o.dir===1?'15,159,136':'224,68,92';
        const xa=x(Math.max(o.i,s))-step/2,xb=live?R:x(endI)+step/2;
        c.fillStyle=`rgba(${col},${live?0.2:0.07})`;c.fillRect(xa,y(o.top),xb-xa,Math.max(1,y(o.bottom)-y(o.top)));
        c.strokeStyle=`rgba(${col},${live?0.75:0.3})`;c.strokeRect(xa,y(o.top),xb-xa,Math.max(1,y(o.bottom)-y(o.top)));
        if(live){c.fillStyle=`rgba(${col},1)`;c.textAlign='left';c.fillText(o.status==='breaker'?'BB':'OB',xa+3,y(o.top)+11);}
      }
    }
    c.restore();
  };
  const over=(c,g)=>{
    const {x,y,step,plotW:R,i0:s}=g,n=g.i1+1;
    c.save();c.font=F;
    if(layers.sweep)for(const q of A.equal){if(q.i2<s)continue;c.setLineDash([1,3]);c.strokeStyle=C.amber;c.beginPath();c.moveTo(x(Math.max(q.i1,s)),y(q.level));c.lineTo(Math.min(R,x(Math.min(n-1,q.i2+12))),y(q.level));c.stroke();c.setLineDash([]);c.fillStyle=C.amber;c.textAlign='left';c.fillText(q.type,x(Math.max(q.i1,s))+2,y(q.level)+(q.type==='EQH'?-3:11));}
    if(layers.events)for(const e of A.structure.events){
      if(e.i<s)continue;const col=e.dir===1?C.up:C.down,yy=y(e.level);
      c.setLineDash([4,3]);c.strokeStyle=col;c.lineWidth=1.1;c.beginPath();c.moveTo(x(Math.max(e.from,s)),yy);c.lineTo(x(e.i),yy);c.stroke();c.setLineDash([]);c.lineWidth=1;
      c.fillStyle=col;c.textAlign='center';c.font=FB;c.fillText(e.type,(x(Math.max(e.from,s))+x(e.i))/2,yy+(e.dir===1?-4:12));c.font=F;
    }
    if(layers.structure)for(const p of A.structure.swings){
      if(p.i<s)continue;const isH=p.type==='H';
      c.fillStyle=p.label==='HH'||p.label==='HL'?C.up:p.label==='LH'||p.label==='LL'?C.down:C.muted;c.textAlign='center';c.font=FB;
      c.fillText(p.label,x(p.i),isH?y(p.price)-6:y(p.price)+14);c.font=F;
    }
    if(layers.sweep)for(const q of A.sweeps){if(q.i<s)continue;const xx=x(q.i),yy=q.dir===1?y(bars[q.i].low):y(bars[q.i].high);c.strokeStyle=C.amber;c.lineWidth=1.4;c.beginPath();c.arc(xx,yy,4,0,Math.PI*2);c.stroke();c.lineWidth=1;}
    if(layers.candles)for(let i=s;i<n;i++){
      const p=A.candles[i].filter(k=>['pinBull','engulfBull','pinBear','engulfBear'].includes(k));if(!p.length)continue;
      const bull=CANDLE_BIAS[p[0]]>0;
      let ext=true;for(let j=Math.max(0,i-3);j<=Math.min(A.n-1,i+3);j++){if(j!==i&&(bull?bars[j].low<bars[i].low:bars[j].high>bars[i].high)){ext=false;break;}}
      if(!ext)continue;
      const xx=x(i),yy=bull?y(bars[i].low)+(layers.structure?18:6):y(bars[i].high)-(layers.structure?18:6);
      c.fillStyle=bull?C.up:C.down;c.beginPath();if(bull){c.moveTo(xx,yy);c.lineTo(xx-4,yy+6);c.lineTo(xx+4,yy+6);}else{c.moveTo(xx,yy);c.lineTo(xx-4,yy-6);c.lineTo(xx+4,yy-6);}c.closePath();c.fill();
    }
    if(layers.harm){
      const pats=[...A.harmonics.filter(hm=>hm.points.D.i>=s).slice(-2),...A.forming.filter(f=>f.status!=='failed'&&f.points.X.i>=s).slice(0,1)];
      for(const hm of pats){
        const pts=['X','A','B','C','D'].map(k=>hm.points[k]).filter(Boolean);
        c.strokeStyle='rgba(162,28,175,.85)';c.lineWidth=1.4;c.beginPath();pts.forEach((p,k)=>{const xx=x(p.i),yy=y(p.price);k?c.lineTo(xx,yy):c.moveTo(xx,yy);});c.stroke();c.lineWidth=1;
        c.fillStyle='#a21caf';c.textAlign='center';c.font='bold 11px Inter,system-ui,sans-serif';
        ['X','A','B','C','D'].forEach(k=>{const p=hm.points[k];if(p)c.fillText(k,x(p.i),p.type==='H'?y(p.price)-16:y(p.price)+26);});
        c.font=F;
        const za=hm.points.D?x(hm.points.D.i)-step*3:x(hm.points.C.i),zb=R;
        c.fillStyle='rgba(162,28,175,.12)';c.fillRect(za,y(hm.prz.hi),zb-za,Math.max(2,y(hm.prz.lo)-y(hm.prz.hi)));
        c.fillStyle='#a21caf';c.textAlign='left';c.fillText(`${hm.pattern.name}${hm.status==='completed'?'':'（潛在 D 區）'}`,za+3,y(hm.prz.hi)-3);
      }
    }
    if(layers.div)for(const d of A.divs){if(d.i1<s||d.i1>=n)continue;c.strokeStyle=d.dir===1?C.up:C.down;c.lineWidth=1.6;c.setLineDash(d.kind==='hidden'?[4,3]:[]);c.beginPath();c.moveTo(x(d.i1),y(d.p1));c.lineTo(x(d.i2),y(d.p2));c.stroke();c.setLineDash([]);c.lineWidth=1;}
    c.restore();
  };
  /** MACD 副圖（DIF、DEA、柱體、背離）。 */
  const pane=(c,g,top,h)=>{
    const {x,plotW:R,i0:s,step}=g,n=g.i1+1,cw=Math.max(1,step*0.68);
    const {dif,dea,hist}=A.macd;let mm=0;for(let i=s;i<n;i++)for(const v of [dif[i],dea[i],hist[i]])if(Number.isFinite(v))mm=Math.max(mm,Math.abs(v));
    c.save();c.font=F;c.fillStyle=C.muted;c.textAlign='left';c.fillText('MACD 12 26 9',6,top+13);
    if(mm>0){
      const ym=v=>top+h/2-v/mm*(h/2-6);
      c.strokeStyle=C.grid;c.beginPath();c.moveTo(0,ym(0));c.lineTo(R,ym(0));c.stroke();
      for(let i=s;i<n;i++){const v=hist[i];if(!Number.isFinite(v))continue;c.fillStyle=v>=0?'rgba(15,159,136,.55)':'rgba(224,68,92,.55)';const a=ym(0),b=ym(v);c.fillRect(x(i)-cw/2,Math.min(a,b),cw,Math.max(1,Math.abs(b-a)));}
      for(const [arr,col] of [[dif,C.blue],[dea,C.amber]]){c.strokeStyle=col;c.lineWidth=1.3;c.beginPath();let st=false;for(let i=s;i<n;i++){const v=arr[i];if(!Number.isFinite(v)){st=false;continue;}st?c.lineTo(x(i),ym(v)):c.moveTo(x(i),ym(v));st=true;}c.stroke();}
      c.lineWidth=1;
      if(layers.div)for(const d of A.divs){if(d.i1<s||d.i2>=n)continue;c.strokeStyle=d.dir===1?C.up:C.down;c.lineWidth=1.6;c.setLineDash(d.kind==='hidden'?[4,3]:[]);c.beginPath();c.moveTo(x(d.i1),ym(d.d1));c.lineTo(x(d.i2),ym(d.d2));c.stroke();c.setLineDash([]);c.lineWidth=1;c.fillStyle=d.dir===1?C.up:C.down;c.textAlign='center';c.fillText(d.dir===1?'底背離':'頂背離',x(d.i2),d.dir===1?ym(d.d2)+13:ym(d.d2)-5);}
      c.fillStyle=C.axis;c.textAlign='left';c.fillText(mm.toPrecision(3),R+7,top+12);c.fillText((-mm).toPrecision(3),R+7,top+h-4);
    }
    c.restore();
  };
  return {under,over,pane};
}
