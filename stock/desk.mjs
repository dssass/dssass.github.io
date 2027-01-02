/**
 * 交易終端介面（V7.0）：下單面板、部位／委託／成交、圖上可拖曳的委託線、即時價。
 * 全部是模擬交易，不連券商、不送真單。
 */
import {Paper,roundTo,floorTo,CLS_NAME} from './paper.mjs?v=7.50';
import {fmtPrice} from './tvchart.mjs?v=7.50';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(v,cur)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:cur==='TWD'?0:2,maximumFractionDigits:cur==='TWD'?0:2}):'—';
const sgn=(v,cur)=>Number.isFinite(v)?(v>0?'+':'')+money(v,cur):'—';
const tone=v=>v>0?'good':v<0?'bad':'';
const pct=(v,d=2)=>Number.isFinite(v)?`${v>=0?'+':''}${(v*100).toFixed(d)}%`:'—';
const two=n=>String(n).padStart(2,'0');
const CUR={TWD:'台幣',USD:'美元'};
const X='<svg viewBox="0 0 12 12" width="10" height="10" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
const GRIP='<svg viewBox="0 0 10 10" width="9" height="9" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 2.5h8M1 5h8M1 7.5h8"/></svg>';
const GEAR='<svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 5h7M14 5h1M3 13h1M8 13h7"/><circle cx="12" cy="5" r="2"/><circle cx="6" cy="13" r="2"/></svg>';
const TYPE={limit:'限價',market:'市價',stop:'停損',tp:'停利',sl:'停損',close:'平倉'};
const HOSTS=['https://data-api.binance.vision','https://api.binance.com'];
export const pairOf=sym=>/-(USD|USDT)$/.test(sym)||sym.startsWith('CRYPTO:')?sym.replace(/^CRYPTO:/,'').replace(/[-_/]/g,'').replace(/USDT?$/,'')+'USDT':null;

let store=null;try{store=window.localStorage;}catch{}
const books={live:new Paper(store,'alphaSimPaperLive'),demo:new Paper(store,'alphaSimPaperDemo')};
const forms=new Map();let timers=[],session=0;

export function stopDesk(){session++;timers.forEach(clearInterval);timers=[];}
export const paperPrices=(mode,sym)=>{const P=books[mode==='demo'?'demo':'live'];const out=P.s.orders.filter(o=>o.sym===sym).map(o=>o.price);if(P.s.pos[sym])out.push(P.s.pos[sym].avg);return out;};

/** 目前有幾筆部位加委託，給「下單」分頁顯示。 */
export const paperCount=mode=>{const s=books[mode==='demo'?'demo':'live'].s;return Object.keys(s.pos).length+s.orders.length;};

export function mountDesk({panel,dock,layer,sym,name,last,mode,chart,notice,pick,latest,onPrice,inBar,onBook,note=''}){
  stopDesk();const my=session,P=books[mode==='demo'?'demo':'live'],pair=mode==='demo'?null:pairOf(sym);
  P.tick(sym,last);
  let sp=P.spec(sym,last),book=null,live=false,armed=null;
  const fkey=mode+sym;
  if(!forms.has(fkey))forms.set(fkey,{side:1,type:'limit',price:roundTo(last,sp.tick),qty:sp.step,tpOn:true,slOn:true,tp:roundTo(last*1.03,sp.tick),sl:roundTo(last*0.985,sp.tick)});
  const f=forms.get(fkey),mk=()=>P.mark(sym)??last;
  const $=s=>panel.querySelector(s);

  // ---------- 下單面板 ----------
  function drawPanel(){
    sp=P.spec(sym);
    if(!sp.tradable){panel.innerHTML=`<div class="dk-empty"><b>這個商品不能下單</b><p>${esc(sp.why)}</p></div>`;return;}
    panel.innerHTML=`
    <div class="dk-acct"><div><b>模擬帳戶・${CUR[sp.cur]}</b><small>不連券商，不會送出真單</small></div><button type="button" class="dk-ic" data-dk="cfg" aria-label="帳戶設定" aria-expanded="false" title="帳戶設定">${GEAR}</button></div>
    <form class="dk-cfg" hidden>
      <label>起始資金（${CUR[sp.cur]}）<input name="init" type="number" min="1" value="${P.s.cfg.init[sp.cur]}"></label>
      <label>手續費率 %<input name="fee" type="number" min="0" max="5" step="0.001" value="${+(P.s.cfg.fee*100).toFixed(4)}"></label>
      <label>單筆風險上限 %<input name="risk" type="number" min="0.1" max="100" step="0.1" value="${+(P.s.cfg.risk*100).toFixed(2)}"></label>
      <label>${CLS_NAME[sp.cls]}槓桿<input name="lev" type="number" min="1" max="100" step="1" value="${P.lev(sym)}"></label>
      <div class="dk-row"><button type="submit" class="dk-b">儲存</button><button type="button" class="dk-b danger" data-dk="reset">重設帳戶</button></div>
      <p>未計入證交稅、期交稅、資金費率；保證金用槓桿估算，沒有強制平倉。</p>
    </form>
    <div class="dk-seg big" role="group" aria-label="方向"><button type="button" data-side="1">買進</button><button type="button" data-side="-1">賣出</button></div>
    <div class="dk-seg" role="group" aria-label="委託類型"><button type="button" data-type="limit">限價</button><button type="button" data-type="market">市價</button><button type="button" data-type="stop">停損</button></div>
    <label class="dk-in" id="dkPriceRow"><span id="dkPriceLab">價格</span><input id="dkPrice" type="number" inputmode="decimal" step="${sp.tick}"><em>${sp.cur==='TWD'?(sp.cls==='fut'?'點':'元'):'USD'}</em></label>
    <label class="dk-in"><span>數量</span><input id="dkQty" type="number" inputmode="decimal" min="0" step="${sp.step}"><em>${esc(sp.unit)}</em></label>
    <div class="dk-slide"><input id="dkPct" type="range" min="0" max="100" step="1" value="0" aria-label="使用可用資金的百分比"><div>${[0,25,50,75,100].map(v=>`<button type="button" data-pct="${v}">${v}${v?'%':''}</button>`).join('')}</div></div>
    ${[['tp','停利'],['sl','停損']].map(([k,t])=>`<div class="dk-tp"><label class="dk-sw"><input type="checkbox" id="dk_${k}On"><i></i><span>${t}</span></label><label class="dk-in"><input id="dk_${k}" type="number" inputmode="decimal" step="${sp.tick}" aria-label="${t}價"><em id="dk_${k}Pct"></em></label></div>`).join('')}
    <div class="dk-risk"><h4>預估風險</h4><div class="dk-bar"><i></i><b></b></div><div class="dk-ends"><span id="dkLoss"></span><span id="dkGain"></span></div>
      <dl><dt>占帳戶權益</dt><dd id="dkEq"></dd><dt>損益比</dt><dd id="dkRR"></dd><dt id="dkMarL">保證金</dt><dd id="dkMar"></dd><dt>進場手續費</dt><dd id="dkFee"></dd><dt>單筆風險上限</dt><dd id="dkCap"></dd></dl></div>
    <div class="dk-book" id="dkBook" hidden></div>
    <p class="dk-err" id="dkErr" role="alert"></p>
    <button type="button" class="dk-go" id="dkGo"></button>
    <p class="dk-note">${esc(note)}</p>`;
    fill();
  }
  const FIELDS={dkPrice:'price',dkQty:'qty',dk_tp:'tp',dk_sl:'sl'};
  function fill(skip){
    if(!sp.tradable||!$('#dkGo'))return;
    for(const [id,k] of Object.entries(FIELDS)){const el=$('#'+id);if(el!==skip&&document.activeElement!==el)el.value=Number.isFinite(f[k])?f[k]:'';}
    panel.querySelectorAll('[data-side]').forEach(b=>{const on=+b.dataset.side===f.side;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
    panel.querySelectorAll('[data-type]').forEach(b=>{const on=b.dataset.type===f.type;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
    panel.dataset.side=f.side;
    $('#dkPriceRow').hidden=f.type==='market';$('#dkPriceLab').textContent=f.type==='stop'?'觸發價':'價格';
    $('#dk_tpOn').checked=f.tpOn;$('#dk_slOn').checked=f.slOn;$('#dk_tp').disabled=!f.tpOn;$('#dk_sl').disabled=!f.slOn;
    calc();
  }
  const order=()=>({sym,side:f.side,type:f.type,price:f.type==='market'?mk():f.price,qty:f.qty,tp:f.tpOn?f.tp:null,sl:f.slOn?f.sl:null});
  function calc(){
    if(!sp.tradable||!$('#dkGo'))return;
    const o=order(),e=P.estimate(o),p=o.price,cap=P.s.cfg.risk;
    for(const k of ['tp','sl']){const el=$(`#dk_${k}Pct`),v=o[k];el.textContent=Number.isFinite(v)&&p>0?pct(v/p-1):'';el.className=k==='tp'?'good':'bad';}
    const L=e.loss,G=e.gain,sum=Math.abs(L||0)+Math.abs(G||0);
    $('.dk-bar i').style.width=sum?Math.abs(L||0)/sum*100+'%':'0';$('.dk-bar').classList.toggle('none',!sum);
    $('#dkLoss').textContent=L===null?'未設停損':`碰到停損 ${sgn(L,e.cur)}`;$('#dkLoss').className=L===null?'':'bad';
    $('#dkGain').textContent=G===null?'未設停利':`碰到停利 ${sgn(G,e.cur)}`;$('#dkGain').className=G===null?'':'good';
    $('#dkEq').textContent=e.pct===null?'—':(e.pct*100).toFixed(2)+'%';$('#dkRR').textContent=e.rr===null?'—':'1 : '+e.rr.toFixed(2);
    $('#dkMarL').textContent=P.lev(sym)>1?`保證金（${P.lev(sym)} 倍）`:'所需資金';$('#dkMar').textContent=money(e.margin,e.cur);$('#dkFee').textContent=money(e.fee,e.cur);
    const c=$('#dkCap'),over=e.pct!==null&&e.pct>cap;c.innerHTML=`${(cap*100).toFixed(2)}%　<b class="${e.pct===null?'':over?'bad':'good'}">${e.pct===null?'未設停損':over?'超過':'未超過'}</b>`;
    const max=P.maxQty(sym,f.side,p),r=$('#dkPct');if(document.activeElement!==r)r.value=max>0?Math.min(100,Math.round(f.qty/max*100)):0;r.style.setProperty('--p',r.value+'%');
    const go=$('#dkGo'),txt=`${TYPE[f.type]}${f.side>0?'買進':'賣出'} ${Number.isFinite(f.qty)?f.qty:'—'} ${sp.unit}`;
    go.innerHTML=armed?`確認送出：${esc(txt)}<small>模擬單・${f.type==='market'?'約 ':''}${fmtPrice(p)}</small>`:`${esc(txt)}<small>${f.type==='market'?'約 ':''}${fmtPrice(p)}・送出前再確認一次</small>`;
    go.classList.toggle('armed',!!armed);
  }
  const disarm=()=>{if(armed){clearTimeout(armed);armed=null;}};
  function flip(side){if(side===f.side)return;f.side=side;const p=f.type==='market'?mk():f.price;if(p>0){const dt=Math.abs((f.tp??p*1.03)-p),ds=Math.abs((f.sl??p*0.985)-p);f.tp=roundTo(p+side*dt,sp.tick);f.sl=roundTo(p-side*ds,sp.tick);}}
  panel.oninput=ev=>{const el=ev.target;if(el.closest('.dk-cfg'))return;disarm();$('#dkErr')&&($('#dkErr').textContent='');
    if(el.id==='dkPct')f.qty=floorTo(P.maxQty(sym,f.side,f.type==='market'?mk():f.price)*el.value/100,sp.step);
    else if(FIELDS[el.id])f[FIELDS[el.id]]=el.value===''?null:Number(el.value);
    else if(el.id==='dk_tpOn')f.tpOn=el.checked;else if(el.id==='dk_slOn')f.slOn=el.checked;
    fill(el);};
  panel.onsubmit=ev=>{ev.preventDefault();const d=new FormData(ev.target),n=k=>Number(d.get(k)),c=P.s.cfg;
    if(!(n('init')>0&&n('fee')>=0&&n('risk')>0&&n('lev')>=1)){notice('設定的數字不正確。','error');return;}
    const ch=n('init')!==c.init[sp.cur];if(ch){P.s.cash[sp.cur]+=n('init')-c.init[sp.cur];c.init[sp.cur]=n('init');}
    c.lev[sp.cls]=n('lev');P.setCfg({fee:n('fee')/100,risk:n('risk')/100});drawPanel();refresh();notice('模擬帳戶設定已儲存。');};
  panel.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.side){disarm();flip(+b.dataset.side);fill();}
    else if(b.dataset.type){disarm();const t=b.dataset.type;if(t==='stop'&&f.type!=='stop')f.price=roundTo(mk()*(1+f.side*0.005),sp.tick);if(t==='limit'&&f.type==='stop')f.price=roundTo(mk(),sp.tick);
      f.type=t;const p=t==='market'?mk():f.price;if(f.tp!=null&&f.side*(f.tp-p)<=0)f.tp=roundTo(p*(1+f.side*0.03),sp.tick);if(f.sl!=null&&f.side*(f.sl-p)>=0)f.sl=roundTo(p*(1-f.side*0.015),sp.tick);fill();}
    else if(b.dataset.pct!==undefined){disarm();f.qty=floorTo(P.maxQty(sym,f.side,f.type==='market'?mk():f.price)*b.dataset.pct/100,sp.step);fill();}
    else if(b.dataset.dk==='cfg'){const c=$('.dk-cfg');c.hidden=!c.hidden;b.setAttribute('aria-expanded',String(!c.hidden));}
    else if(b.dataset.dk==='reset')twice(b,'確定清空部位和紀錄？',()=>{P.reset();P.tick(sym,mk());drawPanel();refresh();notice('模擬帳戶已重設。');});
    else if(b.dataset.px){f.price=roundTo(+b.dataset.px,sp.tick);if(f.type==='market')f.type='limit';fill();}
    else if(b.id==='dkGo'){
      const o=order(),err=P.check(o);if(err){disarm();calc();$('#dkErr').textContent=err;return;}
      $('#dkErr').textContent='';
      if(!armed){armed=setTimeout(()=>{armed=null;calc();},5000);calc();return;}
      disarm();const r=P.place(o);if(r.err){$('#dkErr').textContent=r.err;calc();return;}
      notice(r.filled?`模擬成交：${f.side>0?'買進':'賣出'} ${o.qty} ${sp.unit} ${sym}`:`模擬委託已掛出：${TYPE[o.type]}${f.side>0?'買進':'賣出'} ${o.qty} ${sp.unit}，${fmtPrice(o.price)}`);refresh();}
  };
  function twice(b,txt,fn){if(b.dataset.arm){fn();return;}const old=b.textContent;b.dataset.arm='1';b.textContent=txt;setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent=old;}},4000);}

  // ---------- 部位／委託／成交 ----------
  const short=s=>s.replace(/^FUT:/,'').replace(/-USDT?$/,'').replace(/\.(TW|TWO)$/,'');
  let sig='';
  function drawDock(){
    const s=P.s,cur=sp.tradable?sp.cur:'TWD',a=P.account(cur),pos=Object.entries(s.pos);
    const struct=JSON.stringify([pos.map(([k,p])=>[k,p.side,p.qty,p.avg]),s.orders,s.fills[0]?.id,cur]);
    if(struct!==sig){sig=struct;onBook?.();
      const day=+new Date(new Date().setHours(0,0,0,0));
      dock.innerHTML=`
      <section><header><b>部位 <i>${pos.length}</i></b><button type="button" class="dk-b sm" data-all="close" ${pos.length?'':'disabled'}>全部平倉</button></header>
       <div class="dk-scroll"><table><thead><tr><th>商品</th><th>數量</th><th>均價</th><th>市價</th><th>未實現損益</th><th></th></tr></thead><tbody>${pos.map(([k,p])=>`<tr data-pos="${esc(k)}"><td><button type="button" class="dk-sym" data-go="${esc(k)}">${esc(short(k))} <em class="${p.side>0?'good':'bad'}">${p.side>0?'多':'空'}</em></button></td><td>${p.qty}</td><td>${fmtPrice(p.avg)}</td><td data-c="m"></td><td data-c="u"></td><td><button type="button" class="dk-x" data-close="${esc(k)}" title="市價平倉" aria-label="平倉 ${esc(k)}">${X}</button></td></tr>`).join('')||'<tr class="none"><td colspan="6">目前沒有部位</td></tr>'}</tbody></table></div>
       <footer><div><small>帳戶權益（${CUR[cur]}）</small><b data-a="eq"></b></div><div><small>已用保證金</small><b data-a="us"></b></div><div><small>可用資金</small><b data-a="fr"></b></div><div><small>今日已實現</small><b data-a="td"></b></div></footer></section>
      <section><header><b>委託 <i>${s.orders.length}</i></b><button type="button" class="dk-b sm" data-all="cancel" ${s.orders.length?'':'disabled'}>全部取消</button></header>
       <div class="dk-scroll"><table><thead><tr><th>類型</th><th>商品</th><th>數量</th><th>價格</th><th>距市價</th><th></th></tr></thead><tbody>${s.orders.map(o=>`<tr data-ord="${o.id}"><td class="${o.type==='sl'||o.type==='stop'?'bad':'good'}">${TYPE[o.type]}${o.side>0?'買':'賣'}</td><td><button type="button" class="dk-sym" data-go="${esc(o.sym)}">${esc(short(o.sym))}</button></td><td>${o.qty}</td><td>${fmtPrice(o.price)}</td><td data-c="d"></td><td><button type="button" class="dk-x" data-cancel="${o.id}" title="取消委託" aria-label="取消委託">${X}</button></td></tr>`).join('')||'<tr class="none"><td colspan="6">目前沒有委託</td></tr>'}</tbody></table></div></section>
      <section><header><b>成交</b><small>最近 ${Math.min(50,s.fills.length)} 筆</small></header>
       <div class="dk-scroll"><table><thead><tr><th>時間</th><th>內容</th><th>價格</th><th>損益</th></tr></thead><tbody>${s.fills.slice(0,50).map(x=>{const d=new Date(x.t),c=P.spec(x.sym).cur;return `<tr><td>${x.t<day?`${two(d.getMonth()+1)}/${two(d.getDate())} `:''}${two(d.getHours())}:${two(d.getMinutes())}</td><td><em class="${x.side>0?'good':'bad'}">${x.side>0?'買':'賣'}</em> ${esc(short(x.sym))} ${x.qty}</td><td>${fmtPrice(x.price)}</td><td class="${tone(x.pnl)}">${x.pnl===null?'–':sgn(x.pnl,c)}</td></tr>`;}).join('')||'<tr class="none"><td colspan="4">還沒有成交</td></tr>'}</tbody></table></div></section>`;}
    const set=(el,t,c)=>{if(el){el.textContent=t;if(c!==undefined)el.className=c;}};
    dock.querySelectorAll('[data-pos]').forEach(tr=>{const k=tr.dataset.pos,u=P.upnl(k);set(tr.querySelector('[data-c=m]'),fmtPrice(P.mark(k)));set(tr.querySelector('[data-c=u]'),sgn(u,P.spec(k).cur),tone(u));});
    dock.querySelectorAll('[data-ord]').forEach(tr=>{const o=s.orders.find(x=>x.id==tr.dataset.ord),m=o&&P.mark(o.sym);set(tr.querySelector('[data-c=d]'),m?pct(o.price/m-1):'—');});
    set(dock.querySelector('[data-a=eq]'),money(a.equity,cur));set(dock.querySelector('[data-a=us]'),money(a.used,cur));set(dock.querySelector('[data-a=fr]'),money(a.free,cur));set(dock.querySelector('[data-a=td]'),sgn(a.today,cur),tone(a.today));
  }
  dock.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.go){if(b.dataset.go!==sym)pick(b.dataset.go);}
    else if(b.dataset.cancel){P.cancel(+b.dataset.cancel);refresh();}
    else if(b.dataset.close){P.close(b.dataset.close);notice(`模擬平倉：${b.dataset.close}`);refresh();}
    else if(b.dataset.all==='close')twice(b,'確定全部平倉？',()=>{P.closeAll();notice('已將全部模擬部位平倉。');refresh();});
    else if(b.dataset.all==='cancel')twice(b,'確定全部取消？',()=>{P.cancelAll();notice('已取消全部模擬委託。');refresh();});};

  // ---------- 圖上的委託線 ----------
  let dragging=null,lsig='';
  const rows=()=>{const p=P.s.pos[sym],out=[];if(p)out.push({k:'pos',price:p.avg,cls:'pos',t:`${p.side>0?'多單':'空單'} ${p.qty}`});
    for(const o of P.s.orders)if(o.sym===sym)out.push({k:String(o.id),price:o.price,cls:o.type==='sl'||o.type==='stop'?'bad':'good',t:o.reduce?`${TYPE[o.type]} ${o.side>0?'買進':'賣出'}`:`${TYPE[o.type]}${o.side>0?'買':'賣'} ${o.qty}`,o});
    return out;};
  const valOf=(r,price)=>{const p=P.s.pos[sym];if(r.k==='pos'){const u=P.upnl(sym);return [sgn(u,sp.cur),tone(u)];}
    if(r.o.reduce&&p){const v=p.side*(price-p.avg)*Math.min(r.o.qty,p.qty)*sp.mult;return [sgn(v,sp.cur),tone(v)];}return ['排隊中',''];};
  function drawLines(g=chart()?.geo()){
    if(!g)return;const rs=rows(),s=JSON.stringify(rs.map(r=>[r.k,r.t]));
    if(s!==lsig&&!dragging){lsig=s;layer.innerHTML=rs.map(r=>`<div class="dk-line ${r.cls}" data-k="${r.k}"><div class="dk-tag" title="上下拖曳可改價">${GRIP}<span>${esc(r.t)}</span><b></b><button type="button" aria-label="${r.k==='pos'?'平倉':'取消委託'}">${X}</button></div><i></i></div>`).join('')+'<div class="dk-line ghost" hidden><div class="dk-tag"><span></span></div><i></i></div>';}
    const ys=[];
    for(const r of rs){const el=layer.querySelector(`[data-k="${r.k}"]`);if(!el)continue;
      const price=dragging?.k===r.k&&r.k!=='pos'?dragging.price:r.price,y=g.y(price),vis=y>g.padT&&y<g.padT+g.plotH;el.hidden=!vis;if(!vis)continue;
      el.style.top=y+'px';el.style.width=g.W+'px';el.style.setProperty('--ax',g.padR+'px');el.querySelector('i').textContent=fmtPrice(price);
      const [t,c]=valOf(r,price),b=el.querySelector('b');b.textContent=t;b.className=c;ys.push([y,el]);}
    ys.sort((a,b)=>a[0]-b[0]);let prev=-99;for(const [y,el] of ys){const ty=Math.max(y,prev+24);prev=ty;el.querySelector('.dk-tag').style.transform=`translateY(calc(-50% + ${ty-y}px))`;}
    const gh=layer.querySelector('.ghost');if(gh){const on=dragging?.k==='pos'&&dragging.moved;gh.hidden=!on;if(on){const p=P.s.pos[sym],y=g.y(dragging.price),tp=p&&p.side*(dragging.price-mk())>0;gh.style.top=y+'px';gh.style.width=g.W+'px';gh.style.setProperty('--ax',g.padR+'px');gh.className='dk-line ghost '+(tp?'good':'bad');gh.querySelector('span').textContent=`放開設為${tp?'停利':'停損'}`;gh.querySelector('i').textContent=fmtPrice(dragging.price);}}
  }
  layer.onpointerdown=ev=>{const tag=ev.target.closest('.dk-tag');if(!tag)return;ev.stopPropagation();if(ev.target.closest('button'))return;
    ev.preventDefault();const k=tag.parentElement.dataset.k,r=rows().find(x=>x.k===k);if(!r)return;dragging={k,price:r.price,y0:ev.clientY,moved:false};tag.setPointerCapture(ev.pointerId);tag.classList.add('on');};
  layer.onpointermove=ev=>{if(!dragging)return;ev.stopPropagation();const g=chart()?.geo();if(!g)return;if(!dragging.moved&&Math.abs(ev.clientY-dragging.y0)<5)return;dragging.moved=true;
    const y=Math.max(g.padT+2,Math.min(g.padT+g.plotH-2,ev.clientY-layer.getBoundingClientRect().top));dragging.price=roundTo(g.py2p(y),sp.tick);drawLines(g);};
  layer.onpointerup=layer.onpointercancel=ev=>{if(!dragging)return;ev.stopPropagation();const d=dragging;dragging=null;layer.querySelectorAll('.dk-tag.on').forEach(x=>x.classList.remove('on'));
    if(d.moved&&ev.type==='pointerup'){if(d.k==='pos')P.protect(sym,d.price);else{const e=P.amend(+d.k,d.price);if(e)notice(e,'warning');}}refresh();};
  layer.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;ev.stopPropagation();const k=b.closest('.dk-line').dataset.k;if(k==='pos'){P.close(sym);notice(`模擬平倉：${sym}`);}else P.cancel(+k);refresh();};
  layer.ondblclick=ev=>ev.stopPropagation();

  // ---------- 掛單簿 ----------
  function drawBook(){const el=$('#dkBook');if(!el)return;el.hidden=!book;if(!book)return;
    const mx=Math.max(...book.a.concat(book.b).map(x=>x[1])),row=(x,c)=>`<button type="button" class="${c}" data-px="${x[0]}" style="--w:${(x[1]/mx*100).toFixed(0)}%"><span>${fmtPrice(x[0])}</span><span>${x[1]>=100?x[1].toFixed(1):x[1].toFixed(3)}</span></button>`;
    const h=`<h4>掛單 <small>Binance・價差 ${fmtPrice(book.a[0][0]-book.b[0][0],book.a[0][0])}</small></h4>${book.a.slice(0,4).reverse().map(x=>row(x,'ask')).join('')}${book.b.slice(0,4).map(x=>row(x,'bid')).join('')}`;
    if(!el.matches(':hover')||!el.childElementCount)el.innerHTML=h;}

  function refresh(){drawDock();calc();lsig='';drawLines();chart()?.draw();}
  function gotPrice(s,p){
    if(my!==session)return;const fills=P.tick(s,p);
    if(s===sym){chart()?.setMark(p,inBar());onPrice(p,live);if(document.activeElement?.id!=='dkPct')calc();}
    drawDock();drawLines();
    if(fills.length){notice(fills.map(x=>`模擬成交：${TYPE[x.type]||''}${x.side>0?'買進':'賣出'} ${x.qty} ${x.sym}，${fmtPrice(x.price)}${x.pnl===null?'':`，損益 ${sgn(x.pnl,P.spec(x.sym).cur)}`}`).join('；'));refresh();}
  }
  const get=async path=>{let err;for(const h of HOSTS){const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(h+path,{signal:c.signal});if(r.ok)return await r.json();err=Error('HTTP '+r.status);}catch(e){err=e;}finally{clearTimeout(t);}}throw err;};
  const every=(ms,fn)=>{let busy=false;const go=async()=>{if(busy||document.hidden||my!==session)return;busy=true;try{await fn();}catch{}finally{busy=false;}};timers.push(setInterval(go,ms));go();};
  const held=()=>[...new Set([...Object.keys(P.s.pos),...P.s.orders.map(o=>o.sym)])].filter(s=>s!==sym);
  if(mode==='demo'){every(1500,async()=>{const m=mk();gotPrice(sym,roundTo(m*Math.exp((Math.random()-.5)*0.0024),sp.tick||0.01)||m);});}
  else{
    if(pair)every(3000,async()=>{try{const [t,d]=await Promise.all([get('/api/v3/ticker/price?symbol='+pair),get(`/api/v3/depth?limit=5&symbol=${pair}`)]);if(my!==session)return;
      live=true;book=d.asks?.length&&d.bids?.length?{a:d.asks.map(x=>x.map(Number)),b:d.bids.map(x=>x.map(Number))}:null;gotPrice(sym,Number(t.price));drawBook();}catch(e){live=false;book=null;drawBook();throw e;}});
    else every(60000,async()=>{const p=await latest(sym);if(p)gotPrice(sym,p);});
    every(20000,async()=>{for(const s of held()){const pr=pairOf(s);if(pr)gotPrice(s,Number((await get('/api/v3/ticker/price?symbol='+pr)).price));}});
    every(60000,async()=>{for(const s of held())if(!pairOf(s)){const p=await latest(s).catch(()=>null);if(p)gotPrice(s,p);}});
  }
  drawPanel();drawDock();chart()?.setMark(mk(),false);drawLines();
  return {drawLines};
}
