// Replace this URL only if your separate Cloudflare API Worker has a different address.
const API_BASE='https://alpha-sim-api.dssass.workers.dev';
import {avg,quantile,std,pctChanges,movingAverage,rsi,signals,normalize,stats,align,corr,backtest,portfolio,monteCarlo,demoSeries,demoIntraday} from './analytics.mjs?v=7.90';
import {C,ink,setTheme} from './theme.mjs?v=7.90';
import {computeDivergence,divergenceOverlay,divMeaning,DIV_MAIN,DIV_EXTRA,DIV_MEANING} from './divergence.mjs?v=7.90';
import {normalizeBars,aggregateBars,toBars,macd as paMacd} from './pa.mjs?v=7.90';
import {createTVChart,fmtPrice,fmtVol} from './tvchart.mjs?v=7.90';
import {runLRC,runHSO,withTime,grade} from './strategies.mjs?v=7.90';
import {summarize,randomBaseline} from './validation.mjs?v=7.90';
import {renderValidation,badgeFor,badgeHTML,badgeShortHTML} from './validate.mjs?v=7.90';
import {renderSMC,paOverlays} from './smc.mjs?v=7.90';
import {CATALOG,GROUPS,filterCatalog,standardizeTicker,TW_ALL} from './symbols.mjs?v=7.90';
import {renderFlow} from './flow.mjs?v=7.90';
import {computeChan,LAYER as CHAN_LAYER} from './chan.mjs?v=7.90';
import {computeStructure,computePlan} from './chanx.mjs?v=7.90';
import {chanOverlays} from './chandraw.mjs?v=7.90';
import {mountDesk,stopDesk,paperPrices,paperCount,pairOf} from './desk.mjs?v=7.90';
import {createDrawer} from './draw.mjs?v=7.90';

const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (v,d=2) => Number.isFinite(v) ? v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d}) : '—';
const percent = (v,d=2) => Number.isFinite(v) ? `${v>=0?'+':''}${fmt(v*100,d)}%` : '—';
const currency = v => Number.isFinite(v)?fmt(v,2):'—';
const colorClass = x => Number.isFinite(x)?(x>=0?'good':'bad'):'';
const titles={
 overview:['個股總覽',''],
 compare:['多股票比較',''],
 backtest:['策略回測',''],
 portfolio:['投資組合',''],
 fundamental:['基本面與估值',''],
 simulation:['情境模擬',''],
 validate:['策略驗證',''],
 smc:['價格行為／SMC',''],
 flow:['籌碼判讀','價格位置 × CVD × 持倉量 × 資金費率 × 掛單差（加密貨幣，Binance 公開資料）']
};
const state={page:'overview',prices:new Map(),csv:new Map(),source:new Map(),valuation:null,
   compareSymbols:'2330.TW, AAPL, BTC-USD',weights:{},
   btStrategy:'lrc',stratTf:'auto',ovTf:'auto',lrcL:true,lrcS:true,btCost:10,btFast:20,btSlow:60,btEntry:30,btExit:55,btLookback:40,btSwing:5,
   smcTf:'1d',smcSwing:'5',smcCount:'150',smcLayers:{structure:true,events:true,ob:true,fvg:true,fib:true,harm:true,div:true,candles:true,sweep:false},
   flowTf:'4h',
   riskDir:'long',riskCapital:100000,riskPct:1,riskEntry:'',riskStop:'',riskTarget:'',riskSymbol:'',intra:new Map(),
   portMode:'hold',portCost:10,
   eps:'',bps:'',fairPE:18,lowPE:12,highPE:25,fairPB:2,
   mcDays:90,mcTrials:1000,mcDrift:'auto',mcVol:'auto',mcSeed:42,
   initialized:false,loading:false,pending:false,pendingForce:false};
const COLORS=['#5b9dff','#3fb68b','#e0a73a','#e5625e','#a78bfa','#38bdd1','#e08a4a','#9ccc4a'];
const getTicker=()=>standardizeTicker($('symbol').value||'2330.TW');
const period=()=> $('period').value;
const mode=()=> $('dataMode').value;
const rf=()=> (Number($('riskFree').value)||0)/100;
let noticeT=0;
function addNotice(msg,kind=''){const el=$('notice');el.textContent=msg;el.className='notice '+kind;el.hidden=!msg;clearTimeout(noticeT);if(msg&&state.page==='overview')noticeT=setTimeout(()=>{el.hidden=true;},kind==='error'?9000:5000);}
function status(text){$('sourceState').textContent=text;$('modeTag').textContent=mode()==='demo'?'示範數據':'公開資料 / CSV';}
function metric(label,value,hint='',tone='') {return `<div class="metric card"><span class="k">${escapeHTML(label)}</span><span class="v ${tone}">${escapeHTML(value)}</span><span class="hint">${escapeHTML(hint)}</span></div>`;}
function statMetrics(s,spot,days){return `<div class="metric-grid m4">${metric('收盤價',currency(spot))}${metric('累積報酬',percent(s?.total),'',colorClass(s?.total))}${metric('年化波動',percent(s?.volatility))}${metric('最大回撤',percent(s?.maxDD),'','bad')}</div>`;}
const card=(title,inside,meta='')=>`<section class="chart-card card"><div class="card-head"><h2>${escapeHTML(title)}</h2>${meta?`<span class="right">${escapeHTML(meta)}</span>`:''}</div>${inside}</section>`;
const chart=(id,large=false)=>`<div class="chart-wrap ${large?'large':''}"><canvas id="${id}" role="img" aria-label="${escapeHTML(id)} 趨勢圖"></canvas></div>`;
const table=(heads,rows)=>`<div class="table-card card"><div class="table-scroller"><table class="table"><thead><tr>${heads.map(h=>`<th>${escapeHTML(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((c,i)=>`<td class="${i===0?'strong':''}">${escapeHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
const field=(id,title,kind,value,attrs='')=>`<div class="field"><label for="${id}">${escapeHTML(title)}</label><input id="${id}" type="${kind}" value="${escapeHTML(value)}" ${attrs}></div>`;
const select=(id,label,options,value)=>`<div class="field"><label for="${id}">${escapeHTML(label)}</label><select id="${id}">${options.map(([v,t])=>`<option value="${escapeHTML(v)}" ${value===v?'selected':''}>${escapeHTML(t)}</option>`).join('')}</select></div>`;
const btn=(action,text,primary=false)=>`<button class="${primary?'primary-btn':'small-btn'}" data-action="${action}">${escapeHTML(text)}</button>`;
const note=(text)=>`<p class="detail">${escapeHTML(text)}</p>`;
const getAll=(s)=>s.split(/[,，\s;；]+/).map(x=>standardizeTicker(x.trim())).filter(Boolean);
function seriesKey(t){return `${mode()}_${period()}_${t}`;}
/** 台股代碼找不到時，自動在 .TW（上市）與 .TWO（上櫃）之間互換重試一次。 */
async function fetchRows(t,force=false){
 try{return await fetchRowsRaw(t,force);}
 catch(e){
  const m=/^(\d{4,6}[A-Z]?)\.(TW|TWO)$/.exec(String(t).toUpperCase());
  if(!m||mode()==='demo'||state.csv.has(String(t).toUpperCase()))throw e;
  const alt=m[1]+(m[2]==='TW'?'.TWO':'.TW');
  try{const r=await fetchRowsRaw(alt,force);return {...r,resolved:alt};}catch{throw e;}
 }
}
const demoN=()=>({'1y':260,'2y':530,'5y':1280,'10y':2520})[period()];
async function fetchRowsRaw(t,force=false){
 const symbol=t.toUpperCase();
 if(mode()==='demo')return {rows:demoSeries(symbol,demoN()),source:'示範數據（非真實行情）',basis:'示範價格'};
 if(state.csv.has(symbol))return {rows:state.csv.get(symbol),source:'匯入的 CSV（使用者自行提供）',basis:'CSV 收盤價'};
 const key=seriesKey(symbol);if(!force&&state.prices.has(key))return state.prices.get(key);
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),14000);
 try{
  const r=await fetch(`${API_BASE}/api/prices?symbol=${encodeURIComponent(symbol)}&range=${period()}`,{signal:ctl.signal});
  const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{throw Error('API 沒有回傳 JSON，請確認 Worker 的 /api/health 可使用')}if(!r.ok)throw Error(data.error||'行情服務無法使用');
  const rows=normalize(data.rows);if(rows.length<65)throw Error('有效資料少於 65 個交易日');
  const response={rows,source:data.source||'公開行情',basis:data.basis||'收盤價',note:data.note};state.prices.set(key,response);return response;
 }catch(e){throw Error(`${symbol}：${e.name==='AbortError'?'資料請求逾時':e.message}`);}finally{clearTimeout(timer);}
}
async function fetchValuation(t){
 if(!/^\d{4,6}\.TW$/.test(t))return {error:'證交所公開估值資料目前限上市台股（.TW）。其他標的請自行輸入估值參數。'};
 try{const r=await fetch(`${API_BASE}/api/valuation?symbol=${encodeURIComponent(t)}`);const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{throw Error('API 沒有回傳 JSON，請確認 Worker 的 /api/health 可使用')}if(!r.ok)throw Error(data.error||'資料暫不可用');return data;}
 catch(e){return {error:'證交所估值資料讀取失敗：'+e.message};}
}
async function fetchIntraday(t,interval,force=false){
 const symbol=t.toUpperCase(),minutes={'5m':5,'15m':15,'1h':60,'4h':240}[interval]||60;
 if(mode()==='demo'){const rows=demoIntraday(symbol,minutes),k=demoSeries(symbol,demoN()).at(-1).close/rows.at(-1).close;for(const b of rows)for(const f of ['open','high','low','close'])b[f]=+(b[f]*k).toFixed(3);return {rows,source:'示範數據（非真實行情）',tz:'UTC'};}
 if(state.csv.has(symbol))throw Error('此代碼使用匯入的 CSV（日線），沒有日內資料');
 const key=`${interval}_${symbol}`,hit=state.intra.get(key);
 if(!force&&hit&&Date.now()-hit.at<120000)return hit.value;
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),14000);
 try{
  const r=await fetch(`${API_BASE}/api/prices?symbol=${encodeURIComponent(symbol)}&range=1y&interval=${interval}`,{signal:ctl.signal});
  const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{throw Error('API 沒有回傳 JSON')}
  if(!r.ok)throw Error(data.error||'日內行情無法使用');
  if(data.interval!==interval)throw Error('行情 Worker 尚未更新，暫不支援日內週期；請部署新版 worker.js');
  const rows=normalizeBars(data.rows);if(rows.length<60)throw Error('日內 K 棒少於 60 根');
  const value={rows,source:data.source||'公開行情',tz:data.tz||''};state.intra.set(key,{at:Date.now(),value});return value;
 }catch(e){throw Error(e.name==='AbortError'?'日內資料請求逾時':e.message);}finally{clearTimeout(timer);}
}
async function renderSMCPage(rows,symbol,quiet=false,force=false){
 if(state.riskSymbol!==symbol){state.riskSymbol=symbol;state.riskEntry='';state.riskStop='';state.riskTarget='';}
 const src=state.source.get(symbol);
 const ctx={mount:$('workspace'),symbol,state,quiet,daily:{rows,source:src?.source||'日線資料'},
  fetchIntraday:iv=>fetchIntraday(symbol,iv,force&&!quiet),h:{escapeHTML},
  rerun:()=>renderSMCPage(rows,symbol,true).catch(e=>addNotice(e.message,'error')),
  rerender:()=>renderSMCPage(rows,symbol,true).catch(e=>addNotice(e.message,'error'))};
 await renderSMC(ctx);
}
async function run(force=false){
 if(state.page==='validate'){renderValidation($('workspace'));status('驗證報告');addNotice('');return;}
 if(state.loading){state.pending=true;state.pendingForce=state.pendingForce||force;return;}
 stopDesk();ovDesk=null;if(state.page!=='overview')$('ovBar').innerHTML='';state.loading=true;$('analyzeBtn').disabled=true;status('資料讀取中…');
 const old=state.page==='overview'?$('tv-root'):null; // 個股總覽換週期、換代碼時，舊圖留著等新資料
 if(old){old.classList.add('is-loading');old.inert=true;}
 else if($('multiList')?.dataset.page===state.page){$('workspace').classList.add('is-loading');$('workspace').inert=true;} // 比較、投資組合加減商品時也留著
 else $('workspace').innerHTML='<div class="card empty"><h2>正在準備分析…</h2><p>首次讀取免費行情可能需要幾秒鐘。</p></div>';
 try {
  let symbol=getTicker();showSymbol(symbol);
  if(!/^[A-Z0-9^.=_:-]{1,25}$/.test(symbol))throw Error('主要股票代碼格式不正確');
  if(state.page==='flow'){
   status('讀取 Binance…');
   await renderFlow({mount:$('workspace'),symbol,tf:state.flowTf,force,demo:mode()==='demo',plots});
   status(mode()==='demo'?'示範數據':'Binance 公開資料');addNotice('');return;
  }
  let symbols=(state.page==='compare'||state.page==='portfolio')?getAll(state.compareSymbols):[symbol];
  if(state.page==='compare'||state.page==='portfolio'){symbols=[...new Set(symbols)];if(symbols.length<2)throw Error('至少要 2 檔，從上面的「加入商品」再加一檔。');if(symbols.length>8)throw Error(`最多放 8 檔，現在有 ${symbols.length} 檔，先按 × 拿掉幾檔。`);}
  const loaded=await Promise.allSettled(symbols.map(s=>fetchRows(s,force)));
  const series={},errors=[],fixed=[];
  loaded.forEach((v,i)=>{
   if(v.status==='fulfilled'&&v.value.resolved&&v.value.resolved!==symbols[i]){
    fixed.push(`${symbols[i]} → ${v.value.resolved}`);
    if(symbols[i]===symbol){symbol=v.value.resolved;showSymbol(symbol);}
    state.compareSymbols=state.compareSymbols.split(/[,，\s;；]+/).map(x=>standardizeTicker(x)===symbols[i]?v.value.resolved:x).join(', ');
    symbols[i]=v.value.resolved;
   }if(v.status==='fulfilled'){series[symbols[i]]=v.value.rows;state.source.set(symbols[i],v.value);}else errors.push(v.reason?.message||'讀取失敗');});
  const single=series[symbol]??(state.page==='compare'||state.page==='portfolio'?null:Object.values(series)[0]);
  if(!Object.keys(series).length)throw Error(errors.join('；')+'。可切換「示範數據」，或按下「匯入 CSV」使用自有資料。');
  if((state.page==='compare'||state.page==='portfolio')&&Object.keys(series).length<2)throw Error('至少需要成功載入 2 檔股票才能比較或計算投資組合。'+errors.join('；'));
  const src=state.source.get(symbols.find(s=>series[s]));
  status(mode()==='demo'?'示範數據':'');
  let msg=mode()==='demo'?'示範數據，非真實行情':'';
  if(fixed.length)msg+=(msg?'　':'')+'代碼已更正：'+fixed.join('、');
  if(errors.length)msg+=(msg?'　':'')+'讀取失敗：'+errors.join('；');
  addNotice(msg,mode()==='demo'?'demo':errors.length?'warning':'');
  if(state.page==='overview')await renderOverview(single,symbol);
  else if(state.page==='compare')renderCompare(series);
  else if(state.page==='backtest')await renderBacktest(single,symbol);
  else if(state.page==='portfolio')renderPortfolio(series);
  else if(state.page==='simulation')renderSimulation(single,symbol);
  else if(state.page==='smc')await renderSMCPage(single,symbol,false,force);
  else if(state.page==='fundamental'){
   const valuation=mode()==='demo'?{error:'示範模式不包含真實財報或估值資料。'}:await fetchValuation(symbol);
   renderFundamental(single,symbol,valuation);
  }
 }catch(e){status('需調整資料');$('ovBar').innerHTML='';addNotice('');$('workspace').innerHTML=`${multiPage()?multiHTML():''}<section class="card empty"><h2>目前無法完成分析</h2><p>${escapeHTML(e.message)}</p><div class="action-row">${btn('tryDemo','切換示範模式')}${btn('upload','匯入 CSV')}</div></section>`;}
 finally{$('workspace').classList.remove('is-loading');$('workspace').inert=false;state.loading=false;$('analyzeBtn').disabled=false;if(state.pending){const f=state.pendingForce;state.pending=false;state.pendingForce=false;queueMicrotask(()=>run(f));}}
}
function strategyRules(name,params={}){
 if(name==='ma')return `短均線 MA${params.fast??20} 高於長均線 MA${params.slow??60} 為持有條件；由下轉上觸發進場，由上轉下（含相等）觸發退出。`;
 if(name==='rsi')return `RSI(14) ≤ ${params.entry??30} 且未持有時觸發進場；RSI(14) ≥ ${params.exit??55} 時觸發退出。`;
 if(name==='channel')return `收盤價突破之前 ${params.lookback??40} 日最高收盤價時進場；跌破之前 ${params.lookback??40} 日最低收盤價時退出。`;
 if(name==='macd')return 'MACD（12, 26, 9）的 DIF 在 DEA 上方時持有；DIF 跌破 DEA 時退出。';
 if(name==='smc')return `SMC 結構：擺動點左右各 ${params.swing??5} 根確認，收盤突破前高（BOS／CHoCH 向上）後持有，收盤跌破前低轉為空頭結構時退出。`;
 return '買進持有基準：資料開始後維持持有，不設定技術性賣出訊號。';
}
function signalSnapshot(rows,name,params){
 const desired=signals(rows.map(r=>r.close),name,params,rows),last=desired.length-1;
 const prior=last>0?desired[last-1]:0,now=desired[last];
 const changes=[];
 for(let i=1;i<desired.length;i++)if(desired[i]!==desired[i-1])changes.push({index:i,date:rows[i].date,price:rows[i].close,kind:desired[i]?'buy':'sell'});
 const latest=changes.at(-1)||null;
 const state=now===1?(prior===0?'new-buy':'hold'):(prior===1?'new-sell':'wait');
 const label={'new-buy':'新買進條件','new-sell':'新賣出條件','hold':'持有條件成立','wait':'等待進場'}[state];
 const summary={
  'new-buy':'最新收盤才符合進場規則。這是策略訊號，不是已成交的委託。',
  'new-sell':'最新收盤才符合退場規則。這是策略訊號，不是已成交的委託。',
  'hold':'策略目前處於持有條件，但最新收盤沒有新買進訊號。',
  'wait':'策略目前不符合進場條件，最新收盤沒有新賣出訊號。'
 }[state];
 return {state,label,summary,latest,changes,now,date:rows[last].date,price:rows[last].close};
}
function signalPanel(rows,name,params,showLink=true){
 const t=signalSnapshot(rows,name,params),tone=t.state==='new-buy'?'signal-buy':t.state==='new-sell'?'signal-sell':t.state==='hold'?'signal-hold':'signal-wait';
 const timing=`訊號以 ${escapeHTML(t.date)} 收盤資料確認。若按本網站的回測假設，最早在下一個交易日收盤模擬執行，並非預知當日盤中訊號。`;
 return `<section class="signal-card card ${tone}" aria-label="最新策略訊號"><div class="signal-heading"><div><span class="signal-overline">最新策略狀態 · ${escapeHTML(t.date)}</span><h2>${escapeHTML(t.label)}</h2><p>${escapeHTML(t.summary)}</p></div><span class="signal-symbol">${t.now===1?'多方規則':'空手規則'}</span></div><div class="signal-grid"><div><small>資料截止日</small><strong>${escapeHTML(t.date)}</strong></div><div><small>訊號日參考收盤價</small><strong>${currency(t.price)}</strong></div><div><small>上一個狀態切換日</small><strong>${t.latest?escapeHTML(t.latest.date)+'（'+(t.latest.kind==='buy'?'進場':'退出')+'）':'期間內無切換'}</strong></div></div><div class="signal-explain"><strong>規則：</strong>${escapeHTML(strategyRules(name,params))}<p>${timing} ${mode()==='demo'?'目前為虛構示範價格，不能據此實際交易。':'資料非即時；調整後收盤價不等於可實際成交價格。'} 無保證收益，亦未設定額外停損。</p></div>${showLink?`<div class="action-row">${btn('jumpBacktest','查看歷史買賣點與策略績效 →',true)}</div>`:''}</section>`;
}
// ===== 使用者策略：LRC 通道突破（多空）＋ HSO 精簡版（只做多，2026/10/08 定案）=====
const isCrypto=t=>/-(USD|USDT)$/.test(t)||t.startsWith('CRYPTO:');
const stratTf=symbol=>state.stratTf==='auto'?(isCrypto(symbol)?'4h':'1d'):state.stratTf;
const TF_NAME={'1d':'日線','4h':'4 小時','1h':'1 小時','15m':'15 分','5m':'5 分'};
const ovTfOf=symbol=>state.ovTf==='auto'?(isCrypto(symbol)?'4h':'1d'):state.ovTf;
/** 取策略用的 K 棒：日線直接用；4H 優先向 Worker 要 4h，舊版 Worker 則用 1 小時合併。 */
async function getStratBars(symbol,daily,tf){
 if(tf==='1d')return {bars:withTime(daily),note:''};
 try{const r=await fetchIntraday(symbol,'4h');return {bars:r.rows,note:''};}
 catch(e4){
  const r=await fetchIntraday(symbol,'1h');
  return {bars:aggregateBars(r.rows,4),note:`4H 由最近 ${r.rows.length} 根 1 小時 K 合併（加密貨幣約 2 個月、股票約 1 年），HSO 需 200 根暖機，樣本很少。更新行情 Worker 後可取得約 2 年 4H。`};
 }
}
/** 個股總覽用：日線、4H、1H、15 分。 */
async function getBarsFor(symbol,daily,tf){
 if(tf==='1d'||tf==='4h')return getStratBars(symbol,daily,tf);
 const r=await fetchIntraday(symbol,tf);return {bars:r.rows,note:''};
}
const fR=v=>Number.isFinite(v)?`${v>=0?'+':''}${v.toFixed(2)}R`:'—';
const fPct=v=>Number.isFinite(v)?(v*100).toFixed(0)+'%':'—';
const fNum=v=>Number.isFinite(v)?v.toFixed(2):'—';
const tfSelect=()=>select('stratTf','週期',[['auto','自動'],['4h','4 小時'],['1d','日線']],state.stratTf);
// ===== V6.12／V6.14 個股總覽：TradingView 風格（圖表為主）＋纏論、價格行為／SMC 指標 =====
const IS_MOBILE=typeof matchMedia==='function'&&matchMedia('(max-width:770px)').matches;
const OV_STORE=IS_MOBILE?'alphaSimOverviewLayersM':'alphaSimOverviewLayers';
// 每項：[代號, 名稱, 一句白話說明, 搜尋用的別名]；說明寫它在圖上畫什麼，改畫法時要一起改
const OV_GROUPS=[
 ['均線',[['ema','EMA 21／55','短期和中期兩條均線','移動平均 支撐 壓力'],['hso','HSO 均線','EMA 41、EMA 72、SMA 200','移動平均 支撐 壓力 年線'],['pma','PMA 七條均線（Pulu）','12、144、169、288、338、576、676','移動平均 維加斯 vegas pulu'],['pmaFill','均線間填色','長期均線兩條一組，中間上色','pma']]],
 ['通道',[['lrc','LRC 通道','趨勢的中線和上下邊界','線性迴歸 趨勢 支撐 壓力 停損'],['marks','LRC 進場標記','收盤突破通道後的進場位置','買點 賣點 突破 訊號']]],
 ['動能和成交量',[['vol','成交量','每根 K 棒底下的量柱','volume 量能'],['macd','MACD','漲跌動能，畫在圖表下方','趨勢 柱狀'],['div','多指標背離','和 RSI、MACD、OBV、MFI 走勢不一致','divergence 反轉 轉強 轉弱'],['divHist','加看 Hist','MACD 柱狀，對動能變化較敏感','背離'],['divCmf','加看 CMF','資金流向，和 OBV、MFI 同屬量價類','背離']]],
 ['SMC 結構',[['chanBi','筆與中樞','把漲跌連成折線，框出盤整區','頂底分型 纏論 盤整'],['chanBs','買賣點','一、二、三類買點和賣點','頂底分型 纏論 訊號 進場'],['chanNw','高低點保護','目前趨勢的突破價和防守價','停損 支撐 壓力 結構'],['chanSmc','OB／FVG／IDM／OTE','訂單區塊、價格缺口、誘導點、回檔區','order block fvg 支撐 壓力 進場'],['chanRange','包含 K 線範圍','一根大 K 包住前後 K 的高低區間','inside bar 突破'],['chanEq','等高點／等低點','兩次停在差不多價位的高點或低點','流動性 雙頂 雙底 支撐 壓力'],['chanFib','Fib 0.5／0.618','最近一段漲跌的回檔價位','斐波那契 支撐 壓力 回撤'],['chanPin','Pinbar','影線特別長的 K 棒','錘子 反轉 型態'],['chanPlan','流程表','由大到小的判斷步驟，在「分析」分頁','多空 方向 下一步']]]
];
const OV_DEFAULT_PC={lrc:true,marks:true,vol:true,hso:false,chanBi:true,chanBs:true,chanNw:true,chanSmc:true,chanRange:true,chanEq:true,chanFib:true,chanPin:false,chanPlan:true,macd:false,ema:false,pma:false,pmaFill:true,div:false,divHist:false,divCmf:false};
const OV_USUAL={...OV_DEFAULT_PC,chanNw:false,chanSmc:false,chanRange:false,chanEq:false,chanFib:false,chanPin:false};
// V7.7 起預設全部關閉，只看 K 線（均線間填色跟著 PMA，PMA 沒開就不會畫）
const OV_DEFAULT={...Object.fromEntries(Object.keys(OV_DEFAULT_PC).map(k=>[k,false])),pmaFill:true};
const OV_PRESETS=[['plain','K 線',OV_DEFAULT,'全部關閉'],['usual','常用',OV_USUAL,'通道和買賣點'],['full','完整',OV_DEFAULT_PC,'再加 SMC 標註']];
// 附屬選項：主指標沒開時停用，也不算有打開
const OV_NEED={pmaFill:'pma',divHist:'div',divCmf:'div'};
const ovOn=(o,k)=>!!o[k]&&(!OV_NEED[k]||!!o[OV_NEED[k]]);
const ovIs=d=>Object.keys(OV_DEFAULT).every(k=>ovOn(d,k)===ovOn(ovLayers,k));
const ovLayers=(()=>{try{return {...OV_DEFAULT,...JSON.parse(localStorage.getItem(OV_STORE)||'{}')};}catch{return {...OV_DEFAULT};}})();
const DESK_STORE='alphaSimDeskLayout';
// v:2（V7.1）：預設先看自選清單，按「下單」才打開下單面板和部位；舊版每次都會自動存成「下單」，所以換版時重設一次
const deskUI=(()=>{const d={draw:!IS_MOBILE,panel:true,dock:true,tab:'watch',v:2};try{const o=JSON.parse(localStorage.getItem(DESK_STORE)||'{}');return o.v===2?{...d,...o}:{...d,...o,panel:true,dock:true,tab:'watch',v:2};}catch{return d;}})();
const saveDesk=()=>{try{localStorage.setItem(DESK_STORE,JSON.stringify(deskUI));}catch{}};
const svg=(d,w=18)=>`<svg viewBox="0 0 18 18" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DRAW_TOOLS=[['cursor','游標（選取、移動線條）','<path d="M9 2v14M2 9h14"/>'],['line','趨勢線','<path d="M4.5 13.5l9-9"/><circle cx="3.5" cy="14.5" r="1.5"/><circle cx="14.5" cy="3.5" r="1.5"/>'],['hline','水平線','<path d="M1.5 9h5M11.5 9h5"/><circle cx="9" cy="9" r="1.8"/>'],['fib','斐波那契回撤','<path d="M2 3h14M2 7h14M2 11h14M2 15h14"/>'],['rect','矩形','<rect x="3" y="4.5" width="12" height="9" rx=".5"/>'],['brush','筆刷','<path d="M15.5 2.5c-4 1.5-7 4.500-8 7.500l1.500 1.500c3-1 5.500-4.500 6.500-9zM6.500 11c-2 0-2.500 1.500-2.500 3-.5.8-1.500 1-1.500 1 3 1 5.500 0 5.500-2.500"/>'],['text','文字','<path d="M3.500 5V3.500h11V5M9 3.500v11M7 14.500h4"/>'],['ruler','量測價差','<path d="M2 12.500l10.500-10.500 3.500 3.500L5.500 16zM5 9.500l1.500 1.500M7.500 7l2 2M10 4.500l1.500 1.500"/>']];
const DRAW_TOGGLES=[['magnet','磁鐵：貼齊開高低收','<path d="M4 3v6a5 5 0 0 0 10 0V3h-3v6a2 2 0 0 1-4 0V3zM4 6h3M11 6h3"/>'],['lock','鎖定線條','<rect x="4" y="8" width="10" height="7" rx="1"/><path d="M6 8V5.500a3 3 0 0 1 6 0V8"/>'],['hide','隱藏線條','<path d="M1.500 9S4 4.500 9 4.500 16.500 9 16.500 9 14 13.500 9 13.500 1.500 9 1.500 9z"/><circle cx="9" cy="9" r="2"/>']];
let ovClose=null;
/** 這根 K 棒還剩多久收盤，例如 02:37:03；只有即時更新的加密貨幣有。 */
function ovCloseIn(){if(!ovClose)return '';const s=Math.floor(ovClose.at-Date.now()/1000);if(s<=0)return '';const p=n=>String(n).padStart(2,'0'),h=Math.floor(s/3600);return `${h?p(h)+':':''}${p(Math.floor(s%3600/60))}:${p(s%60)}`;}
let ovCat='all',ovFind='';
let ovDrawer=null,ovDesk=null,ovView=null,ovShot=null;
let ovChart=null,ovFull=false,ovKeyBound=false,ovMenuOpen=false;
const nameOf=code=>[...CATALOG,...TW_ALL].find(s=>s.code===code)?.name||'';
const ICON_FULL='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"/></svg>';
const ICON_EXIT='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4"/></svg>';
const ICON_IND='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1.5 12.5 5.5 7l3 3 6-7.5"/><path d="M1.5 14.5h13"/></svg>';
function ovStrat(name,tf,stateTxt,tone,cells,badge){
 return `<div class="tv-strat ${tone}"><div class="tv-strat-head"><div><small>${name} · ${TF_NAME[tf]}</small><strong>${stateTxt}</strong></div>${badge}</div>
  <div class="tv-strat-grid">${cells.map(([k,v,c=''])=>`<div><small>${k}</small><b class="${c}">${v}</b></div>`).join('')}</div></div>`;
}
/** 終端剛好填滿視窗：桌機一眼看完；小螢幕由上往下排，全螢幕時只留工具列和圖表。 */
function ovFit(){
 const el=document.getElementById('tv-root');if(!el)return;
 el.style.height=ovFull||window.innerWidth>1100?Math.max(ovFull?260:560,Math.floor(window.innerHeight-el.getBoundingClientRect().top-window.scrollY))+'px':'';
}
window.addEventListener('resize',()=>{if(state.page==='overview')ovFit();});
function ovSetFull(on){
 ovFull=on;document.body.classList.toggle('ov-full',on);if(on)window.scrollTo(0,0);ovFit();
 const b=$('ovBar').querySelector('[data-ov="full"]');if(b){b.innerHTML=on?ICON_EXIT:ICON_FULL;b.title=on?'離開全螢幕（Esc）':'全螢幕';b.setAttribute('aria-label',on?'離開全螢幕':'全螢幕');b.setAttribute('aria-pressed',String(on));}
 ovChart?.draw();
}
/** 畫線工具／右側欄／部位區塊的顯示，工具列按鈕和「更多」選單共用。部位區塊只在「下單」分頁出現。 */
function syncLay(){
 const root=$('tv-root');if(root){root.dataset.draw=deskUI.draw;root.dataset.panel=deskUI.panel;root.dataset.dock=deskUI.dock&&deskUI.tab==='order';}
 $('ovBar').querySelectorAll('[data-lay]').forEach(b=>b.setAttribute('aria-pressed',String(deskUI[b.dataset.lay])));
 document.querySelectorAll('[data-layck]').forEach(c=>{c.checked=deskUI[c.dataset.layck];});
 $('tfAuto').checked=state.ovTf==='auto';
}
function setLay(k,on){deskUI[k]=on;saveDesk();syncLay();ovChart?.draw();}
const chanOn=()=>ovLayers.chanBi||ovLayers.chanBs||ovLayers.chanEq||ovLayers.chanFib;
const structOn=()=>ovLayers.chanNw||ovLayers.chanSmc||ovLayers.chanRange||ovLayers.chanPin||ovLayers.chanPlan;
const paOn=()=>ovLayers.macd;
function ovTime(t){const d=new Date(t*1000);const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;}
async function renderOverview(rows,symbol){
 const prices=rows.map(x=>x.close),s=stats(prices,rf());
 const tf=ovTfOf(symbol);let raw,tfErr='';
 try{raw=(await getBarsFor(symbol,rows,tf)).bars;}catch(e){tfErr=`${TF_NAME[tf]}資料無法取得（${e.message}），改用日線。`;raw=withTime(rows);}
 const useTf=tfErr?'1d':tf;
 const L=runLRC(raw,{allowL:state.lrcL,allowS:state.lrcS}),H=runHSO(raw);
 const tb=toBars(raw),hasVolume=tb.hasVolume,bars=tb.bars.map((b,i)=>({...b,time:raw[i].time}));
 // ---- 纏論（圖表這一層＋下一層）----
 let chan=null,chanNote='';
 if(chanOn()){
  const lowTf=CHAN_LAYER[useTf].lower;let lowBars=null;
  if(lowTf){try{const r=(await getBarsFor(symbol,rows,lowTf)).bars,t2=toBars(r).bars;lowBars=t2.map((b,i)=>({...b,time:r[i].time}));}catch(e){chanNote=`下一層（${TF_NAME[lowTf]}）資料無法取得：一買標「未確認」、三買標「未驗證」。`;}}
  else chanNote=`${TF_NAME[useTf]}沒有下一層：一買標「未確認」、三買標「未驗證」。`;
  chan=computeChan({bars,tf:useTf,lowerBars:lowBars});
  if(lowBars&&!chan.lower)chanNote=`下一層（${TF_NAME[lowTf]}）K 棒太少，沒有計算共振／驗證。`;
 }
 const confirmed=chan?.confirmed??(()=>{let c=bars.length;const sec=CHAN_LAYER[useTf].sec,now=Date.now()/1000;while(c>0&&bars[c-1].time+sec>now)c--;return c;})();
 const st=structOn()?computeStructure(bars,confirmed):null;
 const plan=ovLayers.chanPlan&&st?computePlan(toBars(rows).bars,bars.at(-1).close,ovLayers.chanNw?st:null,TF_NAME[useTf]):null;
 const PA=paOn()?{macd:paMacd(bars.map(b=>b.close)),divs:[]}:null;
 const tIdx=new Map(bars.map((b,i)=>[b.time,i]));
 const tIndex=t=>{const i=tIdx.get(t);if(i!==undefined)return i;let lo=0,hi=bars.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(bars[m].time<=t)lo=m;else hi=m-1;}return lo;};
 const last=bars.at(-1),prev=bars.at(-2)||last,chg=last.close-prev.close,chgP=prev.close?chg/prev.close:0;
 const lrcS=L.state,hsoS=H.state;
 const lrcTxt=lrcS.pos===1?'持有多單':lrcS.pos===-1?'持有空單':lrcS.pending===1?'下一根做多':lrcS.pending===-1?'下一根做空':'空手';
 const lrcTone=lrcS.pos===1||lrcS.pending===1?'long':lrcS.pos===-1||lrcS.pending===-1?'short':'flat';
 const name=nameOf(symbol),periodTxt=$('period').selectedOptions[0]?.textContent||'';
 const tfBtn=(k,t)=>`<button type="button" class="tv-tf ${useTf===k?'on':''}" data-tf="${k}" title="${TF_NAME[k]}" aria-pressed="${useTf===k}">${t}</button>`;
 // ---- 側欄：纏論、流程表 ----
 const dateOf=t=>{const i=tIdx.get(t);return i!==undefined?bars[i].date:ovTime(t);};
 const actBox=plan?`<div class="tv-act ${plan.actTone}"><small>→ 下一步</small><b>${escapeHTML(plan.act)}</b></div>`:'';
 let chanHTML='';
 if(chan){
  const Lc=chan.layer,piv=Lc.piv,z=Lc.zs&&Lc.zs.active?Lc.zs:null,pv=Lc.pvBox;
  const sigs=[...Lc.sigs,...Lc.live].sort((a,b)=>a.t-b.t).slice(-5).reverse();
  chanHTML=`<section class="tv-sec">
   <h3>SMC <span><i class="tv-dot" style="background:${ink(Lc.ink)}"></i>${TF_NAME[useTf]}${chan.lowerTf?`・下一層 ${TF_NAME[chan.lowerTf]}`:''}</span></h3>
   ${sigs.length?`<ul class="tv-sigs">${sigs.map(x=>`<li class="${x.buy?'buy':'sell'}${x.preview?' pre':''}"><b>${escapeHTML(x.txt)}</b><span>${escapeHTML(dateOf(x.t))}${x.preview?' · 分型確認時判斷，可能移動':''}</span></li>`).join('')}</ul>`:'<p class="tv-note">這段資料還沒有買賣點。</p>'}
   ${chanNote?`<p class="tv-note">${escapeHTML(chanNote)}</p>`:''}
  </section>`;
 }
 let nwHTML='';
 if(st&&ovLayers.chanNw&&st.nw){const n=st.nw,T=n.trend;
  nwHTML=`<section class="tv-sec"><h3>高低點保護</h3><dl class="tv-stats"><dt>結構方向</dt><dd class="${T===1?'good':T===-1?'bad':''}">${T===1?'多頭':T===-1?'空頭':'尚未確認'}</dd><dt>突破參考</dt><dd>${fmtPrice(T>=0?n.refHigh:n.refLow)}</dd><dt>保護位置</dt><dd>${fmtPrice(T===1?n.protLow:T===-1?n.protHigh:NaN)}</dd></dl></section>`;}
 // 多指標背離：最近三次各代表什麼，下面是組合對照
 const divData=ovLayers.div?computeDivergence(bars,[...DIV_MAIN,...Object.keys(DIV_EXTRA).filter(k=>ovLayers[k]).map(k=>DIV_EXTRA[k])]):null;
 const divDot=pos=>`<i class="tv-dot" style="background:var(--div-${pos?'pos':'neg'})"></i>`;
 let divHTML='';
 if(divData){const last3=divData.labels.slice(-3).reverse(),now=last3[0]?divMeaning(last3[0].names):[];
  divHTML=`<section class="tv-sec"><h3>多指標背離 <span>${TF_NAME[useTf]}</span></h3>
   ${last3.length?`<ul class="tv-sigs tv-divs">${last3.map(t=>`<li class="${t.pos?'up':'dn'}"><b>${t.pos?'可能轉強':'可能轉弱'} <small>${escapeHTML(bars[t.i].date)}</small></b><span>價格比先前的${t.pos?'低點低':'高點高'}，${t.names.join('、')} 卻沒有。</span>${divMeaning(t.names).map(([,m])=>`<em>${m}</em>`).join('')}</li>`).join('')}</ul>`:'<p class="tv-note">這段資料還沒有背離。</p>'}
   <h4 class="tv-combo-h">一起背離時代表什麼</h4><dl class="tv-plan tv-combo">${DIV_MEANING.map(x=>{const [set,m]=x,c=now.includes(x)?' class="on"':'';return `<dt${c}>${set===DIV_MAIN?'四項同時':set.join(' + ')}</dt><dd${c}>${m}</dd>`;}).join('')}</dl></section>`;}
 const planHTML=plan?`<section class="tv-sec"><h3>流程表｜由大到小 <span>圖表 ${escapeHTML(plan.tf)}</span></h3>
   <dl class="tv-plan">${plan.rows.map(([k,v,t])=>`<dt>${escapeHTML(k)}</dt><dd class="${t}">${escapeHTML(v)}</dd>`).join('')}</dl>
   <p class="tv-note">規則整理自周大侠策略筆記；月 K、週 K 由日線合成。不是投資建議。</p></section>`:'';
 // 指標視窗：上面搜尋，左邊分類，右邊清單（手機是底部抽屜，分類排成一列）
 const menu=`<div class="tv-menu" id="tv-menu" role="dialog" aria-label="指標" ${ovMenuOpen?'':'hidden'}>
   <header><strong>指標</strong><button type="button" class="tv-menu-done" aria-label="關閉指標視窗"><span>完成</span>${svg('<path d="M4.500 4.500l9 9M13.500 4.500l-9 9"/>')}</button></header>
   <label class="tv-find">${svg('<circle cx="8" cy="8" r="5"/><path d="M12 12l3.500 3.500"/>',16)}<input type="search" id="ovFind" value="${escapeHTML(ovFind)}" placeholder="找指標，例如 均線、背離、停損" aria-label="搜尋指標" autocomplete="off" spellcheck="false"></label>
   <div class="tv-cats" role="group" aria-label="分類">${[['all','全部'],['on','已打開'],...OV_GROUPS.map(([g])=>[g,g])].map(([k,t])=>`<button type="button" data-cat="${k}">${t}<i></i></button>`).join('')}</div>
   <div class="tv-list">
    <div class="tv-pre" role="group" aria-label="快速選擇">${OV_PRESETS.map(([k,t,d,h])=>`<button type="button" data-preset="${k}" aria-pressed="${ovIs(d)}">${t}<small>${h}</small></button>`).join('')}</div>
    ${OV_GROUPS.map(([g,items])=>`<div class="tv-menu-g" data-g="${g}"><b>${g}</b>${items.map(([k,t,h,w=''])=>`<label${OV_NEED[k]?' class="sub"':''} data-find="${escapeHTML((t+' '+h+' '+w+' '+g).toLowerCase())}"><input type="checkbox" data-layer="${k}" ${ovOn(ovLayers,k)?'checked':''} ${OV_NEED[k]&&!ovLayers[OV_NEED[k]]?'disabled':''}><span>${t}<small>${h}</small></span></label>`).join('')}</div>`).join('')}
    <p class="tv-nohit" hidden></p>
   </div></div>`;
 const quote=`<section class="tv-quote">
     <div class="tv-quote-name"><span>${escapeHTML(symbol)}${name?` · ${escapeHTML(name)}`:''}</span><button type="button" class="tv-star" id="ovStar">${svg('<path d="M9 2.200l2.100 4.300 4.700.7-3.400 3.300.8 4.700L9 13l-4.200 2.200.8-4.700L2.200 7.200l4.700-.7z"/>',17)}</button></div>
     <div class="dk-q"><div class="tv-price" id="dkLast">${fmtPrice(last.close)}</div><div class="tv-chg ${chg>=0?'good':'bad'}" id="dkChg">${chg>=0?'+':''}${fmtPrice(chg,last.close)}　${chg>=0?'+':''}${(chgP*100).toFixed(2)}%</div></div>
     <div class="tv-quote-meta" id="dkMeta">${escapeHTML(last.date)} · ${TF_NAME[useTf]}收盤</div>
    </section>`;
 // 商品資料：都取自日線。52 週區間看現在的價格離高低點多遠
 const day=rows.at(-1),dayPrev=rows.at(-2)||day,yr=rows.filter(r=>Date.parse(day.date.slice(0,10))-Date.parse(r.date.slice(0,10))<=365*864e5),hiOf=r=>r.high??r.close,loOf=r=>r.low??r.close;
 const hi52=Math.max(...yr.map(hiOf)),lo52=Math.min(...yr.map(loOf)),pos52=hi52>lo52?Math.min(100,Math.max(0,(day.close-lo52)/(hi52-lo52)*100)):50,fullYr=Date.parse(day.date.slice(0,10))-Date.parse(rows[0].date.slice(0,10))>=350*864e5;
 const detail=`<section class="tv-detail" aria-label="商品資料"><dl><dt>當日高</dt><dd>${fmtPrice(hiOf(day))}</dd><dt>當日低</dt><dd>${fmtPrice(loOf(day))}</dd><dt>前一日收盤</dt><dd>${fmtPrice(dayPrev.close)}</dd>${Number.isFinite(day.volume)&&day.volume>0?`<dt>成交量</dt><dd>${fmtVol(day.volume)}</dd>`:''}</dl>
   <h4>${fullYr?'52 週區間':'資料期間的區間'}</h4><div class="tv-range"><span>${fmtPrice(lo52,day.close)}</span><i style="--p:${pos52.toFixed(1)}%"></i><span>${fmtPrice(hi52,day.close)}</span></div>
   <p>${day.close>=hi52?'現在就在最高點。':`比最高點低 ${((1-day.close/hi52)*100).toFixed(1)}%，比最低點高 ${((day.close/lo52-1)*100).toFixed(1)}%。`}</p></section>`;
 const tab=(k,t)=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${deskUI.tab===k}">${t}</button>`;
 const lay=(k,t,d)=>`<button type="button" class="tv-icon dk-lay" data-lay="${k}" title="${t}" aria-label="${t}" aria-pressed="${deskUI[k]}">${svg(d,16)}</button>`;
 const bar=$('ovBar'),oldMenu=$('tv-menu'),menuTop=oldMenu?.querySelector('.tv-list').scrollTop||0,menuAt=oldMenu?.contains(document.activeElement)?document.activeElement.dataset:null; // 勾選後選單會重畫，位置和焦點要留著
 bar.innerHTML=`<div class="tv-group" role="group" aria-label="K 棒週期">${tfBtn('5m','5分')}${tfBtn('15m','15分')}${tfBtn('1h','1H')}${tfBtn('4h','4H')}${tfBtn('1d','日')}</div>
   <div class="tv-sep"></div>
   <div class="tv-menu-wrap"><button type="button" class="tv-tf tv-ind" data-ov="menu" aria-expanded="${ovMenuOpen}" aria-controls="tv-menu">${ICON_IND}指標</button>${menu}</div>
   ${tfErr?`<span class="mini-warn">${escapeHTML(TF_NAME[tf])}無資料，已改用日線</span>`:''}
   <div class="tv-tools">
    <button type="button" class="tv-icon dk-un" data-ov="undo" title="復原畫線" aria-label="復原畫線">${svg('<path d="M6 3L2.5 6.5 6 10M3 6.5h7.5a4 4 0 0 1 0 8H7"/>',16)}</button>
    <button type="button" class="tv-icon dk-un" data-ov="redo" title="重做畫線" aria-label="重做畫線">${svg('<path d="M12 3l3.5 3.5L12 10M15 6.5H7.5a4 4 0 0 0 0 8H11"/>',16)}</button>
    ${lay('draw','畫線工具','<path d="M3 15l1-4 8-8 3 3-8 8z"/>')}${lay('panel','右側欄','<rect x="2.5" y="3" width="13" height="12" rx="1"/><path d="M11 3v12"/>')}
    <button type="button" class="tv-icon" data-ov="full" title="全螢幕" aria-label="全螢幕" aria-pressed="false">${ICON_FULL}</button>
   </div>`;
 $('workspace').innerHTML=`<div class="tv" id="tv-root">
  <div class="tv-body">
   <div class="dk-draw" role="toolbar" aria-label="畫線工具">${DRAW_TOOLS.map(([k,t,d])=>`<button type="button" data-tool="${k}" title="${t}" aria-label="${t}">${svg(d)}</button>`).join('')}<hr>${DRAW_TOGGLES.map(([k,t,d])=>`<button type="button" data-toggle="${k}" title="${t}" aria-label="${t}">${svg(d)}</button>`).join('')}<button type="button" data-tool-del title="刪除選取的線；沒有選取時清除全部" aria-label="刪除線條">${svg('<path d="M3 5h12M7 5V3h4v2M4.5 5l.7 10h7.600l.7-10M7.5 8v4.5M10.5 8v4.5"/>')}</button></div>
   <div class="dk-mid">
    <div class="tv-chart" id="tv-chart" role="img" aria-label="${escapeHTML(symbol)} ${TF_NAME[useTf]} K 線圖"><canvas></canvas><div class="tv-legend"></div><div class="dk-lines" id="dkLines"></div></div>
    <div class="dk-range"><div role="group" aria-label="顯示範圍">${[['1D',1],['5D',5],['1M',30],['3M',91],['6M',182],['1Y',365],['5Y',1826],['全部',0]].map(([t,d])=>`<button type="button" data-days="${d}">${t}</button>`).join('')}</div><div class="dk-zoom" role="group" aria-label="縮放"><button type="button" data-ov="out" title="縮小（顯示更多 K 棒）" aria-label="縮小">−</button><button type="button" data-ov="in" title="放大" aria-label="放大">+</button><button type="button" data-ov="reset" title="回到最新（雙擊圖表也可以）">最新</button></div><span>非投資建議・資料非即時</span><time id="dkClock"></time></div>
   </div>
   <aside class="tv-side">
    ${quote}
    ${actBox}
    <div class="dk-tabs" role="tablist">${tab('watch','自選')}${tab('info','分析')}${tab('order','下單<i id="dkCnt"></i>')}</div>
    <div class="dk-pane" data-pane="order" id="dkPanel"></div>
    <div class="dk-pane" data-pane="info">${chanHTML}${nwHTML}${divHTML}${planHTML||(chanHTML||nwHTML||divHTML?'':'<div class="tv-none"><p>打開「買賣點」、「多指標背離」或「流程表」就有分析。</p><button type="button" class="small-btn" data-open-ind>選指標</button></div>')}</div>
    <div class="dk-pane" data-pane="watch" id="dkWatch"></div>
    ${detail}
   </aside>
   <div class="dk-dock" id="dkDock"></div>
  </div>
 </div>`;
 // ---- 圖表資料 ----
 const markers=L.trades.map(t=>({index:t.entryI,kind:t.side===1?'buy':'sell'}));
 if(lrcS.pending)markers.push({index:bars.length-1,kind:lrcS.pending===1?'buy':'sell'});
 const hsoLines=[{data:H.ma1,color:'#c27c0e'},{data:H.ma2,color:'#7c3aed'},{data:H.baseLine,color:'#0891b2'}];
 // PMA（Pulu's Moving Averages v1.69，MMHL 授權）：預設 7 條 EMA；資料不足一個週期的線不畫（避免起算誤差）
 const PMA_DEF=[[12,'#d946ef'],[144,'#06b6d4'],[169,'#eab308'],[288,'#2563eb'],[338,'#f97316'],[576,'#16a34a'],[676,'#dc2626']];
 const pmaEma=(a,n)=>{const o=Array(a.length).fill(null);if(a.length<n)return o;const k=2/(n+1);let e=0;for(let i=0;i<n;i++)e+=a[i];e/=n;o[n-1]=e;for(let i=n;i<a.length;i++){e=k*a[i]+(1-k)*e;o[i]=e;}return o;};
 const rgba=(hex,al)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${al})`;};
 const pmaData=ovLayers.pma?PMA_DEF.map(([n])=>pmaEma(bars.map(b=>b.close),n)):[];
 const pmaLines=pmaData.map((d,k)=>({data:d,color:PMA_DEF[k][1],width:1.2}));
 const emaD=ovLayers.ema?[21,55].map(n=>pmaEma(bars.map(b=>b.close),n)):[];
 const emaLines=emaD.map((d,k)=>({data:d,color:[C.text,C.ema2][k],width:1.2}));
 const pmaBands=[];
 if(ovLayers.pma&&ovLayers.pmaFill)for(const [a,b] of [[1,2],[3,4],[5,6]]){
  const A=pmaData[a],B=pmaData[b],up=bars.map((_,i)=>A[i]!=null&&B[i]!=null&&A[i]>B[i]?A[i]:null),dn=bars.map((_,i)=>A[i]!=null&&B[i]!=null&&A[i]<=B[i]?B[i]:null);
  pmaBands.push({upper:up,lower:bars.map((_,i)=>up[i]!=null?B[i]:null),color:rgba(PMA_DEF[a][1],.22)},{upper:dn,lower:bars.map((_,i)=>dn[i]!=null?A[i]:null),color:rgba(PMA_DEF[b][1],.22)});
 }
 const val=(a,i)=>Number.isFinite(a?.[i])?fmtPrice(a[i]):'—';
 const legend=i=>{
  const b=bars[i],p=bars[i-1],c=p?b.close/p.close-1:0,cls=b.close>=b.open?'good':'bad';
  let h=`<div class="tv-leg-row"><b class="tv-leg-sym">${escapeHTML(symbol)} · ${TF_NAME[useTf]}</b><span class="tv-leg-date">${escapeHTML(b.date)}</span>
   <span>開<b class="${cls}">${fmtPrice(b.open)}</b></span><span>高<b class="${cls}">${fmtPrice(b.high)}</b></span><span>低<b class="${cls}">${fmtPrice(b.low)}</b></span><span>收<b class="${cls}">${fmtPrice(b.close)}</b></span>
   <b class="${c>=0?'good':'bad'}">${c>=0?'+':''}${(c*100).toFixed(2)}%</b>${ovLayers.vol&&hasVolume?`<span>量<b>${fmtVol(b.volume)}</b></span>`:''}</div>`;
  if(ovLayers.lrc)h+=`<div class="tv-leg-row"><span class="tv-leg-name">LRC 50 2</span><b style="color:#0f9f88">${val(L.upper,i)}</b><b style="color:#94a3b8">${val(L.mid,i)}</b><b style="color:#e0445c">${val(L.lower,i)}</b></div>`;
  if(ovLayers.hso)h+=`<div class="tv-leg-row"><span class="tv-leg-name">HSO</span><span>EMA41<b style="color:#c27c0e">${val(H.ma1,i)}</b></span><span>EMA72<b style="color:#7c3aed">${val(H.ma2,i)}</b></span><span>SMA200<b style="color:#0891b2">${val(H.baseLine,i)}</b></span></div>`;
  if(ovLayers.ema)h+=`<div class="tv-leg-row"><span>EMA 21<b>${val(emaD[0],i)}</b></span><span>EMA 55<b>${val(emaD[1],i)}</b></span></div>`;
  if(ovLayers.pma)h+=`<div class="tv-leg-row"><span class="tv-leg-name">PMA</span>${PMA_DEF.map(([n,c],k)=>`<span>${n}<b style="color:${c}">${val(pmaData[k],i)}</b></span>`).join('')}</div>`;
  if(chan&&(ovLayers.chanBi||ovLayers.chanBs))h+=`<div class="tv-leg-row"><span class="tv-leg-name" style="color:${ink(chan.layer.ink)}">頂底分型 v5.1 · ${TF_NAME[useTf]}</span></div>`;
  // 游標停在標籤附近時，同一行改成說明這次背離（維持一行高，圖表才不會跳）
  if(divData){const near=Math.max(1,Math.round(14/(ovChart?.geo()?.step||6)));let t=null;for(const q of divData.labels)if(Math.abs(q.i-i)<=near&&(!t||Math.abs(q.i-i)<Math.abs(t.i-i)))t=q;
   h+=`<div class="tv-leg-row tv-leg-div">${t?`<span>${divDot(t.pos)} ${t.pos?'可能轉強':'可能轉弱'}<b>${divMeaning(t.names).map(([,m])=>m).join('、')||(t.names.length===1?`只有 ${t.names[0]}`:t.names.join('、')+' 同時')+'背離'}</b></span>`:`<span class="tv-leg-name">多指標背離</span><span>${divDot(1)} 可能轉強</span><span>${divDot(0)} 可能轉弱</span>`}</div>`;}
  return h;
 };
 const divLayer=divData?divergenceOverlay(divData):null;
 const chartOpts=()=>{
  const paLayers={};
  const pa=PA?paOverlays(PA,paLayers,useTf):null;
  const ch=(chan||st)?chanOverlays({chan,st,tIndex,flags:{bi:ovLayers.chanBi,bs:ovLayers.chanBs,nw:ovLayers.chanNw,smc:ovLayers.chanSmc,range:ovLayers.chanRange,eq:ovLayers.chanEq,fib:ovLayers.chanFib,pin:ovLayers.chanPin}}):null;
  return {bars,volume:ovLayers.vol&&hasVolume,legend,watermark:[`${symbol}, ${TF_NAME[useTf]}`,name],closeIn:ovCloseIn,initialCount:Math.min(useTf==='4h'?220:180,Math.max(60,Math.floor(($('tv-chart')?.clientWidth||900)/6))),
  rightBars:st&&(ovLayers.chanSmc||ovLayers.chanNw)?34:3,
  lines:[...(ovLayers.lrc?[{data:L.upper,color:'#0f9f88',width:1.3},{data:L.mid,color:'#94a3b8',width:1.1,dash:[5,4]},{data:L.lower,color:'#e0445c',width:1.3}]:[]),...(ovLayers.hso?hsoLines:[]),...emaLines,...pmaLines],
  bands:[...(ovLayers.lrc?[{upper:L.upper,lower:L.lower,color:'rgba(110,150,220,.06)'}]:[]),...pmaBands],
  markers:ovLayers.marks?markers:[],
  levels:lrcS.pos&&ovLayers.lrc?[{price:lrcS.entry,color:'#2563eb',label:'LRC 進場'},{price:lrcS.stop,color:'#e0445c',label:'LRC 停損'}]:[],
  under:[pa?.under,ch?.under].filter(Boolean),over:[pa?.over,ch?.over,divLayer?.over].filter(Boolean),
  tags:divLayer?.tags||null,pane:pa&&ovLayers.macd?pa.pane:null,paneRatio:0.2};
 };
 ovChart?.destroy();ovChart=null;
 ovClose=mode()!=='demo'&&pairOf(symbol)?{sym:symbol,at:bars.at(-1).time+CHAN_LAYER[useTf].sec}:null;
 ovFit();
 const sec=CHAN_LAYER[useTf].sec,vkey=`${mode()}|${symbol}|${useTf}|${period()}`,rootEl=$('tv-root');
 ovDrawer=createDrawer({sym:symbol,bars,sec,fmt:fmtPrice,wrap:$('tv-chart'),redraw:()=>ovChart?.draw(),onState:t=>{
  rootEl.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('on',b.dataset.tool===t.tool);b.setAttribute('aria-pressed',String(b.dataset.tool===t.tool));});
  rootEl.querySelectorAll('[data-toggle]').forEach(b=>{b.classList.toggle('on',t[b.dataset.toggle]);b.setAttribute('aria-pressed',String(!!t[b.dataset.toggle]));});
  bar.querySelector('[data-ov="undo"]').disabled=!t.undo;bar.querySelector('[data-ov="redo"]').disabled=!t.redo;}});
 const opts=()=>({...chartOpts(),tool:ovDrawer,onDraw:g=>ovDesk?.drawLines(g),fitPrices:()=>paperPrices(mode(),symbol)});
 const showCount=()=>{const el=$('dkCnt'),n=paperCount(mode());if(el)el.textContent=n||'';};
 ovDesk=null;ovChart=createTVChart($('tv-chart'),opts());window.__tv=ovChart;
 if(ovView?.key===vkey)ovChart.setView(ovView.view);
 ovDrawer.emit();
 const isFut=symbol.startsWith('FUT:');
 // 台指期日內圖用加權指數代替，下單價格一律用期貨日線
 const lastPx=isFut?rows.at(-1).close:last.close;
 ovDesk=mountDesk({panel:$('dkPanel'),dock:$('dkDock'),layer:$('dkLines'),sym:symbol,name,last:lastPx,mode:mode(),chart:()=>ovChart,notice:addNotice,pick:chooseTicker,onBook:showCount,
  latest:async t=>(await fetchRows(t,true)).rows.at(-1)?.close,inBar:()=>!isFut&&bars.at(-1).time+sec>Date.now()/1000&&(mode()==='demo'||!!pairOf(symbol)),
  note:mode()==='demo'?'示範模式：價格是隨機產生的。':pairOf(symbol)?'市價每 3 秒取自 Binance。委託只在這個頁面開著時撮合。':isFut?'價格是 FinMind 的台指期日線，不是即時；日內圖顯示的是加權指數。委託只在這個頁面開著時撮合。':'價格來自免費行情，有延遲，每分鐘更新。委託只在這個頁面開著時撮合。',
  onPrice:(p,live)=>{const a=$('dkLast');if(!a)return;{const w=document.querySelector(`[data-w="${CSS.escape(symbol)}"]`);if(w?.dataset.prev&&!isFut)watchRow(w,p);}a.textContent=fmtPrice(p);const d=p-prev.close,k=d/prev.close,b=$('dkChg');b.className='tv-chg '+(d>=0?'good':'bad');b.textContent=`${d>=0?'+':''}${fmtPrice(d,p)}　${d>=0?'+':''}${(k*100).toFixed(2)}%`;if(live)$('dkMeta').textContent=`即時・Binance USDT 報價・比前一根${TF_NAME[useTf]}`;}});
 // ---- 事件 ----
 if(ovMenuOpen){$('tv-menu').querySelector('.tv-list').scrollTop=menuTop;if(menuAt)bar.querySelector(menuAt.layer?`[data-layer="${menuAt.layer}"]`:`[data-preset="${menuAt.preset}"]`)?.focus({preventScroll:true});}
 const root=$('tv-root'),menuEl=$('tv-menu'),menuBtn=bar.querySelector('[data-ov="menu"]');
 const needRerun=k=>(k.startsWith('chan')&&!['chanPin'].includes(k))||['macd','pma','pmaFill','div','divHist','divCmf'].includes(k);
 const saveLayers=()=>{try{localStorage.setItem(OV_STORE,JSON.stringify(ovLayers));}catch{}};
 bar.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{Object.assign(ovLayers,OV_PRESETS.find(x=>x[0]===b.dataset.preset)[2]);saveLayers();ovMenuOpen=true;run();}));
 bar.querySelectorAll('[data-layer]').forEach(b=>b.addEventListener('change',()=>{
  const k=b.dataset.layer;ovLayers[k]=b.checked;
  saveLayers();bar.querySelectorAll('[data-preset]').forEach((x,i)=>{const d=OV_PRESETS[i][2];x.setAttribute('aria-pressed',String(ovIs(d)));});
  if(needRerun(k)){ovMenuOpen=true;run();}else{ovChart.update(opts());menuFilter(true);}
 }));
 menuEl.querySelector('.tv-menu-done')?.addEventListener('click',()=>menuBtn.click());
 menuBtn.addEventListener('click',ev=>{ev.stopPropagation();closeMore();hidePicker();ovMenuOpen=menuEl.hidden;menuEl.hidden=!ovMenuOpen;menuBtn.setAttribute('aria-expanded',String(ovMenuOpen));if(ovMenuOpen&&matchMedia('(hover:hover) and (min-width:771px)').matches)$('ovFind').focus();});
 menuFilter();
 $('ovFind').addEventListener('input',ev=>{ovFind=ev.target.value;menuFilter();});
 menuEl.querySelectorAll('[data-cat]').forEach(b=>b.addEventListener('click',()=>{ovCat=b.dataset.cat;menuFilter();menuEl.querySelector('.tv-list').scrollTop=0;}));
 menuEl.addEventListener('click',ev=>ev.stopPropagation());
 root.querySelector('[data-open-ind]')?.addEventListener('click',ev=>{ev.stopPropagation();window.scrollTo(0,0);if(menuEl.hidden)menuBtn.click();});
 bar.querySelectorAll('[data-tf]').forEach(b=>b.addEventListener('click',()=>{if(state.ovTf===b.dataset.tf)return;state.ovTf=b.dataset.tf;run();}));
 root.querySelector('[data-ov="in"]').addEventListener('click',()=>ovChart.zoom(1/1.2));
 root.querySelector('[data-ov="out"]').addEventListener('click',()=>ovChart.zoom(1.2));
 root.querySelector('[data-ov="reset"]').addEventListener('click',()=>ovChart.reset());
 bar.querySelector('[data-ov="full"]').addEventListener('click',()=>ovSetFull(!ovFull));
 bar.querySelector('[data-ov="undo"]').addEventListener('click',()=>ovDrawer.undo());
 bar.querySelector('[data-ov="redo"]').addEventListener('click',()=>ovDrawer.redo());
 ovShot=()=>ovChart.image().toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`${symbol.replace(/[^A-Z0-9._-]/g,'_')}_${useTf}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(u),500);});
 root.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>ovDrawer.setTool(b.dataset.tool)));
 root.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',()=>ovDrawer.toggle(b.dataset.toggle)));
 root.querySelector('[data-tool-del]').addEventListener('click',()=>{if(!ovDrawer.remove())ovDrawer.clear();});
 bar.querySelectorAll('[data-lay]').forEach(b=>b.addEventListener('click',()=>setLay(b.dataset.lay,!deskUI[b.dataset.lay])));
 root.querySelectorAll('[data-days]').forEach(b=>b.addEventListener('click',()=>{const d=+b.dataset.days,t0=bars.at(-1).time-d*86400;ovChart.setCount(d?Math.max(15,bars.filter(x=>x.time>t0).length):bars.length);}));
 const showTab=k=>{deskUI.tab=k;saveDesk();root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===k)));root.querySelectorAll('[data-pane]').forEach(p=>{p.hidden=p.dataset.pane!==k;});root.querySelector('.tv-side').dataset.show=k;if(k==='watch')renderWatch();syncLay();ovChart?.draw();};
 root.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));showTab(deskUI.tab);
 // 重新整理或換指標時保留目前的縮放位置
 root.addEventListener('pointerup',()=>{ovView={key:vkey,view:ovChart?.view()};});root.addEventListener('wheel',()=>setTimeout(()=>{ovView={key:vkey,view:ovChart?.view()};},60),{passive:true});
 const star=$('ovStar'),showStar=()=>{const on=picker.favorites.includes(symbol);star.setAttribute('aria-pressed',String(on));star.title=on?'從自選拿掉':'加到自選';star.setAttribute('aria-label',star.title);};
 showStar();star.addEventListener('click',()=>{toggleFav(symbol);showStar();renderWatch();});
 clock();
 if(!ovKeyBound){ovKeyBound=true;
  document.addEventListener('keydown',ev=>{if(ev.key!=='Escape'||state.page!=='overview'||ev.defaultPrevented)return;if(closeMore())return;const m=$('tv-menu');if(m&&!m.hidden){m.hidden=true;ovMenuOpen=false;const t=document.querySelector('[data-ov="menu"]');t?.setAttribute('aria-expanded','false');t?.focus();return;}if(ovDrawer?.escape())return;if(ovFull)ovSetFull(false);});
  document.addEventListener('keydown',ev=>{if(state.page!=='overview'||/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||''))return;
   if((ev.key==='Delete'||ev.key==='Backspace')&&ovDrawer?.remove())ev.preventDefault();
   if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();ev.shiftKey?ovDrawer?.redo():ovDrawer?.undo();}});
  setInterval(clock,1000);
  document.addEventListener('click',()=>{const m=$('tv-menu');if(m&&!m.hidden){m.hidden=true;ovMenuOpen=false;document.querySelector('[data-ov="menu"]')?.setAttribute('aria-expanded','false');}});
 }
 if(ovFull)ovSetFull(true);
}
/** 依分類和搜尋字過濾指標；keep＝只更新數字，剛關掉的那一項先留著，才不會在手指底下消失。 */
function menuFilter(keep=false){
 const m=$('tv-menu');if(!m)return;const q=ovFind.trim().toLowerCase().split(/\s+/).filter(Boolean),on=Object.keys(OV_DEFAULT).filter(k=>ovOn(ovLayers,k)).length;
 m.querySelectorAll('[data-cat]').forEach(b=>{const k=b.dataset.cat;b.setAttribute('aria-pressed',String(k===ovCat));b.querySelector('i').textContent=k==='on'?on:k==='all'?'':OV_GROUPS.find(g=>g[0]===k)[1].length;});
 if(keep)return;let n=0;
 m.querySelectorAll('.tv-menu-g').forEach(g=>{let c=0;g.querySelectorAll('label').forEach(l=>{const show=q.length?q.every(w=>l.dataset.find.includes(w)):ovCat==='all'||(ovCat==='on'?l.querySelector('input').checked:g.dataset.g===ovCat);l.hidden=!show;if(show)c++;});g.hidden=!c;n+=c;});
 m.querySelector('.tv-pre').hidden=!!q.length||ovCat!=='all';
 const p=m.querySelector('.tv-nohit');p.hidden=n>0;p.textContent=q.length?`找不到「${ovFind.trim()}」，換個字試試。`:'還沒有打開指標，從「全部」挑一個。';
}
function clock(){if(state.page==='overview'&&ovCloseIn())ovChart?.draw();const el=$('dkClock');if(!el)return;const d=new Date(),o=-d.getTimezoneOffset()/60;el.textContent=`${d.toLocaleTimeString('en-GB')} UTC${o>=0?'+':''}${o}`;}
/** 商品屬於哪一組，自選清單用來分段。 */
const groupOf=c=>/\.TWO?$|^FUT:/.test(c)?'台股':/-USDT?$/.test(c)?'加密貨幣':/^\^/.test(c)?'指數':/=X$/.test(c)?'外匯':/=F$/.test(c)?'期貨':'美股';
const shortName=c=>(nameOf(c)||c).replace(/（.*?）|\s+[A-Za-z].*$/g,'')||c;
/** 自選清單：收藏的商品，一檔一行、依市場分段；沒有收藏時先放幾檔常看的。 */
async function renderWatch(){
 const box=$('dkWatch');if(!box)return;
 const fav=picker.favorites,list=(fav.length?fav:['2330.TW','FUT:TX','BTC-USD','ETH-USD','AAPL']).slice(0,20),cur=getTicker(),groups=[...new Set(list.map(groupOf))];
 box.innerHTML=`<div class="dk-watch"><div class="dk-wh"><span>商品</span><span>最新價</span><span>漲跌</span><span>漲跌幅</span></div>${groups.map(g=>`${groups.length>1?`<h4>${g}</h4>`:''}${list.filter(c=>groupOf(c)===g).map(c=>`<button type="button" data-w="${escapeHTML(c)}" title="${escapeHTML(nameOf(c)||c)}　${escapeHTML(c)}"${c===cur?' class="on" aria-current="true"':''}><b>${escapeHTML(shortName(c))}</b><span>…</span><span></span><span></span></button>`).join('')}`).join('')}</div>${fav.length?'':'<p class="dk-note">先列幾檔常見的。按價格旁邊的星號，就能建立自己的清單。</p>'}`;
 box.querySelectorAll('[data-w]').forEach(b=>b.addEventListener('click',()=>chooseTicker(b.dataset.w)));
 const q=[...list],work=async()=>{while(q.length){const c=q.shift(),el=[...box.querySelectorAll('[data-w]')].find(b=>b.dataset.w===c);
  try{const rs=(await fetchRows(c)).rows,b=rs.at(-2).close;if(el){el.dataset.prev=b;watchRow(el,rs.at(-1).close);}}catch{if(el)el.children[1].textContent='讀取失敗';}}};
 await Promise.all([work(),work(),work()]);
}
function watchRow(el,p){const b=+el.dataset.prev,d=p-b,k=d/b,cls=k>=0?'good':'bad',[,x,y,z]=el.children;x.textContent=fmtPrice(p);y.textContent=`${d>=0?'+':''}${fmtPrice(d,p)}`;z.textContent=percent(k);y.className=z.className=cls;}
async function renderStratBacktest(rows,symbol,options){
 const tf=stratTf(symbol);let sb,tfErr='';
 try{sb=await getStratBars(symbol,rows,tf);}catch(e){tfErr=`${TF_NAME[tf]}資料無法取得（${e.message}），改用日線。`;sb={bars:withTime(rows),note:''};}
 const useTf=tfErr?'1d':tf,bars=sb.bars,isL=state.btStrategy==='lrc';
 const R=isL?runLRC(bars,{allowL:state.lrcL,allowS:state.lrcS}):runHSO(bars);
 const all=R.all,trades=R.trades;
 const m=(k,v,h,tone='')=>metric(k,v,h,tone);
//segRows removed
 const _seg=isL?[['多單',R.long],['空單',R.short],['合計',R.all]]:[['2026/10/08 定案前',R.pre],['2026/10/08 起（樣本外）',R.post],['全部',R.all]];
 const tRow=([k,st])=>[k,String(st.n||0),fPct(st.win),fR(st.ev),Number.isFinite(st.t)?st.t.toFixed(2):'—',st.n?st.total.toFixed(1)+'R':'—',st.n?st.maxDD.toFixed(1)+'R':'—',st.n?st.noTop3.toFixed(1)+'R':'—',fNum(st.pf)];
 let cum=0;const curve=trades.map(t=>(cum+=t.R));
 const vb=badgeShortHTML(badgeFor(isL?'LRC':'HSO',symbol,useTf));
 const list=trades.slice(-20).reverse().map(t=>[t.date,t.side===1?'多':'空',currency(t.entry),t.exitDate,currency(t.exit),t.reason,fR(t.R)]);
 $('workspace').innerHTML=`<section class="controls card">${select('btStrategy','策略',options,state.btStrategy)}${tfSelect()}${isL?`<label class="chip"><input type="checkbox" id="lrcL" ${state.lrcL?'checked':''}><span>做多</span></label><label class="chip"><input type="checkbox" id="lrcS" ${state.lrcS?'checked':''}><span>做空</span></label>`:''}${btn('backtestRun','執行',true)}</section>
 <div class="bt-head">${vb}</div>
 <div class="metric-grid">${m('期望值',fR(all.ev),'',(all.ev??0)>0?'good':'bad')}${m('勝率',fPct(all.win))}${m('筆數',String(all.n||0))}${m('總 R',all.n?all.total.toFixed(1)+'R':'—')}${m('最大回撤',all.n?all.maxDD.toFixed(1)+'R':'—','','bad')}</div>
 ${card(`累積 R · ${TF_NAME[useTf]}`,chart('r-curve',true))}
 ${list.length?table(['進場','方向','進場價','出場','出場價','原因','R'],list):''}`;
 plots([['r-curve',trades.map(t=>t.exitDate),[{label:'累積 R',data:curve,color:COLORS[0]}],{suffix:'R'}]]);
}
// ===== 比較、投資組合共用的商品清單：一檔一顆，按 × 拿掉；要一次改很多檔就用文字輸入 =====
const ICON_X='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
/** loaded：成功讀到資料的代碼，順序就是圖上的線；其他的標「讀不到」。 */
function multiHTML(loaded=[]){
 const codes=[...new Set(getAll(state.compareSymbols))],port=state.page==='portfolio',few=codes.length<=2;
 const byText='<button type="button" class="text-btn" data-action="multiText" aria-expanded="false" aria-controls="multiEdit">用文字輸入</button>';
 const chip=t=>{const at=loaded.indexOf(t),name=nameOf(t),T=escapeHTML(t),N=escapeHTML(name||t);
  return `<li class="mchip ${at<0?'off':''}">${!port&&at>=0?`<i style="background:${COLORS[at]}"></i>`:''}<span class="mchip-t"><b>${N}</b>${name?`<small>${T}</small>`:''}${at<0&&loaded.length?'<small class="amber">讀不到</small>':''}</span>${port&&at>=0?`<label class="mchip-w"><input id="weight-${T}" class="weight-input" data-symbol="${T}" type="number" inputmode="decimal" min="0" max="10000" value="${escapeHTML(state.weights[t])}" aria-label="${N} 的權重"><span>%</span></label>`:''}<button type="button" data-action="dropSymbol" data-code="${T}" aria-label="拿掉 ${N}" title="${few?'至少要留 2 檔':'拿掉'}" ${few?'aria-disabled="true"':''}>${ICON_X}</button></li>`;};
 return `<section class="multi ${port?'is-port':'is-compare'}" id="multiList" data-page="${state.page}"><ul class="mchips" aria-label="${port?'組合裡的商品和權重':'比較中的商品'}">${codes.map(chip).join('')}${port?'':`<li>${byText}</li>`}</ul>
 ${port?`<div class="multi-foot"><span id="weightSum"></span>${select('portMode','投資方式',[['hold','買進持有'],['monthly','每月再平衡']],state.portMode)}${field('portCost','再平衡成本 (bps)','number',state.portCost,'min="0" max="500"')}${byText}</div>`:''}
 <div class="multi-edit" id="multiEdit" hidden>${field('compareSymbols','代碼用逗號分開，2 到 8 檔','text',state.compareSymbols,'class="grow" autocomplete="off" autocapitalize="characters" spellcheck="false"')}${btn('compareRun','套用',true)}</div></section>`;
}
function renderCompare(series){
 const aligned=align(series),{dates,symbols,values}=aligned;
 if(dates.length<65){$('workspace').innerHTML=multiHTML(symbols)+card('共同交易日不足','');return;}
 const rows=symbols.map((t,i)=>{const s=stats(values[i],rf());return [t,percent(s.total),percent(s.cagr),percent(s.volatility),percent(s.maxDD),fmt(s.sharpe)];});
 const returns=values.map(p=>pctChanges(p).slice(1));
 const corrRows=symbols.map((s,i)=>[s,...symbols.map((_,j)=>fmt(corr(returns[i],returns[j]),2))]);
 $('workspace').innerHTML=`${multiHTML(symbols)}${card('報酬比較',chart('compare-chart',true))}${table(['代碼','總報酬','年化報酬','年化波動','最大回撤','夏普比'],rows)}${table(['相關係數',...symbols],corrRows)}`;
 plots([['compare-chart',dates,values.map((v,i)=>({label:symbols[i],data:v.map(x=>x/v[0]*100),color:COLORS[i]}))]]);
}
async function renderBacktest(rows,symbol){
 const options=[['lrc','LRC 通道突破（多空）'],['hso','HSO 精簡版（只做多）'],['ma','均線交叉'],['rsi','RSI 區間'],['channel','通道突破'],['macd','MACD 交叉'],['smc','SMC 結構'],['buyhold','買進持有']];
 if(state.btStrategy==='lrc'||state.btStrategy==='hso')return renderStratBacktest(rows,symbol,options);
 const config={fast:state.btFast,slow:state.btSlow,entry:state.btEntry,exit:state.btExit,lookback:state.btLookback,swing:state.btSwing};
 let bt;
 try{bt=backtest(rows,state.btStrategy,config,state.btCost,rf());}catch(e){
  addNotice('回測參數錯誤：'+e.message,'error');
  $('workspace').innerHTML=`<section class="controls card">${select('btStrategy','交易策略',options,state.btStrategy)}${field('btCost','單次換倉成本 (bps)','number',state.btCost,'min="0" max="500"')}${state.btStrategy==='ma'?field('btFast','短均線天數','number',state.btFast,'min="2" max="200"')+field('btSlow','長均線天數','number',state.btSlow,'min="3" max="300"'):''}${state.btStrategy==='rsi'?field('btEntry','RSI 進場上限','number',state.btEntry,'min="0" max="100"')+field('btExit','RSI 出場下限','number',state.btExit,'min="0" max="100"'):''}${state.btStrategy==='channel'?field('btLookback','突破回看天數','number',state.btLookback,'min="2" max="250"'):''}${state.btStrategy==='smc'?field('btSwing','結構靈敏度（擺動點左右 K 數）','number',state.btSwing,'min="2" max="20"'):''}${btn('backtestRun','修正並重新回測',true)}</section><div class="card empty">請修正上面的參數後重新執行回測。</div>`;
  return;
 }
 const choice=[['策略累積報酬',percent(bt.strategyStats.total)],['年化報酬',percent(bt.strategyStats.cagr)],['最大回撤',percent(bt.strategyStats.maxDD)],['夏普比',fmt(bt.strategyStats.sharpe)],['交易完成筆數',String(bt.deals.length)]];
 const paramsForSignals=config;const signalInfo=signalSnapshot(rows,state.btStrategy,paramsForSignals);
 const events=signalInfo.changes.slice(-60).reverse().map(e=>[e.date,e.kind==='buy'?'進場訊號':'退出訊號',currency(e.price)]);
 const deals=bt.deals.slice(-35).reverse().map(x=>[x.date,x.exitDate,currency(x.price),currency(x.exitPrice),percent(x.return)]);
 $('workspace').innerHTML=`<section class="controls card">${select('btStrategy','交易策略',options,state.btStrategy)}${field('btCost','單次換倉成本 (bps)','number',state.btCost,'min="0" max="500"')}${state.btStrategy==='ma'?field('btFast','短均線天數','number',state.btFast,'min="2" max="200"')+field('btSlow','長均線天數','number',state.btSlow,'min="3" max="300"'):''}${state.btStrategy==='rsi'?field('btEntry','RSI 進場上限','number',state.btEntry,'min="0" max="100"')+field('btExit','RSI 出場下限','number',state.btExit,'min="0" max="100"'):''}${state.btStrategy==='channel'?field('btLookback','突破回看天數','number',state.btLookback,'min="2" max="250"'):''}${state.btStrategy==='smc'?field('btSwing','結構靈敏度（擺動點左右 K 數）','number',state.btSwing,'min="2" max="20"'):''}${btn('backtestRun','執行回測',true)}</section><div class="metric-grid">${choice.map(([a,b])=>metric(a,b)).join('')}</div>${card('買賣點',chart('signal-history-chart',true))}${card('策略 vs 買進持有',chart('backtest-chart',true))}${table(['績效','策略','買入持有'],[['累積報酬',percent(bt.strategyStats.total),percent(bt.holdStats.total)],['年化報酬',percent(bt.strategyStats.cagr),percent(bt.holdStats.cagr)],['年化波動',percent(bt.strategyStats.volatility),percent(bt.holdStats.volatility)],['最大回撤',percent(bt.strategyStats.maxDD),percent(bt.holdStats.maxDD)],['夏普比',fmt(bt.strategyStats.sharpe),fmt(bt.holdStats.sharpe)]])}${deals.length?table(['進場日','出場日','進場價','出場價','報酬'],deals.slice(0,20)):''}`;
 plots([['signal-history-chart',rows.map(x=>x.date),[{label:'收盤價',data:rows.map(x=>x.close),color:COLORS[0]}],{markers:signalInfo.changes}],['backtest-chart',rows.map(x=>x.date),[{label:'策略',data:bt.nav,color:COLORS[0]},{label:'買進持有',data:bt.hold,color:COLORS[1]}]]]);
}
let portAligned=null; // 改權重時直接用同一份資料重算，不用重讀
function renderPortfolio(series){
 const aligned=align(series),{dates,symbols}=aligned;portAligned=null;
 if(dates.length>=65)for(const t of symbols)if(state.weights[t]===undefined)state.weights[t]=Math.round(100/symbols.length);
 if(dates.length<65){for(const t of symbols)state.weights[t]??='';$('workspace').innerHTML=multiHTML(symbols)+card('共同交易日不足','');return;}
 portAligned=aligned;
 $('workspace').innerHTML=`${multiHTML(symbols)}<div class="workspace" id="portOut"></div>`;
 renderPortOut();
}
function renderPortOut(){
 if(!portAligned||!$('portOut'))return;
 const {dates,symbols,values}=portAligned;
 const totalWeight=symbols.reduce((s,t)=>s+Number(state.weights[t]||0),0);
 $('weightSum').textContent=Math.abs(totalWeight-100)<.005?'合計 100%':`合計 ${+totalWeight.toFixed(2)}%，自動換算成 100%`;
 let result,err='';try{result=portfolio(portAligned,symbols.map(t=>Number(state.weights[t])),state.portMode,state.portCost);}catch(e){err=e.message;$('weightSum').textContent='';}
 const pStats=result?stats(result.nav,rf(),result.nav):null,lastWt=result?.actual.at(-1)||[];
 $('portOut').innerHTML=result?`<div class="metric-grid">${metric('組合累積報酬',percent(pStats.total),'',colorClass(pStats.total))}${metric('組合年化報酬',percent(pStats.cagr))}${metric('年化波動率',percent(pStats.volatility))}${metric('最大回撤',percent(pStats.maxDD),'','bad')}${metric('夏普比率',fmt(pStats.sharpe))}</div>${card('組合淨值',chart('portfolio-chart',true))}${table(['標的','初始權重','最終權重','同期個股報酬'],symbols.map((t,i)=>[t,percent(result.weights[i],1),percent(lastWt[i],1),percent(values[i].at(-1)/values[i][0]-1)]) )}`:`<div class="alert-band">${escapeHTML(err)}，至少一檔要大於 0，而且不能是負數。</div>`;
 plots(result?[['portfolio-chart',dates,[{label:'組合淨值',data:result.nav,color:COLORS[0]}]]]:[]);
}
function renderFundamental(rows,symbol,valuation){
 const current=rows.at(-1).close,pe=valuation?.pe,pb=valuation?.pb,dy=valuation?.yieldPct;
 const hasActual=Number.isFinite(pe)||Number.isFinite(pb);
 const eps=state.eps!==''?Number(state.eps):(Number.isFinite(pe)&&pe>0?current/pe:NaN);
 const bps=state.bps!==''?Number(state.bps):(Number.isFinite(pb)&&pb>0?current/pb:NaN);
 const low=Number.isFinite(eps)&&eps>0?eps*state.lowPE:NaN;
 const fair=Number.isFinite(eps)&&eps>0?eps*state.fairPE:NaN;
 const high=Number.isFinite(eps)&&eps>0?eps*state.highPE:NaN;
 const byPB=Number.isFinite(bps)&&bps>0?bps*state.fairPB:NaN;
 $('workspace').innerHTML=`<div class="metric-grid">${metric('近期收盤價',currency(current),'依行情來源')}${metric('證交所本益比',hasActual?fmt(pe):'—',valuation?.date||'無公開資料')}${metric('證交所股價淨值比',hasActual?fmt(pb):'—','公開數據')}${metric('股利殖利率',Number.isFinite(dy)?fmt(dy)+'%':'—','公開數據')}${metric('代碼',symbol,'估值資料非即時')}</div>${valuation?.error?`<div class="alert-band">${escapeHTML(valuation.error)}</div>`:''}<section class="controls card">${field('eps','每股盈餘 EPS（自行輸入）','number',state.eps,'step="0.01" placeholder="未填則由股價 ÷ 本益比反推"')}${field('bps','每股淨值 BPS（自行輸入）','number',state.bps,'step="0.01" placeholder="未填則由股價 ÷ P/B 反推"')}${field('lowPE','保守本益比','number',state.lowPE,'min="0" step="0.5"')}${field('fairPE','中性本益比','number',state.fairPE,'min="0" step="0.5"')}${field('highPE','樂觀本益比','number',state.highPE,'min="0" step="0.5"')}${field('fairPB','預設股價淨值比','number',state.fairPB,'min="0" step="0.1"')}${btn('valuationRun','試算估值',true)}</section><div class="metric-grid">${metric('EPS (假設值)',fmt(eps),'手動輸入或由 P/E 反推')}${metric('保守價格',currency(low),`${fmt(state.lowPE,1)} × EPS`)}${metric('中性價格',currency(fair),`${fmt(state.fairPE,1)} × EPS`)}${metric('樂觀價格',currency(high),`${fmt(state.highPE,1)} × EPS`)}${metric('淨值法參考',currency(byPB),`${fmt(state.fairPB,1)} × BPS`)}</div>`;
}
function renderSimulation(rows,symbol){
 const prices=rows.map(x=>x.close),spot=prices.at(-1),s=stats(prices,rf());
 const logret=prices.slice(1).map((x,i)=>Math.log(x/prices[i])),logMean=avg(logret)*252;
 const volatility=std(logret)*Math.sqrt(252);
 const isAuto=v=>String(v).trim()===''||String(v).trim().toLowerCase()==='auto';
 const drift=isAuto(state.mcDrift)?logMean:Number(state.mcDrift)/100;
 const vol=isAuto(state.mcVol)?volatility:Number(state.mcVol)/100;
 let mc;try{mc=monteCarlo(spot,drift,vol,Number(state.mcDays),Number(state.mcTrials),Number(state.mcSeed));}
 catch(e){
  addNotice('模擬參數錯誤：'+e.message,'error');
  $('workspace').innerHTML=`<section class="controls card">${field('mcDays','模擬天數（交易日）','number',state.mcDays,'min="1" max="1000"')}${field('mcTrials','模擬路徑數','number',state.mcTrials,'min="100" max="10000" step="100"')}${field('mcDrift','假設年化對數報酬 %','text',state.mcDrift,'placeholder="auto 或 8"')}${field('mcVol','假設年化波動率 %','text',state.mcVol,'placeholder="auto 或 25"')}${field('mcSeed','隨機種子','number',state.mcSeed,'step="1"')}${btn('simulationRun','修正並重新模擬',true)}</section><div class="card empty">請修改上方數值，再重新模擬。</div>`;
  return;
 }
 const startDate=new Date(rows.at(-1).date+'T12:00:00Z'),days=[startDate.toISOString().slice(0,10)];
 const nextDate=new Date(startDate);
 while(days.length<Number(state.mcDays)+1){nextDate.setUTCDate(nextDate.getUTCDate()+1);if(nextDate.getUTCDay()!==0&&nextDate.getUTCDay()!==6)days.push(nextDate.toISOString().slice(0,10));}
 $('workspace').innerHTML=`<section class="controls card">${field('mcDays','模擬天數（交易日）','number',state.mcDays,'min="1" max="1000"')}${field('mcTrials','模擬路徑數','number',state.mcTrials,'min="100" max="10000" step="100"')}${field('mcDrift','假設年化對數報酬 %','text',state.mcDrift,'placeholder="auto 或 8"')}${field('mcVol','假設年化波動率 %','text',state.mcVol,'placeholder="auto 或 25"')}${field('mcSeed','隨機種子','number',state.mcSeed,'step="1"')}${btn('simulationRun','重新模擬',true)}</section><div class="metric-grid">${metric('目前參考價',currency(spot),symbol)}${metric('期末 P5',currency(mc.p5.at(-1)),'悲觀情境')}${metric('期末 P50',currency(mc.p50.at(-1)),'中位情境')}${metric('期末 P95',currency(mc.p95.at(-1)),'樂觀情境')}${metric('低於現價比例',percent(mc.probLoss),'模擬終值分布')}</div>${card('價格範圍',chart('simulation-chart',true))}`;
 plots([['simulation-chart',days,[{label:'P95',data:mc.p95,color:COLORS[1]},{label:'P50',data:mc.p50,color:COLORS[0]},{label:'P5',data:mc.p5,color:COLORS[3]}]]]);
}
let charts=[];
function plots(list){charts=list;requestAnimationFrame(drawAll);}
function drawAll(){for(const [id,labels,lines,opts] of charts){const canvas=$(id);if(canvas)drawPlot(canvas,labels,lines,opts||{});}}
function drawPlot(canvas,dates,lines,opts){
 const rect=canvas.getBoundingClientRect(),w=Math.max(rect.width,250),h=Math.max(rect.height,180),dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);
 const c=canvas.getContext('2d');c.scale(dpr,dpr);c.clearRect(0,0,w,h);
 const pad={left:60,right:18,top:26,bottom:39},pw=w-pad.left-pad.right,ph=h-pad.top-pad.bottom;
 const all=lines.flatMap(l=>l.data.filter(v=>v!==null&&Number.isFinite(v)));
 if(!all.length)return;
 let min=Math.min(...all),max=Math.max(...all);if(min===max){min-=1;max+=1;}const margin=(max-min)*.08;min-=margin;max+=margin;
 const x=i=>pad.left+pw*i/Math.max(dates.length-1,1),y=v=>pad.top+(max-v)/(max-min)*ph;
 c.font='11px system-ui, sans-serif';c.lineWidth=1;
 for(let k=0;k<=4;k++){let v=min+(max-min)*k/4;let yy=y(v);c.strokeStyle=C.plotGrid;c.setLineDash([3,5]);c.beginPath();c.moveTo(pad.left,yy);c.lineTo(w-pad.right,yy);c.stroke();c.setLineDash([]);c.textAlign='right';c.fillStyle=C.axis;c.fillText((Math.abs(v)>=10000?Math.round(v).toLocaleString():fmt(v,opts.dec??(Math.abs(v)>100?1:2)))+(opts.suffix||''),pad.left-8,yy+4);}
 const stride=Math.max(1,Math.floor(dates.length/4));let ticks=[0,stride,stride*2,stride*3,dates.length-1];for(const i of new Set(ticks.filter(i=>i<dates.length))){const end=i===dates.length-1;c.textAlign=end?'right':'center';c.fillStyle=C.axis;c.fillText(dates[i]?.slice(2,10)||'',end?w-2:x(i),h-12);}
 lines.forEach(l=>{c.lineWidth=2;c.strokeStyle=l.color;c.beginPath();let started=false;l.data.forEach((v,i)=>{if(!Number.isFinite(v)){started=false;return;}if(!started){c.moveTo(x(i),y(v));started=true;}else c.lineTo(x(i),y(v));});c.stroke();});
 if(opts.markers){for(const e of opts.markers){if(!Number.isFinite(e.index)||!Number.isFinite(e.price))continue;const cx=x(e.index),cy=y(e.price),buy=e.kind==='buy';c.save();c.fillStyle=buy?C.up:C.down;c.strokeStyle=C.bg;c.lineWidth=1.2;c.beginPath();if(buy){c.moveTo(cx,cy-9);c.lineTo(cx-6,cy+3);c.lineTo(cx+6,cy+3);}else{c.moveTo(cx,cy+9);c.lineTo(cx-6,cy-3);c.lineTo(cx+6,cy-3);}c.closePath();c.fill();c.stroke();c.restore();}}
 let legX=pad.left;const MAX=w-pad.right;for(const line of lines){let tw=c.measureText(line.label).width+30;if(legX+tw>MAX)break;c.fillStyle=line.color;c.fillRect(legX,pad.top-20,13,3);c.textAlign='left';c.fillStyle=C.label;c.fillText(line.label,legX+19,pad.top-15);legX+=tw+10;}
}
function themeBtn(){const b=$('themeBtn'),t=C.light?'換成深色':'換成淺色';b.title=t;b.setAttribute('aria-label',t);}
setTheme(document.documentElement.dataset.theme,false);themeBtn();
$('themeBtn').addEventListener('click',()=>{setTheme(C.light?'dark':'light');themeBtn();if(state.page==='overview')run();else drawAll();});
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawAll,100);});
async function loadCSV(file){
 if(!file)return;
 if(file.size>10*1024*1024){addNotice('CSV 檔案大小上限 10 MB。','error');return;}
 const csv=await file.text();const lines=csv.trim().replace(/^\uFEFF/,'').split(/\r?\n/);
 if(lines.length<66){addNotice('CSV 資料不足 65 個交易日。','error');return;}
 const header=parseCSVRow(lines[0]).map(x=>x.toLowerCase().trim().replace(/\s/g,''));
 const idxD=header.findIndex(x=>['date','日期','datetime','time'].includes(x));const idxC=header.findIndex(x=>['close','adjclose','adj_close','收盤價','收盤','調整後收盤價'].includes(x));
 if(idxD<0||idxC<0){addNotice('CSV 第一列需要包含 Date、Close 欄位（或「日期、收盤價」）。','error');return;}
 const col=names=>header.findIndex(x=>names.includes(x));
 const idxO=col(['open','開盤價','開盤']),idxH=col(['high','最高價','最高']),idxL=col(['low','最低價','最低']),idxV=col(['volume','vol','成交量','成交股數']);
 const n=(f,k)=>k<0?undefined:Number((f[k]||'').replace(/,/g,''));
 const data=normalize(lines.slice(1).map(line=>{const f=parseCSVRow(line);const d=String(f[idxD]||'').replace(/\//g,'-').replace(/^(\d{4})-(\d)-/,'$1-0$2-').replace(/-(\d)$/,'-0$1');return {date:d,close:n(f,idxC),open:n(f,idxO),high:n(f,idxH),low:n(f,idxL),volume:n(f,idxV)};}));
 if(data.length<65){addNotice('CSV 有效資料不足 65 個交易日。','error');return;}
 const ticker=getTicker();state.csv.set(ticker,data);$('dataMode').value='live';addNotice(`已匯入 ${ticker}：${data.length} 筆價格。此股票優先使用 CSV。`);await run();
}
function parseCSVRow(s){let out=[],val='',inQ=false;for(let i=0;i<s.length;i++){let ch=s[i];if(ch==='"'){if(inQ&&s[i+1]==='"'){val+='"';i++;}else inQ=!inQ;}else if(ch===','&&!inQ){out.push(val.trim());val='';}else val+=ch;}out.push(val.trim());return out;}
const CSV_TF_NAME={'1d':'日線','4h':'4小時','1h':'1小時','15m':'15分','5m':'5分'};
function saveCSV(t,tf,header,lines){const blob=new Blob(['\uFEFF'+header+'\n'+lines.join('\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`alpha_sim_${t.replace(/[^A-Z0-9._-]/g,'_')}_${tf}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),300);}
async function downloadCSV(){
 const t=getTicker(),tf=document.getElementById('csvTf')?.value||'1d';
 try{
  if(tf==='1d'){
   const r=state.csv.get(t)||state.source.get(t)?.rows;if(!r){addNotice('沒有可匯出的資料','error');return;}
   saveCSV(t,tf,'Date,Open,High,Low,Close,Volume',r.map(v=>`${v.date},${v.open??''},${v.high??''},${v.low??''},${v.close},${v.volume??''}`));
   addNotice(`已匯出 ${t} 日線，共 ${r.length} 筆。`);return;
  }
  addNotice(`正在讀取 ${t} ${CSV_TF_NAME[tf]} 資料…`);
  const {rows,tz}=await fetchIntraday(t,tf);
  saveCSV(t,tf,`Datetime${tz?` (${tz})`:''},Open,High,Low,Close,Volume,UnixTime`,rows.map(v=>`${v.date},${v.open??''},${v.high??''},${v.low??''},${v.close},${v.volume??''},${v.time??''}`));
  addNotice(`已匯出 ${t} ${CSV_TF_NAME[tf]}，共 ${rows.length} 筆（${rows[0]?.date||''} 到 ${rows.at(-1)?.date||''}）。免費來源的日內資料有期間上限：5 分、15 分約近 60 天，1 小時約近 6 個月，4 小時約近 2 年。`);
 }catch(e){addNotice(`${CSV_TF_NAME[tf]}匯出失敗：${e.message}`,'error');}
}
function saveInputs(ids){for(const [id,key] of Object.entries(ids)){const el=$(id);if(!el)continue;state[key]=el.type==='number'&&el.value!==''?Number(el.value):el.value;}}
function setPage(name){
 if(name==='backtest'||name==='validate')name='overview'; // 策略回測／策略驗證暫時下架
 if(!titles[name])return;state.page=name;stopDesk();document.body.dataset.page=name;if(name!=='overview'){if(ovFull)ovSetFull(false);closeMore();$('ovBar').innerHTML='';}
 document.querySelectorAll('.navbtn').forEach(el=>{const active=el.dataset.page===name;el.classList.toggle('active',active);el.setAttribute('aria-current',active?'page':'false');});
 $('navNow').textContent=titles[name][0];closeNav();
 $('pageTitle').textContent=titles[name][0];$('pageDesc').textContent=titles[name][1];charts=[];run();
}
// 手機：上面只留目前的分頁，按下去展開全部七個
function closeNav(){const bar=document.querySelector('.appbar');if(!bar.classList.contains('nav-open'))return false;bar.classList.remove('nav-open');$('navBtn').setAttribute('aria-expanded','false');return true;}
$('navBtn').addEventListener('click',()=>{if(closeNav())return;closeMore();hidePicker();document.querySelector('.appbar').classList.add('nav-open');$('navBtn').setAttribute('aria-expanded','true');});
document.addEventListener('click',e=>{if(!e.target.closest?.('#navBtn,#sideNav'))closeNav();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeNav()){e.preventDefault();$('navBtn').focus();}},true);
$('sideNav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)setPage(b.dataset.page);});
$('analyzeBtn').addEventListener('click',()=>run(true));$('refreshBtn').addEventListener('click',()=>run(true));
$('dataMode').addEventListener('change',()=>run());$('period').addEventListener('change',()=>run());$('riskFree').addEventListener('change',()=>run());
// Symbol selector keyboard handling is registered below.
$('csvFile').addEventListener('change',async e=>{try{await loadCSV(e.target.files?.[0]);}catch(err){addNotice('CSV 無法解析：'+err.message,'error');}e.target.value='';});
$('workspace').addEventListener('change',e=>{
 if(e.target.id==='stratTf'&&state.page==='overview'){state.stratTf=e.target.value;run();}
 if(e.target.id==='btStrategy'&&state.page==='backtest'){state.btStrategy=e.target.value;run();}
 if(e.target.id==='flowTf'&&state.page==='flow'){state.flowTf=e.target.value;run();}
});
$('workspace').addEventListener('input',e=>{ // 投資組合：打完就算好，不用再按套用
 const el=e.target;if(!$('portOut')||!el.matches('.weight-input,#portMode,#portCost'))return;
 if(el.matches('.weight-input'))state.weights[el.dataset.symbol]=Number(el.value);else saveInputs({portMode:'portMode',portCost:'portCost'});
 renderPortOut();
});
$('workspace').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='compareSymbols')document.querySelector('[data-action="compareRun"]').click();});
$('workspace').addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 switch(b.dataset.action){
  case 'tryDemo':$('dataMode').value='demo';return run();
  case 'upload':return $('csvFile').click();
  case 'export':return downloadCSV();
  case 'compareRun':state.compareSymbols=$('compareSymbols').value;return run();
  case 'jumpValidate':return setPage('validate');
  case 'flowRefresh':return run(true);
  case 'pickSymbol':return chooseTicker(b.dataset.code);
  case 'liveMode':$('dataMode').value='live';return run();
  case 'jumpBacktest':if(state.btStrategy!=='hso')state.btStrategy='lrc';return setPage('backtest');
  case 'backtestRun':if($('stratTf'))state.stratTf=$('stratTf').value;if($('lrcL'))state.lrcL=$('lrcL').checked;if($('lrcS'))state.lrcS=$('lrcS').checked;saveInputs({btStrategy:'btStrategy',btCost:'btCost',btFast:'btFast',btSlow:'btSlow',btEntry:'btEntry',btExit:'btExit',btLookback:'btLookback',btSwing:'btSwing'});return run();
  case 'dropSymbol':return dropSymbol(b.dataset.code,e.detail===0);
  case 'multiText':{const on=$('multiEdit').hidden;$('multiEdit').hidden=!on;b.setAttribute('aria-expanded',on);if(on)$('compareSymbols').focus();return;}
  case 'valuationRun':saveInputs({eps:'eps',bps:'bps',lowPE:'lowPE',fairPE:'fairPE',highPE:'highPE',fairPB:'fairPB'});return run();
  case 'simulationRun':saveInputs({mcDays:'mcDays',mcTrials:'mcTrials',mcDrift:'mcDrift',mcVol:'mcVol',mcSeed:'mcSeed'});return run();
 }
});

// ===== 個股總覽的「更多」選單：歷史期間、資料模式、顯示區塊、匯出 =====
function closeMore(){const m=$('more');if(!m.classList.contains('open'))return false;m.classList.remove('open');$('moreBtn').setAttribute('aria-expanded','false');return true;}
$('moreBtn').addEventListener('click',()=>{if(closeMore())return;hidePicker();syncLay();$('more').classList.add('open');$('moreBtn').setAttribute('aria-expanded','true');});
$('moreDone').addEventListener('click',closeMore);
document.addEventListener('click',e=>{if(!e.composedPath().includes($('more')))closeMore();});
$('tfAuto').addEventListener('change',e=>{const on=e.target.checked;if(!on){state.ovTf=ovTfOf(getTicker());return;}state.ovTf='auto';run();});
document.querySelectorAll('[data-layck]').forEach(c=>c.addEventListener('change',()=>setLay(c.dataset.layck,c.checked)));
$('morePop').addEventListener('click',e=>{const k=e.target.closest('[data-more]')?.dataset.more;if(k==='shot')ovShot?.();if(k==='csv')downloadCSV();});
function dropSymbol(code,byKey){
 const codes=[...new Set(getAll(state.compareSymbols))],at=codes.indexOf(code);
 if(codes.length<=2){addNotice('至少要留 2 檔。先加入別的商品，再拿掉這檔。','warning');return;}
 state.compareSymbols=codes.filter(x=>x!==code).join(', ');
 run().then(()=>{if(byKey)document.querySelectorAll('[data-action="dropSymbol"]')[Math.min(at,codes.length-2)]?.focus();});
}
/** 代碼欄平常顯示目前的商品和名稱，點下去就是搜尋。 */
const multiPage=()=>state.page==='compare'||state.page==='portfolio';
function showSymbol(code){state.shown=code;const el=$('symbol');el.value=code;el.style.setProperty('--len',code.length);$('symName').textContent=multiPage()?'加入商品':nameOf(code);}

// ===== 常見標的選擇器：全部在瀏覽器端運作，不需 AI / 額外付費服務 =====
const STORE_FAV='alphaSimV6Favorites';
const STORE_RECENT='alphaSimV6Recent';
function readCodes(key){
 try {const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data.filter(x=>typeof x==='string').slice(0,30):[];}
 catch{return [];}
}
function toggleFav(code){picker.favorites=picker.favorites.includes(code)?picker.favorites.filter(x=>x!==code):[...picker.favorites,code];saveCodes(STORE_FAV,picker.favorites);}
function saveCodes(key,values){try{localStorage.setItem(key,JSON.stringify(values));}catch{/* 瀏覽器禁用儲存時仍可正常操作 */}}
const picker={open:false,category:'all',query:'',activeIndex:-1,results:[],
  favorites:readCodes(STORE_FAV),recent:readCodes(STORE_RECENT)};
const catalogCodes=new Set([...CATALOG,...TW_ALL].map(s=>s.code));
function rememberSymbol(code){
 if(!catalogCodes.has(code))return;
 picker.recent=[code,...picker.recent.filter(v=>v!==code)].slice(0,8);
 saveCodes(STORE_RECENT,picker.recent);
}
function showPicker(query=''){
 picker.open=true;picker.category='all';picker.query=query;picker.activeIndex=-1;
 $('tickerPicker').hidden=false;
 $('symbol').setAttribute('aria-expanded','true');
 $('tickerToggle').setAttribute('aria-expanded','true');
 renderPicker();
}
function hidePicker(){
 if(picker.open&&state.shown)$('symbol').value=state.shown; // 打到一半關掉，恢復成目前的商品
 picker.open=false;$('tickerPicker').hidden=true;
 $('symbol').setAttribute('aria-expanded','false');
 $('tickerToggle').setAttribute('aria-expanded','false');
 $('symbol').removeAttribute?.('aria-activedescendant');
}
function renderPicker(){
 $('tickerCategories').innerHTML=GROUPS.map(([group,label])=>`<button type="button" class="ticker-category ${picker.category===group?'selected':''}" data-category="${group}" aria-pressed="${picker.category===group}">${escapeHTML(label)}</button>`).join('');
 picker.results=filterCatalog(picker.query,picker.category,picker.favorites,picker.recent);
 const items=picker.results.slice(0,200);
 if(picker.activeIndex>=items.length)picker.activeIndex=items.length-1;
 const typed=standardizeTicker(picker.query||''),direct=/^[A-Z0-9^.=_:-]{1,25}$/.test(typed)&&!items.some(x=>x.code===typed)?`<button type="button" class="ticker-direct" data-pick="${escapeHTML(typed)}">直接看 <b>${escapeHTML(typed)}</b></button>`:'';
 $('tickerResults').innerHTML=direct+(items.length?items.map((item,i)=>{
  const star=picker.favorites.includes(item.code),picked=getTicker()===item.code;
  const grp=item.also&&picker.category===item.also?'加權指數現貨，代替台指期／小台指':item.full?`${item.mkt}${item.group==='etf'?' ETF':''} · ${item.num}`:({tw:'台股',us:'美股',etf:'ETF',crypto:'加密貨幣',index:'指數',futures:'期貨',fx:'外匯'})[item.group];
  return `<div class="ticker-option-row ${i===picker.activeIndex?'focused':''}" id="ticker-option-${i}">
    <button type="button" class="ticker-option" role="option" data-pick="${escapeHTML(item.code)}" aria-selected="${picked}">
      <span class="ticker-name">${escapeHTML(item.name)}<small>${escapeHTML(grp)}</small></span>
      <span class="ticker-code">${escapeHTML(item.code)}</span>
    </button>
    <button type="button" class="ticker-fav ${star?'on':''}" data-favorite="${escapeHTML(item.code)}" aria-label="${star?'取消收藏':'收藏'} ${escapeHTML(item.name)}" aria-pressed="${star}" title="${star?'取消收藏':'收藏'}">${star?'★':'☆'}</button>
  </div>`;
 }).join(''):`<div class="ticker-no-results">${picker.category==='fav'?'還沒有收藏標的，按 ☆ 即可加入。':picker.category==='recent'?'還沒有最近使用的標的。':'清單裡沒有符合的商品。'}</div>`);
 if(picker.activeIndex>=0){
  $('symbol').setAttribute('aria-activedescendant','ticker-option-'+picker.activeIndex);
  $('tickerResults').querySelector?.(`#ticker-option-${picker.activeIndex}`)?.scrollIntoView?.({block:'nearest'});
 }else $('symbol').removeAttribute?.('aria-activedescendant');
}
function chooseTicker(code){
 const symbol=standardizeTicker(code);
 rememberSymbol(symbol);
 hidePicker();showSymbol(symbol);
 if(state.page==='compare'||state.page==='portfolio'){
  const selected=[...new Set(getAll(state.compareSymbols))];
  if(!selected.includes(symbol)){
   if(selected.length>=8){addNotice('最多放 8 檔，先按 × 拿掉一檔再加。','warning');return;}
   selected.push(symbol);state.compareSymbols=selected.join(', ');
  }
 }
 run();
}
$('tickerToggle').addEventListener('click',()=>picker.open?hidePicker():showPicker());
$('tickerClose').addEventListener('click',()=>hidePicker());
$('symbol').addEventListener('focus',()=>{if(multiPage())$('symbol').value='';else $('symbol').select();if(!picker.open)showPicker();});
$('symbol').addEventListener('click',()=>{if(!picker.open)showPicker();});
document.querySelector('.symbol-entry').addEventListener('mousedown',e=>{if(e.target===$('symbol'))return;e.preventDefault();$('symbol').focus();});
$('symbol').addEventListener('input',()=>{if(!picker.open)showPicker();picker.query=$('symbol').value.trim();picker.category='all';picker.activeIndex=-1;renderPicker();});
$('symbol').addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return; // 注音／倉頡選字中
 if(e.key==='Escape'&&picker.open){e.preventDefault();hidePicker();return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  if(!picker.open)showPicker();
  if(picker.results.length){e.preventDefault();const move=e.key==='ArrowDown'?1:-1;
   picker.activeIndex=Math.max(0,Math.min(picker.results.length-1,picker.activeIndex+move));renderPicker();}
  return;
 }
 if(e.key==='Enter'){
  e.preventDefault();
  const typed=standardizeTicker(picker.query);
  let pick=null;
  if(picker.open&&picker.activeIndex>=0)pick=picker.results[picker.activeIndex];
  else if(picker.open&&picker.query&&!/^[A-Z0-9^.=_:-]+$/.test(typed))pick=picker.results[0]; // 中文名稱搜尋才自動選第一筆
  if(pick)chooseTicker(pick.code);else if(picker.query)chooseTicker(picker.query);else hidePicker();$('symbol').blur();
 }
});
$('tickerCategories').addEventListener('click',e=>{
 const b=e.target.closest?.('[data-category]');if(!b)return;
 picker.category=b.dataset.category;picker.activeIndex=-1;renderPicker();
});
$('tickerResults').addEventListener('click',e=>{
 const star=e.target.closest?.('[data-favorite]');
 if(star){const code=star.dataset.favorite;
  toggleFav(code);renderPicker();if(state.page==='overview')renderWatch();return;
 }
 const b=e.target.closest?.('[data-pick]');if(b)chooseTicker(b.dataset.pick);
});
document.addEventListener('click',e=>{
 if(picker.open&&!e.composedPath().includes($('symbolField')))hidePicker();
});

setPage('overview');
