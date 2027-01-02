/**
 * 籌碼判讀（V6.11）
 * 把 2026-10-21 對 BTC 4H／1H 圖的判讀步驟寫成固定規則：
 *   1. 價格位置：在前 N 根區間的哪裡（上緣／中段／下緣／已突破）
 *   2. 現貨 CVD、期貨 CVD 的方向（主動買賣）
 *   3. 持倉量 × 價格：新多單、新空單、空單回補、多單平倉
 *   4. 資金費率是否過熱
 *   5. 訂單簿 ±1% 內買賣掛單差
 *   6. 在區間邊緣時：突破確認條件、假突破警訊
 *
 * 資料：Binance 公開 API（瀏覽器直接讀取，不經過行情 Worker）。
 *   CVD 用 K 線的「主動買入量」計算：每根 delta = 2 × 主動買入量 − 總量。
 *   只用 Binance 單一交易所，和 CoinGlass 的多交易所彙總數字不會一樣，但方向通常一致。
 * 判斷一律用「已收盤」的 K 棒；最新那根未收盤 K 棒只用來顯示現價。
 *
 * 這是判讀輔助，不是交易訊號。規則沒有經過回測驗證
 * （Binance 持倉量歷史只提供最近 30 天，無法做有意義的樣本外檢驗）。
 * 參數是先訂好的整數，沒有掃描最佳化。
 */
import {atr,runHSO,runLRC} from './strategies.mjs?v=7.90';

const SPOT_HOSTS=['https://data-api.binance.vision','https://api.binance.com'];
const FUT='https://fapi.binance.com';

/** 週期設定：range＝區間用前幾根、k＝趨勢看最近幾根。 */
export const FLOW_TF={
  '4h':{label:'4 小時',range:60,k:12,view:180,note:'區間＝前 60 根（10 天），趨勢＝最近 12 根（2 天）'},
  '1h':{label:'1 小時',range:120,k:12,view:240,note:'區間＝前 120 根（5 天），趨勢＝最近 12 根（12 小時）'}
};
/** 門檻（先訂好，不做最佳化）。資金費率為每 8 小時的小數：0.0001 = 0.01%。 */
export const TH={
  trendZ:0.5,      // CVD 變化 ÷（單根變化標準差 × √k）超過 ±0.5 才算有方向
  priceAtr:0.5,    // 價格 k 根內變化超過 0.5 × ATR 才算漲／跌
  oiPct:1,         // 持倉量 k 根內變化超過 ±1% 才算增／減
  oiFast:-1.5,     // 持倉量 3 根內下降 ≥ 1.5% ＝ 急降
  fundHot:0.0002,  // ≥ 0.02% 偏熱
  fundOver:0.0005, // ≥ 0.05% 過熱
  fundNeg:-0.0002, // ≤ −0.02% 空方極度擁擠
  book:0.1,        // 掛單差 ÷ 總掛單 超過 ±10%
  bookBand:0.01,   // 掛單計算範圍：中間價 ±1%（訂單簿深度不夠時自動縮小）
  wick:0.5,        // 影線佔整根 K 棒 ≥ 50%
  near:0.8         // 區間位置 ≥ 80% 算上緣、≤ 20% 算下緣
};

export const toBinance=sym=>{
  const m=/^([A-Z0-9]{2,15})-(USD|USDT)$/.exec(String(sym||'').toUpperCase());
  return m?m[1]+'USDT':null;
};

// ---------- 工具 ----------
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
const tpeDate=sec=>new Date((sec+8*3600)*1000).toISOString().slice(0,16).replace('T',' ');
const maxOf=a=>a.reduce((m,v)=>v>m?v:m,-Infinity);
const minOf=a=>a.reduce((m,v)=>v<m?v:m,Infinity);

/** Binance K 線陣列 → bars。now 之後才收盤的 K 棒標記 open:true。 */
export function parseKlines(raw,now=Date.now()){
  if(!Array.isArray(raw))return [];
  return raw.map(k=>{
    const t=Math.floor(Number(k[0])/1000);
    return {time:t,date:tpeDate(t),open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5],takerBuy:+k[9],closeTime:Number(k[6]),live:Number(k[6])>=now};
  }).filter(b=>isNum(b.close)&&b.close>0);
}
/** 累積成交量差：每根 2 × 主動買入量 − 總量。 */
export function cvdSeries(bars){let s=0;return bars.map(b=>(s+=2*(b.takerBuy||0)-(b.volume||0)));}
/** 趨勢強度：最近 k 根的變化 ÷（最近 win 根單根變化的標準差 × √k）。 */
export function trendZ(series,k,win=100){
  const n=series.length;if(n<k+3)return null;
  const d=[];for(let i=Math.max(1,n-win);i<n;i++)d.push(series[i]-series[i-1]);
  const m=d.reduce((a,v)=>a+v,0)/d.length;
  const sd=Math.sqrt(d.reduce((a,v)=>a+(v-m)**2,0)/Math.max(d.length-1,1));
  const delta=series[n-1]-series[n-1-k];
  if(!(sd>0))return delta===0?0:Math.sign(delta)*99;
  return delta/(sd*Math.sqrt(k));
}
const dirOf=(z,th)=>!isNum(z)?null:z>=th?1:z<=-th?-1:0;

/** 前 N 根（不含最新已收盤那根）的區間，以及更長的 3N 根壓力／支撐。 */
export function rangeInfo(bars,N){
  const n=bars.length,last=bars[n-1];
  const prior=bars.slice(Math.max(0,n-1-N),n-1),far=bars.slice(Math.max(0,n-1-3*N),n-1);
  const hi=maxOf(prior.map(b=>b.high)),lo=minOf(prior.map(b=>b.low)),mid=(hi+lo)/2;
  const pos=hi>lo?(last.close-lo)/(hi-lo):0.5;
  const zone=last.close>hi?'breakUp':last.close<lo?'breakDown':pos>=TH.near?'nearTop':pos<=1-TH.near?'nearBottom':'middle';
  const farHi=maxOf(far.map(b=>b.high)),farLo=minOf(far.map(b=>b.low));
  return {hi,lo,mid,pos,zone,farHi:farHi>hi?farHi:null,farLo:farLo<lo?farLo:null};
}
/** 最近 3 根是否創 N 根新高／新低，以及現貨 CVD 有沒有跟著創新高／新低。 */
export function divergence(bars,cvd,N){
  const n=bars.length;if(n<N+4||!cvd||cvd.length!==n)return {bear:false,bull:false,newHigh:false,newLow:false};
  const recent=bars.slice(n-3),before=bars.slice(n-3-N,n-3);
  const cR=cvd.slice(n-3),cB=cvd.slice(n-3-N,n-3);
  const newHigh=maxOf(recent.map(b=>b.high))>maxOf(before.map(b=>b.high));
  const newLow=minOf(recent.map(b=>b.low))<minOf(before.map(b=>b.low));
  const cvdHigh=maxOf(cR)>maxOf(cB),cvdLow=minOf(cR)<minOf(cB);
  return {newHigh,newLow,bear:newHigh&&!cvdHigh,bull:newLow&&!cvdLow};
}
/** 最新已收盤 K 棒的影線。 */
export function wickInfo(bar,atrV){
  const range=bar.high-bar.low;if(!(range>0))return {upper:0,lower:0,big:false};
  return {upper:(bar.high-Math.max(bar.open,bar.close))/range,lower:(Math.min(bar.open,bar.close)-bar.low)/range,big:isNum(atrV)&&range>=0.5*atrV};
}
/** 訂單簿：中間價 ±band 內的買賣掛單量。 */
export function bookImbalance(depth,band=TH.bookBand){
  const bids=(depth?.bids||[]).map(([p,q])=>[+p,+q]),asks=(depth?.asks||[]).map(([p,q])=>[+p,+q]);
  if(!bids.length||!asks.length)return null;
  const mid=(bids[0][0]+asks[0][0])/2;
  const covered=Math.min((mid-bids.at(-1)[0])/mid,(asks.at(-1)[0]-mid)/mid);
  const b=Math.max(Math.min(band,covered),0.0005);
  const bidQ=bids.filter(([p])=>p>=mid*(1-b)).reduce((s,[,q])=>s+q,0);
  const askQ=asks.filter(([p])=>p<=mid*(1+b)).reduce((s,[,q])=>s+q,0);
  return {mid,band:b,bidQ,askQ,delta:bidQ-askQ,ratio:(bidQ-askQ)/Math.max(bidQ+askQ,1e-12)};
}

// ---------- 主判讀 ----------
/**
 * raw：{spot, fut, oi, fundHist, prem, depth, spot4h}（Binance 原始回應，缺的可省略）
 * 回傳所有判讀結果；純函數，方便測試。
 */
export function analyzeFlow(raw,tf='4h',now=Date.now()){
  const cfg=FLOW_TF[tf]||FLOW_TF['4h'],{range:N,k}=cfg;
  const spotAll=parseKlines(raw.spot,now),futAll=parseKlines(raw.fut,now);
  const priceAll=spotAll.length?spotAll:futAll;
  const priceSrc=spotAll.length?'現貨':'永續合約';
  const bars=priceAll.filter(b=>!b.live);
  if(bars.length<N+k+20)throw Error('K 棒數量不足，無法判讀');
  const live=priceAll.at(-1),lastBar=bars.at(-1),n=bars.length;
  const A=atr(bars,14),atrV=A.at(-1);

  // 1. 價格位置
  const rg=rangeInfo(bars,N);
  const priceChg=lastBar.close-bars[n-1-k].close;
  const priceDir=!isNum(atrV)?null:priceChg>=TH.priceAtr*atrV?1:priceChg<=-TH.priceAtr*atrV?-1:0;

  // 2. CVD
  const spotBars=spotAll.filter(b=>!b.live),futBars=futAll.filter(b=>!b.live);
  const spotCvd=spotBars.length?cvdSeries(spotBars):null,futCvd=futBars.length?cvdSeries(futBars):null;
  const spotZ=spotCvd?trendZ(spotCvd,k):null,futZ=futCvd?trendZ(futCvd,k):null;
  const spotDir=dirOf(spotZ,TH.trendZ),futDir=dirOf(futZ,TH.trendZ);
  const div=divergence(bars,spotBars.length===bars.length?spotCvd:null,N);

  // 3. 持倉量
  const oi=(Array.isArray(raw.oi)?raw.oi:[]).map(x=>({time:Math.floor(Number(x.timestamp)/1000),value:+x.sumOpenInterest})).filter(x=>isNum(x.value)&&x.value>0).sort((a,b)=>a.time-b.time);
  let oiChg=null,oiFast=null,oiDir=null;
  if(oi.length>k){oiChg=(oi.at(-1).value/oi[oi.length-1-k].value-1)*100;oiDir=oiChg>=TH.oiPct?1:oiChg<=-TH.oiPct?-1:0;}
  if(oi.length>3)oiFast=(oi.at(-1).value/oi[oi.length-4].value-1)*100;
  const combo=oiCombo(priceDir,oiDir);

  // 4. 資金費率（最近一期已結算＋目前預估）
  const fundHist=(Array.isArray(raw.fundHist)?raw.fundHist:[]).map(x=>({time:Math.floor(Number(x.fundingTime)/1000),rate:+x.fundingRate})).filter(x=>isNum(x.rate)).sort((a,b)=>a.time-b.time);
  const fundNow=isNum(+raw.prem?.lastFundingRate)?+raw.prem.lastFundingRate:fundHist.at(-1)?.rate??null;
  const fund=fundState(fundNow);

  // 5. 訂單簿
  const book=bookImbalance(raw.depth);
  const bookDir=!book?null:book.ratio>=TH.book?1:book.ratio<=-TH.book?-1:0;

  // 指標表
  const rows=[
    {key:'spotCvd',name:'現貨 CVD',value:spotDir===null?'無資料':`${dirTxt(spotDir,'上升','下降','持平')}（強度 ${fmtZ(spotZ)}）`,
      read:spotDir===1?'有現貨主動買盤':spotDir===-1?'現貨主動賣盤較多':spotDir===0?'現貨買賣力道接近':'讀取失敗',score:spotDir??0,ok:spotDir!==null},
    {key:'futCvd',name:'期貨 CVD',value:futDir===null?'無資料':`${dirTxt(futDir,'上升','下降','持平')}（強度 ${fmtZ(futZ)}）`,
      read:futDir===1?'期貨主動買盤增加':futDir===-1?'期貨主動賣盤增加':futDir===0?'期貨買賣力道接近':'讀取失敗',score:futDir??0,ok:futDir!==null},
    {key:'oi',name:'持倉量 OI',value:oiChg===null?'無資料':`${k} 根 ${pct(oiChg)}${oi.length?`，現在 ${fmtQty(oi.at(-1).value)}`:''}`,
      read:combo.text,score:combo.score,ok:oiChg!==null&&priceDir!==null},
    {key:'fund',name:'資金費率',value:fundNow===null?'無資料':`${(fundNow*100).toFixed(4)}%`,read:fund.text,score:fund.score,ok:fundNow!==null},
    {key:'book',name:`買賣掛單差（±${book?(book.band*100).toFixed(1):'1'}%）`,value:book?`${book.delta>=0?'+':''}${fmtQty(book.delta)}（${pct(book.ratio*100,0)}）`:'無資料',
      read:bookDir===1?'下方買單較多，短線有支撐':bookDir===-1?'上方賣單較多，短線有壓力':bookDir===0?'買賣掛單接近':'讀取失敗',score:bookDir??0,ok:!!book}
  ];
  const score=rows.reduce((s,r)=>s+(r.ok?r.score:0),0);
  const bias=score>=2?{key:'long',text:'短線偏多'}:score<=-2?{key:'short',text:'短線偏空'}:{key:'flat',text:'多空分歧'};

  // 6. 區間邊緣的確認與警訊
  const w=wickInfo(lastBar,atrV);
  const sc=scenarios({rg,lastBar,atrV,w,div,spotDir,fundNow,oiFast,k});

  const where={breakUp:'已收盤突破區間上緣',nearTop:'正在測試區間上緣（尚未突破）',middle:'位於區間中段',nearBottom:'正在測試區間下緣（尚未跌破）',breakDown:'已收盤跌破區間下緣'}[rg.zone];
  const summary=summaryText({bias,rg,rows,combo,sc});

  // 你的系統（4H）：HSO、LRC 的目前狀態
  const s4=tf==='4h'?spotAll:parseKlines(raw.spot4h,now);
  const b4=s4.filter(b=>!b.live);
  let sys=null;
  if(b4.length>=260){
    const H=runHSO(b4),L=runLRC(b4);
    sys={date:b4.at(-1).date,hso:H.state,lrc:L.state};
  }

  return {tf,cfg,priceSrc,bars,live,lastBar,atr:atrV,rg,priceDir,priceChg,
    spotCvd,futCvd,spotBars,futBars,spotZ,futZ,spotDir,futDir,div,
    oi,oiChg,oiFast,oiDir,combo,fundHist,fundNow,fund,book,bookDir,
    rows,score,bias,where,wick:w,sc,summary,sys};
}

export function oiCombo(p,o){
  if(p===null||o===null)return {key:'na',text:'資料不足',score:0};
  if(p===1&&o===1)return {key:'newLong',text:'價漲＋持倉增：新多單進場，上漲有槓桿成分',score:1};
  if(p===1&&o===-1)return {key:'shortCover',text:'價漲＋持倉減：空單回補推升，新資金有限',score:0};
  if(p===-1&&o===1)return {key:'newShort',text:'價跌＋持倉增：新空單進場',score:-1};
  if(p===-1&&o===-1)return {key:'longExit',text:'價跌＋持倉減：多單平倉、去槓桿',score:0};
  if(o===0)return {key:'flatOi',text:'持倉量變化不大，沒有明顯新槓桿',score:0};
  return {key:'flatPx',text:o===1?'價格橫盤、持倉增加：槓桿在累積，之後波動可能變大':'價格橫盤、持倉減少',score:0};
}
export function fundState(r){
  if(!isNum(r))return {key:'na',text:'讀取失敗',score:0};
  if(r>=TH.fundOver)return {key:'over',text:'過熱：多方擁擠，回落時容易連環平倉',score:-1};
  if(r>=TH.fundHot)return {key:'hot',text:'偏熱：多方開始擁擠',score:-1};
  if(r<=TH.fundNeg)return {key:'neg',text:'明顯負費率：空方擁擠，上漲時容易軋空',score:0};
  if(r<0)return {key:'lowneg',text:'小幅負費率：空方略多',score:0};
  return {key:'neutral',text:'接近中性，還不算過熱',score:0};
}
/** 價格在區間邊緣時的突破確認條件與失敗警訊（上緣、下緣對稱）。 */
export function scenarios({rg,lastBar,atrV,w,div,spotDir,fundNow,oiFast,k}){
  const top=rg.zone==='nearTop'||rg.zone==='breakUp',bottom=rg.zone==='nearBottom'||rg.zone==='breakDown';
  const fp=v=>fmtPrice(v);
  if(top){
    const atEdge=isNum(atrV)&&lastBar.high>=rg.hi-0.25*atrV;
    const confirm=[
      {text:`收盤站上區間上緣 ${fp(rg.hi)}`,ok:lastBar.close>rg.hi},
      {text:'現貨 CVD 持續上升',ok:spotDir===1},
      {text:'資金費率低於 0.02%（沒有暴衝）',ok:isNum(fundNow)&&fundNow<TH.fundHot}
    ];
    const warn=[
      {text:'在上緣收出長上影線',hit:atEdge&&w.big&&w.upper>=TH.wick},
      {text:'價格創新高，現貨 CVD 沒有跟著創新高（頂背離）',hit:div.bear},
      {text:'持倉量 3 根內急降 1.5% 以上（多單被迫平倉）',hit:isNum(oiFast)&&oiFast<=TH.oiFast}
    ];
    return {side:'top',title:'區間上緣',confirmTitle:'偏向繼續上漲',warnTitle:'偏向假突破或回落',
      confirm,warn,confirmed:confirm.every(c=>c.ok),warned:warn.some(c=>c.hit),
      failTarget:rg.mid,failText:`回到區間中段，大約 ${fp(rg.mid)}`,nextLevel:rg.farHi};
  }
  if(bottom){
    const atEdge=isNum(atrV)&&lastBar.low<=rg.lo+0.25*atrV;
    const confirm=[
      {text:`收盤跌破區間下緣 ${fp(rg.lo)}`,ok:lastBar.close<rg.lo},
      {text:'現貨 CVD 持續下降',ok:spotDir===-1},
      {text:'資金費率沒有低於 −0.02%（空方還沒擁擠）',ok:isNum(fundNow)&&fundNow>TH.fundNeg}
    ];
    const warn=[
      {text:'在下緣收出長下影線',hit:atEdge&&w.big&&w.lower>=TH.wick},
      {text:'價格創新低，現貨 CVD 沒有跟著創新低（底背離）',hit:div.bull},
      {text:'持倉量 3 根內急降 1.5% 以上（空單回補）',hit:isNum(oiFast)&&oiFast<=TH.oiFast}
    ];
    return {side:'bottom',title:'區間下緣',confirmTitle:'偏向繼續下跌',warnTitle:'偏向假跌破或反彈',
      confirm,warn,confirmed:confirm.every(c=>c.ok),warned:warn.some(c=>c.hit),
      failTarget:rg.mid,failText:`回到區間中段，大約 ${fp(rg.mid)}`,nextLevel:rg.farLo};
  }
  return {side:'middle',title:'區間中段',confirm:[],warn:[],confirmed:false,warned:false};
}
function summaryText({bias,rg,rows,combo,sc}){
  const parts=[];
  const spot=rows.find(r=>r.key==='spotCvd'),fund=rows.find(r=>r.key==='fund');
  if(sc.side==='top'){
    if(sc.confirmed)parts.push('三個突破條件都成立，突破有現貨買盤支撐。');
    else parts.push(`還沒確認突破：${sc.confirm.filter(c=>!c.ok).map(c=>c.text).join('、')}。`);
    if(sc.warned)parts.push(`出現警訊：${sc.warn.filter(c=>c.hit).map(c=>c.text).join('、')}，留意回到 ${fmtPrice(rg.mid)} 附近。`);
  }else if(sc.side==='bottom'){
    if(sc.confirmed)parts.push('三個跌破條件都成立，跌破有現貨賣盤推動。');
    else parts.push(`還沒確認跌破：${sc.confirm.filter(c=>!c.ok).map(c=>c.text).join('、')}。`);
    if(sc.warned)parts.push(`出現警訊：${sc.warn.filter(c=>c.hit).map(c=>c.text).join('、')}，留意反彈到 ${fmtPrice(rg.mid)} 附近。`);
  }else parts.push(`價格在區間中段，上方看 ${fmtPrice(rg.hi)}、下方看 ${fmtPrice(rg.lo)}，中段沒有邊緣可以判讀。`);
  if(combo.key==='newLong'&&sc.side==='top')parts.push('持倉量在增加，若在上緣被擋下，新進多單可能被迫平倉，回落會比較快。');
  if(fund.score<0)parts.push('資金費率偏熱，追高要小心。');
  if(spot.ok&&spot.score===1&&bias.key==='long')parts.push('現貨 CVD 和價格同方向上升，這波不是只靠期貨推升。');
  return parts.join('');
}

// ---------- 讀取 ----------
async function getJSON(url,timeout=12000){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),timeout);
  try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw Error(`HTTP ${r.status}`);return await r.json();}
  catch(e){throw Error(e.name==='AbortError'?'逾時':/fetch/i.test(e.message)?'連線失敗（網路或瀏覽器擋下）':e.message);}
  finally{clearTimeout(t);}
}
async function spotGet(path){let err;for(const h of SPOT_HOSTS){try{return await getJSON(h+path);}catch(e){err=e;}}throw err;}
const cache=new Map();
export async function loadFlow(pair,tf,force=false){
  const key=pair+'_'+tf,hit=cache.get(key);
  if(!force&&hit&&Date.now()-hit.at<60000)return hit;
  const tasks={
    spot:spotGet(`/api/v3/klines?symbol=${pair}&interval=${tf}&limit=1000`),
    fut:getJSON(`${FUT}/fapi/v1/klines?symbol=${pair}&interval=${tf}&limit=1000`),
    oi:getJSON(`${FUT}/futures/data/openInterestHist?symbol=${pair}&period=${tf}&limit=500`),
    fundHist:getJSON(`${FUT}/fapi/v1/fundingRate?symbol=${pair}&limit=90`),
    prem:getJSON(`${FUT}/fapi/v1/premiumIndex?symbol=${pair}`),
    depth:getJSON(`${FUT}/fapi/v1/depth?symbol=${pair}&limit=1000`)
  };
  if(tf!=='4h')tasks.spot4h=spotGet(`/api/v3/klines?symbol=${pair}&interval=4h&limit=1000`);
  const keys=Object.keys(tasks),res=await Promise.allSettled(Object.values(tasks));
  const raw={},errors={};
  keys.forEach((k,i)=>{if(res[i].status==='fulfilled')raw[k]=res[i].value;else errors[k]=res[i].reason?.message||'失敗';});
  const out={pair,tf,raw,errors,at:Date.now()};
  if(raw.spot||raw.fut)cache.set(key,out);
  return out;
}

// ---------- 格式 ----------
function fmtPrice(v){
  if(!isNum(v))return '—';
  const a=Math.abs(v),d=a>=1000?1:a>=10?2:a>=1?3:a>=0.01?5:7;
  return v.toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d});
}
function fmtQty(v){
  if(!isNum(v))return '—';const a=Math.abs(v),s=v<0?'−':'';
  return s+(a>=1e9?(a/1e9).toFixed(2)+'B':a>=1e6?(a/1e6).toFixed(2)+'M':a>=1e3?(a/1e3).toFixed(2)+'K':a.toFixed(2));
}
const pct=(v,d=2)=>isNum(v)?`${v>=0?'+':'−'}${Math.abs(v).toFixed(d)}%`:'—';
const fmtZ=z=>isNum(z)?`${z>=0?'+':'−'}${Math.abs(z).toFixed(1)}`:'—';
const dirTxt=(d,u,dn,f)=>d===1?u:d===-1?dn:f;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- 畫面 ----------
const dot=s=>`<i class="fdot ${s>0?'up':s<0?'down':'flat'}" aria-hidden="true"></i>`;
const lean=(r)=>!r.ok?'<span class="muted">—</span>':`${dot(r.score)}${r.score>0?'偏多':r.score<0?'偏空':'中性'}`;
const checkItem=(text,state)=>`<li class="fcheck ${state}"><i aria-hidden="true"></i><span>${esc(text)}</span></li>`;

function sysCard(sys){
  if(!sys)return `<section class="card summary-card"><div class="card-head"><h2>跟你的系統對照</h2></div><p class="detail">4H K 棒不足 260 根，無法計算 HSO／LRC 目前狀態。</p></section>`;
  const h=sys.hso,l=sys.lrc;
  const zoneTxt={1:'綠區',0:'黃區',[-1]:'紅區'}[h.zone]??'—';
  const hTxt=h.inPos?`持有多單（停損 ${fmtPrice(h.stop)}）`:h.waitTxt;
  const lTxt=l.pos===1?`持有多單（停損 ${fmtPrice(l.stop)}）`:l.pos===-1?`持有空單（停損 ${fmtPrice(l.stop)}）`:l.pending===1?'下一根做多':l.pending===-1?'下一根做空':'空手';
  return `<section class="card summary-card"><div class="card-head"><h2>跟你的系統對照</h2><span class="right">Binance 現貨 4H · ${esc(sys.date)} 收盤</span></div>
  <div class="strat-grid"><div><small>HSO 區間</small><strong>${zoneTxt}</strong></div><div><small>HSO 狀態</small><strong>${esc(hTxt)}</strong></div><div><small>LRC 狀態</small><strong>${esc(lTxt)}</strong></div><div><small>LRC 中軌</small><strong>${fmtPrice(l.mid)}</strong></div></div>
  <p class="detail">進出場以 HSO／LRC 的規則為準；這頁的籌碼判讀只當背景參考，不改變已凍結的規則。資料源和「個股總覽」不同（這裡是 Binance，總覽是行情 Worker），狀態偶爾會差一根。</p></section>`;
}

/** ctx：{mount, symbol, tf, force, demo, plots} */
export async function renderFlow(ctx){
  const {mount,symbol,tf,force,demo,plots}=ctx;
  const tfSel=`<div class="field"><label for="flowTf">週期</label><select id="flowTf">${Object.entries(FLOW_TF).map(([v,c])=>`<option value="${v}" ${v===tf?'selected':''}>${c.label}</option>`).join('')}</select></div>`;
  const controls=extra=>`<section class="controls card compact-controls">${tfSel}<button class="small-btn" data-action="flowRefresh">重新讀取</button>${extra||''}</section>`;
  const pair=toBinance(symbol);
  if(demo||!pair)plots([]);
  if(demo){mount.innerHTML=controls()+`<section class="card empty"><h2>示範模式不支援籌碼判讀</h2><p>這頁需要 Binance 的即時公開資料，目前選的是示範數據。</p><div class="action-row"><button type="button" class="primary-btn" data-action="liveMode">切回公開行情</button></div></section>`;return;}
  if(!pair){mount.innerHTML=controls()+`<section class="card empty"><h2>要看哪個幣的籌碼？</h2><p>這頁看的是誰在買、誰在賣，資料來自 Binance，所以只支援加密貨幣。</p><div class="action-row pick-row">${[['BTC-USD','比特幣'],['ETH-USD','以太幣'],['SOL-USD','Solana']].map(([c,t])=>`<button type="button" class="small-btn" data-action="pickSymbol" data-code="${c}"><b>${t}</b><small>${c}</small></button>`).join('')}</div></section>`;return;}
  mount.innerHTML=controls()+`<div class="card empty"><h2>讀取 Binance ${esc(pair)}…</h2><p>K 線、持倉量、資金費率、訂單簿一起讀取，約需幾秒。</p></div>`;
  const data=await loadFlow(pair,tf,force);
  if(!data.raw.spot&&!data.raw.fut)throw Error(`Binance ${pair} 讀取失敗：${data.errors.spot||data.errors.fut}。可能是網路擋下 Binance，或這個幣在 Binance 沒有 USDT 交易對。`);
  const A=analyzeFlow(data.raw,tf);
  const failed=Object.entries(data.errors).map(([k,v])=>({spot:'現貨 K 線',fut:'永續 K 線',oi:'持倉量',fundHist:'資金費率歷史',prem:'目前資金費率',depth:'訂單簿',spot4h:'4H K 線'}[k]+'：'+v));
  const cfg=A.cfg,rg=A.rg,sc=A.sc;
  const tone=A.bias.key;
  const levels=[['現價',fmtPrice(A.live.close)],['區間上緣',fmtPrice(rg.hi)],['區間中段',fmtPrice(rg.mid)],['區間下緣',fmtPrice(rg.lo)],
    [rg.zone==='nearBottom'||rg.zone==='breakDown'?'下方支撐（3 倍區間）':'上方壓力（3 倍區間）',fmtPrice(rg.zone==='nearBottom'||rg.zone==='breakDown'?rg.farLo:rg.farHi)],
    ['區間位置',`${Math.round(Math.max(0,Math.min(1,rg.pos))*100)}%`]];

  const scHTML=sc.side==='middle'?`<section class="card summary-card"><div class="card-head"><h2>怎麼判斷接下來</h2></div><p class="detail">價格在區間中段（${Math.round(rg.pos*100)}%），要等靠近上緣 ${fmtPrice(rg.hi)} 或下緣 ${fmtPrice(rg.lo)} 才有突破／假突破可以判斷。</p></section>`:
   `<div class="two-col">
    <section class="card summary-card fscen ${sc.confirmed?'on':''}"><div class="card-head"><h2>${sc.confirmTitle}</h2><span class="vtag ${sc.confirmed?'good':''}">${sc.confirm.filter(c=>c.ok).length} / ${sc.confirm.length} 成立</span></div>
     <ul class="fchecks">${sc.confirm.map(c=>checkItem(c.text,c.ok?'ok':'no')).join('')}</ul>
     <p class="detail">三項都成立才算確認。${sc.nextLevel?`下一個${sc.side==='top'?'壓力':'支撐'}約在 ${fmtPrice(sc.nextLevel)}。`:''}</p></section>
    <section class="card summary-card fscen warn ${sc.warned?'on':''}"><div class="card-head"><h2>${sc.warnTitle}</h2><span class="vtag ${sc.warned?'bad':''}">${sc.warn.filter(c=>c.hit).length} 項出現</span></div>
     <ul class="fchecks">${sc.warn.map(c=>checkItem(c.text,c.hit?'hit':'no')).join('')}</ul>
     <p class="detail">任一項出現就提高警覺；失敗時通常${esc(sc.failText)}。</p></section></div>`;

  mount.innerHTML=controls(`<span class="fsrc">Binance ${esc(pair)} · 價格用${A.priceSrc} · ${esc(cfg.note)}</span>`)+
  (failed.length?`<div class="alert-band">部分資料讀取失敗，相關項目不計分：${esc(failed.join('；'))}</div>`:'')+
  `<section class="card strat-card ${tone}"><div class="strat-head"><div><span class="strat-over">籌碼判讀 · ${cfg.label} · ${esc(A.lastBar.date)} 收盤</span><h2>${A.bias.text}｜${esc(A.where)}</h2></div><span class="vtag" title="規則沒有經過回測驗證">未驗證</span></div>
   <p class="fsum">${esc(A.summary)}</p>
   <div class="strat-grid">${levels.map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div></section>
  <section class="table-card card"><div class="card-head"><h2>指標怎麼說</h2><span class="right">多空分數 ${A.score>0?'+':''}${A.score}（≥ +2 偏多、≤ −2 偏空）</span></div><div class="table-scroller"><table class="table ftable"><thead><tr><th>指標</th><th>現況</th><th>解讀</th><th>傾向</th></tr></thead><tbody>
   ${A.rows.map(r=>`<tr><td class="strong">${esc(r.name)}</td><td>${esc(r.value)}</td><td class="fread">${esc(r.read)}</td><td>${lean(r)}</td></tr>`).join('')}
  </tbody></table></div></section>
  ${scHTML}
  ${sysCard(A.sys)}
  <section class="chart-card card"><div class="card-head"><h2>價格與區間</h2><span class="right">${cfg.label} · ${A.priceSrc}</span></div><div class="chart-wrap large"><canvas id="flow-price" role="img" aria-label="價格與區間"></canvas></div></section>
  <div class="two-col">
   <section class="chart-card card"><div class="card-head"><h2>現貨 CVD</h2><span class="right">主動買 − 主動賣（累積）</span></div><div class="chart-wrap small"><canvas id="flow-spot" role="img" aria-label="現貨 CVD"></canvas></div></section>
   <section class="chart-card card"><div class="card-head"><h2>期貨 CVD</h2><span class="right">永續合約</span></div><div class="chart-wrap small"><canvas id="flow-fut" role="img" aria-label="期貨 CVD"></canvas></div></section>
   <section class="chart-card card"><div class="card-head"><h2>持倉量</h2><span class="right">${esc(pair.replace('USDT',''))} 顆數 · 最近 30 天</span></div><div class="chart-wrap small"><canvas id="flow-oi" role="img" aria-label="持倉量"></canvas></div></section>
   <section class="chart-card card"><div class="card-head"><h2>資金費率</h2><span class="right">每 8 小時 · %</span></div><div class="chart-wrap small"><canvas id="flow-fund" role="img" aria-label="資金費率"></canvas></div></section>
  </div>
  <section class="card summary-card"><div class="card-head"><h2>判讀規則</h2></div>
   <ul class="frules">
    <li>區間：前 ${cfg.range} 根已收盤 K 棒的最高、最低；位置 ≥ 80% 算上緣、≤ 20% 算下緣，收盤超出才算突破。</li>
    <li>CVD：每根 2 × 主動買入量 − 總量的累積。最近 ${cfg.k} 根的變化 ÷（單根變化標準差 × √${cfg.k}）超過 ±0.5 才算上升／下降。</li>
    <li>持倉量 × 價格：${cfg.k} 根內持倉量變化超過 ±1%、價格變化超過 0.5 × ATR(14) 才算增減漲跌。</li>
    <li>資金費率：≥ 0.02% 偏熱、≥ 0.05% 過熱（扣 1 分），≤ −0.02% 為空方擁擠。</li>
    <li>買賣掛單差：永續合約訂單簿中間價 ±1% 內，(買 − 賣) ÷ (買 + 賣) 超過 ±10%；這是讀取當下的快照，變化很快。</li>
    <li>多空分數＝現貨 CVD＋期貨 CVD＋持倉量×價格＋資金費率＋掛單差；讀取失敗的項目不計分。</li>
   </ul>
   <p class="detail">資料只來自 Binance，和 CoinGlass 的多交易所彙總數字不同。規則沒有經過回測驗證（Binance 持倉量歷史只有 30 天），只當判讀輔助，不是交易訊號，也不是投資建議。</p></section>`;

  const view=Math.min(cfg.view,A.bars.length),b=A.bars.slice(-view);
  const lbl=b.map(x=>x.date),flat=v=>b.map(()=>v);
  const tail=(bars,cvd)=>{const m=Math.min(view,bars.length);return [bars.slice(-m).map(x=>x.date),cvd.slice(-m)];};
  const list=[['flow-price',lbl,[{label:'收盤',data:b.map(x=>x.close),color:'#5b9dff'},{label:'區間上緣',data:flat(rg.hi),color:'#3fb68b'},{label:'中段',data:flat(rg.mid),color:'#8b949e'},{label:'區間下緣',data:flat(rg.lo),color:'#e5625e'}]]];
  if(A.spotCvd){const [d,v]=tail(A.spotBars,A.spotCvd);list.push(['flow-spot',d,[{label:'現貨 CVD',data:v,color:'#3fb68b'}]]);}
  if(A.futCvd){const [d,v]=tail(A.futBars,A.futCvd);list.push(['flow-fut',d,[{label:'期貨 CVD',data:v,color:'#a78bfa'}]]);}
  if(A.oi.length)list.push(['flow-oi',A.oi.map(x=>tpeDate(x.time)),[{label:'持倉量',data:A.oi.map(x=>x.value),color:'#e0a73a'}]]);
  if(A.fundHist.length)list.push(['flow-fund',A.fundHist.map(x=>tpeDate(x.time)),[{label:'資金費率',data:A.fundHist.map(x=>x.rate*100),color:'#38bdd1'}],{suffix:'%',dec:4}]);
  plots(list);
  return A;
}
