/**
 * Alpha-Sim 價格行為模組：裸K、量價、SMC、斐波那契、諧波、MACD 背離。
 * 原則：所有「結構」只使用當下已確認的擺動點（樞紐點需右側 len 根 K 棒確認），
 * 因此每個事件都標記 confirm／i，回測時不會偷看未來。
 */

// ---------- 基礎 ----------
export function toBars(rows){
  let prev=null;
  const hasOHLC=rows.some(r=>Number.isFinite(r.open)&&Number.isFinite(r.high)&&Number.isFinite(r.low));
  const hasVolume=rows.some(r=>Number.isFinite(r.volume)&&r.volume>0);
  const bars=rows.map(r=>{
    const c=r.close;
    const o=Number.isFinite(r.open)?r.open:(prev??c);
    const h=Number.isFinite(r.high)?Math.max(r.high,o,c):Math.max(o,c);
    const l=Number.isFinite(r.low)?Math.min(r.low,o,c):Math.min(o,c);
    prev=c;
    return {date:r.date,time:r.time,open:o,high:h,low:l,close:c,volume:Number.isFinite(r.volume)?r.volume:null};
  });
  return {bars,hasOHLC,hasVolume};
}
/** 日內資料：以 time（Unix 秒）為鍵，保留完整日期時間標籤。 */
export function normalizeBars(rows){
  const m=new Map();
  for(const x of rows||[]){
    const c=Number(x.close),t=Number(x.time);
    if(!(Number.isFinite(c)&&c>0))continue;
    const key=Number.isFinite(t)?t:String(x.date||'');
    if(key==='')continue;
    const r={date:String(x.date||''),close:c};
    if(Number.isFinite(t))r.time=t;
    for(const k of ['open','high','low']){const v=Number(x[k]);if(x[k]!=null&&Number.isFinite(v)&&v>0)r[k]=v;}
    const v=Number(x.volume);if(x.volume!=null&&Number.isFinite(v)&&v>=0)r.volume=v;
    m.set(key,r);
  }
  return [...m.values()].sort((a,b)=>(a.time??0)-(b.time??0)||a.date.localeCompare(b.date));
}
/** 把 1 小時 K 合併成 N 小時 K（依 UTC 時間分桶，台股盤中時段會較不平均）。 */
export function aggregateBars(bars,hours=4){
  const out=[];let cur=null,key=null;
  for(const b of bars){
    if(!Number.isFinite(b.time)){out.push(b);continue;}
    const k=Math.floor(b.time/(hours*3600));
    if(k!==key){if(cur)out.push(cur);key=k;cur={...b};}
    else{cur.high=Math.max(cur.high,b.high);cur.low=Math.min(cur.low,b.low);cur.close=b.close;cur.volume=(cur.volume??0)+(b.volume??0);}
  }
  if(cur)out.push(cur);
  return out;
}
export function ema(a,n){
  const k=2/(n+1),out=Array(a.length).fill(null);let e=null;
  for(let i=0;i<a.length;i++){const v=a[i];if(!Number.isFinite(v))continue;e=e===null?v:v*k+e*(1-k);out[i]=e;}
  return out;
}
export function sma(a,n){
  const out=Array(a.length).fill(null);let s=0,c=0;
  for(let i=0;i<a.length;i++){const v=Number.isFinite(a[i])?a[i]:0;s+=v;c++;if(c>n){s-=Number.isFinite(a[i-n])?a[i-n]:0;c--;}if(c===n)out[i]=s/n;}
  return out;
}
export function atr(bars,n=14){
  const out=Array(bars.length).fill(null);let a=null;
  for(let i=0;i<bars.length;i++){
    const b=bars[i],pc=i?bars[i-1].close:b.close;
    const tr=Math.max(b.high-b.low,Math.abs(b.high-pc),Math.abs(b.low-pc));
    a=a===null?tr:(a*(n-1)+tr)/n;out[i]=a;
  }
  return out;
}
export function macd(close,fast=12,slow=26,signal=9){
  const ef=ema(close,fast),es=ema(close,slow);
  const dif=close.map((_,i)=>i>=slow-1?ef[i]-es[i]:null);
  const dea=Array(close.length).fill(null);const k=2/(signal+1);let e=null;
  for(let i=0;i<close.length;i++){if(dif[i]===null)continue;e=e===null?dif[i]:dif[i]*k+e*(1-k);dea[i]=e;}
  const hist=dif.map((d,i)=>d===null||dea[i]===null?null:d-dea[i]);
  return {dif,dea,hist};
}

// ---------- 市場結構（SMC） ----------
/** 樞紐點：左右各 len 根；左側嚴格高於／低於，右側允許相等。confirm＝確認當根。 */
export function pivots(bars,len=5){
  const out=[],n=bars.length;
  for(let i=len;i<n-len;i++){
    const h=bars[i].high,l=bars[i].low;let isH=true,isL=true;
    for(let j=i-len;j<=i+len&&(isH||isL);j++){
      if(j===i)continue;
      if(j<i){if(bars[j].high>=h)isH=false;if(bars[j].low<=l)isL=false;}
      else{if(bars[j].high>h)isH=false;if(bars[j].low<l)isL=false;}
    }
    if(isH)out.push({i,type:'H',price:h,confirm:i+len});
    if(isL)out.push({i,type:'L',price:l,confirm:i+len});
  }
  return out;
}
/**
 * 結構：HH/HL/LH/LL 標籤與 BOS／CHoCH。
 * 突破判定採「實體收盤」越過最近一個已確認擺動點（符合教材：需有效實體 K 收盤吞沒針尖）。
 */
export function structure(bars,piv){
  const n=bars.length,byConfirm=new Map();
  for(const p of piv){if(!byConfirm.has(p.confirm))byConfirm.set(p.confirm,[]);byConfirm.get(p.confirm).push(p);}
  let lastH=null,lastL=null,trend=0,hBroken=true,lBroken=true;
  const trendArr=Array(n).fill(0),events=[],swings=[];
  for(let i=0;i<n;i++){
    for(const p of byConfirm.get(i)||[]){
      if(p.type==='H'){const s={...p,label:lastH?(p.price>lastH.price?'HH':'LH'):'H'};swings.push(s);lastH=s;hBroken=false;}
      else{const s={...p,label:lastL?(p.price>lastL.price?'HL':'LL'):'L'};swings.push(s);lastL=s;lBroken=false;}
    }
    const c=bars[i].close;
    if(lastH&&!hBroken&&i>lastH.i&&c>lastH.price){events.push({i,dir:1,type:trend===-1?'CHoCH':'BOS',level:lastH.price,from:lastH.i});trend=1;hBroken=true;}
    if(lastL&&!lBroken&&i>lastL.i&&c<lastL.price){events.push({i,dir:-1,type:trend===1?'CHoCH':'BOS',level:lastL.price,from:lastL.i});trend=-1;lBroken=true;}
    trendArr[i]=trend;
  }
  return {swings,events,trend:trendArr,lastH,lastL};
}
/** 流動性掃蕩：影線刺破已確認擺動點，但收盤收回（假突破／假跌破）。 */
export function sweeps(bars,piv,maxAge=120){
  const byConfirm=new Map();
  for(const p of piv){if(!byConfirm.has(p.confirm))byConfirm.set(p.confirm,[]);byConfirm.get(p.confirm).push(p);}
  let highs=[],lows=[];const out=[];
  for(let i=0;i<bars.length;i++){
    for(const p of byConfirm.get(i)||[])(p.type==='H'?highs:lows).push(p);
    const b=bars[i];
    highs=highs.filter(p=>i-p.i<=maxAge);lows=lows.filter(p=>i-p.i<=maxAge);
    for(const p of [...highs]){
      if(i<=p.i)continue;
      if(b.close>p.price){highs.splice(highs.indexOf(p),1);continue;}
      if(b.high>p.price){out.push({i,dir:-1,level:p.price,from:p.i});highs.splice(highs.indexOf(p),1);}
    }
    for(const p of [...lows]){
      if(i<=p.i)continue;
      if(b.close<p.price){lows.splice(lows.indexOf(p),1);continue;}
      if(b.low<p.price){out.push({i,dir:1,level:p.price,from:p.i});lows.splice(lows.indexOf(p),1);}
    }
  }
  return out;
}
/** 等高／等低：相鄰兩個同向擺動點價差小於 tol×ATR，代表止損（流動性）聚集。 */
export function equalLevels(swings,atrArr,tol=0.15){
  const out=[];const hs=swings.filter(s=>s.type==='H'),ls=swings.filter(s=>s.type==='L');
  for(const [list,type] of [[hs,'EQH'],[ls,'EQL']])
    for(let k=1;k<list.length;k++){const a=list[k-1],b=list[k],t=(atrArr[b.i]||0)*tol;if(Math.abs(a.price-b.price)<=t)out.push({type,i1:a.i,i2:b.i,confirm:b.confirm,level:(a.price+b.price)/2});}
  return out;
}
/** 失衡區 FVG：三根 K 中第 1 根與第 3 根之間沒有重疊的價格真空。 */
export function fvgs(bars,atrArr,minAtr=0.1){
  const list=[];
  for(let i=2;i<bars.length;i++){
    const a=bars[i-2],c=bars[i],th=(atrArr[i]||0)*minAtr;
    if(c.low>a.high&&c.low-a.high>th)list.push({i:i-1,created:i,dir:1,top:c.low,bottom:a.high,status:'open',end:null});
    if(c.high<a.low&&a.low-c.high>th)list.push({i:i-1,created:i,dir:-1,top:a.low,bottom:c.high,status:'open',end:null});
  }
  for(const g of list){
    for(let j=g.created+1;j<bars.length;j++){
      const b=bars[j];
      if(g.dir===1){
        if(b.close<g.bottom){g.status='inverted';g.end=j;break;}   // 收盤穿越 → 反轉為 IFVG（支撐變壓力）
        if(b.low<=g.bottom){g.status='filled';g.end=j;break;}
        if(b.low<g.top&&g.status==='open'){g.status='touched';g.touch=j;}
      }else{
        if(b.close>g.top){g.status='inverted';g.end=j;break;}
        if(b.high>=g.top){g.status='filled';g.end=j;break;}
        if(b.high>g.bottom&&g.status==='open'){g.status='touched';g.touch=j;}
      }
    }
  }
  return list;
}
/**
 * 訂單塊 OB：結構突破前，推動段起點附近「最後一根反向 K」。
 * 被收盤跌破／突破後轉為破壞塊（Breaker，支撐跌破轉壓力）；
 * 之後若價格又收回，標記為「假跌破／假突破」（PO3／AMD 行為）。
 */
export function orderBlocks(bars,events){
  const obs=[];
  for(const e of events){
    let m=e.from;
    for(let j=e.from;j<=e.i;j++){if(e.dir===1?bars[j].low<bars[m].low:bars[j].high>bars[m].high)m=j;}
    let k=m;
    for(let j=m;j>=Math.max(0,m-6);j--){const b=bars[j];if(e.dir===1?b.close<b.open:b.close>b.open){k=j;break;}}
    const b=bars[k];
    obs.push({i:k,created:e.i,dir:e.dir,top:b.high,bottom:b.low,status:'active',event:e.type,tested:null,broken:null,end:null});
  }
  for(const ob of obs){
    for(let j=ob.created+1;j<bars.length;j++){
      const b=bars[j];
      if(ob.status==='active'||ob.status==='tested'){
        if(ob.dir===1&&b.close<ob.bottom){ob.status='breaker';ob.broken=j;continue;}
        if(ob.dir===-1&&b.close>ob.top){ob.status='breaker';ob.broken=j;continue;}
        if(ob.dir===1&&b.low<=ob.top&&ob.tested===null){ob.status='tested';ob.tested=j;}
        if(ob.dir===-1&&b.high>=ob.bottom&&ob.tested===null){ob.status='tested';ob.tested=j;}
      }else if(ob.status==='breaker'){
        if(ob.dir===1&&b.close>ob.top){ob.status='reclaimed';ob.end=j;break;}
        if(ob.dir===-1&&b.close<ob.bottom){ob.status='reclaimed';ob.end=j;break;}
      }
    }
  }
  return obs;
}
/**
 * 斐波那契：依結構趨勢取「交易區間」。多頭＝最近確認低點 → 之後最高點；空頭反之。
 * 回撤 0.236～0.786、OTE 0.618～0.786；延伸目標 = 回調端點 C ± {1, 1.272, 1.618} × 區間。
 */
export const FIB_RETRACE=[0,0.236,0.382,0.5,0.618,0.705,0.786,1];
export const FIB_EXT=[1,1.272,1.618];
export function fibonacci(bars,st,endIdx=bars.length){
  const n=endIdx;if(!n)return null;
  const tr=st.trend[n-1];
  let dir=tr;
  if(dir===0){if(!st.lastH||!st.lastL)return null;dir=st.lastH.i>st.lastL.i?1:-1;}
  const anchor=dir===1?st.lastL:st.lastH;if(!anchor)return null;
  let endI=anchor.i;
  for(let j=anchor.i;j<n;j++){if(dir===1?bars[j].high>bars[endI].high:bars[j].low<bars[endI].low)endI=j;}
  const start=anchor.price,end=dir===1?bars[endI].high:bars[endI].low,range=Math.abs(end-start);
  if(!(range>0))return null;
  const lo=Math.min(start,end),hi=Math.max(start,end);
  const retrace=FIB_RETRACE.map(r=>({r,price:dir===1?end-r*range:end+r*range}));
  let cI=null;
  if(endI<n-1){cI=endI+1;for(let j=endI+1;j<n;j++){if(dir===1?bars[j].low<bars[cI].low:bars[j].high>bars[cI].high)cI=j;}}
  const cPrice=cI===null?null:(dir===1?bars[cI].low:bars[cI].high);
  const ext=cPrice===null?[]:FIB_EXT.map(k=>({k,price:dir===1?cPrice+k*range:cPrice-k*range}));
  const close=bars[n-1].close,pos=(close-lo)/range;
  const depth=dir===1?(end-close)/range:(close-end)/range; // 目前回撤深度
  const ote=dir===1?[end-0.786*range,end-0.618*range]:[end+0.618*range,end+0.786*range];
  return {dir,startI:anchor.i,endI,start,end,lo,hi,range,retrace,ext,cI,cPrice,pos,depth,
    zone:pos>0.5?'premium':'discount',inOTE:close>=Math.min(...ote)&&close<=Math.max(...ote),ote};
}

// ---------- 裸 K 型態 ----------
export const CANDLE_NAMES={bigBull:'大陽棒',bigBear:'大陰棒',pinBull:'下影陽（Pin Bar）',pinBear:'上影陰（Pin Bar）',doji:'十字線',engulfBull:'多頭吞噬',engulfBear:'空頭吞噬',inside:'母子線（Inside Bar）',breakUp:'突破陽棒',breakDown:'跌破陰棒'};
export const CANDLE_BIAS={bigBull:1,pinBull:1,engulfBull:1,breakUp:1,bigBear:-1,pinBear:-1,engulfBear:-1,breakDown:-1,doji:0,inside:0};
export function candlePatterns(bars,atrArr,lookback=20){
  return bars.map((b,i)=>{
    const p=[],r=b.high-b.low;if(!(r>0))return p;
    const body=Math.abs(b.close-b.open),up=b.high-Math.max(b.open,b.close),dn=Math.min(b.open,b.close)-b.low,a=atrArr[i]||r,prev=bars[i-1];
    if(body>=0.7*r&&r>=1.2*a)p.push(b.close>b.open?'bigBull':'bigBear');
    if(b.close>=b.open&&dn>=2*Math.max(body,r*0.05)&&dn>=0.55*r&&up<=0.25*r)p.push('pinBull');
    if(b.close<=b.open&&up>=2*Math.max(body,r*0.05)&&up>=0.55*r&&dn<=0.25*r)p.push('pinBear');
    if(body<=0.1*r&&!p.length)p.push('doji');
    if(prev){
      const pb=Math.abs(prev.close-prev.open);
      if(prev.close<prev.open&&b.close>b.open&&b.close>=prev.open&&b.open<=prev.close&&body>pb)p.push('engulfBull');
      if(prev.close>prev.open&&b.close<b.open&&b.close<=prev.open&&b.open>=prev.close&&body>pb)p.push('engulfBear');
      if(b.high<prev.high&&b.low>prev.low)p.push('inside');
    }
    if(i>=lookback){
      let mx=-Infinity,mn=Infinity;for(let j=i-lookback;j<i;j++){mx=Math.max(mx,bars[j].high);mn=Math.min(mn,bars[j].low);}
      if(b.close>mx&&b.close>b.open)p.push('breakUp');
      if(b.close<mn&&b.close<b.open)p.push('breakDown');
    }
    return p;
  });
}

// ---------- 量價 ----------
export const VOLUME_NAMES={climaxHigh:'高位天量（出貨警訊）',climaxLow:'低位天量（恐慌出清）',climax:'天量',expUp:'放量上漲',expDown:'放量下跌',pullQuiet:'縮量回檔',riseQuiet:'價漲量縮（虛漲）',rangeQuiet:'縮量橫盤',normal:'量能正常'};
export function volumeStates(bars,n=20){
  if(!bars.some(b=>b.volume>0))return null;
  const v=bars.map(b=>b.volume??0),ma=sma(v,n);
  return bars.map((b,i)=>{
    if(ma[i]===null||!(ma[i]>0))return {state:null,ratio:null};
    const ratio=v[i]/ma[i],pc=i?bars[i-1].close:b.close,chg=b.close/pc-1;
    let lo=Infinity,hi=-Infinity;for(let j=Math.max(0,i-59);j<=i;j++){lo=Math.min(lo,bars[j].low);hi=Math.max(hi,bars[j].high);}
    const where=hi>lo?(b.close-lo)/(hi-lo):0.5;
    let state='normal';
    if(ratio>=2.5)state=where>0.7?'climaxHigh':where<0.3?'climaxLow':'climax';
    else if(ratio>=1.5)state=chg>=0?'expUp':'expDown';
    else if(ratio<=0.7)state=chg<0?'pullQuiet':chg>0?'riseQuiet':'rangeQuiet';
    return {state,ratio,where};
  });
}
/** 無量震盪：近 n 根量都低於均量且區間很窄 → 教材「不做單條件」。 */
export function quietRange(bars,vol,atrArr,n=8,endIdx=bars.length){
  const k=endIdx;if(k<n+1)return false;
  let hi=-Infinity,lo=Infinity;
  for(let j=k-n;j<k;j++){hi=Math.max(hi,bars[j].high);lo=Math.min(lo,bars[j].low);}
  const tight=(hi-lo)<=2.2*(atrArr[k-1]||Infinity);
  const quiet=vol?vol.slice(k-n,k).every(x=>x.ratio!==null&&x.ratio<0.9):false;
  return tight&&(quiet||!vol);
}

// ---------- MACD 背離 ----------
/**
 * 以已確認擺動點比對價格與 DIF：
 * 強：價格更高高點＋DIF 更低高點；中：價格等高＋DIF 更低；弱：價格更高＋DIF 約略相等；
 * 隱藏：價格更低高點＋DIF 更高高點（趨勢延續）。底背離鏡像。
 */
export function divergences(bars,piv,dif,atrArr,maxGap=80){
  const out=[];
  if(dif.filter(Number.isFinite).length<10)return out;
  // DIF 容許誤差只用「確認當下以前」的 150 根資料計算，避免偷看未來
  const localTol=end=>{let mx=-Infinity,mn=Infinity;for(let j=Math.max(0,end-150);j<=end;j++){const v=dif[j];if(Number.isFinite(v)){mx=Math.max(mx,v);mn=Math.min(mn,v);}}return mx>mn?(mx-mn)*0.04:0;};
  for(const type of ['H','L']){
    const list=piv.filter(p=>p.type===type&&Number.isFinite(dif[p.i]));
    for(let k=1;k<list.length;k++){
      const a=list[k-1],b=list[k];if(b.i-a.i>maxGap||b.i-a.i<3)continue;
      const tolD=localTol(Math.min(b.confirm,dif.length-1));
      const tolP=(atrArr[b.i]||0)*0.25,dp=b.price-a.price,dd=dif[b.i]-dif[a.i];
      const pUp=dp>tolP,pDn=dp<-tolP,pEq=!pUp&&!pDn,dUp=dd>tolD,dDn=dd<-tolD,dEq=!dUp&&!dDn;
      let kind=null,strength=null;
      if(type==='H'){
        if(pUp&&dDn){kind='regular';strength='強';}
        else if(pEq&&dDn){kind='regular';strength='中';}
        else if(pUp&&dEq){kind='regular';strength='弱';}
        else if(pDn&&dUp){kind='hidden';strength='隱藏';}
      }else{
        if(pDn&&dUp){kind='regular';strength='強';}
        else if(pEq&&dUp){kind='regular';strength='中';}
        else if(pDn&&dEq){kind='regular';strength='弱';}
        else if(pUp&&dDn){kind='hidden';strength='隱藏';}
      }
      if(kind)out.push({dir:type==='H'?-1:1,kind,strength,i1:a.i,i2:b.i,p1:a.price,p2:b.price,d1:dif[a.i],d2:dif[b.i],confirm:b.confirm});
    }
  }
  return out.sort((x,y)=>x.confirm-y.confirm);
}

// ---------- 諧波 XABCD ----------
export const HARMONICS=[
  {key:'gartley',name:'加特利 Gartley',ab:[0.618,0.618],bc:[0.382,0.886],cd:[1.272,1.618],ad:[0.786,0.786]},
  {key:'bat',name:'蝙蝠 Bat',ab:[0.382,0.5],bc:[0.382,0.886],cd:[1.618,2.618],ad:[0.886,0.886]},
  {key:'butterfly',name:'蝴蝶 Butterfly',ab:[0.786,0.786],bc:[0.382,0.886],cd:[1.618,2.24],ad:[1.27,1.618]},
  {key:'crab',name:'螃蟹 Crab',ab:[0.382,0.618],bc:[0.382,0.886],cd:[2.24,3.618],ad:[1.618,1.618]},
  {key:'deepcrab',name:'深蟹 Deep Crab',ab:[0.886,0.886],bc:[0.382,0.886],cd:[2.0,3.618],ad:[1.618,1.618]},
  {key:'shark',name:'鯊魚 Shark',ab:[0.382,0.886],bc:[1.13,1.618],cd:[1.618,2.24],ad:[0.886,1.13]}
];
const within=(v,[lo,hi],tol)=>v>=lo*(1-tol)&&v<=hi*(1+tol);
/** 把樞紐點整理成高低交錯的鋸齒線（連續同向只保留較極端者）。 */
export function zigzag(piv){
  const s=[...piv].sort((a,b)=>a.i-b.i||(a.type==='H'?-1:1)),out=[];
  for(const p of s){
    const last=out.at(-1);
    if(last&&last.type===p.type){if(p.type==='H'?p.price>last.price:p.price<last.price)out[out.length-1]=p;}
    else if(last&&last.i===p.i)continue;
    else out.push(p);
  }
  return out;
}
export function harmonics(zz,tol=0.06){
  const done=[];
  for(let k=4;k<zz.length;k++){
    const [X,A,B,C,D]=zz.slice(k-4,k+1);
    const bull=X.type==='L';
    const XA=Math.abs(A.price-X.price),AB=Math.abs(A.price-B.price),BC=Math.abs(C.price-B.price),CD=Math.abs(C.price-D.price);
    if(!(XA>0&&AB>0&&BC>0))continue;
    const r={ab:AB/XA,bc:BC/AB,cd:CD/BC,ad:Math.abs(A.price-D.price)/XA};
    for(const p of HARMONICS){
      if(within(r.ab,p.ab,tol)&&within(r.bc,p.bc,tol)&&within(r.cd,p.cd,tol)&&within(r.ad,p.ad,tol)){
        const prz=przFor(p,X,A,B,C,bull);
        done.push({pattern:p,dir:bull?1:-1,points:{X,A,B,C,D},ratios:r,prz,status:'completed',confirm:D.confirm});
        break;
      }
    }
  }
  return done;
}
function przFor(p,X,A,B,C,bull){
  const XA=Math.abs(A.price-X.price),BC=Math.abs(C.price-B.price),s=bull?-1:1;
  const fromXA=p.ad.map(r=>A.price+s*r*XA),fromBC=p.cd.map(r=>C.price+s*r*BC);
  const a=[Math.min(...fromXA),Math.max(...fromXA)],b=[Math.min(...fromBC),Math.max(...fromBC)];
  let lo=Math.max(a[0],b[0]),hi=Math.min(a[1],b[1]);
  if(lo>hi){lo=Math.min(...fromXA);hi=Math.max(...fromXA);}       // 無交集時以 XA 比率為主
  const pad=XA*0.02;return {lo:lo-pad,hi:hi+pad};
}
/** 形成中：最近 4 個鋸齒點符合 X-A-B-C，推算潛在 D 點反轉區（PRZ）。 */
export function harmonicForming(zz,bars,tol=0.06,endIdx=bars.length){
  const n=endIdx;if(zz.length<4||!n)return [];
  const [X,A,B,C]=zz.slice(-4),bull=X.type==='L';
  const XA=Math.abs(A.price-X.price),AB=Math.abs(A.price-B.price),BC=Math.abs(C.price-B.price);
  if(!(XA>0&&AB>0&&BC>0))return [];
  const r={ab:AB/XA,bc:BC/AB},close=bars[n-1].close,out=[];
  // C 之後若已出現更極端的價格（超過 C），表示 C 尚未成立
  for(let j=C.i+1;j<n;j++){if(bull?bars[j].high>C.price:bars[j].low<C.price)return [];}
  for(const p of HARMONICS){
    if(!(within(r.ab,p.ab,tol)&&within(r.bc,p.bc,tol)))continue;
    const prz=przFor(p,X,A,B,C,bull);
    let ext=bull?Infinity:-Infinity;for(let j=C.i+1;j<n;j++)ext=bull?Math.min(ext,bars[j].low):Math.max(ext,bars[j].high);
    const passed=bull?ext<prz.lo-XA*0.05:ext>prz.hi+XA*0.05;
    const reached=bull?ext<=prz.hi:ext>=prz.lo;
    out.push({pattern:p,dir:bull?1:-1,points:{X,A,B,C},ratios:r,prz,status:passed?'failed':reached?'inPRZ':'forming',distance:bull?(close-prz.hi)/close:(prz.lo-close)/close});
  }
  return out;
}

// ---------- 銀彈時區（ICT Silver Bullet，紐約時間） ----------
let nyFmt=null;
export function nyHour(sec){
  try{nyFmt=nyFmt||new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'numeric',hourCycle:'h23'});
    const parts=nyFmt.formatToParts(new Date(sec*1000));const h=+parts.find(p=>p.type==='hour').value,m=+parts.find(p=>p.type==='minute').value;return h+m/60;}
  catch{return null;}
}
export const SILVER_BULLET=[[3,4,'倫敦'],[10,11,'紐約上午'],[14,15,'紐約下午']];
export function silverBullet(sec){const h=nyHour(sec);if(h===null)return null;const w=SILVER_BULLET.find(([a,b])=>h>=a&&h<b);return w?w[2]:null;}

// ---------- 全部分析 ----------
export function analyze(rows,{swing=5,recent=10}={}){
  const {bars,hasOHLC,hasVolume}=toBars(rows);
  const n=bars.length;
  const close=bars.map(b=>b.close),atrArr=atr(bars),m=macd(close);
  const piv=pivots(bars,swing),st=structure(bars,piv);
  const sw=sweeps(bars,pivots(bars,Math.max(2,Math.round(swing/2))));
  const eq=equalLevels(st.swings,atrArr);
  const gaps=fvgs(bars,atrArr),obs=orderBlocks(bars,st.events);
  const fib=fibonacci(bars,st);
  const candles=candlePatterns(bars,atrArr);
  const vol=hasVolume?volumeStates(bars):null;
  const divPiv=pivots(bars,Math.max(2,Math.round(swing*0.6)));
  const divs=divergences(bars,divPiv,m.dif,atrArr);
  const zz=zigzag(piv),harm=harmonics(zz),forming=harmonicForming(zz,bars);
  if(Number.isFinite(bars[0]?.time))for(const g of gaps)g.silver=silverBullet(bars[g.created].time);
  const res={bars,n,hasOHLC,hasVolume,atr:atrArr,macd:m,pivots:piv,structure:st,sweeps:sw,equal:eq,fvgs:gaps,obs,fib,candles,vol,divs,zigzag:zz,harmonics:harm,forming,swing};
  res.checklist=confluence(res,recent);
  return res;
}

/** 依教材 SOP 的多空共振檢查表（僅描述歷史資料狀態，不是買賣建議）。 */
/** 某根 K 棒當下（只用 last 以前的資料）的 OB／FVG 狀態。 */
function obStatusAt(o,last){if(o.created>last)return null;if(o.end!==null&&o.end<=last)return 'reclaimed';if(o.broken!==null&&o.broken<=last)return 'breaker';if(o.tested!==null&&o.tested<=last)return 'tested';return 'active';}
function fvgStatusAt(g,last){if(g.created>last)return null;if(g.end!==null&&g.end<=last)return g.status;if(g.touch!=null&&g.touch<=last)return 'touched';return 'open';}
export function confluence(a,recent=10){return confluenceAt(a,a.n-1,recent);}
/** 在第 last 根 K 棒收盤時評估共振條件；不使用 last 之後的任何資料（供歷史統計用）。 */
export function confluenceAt(a,last,recent=10){
  const {bars,n,structure:st0,sweeps:sw,obs,fvgs:gaps,divs,harmonics:harm,candles,vol,atr:atrArr,zigzag:zz}=a;
  if(!n||last<0)return null;
  const isNow=last===n-1;
  const close=bars[last].close,since=last-recent;
  const trend=st0.trend[last];
  const known=st0.swings.filter(x=>x.confirm<=last);
  const lastH=known.filter(x=>x.type==='H').at(-1)||null,lastL=known.filter(x=>x.type==='L').at(-1)||null;
  const st={trend:st0.trend,lastH,lastL};
  const fib=isNow?a.fib:fibonacci(bars,st,last+1);
  const zzAt=isNow?zz:zigzag(a.pivots.filter(p=>p.confirm<=last));
  const forming=isNow?a.forming:harmonicForming(zzAt,bars,0.06,last+1);
  const harmAt=isNow?harm:harmonics(zzAt);
  const evs=st0.events.filter(e=>e.i<=last);
  const lastEvent=evs.at(-1)||null;
  const recentEv=d=>evs.filter(e=>e.dir===d&&e.i>since).at(-1)||null;
  const sweepRecent=d=>sw.filter(s=>s.dir===d&&s.i>since&&s.i<=last).at(-1)||null;
  const zoneHit=d=>{
    const lows=bars.slice(Math.max(0,last-2),last+1).map(b=>d===1?b.low:b.high);
    const touch=(top,bottom)=>lows.some(p=>p<=top&&p>=bottom)||(close<=top&&close>=bottom);
    const ob=obs.filter(o=>{const t=obStatusAt(o,last);return o.dir===d&&(t==='active'||t==='tested');}).reverse().find(o=>touch(o.top,o.bottom));
    if(ob)return {kind:'OB',z:ob};
    const brk=obs.filter(o=>o.dir===-d&&obStatusAt(o,last)==='breaker').reverse().find(o=>touch(o.top,o.bottom));
    if(brk)return {kind:'Breaker',z:brk};
    const g=gaps.filter(x=>{const t=fvgStatusAt(x,last);return x.dir===d&&(t==='open'||t==='touched');}).reverse().find(x=>touch(x.top,x.bottom));
    if(g)return {kind:'FVG',z:g};
    return null;
  };
  const divRecent=d=>divs.filter(x=>x.dir===d&&x.kind==='regular'&&x.confirm>since&&x.confirm<=last).at(-1)||null;
  const harmRecent=d=>harmAt.filter(h=>h.dir===d&&h.confirm>since-recent&&h.confirm<=last).at(-1)||forming.find(f=>f.dir===d&&f.status==='inPRZ')||null;
  const candleRecent=d=>{for(let i=last;i>Math.max(0,last-3);i--){const p=(candles[i]||[]).filter(k=>['pinBull','engulfBull','pinBear','engulfBear'].includes(k)&&((d===1)===k.endsWith('Bull')));if(p.length)return {i,p};}return null;};
  const side=d=>{
    const ev=recentEv(d),swp=sweepRecent(d),zone=zoneHit(d),dv=divRecent(d),hm=harmRecent(d),cd=candleRecent(d);
    const inZone=fib?(d===1?fib.zone==='discount':fib.zone==='premium'):false;
    const items=[
      {key:'trend',label:d===1?'結構偏多（HH / HL）':'結構偏空（LH / LL）',ok:trend===d,info:trend===d?'目前結構方向一致':trend===0?'結構不明':'結構方向相反'},
      {key:'zone',label:d===1?'位於折價區（區間 50% 以下）':'位於溢價區（區間 50% 以上）',ok:inZone,info:fib?`區間位置 ${(fib.pos*100).toFixed(0)}%${fib.inOTE?'，位於 OTE 0.618～0.786':''}`:'無有效區間'},
      {key:'sweep',label:d===1?'掃過下方流動性（假跌破收回）':'掃過上方流動性（假突破收回）',ok:!!swp,info:swp?`${bars[swp.i].date} 刺破 ${swp.level.toPrecision(6)} 後收回`:`近 ${recent} 根未出現`},
      {key:'zoneHit',label:d===1?'回到需求區／多方 OB／FVG':'回到供給區／空方 OB／FVG',ok:!!zone,info:zone?`觸及 ${zone.kind}（${zone.z.bottom.toPrecision(6)}～${zone.z.top.toPrecision(6)}）`:'未觸及有效區域'},
      {key:'shift',label:d===1?'結構轉強（CHoCH / BOS 向上）':'結構轉弱（CHoCH / BOS 向下）',ok:!!ev,info:ev?`${bars[ev.i].date} ${ev.type}`:`近 ${recent} 根未出現`},
      {key:'div',label:d===1?'MACD 底背離':'MACD 頂背離',ok:!!dv,info:dv?`${dv.strength}背離，確認於 ${bars[dv.confirm].date}`:'近期未出現'},
      {key:'harm',label:d===1?'看漲諧波 D 點':'看跌諧波 D 點',ok:!!hm,info:hm?`${hm.pattern.name}${hm.status==='inPRZ'?'（價格位於潛在反轉區）':''}`:'無'},
      {key:'candle',label:d===1?'反轉 K 棒（下影陽／多頭吞噬）':'反轉 K 棒（上影陰／空頭吞噬）',ok:!!cd,info:cd?`${bars[cd.i].date}：${cd.p.map(k=>CANDLE_NAMES[k]).join('、')}`:'近 3 根未出現'}
    ];
    const score=items.filter(x=>x.ok).length;
    // 止損：在進場價正確一側、最近的前低／前高外 0.1 ATR
    const recentBars=bars.slice(Math.max(0,last-9),last+1),a0=(atrArr[last]||0)*0.1;
    const cands=d===1?[st.lastL?.price,Math.min(...recentBars.map(b=>b.low))].filter(v=>Number.isFinite(v)&&v<close)
                     :[st.lastH?.price,Math.max(...recentBars.map(b=>b.high))].filter(v=>Number.isFinite(v)&&v>close);
    const stop=cands.length?(d===1?Math.max(...cands)-a0:Math.min(...cands)+a0):null;
    let target=null;
    if(fib&&fib.dir===d&&fib.ext.length)target=fib.ext[0].price;
    else if(d===1&&st.lastH&&st.lastH.price>close)target=st.lastH.price;
    else if(d===-1&&st.lastL&&st.lastL.price<close)target=st.lastL.price;
    if(target!==null&&(target-close)*d<=0)target=null;
    return {items,score,stop,target};
  };
  const long=side(1),short=side(-1);
  const noTrade=[];
  if(trend===0)noTrade.push('沒有明確結構（無 BOS／CHoCH）');
  if(!sweepRecent(1)&&!sweepRecent(-1))noTrade.push(`近 ${recent} 根沒有掃流動性`);
  if(quietRange(bars,vol,atrArr,8,last+1))noTrade.push('無量窄幅震盪');
  return {trend,lastEvent,long,short,noTrade,close,last};
}

/** 依共振分數決定訊號：一方 ≥ 3 項且比另一方多 2 項以上才出手，否則空手。 */
export function decide(ck){
  const L=ck.long.score,S=ck.short.score;
  let action='flat';
  if(L>=3&&L-S>=2)action='long';
  else if(S>=3&&S-L>=2)action='short';
  if(action!=='flat'&&ck.trend===0&&Math.max(L,S)<4)action='flat';   // 結構不明時要求更高
  const reasons=[];
  if(action==='flat'){
    if(Math.max(L,S)<3)reasons.push(`多空條件都不足（做多 ${L} 項、做空 ${S} 項，至少需要 3 項）`);
    else if(Math.abs(L-S)<2)reasons.push(`多空條件互相抵銷（做多 ${L} 項、做空 ${S} 項）`);
    if(ck.trend===0)reasons.push('結構不明，沒有 BOS／CHoCH');
    for(const x of ck.noTrade)if(!reasons.includes(x))reasons.push(x);
  }
  return {action,long:L,short:S,reasons};
}
/**
 * 歷史統計：在這檔標的、同一週期，逐根 K 棒用「當時可得資料」重算訊號，
 * 統計出現同類訊號後 horizon 根 K 棒，價格往訊號方向走的比例（訊號連續出現時，每 horizon 根只取一次）。
 */
export function signalStats(a,horizon=10,recent=10){
  const n=a.n,start=Math.max(60,a.swing*4);
  const out={horizon,long:{n:0,win:0,ret:0},short:{n:0,win:0,ret:0},base:{n:0,up:0,ret:0}};
  let prev='flat';const taken={long:-1e9,short:-1e9};
  for(let j=start;j<n-horizon;j++){
    const ck=confluenceAt(a,j,recent);if(!ck)continue;
    const d=decide(ck).action,fwd=a.bars[j+horizon].close/a.bars[j].close-1;
    out.base.n++;if(fwd>0)out.base.up++;out.base.ret+=fwd;
    if(d!=='flat'&&(d!==prev||j-taken[d]>=horizon)){
      const r=d==='long'?fwd:-fwd,o=out[d];o.n++;if(r>0)o.win++;o.ret+=r;taken[d]=j;
    }
    prev=d;
  }
  for(const k of ['long','short']){const o=out[k];o.rate=o.n?o.win/o.n:null;o.avg=o.n?o.ret/o.n:null;}
  out.base.rate=out.base.n?out.base.up/out.base.n:null;out.base.avg=out.base.n?out.base.ret/out.base.n:null;
  return out;
}

/** SMC 結構策略的持倉訊號：結構多頭時持有（只用當下已確認的擺動點）。 */
export function smcSignal(rows,swing=5){
  const {bars}=toBars(rows);const st=structure(bars,pivots(bars,swing));
  return st.trend.map(t=>t===1?1:0);
}
