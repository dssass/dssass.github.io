'use strict';
/* 共用引擎：畫圖小工具 + 控制項。每張圖是 (狀態 s, 秒數 t) => [svg字串, 說明] */
const R=String.raw, UNITS=[];
const col=k=>!k||k==='none'?'none':k[0]==='#'||k.startsWith('rgb')||k.startsWith('hsl')?k:`var(--${k})`;
const FILL={hot:1,cold:1,ok:1,vio:1,mute:1,metal:1},cof=k=>FILL[k]?`var(--${k}F)`:col(k);
const N=x=>Math.round(x*10)/10;
const ln=(a,b,c,d,k='ink',w=2,e='')=>`<line x1="${N(a)}" y1="${N(b)}" x2="${N(c)}" y2="${N(d)}" stroke="${col(k)}" stroke-width="${w}" ${e}/>`;
const DS='stroke-dasharray="5 4"';
const ar=(a,b,c,d,k='ink',w=2.5,e='')=>{const L=Math.hypot(c-a,d-b);if(L<4)return'';const h=Math.min(6+w*1.6,L*.7),u=(c-a)/L,v=(d-b)/L,x=c-u*h,y=d-v*h,q=h*.5;
 return ln(a,b,x,y,k,w,e)+`<path d="M${N(c)} ${N(d)}L${N(x-v*q)} ${N(y+u*q)}L${N(x+v*q)} ${N(y-u*q)}Z" fill="${col(k)}"/>`};
const ci=(x,y,r,k='ink',e='')=>`<circle cx="${N(x)}" cy="${N(y)}" r="${N(Math.max(0,r))}" fill="${cof(k)}" ${e}/>`;
const ri=(x,y,r,k='ink',w=2,e='')=>`<circle cx="${N(x)}" cy="${N(y)}" r="${N(Math.max(0,r))}" fill="none" stroke="${col(k)}" stroke-width="${w}" ${e}/>`;
const re=(x,y,w,h,k='ink',e='')=>`<rect x="${N(x)}" y="${N(y)}" width="${N(Math.max(0,w))}" height="${N(Math.max(0,h))}" fill="${cof(k)}" ${e}/>`;
const pa=(d,k='ink',w=2,f='none',e='')=>`<path d="${d}" stroke="${col(k)}" stroke-width="${w}" fill="${cof(f)}" stroke-linejoin="round" stroke-linecap="round" ${e}/>`;
const tx=(x,y,s,k='ink',a='middle',z=14,b=500)=>`<text x="${N(x)}" y="${N(y)}" fill="${col(k)}" text-anchor="${a}" font-size="${z>=12&&z<13?13:z}" font-weight="${b}">${s}</text>`;
const tl=(x,y,s,k='mute',a='middle')=>`<text x="${N(x)}" y="${N(y)}" fill="${col(k)}" text-anchor="${a}" font-size="13" font-weight="700" paint-order="stroke" stroke="var(--stage)" stroke-width="4">${s}</text>`;
const poly=pts=>'M'+pts.map(q=>N(q[0])+' '+N(q[1])).join('L');
/* 座標軸：回傳 {s, X, Y, c(fn,...)} */
const plot=(x,y,w,h,x0,x1,y0,y1,xl='',yl='')=>{const X=v=>x+(v-x0)/(x1-x0)*w,Y=v=>y+h-(v-y0)/(y1-y0)*h,zy=y0<0&&y1>0?Y(0):y+h;
 return{X,Y,s:ar(x,y+h+4,x,y-10,'mute',1.6)+ar(x-4,zy,x+w+12,zy,'mute',1.6)+tx(x+w+6,zy+17,xl,'mute','end',12.5)+tx(x+5,y-3,yl,'mute','start',12.5),
 c:(f,k='hot',w2=2.5,a=x0,b=x1,e='')=>{const q=[];for(let i=0;i<=60;i++){const v=a+(b-a)*i/60;q.push([X(v),Y(Math.max(y0,Math.min(y1,f(v))))])}return pa(poly(q),k,w2,'none',e)}}};
const rnd=i=>{const v=Math.sin(i*12.9898+4.1)*43758.5453;return v-Math.floor(v)};
const fold=(p,L)=>Math.abs(((p%(2*L))+2*L)%(2*L)-L);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const rad=d=>d*Math.PI/180;
const sub=s=>s.replace(/([A-Za-z)])(\d+)/g,(_,a,d)=>a+[...d].map(c=>'₀₁₂₃₄₅₆₇₈₉'[c]).join(''));
const sup=n=>[...String(n)].map(c=>({'-':'⁻','+':'⁺'}[c]||'⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('');
const texC=new Map();
let G=s=>s; /* lesson.js 會換成加上名詞解釋的版本 */
const tex=s=>String(s).replace(/\$([^$]+)\$/g,(_,m)=>{if(!texC.has(m)){if(texC.size>3000)texC.clear();texC.set(m,katex.renderToString(m,{throwOnError:false,strict:false}))}return texC.get(m)});
/* 滑桿 S、選項 O、開關 B */
const S=(k,l,a,b,st,v,u='',f)=>({y:'r',k,l,a,b,st,v,u,f}), O=(k,l,o,v)=>({y:'o',k,l,o,v:v??Object.keys(o)[0]}), B=(k,l,v=false)=>({y:'b',k,l,v});
const V=(t,ct,d,o={})=>({t,ct,d,h:o.h||260,a:!!o.a,go:o.go});
const unit=(n,vol,sy,t,f)=>UNITS.push({n,vol,sy,t,f});
let uid=0;const LIVE=new Set(),CALM='scilab-calm',calm=(()=>{try{return localStorage.getItem(CALM)==='1'}catch(e){return false}})(),
 /* calm：使用者在網站上按了暫停，全部停。still：手機或電腦設定「減少動態效果」時，只關掉彩紙和捲動特效；圖的動畫是教學內容，照樣播放，旁邊都有暫停鈕 */
 still=calm||matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.classList.toggle('calm',calm);
function mount(v,host){
 const s={};v.ct.forEach(c=>s[c.k]=c.v);const id='c'+(++uid);
 host.className='v';
 host.innerHTML=`<h3><span>${tex(v.t)}</span>${v.a?`<button class="pl" type="button">${calm?'播放':'暫停'}</button>`:''}</h3><svg class="g" viewBox="0 0 420 ${v.h}" role="img" aria-label="${v.t.replace(/[$"<>]/g,'')}" aria-describedby="${id}o"></svg><div class="ct">`+
 v.ct.map((c,i)=>c.y==='r'?`<div class="rg"><label for="${id+i}">${tex(c.l)}</label><output for="${id+i}"></output><b class="st"><button type="button" data-i="${i}" data-d="-1" aria-label="${c.l.replace(/[$<>]/g,'')}減少">−</button><input type="range" id="${id+i}" data-i="${i}" min="${c.a}" max="${c.b}" step="${c.st}" value="${c.v}"><button type="button" data-i="${i}" data-d="1" aria-label="${c.l.replace(/[$<>]/g,'')}增加">＋</button></b></div>`
 :c.y==='o'?`<div class="sg" role="group" aria-label="${c.l}"><span>${c.l}</span>${Object.entries(c.o).map(([a,b])=>`<button type="button" data-i="${i}" data-v="${a}" aria-pressed="${a===c.v}">${tex(b)}</button>`).join('')}</div>`
 :`<div class="sg b"><button type="button" data-i="${i}" aria-pressed="${c.v}">${c.l}</button></div>`).join('')+`</div><div class="out" id="${id}o"${v.a?'':' aria-live="polite"'}></div>`;
 const g=host.querySelector('svg.g'),out=host.querySelector('.out');let last=null;
 const vals=()=>v.ct.forEach((c,i)=>{if(c.y!=='r')return;const x=c.f?c.f(s[c.k]):s[c.k]+(c.u&&' '+c.u),r=host.querySelector('#'+id+i);host.querySelector(`output[for=${id+i}]`).textContent=x;r.setAttribute('aria-valuetext',x||s[c.k]);host.querySelectorAll(`[data-d][data-i='${i}']`).forEach(b=>b.disabled=b.dataset.d<0?s[c.k]<=c.a:s[c.k]>=c.b)});
 const inst={t:0,on:v.a&&!calm,vis:false,draw(){const[a,b]=v.d(s,inst.t);g.innerHTML=a;if(b!==last){last=b;out.innerHTML=tex(G(b||''))}},s};
 host.addEventListener('input',e=>{const c=v.ct[e.target.dataset.i];if(!c)return;s[c.k]=+e.target.value;vals();inst.draw();inst.chg()});
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.className==='pl'){inst.on=!inst.on;b.textContent=inst.on?'暫停':'播放';return}
  const c=v.ct[b.dataset.i];if(!c)return;if(b.dataset.d){const r=host.querySelector('#'+id+b.dataset.i);b.dataset.d<0?r.stepDown():r.stepUp();s[c.k]=+r.value;vals();inst.draw();inst.chg();return}
  if(c.y==='o'){s[c.k]=b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}else{s[c.k]=!s[c.k];b.setAttribute('aria-pressed',s[c.k])}
  inst.draw();inst.chg()});
 inst.chg=()=>{};inst.set=(k,x)=>{const i=v.ct.findIndex(c=>c.k===k),c=v.ct[i];if(c.y==='r'){const r=host.querySelector('#'+id+i);r.value=x;s[k]=+r.value;vals()}else{s[k]=x;host.querySelectorAll(`.sg button[data-i='${i}']`).forEach(b=>b.setAttribute('aria-pressed',c.y==='o'?b.dataset.v===x:!!x))}inst.draw()};
 let hold;const stop=()=>{clearTimeout(hold);clearInterval(hold)};host.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-d]');if(!b)return;stop();hold=setTimeout(()=>{hold=setInterval(()=>b.disabled?stop():b.click(),70)},420)});['pointerup','pointercancel','pointerleave'].forEach(n=>host.addEventListener(n,stop));
 vals();inst.draw();inst.host=host;
 if(v.a){LIVE.add(inst);IO.observe(host);host._i=inst}
 return inst}
const IO=new IntersectionObserver(es=>es.forEach(e=>e.target._i.vis=e.isIntersecting));
let lt=0;requestAnimationFrame(function k(n){const d=Math.min(.05,(n-lt)/1000);if(n-lt>30){lt=n;LIVE.forEach(i=>{if(i.on&&i.vis){i.t+=d;i.draw()}})}requestAnimationFrame(k)});
/* 常用零件 */
const beaker=(x,y,w,h,lv,k='water')=>{const q=9,b=y+h,t=b-lv;return re(x,y,w,h,'paper','rx="9" opacity=".55"')+(lv>q?pa(`M${x} ${t}H${x+w}V${b-q}Q${x+w} ${b} ${x+w-q} ${b}H${x+q}Q${x} ${b} ${x} ${b-q}Z`,k,0,k)+re(x,t,w,4,'#fff','opacity=".45"'):'')+[1,2,3,4].map(i=>ln(x+w-(i%2?w*.09:w*.15),b-h*i*.18,x+w-3,b-h*i*.18,'mute',1.3)).join('')+ln(x+w*.07+3,y+16,x+w*.07+3,b-18,'#fff',4,'opacity=".6" stroke-linecap="round"')+pa(`M${x-8} ${y-3}Q${x} ${y-2} ${x} ${y+8}V${b-q}Q${x} ${b} ${x+q} ${b}H${x+w-q}Q${x+w} ${b} ${x+w} ${b-q}V${y+8}Q${x+w} ${y-2} ${x+w+8} ${y-3}`,'ink',2.5)};
const flame=(x,y,z=1,k='sun')=>pa(`M${x} ${y-26*z}C${x+14*z} ${y-10*z} ${x+9*z} ${y} ${x} ${y}C${x-9*z} ${y} ${x-14*z} ${y-10*z} ${x} ${y-26*z}Z`,k==='sun'?'#f0791e':k,0,k==='sun'?'#f0791e':k)+pa(`M${x} ${y-17*z}C${x+8*z} ${y-7*z} ${x+5*z} ${y-1*z} ${x} ${y-1*z}C${x-5*z} ${y-1*z} ${x-8*z} ${y-7*z} ${x} ${y-17*z}Z`,'#fff2a8',0,'#fff2a8','opacity=".9"');
const lamp=(x,y,b=0,r=13)=>(b>0?ci(x,y,r+4+b*16,'#ffc21a',`opacity="${N(cl(b,0,1)*10)/10*.45}"`):'')+ci(x,y,r,b>0?'#ffd95a':'paper')+ri(x,y,r,'ink',2)+ln(x-r*.6,y-r*.6,x+r*.6,y+r*.6,'ink',1.6)+ln(x-r*.6,y+r*.6,x+r*.6,y-r*.6,'ink',1.6);
const atom=(x,y,r,k,s='',tc='#fff')=>ci(x,y,r,k,'stroke="var(--ink)" stroke-width="1"')+ci(x-r*.56,y-r*.56,r*.17,'#fff','opacity=".6"')+(s?tx(x,y+r*.36,s,tc,'middle',Math.max(11,r),700):'');
const cell=(x,y,up=1)=>ln(x-4,y-13,x-4,y+13,'ink',2.5)+ln(x+4,y-7,x+4,y+7,'ink',5);
