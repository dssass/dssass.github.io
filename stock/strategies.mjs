/**
 * 使用者的兩套策略（由 Pine v6 腳本逐行移植，規則與參數不得更改）
 *  - LRC 通道突破 多空：linreg(close,50) ± 2σ，收盤穿越上軌做多／跌破下軌做空，下一根開盤進場
 *  - HSO 精簡版（Hades × Swing）：2026/10/08 定案凍結，只做多，一區一單，擺動停損
 * 與 TradingView 的差異：未計 HSO 的 2 tick 滑價；資料源為 Yahoo 等免費行情。
 */
export const FEE=0.0005;
export const HSO_SPLIT=Date.parse('2026-10-08T00:00:00+08:00')/1000;   // 規則定案日
export const HSO_START=Date.parse('2022-01-01T00:00:00Z')/1000;

// ---------- Pine 內建函數 ----------
const isNum=v=>v!==null&&v!==undefined&&Number.isFinite(v);
export function sma(a,n){const o=Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n;}return o;}
export function wma(a,n){const o=Array(a.length).fill(null),d=n*(n+1)/2;for(let i=n-1;i<a.length;i++){let s=0;for(let k=0;k<n;k++)s+=a[i-k]*(n-k);o[i]=s/d;}return o;}
/** ta.ema：第一根以來源值起算（Pine 文件的 pine_ema 寫法）。 */
export function ema(a,n){const o=Array(a.length).fill(null),k=2/(n+1);let e=null;for(let i=0;i<a.length;i++){e=e===null?a[i]:k*a[i]+(1-k)*e;o[i]=e;}return o;}
/** ta.rma：前 n 根以 SMA 起算，之後遞迴。 */
export function rma(a,n){const o=Array(a.length).fill(null);let r=null,s=0;for(let i=0;i<a.length;i++){if(r===null){s+=a[i];if(i===n-1){r=s/n;o[i]=r;}}else{r=(r*(n-1)+a[i])/n;o[i]=r;}}return o;}
export function atr(bars,n=14){const tr=bars.map((b,i)=>i?Math.max(b.high-b.low,Math.abs(b.high-bars[i-1].close),Math.abs(b.low-bars[i-1].close)):b.high-b.low);return rma(tr,n);}
/** ta.linreg(src,len,0)：最小平方法直線在最新一根的值。 */
export function linreg(a,n){
  const o=Array(a.length).fill(null),xm=(n-1)/2;let sxx=0;for(let x=0;x<n;x++)sxx+=(x-xm)**2;
  for(let i=n-1;i<a.length;i++){let ym=0;for(let x=0;x<n;x++)ym+=a[i-n+1+x];ym/=n;let sxy=0;for(let x=0;x<n;x++)sxy+=(x-xm)*(a[i-n+1+x]-ym);const slope=sxy/sxx;o[i]=ym+slope*(n-1-xm);}
  return o;
}
/** ta.stdev：母體標準差。 */
export function stdev(a,n){const o=Array(a.length).fill(null);for(let i=n-1;i<a.length;i++){let m=0;for(let k=i-n+1;k<=i;k++)m+=a[k];m/=n;let v=0;for(let k=i-n+1;k<=i;k++)v+=(a[k]-m)**2;o[i]=Math.sqrt(v/n);}return o;}

// ---------- 統計 ----------
export function rStats(trades){
  const R=trades.map(t=>t.R),n=R.length;
  if(!n)return {n:0};
  const sum=R.reduce((a,v)=>a+v,0),m=sum/n;
  const sd=n>1?Math.sqrt(R.reduce((a,v)=>a+(v-m)**2,0)/(n-1)):null;
  let cum=0,pk=0,dd=0;for(const v of R){cum+=v;pk=Math.max(pk,cum);dd=Math.max(dd,pk-cum);}
  const wins=R.filter(v=>v>0),loss=R.filter(v=>v<=0);
  const gp=wins.reduce((a,v)=>a+v,0),gl=-loss.reduce((a,v)=>a+v,0);
  const sorted=[...R].sort((a,b)=>b-a);
  return {n,ev:m,win:wins.length/n,t:sd?m/(sd/Math.sqrt(n)):null,total:sum,maxDD:dd,noTop3:sorted.slice(3).reduce((a,v)=>a+v,0),pf:gl?gp/gl:null,avgWin:wins.length?gp/wins.length:null,avgLoss:loss.length?-gl/loss.length:null};
}
export const grade=ev=>!isNum(ev)?'—':ev>=0.3?'強':ev>0.1?'中':ev>0?'弱':'負期望（建議觀望）';

// ---------- LRC 通道突破 多空 ----------
export function runLRC(bars,{len=50,mult=2,atrLen=14,stopMult=2,fee=FEE,allowL=true,allowS=true}={}){
  const n=bars.length,close=bars.map(b=>b.close);
  const mid=linreg(close,len),dev=stdev(close,len);
  const upper=mid.map((m,i)=>isNum(m)?m+mult*dev[i]:null),lower=mid.map((m,i)=>isNum(m)?m-mult*dev[i]:null);
  const A=atr(bars,atrLen);
  let pos=0,pending=0,pendRisk=null,entry=null,stop=null,risk=null,entryI=-1;
  const trades=[],signals=[];
  for(let i=0;i<n;i++){
    const b=bars[i];
    const longSig=allowL&&i>0&&isNum(upper[i])&&isNum(upper[i-1])&&close[i]>upper[i]&&close[i-1]<=upper[i-1];
    const shortSig=allowS&&i>0&&isNum(lower[i])&&isNum(lower[i-1])&&close[i]<lower[i]&&close[i-1]>=lower[i-1];
    // 1) 執行上一根的進場訊號（本根開盤成交）
    if(pending!==0){pos=pending;entry=b.open;risk=pendRisk;stop=entry-pos*risk;pending=0;entryI=i;}
    // 2) 出場：停損 → 中軌 → 反向訊號
    let exitPx=null,reason='';
    if(pos===1&&isNum(stop)){
      if(b.low<=stop){exitPx=Math.min(stop,b.open);reason='停損';}
      else if(isNum(mid[i])&&close[i]<mid[i]){exitPx=close[i];reason='回到中軌';}
      else if(shortSig){exitPx=close[i];reason='反向訊號';}
    }else if(pos===-1&&isNum(stop)){
      if(b.high>=stop){exitPx=Math.max(stop,b.open);reason='停損';}
      else if(isNum(mid[i])&&close[i]>mid[i]){exitPx=close[i];reason='回到中軌';}
      else if(longSig){exitPx=close[i];reason='反向訊號';}
    }
    if(exitPx!==null){
      const R=(pos*(exitPx-entry)-fee*(entry+exitPx))/risk;
      trades.push({side:pos,entryI,exitI:i,entry,exit:exitPx,stop,risk,R,reason,entryTime:bars[entryI].time,date:bars[entryI].date,exitDate:b.date});
      pos=0;
    }
    // 3) 空手時接受新訊號（下一根開盤進場）
    if(pos===0&&(longSig||shortSig)&&isNum(A[i])){pending=longSig?1:-1;pendRisk=stopMult*A[i];signals.push({i,dir:pending,price:close[i]});}
  }
  const last=n-1;
  const openR=pos!==0?pos*(close[last]-entry)/risk:null;
  const long=rStats(trades.filter(t=>t.side===1)),short=rStats(trades.filter(t=>t.side===-1));
  const curEv=pos===1?long.ev:pos===-1?short.ev:pending===1?long.ev:pending===-1?short.ev:null;
  return {mid,upper,lower,atr:A,trades,signals,long,short,all:rStats(trades),
    state:{pos,pending,entry,stop,risk,openR,mid:mid[last],upper:upper[last],lower:lower[last],entryDate:pos?bars[entryI].date:null,grade:grade(curEv),curEv}};
}

// ---------- HSO 精簡版（Hades × Swing）----------
export function runHSO(bars,{trendLen=120,baseLen=200,ma1Len=41,ma2Len=72,dcLen=20,atrBuf=0.3,fee=FEE,tStart=HSO_START,tSplit=HSO_SPLIT}={}){
  const n=bars.length,close=bars.map(b=>b.close);
  const trendLine=wma(close,trendLen),baseLine=sma(close,baseLen),ma1=ema(close,ma1Len),ma2=ema(close,ma2Len),A=atr(bars,14);
  const zone=bars.map((_,i)=>{
    if(![trendLine[i],baseLine[i],ma1[i],ma2[i]].every(isNum))return 0;
    return trendLine[i]>baseLine[i]&&ma1[i]>ma2[i]?1:trendLine[i]<baseLine[i]&&ma1[i]<ma2[i]?-1:0;
  });
  // Donchian（前一根為止的 N 根）
  const dcHi=Array(n).fill(null),dcLo=Array(n).fill(null);
  for(let i=dcLen;i<n;i++){let h=-Infinity,l=Infinity;for(let k=i-dcLen;k<i;k++){h=Math.max(h,bars[k].high);l=Math.min(l,bars[k].low);}dcHi[i]=h;dcLo[i]=l;}
  let zzDir=1,extP=null,swHi=null,swLo=null;
  let inPos=false,entry=null,stop=null,stop0=null,entryI=-1,zoneUsed=false;
  const trades=[],swings=[];
  for(let i=0;i<n;i++){
    const b=bars[i];
    // 盤中：上一根收盤設定的停損單
    if(inPos&&b.low<=stop){
      const px=Math.min(stop,b.open);
      trades.push(makeHso(entry,px,stop0,entryI,i,'停損',bars,fee,tSplit));inPos=false;
    }
    // 收盤：擺動點
    let newSwLo=false;
    if(zzDir===1){
      if(extP===null||b.high>=extP)extP=b.high;
      if(dcLo[i]!==null&&b.low<dcLo[i]){swHi=extP;swings.push({i,type:'H',price:extP});zzDir=-1;extP=b.low;}
    }else{
      if(extP===null||b.low<=extP)extP=b.low;
      if(dcHi[i]!==null&&b.high>dcHi[i]){swLo=extP;newSwLo=true;swings.push({i,type:'L',price:extP});zzDir=1;extP=b.high;}
    }
    if(i>0&&zone[i]!==zone[i-1])zoneUsed=false;
    const posBefore=inPos;
    const t=b.time;
    const longCond=zone[i]===1&&!zoneUsed&&!inPos&&t>=tStart&&isNum(A[i]);
    if(longCond){
      const calc=(swLo===null||swLo>=close[i])?close[i]-2*A[i]:swLo-atrBuf*A[i];
      entry=close[i];stop=calc;stop0=calc;entryI=i;inPos=true;zoneUsed=true;
    }
    if(posBefore&&newSwLo)stop=Math.max(stop,swLo-atrBuf*A[i]);
    if(posBefore&&zone[i]!==1){trades.push(makeHso(entry,close[i],stop0,entryI,i,'離開綠區',bars,fee,tSplit));inPos=false;}
  }
  const last=n-1,z=zone[last];
  const all=rStats(trades),pre=rStats(trades.filter(t=>t.seg===0)),post=rStats(trades.filter(t=>t.seg===1));
  const waitTxt=inPos?'持有中，黃區或停損出場':z===0?'黃區：等趨勢成形':zoneUsed?'本區間已交易過，等下一個區間':z===-1?'紅區：只做多模式，不做空':'條件齊全';
  return {zone,trendLine,baseLine,ma1,ma2,trades,swings,all,pre,post,
    state:{inPos,entry,stop,entryDate:inPos?bars[entryI].date:null,zone:z,waitTxt,openR:inPos?(close[last]-entry)/Math.max(entry-stop0,entry*0.0001):null,swHi,swLo}};
}
function makeHso(entry,exit,stop0,entryI,exitI,reason,bars,fee,tSplit){
  const risk=Math.max(entry-stop0,entry*0.0001);   // 腳本：風險 % 最小 0.01%
  const R=((exit-entry)-fee*(entry+exit))/risk;
  return {side:1,entryI,exitI,entry,exit,stop:stop0,risk,R,reason,entryTime:bars[entryI].time,date:bars[entryI].date,exitDate:bars[exitI].date,seg:bars[entryI].time<tSplit?0:1};
}
/** 日線沒有 time 欄位時，以台北時間 00:00 補上（供 HSO 樣本起始／定案日分段）。 */
export function withTime(rows){return rows.map(r=>Number.isFinite(r.time)?r:{...r,time:Date.parse(r.date.slice(0,10)+'T00:00:00+08:00')/1000});}
