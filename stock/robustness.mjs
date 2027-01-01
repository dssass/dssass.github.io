/**
 * 穩健性補充分析（2026-10-15）：只分析既有規則產生的交易，不改 LRC／HSO／SMC 原規則。
 *  1. tail          極端獲利依賴度：去掉最大 k 筆後的期望值、轉負所需筆數
 *  2. yearly／rolling12／clusterCI  年度與滾動 12 個月期望值；以「出場月份」為群的重抽樣信賴區間
 *  3. portfolio／simulateEquity     多標的同時持倉、同時停損、最差日／週／月、相關性；固定 1% 風險的組合淨值
 *  4. perCoinPeriod 分幣種 × 分時期期望值
 *  5. smcSeries／simSMC／riskBuckets SMC 停損與出場規則診斷（獨立變體，不取代原規則）
 */
import {analyze,confluenceAt,decide} from './pa.mjs?v=7.10';
import {atr as pineAtr} from './strategies.mjs?v=7.10';

const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const r3=v=>v==null||!Number.isFinite(v)?null:Math.round(v*1000)/1000;
const monthIdx=t=>{const d=new Date(t*1000);return d.getUTCFullYear()*12+d.getUTCMonth();};
const monthLabel=m=>`${Math.floor(m/12)}-${String(m%12+1).padStart(2,'0')}`;
const dayIdx=t=>Math.floor(t/86400);
const exitT=t=>t.outAt??t.exitTime;
function rng(seed){let x=(seed>>>0)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}

// ---------- 1. 極端獲利依賴 ----------
export function tail(R){
  const n=R.length;if(!n)return {n:0};
  const s=[...R].sort((a,b)=>b-a),total=s.reduce((a,v)=>a+v,0);
  let cum=0;const pre=[0];for(const v of s){cum+=v;pre.push(cum);}
  const evDrop=k=>k>=n?null:(total-pre[k])/(n-k);
  const pk=p=>Math.max(1,Math.ceil(n*p));
  let breakEven=n;for(let k=0;k<=n;k++){if(total-pre[k]<=0){breakEven=k;break;}}
  const sorted=[...R].sort((a,b)=>a-b),median=n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2;
  return {n,ev:r3(total/n),median:r3(median),maxR:r3(s[0]),drop1:r3(evDrop(1)),drop3:r3(evDrop(3)),drop5:r3(evDrop(5)),
    k1p:pk(0.01),drop1p:r3(evDrop(pk(0.01))),k5p:pk(0.05),drop5p:r3(evDrop(pk(0.05))),
    top10Share:total>0?r3(pre[pk(0.1)]/total):null,breakEven,breakEvenPct:r3(breakEven/n)};
}

// ---------- 2. 時間穩定性 ----------
export function yearly(trades){
  const g=new Map();
  for(const t of trades){const y=new Date(t.entryTime*1000).getUTCFullYear();if(!g.has(y))g.set(y,[]);g.get(y).push(t.R);}
  return [...g].sort((a,b)=>a[0]-b[0]).map(([y,R])=>({y,n:R.length,ev:r3(mean(R)),win:r3(R.filter(v=>v>0).length/R.length)}));
}
/** 滾動 12 個月（以出場月份計）：每個月底往回 12 個月內出場交易的期望值。 */
export function rolling12(trades,m0,m1){
  const sum=new Map(),cnt=new Map();
  for(const t of trades){const m=monthIdx(exitT(t));sum.set(m,(sum.get(m)||0)+t.R);cnt.set(m,(cnt.get(m)||0)+1);}
  const out={start:monthLabel(m0+11),ev:[],n:[]};
  for(let m=m0+11;m<=m1;m++){let s=0,c=0;for(let k=m-11;k<=m;k++){s+=sum.get(k)||0;c+=cnt.get(k)||0;}out.ev.push(c>=10?r3(s/c):null);out.n.push(c);}
  return out;
}
/** 以出場月份為群的重抽樣信賴區間：同一個月的交易（不分標的）一起抽，保留同時期的相關性。 */
export function clusterCI(trades,B=2000,seed=19){
  const n=trades.length;if(n<10)return null;
  const g=new Map();for(const t of trades){const m=monthIdx(exitT(t));const x=g.get(m)||{s:0,c:0};x.s+=t.R;x.c+=1;g.set(m,x);}
  const G=[...g.values()],k=G.length,r=rng(seed),means=new Float64Array(B);
  for(let b=0;b<B;b++){let s=0,c=0;for(let j=0;j<k;j++){const x=G[(r()*k)|0];s+=x.s;c+=x.c;}means[b]=c?s/c:0;}
  means.sort();
  const R=trades.map(t=>t.R),m=mean(R),sd=Math.sqrt(R.reduce((a,v)=>a+(v-m)**2,0)/(n-1)),seIid=sd/Math.sqrt(n);
  const mb=mean([...means]),seCl=Math.sqrt([...means].reduce((a,v)=>a+(v-mb)**2,0)/(B-1));
  const deff=(seCl/seIid)**2;
  return {months:k,lo:r3(means[Math.floor(B*0.025)]),hi:r3(means[Math.floor(B*0.975)]),iidLo:r3(m-1.96*seIid),iidHi:r3(m+1.96*seIid),deff:r3(deff),nEff:Math.round(n/Math.max(deff,1e-9)),t:r3(m/seCl)};
}

// ---------- 3. 組合層級 ----------
/** items：[{coin, bars, trades, entryAtClose}]；補上 inAt／outAt（Unix 秒）。 */
export function stamp(items){
  const out=[];
  for(const it of items){
    const step=it.bars[1].time-it.bars[0].time;
    for(const t of it.trades){
      const inAt=it.entryAtClose?it.bars[t.entryI].time+step:it.bars[t.entryI].time;
      out.push({...t,coin:it.coin,inAt,outAt:it.bars[t.exitI].time+step});
    }
  }
  return out;
}
export function portfolio(st){
  const ev=[];for(const t of st){ev.push([t.inAt,1,t.side]);ev.push([t.outAt,-1,t.side]);}
  ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let open=0,L=0,S=0,last=ev.length?ev[0][0]:0,maxOpen=0,maxSame=0;const hist=new Map();let span=0;
  for(const [t,d,side] of ev){
    const dt=t-last;if(dt>0){hist.set(open,(hist.get(open)||0)+dt);span+=dt;}last=t;
    open+=d;if(side===1)L+=d;else S+=d;maxOpen=Math.max(maxOpen,open);maxSame=Math.max(maxSame,L,S);
  }
  const frac=k=>{let s=0;for(const [o,dt] of hist)if(o>=k)s+=dt;return span?s/span:0;};
  const avgOpen=span?[...hist].reduce((a,[o,dt])=>a+o*dt,0)/span:0;
  // 同一根 K 棒同時停損
  const stopsAt=new Map();for(const t of st)if(t.reason==='停損'){stopsAt.set(t.outAt,(stopsAt.get(t.outAt)||0)+1);}
  const sv=[...stopsAt.values()];
  // 出場日／週／月合計 R
  const byDay=new Map();for(const t of st){const d=dayIdx(t.outAt);byDay.set(d,(byDay.get(d)||0)+t.R);}
  const days=[...byDay.keys()].sort((a,b)=>a-b);let worstDay=0,worstDayAt=null;
  for(const d of days){if(byDay.get(d)<worstDay){worstDay=byDay.get(d);worstDayAt=d;}}
  let worstWeek=0,worstWeekAt=null;
  for(const d of days){let s=0;for(let k=d-6;k<=d;k++)s+=byDay.get(k)||0;if(s<worstWeek){worstWeek=s;worstWeekAt=d;}}
  const byMonth=new Map();for(const t of st){const m=monthIdx(t.outAt);byMonth.set(m,(byMonth.get(m)||0)+t.R);}
  let worstMonth=0,worstMonthAt=null;for(const [m,s] of byMonth)if(s<worstMonth){worstMonth=s;worstMonthAt=m;}
  // 各標的每月 R 的平均兩兩相關
  const coins=[...new Set(st.map(t=>t.coin))],ms=[...byMonth.keys()].sort((a,b)=>a-b);
  const mat=coins.map(c=>{const m=new Map();for(const t of st)if(t.coin===c){const k=monthIdx(t.outAt);m.set(k,(m.get(k)||0)+t.R);}return ms.map(k=>m.get(k)||0);});
  const corr=(x,y)=>{const a=mean(x),b=mean(y);let s=0,p=0,q=0;for(let i=0;i<x.length;i++){s+=(x[i]-a)*(y[i]-b);p+=(x[i]-a)**2;q+=(y[i]-b)**2;}return p&&q?s/Math.sqrt(p*q):null;};
  const cs=[];for(let i=0;i<coins.length;i++)for(let j=i+1;j<coins.length;j++){const c=corr(mat[i],mat[j]);if(c!=null)cs.push(c);}
  const iso=d=>d==null?null:new Date(d*86400000).toISOString().slice(0,10);
  return {maxOpen,maxSame,avgOpen:r3(avgOpen),ge3:r3(frac(3)),ge5:r3(frac(5)),
    stopBars:sv.length,maxStopsSameBar:sv.length?Math.max(...sv):0,barsWith3Stops:sv.filter(v=>v>=3).length,
    worstDay:r3(worstDay),worstDayAt:iso(worstDayAt),worstWeek:r3(worstWeek),worstWeekAt:iso(worstWeekAt),worstMonth:r3(worstMonth),worstMonthAt:worstMonthAt==null?null:monthLabel(worstMonthAt),
    avgPairCorr:r3(mean(cs))};
}
/**
 * 固定比例風險的組合淨值：每筆進場時用當下淨值的 risk 作為 1R；cap＝同時開倉的總風險上限（null＝不設）。
 * 只以「出場時實現」計算淨值，未逐根計入浮動損益，所以實際回撤會更大。超過上限的新訊號直接略過。
 */
export function simulateEquity(st,{risk=0.01,cap=null}={}){
  const ev=[];st.forEach((t,i)=>{ev.push([t.inAt,1,i]);ev.push([t.outAt,0,i]);});
  ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let eq=1,peak=1,maxDD=0,openRisk=0,maxOpenRisk=0,taken=0,skipped=0,worstTrade=0;const amt=new Map();
  const byMonth=new Map(),monthStart=new Map();
  for(const [t,kind,i] of ev){
    const m=monthIdx(t);if(!monthStart.has(m))monthStart.set(m,eq);
    if(kind===1){
      if(cap!=null&&openRisk+risk>cap+1e-12){skipped++;continue;}
      amt.set(i,risk*eq);openRisk+=risk;maxOpenRisk=Math.max(maxOpenRisk,openRisk);taken++;
    }else if(amt.has(i)){
      const pnl=st[i].R*amt.get(i);worstTrade=Math.min(worstTrade,pnl/eq);eq+=pnl;openRisk-=risk;amt.delete(i);
      peak=Math.max(peak,eq);maxDD=Math.max(maxDD,1-eq/peak);byMonth.set(m,eq);
    }
  }
  let worstMonth=0;for(const [m,e] of byMonth){const s=monthStart.get(m);if(s)worstMonth=Math.min(worstMonth,e/s-1);}
  const t0=Math.min(...st.map(t=>t.inAt)),t1=Math.max(...st.map(t=>t.outAt)),yrs=(t1-t0)/(365.25*86400);
  return {risk,cap,taken,skipped,final:r3(eq),cagr:r3(eq>0?eq**(1/yrs)-1:-1),maxDD:r3(maxDD),worstMonth:r3(worstMonth),maxOpenRisk:r3(maxOpenRisk),worstTrade:r3(worstTrade)};
}

// ---------- 4. 分幣種 × 分時期 ----------
export function perCoinPeriod(trades,periods){
  const o={};for(const [k,lo,hi] of periods){const R=trades.filter(t=>t.entryTime>=lo&&t.entryTime<hi).map(t=>t.R);o[k]={n:R.length,ev:r3(mean(R))};}return o;
}

// ---------- 5. SMC 診斷 ----------
/** 預先算好每根 K 棒收盤時的共振判斷與兩側參考停損（只用當下資料）。 */
export function smcSeries(rows,{swing=5,recent=10}={}){
  const A=analyze(rows,{swing,recent}),{bars,n}=A,start=Math.max(60,swing*4);
  const d=new Int8Array(n),ls=new Float64Array(n).fill(NaN),ss=new Float64Array(n).fill(NaN);
  for(let i=start;i<n;i++){const ck=confluenceAt(A,i,recent),a=decide(ck).action;d[i]=a==='long'?1:a==='short'?-1:0;ls[i]=ck.long.stop??NaN;ss[i]=ck.short.stop??NaN;}
  return {bars,atr:A.atr,start,n,d,ls,ss};
}
/**
 * 依同一組訊號模擬不同停損／出場規則。
 *  stop：'struct'＝原規則（前低／前高外 0.1 ATR）；'atr2'＝進場價 ∓ 2 × ATR(14)（與 LRC 相同的尺）
 *  horizon：持有滿幾根強制出場（null＝不設時間出場）；fee：單邊手續費
 *  進場資格一律沿用原規則（結構停損在正確一側且 ≥ 0.25 ATR），讓各變體比較的是同一批訊號。
 */
export function simSMC(S,{stop='struct',horizon=10,fee=0.0005,minRiskAtr=0.25}={}){
  const {bars,atr:at,start,n,d,ls,ss}=S;
  let prev=0,pos=0,entry=0,sl=0,risk=0,entryI=-1,pend=null;const trades=[];
  for(let i=start;i<n;i++){
    const b=bars[i];
    if(pend){
      const e=b.open,r0=(e-pend.stop)*pend.dir,a=at[i-1];
      if(r0>0&&r0>=minRiskAtr*(a||Infinity)){
        pos=pend.dir;entry=e;entryI=i;
        if(stop==='atr2'){risk=2*a;sl=e-pos*risk;}else{sl=pend.stop;risk=r0;}
      }
      pend=null;
    }
    const di=d[i];
    if(pos){
      let px=null,reason='';
      if(pos===1&&b.low<=sl){px=Math.min(sl,b.open);reason='停損';}
      else if(pos===-1&&b.high>=sl){px=Math.max(sl,b.open);reason='停損';}
      else if((pos===1&&di===-1&&prev!==-1)||(pos===-1&&di===1&&prev!==1)){px=b.close;reason='反向訊號';}
      else if(horizon!=null&&i-entryI>=horizon-1){px=b.close;reason='時間出場';}
      if(px!==null){
        trades.push({side:pos,entryI,exitI:i,entry,exit:px,risk,R:(pos*(px-entry)-fee*(entry+px))/risk,reason,riskAtr:risk/(at[entryI-1]||NaN),feeR:fee*(entry+px)/risk,hold:i-entryI+1,entryTime:bars[entryI].time,exitTime:b.time});
        pos=0;
      }
    }
    if(!pos&&di!==0&&di!==prev){const s=di===1?ls[i]:ss[i];if(Number.isFinite(s))pend={dir:di,stop:s};}
    prev=di;
  }
  return trades;
}
export function variantStats(trades){
  const R=trades.map(t=>t.R),n=R.length;if(!n)return {n:0};
  const w=R.filter(v=>v>0),l=R.filter(v=>v<=0),reasons={};for(const t of trades)reasons[t.reason]=(reasons[t.reason]||0)+1;
  const m=mean(R),sd=Math.sqrt(R.reduce((a,v)=>a+(v-m)**2,0)/(n-1));
  return {n,ev:r3(m),lo:r3(m-1.96*sd/Math.sqrt(n)),hi:r3(m+1.96*sd/Math.sqrt(n)),win:r3(w.length/n),avgWin:r3(mean(w)),avgLoss:r3(mean(l)),
    stopRate:r3((reasons['停損']||0)/n),hold:r3(mean(trades.map(t=>t.hold))),riskAtr:r3(mean(trades.map(t=>t.riskAtr).filter(Number.isFinite))),
    feeR:r3(mean(trades.map(t=>t.feeR))),gross:r3(m+mean(trades.map(t=>t.feeR))),reasons};
}
/** 原規則交易依「停損距離／ATR」分組。 */
export function riskBuckets(trades){
  const B=[['< 0.5 ATR',0,0.5],['0.5–1 ATR',0.5,1],['1–2 ATR',1,2],['≥ 2 ATR',2,Infinity]];
  return B.map(([label,lo,hi])=>{const T=trades.filter(t=>t.riskAtr>=lo&&t.riskAtr<hi);const s=variantStats(T);return {label,n:s.n,ev:s.ev,win:s.win,stopRate:s.stopRate,feeR:s.feeR,gross:s.gross};});
}
export {monthIdx,monthLabel,pineAtr};
