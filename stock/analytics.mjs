/** Alpha-Sim 6.2: browser-friendly, deterministic quantitative calculations. */
import {macd as macdCalc,smcSignal} from './pa.mjs?v=7.60';
export const YEAR = 252;
export const avg = a => a.length ? a.reduce((s,v)=>s+v,0)/a.length : NaN;
export function quantile(values, q) {
  const a = values.filter(Number.isFinite).slice().sort((a,b)=>a-b);
  if (!a.length) return NaN;
  const p=(a.length-1)*q, i=Math.floor(p), t=p-i;
  return a[i]*(1-t)+(a[Math.min(i+1,a.length-1)]*t);
}
export function std(a) {
  const b=a.filter(Number.isFinite), m=avg(b);
  return b.length>1 ? Math.sqrt(b.reduce((s,v)=>s+(v-m)**2,0)/(b.length-1)) : NaN;
}
export function pctChanges(prices) {
  return prices.map((v,i)=> i ? v/prices[i-1]-1 : 0);
}
export function movingAverage(prices, n) {
  const out=Array(prices.length).fill(null); let sum=0;
  for(let i=0;i<prices.length;i++){
    sum+=prices[i]; if(i>=n)sum-=prices[i-n];
    if(i>=n-1)out[i]=sum/n;
  } return out;
}
export function rsi(prices, n=14) {
  // Wilder's smoothing, seeded with the first n price changes.
  const out=Array(prices.length).fill(null); if(prices.length<=n)return out;
  let g=0,l=0;
  for(let i=1;i<=n;i++){ const d=prices[i]-prices[i-1];g+=Math.max(d,0);l+=Math.max(-d,0); }
  g/=n;l/=n;
  const val=()=>l===0?(g===0?50:100):100-100/(1+g/l);
  out[n]=val();
  for(let i=n+1;i<prices.length;i++){
    const d=prices[i]-prices[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;out[i]=val();
  }return out;
}
export function normalize(rows) {
  const m=new Map();
  for(const x of rows||[]){
    const d=String(x.date||'').slice(0,10), c=Number(x.close);
    if(!(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(c)&&c>0))continue;
    const r={date:d,close:c};
    // 有開高低量就一起保留（價格行為／SMC 頁面需要）
    const o=Number(x.open),h=Number(x.high),l=Number(x.low),v=Number(x.volume);
    if(x.open!=null&&x.high!=null&&x.low!=null&&o>0&&h>0&&l>0){r.open=o;r.high=Math.max(h,o,c);r.low=Math.min(l,o,c);}
    if(x.volume!=null&&x.volume!==''&&Number.isFinite(v)&&v>=0)r.volume=v;
    m.set(d,r);
  }
  return [...m.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function stats(prices, riskFree=.02, equity=null){
  const eq=equity||prices.map(x=>x/prices[0]);
  if(prices.length<3 || eq.length<3) return null;
  const ret=pctChanges(eq).slice(1), total=eq.at(-1)/eq[0]-1;
  const years=(eq.length-1)/YEAR,cagr=(eq.at(-1)/eq[0])**(1/years)-1;
  const volatility=std(ret)*Math.sqrt(YEAR),sharpe=volatility>0?(avg(ret)*YEAR-riskFree)/volatility:NaN;
  let peak=-Infinity,maxDD=0;
  const dd=eq.map(x=>{peak=Math.max(peak,x);const d=x/peak-1;maxDD=Math.min(maxDD,d);return d;});
  const var95=quantile(ret,.05), tail=ret.filter(v=>v<=var95);
  return {total,cagr,volatility,sharpe,maxDD,var95,es95:avg(tail),dd};
}
export function align(series){
  const valid=Object.entries(series).filter(([,r])=>r?.length>=65).map(([symbol,rows])=>[symbol,new Map(rows.map(x=>[x.date,x.close]))]);
  if(!valid.length)return {dates:[],symbols:[],values:[]};
  const dates=[...valid[0][1].keys()].filter(d=>valid.every(([,m])=>m.has(d))).sort();
  return {dates,symbols:valid.map(x=>x[0]),values:valid.map(([,m])=>dates.map(d=>m.get(d)))};
}
export function corr(x,y){const a=avg(x),b=avg(y);let uv=0,ux=0,uy=0;
  for(let i=0;i<x.length;i++){const dx=x[i]-a,dy=y[i]-b;uv+=dx*dy;ux+=dx*dx;uy+=dy*dy;}
  return ux&&uy?uv/Math.sqrt(ux*uy):NaN;
}
export function signals(prices, name, params={}, rows=null){
  const n=prices.length, pos=Array(n).fill(0);
  if(name==='buyhold')return pos.map(()=>1);
  if(name==='ma'){
    const f=Number(params.fast??20),s=Number(params.slow??60);
    if(!Number.isInteger(f)||!Number.isInteger(s)||f<2||s<=f)throw Error('短均線必須至少 2 天，且小於長均線');
    const ma1=movingAverage(prices,f),ma2=movingAverage(prices,s);
    return pos.map((_,i)=>ma2[i]!==null&&ma1[i]>ma2[i]?1:0);
  }
  if(name==='rsi'){
    const entry=Number(params.entry??30),exit=Number(params.exit??55);
    if(!(entry>=0&&entry<exit&&exit<=100))throw Error('RSI 進場值需低於出場值');
    const r=rsi(prices);let holding=false;
    return pos.map((_,i)=>{if(r[i]!==null){if(!holding&&r[i]<=entry)holding=true;else if(holding&&r[i]>=exit)holding=false;}return holding?1:0;});
  }
  if(name==='channel'){
    const len=Number(params.lookback??40);if(!Number.isInteger(len)||len<2)throw Error('通道長度至少 2 天');
    let holding=false;
    return pos.map((_,i)=>{
      if(i>=len){const w=prices.slice(i-len,i);if(prices[i]>Math.max(...w))holding=true;else if(prices[i]<Math.min(...w))holding=false;}
      return holding?1:0;
    });
  }
  if(name==='macd'){
    const m=macdCalc(prices,12,26,9);
    return pos.map((_,i)=>m.dif[i]!==null&&m.dea[i]!==null&&m.dif[i]>m.dea[i]?1:0);
  }
  if(name==='smc'){
    const sw=Number(params.swing??5);if(!Number.isInteger(sw)||sw<2||sw>20)throw Error('結構靈敏度需為 2–20 的整數');
    return smcSignal(rows||prices.map((close,i)=>({date:String(i),close})),sw);
  }
  throw Error('不支援策略');
}
export function backtest(rows,name,params={},bps=10,riskFree=.02){
  const prices=rows.map(x=>x.close); if(prices.length<65)throw Error('至少需要 65 個交易日');
  if(!(bps>=0&&bps<=500))throw Error('成本範圍為 0–500 bps');
  const signal=signals(prices,name,params,rows), pos=prices.map((_,i)=>i>=2?signal[i-2]:0);
  const bh=prices.map((_,i)=>i>=2?1:0);const gross=pctChanges(prices);
  const nav=[1],hold=[1],ret=[0],holdret=[0],deals=[];
  let entry=null,turnover=0;
  for(let i=1;i<prices.length;i++){
    const change=Math.abs(pos[i]-pos[i-1]);turnover+=change;
    const a=(1+pos[i]*gross[i])*(1-change*bps/10000)-1;
    const h=(1+bh[i]*gross[i])*(1-Math.abs(bh[i]-bh[i-1])*bps/10000)-1;
    nav.push(nav.at(-1)*(1+a));hold.push(hold.at(-1)*(1+h));ret.push(a);holdret.push(h);
    if(pos[i]===1&&pos[i-1]===0)entry={date:rows[i-1].date,price:prices[i-1]};
    if(pos[i]===0&&pos[i-1]===1&&entry){const exit={date:rows[i-1].date,price:prices[i-1]};deals.push({...entry,exitDate:exit.date,exitPrice:exit.price,return:(exit.price/entry.price)*(1-bps/10000)**2-1});entry=null;}
  }
  return {nav,hold,ret,pos,deals,turnover,exposure:avg(pos),strategyStats:stats(prices,riskFree,nav),holdStats:stats(prices,riskFree,hold)};
}
export function portfolio(aligned,rawWeights,mode='hold',bps=0){
  const {dates,values,symbols}=aligned;if(dates.length<3||!symbols.length)throw Error('股票資料不足');
  const weights=rawWeights.map(Number);if(weights.length!==symbols.length||weights.some(x=>!Number.isFinite(x)||x<0)||avg(weights)<=0)throw Error('持股權重無效');
  if(bps<0||bps>500)throw Error('交易成本無效');
  const w=weights.map(x=>x/weights.reduce((s,v)=>s+v,0));
  let qty=w.map((x,i)=>x/values[i][0]);const nav=[],actual=[];
  for(let i=0;i<dates.length;i++){
    const value=qty.map((q,j)=>q*values[j][i]);let total=value.reduce((s,v)=>s+v,0);
    if(mode==='monthly'&&i<dates.length-1&&dates[i].slice(0,7)!==dates[i+1].slice(0,7)){
      const turnover=value.reduce((s,v,j)=>s+Math.abs(total*w[j]-v),0);
      total-=turnover*bps/10000;
      qty=w.map((p,j)=>total*p/values[j][i]);
    }
    nav.push(total);actual.push(qty.map((q,j)=>q*values[j][i]/total));
  }return {nav,actual,weights:w};
}
export function monteCarlo(spot,drift,vol,days,trials,seed=42){
  if(!(Number.isFinite(spot)&&spot>0&&Number.isFinite(drift)&&Number.isFinite(vol)&&vol>=0&&Number.isInteger(days)&&days>=1&&days<=1000&&Number.isInteger(trials)&&trials>=100&&trials<=10000&&Number.isSafeInteger(seed)))throw Error('模擬參數必須是有效數值；天數 1–1000、路徑 100–10000、波動率不得為負數');
  // Mulberry32 + Box-Muller, deterministic and fast in browsers.
  let x=seed|0;const random=()=>{x|=0;x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  let spare=null;const gaussian=()=>{if(spare!==null){const z=spare;spare=null;return z;}const radius=Math.sqrt(-2*Math.log(Math.max(random(),1e-12)));const ang=2*Math.PI*random();spare=radius*Math.sin(ang);return radius*Math.cos(ang);};
  const current=new Float64Array(trials).fill(spot),quantiles={p5:[spot],p50:[spot],p95:[spot]};
  const dayMu=drift/YEAR,daySig=vol/Math.sqrt(YEAR);
  for(let i=0;i<days;i++){
    for(let j=0;j<trials;j++)current[j]*=Math.exp(dayMu+daySig*gaussian());
    const s=Array.from(current).sort((a,b)=>a-b);
    for(const [q,key] of [[.05,'p5'],[.5,'p50'],[.95,'p95']])quantiles[key].push(s[Math.floor((trials-1)*q)]);
  }
  return {...quantiles,probLoss:Array.from(current).filter(x=>x<spot).length/trials,terminal:Array.from(current)};
}
export function demoSeries(symbol,n=620){
  // DEMONSTRATION ONLY: deterministic generated prices, NOT market data.
  let hash=2166136261;for(const ch of symbol)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
  let x=hash||1;const rand=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
  const today=new Date(),dates=[],date=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()));
  while(dates.length<n){if(date.getUTCDay()!==0&&date.getUTCDay()!==6)dates.push(date.toISOString().slice(0,10));date.setUTCDate(date.getUTCDate()-1);}
  dates.reverse();let p=80+(hash%280),rows=[];
  for(const day of dates){
    const o=p;p*=Math.exp((rand()-.50)*.043+.00022);
    const h=Math.max(o,p)*(1+rand()*.012),l=Math.min(o,p)*(1-rand()*.012);
    rows.push({date:day,open:+o.toFixed(3),high:+h.toFixed(3),low:+l.toFixed(3),close:+p.toFixed(3),volume:Math.round(1e6*(.55+rand()*(rand()<.05?4:1.1)))});
  }return rows;
}
/** 示範用日內 K 線（虛構），minutes = 15 或 60。 */
export function demoIntraday(symbol,minutes=60,n=600){
  let hash=2166136261;for(const ch of symbol+minutes)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
  let x=hash||1;const rand=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
  const step=minutes*60,end=Math.floor(Date.now()/1000/step)*step;let p=80+(hash%280);const rows=[];
  for(let k=n-1;k>=0;k--){
    const t=end-k*step,o=p;p*=Math.exp((rand()-.5)*.012*Math.sqrt(minutes/60));
    const h=Math.max(o,p)*(1+rand()*.004),l=Math.min(o,p)*(1-rand()*.004),d=new Date(t*1000);
    const label=d.toISOString().slice(0,10)+' '+d.toISOString().slice(11,16);
    rows.push({date:label,time:t,open:+o.toFixed(3),high:+h.toFixed(3),low:+l.toFixed(3),close:+p.toFixed(3),volume:Math.round(1e5*(.5+rand()*(rand()<.04?4:1.2)))});
  }
  return rows;
}
