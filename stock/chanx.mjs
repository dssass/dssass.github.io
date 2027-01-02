/**
 * 「頂底分型 v5.1」圖表週期的其他區塊（V6.14，由 Pine 逐段移植）：
 *  - 包含K線範圍（掠奪範圍高／低點後收回）
 *  - 高低點保護（Narrawve 抓高低，大小兩層）
 *  - SMC：OB → BB、FVG → IFVG、IDM、溢價／折價＋OTE
 *  - Pinbar
 *  - 流程表（月 K、週 K 範圍規則 → 流動性 → 掃流動性 → 圖表週期 → 下一步；周大侠策略筆記）
 * 只用已收盤的 K（confirmed 根），不構成投資建議。
 */
import {BUY,SELL,px} from './chan.mjs?v=7.50';
export const SMC_X={obSearch:5,keepOb:4,keepBb:2,fvgMin:0.25,keepFvg:4,keepIfvg:2,idmLen:3,oteA:0.618,oteB:0.705,pdGap:22,pdWidth:6,nwOffset:8,invRecent:20};
const nn=v=>v!==null&&v!==undefined&&Number.isFinite(v);

function lowest(B,from,to){let p=null,b=null;if(to>=from)for(let x=Math.max(0,from);x<=to;x++){const v=B[x].low;if(p===null||v<=p){p=v;b=x;}}return [p,b];}
function highest(B,from,to){let p=null,b=null;if(to>=from)for(let x=Math.max(0,from);x<=to;x++){const v=B[x].high;if(p===null||v>=p){p=v;b=x;}}return [p,b];}

// ---------- 高低點保護：小級別 ----------
function nwStep(e,B,i){
  const {high,low,close}=B[i];let turnedBear=false,turnedBull=false;
  if(e.refHigh===null){e.refHigh=high;e.refHighBar=i;e.refLow=low;e.refLowBar=i;return [false,false];}
  if(e.trend===1){
    if(e.pbLow!==null&&e.pbLowBar<=i-2&&close<e.pbLow){const [hp,hb]=highest(B,e.pbLowBar+1,i);e.pvHigh=hp;e.pvHighBar=hb;const [lp,lb]=lowest(B,hb,i);e.pbLow=lp;e.pbLowBar=lb;}
    else if(e.pbLow===null||low<e.pbLow){e.pbLow=low;e.pbLowBar=i;}
  }
  if(e.trend===-1){
    if(e.pbHigh!==null&&e.pbHighBar<=i-2&&close>e.pbHigh){const [lp,lb]=lowest(B,e.pbHighBar+1,i);e.pvLow=lp;e.pvLowBar=lb;const [hp,hb]=highest(B,lb,i);e.pbHigh=hp;e.pbHighBar=hb;}
    else if(e.pbHigh===null||high>e.pbHigh){e.pbHigh=high;e.pbHighBar=i;}
  }
  const bullFlip=e.trend===1&&e.protLow!==null&&close<e.protLow;
  const bearFlip=e.trend===-1&&e.protHigh!==null&&close>e.protHigh;
  const upBreak=e.trend>=0&&close>e.refHigh&&e.refHighBar<=i-2;
  const downBreak=e.trend<=0&&close<e.refLow&&e.refLowBar<=i-2;
  if(bullFlip){
    const ah=e.pvHigh===null?e.refHigh:e.pvHigh,ab=e.pvHigh===null?e.refHighBar:e.pvHighBar;
    e.trend=-1;e.protHigh=ah;e.protHighBar=ab;e.anchHigh=ah;e.anchHighBar=ab;
    const [lp,lb]=lowest(B,ab,i);e.refLow=lp;e.refLowBar=lb;
    const [bh,bb]=highest(B,lb+1,i);e.pbHigh=bh;e.pbHighBar=bb;
    e.pvLow=e.pvLowBar=e.pbLow=e.pbLowBar=e.pvHigh=e.pvHighBar=null;turnedBear=true;
  }else if(bearFlip){
    const al=e.pvLow===null?e.refLow:e.pvLow,ab=e.pvLow===null?e.refLowBar:e.pvLowBar;
    e.trend=1;e.protLow=al;e.protLowBar=ab;e.anchLow=al;e.anchLowBar=ab;
    const [hp,hb]=highest(B,ab,i);e.refHigh=hp;e.refHighBar=hb;
    const [ql,qb]=lowest(B,hb+1,i);e.pbLow=ql;e.pbLowBar=qb;
    e.pvHigh=e.pvHighBar=e.pbHigh=e.pbHighBar=e.pvLow=e.pvLowBar=null;turnedBull=true;
  }else if(upBreak){
    const [lp,lb]=lowest(B,e.refHighBar+1,i);e.trend=1;e.protLow=lp;e.protLowBar=lb;e.anchLow=lp;e.anchLowBar=lb;
    const [hp,hb]=highest(B,lb,i);e.refHigh=hp;e.refHighBar=hb;
    const [ql,qb]=lowest(B,hb+1,i);e.pbLow=ql;e.pbLowBar=qb;e.pvHigh=e.pvHighBar=null;
  }else if(downBreak){
    const [hp,hb]=highest(B,e.refLowBar+1,i);e.trend=-1;e.protHigh=hp;e.protHighBar=hb;e.anchHigh=hp;e.anchHighBar=hb;
    const [lp,lb]=lowest(B,hb,i);e.refLow=lp;e.refLowBar=lb;
    const [bh,bb]=highest(B,lb+1,i);e.pbHigh=bh;e.pbHighBar=bb;e.pvLow=e.pvLowBar=null;
  }else{
    if(e.trend>=0&&high>e.refHigh){e.refHigh=high;e.refHighBar=i;e.pbLow=e.pbLowBar=e.pvHigh=e.pvHighBar=null;}
    if(e.trend<=0&&low<e.refLow){e.refLow=low;e.refLowBar=i;e.pbHigh=e.pbHighBar=e.pvLow=e.pvLowBar=null;}
  }
  return [turnedBear,turnedBull];
}
const newEng=()=>({trend:0,refHigh:null,refHighBar:null,refLow:null,refLowBar:null,protLow:null,protLowBar:null,protHigh:null,protHighBar:null,
  pbLow:null,pbLowBar:null,pvHigh:null,pvHighBar:null,pbHigh:null,pbHighBar:null,pvLow:null,pvLowBar:null,anchHigh:null,anchHighBar:null,anchLow:null,anchLowBar:null});

function atrRma(B,n=14){
  const o=new Array(B.length).fill(null);let r=null,s=0;
  for(let i=0;i<B.length;i++){const b=B[i],tr=i?Math.max(b.high-b.low,Math.abs(b.high-B[i-1].close),Math.abs(b.low-B[i-1].close)):b.high-b.low;
    if(r===null){s+=tr;if(i===n-1){r=s/n;o[i]=r;}}else{r=(r*(n-1)+tr)/n;o[i]=r;}}
  return o;
}
function pivotAt(B,i,len,low){
  const c=i-len;if(c-len<0)return null;const v=low?B[c].low:B[c].high;
  for(let j=c-len;j<=i;j++){if(j===c)continue;const w=low?B[j].low:B[j].high;
    if(low?(j<c?w<=v:w<v):(j<c?w>=v:w>v))return null;}
  return v;
}
const ovl=(t1,b1,t2,b2)=>Math.max(0,Math.min(t1,t2)-Math.max(b1,b2))/Math.max(Math.min(t1-b1,t2-b2),1e-12);
function cap(arr,inv,max){
  let cnt=arr.filter(z=>(z.state>=2)===inv).length;
  while(cnt>max){const idx=arr.findIndex(z=>(z.state>=2)===inv);if(idx<0)break;arr.splice(idx,1);cnt--;}
}

/** 圖表週期：包含K線範圍、高低點保護、SMC、Pinbar。B＝圖表 K，confirmed＝已收盤根數。 */
export function computeStructure(B,confirmed,X={}){
  const P={...SMC_X,...X},N=B.length,lastI=N-1;
  const out={ranges:[],rangeLabels:[],flips:[],obs:[],fvgs:[],idms:[],pins:[],pd:null,nw:null,lastInvBar:null,lastInvDir:0};
  // 包含K線範圍
  let rHi=null,rLo=null,rActive=false,rSwLo=false,rSwHi=false,rBox=null;
  // 高低點保護
  const inner=newEng();
  let T=0,RH=null,RHB=null,RL=null,RLB=null,HReal=false,LReal=false,PL=null,PLB=null,PH=null,PHB=null;
  // SMC
  const atr=atrRma(B,14);const obZ=[],fvgZ=[];
  let idmP=null,idmDir=0,idmFrom=null,idmWait=false,idmSwept=false,idmLn=null;
  let pdHi=null,pdLo=null;
  for(let i=0;i<confirmed;i++){
    const b=B[i];
    // ── 包含K線範圍 ──
    if(i>2){
      if(rActive){
        if(b.close>rHi||b.close<rLo){rActive=false;rBox.right=i;}
        else{rBox.right=i;
          if(b.low<rLo&&!rSwLo){rSwLo=true;out.rangeLabels.push({i,p:b.low,buy:true,txt:'掠奪範圍低點後收回→'+px(rHi)});}
          if(b.high>rHi&&!rSwHi){rSwHi=true;out.rangeLabels.push({i,p:b.high,buy:false,txt:'掠奪範圍高點後收回→'+px(rLo)});}
        }
      }
      const m=B[i-1];
      const mother=m.high>=B[i-2].high&&m.high>=b.high&&m.low<=B[i-2].low&&m.low<=b.low&&m.high>m.low;
      if(mother&&(!rActive||m.high>rHi||m.low<rLo)){
        if(rActive)rBox.right=i-1;
        rHi=m.high;rLo=m.low;rActive=true;rSwLo=false;rSwHi=false;
        rBox={left:i-1,right:i,top:rHi,bot:rLo};out.ranges.push(rBox);
        if(out.ranges.length>40)out.ranges.shift();
      }
    }
    // ── 高低點保護 ──
    let nwEv=0;
    const [innerBear,innerBull]=nwStep(inner,B,i);
    if(RH===null){RH=b.high;RHB=i;RL=b.low;RLB=i;}
    else{
      const innerPullback=innerBear||((inner.trend===-1&&inner.anchHighBar!==null&&inner.anchHighBar>=RHB)||(inner.trend===1&&inner.pvHighBar!==null&&inner.pvHighBar>=RHB));
      const innerBounce=innerBull||((inner.trend===1&&inner.anchLowBar!==null&&inner.anchLowBar>=RLB)||(inner.trend===-1&&inner.pvLowBar!==null&&inner.pvLowBar>=RLB));
      if(innerPullback&&T>=0&&i>RHB)HReal=true;
      if(innerBounce&&T<=0&&i>RLB)LReal=true;
      const bullFlip=T===1&&PL!==null&&b.close<PL,bearFlip=T===-1&&PH!==null&&b.close>PH;
      const upBreak=T>=0&&HReal&&b.close>RH,downBreak=T<=0&&LReal&&b.close<RL;
      if(bullFlip){
        const useInner=inner.anchHighBar!==null&&inner.anchHighBar>RHB;
        const ah=useInner?inner.anchHigh:RH,ab=useInner?inner.anchHighBar:RHB;
        out.flips.push({i,toBear:true,p:b.high});nwEv=-1;T=-1;PH=ah;PHB=ab;
        [RL,RLB]=lowest(B,ab,i);LReal=false;HReal=false;
      }else if(bearFlip){
        const useInner=inner.anchLowBar!==null&&inner.anchLowBar>RLB;
        const al=useInner?inner.anchLow:RL,ab=useInner?inner.anchLowBar:RLB;
        out.flips.push({i,toBear:false,p:b.low});nwEv=1;T=1;PL=al;PLB=ab;
        [RH,RHB]=highest(B,ab,i);HReal=false;LReal=false;
      }else if(upBreak){
        [PL,PLB]=lowest(B,RHB+1,i);nwEv=1;T=1;[RH,RHB]=highest(B,PLB,i);HReal=false;
      }else if(downBreak){
        [PH,PHB]=highest(B,RLB+1,i);nwEv=-1;T=-1;[RL,RLB]=lowest(B,PHB,i);LReal=false;
      }else{
        if(T>=0&&b.high>RH&&!HReal){RH=b.high;RHB=i;HReal=false;}
        if(T<=0&&b.low<RL&&!LReal){RL=b.low;RLB=i;LReal=false;}
      }
    }
    // ── FVG → IFVG ──
    for(let k=fvgZ.length-1;k>=0;k--){
      const z=fvgZ[k];z.right=i+5;let kill=false;
      if(z.dir===1&&b.close<z.bot){if(z.state<2&&P.keepIfvg>0){z.dir=-1;z.state=2;out.lastInvDir=-1;out.lastInvBar=i;}else kill=true;}
      else if(z.dir===-1&&b.close>z.top){if(z.state<2&&P.keepIfvg>0){z.dir=1;z.state=2;out.lastInvDir=1;out.lastInvBar=i;}else kill=true;}
      if(kill)fvgZ.splice(k,1);
    }
    if(i>=2){
      const a=nn(atr[i])?atr[i]:0;
      const up=b.low>B[i-2].high&&(b.low-B[i-2].high)>=a*P.fvgMin;
      const dn=b.high<B[i-2].low&&(B[i-2].low-b.high)>=a*P.fvgMin;
      if(up||dn)fvgZ.push({left:i-2,right:i+5,top:up?b.low:B[i-2].low,bot:up?B[i-2].high:b.high,dir:up?1:-1,born:up?1:-1,state:0});
    }
    cap(fvgZ,false,P.keepFvg);cap(fvgZ,true,P.keepIfvg);
    // ── OB → BB ──
    for(let k=obZ.length-1;k>=0;k--){
      const z=obZ[k];z.right=i+5;let kill=false;
      if(z.dir===1){
        if(b.close<z.bot){if(z.state<2&&P.keepBb>0){z.dir=-1;z.state=2;}else kill=true;}
        else if(b.low<=z.top&&(z.state===0||z.state===2))z.state+=1;
      }else{
        if(b.close>z.top){if(z.state<2&&P.keepBb>0){z.dir=1;z.state=2;}else kill=true;}
        else if(b.high>=z.bot&&(z.state===0||z.state===2))z.state+=1;
      }
      if(kill)obZ.splice(k,1);
    }
    if(nwEv!==0){
      const bull=nwEv===1,ext=bull?PLB:PHB;let ob=null;
      if(ext!==null&&ext<=i){
        const hiB=Math.min(i-1,ext+2),loB=Math.max(0,ext-P.obSearch);
        for(let x=hiB;x>=loB;x--){const q=B[x];if(bull?q.close<q.open:q.close>q.open){ob=x;break;}}
        if(ob===null)ob=ext;
      }
      if(ob!==null){
        const oTop=B[ob].high,oBot=B[ob].low;
        for(let k=obZ.length-1;k>=0;k--){const ex=obZ[k];if(ex.state<2&&ex.dir===nwEv&&ovl(oTop,oBot,ex.top,ex.bot)>=0.45)obZ.splice(k,1);}
        obZ.push({left:ob,right:i+5,top:oTop,bot:oBot,dir:nwEv,state:0});
      }
    }
    cap(obZ,false,P.keepOb);cap(obZ,true,P.keepBb);
    // ── IDM ──
    if(idmP!==null&&!idmSwept){
      if((idmDir===1&&b.low<idmP)||(idmDir===-1&&b.high>idmP)){idmSwept=true;if(idmLn){idmLn.x2=i;idmLn.swept=true;}}
      else if(idmLn)idmLn.x2=i+5;
    }
    if(nwEv!==0){
      if(idmLn&&!idmSwept){const k=out.idms.indexOf(idmLn);if(k>=0)out.idms.splice(k,1);}
      idmLn=null;idmP=null;idmSwept=false;idmDir=nwEv;idmFrom=i;idmWait=true;
    }else if(idmWait&&T===idmDir){
      const pv=pivotAt(B,i,P.idmLen,idmDir===1),pvBar=i-P.idmLen;
      if(pv!==null&&pvBar>idmFrom){
        idmWait=false;idmP=pv;idmSwept=false;
        idmLn={x1:pvBar,x2:i+5,p:pv,swept:false};out.idms.push(idmLn);
        while(out.idms.length>6)out.idms.shift();
      }
    }
    // ── 溢價／折價 ──
    if(nwEv===1){const [rh]=highest(B,PLB,i);pdHi=rh??b.high;pdLo=PL;}
    else if(nwEv===-1){const [rl]=lowest(B,PHB,i);pdLo=rl??b.low;pdHi=PH;}
    else{if(T===1&&pdHi!==null)pdHi=Math.max(pdHi,b.high);if(T===-1&&pdLo!==null)pdLo=Math.min(pdLo,b.low);}
  }
  // Pinbar（所有 K）
  for(let i=0;i<N;i++){const b=B[i],body=Math.abs(b.close-b.open),rng=b.high-b.low,up=b.high-Math.max(b.open,b.close),dn=Math.min(b.open,b.close)-b.low;
    if(rng>0&&dn>=2*body&&dn>=0.6*rng)out.pins.push({i,bull:true});
    else if(rng>0&&up>=2*body&&up>=0.6*rng)out.pins.push({i,bull:false});}
  out.obs=obZ;out.fvgs=fvgZ;
  out.nw={trend:T,refHigh:RH,refHighBar:RHB,refLow:RL,refLowBar:RLB,protLow:PL,protLowBar:PLB,protHigh:PH,protHighBar:PHB,edge:lastI+P.nwOffset};
  if(T!==0&&pdHi!==null&&pdLo!==null&&pdHi>pdLo){
    const r=pdHi-pdLo,oMin=Math.min(P.oteA,P.oteB),oMax=Math.max(P.oteA,P.oteB);
    out.pd={hi:pdHi,lo:pdLo,eq:(pdHi+pdLo)/2,oteTop:T===1?pdHi-r*oMin:pdLo+r*oMax,oteBot:T===1?pdHi-r*oMax:pdLo+r*oMin,x1:lastI+P.pdGap,x2:lastI+P.pdGap+P.pdWidth,trend:T};
  }
  out.pdHi=pdHi;out.pdLo=pdLo;out.lastI=lastI;
  return out;
}

// ---------- 流程表 ----------
function crt(h1,l1,c1,h2,l2){
  let b=0,tgt=null,inv=null,why='資料不足';
  if([h1,l1,c1,h2,l2].every(nn)){
    const upSw=h1>h2&&c1<=h2&&c1>=l2,dnSw=l1<l2&&c1>=l2&&c1<=h2;
    if(upSw&&!dnSw){b=-1;tgt=l2;inv=h1;why='掃上一根高點後收回';}
    else if(dnSw&&!upSw){b=1;tgt=h2;inv=l1;why='掃上一根低點後收回';}
    else if(c1>h2){b=1;inv=h2;why='收在上一根高點之上';}
    else if(c1<l2){b=-1;inv=l2;why='收在上一根低點之下';}
    else why=upSw&&dnSw?'兩邊都掃':'收在上一根範圍內';
  }
  return {b,tgt,inv,why};
}
const bTxt=b=>b===1?'偏多':b===-1?'偏空':'中性';
function group(daily,keyOf){
  const out=[];let cur=null,key=null;
  for(const d of daily){const k=keyOf(d.date);if(k!==key){if(cur)out.push(cur);key=k;cur={h:d.high,l:d.low,c:d.close};}else{cur.h=Math.max(cur.h,d.high);cur.l=Math.min(cur.l,d.low);cur.c=d.close;}}
  if(cur)out.push(cur);return out;
}
const weekKey=s=>{const d=new Date(s.slice(0,10)+'T00:00:00Z'),wd=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-wd);return d.toISOString().slice(0,10);};

/** daily：日 K（含開高低）；close：圖表最新收盤；st：computeStructure 結果（或 null＝未開高低點保護）。 */
export function computePlan(daily,close,st,tfLabel){
  const M=group(daily,s=>s.slice(0,7)),W=group(daily,weekKey);
  const m1=M.at(-2),m2=M.at(-3),w1=W.at(-2),w2=W.at(-3),wn=W.at(-1);
  const d1=daily.at(-2),dn=daily.at(-1);
  const m=crt(m1?.h,m1?.l,m1?.c,m2?.h,m2?.l),w=crt(w1?.h,w1?.l,w1?.c,w2?.h,w2?.l);
  const wDead=(w.b===-1&&nn(w.inv)&&close>w.inv)||(w.b===1&&nn(w.inv)&&close<w.inv);
  const bias=wDead?0:w.b;
  let bsl=null,bslNm='',ssl=null,sslNm='';
  if(d1&&d1.high>close){bsl=d1.high;bslNm='前日高';}
  if(w1&&w1.h>close&&(bsl===null||w1.h<bsl)){bsl=w1.h;bslNm='上週高';}
  if(d1&&d1.low<close){ssl=d1.low;sslNm='前日低';}
  if(w1&&w1.l<close&&(ssl===null||w1.l>ssl)){ssl=w1.l;sslNm='上週低';}
  const wSwUp=wn&&w1&&wn.h>w1.h&&close<w1.h,dSwUp=dn&&d1&&dn.high>d1.high&&close<d1.high;
  const wSwDn=wn&&w1&&wn.l<w1.l&&close>w1.l,dSwDn=dn&&d1&&dn.low<d1.low&&close>d1.low;
  const swUp=!!(wSwUp||dSwUp),swDn=!!(wSwDn||dSwDn);
  const swHi=wSwUp?wn.h:dn?.high,swLo=wSwDn?wn.l:dn?.low;
  const swTxt=bias===-1?(wSwUp?'本週已掃上週高 '+px(w1.h):dSwUp?'今天已掃前日高 '+px(d1.high):'上方還沒被掃')
    :bias===1?(wSwDn?'本週已掃上週低 '+px(w1.l):dSwDn?'今天已掃前日低 '+px(d1.low):'下方還沒被掃')
    :(swUp?'上方已掃':swDn?'下方已掃':'兩邊都還沒掃');
  const nwOn=!!st,T=st?.nw?.trend??0;
  const pos=nwOn&&nn(st.pdHi)&&nn(st.pdLo)&&st.pdHi>st.pdLo?(close-st.pdLo)/(st.pdHi-st.pdLo):null;
  const invNear=nwOn&&st.lastInvBar!==null&&st.lastI-st.lastInvBar<=SMC_X.invRecent;
  const stTxt=!nwOn?'需開啟高低點保護':(T===1?'結構多':T===-1?'結構空':'結構未定')+(pos===null?'':(pos>=0.5?'｜溢價 ':'｜折價 ')+Math.round(pos*100)+'%')+(invNear?(st.lastInvDir===1?'｜IFVG+':'｜IFVG-'):'');
  const tgtDn=nn(w.tgt)&&w.tgt<close?w.tgt:ssl,tgtUp=nn(w.tgt)&&w.tgt>close?w.tgt:bsl;
  let act;
  if(wDead)act='週線偏見已越過失效價 '+px(w.inv)+'：先停手，等下一根週 K';
  else if(bias===0)act='週線沒有方向訊號：觀望，等下一根週 K';
  else if(bias===-1){
    if(!swUp)act='偏空但上方還沒掃：不追空，等價格先到 '+px(bsl);
    else if(!nwOn||T!==-1)act='上方已掃：等圖表週期轉空（多 → 空、IFVG-）再進場';
    else if(pos!==null&&pos<0.5)act='已轉空但在折價區：不追空，等反彈回 50% 以上';
    else act='可找空單：止損在 '+px(swHi)+' 之外，目標 '+px(tgtDn);
  }else{
    if(!swDn)act='偏多但下方還沒掃：不追多，等價格先到 '+px(ssl);
    else if(!nwOn||T!==1)act='下方已掃：等圖表週期轉多（空 → 多、IFVG+）再進場';
    else if(pos!==null&&pos>0.5)act='已轉多但在溢價區：不追多，等回到 50% 以下';
    else act='可找多單：止損在 '+px(swLo)+' 之外，目標 '+px(tgtUp);
  }
  const tone=b=>b===1?'buy':b===-1?'sell':'';
  return {tf:tfLabel,rows:[
    ['① 月線（背景）',bTxt(m.b)+'｜'+m.why+(m.b!==0&&w.b!==0&&m.b!==w.b?'｜與週線相反':''),tone(m.b)],
    ['① 週線（主方向）',bTxt(w.b)+'｜'+w.why,tone(w.b)],
    ['　 目標／失效','目標 '+px(w.tgt)+'｜失效 '+px(w.inv)+(wDead?'（已越過）':''),''],
    ['② 上方 BSL',px(bsl)+(bslNm?'  '+bslNm:''),'sell'],
    ['② 下方 SSL',px(ssl)+(sslNm?'  '+sslNm:''),'buy'],
    ['③ 掃流動性',swTxt,(bias===-1&&swUp)||(bias===1&&swDn)?'gold':''],
    ['④ 圖表週期',stTxt,'']
  ],act,actTone:tone(bias)};
}
