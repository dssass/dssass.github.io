'use strict';
/* 名詞解釋：把文字裡的名詞變成可以點的按鈕。同一段每個詞只標一次，正在定義的詞（粗體）不標 */
const GK=Object.keys(GL).sort((a,b)=>b.length-a.length),GRX=new RegExp(GK.join('|'),'g');
G=s=>{const used=new Set([...String(s).matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1]));return String(s).split(new RegExp(`(<b>(?:${GK.join('|')})</b>|<[^>]+>|\\$[^$]+\\$)`)).map(p=>/^[<$]/.test(p)?p:p.replace(GRX,w=>used.has(w)?w:(used.add(w),`<button type="button" class="gt" aria-expanded="false">${w}</button>`))).join('')};
document.addEventListener('click',e=>{const b=e.target.closest('.gt');if(!b)return;e.preventDefault();const h=b.closest('p,li,.out,td')||b.parentNode,o=h.querySelector('.gd'),same=o&&o.dataset.w===b.textContent;h.querySelectorAll('.gt').forEach(x=>x.setAttribute('aria-expanded','false'));o&&o.remove();if(same)return;b.setAttribute('aria-expanded','true');const d=document.createElement('span');d.className='gd';d.dataset.w=b.textContent;d.setAttribute('role','status');d.innerHTML=`<b>${b.textContent}</b>${GL[b.textContent]}`;h.append(d)});
const LK=(n,i)=>`L${n}/${i+1}`,LALL=UNITS.flatMap(u=>u.f.map((f,i)=>({u,i,f,k:LK(u.n,i)})));
const nextL=()=>{const d=[...DONE].filter(k=>k[0]==='L').pop(),i=LALL.findIndex(o=>o.k===d),R=[...LALL.slice(i+1),...LALL];return[R.find(o=>!DONE.has(o.k))||LALL[0],!!d]};
function lesson(u,i,host,{onDone,onTry,next}){
 const L=LES[u.n][i],fg=u.f[i].v,H=Math.max(...[...L.s,...(L.e?[[L.e[2][0]]]:[])].map(s=>fg[s[0]].h)),key=LK(u.n,i),steps=[...L.s.map(s=>({y:'s',s})),...(L.e?[{y:'e'}]:[]),{y:'q'}],perm=[[0,1,2],[1,0,2],[1,2,0],[0,2,1],[2,0,1]][(u.n*3+i*2)%5];
 host.className='ls';host.innerHTML=`<div class="stg"><div class="fgs" style="aspect-ratio:420/${H}"></div><p class="cap"></p></div><div class="tp"><ol class="dots">${steps.map((s,k)=>`<li><button type="button" data-k="${k}" aria-label="${s.y==='s'?`第 ${k+1} 步`:s.y==='e'?'帶數字算一次':'考考你'}">${s.y==='s'?k+1:s.y==='e'?'算':'考'}</button></li>`).join('')}</ol><div class="bd" aria-live="polite"></div><div class="nv"><button type="button" class="bk">上一步</button><button type="button" class="nx"></button></div></div>`;
 const $=q=>host.querySelector(q),bd=$('.bd'),cap=$('.cap'),nx=$('.nx'),bk=$('.bk'),insts={};let k=0,sub=0,tok=0,ok=false;
 const fig=n=>{if(!insts[n]){const w=document.createElement('div');$('.fgs').append(w);const I=mount(fg[n],w),s=w.querySelector('svg.g'),o=document.createElementNS('http://www.w3.org/2000/svg','svg');o.setAttribute('viewBox',s.getAttribute('viewBox'));o.setAttribute('class','rg2');o.setAttribute('aria-hidden','true');const b=document.createElement('div');b.className='fw';s.replaceWith(b);b.append(s,o);insts[n]={I,w,o}}Object.entries(insts).forEach(([m,x])=>x.w.hidden=m!=n);return insts[n]};
 const show=(n,st,ring)=>{const{I,o}=fig(n),v=fg[n],me=++tok,from={...I.s},tw=[];let sweep=false;o.innerHTML='';
  const paintCap=()=>{cap.innerHTML=Object.keys(st).map(q=>{const c=v.ct.find(c=>c.k===q),x=I.s[q];if(!c||c.l===''||c.y==='b'&&!x)return'';return c.y==='b'?`<span>${c.l}</span>`:c.y==='o'?`<span>${c.l}　<b>${tex(c.o[x])}</b></span>`:`<span>${tex(c.l)}　<b>${c.f?c.f(x):x+(c.u&&' '+c.u)}</b></span>`}).join('')+(sweep?'<button type="button" class="rp">再看一次</button>':'')};
  v.ct.forEach(c=>{const x=c.k in st?st[c.k]:c.v;if(Array.isArray(x)){sweep=true;tw.push([c.k,x[0],x[1]])}else if(c.y==='r'&&from[c.k]!==x)tw.push([c.k,from[c.k],x]);else I.set(c.k,x)});
  const end=()=>{tw.forEach(([q,,b])=>I.set(q,b));paintCap();if(ring)o.innerHTML=`<circle cx="${ring[0]}" cy="${ring[1]}" r="${ring[2]}"/>`};
  if(!tw.length||calm){end();return}
  const D=sweep?2600:700,t0=performance.now();tw.forEach(([q,a])=>I.set(q,a));paintCap();
  requestAnimationFrame(function f(t){if(me!==tok||!host.isConnected)return;const p=cl((t-t0)/D,0,1),e=p<.5?2*p*p:1-(2-2*p)**2/2;if(p>=1)return end();tw.forEach(([q,a,b])=>I.set(q,a+(b-a)*e));cap.querySelectorAll('span').length&&paintCap();requestAnimationFrame(f)})};
 /* 手機：新的一行或答案說明出現後，讓按鈕留在畫面裡 */
 const see=()=>{if(getComputedStyle($('.stg')).position!=='sticky')return;const d=$('.nv').getBoundingClientRect().bottom+12-innerHeight;if(d>0)scrollBy({top:d,behavior:still?'auto':'smooth'})};
 const cur=()=>steps[k],eq1=(w,f)=>`<li>${w?`<p>${tex(G(w))}</p>`:''}<div class="fm">${tex('$'+f+'$')}</div></li>`;
 const label=()=>{const c=cur(),n=steps[k+1];bk.disabled=!k&&!sub;nx.hidden=c.y==='q'&&!ok;nx.textContent=c.y==='q'?(fg.some(v=>pick(MIS,v.t))?'換你動手':next?'下一課':'回單元總覽'):c.y==='e'&&sub<L.e[1].length?(sub?'下一行':'一起算'):n.y==='s'?'下一步':n.y==='e'?'帶數字算一次':'考考你';host.querySelectorAll('.dots button').forEach((b,j)=>{b.className=j<k||DONE.has(key)?'dn':'';j===k?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})};
 const go=(j,anim=true)=>{k=j;sub=0;const c=cur();
  if(c.y==='s'){bd.innerHTML=`<p class="tx">${tex(G(c.s[2]))}</p>`;show(c.s[0],c.s[1],c.s[3])}
  else if(c.y==='e'){bd.innerHTML=`<p class="qs">${tex(G(L.e[0]))}</p><ol class="ex"></ol>`;show(L.e[2][0],L.e[2][1])}
  else{ok=false;bd.innerHTML=`<p class="qs">${tex(L.q[0])}</p><div class="op">${perm.map(j=>`<button type="button" data-o="${j}">${tex(L.q[1][j])}</button>`).join('')}</div><p class="fb" role="status"></p>`}
  label();
  /* 文字滑進來；手機上圖會黏在上面，確保新的文字沒有被圖蓋住 */
  if(anim){bd.classList.remove('sl');void bd.offsetWidth;bd.classList.add('sl');const S=$('.stg'),g=getComputedStyle(S).position==='sticky'?S.getBoundingClientRect().bottom-$('.dots').getBoundingClientRect().top:0;if(g>0)scrollBy({top:-g-8,behavior:still?'auto':'smooth'})}};
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('gt'))return;
  if(b.dataset.k)return go(+b.dataset.k);
  if(b.className==='rp'){const c=cur(),s=c.y==='s'?c.s:L.s[L.s.length-1];return show(s[0],s[1],s[3])}
  if(b===bk){if(cur().y==='e'&&sub){sub--;bd.querySelector('.ex').lastChild.remove();return label()}return go(k-1)}
  if(b===nx){const c=cur();if(c.y==='e'&&sub<L.e[1].length){bd.querySelector('.ex').insertAdjacentHTML('beforeend',eq1(...L.e[1][sub++]));label();return see()}if(c.y==='q')return fg.some(v=>pick(MIS,v.t))?onTry():location.hash=next||'#/';return go(k+1)}
  if(b.dataset.o){const o=+b.dataset.o,r=o===L.q[2],f=bd.querySelector('.fb');b.className=r?'yes':'no';b.setAttribute('aria-pressed','true');f.className='fb '+(r?'yes':'no');f.innerHTML=tex(G(L.q[3][o]))+(r?'':' 再選一次。');if(r){ok=true;bd.querySelectorAll('.op button').forEach(x=>x.disabled=true);if(!DONE.has(key)){DONE.add(key);saveDone();burst($('.tp'));onDone&&onDone()}label();nx.focus({preventScroll:true})}else b.disabled=true;see()}});
 /* 先量每一步的文字高度，按鈕才不會一直跳動 */
 let mh=0;L.s.forEach(s=>{bd.innerHTML=`<p class="tx">${tex(G(s[2]))}</p>`;mh=Math.max(mh,bd.offsetHeight)});bd.style.minHeight=mh+'px';
 go(0,false)}
