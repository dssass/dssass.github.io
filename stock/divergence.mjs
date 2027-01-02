// This Source Code Form is subject to the terms of the Mozilla Public License 2.0 at https://mozilla.org/MPL/2.0/
// Original: "Divergence for Many Indicators v4" (TradingView Pine Script) © LonesomeTheBlue
// 網站版：由 Pine 逐段移植成 JavaScript，本檔沿用 MPL 2.0。
/**
 * 多指標背離（V7.7，V7.8 起精簡）。規則和參數照原腳本的預設值：
 *  - 轉折點用收盤價、左右各 5 根；往回最多看 10 個轉折、100 根
 *  - 原腳本有 10 個指標；V7.8 起只用 RSI、MACD、OBV、MFI，MACD 柱和 CMF 可以加開，其餘關閉
 *    （等同在原腳本的設定裡取消勾選，規則不變）
 *  - 只找一般背離（Regular）；起點是前一根（等確認），兩端之間價格和指標都不能穿過連線
 *  - 下一個轉折出現之前，新的背離會取代上一個同方向的標記
 * 與原腳本的差異：沒有外部指標、均線、警示；負背離的深藍在深色背景看不到，改成藍紫。
 */
import {C as PAL} from './theme.mjs?v=7.90';
export const DIV={prd:5,maxpp:10,maxbars:100,keepPivots:20,maxDraw:400};
const NAMES=['MACD','Hist','RSI','Stoch','CCI','MOM','OBV','VWMACD','CMF','MFI'];
/** 固定會看的四個，和可以加開的兩個。 */
export const DIV_MAIN=['RSI','MACD','OBV','MFI'],DIV_EXTRA={divHist:'Hist',divCmf:'CMF'};
const ORDER=[...DIV_MAIN,'Hist','CMF',...NAMES];
/** 哪些指標一起背離時代表什麼（站主整理）。 */
export const DIV_MEANING=[[['RSI','MACD'],'價格與趨勢動能減弱'],[['RSI','OBV'],'價格動能與成交量出現背離'],[['MACD','MFI'],'趨勢動能與量價強度出現背離'],[['OBV','MFI'],'兩種量價指標同時背離'],[DIV_MAIN,'多項技術指標共同發出警訊']];
/** 這次背離符合哪幾列；四項都有時只取最後一列。 */
export function divMeaning(names){const hit=DIV_MEANING.filter(([set])=>set.every(n=>names.includes(n)));return hit.some(([set])=>set===DIV_MAIN)?hit.slice(-1):hit;}
const POS_TX='#000',NEG_TX='#fff';

// ---------- 指標（和 Pine 內建函式同樣的起算方式）----------
const ok=Number.isFinite,NA=NaN;
/** 最近 n 個有值的平均：Pine 的 sma 會略過 na。 */
function sma(a,n){const o=Array(a.length).fill(NA),q=[];let s=0;a.forEach((v,i)=>{if(!ok(v))return;q.push(v);s+=v;if(q.length>n)s-=q.shift();if(q.length===n)o[i]=q.reduce((x,y)=>x+y,0)/n;});return o;}
/** ema／rma：第一個值用 sma，之後遞迴。 */
function smooth(a,n,k){const o=Array(a.length).fill(NA);let e=NA,s=0,c=0;a.forEach((v,i)=>{if(!ok(v))return;if(c<n){s+=v;if(++c===n)e=s/n;}else e=k*v+(1-k)*e;if(c===n)o[i]=e;});return o;}
const ema=(a,n)=>smooth(a,n,2/(n+1)),rma=(a,n)=>smooth(a,n,1/n);
const roll=(a,n,f)=>a.map((_,i)=>i<n-1?NA:f(a.slice(i-n+1,i+1)));
const ratio=(up,dn)=>!ok(up)||!ok(dn)?NA:dn===0?100:up===0?0:100-100/(1+up/dn);

export function divIndicators(bars){
  const C=bars.map(b=>b.close),H=bars.map(b=>b.high),L=bars.map(b=>b.low),V=bars.map(b=>ok(b.volume)?b.volume:NA);
  const ch=C.map((v,i)=>i?v-C[i-1]:NA);
  const f=ema(C,12),s=ema(C,26),macd=C.map((_,i)=>f[i]-s[i]),sig=ema(macd,9),hist=macd.map((v,i)=>v-sig[i]);
  const ru=rma(ch.map(v=>ok(v)?Math.max(v,0):NA),14),rd=rma(ch.map(v=>ok(v)?Math.max(-v,0):NA),14),rsi=ru.map((u,i)=>ratio(u,rd[i]));
  const hh=roll(H,14,w=>Math.max(...w)),ll=roll(L,14,w=>Math.min(...w)),stoch=sma(C.map((v,i)=>hh[i]>ll[i]?100*(v-ll[i])/(hh[i]-ll[i]):NA),3);
  const cci=roll(C,10,w=>{const m=w.reduce((x,y)=>x+y,0)/10,d=w.reduce((x,y)=>x+Math.abs(y-m),0)/10;return d?(w[9]-m)/(0.015*d):NA;});
  const mom=C.map((v,i)=>i>=10?v-C[i-10]:NA);
  let acc=0;const obv=C.map((_,i)=>{if(!ok(V[i]))return NA;if(ok(ch[i]))acc+=Math.sign(ch[i])*V[i];return acc;});
  const vwma=n=>{const a=sma(C.map((v,i)=>v*V[i]),n),b=sma(V,n);return a.map((v,i)=>b[i]?v/b[i]:NA);};
  const vf=vwma(12),vs=vwma(26),vwmacd=vf.map((v,i)=>v-vs[i]);
  const mv=sma(C.map((v,i)=>H[i]>L[i]?((v-L[i])-(H[i]-v))/(H[i]-L[i])*V[i]:NA),21),v21=sma(V,21),cmf=mv.map((v,i)=>v21[i]?v/v21[i]:NA);
  const up=roll(C.map((v,i)=>ch[i]>0?v*V[i]:ch[i]<=0?0:NA),14,w=>w.reduce((x,y)=>x+y,0)),dn=roll(C.map((v,i)=>ch[i]<0?v*V[i]:ch[i]>=0?0:NA),14,w=>w.reduce((x,y)=>x+y,0));
  const mfi=up.map((u,i)=>u===0&&dn[i]===0?NA:ratio(u,dn[i]));
  return [macd,hist,rsi,stoch,cci,mom,obv,vwmacd,cmf,mfi];
}

/** 轉折：中間那根是左右 n 根裡最高（低）；同價時取最後一根（Pine 的做法）。 */
function pivot(a,i,n,sign){const c=i-n;if(c<n)return NA;for(let j=c-n;j<=i;j++){if(j===c)continue;const d=(a[j]-a[c])*sign;if(j<c?d>0:d>=0)return NA;}return a[c];}

/** 回傳 {lines:[{i1,i2,p1,p2,pos}], labels:[{i,p,rows,names,pos}]}，i 是 K 棒索引；use 是要看的指標名稱。 */
export function computeDivergence(bars,use=DIV_MAIN,P=DIV){
  const C=bars.map(b=>b.close),src=divIndicators(bars),N=bars.length;
  const side={1:{piv:[],lines:[],labels:[],lastN:0,replace:false},'-1':{piv:[],lines:[],labels:[],lastN:0,replace:false}}; // 1＝正背離（低點），-1＝負背離（高點）
  // sign 1：指標墊高、價格破低；-1：指標降低、價格過高
  const find=(a,i,sign,piv)=>{
    if(i<1||!((a[i]-a[i-1])*sign>0||(C[i]-C[i-1])*sign>0))return 0;
    for(const q of piv.slice(0,P.maxpp)){
      const len=i-q.at+P.prd;if(q.at===0||len>P.maxbars)break;
      if(!(len>5&&(a[i-1]-a[i-len])*sign>0&&(C[i-1]-q.v)*sign<0))continue;
      const s1=(a[i-1]-a[i-len])/(len-1),s2=(C[i-1]-C[i-len])/(len-1);
      let l1=a[i-1]-s1,l2=C[i-1]-s2,pass=true;
      for(let y=2;y<len;y++){if((a[i-y]-l1)*sign<0||(C[i-y]-l2)*sign<0){pass=false;break;}l1-=s1;l2-=s2;}
      if(pass)return len;
    }
    return 0;
  };
  for(let i=0;i<N;i++){
    for(const sg of [1,-1]){const S=side[sg],v=pivot(C,i,P.prd,-sg);
      if(ok(v)){S.piv.unshift({at:i,v});if(S.piv.length>P.keepPivots)S.piv.pop();S.replace=false;S.lastN=0;}}
    const seen=[],txt={1:[],'-1':[]},cleared={};
    for(let k=0;k<src.length;k++)if(use.includes(NAMES[k]))for(const sg of [1,-1]){
      const S=side[sg],len=find(src[k],i,sg,S.piv);if(!len)continue;
      txt[sg].push(NAMES[k]);
      if(seen.includes(len))continue;seen.push(len);
      if(!cleared[sg]){cleared[sg]=true;if(S.replace&&S.lastN>0&&S.lines.length>=S.lastN){S.lines.length-=S.lastN;S.labels.pop();}if(S.replace)S.lastN=0;}
      S.lines.push({i1:i-len,i2:i-1,p1:C[i-len],p2:C[i-1],pos:sg===1});S.lastN++;S.replace=true;
    }
    for(const sg of [1,-1])if(txt[sg].length){const b=bars[i],q=bars[i-1];
      side[sg].labels.push({i,p:sg===1?Math.min(b.low,q.low):Math.max(b.high,q.high),rows:[...txt[sg],String(txt[sg].length)],names:[...txt[sg]].sort((x,y)=>ORDER.indexOf(x)-ORDER.indexOf(y)),pos:sg===1});}
  }
  const cut=(k,at)=>[...side[1][k],...side[-1][k]].sort((a,b)=>a[at]-b[at]).slice(-P.maxDraw);
  return {lines:cut('lines','i2'),labels:cut('labels','i')};
}

const FONT='600 10.5px Inter,"Noto Sans TC",system-ui,sans-serif',ROW=12.5;
export function divergenceOverlay(D){
  return {tags:D.labels.map(t=>({i:t.i,p:t.p,pos:t.pos,need:t.rows.length*ROW+14})),over(c,g){
    const {x,y,i0,i1}=g;c.save();c.lineWidth=2;
    for(const l of D.lines){if(l.i2<i0-1||l.i1>i1+1)continue;c.strokeStyle=l.pos?PAL.divPos:PAL.divNeg;c.beginPath();c.moveTo(x(l.i1),y(l.p1));c.lineTo(x(l.i2),y(l.p2));c.stroke();}
    c.font=FONT;c.textAlign='center';c.textBaseline='middle';
    for(const t of D.labels){if(t.i<i0||t.i>i1)continue; // 和 tvchart 留空間的範圍一致，才不會壓到說明
     
      const w=Math.max(...t.rows.map(r=>c.measureText(r).width))+10,h=t.rows.length*ROW+5,xx=x(t.i),yy=y(t.p),top=t.pos?yy+6:yy-6-h;
      c.fillStyle=t.pos?PAL.divPos:PAL.divNeg;c.beginPath();c.roundRect?c.roundRect(xx-w/2,top,w,h,3):c.rect(xx-w/2,top,w,h);c.fill();
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-4,t.pos?top:top+h);c.lineTo(xx+4,t.pos?top:top+h);c.closePath();c.fill();
      c.fillStyle=t.pos?POS_TX:NEG_TX;t.rows.forEach((r,k)=>c.fillText(r,xx,top+3+ROW*(k+.5)));}
    c.restore();
  }};
}
