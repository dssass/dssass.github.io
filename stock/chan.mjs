/**
 * 纏論「頂底分型｜D1・4H・H1・15・5 包含與獨立K v5.1」網站版（V6.14）
 * 由使用者的 Pine v6 腳本逐段移植，規則不變：
 *  - 包含處理（向上取高高、向下取低低；方向未定先保留外包）、分型需「合併後」K 定案
 *  - 第三根收盤門檻（預設越過第一根中線）、相反分型中心至少相隔 4 根合併 K
 *  - 筆端點取真正極值（v4.6／v4.7／v5.1）、原典筆不成立（v4.2）
 *  - 中樞（三筆重疊）、延伸 9 筆升級、新中樞優先、預備中樞
 *  - 一買（MACD 柱面積＋價格幅度都縮小）、二買、三買、2+3、類二、獵犬、小轉大、掃前高／前低、三買轉弱
 *  - 下一層（區間套）共振／驗證：日線→4H、4H→1H、1H→15 分
 * 網站版差異：
 *  - 只畫與圖表週期相同的那一層（等同 Pine「只畫與圖表週期相同的那一層」開啟）
 *  - fib 與等高低點用圖表這一層（Pine 預設 fib 用日線層、等高低用 1h 層）
 *  - 下一層的狀態只用到「圖表上一根 K 收盤時」已經收盤的下一層 K（與 Pine 的執行順序相同）
 *  - 尚未收盤的最後一根 K 不參與判斷（等同 barstate.isconfirmed）
 * 只描述歷史資料的技術狀態，不構成投資建議。
 */
export const BUY='#16A34A',SELL='#DC2626';
export const LAYER={
  '1d':{lid:0,tag:'日',name:'日線',ink:'#E6C229',sec:86400,lower:'4h'},
  '4h':{lid:1,tag:'4H',name:'4 小時',ink:'#EC4899',sec:14400,lower:'1h'},
  '1h':{lid:2,tag:'1h',name:'1 小時',ink:'#7951B0',sec:3600,lower:'15m'},
  '15m':{lid:3,tag:'15分',name:'15 分',ink:'#14B8A6',sec:900,lower:'5m'},
  '5m':{lid:4,tag:'5分',name:'5 分',ink:'#F97316',sec:300,lower:null}
};
export const CHAN_DEFAULTS={
  useInclusion:true,strengthMode:'mid',snapEnds:true,showWeak:false,
  showZs:true,showBs:true,showPreview:true,showPreviewZs:true,zsReNew:true,zsUpgrade:true,
  showCls2:true,showCls2Break:true,showHound:true,showXzd:false,
  showSweep:true,sweepTol:0.3,showEq:true,eqTol:0.15,showFib:true,
  firstTransp:40,unconfTransp:70
};
const nn=v=>v!==null&&v!==undefined&&Number.isFinite(v);
export const px=v=>{if(!nn(v))return '—';const a=Math.abs(v),d=a>=1?2:a>=0.01?4:6;return v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});};

// ---------- MACD（Pine ta.ema：前 n 根以 SMA 起算） ----------
function pineEma(src,n){
  const o=new Array(src.length).fill(null),a=2/(n+1),q=[];let prev=null;
  for(let i=0;i<src.length;i++){const v=src[i];
    if(prev===null){q.push(v);if(q.length>n)q.shift();if(q.length===n&&q.every(nn)){prev=q.reduce((s,x)=>s+x,0)/n;o[i]=prev;}}
    else{prev=a*(nn(v)?v:0)+(1-a)*prev;o[i]=prev;}}
  return o;
}
export function macdHist(close){
  const f=pineEma(close,12),s=pineEma(close,26),m=close.map((_,i)=>nn(f[i])&&nn(s[i])?f[i]-s[i]:null),sg=pineEma(m,9);
  return m.map((v,i)=>nn(v)&&nn(sg[i])?v-sg[i]:null);
}

// ---------- f_engine：包含處理＋分型 ----------
function closeOk(O,a,c,side){
  const mid=(a.hi+a.lo)/2;
  if(O.strengthMode==='mid')return side===1?c.fc<mid:c.fc>mid;
  if(O.strengthMode==='hl')return side===1?c.fc<a.lo:c.fc>a.hi;
  return true;
}
const midOk=(a,c,side)=>{const mid=(a.hi+a.lo)/2;return side===1?c.fc<mid:c.fc>mid;};
function engineStep(E,b,hist,O){
  if(nn(hist)){E.cumP+=Math.max(hist,0);E.cumN+=Math.max(-hist,0);}
  const t=b.time,h=b.high,l=b.low,c=b.close;
  const ev={side:0,wSide:0};
  const mk=()=>({hi:h,lo:l,hiT:t,loT:t,seq:E.seq,fc:c,hiCP:E.cumP,hiCN:E.cumN,loCP:E.cumP,loCN:E.cumN});
  if(!E.bars.length)E.bars.push(mk());
  else{
    const last=E.bars[E.bars.length-1];
    const inc=O.useInclusion&&((h<=last.hi&&l>=last.lo)||(h>=last.hi&&l<=last.lo));
    if(inc){
      const mh=E.dir===1?Math.max(last.hi,h):E.dir===-1?Math.min(last.hi,h):Math.max(last.hi,h);
      const ml=E.dir===1?Math.max(last.lo,l):E.dir===-1?Math.min(last.lo,l):Math.min(last.lo,l);
      if(mh!==last.hi){last.hiT=t;last.hiCP=E.cumP;last.hiCN=E.cumN;}
      if(ml!==last.lo){last.loT=t;last.loCP=E.cumP;last.loCN=E.cumN;}
      last.hi=mh;last.lo=ml;last.fc=c;
    }else{
      if(h>last.hi&&l>last.lo)E.dir=1;else if(h<last.hi&&l<last.lo)E.dir=-1;
      E.seq+=1;E.bars.push(mk());
      if(E.bars.length>=4){
        const n=E.bars.length,a=E.bars[n-4],bb=E.bars[n-3],cc=E.bars[n-2];
        const shapeTop=bb.hi>a.hi&&bb.hi>cc.hi&&bb.lo>a.lo&&bb.lo>cc.lo;
        const shapeBot=bb.lo<a.lo&&bb.lo<cc.lo&&bb.hi<a.hi&&bb.hi<cc.hi;
        const top=shapeTop&&closeOk(O,a,cc,1),bot=shapeBot&&closeOk(O,a,cc,-1);
        const weakTop=shapeTop&&(O.strengthMode==='none'?!midOk(a,cc,1):!top);
        const weakBot=shapeBot&&(O.strengthMode==='none'?!midOk(a,cc,-1):!bot);
        if(top)Object.assign(ev,{side:1,price:bb.hi,t:bb.hiT,seq:bb.seq,cumP:bb.hiCP,cumN:bb.hiCN});
        else if(bot)Object.assign(ev,{side:-1,price:bb.lo,t:bb.loT,seq:bb.seq,cumP:bb.loCP,cumN:bb.loCN});
        if(weakTop)Object.assign(ev,{wSide:1,wPrice:bb.hi,wT:bb.hiT});
        else if(weakBot)Object.assign(ev,{wSide:-1,wPrice:bb.lo,wT:bb.loT});
      }
      while(E.bars.length>4)E.bars.shift();
    }
  }
  ev.srcT=t;ev.bHi=h;ev.bLo=l;ev.bCp=E.cumP;ev.bCn=E.cumN;ev.bSq=E.seq;
  return ev;
}

const biHi=(p,j)=>Math.max(p[j].price,p[j+1].price);
const biLo=(p,j)=>Math.min(p[j].price,p[j+1].price);
function hasFirst(ts,t0,t1){for(let i=ts.length-1;i>=0;i--){const t=ts[i];if(t<t0)break;if(t<=t1)return true;}return false;}
function segOk(p,t0,t1,dir){
  let i0=-1,i1=-1;const startSide=dir===-1?1:-1;
  for(let i=0;i<p.length;i++){const q=p[i];if(q.t>t1)break;if(q.t>=t0){if(i0<0&&q.side===startSide)i0=i;i1=i;}}
  if(i0>=0&&i1-i0>=3){const zg=Math.min(biHi(p,i0),biHi(p,i0+1),biHi(p,i0+2)),zd=Math.max(biLo(p,i0),biLo(p,i0+1),biLo(p,i0+2));return zg>zd;}
  return false;
}

// ---------- SwingState ----------
class Layer{
  constructor({tf,vis,lower,O}){
    const L=LAYER[tf];
    Object.assign(this,{tf,tfSec:L.sec,lid:L.lid,tag:L.tag,ink:L.ink,vis,O,lower:lower||null,lowerOn:!!lower,useZs:true,
      E:{bars:[],dir:0,seq:0,cumP:0,cumN:0},
      side:0,price:null,pivotTime:null,pivotSeq:null,seenSource:null,piv:[],zs:null,prev:null,searchFrom:0,finalK:0,
      l1Buy:null,l1Sell:null,wait2Buy:false,wait2Sell:false,pend3Buy:false,pend3Sell:false,p3zg:null,p3zd:null,s3zg:null,s3zd:null,p3Hi:null,s3Lo:null,
      lastBuy1T:null,lastSell1T:null,b1Ts:[],s1Ts:[],watch3Buy:false,watch3Sell:false,w3Hi:null,w3Lo:null,
      dry:false,inFinal:false,zsNew:false,after2Buy:false,after2Sell:false,last3:0,
      w2bBuy:false,w2bSell:false,w2bZg:null,w2bZd:null,w2sZg:null,w2sZd:null,w2bT:null,w2sT:null,w2bScan:false,w2sScan:false,
      dTxt:'',dBuy:false,dTr:0,dT:null,dP:null,
      sigs:[],infos:[],boxes:[],live:[],pvBox:null,fib:null,eq:[],eqLabels:[],eqMarks:[],rb:[],hist:null,cursor:0,bars:null});
  }
  sig(t,p,buy,txt,tr=0){
    if(this.dry){this.dTxt=txt;this.dBuy=buy;this.dTr=tr;this.dT=t;this.dP=p;}
    else if(this.vis)this.sigs.push({t,p,buy,txt,tr});
  }
  info(t,p,txt,color,above){if(this.vis&&!this.dry)this.infos.push({t,p,txt,color,above});}

  onBi(k){
    const O=this.O,tag=this.tag,ink=this.ink,s=this.piv[k],e=this.piv[k+1];
    const dir=e.price>s.price?1:-1,hi=Math.max(s.price,e.price),lo=Math.min(s.price,e.price);
    const area=dir===1?e.cumP-s.cumP:e.cumN-s.cumN,amp=hi-lo;
    if(O.showFib&&this.vis&&!this.dry)this.fib={t:e.t,f5:e.price-(e.price-s.price)*0.5,f6:e.price-(e.price-s.price)*0.618};
    if(O.showXzd&&this.lowerOn){
      const tol=this.tfSec*2,lt=dir===-1?this.lower.lastBuy1T:this.lower.lastSell1T;
      const had=lt!==null&&Math.abs(lt-e.t)<=tol;
      if(!had)this.info(e.t,e.price,tag+' 小轉大',ink,dir===1);
    }
    if(O.showSweep&&k>=1){
      const pp=this.piv[k-1].price;
      if(dir===1&&e.price>pp&&(e.price-pp)/pp*100<=O.sweepTol)this.info(e.t,e.price,tag+' 掃前高',SELL,true);
      if(dir===-1&&e.price<pp&&(pp-e.price)/pp*100<=O.sweepTol)this.info(e.t,e.price,tag+' 掃前低',BUY,false);
    }
    if(!this.useZs)return;
    let is2=false,is3=false,cls2=false,c2zg=null,c2zd=null;const tf=this.tfSec;
    if(dir===1&&this.watch3Buy){this.watch3Buy=false;if(hi<=this.w3Hi&&O.showBs)this.info(e.t,hi,tag+' 三買轉弱（未破前高）',SELL,true);}
    if(dir===-1&&this.watch3Sell){this.watch3Sell=false;if(lo>=this.w3Lo&&O.showBs)this.info(e.t,lo,tag+' 三賣轉弱（未破前低）',BUY,false);}
    if(dir===-1&&this.wait2Buy){this.wait2Buy=false;is2=lo>this.l1Buy;}
    if(dir===1&&this.wait2Sell){this.wait2Sell=false;is2=hi<this.l1Sell;}
    // 一買／一賣：離開中樞的筆創新極值，MACD 柱面積與價格幅度都比 b 段小
    if(this.zs&&!this.zs.used1){
      const z=this.zs;
      if(dir===-1&&nn(z.bDnArea)&&lo<z.dd&&lo<z.bDnExt&&area<z.bDnArea&&amp<z.bDnAmp){
        const trendBc=!!this.prev&&z.zg<this.prev.zd;
        z.used1=true;this.l1Buy=lo;this.wait2Buy=true;this.after2Buy=false;this.after2Sell=false;this.lastBuy1T=e.t;
        this.b1Ts.push(e.t);if(this.b1Ts.length>100)this.b1Ts.shift();
        if(O.showBs){const conf=this.lowerOn&&hasFirst(this.lower.b1Ts,e.t-2*tf,e.t+2*tf);
          this.sig(e.t,lo,true,tag+(trendBc?' 一買':' 類一買')+(conf?'｜共振':'？未確認'),conf?O.firstTransp:O.unconfTransp);}
      }
      if(dir===1&&nn(z.bUpArea)&&hi>z.gg&&hi>z.bUpExt&&area<z.bUpArea&&amp<z.bUpAmp){
        const trendBc=!!this.prev&&z.zd>this.prev.zg;
        z.used1=true;this.l1Sell=hi;this.wait2Sell=true;this.after2Buy=false;this.after2Sell=false;this.lastSell1T=e.t;
        this.s1Ts.push(e.t);if(this.s1Ts.length>100)this.s1Ts.shift();
        if(O.showBs){const conf=this.lowerOn&&hasFirst(this.lower.s1Ts,e.t-2*tf,e.t+2*tf);
          this.sig(e.t,hi,false,tag+(trendBc?' 一賣':' 類一賣')+(conf?'｜共振':'？未確認'),conf?O.firstTransp:O.unconfTransp);}
      }
    }
    // 中樞：延伸、結束（第三類點）或新生
    let tryNew=false,reNew=false;
    if(this.zs&&this.zs.active){
      const z=this.zs,outUp=lo>z.zg,outDn=hi<z.zd;
      if(!outUp&&!outDn){
        z.count+=1;z.gg=Math.max(z.gg,hi);z.dd=Math.min(z.dd,lo);z.right=e.t;
        if(z.box&&!this.dry)z.box.right=e.t;
        if(z.count===9&&O.showZs)this.info(z.left,z.zg,tag+' 中樞延伸 9 筆，級別升級',ink,true);
        if(z.count>=9&&O.zsUpgrade){z.active=false;this.searchFrom=k+1;}
        const zm=(z.zg+z.zd)/2;
        if(dir===-1&&z.dir===1&&lo>=z.zd&&lo<=zm&&(this.after2Buy||z.after3===1)){cls2=true;c2zg=z.zg;c2zd=z.zd;}
        if(dir===1&&z.dir===-1&&hi<=z.zg&&hi>=zm&&(this.after2Sell||z.after3===-1)){cls2=true;c2zg=z.zg;c2zd=z.zd;}
      }else{
        z.active=false;this.searchFrom=k;
        if(outUp&&dir===-1){is3=true;this.last3=1;this.pend3Buy=true;this.p3zg=z.zg;this.p3zd=z.zd;}
        if(outDn&&dir===1){is3=true;this.last3=-1;this.pend3Sell=true;this.s3zg=z.zg;this.s3zd=z.zd;}
        if(O.zsReNew&&k-2>=0&&nn(z.formed)&&this.piv[k-2].t>=z.formed){
          const p=this.piv,rzg=Math.min(biHi(p,k-2),biHi(p,k-1),biHi(p,k)),rzd=Math.max(biLo(p,k-2),biLo(p,k-1),biLo(p,k));
          if(rzg>rzd&&(rzd>z.zg||rzg<z.zd)){
            reNew=true;tryNew=true;this.searchFrom=k-2;z.right=p[k-2].t;
            if(z.box&&!this.dry)z.box.right=z.right;
          }
        }
      }
    }else tryNew=true;
    if(tryNew&&k-2>=this.searchFrom){
      const p=this.piv,zg=Math.min(biHi(p,k-2),biHi(p,k-1),biHi(p,k)),zd=Math.max(biLo(p,k-2),biLo(p,k-1),biLo(p,k));
      if(zg>zd){
        const gg=Math.max(biHi(p,k-2),biHi(p,k-1),biHi(p,k)),dd=Math.min(biLo(p,k-2),biLo(p,k-1),biLo(p,k)),left=p[k-2].t;
        const nz={zg,zd,gg,dd,left,right:e.t,count:3,dir:0,active:true,used1:false,bDnArea:null,bDnAmp:null,bDnExt:null,bUpArea:null,bUpAmp:null,bUpExt:null,formed:e.t,after3:0,box:null};
        if(k-3>=0){
          nz.dir=p[k-2].price>p[k-3].price?1:-1;
          for(let j=k-3;j>=Math.max(0,k-4);j--){
            const ps=p[j],pe=p[j+1];
            if(pe.price<ps.price&&nz.bDnArea===null){nz.bDnArea=pe.cumN-ps.cumN;nz.bDnAmp=ps.price-pe.price;nz.bDnExt=pe.price;}
            else if(pe.price>ps.price&&nz.bUpArea===null){nz.bUpArea=pe.cumP-ps.cumP;nz.bUpAmp=pe.price-ps.price;nz.bUpExt=pe.price;}
          }
        }
        if(this.zs){
          if(this.last3===1&&zd>this.zs.zg)nz.after3=1;
          else if(this.last3===-1&&zg<this.zs.zd)nz.after3=-1;
        }
        const m0=(zg+zd)/2;
        if(dir===-1&&nz.dir===1&&lo>=zd&&lo<=m0&&(this.after2Buy||nz.after3===1)){cls2=true;c2zg=zg;c2zd=zd;}
        if(dir===1&&nz.dir===-1&&hi<=zg&&hi>=m0&&(this.after2Sell||nz.after3===-1)){cls2=true;c2zg=zg;c2zd=zd;}
        if(O.showZs&&this.vis&&!this.dry){nz.box={left,right:e.t,zg,zd};this.boxes.push(nz.box);}
        if(this.zs){
          const old=this.zs;
          if(O.showZs){
            if(zd>old.zg)this.info(left,zg,tag+' 中樞新生↑',ink,true);
            else if(zg<old.zd)this.info(left,zd,tag+' 中樞新生↓',ink,false);
            else if(dd<=old.gg&&gg>=old.dd)this.info(left,zg,tag+' 中樞擴展',ink,true);
          }
          if(this.pend3Buy&&zd>this.p3zg&&!reNew)this.pend3Buy=false;
          if(this.pend3Sell&&zg<this.s3zd&&!reNew)this.pend3Sell=false;
        }
        this.prev=this.zs;this.zs=nz;this.zsNew=true;
      }
    }
    // 三買／三賣驗證（區間套）
    let sfx3='',tr3=0;
    if(is3){
      if(dir===-1){this.watch3Buy=true;this.w3Hi=s.price;this.p3Hi=s.price;}
      else{this.watch3Sell=true;this.w3Lo=s.price;this.s3Lo=s.price;}
      let done3=false;
      for(let j=k+2;j<this.piv.length;j++){const pj=this.piv[j].price;if((dir===-1&&pj>s.price)||(dir===1&&pj<s.price))done3=true;}
      if(done3){if(dir===-1)this.pend3Buy=false;else this.pend3Sell=false;}
      const ok=this.lowerOn&&segOk(this.lower.piv,s.t-tf,e.t+tf,dir);
      const res3=ok&&hasFirst(dir===-1?this.lower.b1Ts:this.lower.s1Ts,s.t-tf,e.t+2*tf);
      sfx3=!ok?'（未驗證）':res3?'｜共振':'';tr3=ok?0:O.unconfTransp;
    }
    // 類二驗證與目標
    let sfx2='',tr2=0,tgt2='';
    const useCls2=cls2&&O.showCls2&&!is2;
    if(useCls2){
      const res2=this.lowerOn&&hasFirst(dir===-1?this.lower.b1Ts:this.lower.s1Ts,s.t-tf,e.t+2*tf);
      sfx2=res2?'｜共振':'（未驗證）';tr2=res2?0:O.unconfTransp;tgt2='→'+px(dir===-1?c2zg:c2zd);
      if(dir===-1){this.w2bBuy=true;this.w2bT=e.t;this.w2bScan=true;this.w2bZg=c2zg;this.w2bZd=c2zd;}
      else{this.w2bSell=true;this.w2sT=e.t;this.w2sScan=true;this.w2sZg=c2zg;this.w2sZd=c2zd;}
    }
    if(is2){if(dir===-1)this.after2Buy=true;else this.after2Sell=true;}
    if(O.showBs){
      if(dir===-1){
        if(is2&&is3)this.sig(e.t,lo,true,tag+' 2+3買'+sfx3,tr3);
        else if(is2)this.sig(e.t,lo,true,tag+' 二買');
        else if(is3&&useCls2)this.sig(e.t,lo,true,tag+' 三買＋類二買'+sfx3+tgt2,tr3);
        else if(is3)this.sig(e.t,lo,true,tag+' 三買'+sfx3,tr3);
        else if(useCls2)this.sig(e.t,lo,true,tag+' 類二買'+sfx2+tgt2,tr2);
      }else{
        if(is2&&is3)this.sig(e.t,hi,false,tag+' 2+3賣'+sfx3,tr3);
        else if(is2)this.sig(e.t,hi,false,tag+' 二賣');
        else if(is3&&useCls2)this.sig(e.t,hi,false,tag+' 三賣＋類二賣'+sfx3+tgt2,tr3);
        else if(is3)this.sig(e.t,hi,false,tag+' 三賣'+sfx3,tr3);
        else if(useCls2)this.sig(e.t,hi,false,tag+' 類二賣'+sfx2+tgt2,tr2);
      }
    }
  }

  /** 分型一確認就判斷：用狀態副本跑還沒定案的筆。 */
  preview(){
    this.live=[];this.pvBox=null;
    if(!this.vis)return;
    const O=this.O,last=this.piv.length-2;
    if(!(this.useZs&&O.showPreview&&last>=this.finalK&&last>=0))return;
    const c=Object.assign(Object.create(Layer.prototype),this);
    c.dry=true;c.zsNew=false;
    if(this.zs)c.zs={...this.zs};
    if(this.prev)c.prev={...this.prev};
    c.b1Ts=this.b1Ts.slice();c.s1Ts=this.s1Ts.slice();
    for(let k=this.finalK;k<=last;k++){
      c.dTxt='';c.onBi(k);
      if(c.dTxt&&O.showBs)this.live.push({t:c.dT,p:c.dP,buy:c.dBuy,txt:c.dTxt,tr:c.dTr,preview:true});
    }
    if(O.showPreviewZs&&O.showZs&&c.zsNew&&c.zs&&c.zs.active)
      this.pvBox={left:c.zs.left,right:this.piv[this.piv.length-1].t,zg:c.zs.zg,zd:c.zs.zd};
  }

  checkEq(n){
    const O=this.O,f=this.piv[n];
    for(let back=2;back<=6&&n-back>=0;back+=2){
      const q=this.piv[n-back];
      if(q.side===f.side&&Math.abs(f.price-q.price)/q.price*100<=O.eqTol){
        const lv=f.side===1?Math.max(f.price,q.price):Math.min(f.price,q.price);
        this.eq.push({t1:q.t,t2:null,lv,side:f.side,open:true});
        this.eqLabels.push({t:f.t,lv,side:f.side});
        break;
      }
    }
    const open=this.eq.filter(x=>x.open);
    while(open.length>40){const d=open.shift();this.eq.splice(this.eq.indexOf(d),1);}
  }

  ingest(ev){
    const O=this.O;
    if(!nn(ev.srcT)||(this.seenSource!==null&&ev.srcT<=this.seenSource))return 0;
    this.seenSource=ev.srcT;
    if(O.snapEnds){this.rb.push({hi:ev.bHi,lo:ev.bLo,cp:ev.bCp,cn:ev.bCn,t:ev.srcT,sq:ev.bSq});if(this.rb.length>3000)this.rb.shift();}
    if(O.showWeak&&ev.wSide)this.info(ev.wT,ev.wPrice,this.tag+' 中繼',this.ink,ev.wSide===1);
    const side=ev.side;if(!side)return 0;
    const price=ev.price,anchor=ev.t,pivotTime=ev.t,pivotSeq=ev.seq;
    if(this.side===0){
      Object.assign(this,{side,price,pivotTime:anchor,pivotSeq});
      this.piv.push({price,t:anchor,side,cumP:ev.cumP,cumN:ev.cumN,st:pivotTime,sq:pivotSeq});
      return side;
    }
    if(!(anchor>this.pivotTime))return 0;
    if(side===this.side){
      const more=side===1?price>this.price:price<this.price;
      if(more){
        Object.assign(this,{price,pivotTime:anchor,pivotSeq});
        Object.assign(this.piv[this.piv.length-1],{price,t:anchor,cumP:ev.cumP,cumN:ev.cumN,st:pivotTime,sq:pivotSeq});
        this.preview();return side;
      }
      return 0;
    }
    let cPrice=price,cAnchor=anchor,cSrcT=pivotTime,cSeq=pivotSeq,cCp=ev.cumP,cCn=ev.cumN,pMoved=false;
    if(O.snapEnds&&this.piv.length&&this.rb.length){
      const P=this.piv[this.piv.length-1],np0=this.piv.length;
      const loSq=np0>=2&&nn(this.piv[np0-2].sq)?this.piv[np0-2].sq+4:null;
      // 1) 目前端點移到這一筆真正的極值（與筆起點相隔 ≥ 4 根合併 K）
      let bi=-1,bv=P.price;
      for(let i=0;i<this.rb.length;i++){const r=this.rb[i];
        if(r.t<pivotTime&&nn(r.sq)&&(loSq===null||r.sq>=loSq)){const v=P.side===1?r.hi:r.lo;if((P.side===1&&v>bv)||(P.side===-1&&v<bv)){bv=v;bi=i;}}}
      if(bi>=0){
        const r=this.rb[bi];pMoved=true;
        Object.assign(P,{price:bv,st:r.t,sq:r.sq,t:r.t,cumP:r.cp,cumN:r.cn});
        this.price=P.price;this.pivotTime=P.t;this.pivotSeq=P.sq;
      }
      // 2) 新端點＝目前端點到新分型之間真正的極值
      if(nn(P.st)){
        let bj=-1,bw=price;
        for(let i=0;i<this.rb.length;i++){const r=this.rb[i];
          if(r.t>P.st&&r.t<=pivotTime&&nn(r.sq)){const v=side===1?r.hi:r.lo;if((side===1&&v>bw)||(side===-1&&v<bw)){bw=v;bj=i;}}}
        if(bj>=0){const r=this.rb[bj];cPrice=bw;cSrcT=r.t;cSeq=r.sq;cAnchor=r.t;cCp=r.cp;cCn=r.cn;}
      }
    }
    const validDir=side===1?cPrice>this.price:cPrice<this.price;
    const enough=nn(this.pivotSeq)&&nn(cSeq)&&cSeq-this.pivotSeq>=4;
    const np=this.piv.length;
    const breaksStart=np>=2&&(side===-1?cPrice<this.piv[np-2].price:cPrice>this.piv[np-2].price);
    if(!enough&&breaksStart){
      // 原典：筆不成立，撤掉最後一個端點，前一個端點延伸到新的極值
      this.piv.pop();
      Object.assign(this.piv[this.piv.length-1],{price:cPrice,t:cAnchor,cumP:cCp,cumN:cCn,st:cSrcT,sq:cSeq});
      Object.assign(this,{side,price:cPrice,pivotTime:cAnchor,pivotSeq:cSeq});
      this.preview();return side;
    }
    if(validDir&&enough){
      if(O.snapEnds&&this.piv.length){const pst=this.piv[this.piv.length-1].st;if(nn(pst))while(this.rb.length&&this.rb[0].t<=pst)this.rb.shift();}
      Object.assign(this,{side,price:cPrice,pivotTime:cAnchor,pivotSeq:cSeq});
      this.piv.push({price:cPrice,t:cAnchor,side,cumP:cCp,cumN:cCn,st:cSrcT,sq:cSeq});
      const n=this.piv.length;
      while(this.finalK<=n-4){
        this.inFinal=true;this.onBi(this.finalK);this.inFinal=false;
        if(O.showEq&&this.vis)this.checkEq(this.finalK+1);
        this.finalK+=1;
      }
      this.preview();return side;
    }
    if(pMoved)this.preview();
    return 0;
  }

  /** 每根已收盤的 K：獵犬、類二後突破、等高低被掃。 */
  watch(bars,i){
    const O=this.O,b=bars[i],tag=this.tag;
    if(this.useZs&&O.showHound){
      if(this.pend3Buy&&nn(this.p3Hi)&&b.high>this.p3Hi)this.pend3Buy=false;
      if(this.pend3Sell&&nn(this.s3Lo)&&b.low<this.s3Lo)this.pend3Sell=false;
      if(this.pend3Buy&&b.close<this.p3zg){this.pend3Buy=false;this.sig(b.time,b.high,false,tag+' 獵犬賣點→'+px(this.p3zd));}
      if(this.pend3Sell&&b.close>this.s3zd){this.pend3Sell=false;this.sig(b.time,b.low,true,tag+' 獵犬買點→'+px(this.s3zg));}
    }
    if(this.useZs&&O.showCls2&&O.showCls2Break){
      if(this.w2bBuy){
        let a=-1;
        if(b.time>this.w2bT){a=i;if(this.w2bScan)while(a-1>=0&&bars[a-1].time>this.w2bT)a--;}
        this.w2bScan=false;
        for(let j=a;a>=0&&j<=i;j++){
          if(bars[j].close>this.w2bZg){this.w2bBuy=false;this.sig(bars[j].time,bars[j].low,true,tag+' 類二買後突破 ZG');break;}
          else if(bars[j].close<this.w2bZd){this.w2bBuy=false;break;}
        }
      }
      if(this.w2bSell){
        let a=-1;
        if(b.time>this.w2sT){a=i;if(this.w2sScan)while(a-1>=0&&bars[a-1].time>this.w2sT)a--;}
        this.w2sScan=false;
        for(let j=a;a>=0&&j<=i;j++){
          if(bars[j].close<this.w2sZd){this.w2bSell=false;this.sig(bars[j].time,bars[j].high,false,tag+' 類二賣後跌破 ZD');break;}
          else if(bars[j].close>this.w2sZg){this.w2bSell=false;break;}
        }
      }
    }
    for(const q of this.eq){
      if(q.open&&((q.side===1&&b.high>q.lv)||(q.side===-1&&b.low<q.lv))){q.open=false;q.t2=b.time;this.eqMarks.push({t:b.time,lv:q.lv,side:q.side});}
    }
  }

  /** 處理一根來源 K。 */
  step(i){
    const b=this.bars[i];
    const ev=engineStep(this.E,b,this.hist[i],this.O);
    return this.ingest(ev);
  }
  /** 把這一層推進到「收盤時間 ≤ t」的 K。 */
  advanceTo(t){
    while(this.cursor<this.bars.length&&this.bars[this.cursor].time+this.tfSec<=t){this.step(this.cursor);this.cursor++;}
  }
}

/**
 * 計算圖表這一層（以及下一層）。
 * @param bars       圖表週期的 K（{time(秒),date,open,high,low,close}）
 * @param tf         '1d' | '4h' | '1h' | '15m'
 * @param lowerBars  下一層的 K（沒有就 null）
 * @param onBar      每根已收盤 K 處理完後呼叫（給高低點保護／SMC 等同一根 K 的計算用）
 */
export function computeChan({bars,tf,lowerBars=null,opts={},now=Date.now()/1000}){
  const O={...CHAN_DEFAULTS,...opts};
  let lower=null;
  const lowerTf=LAYER[tf].lower;
  if(lowerTf&&lowerBars&&lowerBars.length>40){
    lower=new Layer({tf:lowerTf,vis:false,O});
    lower.bars=lowerBars;lower.hist=macdHist(lowerBars.map(x=>x.close));
  }
  const L=new Layer({tf,vis:true,lower,O});
  L.bars=bars;L.hist=macdHist(bars.map(x=>x.close));
  const sec=LAYER[tf].sec;
  let confirmed=bars.length;
  while(confirmed>0&&bars[confirmed-1].time+sec>now)confirmed--;
  for(let i=0;i<confirmed;i++){
    if(lower)lower.advanceTo(bars[i].time);
    L.step(i);
    L.watch(bars,i);
  }
  return {layer:L,lower,confirmed,lowerTf:lower?lowerTf:null,lowerBars:lower?lowerBars.length:0};
}
