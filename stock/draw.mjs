/**
 * 畫線工具（V7.0）：趨勢線、水平線、矩形、斐波那契、筆刷、文字、量測。
 * 座標存「時間＋價格」，換週期或縮放後位置不變；依商品存在瀏覽器。
 */
import {C} from './theme.mjs?v=7.90';
const KEY='alphaSimDrawings',FONT='12px Inter,"Noto Sans TC",system-ui,sans-serif';
const FIB=[0,0.236,0.382,0.5,0.618,0.786,1];
const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');return d&&typeof d==='object'?d:{};}catch{return {};}};
const prefs={magnet:false,lock:false,hide:false};
const hist=new Map(); // 每個商品的復原／重做

export function createDrawer({sym,bars,sec,fmt,wrap,redraw,onState}){
  const all=read();let items=Array.isArray(all[sym])?all[sym]:[],tool='cursor',cur=null,sel=-1,drag=null,ruler=null;
  if(!hist.has(sym))hist.set(sym,{u:[],r:[]});const H=hist.get(sym);
  const save=()=>{const d=read();if(items.length)d[sym]=items;else delete d[sym];try{localStorage.setItem(KEY,JSON.stringify(d));}catch{}};
  const snap=()=>JSON.stringify(items);
  const commit=before=>{H.u.push(before);if(H.u.length>60)H.u.shift();H.r=[];save();emit();};
  const emit=()=>onState?.({tool,...prefs,undo:H.u.length>0,redo:H.r.length>0,count:items.length});
  const N=bars.length;
  const t2i=t=>{const last=bars[N-1].time;if(t>=last)return N-1+(t-last)/sec;if(t<=bars[0].time)return (t-bars[0].time)/sec;
    let lo=0,hi=N-1;while(lo<hi){const m=(lo+hi+1)>>1;if(bars[m].time<=t)lo=m;else hi=m-1;}return lo+(t-bars[lo].time)/(bars[lo+1].time-bars[lo].time);};
  const i2t=i=>{if(i>=N-1)return bars[N-1].time+(i-N+1)*sec;if(i<=0)return bars[0].time+i*sec;const k=Math.floor(i);return bars[k].time+(i-k)*(bars[k+1].time-bars[k].time);};
  const at=(p,g)=>{let i=g.s-0.5+p.px/g.step,price=g.py2p(p.py);
    if(tool!=='brush')i=Math.round(i);
    if(prefs.magnet&&tool!=='brush'){const b=bars[Math.max(0,Math.min(N-1,Math.round(i)))];let best=14;
      for(const v of [b.open,b.high,b.low,b.close]){const d=Math.abs(g.y(v)-p.py);if(d<best){best=d;price=v;}}}
    return {t:i2t(i),p:price};};
  const xy=(q,g)=>[g.x(t2i(q.t)),g.y(q.p)];
  const segD=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/L));return Math.hypot(px-a[0]-k*dx,py-a[1]-k*dy);};
  const dist=(d,p,g)=>{const P=d.pts.map(q=>xy(q,g));
    if(d.type==='hline')return Math.abs(P[0][1]-p.py);
    if(d.type==='text'){const w=(d.text||'').length*13+8;return p.px>=P[0][0]-4&&p.px<=P[0][0]+w&&Math.abs(P[0][1]-p.py)<=11?0:99;}
    if(d.type==='rect'){const [a,b]=P,c=[b[0],a[1]],e=[a[0],b[1]];return Math.min(segD(p.px,p.py,a,c),segD(p.px,p.py,c,b),segD(p.px,p.py,b,e),segD(p.px,p.py,e,a));}
    if(d.type==='fib'){const x0=Math.min(P[0][0],P[1][0]);if(p.px<x0-4)return 99;return Math.min(...FIB.map(f=>Math.abs(P[1][1]+(P[0][1]-P[1][1])*f-p.py)));}
    let m=99;for(let k=1;k<P.length;k++)m=Math.min(m,segD(p.px,p.py,P[k-1],P[k]));return m;};
  const pick=(p,g)=>{if(prefs.hide)return -1;for(let k=items.length-1;k>=0;k--)if(dist(items[k],p,g)<=7)return k;return -1;};
  const handle=(d,p,g)=>d.type==='brush'?-1:d.pts.findIndex(q=>{const [a,b]=xy(q,g);return Math.abs((d.type==='hline'?p.px:a)-p.px)<=9&&Math.abs(b-p.py)<=9&&d.type!=='hline'&&d.type!=='text';});
  function finish(){if(!cur)return;const d=cur;cur=null;delete d.p0;
    if(d.type==='ruler'){ruler=d;}else{const b=snap();items.push(d);sel=items.length-1;commit(b);}
    setTool('cursor');}
  function askText(q,g){const [x,y]=xy(q,g),el=document.createElement('input');el.className='dk-textin';el.maxLength=60;el.placeholder='輸入文字，按 Enter';el.style.left=Math.max(4,Math.min(x,g.plotW-190))+'px';el.style.top=(y-15)+'px';
    let done=false;const end=ok=>{if(done)return;done=true;const v=el.value.trim();el.remove();if(ok&&v){const b=snap();items.push({type:'text',pts:[q],text:v});commit(b);}redraw();};
    el.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter')end(true);if(e.key==='Escape')end(false);});
    el.addEventListener('blur',()=>end(true));el.addEventListener('pointerdown',e=>e.stopPropagation());wrap.appendChild(el);setTimeout(()=>el.focus(),0);setTool('cursor');}
  function setTool(t){tool=t;if(t!=='cursor'){sel=-1;ruler=null;}else cur=null;wrap.style.touchAction=t==='cursor'?'':'none';wrap.classList.toggle('drawing',t!=='cursor');emit();redraw();}

  function shape(c,g,d,on){
    const P=d.pts.map(q=>xy(q,g)),col=on?C.sel:C.draw;c.strokeStyle=col;c.fillStyle=col;c.lineWidth=on?2:1.5;c.font=FONT;c.textAlign='left';c.setLineDash([]);
    if(d.type==='hline'){const y=Math.round(P[0][1])+.5;c.beginPath();c.moveTo(0,y);c.lineTo(g.plotW,y);c.stroke();c.fillText(fmt(d.pts[0].p),6,y-5);return;}
    if(d.type==='text'){c.fillText(d.text,P[0][0],P[0][1]+4);if(on){c.lineWidth=1;c.strokeRect(P[0][0]-4,P[0][1]-11,c.measureText(d.text).width+8,21);}return;}
    if(d.type==='brush'){c.lineJoin='round';c.beginPath();P.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke();return;}
    const [a,b]=P;
    if(d.type==='line'){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();}
    if(d.type==='rect'){c.globalAlpha=.13;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.globalAlpha=1;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);}
    if(d.type==='fib'){const x0=Math.min(a[0],b[0]),x1=g.plotW;c.lineWidth=1;
      for(const f of FIB){const y=b[1]+(a[1]-b[1])*f,p=d.pts[1].p+(d.pts[0].p-d.pts[1].p)*f;c.globalAlpha=f===.5||f===.618?1:.55;c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();c.fillText(`${f}  ${fmt(p)}`,x0+4,y-4);}
      c.globalAlpha=.5;c.setLineDash([4,4]);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([]);c.globalAlpha=1;}
    if(d.type==='ruler'){const dp=d.pts[1].p-d.pts[0].p,up=dp>=0,k=up?'63,182,139':'229,98,94',n=Math.round(t2i(d.pts[1].t)-t2i(d.pts[0].t));
      c.fillStyle=`rgba(${k},.16)`;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.strokeStyle=`rgb(${k})`;c.lineWidth=1;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
      const s=`${up?'+':''}${fmt(dp,d.pts[0].p)}（${up?'+':''}${(dp/d.pts[0].p*100).toFixed(2)}%）  ${n} 根`,w=c.measureText(s).width+16,mx=Math.max(4,Math.min(g.plotW-w-4,(a[0]+b[0])/2-w/2)),my=up?Math.max(g.padT+4,Math.min(a[1],b[1])-28):Math.min(g.padT+g.plotH-26,Math.max(a[1],b[1])+6);
      c.fillStyle=`rgb(${k})`;c.fillRect(mx,my,w,22);c.fillStyle=C.onMark;c.fillText(s,mx+8,my+15);}
    if(on&&d.type!=='ruler')for(const q of P){c.fillStyle=C.bg;c.beginPath();c.arc(q[0],q[1],4.5,0,7);c.fill();c.lineWidth=1.5;c.stroke();}
  }
  const api={
    draw(c,g){c.save();if(!prefs.hide)items.forEach((d,k)=>shape(c,g,d,k===sel));if(cur)shape(c,g,cur,false);if(ruler)shape(c,g,ruler,false);c.restore();},
    /** 回傳 true 表示這次按下由畫線工具接手（圖表不要平移）。 */
    down(p,g){
      if(p.px>g.plotW||p.py>g.padT+g.plotH)return false;
      if(tool==='cursor'){ruler=null;const k=pick(p,g);if(k<0){if(sel>=0){sel=-1;redraw();}return false;}sel=k;redraw();if(prefs.lock)return false;
        drag={k,h:handle(items[k],p,g),from:at(p,g),orig:structuredClone(items[k].pts),before:snap(),p0:p,moved:false};return true;}
      const q=at(p,g);
      if(cur){cur.pts[1]=q;finish();return true;}
      if(tool==='hline'){const b=snap();items.push({type:'hline',pts:[q]});sel=items.length-1;commit(b);setTool('cursor');return true;}
      if(tool==='text'){askText(q,g);return true;}
      cur={type:tool,pts:tool==='brush'?[q]:[q,{...q}]};cur.p0=p;drag={draw:true};return true;},
    move(p,g,pressed){
      if(cur){const q=at(p,g);if(cur.type==='brush'){if(pressed)cur.pts.push(q);}else cur.pts[1]=q;return true;}
      if(drag&&!drag.draw){if(!drag.moved&&Math.hypot(p.px-drag.p0.px,p.py-drag.p0.py)<4)return true;drag.moved=true;const q=at(p,g),d=items[drag.k];
        if(drag.h>=0)d.pts[drag.h]=q;else{const di=t2i(q.t)-t2i(drag.from.t),dp=q.p-drag.from.p;d.pts=drag.orig.map(o=>({t:i2t(t2i(o.t)+di),p:o.p+dp}));}return true;}
      return tool!=='cursor';},
    up(p){
      if(cur){const c0=cur.p0;if(cur.type==='brush'){if(cur.pts.length>1)finish();else cur=null;}
        else if(Math.hypot(p.px-c0.px,p.py-c0.py)>6)finish();}
      else if(drag?.moved)commit(drag.before);
      drag=null;redraw();},
    setTool,toggle(k){prefs[k]=!prefs[k];if(k==='hide')sel=-1;emit();redraw();},
    remove(){if(sel<0||prefs.lock)return false;const b=snap();items.splice(sel,1);sel=-1;commit(b);redraw();return true;},
    clear(){if(!items.length)return;const b=snap();items=[];sel=-1;commit(b);redraw();},
    undo(){if(!H.u.length)return;H.r.push(snap());items=JSON.parse(H.u.pop());sel=-1;save();emit();redraw();},
    redo(){if(!H.r.length)return;H.u.push(snap());items=JSON.parse(H.r.pop());sel=-1;save();emit();redraw();},
    escape(){if(tool!=='cursor'||cur){cur=null;setTool('cursor');return true;}if(sel>=0||ruler){sel=-1;ruler=null;redraw();return true;}return false;},
    get tool(){return tool;},emit
  };
  return api;
}
