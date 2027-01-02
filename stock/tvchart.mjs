/**
 * TradingView 風格主圖（V6.12）：K 棒＋成交量＋疊加線＋交易標記＋持倉價位線。
 * 互動：十字游標、拖曳平移、滾輪縮放（以游標為中心）、雙擊回到最新。
 * 只負責畫圖，不計算任何訊號。
 */
import {C} from './theme.mjs?v=7.90';
const FONT='11px Inter,"Noto Sans TC",system-ui,sans-serif';
const isNum=v=>v!==null&&v!==undefined&&Number.isFinite(v);

export function fmtPrice(v,ref=v){
  if(!isNum(v))return '—';
  const a=Math.abs(isNum(ref)?ref:v),d=a>=1?2:a>=0.01?4:6;
  return v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
}
export function fmtVol(v){
  if(!isNum(v))return '—';
  return v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(1)+'K':String(Math.round(v));
}
function niceStep(raw){
  const p=10**Math.floor(Math.log10(raw)),f=raw/p;
  return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;
}

/**
 * @param {HTMLElement} wrap  內含 canvas 與 .tv-legend 的容器
 * @param {object} opt
 *   bars:[{date,open,high,low,close,volume}]
 *   lines:[{data,color,width,dash}]           疊加線（與 bars 同長）
 *   bands:[{upper,lower,color}]               兩線之間的填色
 *   markers:[{index,kind:'buy'|'sell'}]
 *   levels:[{price,color,label}]              水平價位線（進場、停損）
 *   volume:boolean
 *   initialCount:number                        預設可視 K 棒數
 *   legend:(i)=>html                           十字游標所在 K 棒的圖例
 */
export function createTVChart(wrap,opt){
  const canvas=wrap.querySelector('canvas'),legendEl=wrap.querySelector('.tv-legend');
  // 價格軸感應區：手指放在這裡時不捲動頁面，改為縮放價格
  const axisHit=document.createElement('div');axisHit.className='tv-axis-hit';wrap.appendChild(axisHit);
  let o=opt,N=o.bars.length;
  const v={count:Math.min(N,o.initialCount||150),offset:null,hover:null,geo:null,yMan:null,mark:null};
  const rightPad=()=>-Math.max(Math.min(o.rightBars||3,Math.round(v.count*0.2)),Math.round(v.count*0.06),3);
  const clamp=()=>{
    v.count=Math.max(Math.min(15,N),Math.min(N,Math.round(v.count)));
    if(v.offset===null)v.offset=rightPad();
    const lo=-Math.round(v.count*0.6),hi=Math.max(lo,N-1-Math.min(10,N-1));
    v.offset=Math.max(lo,Math.min(hi,Math.round(v.offset)));
  };

  function draw(){
    clamp();
    const rect=wrap.getBoundingClientRect(),W=Math.max(rect.width,280),H=Math.max(rect.height,260),dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.floor(W*dpr)||canvas.height!==Math.floor(H*dpr)){canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);}
    const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.font=FONT;
    const {bars}=o,count=v.count,end=N-1-v.offset,s=end-count+1;
    const i0=Math.max(0,s),i1=Math.min(N-1,end);
    // 價格範圍（含開啟中的疊加線）
    let lo=Infinity,hi=-Infinity;
    for(let i=i0;i<=i1;i++){lo=Math.min(lo,bars[i].low);hi=Math.max(hi,bars[i].high);
      for(const l of o.lines||[]){const x=l.data[i];if(isNum(x)){lo=Math.min(lo,x);hi=Math.max(hi,x);}}}
    for(const L of o.levels||[])if(isNum(L.price)){lo=Math.min(lo,L.price);hi=Math.max(hi,L.price);}
    {const span=hi-lo;for(const p of o.fitPrices?.()||[])if(isNum(p)&&p>lo-span*0.45&&p<hi+span*0.45){lo=Math.min(lo,p);hi=Math.max(hi,p);}}
    if(!isFinite(lo)){lo=0;hi=1;}if(lo===hi){lo-=1;hi+=1;}
    const range=hi-lo;hi+=range*0.07;lo-=range*(o.volume?0.20:0.07);
    // 掛在 K 棒上下方的標籤（o.tags：{i,p,need 像素,pos}）要放得下，也不要壓到左上角的說明
    if(o.tags&&!v.yMan){const ph=Math.max(120,H-32-(o.pane?Math.round(H*(o.paneRatio||0.2)):0)),st=(W-70)/count,lw=legendEl?.offsetWidth||0,lh=legendEl?.offsetHeight||0,lo0=lo,hi0=hi,cap=(hi-lo)*0.6;
      for(let r=0;r<2;r++)for(const t of o.tags){if(t.i<i0||t.i>i1)continue;
        const k=Math.min(.45,(t.need+(!t.pos&&(t.i-s)*st<lw+30?lh:0))/ph);
        if(t.pos)lo=Math.max(lo0-cap,Math.min(lo,(t.p-k*hi)/(1-k)));else hi=Math.min(hi0+cap,Math.max(hi,(t.p-k*lo)/(1-k)));}}
    if(v.yMan){lo=v.yMan.lo;hi=v.yMan.hi;}
    // 版面：右側價格軸、下方時間軸
    const labW=Math.max(c.measureText(fmtPrice(hi)).width,c.measureText(fmtPrice(lo)).width);
    const padR=Math.max(62,Math.ceil(labW)+18),padB=26,padT=6;
    const paneH=o.pane?Math.round((H-padB-padT)*(o.paneRatio||0.2)):0,paneGap=o.pane?8:0;
    const plotW=W-padR,plotH=H-padB-padT-paneH-paneGap,step=plotW/count;
    const x=i=>(i-s+0.5)*step,y=p=>padT+(hi-p)/(hi-lo)*plotH,py2p=yy=>hi-(yy-padT)/plotH*(hi-lo);
    axisHit.style.width=padR+'px';axisHit.style.height=(H-padB)+'px';
    v.geo={lo,hi,W,H,padR,padB,padT,plotW,plotH,step,s,end,py2p,x,y,i0,i1,bars,paneH};

    // 格線＋價格刻度
    const tick=niceStep((hi-lo)/Math.max(2,plotH/55));
    c.lineWidth=1;c.textAlign='left';
    for(let p=Math.ceil(lo/tick)*tick;p<=hi;p+=tick){const yy=Math.round(y(p))+.5;
      c.strokeStyle=C.grid;c.beginPath();c.moveTo(0,yy);c.lineTo(plotW,yy);c.stroke();
      c.fillStyle=C.axis;c.fillText(fmtPrice(p),plotW+8,yy+4);}
    // 時間刻度：固定以全域索引為間距，平移時標籤不跳動
    const every=Math.max(1,Math.ceil(95/step)),intraday=(bars[0]?.date||'').length>10;
    c.textAlign='center';
    let prevYear=null;
    for(let i=Math.ceil(Math.max(i0,0)/every)*every;i<=i1;i+=every){
      const xx=Math.round(x(i))+.5,d=bars[i].date||'';
      c.strokeStyle=C.grid;c.beginPath();c.moveTo(xx,padT);c.lineTo(xx,H-padB);c.stroke();
      const yr=d.slice(0,4);let lab;
      if(intraday)lab=d.slice(5,10).replace('-','/')+' '+d.slice(11,16);
      else lab=(prevYear!==null&&yr!==prevYear)?yr:d.slice(5,10).replace('-','/');
      prevYear=yr;
      if(xx>24&&xx<plotW-24){c.fillStyle=C.axis;c.fillText(lab,xx,H-9);}
    }
    // 軸線
    c.strokeStyle=C.axisLine;c.beginPath();c.moveTo(plotW+.5,0);c.lineTo(plotW+.5,H);c.moveTo(0,H-padB+.5);c.lineTo(W,H-padB+.5);c.stroke();

    c.save();c.beginPath();c.rect(0,padT,plotW,plotH);c.clip();
    // 浮水印：商品和週期，淡到不影響看 K 棒
    if(o.watermark&&plotW>300){const [a,b]=o.watermark,fs=Math.min(64,plotW/Math.max(8,a.length*.72));c.fillStyle=C.mark;c.textAlign='center';
      c.font=`600 ${fs}px Inter,"Noto Sans TC",system-ui,sans-serif`;c.fillText(a,plotW/2,padT+plotH*.46);
      if(b){c.font=`500 ${Math.max(13,fs*.34)}px Inter,"Noto Sans TC",system-ui,sans-serif`;c.fillText(b,plotW/2,padT+plotH*.46+fs*.62);}c.font=FONT;}
    for(const f of o.under||[])f(c,v.geo);
    // 成交量（主圖底部 18%）
    if(o.volume){
      let vmax=0;for(let i=i0;i<=i1;i++)vmax=Math.max(vmax,bars[i].volume||0);
      if(vmax>0){const vh=plotH*0.18,base=padT+plotH,bw=Math.max(1,step*0.72);
        for(let i=i0;i<=i1;i++){const b=bars[i];if(!b.volume)continue;const h=b.volume/vmax*vh;
          c.fillStyle=b.close>=b.open?C.upVol:C.downVol;c.fillRect(x(i)-bw/2,base-h,bw,h);}}
    }
    // 通道填色
    for(const band of o.bands||[]){
      c.fillStyle=band.color;const pts=[];
      for(let i=Math.max(0,i0-1);i<=Math.min(N-1,i1+1);i++){const u=band.upper[i],l=band.lower[i];
        if(isNum(u)&&isNum(l))pts.push([x(i),y(u),y(l)]);
        else if(pts.length){fillBand(c,pts);pts.length=0;}}
      if(pts.length)fillBand(c,pts);
    }
    // 疊加線
    for(const l of o.lines||[]){
      c.strokeStyle=l.color;c.lineWidth=l.width||1.4;c.setLineDash(l.dash||[]);c.beginPath();let st=false;
      for(let i=Math.max(0,i0-1);i<=Math.min(N-1,i1+1);i++){const val=l.data[i];
        if(!isNum(val)){st=false;continue;}const xx=x(i),yy=y(val);if(!st){c.moveTo(xx,yy);st=true;}else c.lineTo(xx,yy);}
      c.stroke();c.setLineDash([]);
    }
    // K 棒
    const bw=Math.max(1,step*0.72);
    for(let i=i0;i<=i1;i++){const b=bars[i],up=b.close>=b.open,col=up?C.up:C.down,xx=x(i);
      c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1;
      c.beginPath();c.moveTo(Math.round(xx)+.5,y(b.high));c.lineTo(Math.round(xx)+.5,y(b.low));c.stroke();
      const top=y(Math.max(b.open,b.close)),bh=Math.max(1,Math.abs(y(b.open)-y(b.close)));
      if(bw>=3)c.fillRect(xx-bw/2,top,bw,bh);else c.fillRect(Math.round(xx),top,1,bh);}
    // 交易標記
    for(const m of o.markers||[]){if(m.index<i0||m.index>i1)continue;const b=bars[m.index],buy=m.kind==='buy',xx=x(m.index);
      const sz=Math.max(4,Math.min(7,step*0.45)),yy=buy?y(b.low)+8:y(b.high)-8;
      c.fillStyle=buy?C.up:C.down;c.beginPath();
      if(buy){c.moveTo(xx,yy);c.lineTo(xx-sz,yy+sz*1.5);c.lineTo(xx+sz,yy+sz*1.5);}
      else{c.moveTo(xx,yy);c.lineTo(xx-sz,yy-sz*1.5);c.lineTo(xx+sz,yy-sz*1.5);}
      c.closePath();c.fill();}
    // 價位線（進場、停損）
    for(const L of o.levels||[]){if(!isNum(L.price))continue;const yy=Math.round(y(L.price))+.5;
      c.strokeStyle=L.color;c.setLineDash([6,4]);c.lineWidth=1;c.beginPath();c.moveTo(0,yy);c.lineTo(plotW,yy);c.stroke();c.setLineDash([]);
      if(L.label){c.font='600 11px Inter,"Noto Sans TC",system-ui,sans-serif';const tw=c.measureText(L.label).width;
        c.fillStyle=L.color;c.fillRect(plotW-tw-14,yy-17,tw+10,16);c.fillStyle='#fff';c.textAlign='left';c.fillText(L.label,plotW-tw-9,yy-5);c.font=FONT;}}
    for(const f of o.over||[])f(c,v.geo);
    o.tool?.draw(c,v.geo);
    // 最新價虛線
    const last=bars[N-1],mk=v.mark??last.close,lastCol=mk>=last.open?C.up:C.down,ly=Math.round(y(mk))+.5;
    c.strokeStyle=lastCol;c.setLineDash([1,3]);c.beginPath();c.moveTo(0,ly);c.lineTo(plotW,ly);c.stroke();c.setLineDash([]);
    c.restore();
    if(o.pane){const top=padT+plotH+paneGap;
      c.strokeStyle=C.axisLine;c.beginPath();c.moveTo(0,top-paneGap/2+.5);c.lineTo(W,top-paneGap/2+.5);c.stroke();
      c.save();c.beginPath();c.rect(0,top,W,paneH);c.clip();o.pane(c,v.geo,top,paneH);c.restore();}

    // 右軸標籤：價位線、最新價
    const axisTag=(p,bg,fg='#fff')=>{const yy=y(p);if(yy<padT||yy>padT+plotH)return;c.fillStyle=bg;c.fillRect(plotW+1,yy-9,padR-2,18);c.fillStyle=fg;c.textAlign='left';c.fillText(fmtPrice(p),plotW+7,yy+4);};
    for(const L of o.levels||[])if(isNum(L.price))axisTag(L.price,L.color);
    c.font='600 11px Inter,"Noto Sans TC",system-ui,sans-serif';axisTag(mk,lastCol,C.onMark);c.font=FONT;
    // 最新價下面：這根 K 棒還剩多久收盤
    {const t=o.closeIn?.(),yy=y(mk);if(t&&yy>=padT&&yy<=padT+plotH-24){c.fillStyle=lastCol;c.fillRect(plotW+1,yy+9,padR-2,15);c.fillStyle=C.onMark;c.textAlign='left';c.fillText(t,plotW+7,yy+20);}}

    // 十字游標
    const h=v.hover;
    if(h&&h.px>=0&&h.px<=plotW&&h.py>=padT&&h.py<=H-padB){
      const hi2=Math.max(i0,Math.min(i1,s+Math.floor(h.px/step))),cx=Math.round(x(hi2))+.5,cy=Math.round(h.py)+.5;
      c.strokeStyle=C.cross;c.setLineDash([4,4]);c.lineWidth=1;c.beginPath();c.moveTo(cx,padT);c.lineTo(cx,H-padB);c.moveTo(0,cy);c.lineTo(plotW,cy);c.stroke();c.setLineDash([]);
      if(h.py<=padT+plotH){c.fillStyle=C.crossBg;c.fillRect(plotW+1,cy-9,padR-2,18);c.fillStyle='#fff';c.textAlign='left';c.fillText(fmtPrice(py2p(h.py)),plotW+7,cy+4);}
      const dl=bars[hi2].date||'',tw=c.measureText(dl).width+14,bx=Math.max(0,Math.min(plotW-tw,cx-tw/2));
      c.fillStyle=C.crossBg;c.fillRect(bx,H-padB+1,tw,padB-2);c.fillStyle='#fff';c.textAlign='center';c.fillText(dl,bx+tw/2,H-9);
      setLegend(hi2);
    }else setLegend(N-1);
    if(o.tags&&legendEl&&legendEl.offsetHeight!==v.legendH){v.legendH=legendEl.offsetHeight;req();} // 說明多一行時重排一次標籤
    o.onDraw?.(v.geo);
  }
  function fillBand(c,pts){
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts)c.lineTo(p[0],p[1]);
    for(let k=pts.length-1;k>=0;k--)c.lineTo(pts[k][0],pts[k][2]);c.closePath();c.fill();
  }
  let lastLegend=-1;
  function setLegend(i){if(!legendEl||!o.legend)return;if(i===lastLegend&&legendEl.dataset.v===String(o._ver))return;lastLegend=i;legendEl.dataset.v=String(o._ver);legendEl.innerHTML=o.legend(i);}

  // ---- 縮放／平移 ----
  function zoom(f,px=null){
    const g=v.geo;if(!g)return;
    const old=v.count,next=Math.max(Math.min(15,N),Math.min(N,Math.round(old*f)));if(next===old)return;
    const frac=px===null?1:Math.min(1,Math.max(0,px/g.plotW));
    const anchor=g.s+frac*old,ns=anchor-frac*next;
    v.count=next;v.offset=N-1-(ns+next-1);draw();
  }
  function reset(){v.count=Math.min(N,o.initialCount||150);v.offset=null;v.yMan=null;draw();}
  function resetY(){v.yMan=null;draw();}
  /** 價格軸縮放：以價格 anchor 為中心，把可視價格範圍放大／縮小 f 倍。 */
  function yScale(f,anchor=null){
    const g=v.geo;if(!g)return;const lo=g.lo,hi=g.hi,a=anchor===null?(lo+hi)/2:anchor;
    let nlo=a-(a-lo)*f,nhi=a+(hi-a)*f;if(!(nhi-nlo>1e-9)||!isFinite(nlo+nhi))return;
    v.yMan={lo:nlo,hi:nhi};draw();
  }
  let raf=0;const req=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});};

  let drag=null;const ptrs=new Map();let pinch=null,lastTap=null;
  const pos=ev=>{const r=wrap.getBoundingClientRect();return {px:ev.clientX-r.left,py:ev.clientY-r.top};};
  const inAxis=p=>v.geo&&p.px>v.geo.plotW&&p.py<v.geo.H-v.geo.padB;
  const onDown=ev=>{if(ev.button!==0&&ev.pointerType==='mouse')return;const p=pos(ev);
    ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d0:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),count0:v.count};drag=null;wrap.classList.add('dragging');return;}
    if(!inAxis(p)&&v.geo&&o.tool?.down(p,v.geo)){drag={tool:true,id:ev.pointerId};try{wrap.setPointerCapture(ev.pointerId);}catch{}v.hover=p;req();return;}
    if(inAxis(p)){drag={axis:true,y:ev.clientY,lo:v.geo.lo,hi:v.geo.hi,moved:true,id:ev.pointerId};wrap.classList.add('dragging');try{wrap.setPointerCapture(ev.pointerId);}catch{}return;}
    drag={x:ev.clientX,y:ev.clientY,off:v.offset,lo:v.geo?.lo,hi:v.geo?.hi,moved:false,id:ev.pointerId};v.hover=p;req();};
  const onMove=ev=>{
    const p=pos(ev);
    if(ptrs.has(ev.pointerId))ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    if(pinch&&ptrs.size>=2&&v.geo){const [a,b]=[...ptrs.values()],d=Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),r=wrap.getBoundingClientRect();
      zoom((pinch.count0*pinch.d0/d)/v.count,(a.x+b.x)/2-r.left);return;}
    if(v.geo&&(!drag||drag.tool)&&o.tool?.move(p,v.geo,!!drag)){v.hover=p;req();return;}
    if(drag?.axis&&v.geo){const dy=ev.clientY-drag.y,f=Math.exp(dy/(v.geo.plotH*0.6)),c=(drag.lo+drag.hi)/2,r=(drag.hi-drag.lo)*f;
      v.yMan={lo:c-r/2,hi:c+r/2};req();return;}
    if(drag&&v.geo){const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
      if(Math.abs(dx)>3||(v.yMan&&Math.abs(dy)>3)){if(!drag.moved){drag.moved=true;wrap.classList.add('dragging');try{wrap.setPointerCapture(drag.id);}catch{}}
        if(Math.abs(dx)>3||drag.xMoved){drag.xMoved=true;v.offset=drag.off+Math.round(dx/v.geo.step);}
        if(v.yMan){const ppp=(drag.hi-drag.lo)/v.geo.plotH;v.yMan={lo:drag.lo+dy*ppp,hi:drag.hi+dy*ppp};}}}
    if(!drag)wrap.style.cursor=inAxis(p)?'ns-resize':'';
    v.hover=p;req();
  };
  const onUp=ev=>{
    if(ev){ptrs.delete(ev.pointerId);if(ptrs.size<2&&pinch){pinch=null;wrap.classList.remove('dragging');}}
    if(drag?.tool){drag=null;o.tool?.up(ev?pos(ev):v.hover||{px:0,py:0});return;}
    // 觸控雙擊：圖表區回到最新，價格軸恢復自動範圍
    if(ev&&ev.type==='pointerup'&&ev.pointerType==='touch'&&drag&&!drag.moved&&!drag.axis){const t=Date.now(),p=pos(ev);
      if(lastTap&&t-lastTap.t<320&&Math.hypot(p.px-lastTap.px,p.py-lastTap.py)<30){if(inAxis(p))resetY();else reset();lastTap=null;}else lastTap={t,px:p.px,py:p.py};}
    if(ev&&ev.type==='pointerup'&&ev.pointerType==='touch'&&drag?.axis){const t=Date.now(),p=pos(ev);
      if(lastTap&&t-lastTap.t<320){resetY();lastTap=null;}else lastTap={t,px:p.px,py:p.py};}
    if(drag?.moved)wrap.classList.remove('dragging');drag=null;};
  const onLeave=()=>{if(!drag){v.hover=null;req();}};
  /** 滾輪縮放量跟著滾動距離走：滑鼠滾一格約 5%。觸控板一次會送出很多小訊號，照次數算會衝太快。 */
  let wheelAcc=0;
  const wheelStep=(ev,d)=>{let px=d*(ev.deltaMode===1?33:ev.deltaMode===2?300:1);if(ev.ctrlKey&&Math.abs(px)<50)px*=5;return Math.max(-120,Math.min(120,px))*Math.log(1.05)/100;};
  const onWheel=ev=>{
    ev.preventDefault();
    const pp=pos(ev);
    if(v.geo&&(inAxis(pp)||ev.shiftKey||ev.altKey)){const g=v.geo;const f=Math.exp(wheelStep(ev,ev.deltaY||ev.deltaX));yScale(f,inAxis(pp)?null:g.py2p(pp.py));return;}
    if(Math.abs(ev.deltaX)>Math.abs(ev.deltaY)&&!ev.ctrlKey){if(v.geo){v.offset-=Math.round(ev.deltaX/v.geo.step);req();}return;}
    const z=wheelStep(ev,ev.deltaY);if(z*wheelAcc<0)wheelAcc=0; // 換方向就重新累計
    wheelAcc=Math.max(-.3,Math.min(.3,wheelAcc+z));
    if(Math.round(v.count*Math.exp(wheelAcc))!==v.count){zoom(Math.exp(wheelAcc),pos(ev).px);wheelAcc=0;}
  };
  const onDbl=ev=>{if(o.tool&&o.tool.tool!=='cursor')return;if(inAxis(pos(ev)))resetY();else reset();};
  wrap.addEventListener('pointerdown',onDown);wrap.addEventListener('pointermove',onMove);
  wrap.addEventListener('pointerup',onUp);wrap.addEventListener('pointercancel',onUp);wrap.addEventListener('pointerleave',ev=>{if(ev.pointerType==='mouse')onLeave();});
  wrap.addEventListener('wheel',onWheel,{passive:false});wrap.addEventListener('dblclick',onDbl);
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(req):null;ro?.observe(wrap);

  o._ver=1;draw();
  return {
    setCount(n){v.count=n;v.offset=null;v.yMan=null;draw();},
    setView(w){if(!w)return;v.count=w.count;v.offset=w.offset;v.yMan=w.yMan;draw();},
    /** 即時價：更新最新價線；inBar 時一併更新最後一根 K 棒。 */
    setMark(p,inBar){v.mark=p;const b=o.bars[N-1];if(inBar&&b){b.close=p;b.high=Math.max(b.high,p);b.low=Math.min(b.low,p);lastLegend=-1;}req();},
    image(){const k=document.createElement('canvas');k.width=canvas.width;k.height=canvas.height;const c=k.getContext('2d');c.fillStyle=C.bg;c.fillRect(0,0,k.width,k.height);c.drawImage(canvas,0,0);return k;},
    geo:()=>v.geo,
    draw:req,zoom,reset,resetY,yScale,view:()=>({count:v.count,offset:v.offset,yMan:v.yMan}),
    update(next){const keep=N===next.bars.length;o={...o,...next,_ver:(o._ver||0)+1};N=o.bars.length;if(!keep){v.yMan=null;v.offset=null;v.count=Math.min(N,o.initialCount||150);}lastLegend=-1;draw();},
    destroy(){ro?.disconnect();wrap.removeEventListener('wheel',onWheel);}
  };
}
