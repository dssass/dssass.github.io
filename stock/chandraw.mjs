/**
 * 把 chan.mjs／chanx.mjs 的結果畫到 tvchart 上（V6.14）。
 * 圖層、顏色、文字照 Pine 腳本：買點綠 #16A34A、賣點紅 #DC2626、BB／IFVG 紫 #A855F7、IDM／OTE 金 #F59E0B。
 */
import {BUY,SELL,px} from './chan.mjs?v=7.90';
import {ink as tone} from './theme.mjs?v=7.90';
const BB='#A855F7',GOLD='#F59E0B',RANGE='#3B82F6',EQ='#F59E0B',MUTE='#94A3B8';
const FONT='11px Inter,"Noto Sans TC",system-ui,sans-serif',BOLD='600 12px Inter,"Noto Sans TC",system-ui,sans-serif';
export function rgba(hex,transp=0){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${(1-transp/100).toFixed(3)})`;}

/** 標籤：dir 'up'＝標在點的下方、箭頭朝上（買）；'down'＝在上方（賣）；'ll'／'ul'＝無底色文字。 */
function makeLabeler(c,g){
  const used=[];
  const hit=r=>used.some(u=>r.x<u.x+u.w&&r.x+r.w>u.x&&r.y<u.y+u.h&&r.y+r.h>u.y);
  return function label(x,y,text,{dir='up',bg=null,fg='#fff',font=BOLD,gap=6}={}){
    c.font=font;const tw=c.measureText(text).width,w=tw+12,h=font===BOLD?19:16;
    let r;
    for(let k=0;k<6;k++){
      if(dir==='up')r={x:x-w/2,y:y+gap+6+k*(h+2),w,h};
      else if(dir==='down')r={x:x-w/2,y:y-gap-6-h-k*(h+2),w,h};
      else if(dir==='ll')r={x:x+2,y:y-h-2-k*(h-2),w,h};
      else if(dir==='ul')r={x:x+2,y:y+2+k*(h-2),w,h};
      else r={x:x-w-2,y:y-h/2-k*(h-2),w,h};
      if(!hit(r))break;
    }
    used.push(r);
    if(bg){
      c.fillStyle=bg;c.beginPath();c.roundRect?c.roundRect(r.x,r.y,r.w,r.h,3):c.rect(r.x,r.y,r.w,r.h);c.fill();
      if(dir==='up'||dir==='down'){c.beginPath();const ay=dir==='up'?r.y:r.y+r.h;c.moveTo(x-4,ay);c.lineTo(x+4,ay);c.lineTo(x,dir==='up'?ay-5:ay+5);c.closePath();c.fill();}
    }
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,r.x+r.w/2,r.y+r.h/2+0.5);c.textBaseline='alphabetic';
  };
}

/**
 * R：{chan, st, flags, ink, tIndex(t)→i}
 * flags：bi, bs, nw, smc, range, eq, fib, pin
 */
export function chanOverlays(R){
  const {chan,st,flags}=R,L=chan?.layer,ink=tone(L?.ink||'#E6C229'),ti=R.tIndex;
  const under=(c,g)=>{
    const {x,y,plotW,i0,i1,step}=g,xr=plotW;
    c.save();
    // 中樞框與中軸
    if(L&&flags.bi){
      for(const z of L.boxes){const a=ti(z.left),b=ti(z.right);if(b<i0-1||a>i1+1)continue;
        const xa=x(a),xb=x(b),ya=y(z.zg),yb=y(z.zd);
        c.fillStyle=rgba(ink,88);c.fillRect(xa,ya,xb-xa,yb-ya);c.strokeStyle=rgba(ink,35);c.lineWidth=1;c.strokeRect(xa,ya,xb-xa,yb-ya);
        c.setLineDash([5,4]);c.strokeStyle=rgba(ink,40);c.beginPath();c.moveTo(xa,(ya+yb)/2);c.lineTo(xb,(ya+yb)/2);c.stroke();c.setLineDash([]);}
      if(L.pvBox){const z=L.pvBox,xa=x(ti(z.left)),ya=y(z.zg),yb=y(z.zd);
        c.fillStyle=rgba(ink,93);c.fillRect(xa,ya,xr-xa,yb-ya);c.setLineDash([5,4]);c.strokeStyle=rgba(ink,30);c.strokeRect(xa,ya,xr-xa,yb-ya);
        c.setLineDash([2,3]);c.strokeStyle=rgba(ink,45);c.beginPath();c.moveTo(xa,(ya+yb)/2);c.lineTo(xr,(ya+yb)/2);c.stroke();c.setLineDash([]);
        c.font=FONT;c.fillStyle=ink;c.textAlign='left';c.fillText(`${L.tag} 預備中樞  ZG ${px(z.zg)}／ZD ${px(z.zd)}`,xa+4,ya+13);}
    }
    // 包含K線範圍
    if(st&&flags.range)for(const r of st.ranges){if(r.right<i0-1||r.left>i1+1)continue;
      const xa=x(r.left),xb=x(r.right);c.fillStyle=rgba(RANGE,93);c.fillRect(xa,y(r.top),xb-xa,y(r.bot)-y(r.top));
      c.setLineDash([2,3]);c.strokeStyle=rgba(RANGE,40);c.strokeRect(xa,y(r.top),xb-xa,y(r.bot)-y(r.top));c.setLineDash([]);}
    // SMC：FVG／IFVG、OB／BB
    if(st&&flags.smc){
      const box=(z,fill,border,dash,text,tc)=>{const xa=x(z.left),xb=x(z.right),ya=y(z.top),yb=y(z.bot);
        if(fill){c.fillStyle=fill;c.fillRect(xa,ya,xb-xa,yb-ya);}c.strokeStyle=border;c.setLineDash(dash?[5,4]:[]);c.strokeRect(xa,ya,xb-xa,yb-ya);c.setLineDash([]);
        c.font=FONT;c.fillStyle=tc;c.textAlign='right';c.fillText(text,xb-4,(ya+yb)/2+4);};
      for(const z of st.fvgs){const inv=z.state>=2,col=z.born===1?BUY:SELL;
        if(inv)box(z,null,rgba(BB,35),true,z.dir===1?'IFVG+':'IFVG-',BB);else box(z,rgba(col,90),rgba(col,60),false,z.dir===1?'FVG+':'FVG-',rgba(col,15));}
      for(const z of st.obs){const inv=z.state>=2,col=z.dir===1?BUY:SELL,tapped=z.state===1||z.state===3;
        const t=(inv?(z.dir===1?'BB+':'BB-'):(z.dir===1?'OB+':'OB-'))+(tapped?' 已回測':'');
        if(inv)box(z,rgba(BB,88),rgba(BB,30),true,t,BB);else box(z,rgba(col,85),rgba(col,25),false,t,col);}
    }
    c.restore();
  };
  const over=(c,g)=>{
    const {x,y,plotW,i0,i1}=g,label=makeLabeler(c,g),inV=i=>i>=i0-1&&i<=i1+1;
    c.save();
    // 筆
    if(L&&flags.bi&&L.piv.length>1){
      c.strokeStyle=ink;c.lineWidth=2;c.beginPath();let st0=false;
      for(const p of L.piv){const i=ti(p.t),xx=x(i),yy=y(p.price);st0?c.lineTo(xx,yy):c.moveTo(xx,yy);st0=true;}
      c.stroke();
    }
    // fib 0.5／0.618
    if(L&&flags.fib&&L.fib){const f=L.fib,xa=x(ti(f.t));c.font=FONT;
      for(const [v,k] of [[f.f5,'0.5'],[f.f6,'0.618']]){const yy=y(v);c.strokeStyle=rgba(ink,35);c.setLineDash([1,3]);c.beginPath();c.moveTo(xa,yy);c.lineTo(plotW,yy);c.stroke();c.setLineDash([]);
        c.fillStyle=ink;c.textAlign='right';c.fillText(`${L.tag} ${k}  ${px(v)}`,xa-4,yy+4);}}
    // 等高／等低
    if(L&&flags.eq){
      for(const q of L.eq){const a=ti(q.t1),b=q.t2===null?null:ti(q.t2);if(b!==null&&b<i0)continue;const yy=y(q.lv);
        c.strokeStyle=EQ;c.setLineDash([5,4]);c.beginPath();c.moveTo(x(a),yy);c.lineTo(b===null?plotW:x(b),yy);c.stroke();c.setLineDash([]);}
      for(const q of L.eqLabels){const i=ti(q.t);if(inV(i))label(x(i),y(q.lv),q.side===1?'EQH':'EQL',{dir:q.side===1?'ll':'ul',fg:EQ,font:FONT});}
      for(const q of L.eqMarks){const i=ti(q.t);if(inV(i))label(x(i),y(q.lv),'掃',{dir:q.side===1?'ll':'ul',fg:EQ,font:FONT});}
    }
    // 高低點保護：結構轉換＋突破／保護線
    if(st&&flags.nw){
      for(const f of st.flips){if(!inV(f.i))continue;const col=f.toBear?SELL:BUY;
        label(x(f.i),y(f.p),f.toBear?'多 → 空':'空 → 多',{dir:f.toBear?'down':'up',bg:rgba(col,15),font:FONT});}
      const n=st.nw;if(n){
        const T=n.trend,bp=T>=0?n.refHigh:n.refLow,bb=T>=0?n.refHighBar:n.refLowBar,gp=T===1?n.protLow:T===-1?n.protHigh:null,gb=T===1?n.protLowBar:T===-1?n.protHighBar:null;
        const tag=(xx,yy,txt,col)=>{c.font=FONT;const w=c.measureText(txt).width+10;c.fillStyle=rgba(col,15);c.fillRect(xx+4,yy-9,w,18);c.fillStyle='#fff';c.textAlign='left';c.fillText(txt,xx+9,yy+4);};
        if(bp!==null&&bb!==null){const col=T>=0?BUY:SELL,yy=y(bp);c.strokeStyle=rgba(col,16);c.lineWidth=2;c.beginPath();c.moveTo(x(bb),yy);c.lineTo(x(n.edge),yy);c.stroke();c.lineWidth=1;tag(x(n.edge),yy,(T>=0?'突破高  ':'跌破低  ')+px(bp),col);}
        if(T!==0&&gp!==null&&gb!==null){const col=T===1?BUY:SELL,yy=y(gp);c.strokeStyle=rgba(col,41);c.setLineDash([5,4]);c.beginPath();c.moveTo(x(gb),yy);c.lineTo(x(n.edge),yy);c.stroke();c.setLineDash([]);tag(x(n.edge),yy,(T===1?'保護低  ':'保護高  ')+px(gp),col);}
      }
    }
    // SMC：IDM、溢價／折價尺規
    if(st&&flags.smc){
      c.font=FONT;
      for(const d of st.idms){if(d.x2<i0)continue;const yy=y(d.p);c.strokeStyle=rgba(GOLD,d.swept?60:20);c.setLineDash([1,3]);c.beginPath();c.moveTo(x(d.x1),yy);c.lineTo(x(d.x2),yy);c.stroke();c.setLineDash([]);
        c.fillStyle=rgba(GOLD,d.swept?35:0);c.textAlign='left';c.fillText(d.swept?'IDM ✕':'IDM',x(d.x2)+4,yy+4);}
      const p=st.pd;if(p){c.font=FONT;const lw=Math.max(...[p.hi,p.eq,p.lo].map(v=>c.measureText('溢價  '+px(v)).width),c.measureText('OTE  '+px(p.oteBot)+'–'+px(p.oteTop)).width)+10;
        let x1=x(p.x1),x2=x(p.x2);const sh=Math.max(0,x2+lw-plotW);x1-=sh;x2-=sh;
        c.strokeStyle=rgba(MUTE,40);c.beginPath();c.moveTo(x1,y(p.hi));c.lineTo(x1,y(p.lo));c.stroke();
        for(const [v,col,dash] of [[p.hi,rgba(SELL,20),false],[p.eq,rgba(MUTE,15),true],[p.lo,rgba(BUY,20),false]]){c.strokeStyle=col;c.setLineDash(dash?[5,4]:[]);c.beginPath();c.moveTo(x1,y(v));c.lineTo(x2,y(v));c.stroke();}
        c.setLineDash([]);
        c.fillStyle=rgba(p.trend===1?BUY:SELL,85);c.fillRect(x1,y(p.oteTop),x2-x1,y(p.oteBot)-y(p.oteTop));c.setLineDash([1,3]);c.strokeStyle=rgba(GOLD,30);c.strokeRect(x1,y(p.oteTop),x2-x1,y(p.oteBot)-y(p.oteTop));c.setLineDash([]);
        c.textAlign='left';
        c.fillStyle=SELL;c.fillText('溢價  '+px(p.hi),x2+4,y(p.hi)+4);
        c.fillStyle=MUTE;c.fillText('50%  '+px(p.eq),x2+4,y(p.eq)+4);
        c.fillStyle=GOLD;c.fillText('OTE  '+px(p.oteBot)+'–'+px(p.oteTop),x2+4,y((p.oteTop+p.oteBot)/2)+4);
        c.fillStyle=BUY;c.fillText('折價  '+px(p.lo),x2+4,y(p.lo)+4);}
    }
    // 包含K線範圍標籤
    if(st&&flags.range)for(const r of st.rangeLabels){if(!inV(r.i))continue;label(x(r.i),y(r.p),r.txt,{dir:r.buy?'up':'down',bg:rgba(RANGE,20),font:FONT});}
    // Pinbar
    if(st&&flags.pin){for(const p of st.pins){if(p.i<i0||p.i>i1)continue;const b=g.bars[p.i],xx=x(p.i),yy=p.bull?y(b.low)+6:y(b.high)-6;
      c.fillStyle=p.bull?BUY:SELL;c.beginPath();if(p.bull){c.moveTo(xx,yy);c.lineTo(xx-4,yy+7);c.lineTo(xx+4,yy+7);}else{c.moveTo(xx,yy);c.lineTo(xx-4,yy-7);c.lineTo(xx+4,yy-7);}c.closePath();c.fill();}}
    // 資訊文字、買賣點（最後畫，在最上層）
    if(L&&flags.bi)for(const f of L.infos){const i=ti(f.t);if(!inV(i))continue;label(x(i),y(f.p),f.txt,{dir:f.above?'ll':'ul',fg:f.color,font:FONT});}
    if(L&&flags.bs)for(const s of [...L.sigs,...L.live]){const i=ti(s.t);if(!inV(i))continue;
      label(x(i),y(s.p),s.txt,{dir:s.buy?'up':'down',bg:rgba(s.buy?BUY:SELL,s.tr||0)});}
    c.restore();
  };
  return {under,over};
}
