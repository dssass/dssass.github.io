/**
 * 模擬交易引擎（V7.0）：只在瀏覽器裡記帳，不連任何券商，也不會送出真單。
 * 純邏輯、不碰畫面。撮合只在頁面開著、收到新價格時發生。
 */
const FUT_MULT={'FUT:TX':200,'FUT:MTX':50,'FUT:TMF':10,'ES=F':50,'NQ=F':20,'YM=F':5,'RTY=F':50,'MES=F':5,'MNQ=F':2,'BTC=F':5,'ETH=F':50,
  'ZN=F':1000,'ZB=F':1000,'GC=F':100,'SI=F':5000,'HG=F':25000,'PL=F':50,'PA=F':100,'CL=F':1000,'BZ=F':1000,'NG=F':10000,'ZW=F':50,'ZC=F':50,'ZS=F':50,'KC=F':375};
export const CLS_NAME={stock:'股票',crypto:'加密貨幣',fut:'期貨'};
const ok=v=>typeof v==='number'&&Number.isFinite(v);

/** 商品規格：幣別、每點價值、最小數量、最小跳動。 */
export function specOf(sym,price=100){
  const base={sym,mult:1,step:1,cur:'USD',cls:'stock',unit:'股',tradable:true,why:''};
  if(/^\^/.test(sym)||/=X$/.test(sym)||sym==='DX-Y.NYB')return {...base,tick:0.01,tradable:false,why:sym==='^TWII'?'加權指數不能直接交易，請改選台指期 FUT:TX。':'指數和匯率不能直接交易，請改選期貨、ETF 或個股。'};
  if(/-(USD|USDT)$/.test(sym)||sym.startsWith('CRYPTO:')){
    const step=price>=1000?0.001:price>=10?0.01:price>=0.1?1:100;
    return {...base,cls:'crypto',step,unit:sym.replace(/^CRYPTO:/,'').replace(/[-_/]?USDT?$/,''),tick:price>=1000?0.1:price>=1?0.01:price>=0.01?0.0001:0.000001};}
  if(FUT_MULT[sym])return {...base,cls:'fut',mult:FUT_MULT[sym],unit:'口',cur:sym.startsWith('FUT:')?'TWD':'USD',tick:sym.startsWith('FUT:')?1:price>=1000?0.25:price>=10?0.01:0.0001};
  if(/\.(TW|TWO)$/.test(sym)){
    const etf=/^00/.test(sym),tick=etf?(price<50?0.01:0.05):price<10?0.01:price<50?0.05:price<100?0.1:price<500?0.5:price<1000?1:5;
    return {...base,cur:'TWD',tick};}
  if(/=F$/.test(sym)||/\.[A-Z]{1,3}$/.test(sym))return {...base,tick:0.01,tradable:false,why:'模擬帳戶只支援台幣和美元計價的商品。'};
  return {...base,tick:price>=1?0.01:0.0001};
}
const decs=n=>{const s=String(n);if(s.includes('e-'))return +s.split('e-')[1];return (s.split('.')[1]||'').length;};
export const roundTo=(v,step)=>+(Math.round(v/step)*step).toFixed(decs(step));
export const floorTo=(v,step)=>+(Math.floor(v/step+1e-9)*step).toFixed(decs(step));

const DEF={init:{TWD:1000000,USD:30000},fee:0.0003,risk:0.01,lev:{stock:1,crypto:5,fut:10}};
export const blank=(cfg={})=>{const c={...structuredClone(DEF),...cfg};return {v:1,cfg:c,cash:{...c.init},pos:{},orders:[],fills:[],marks:{},seq:1};};

export class Paper{
  constructor(store,key){this.store=store;this.key=key;this.s=blank();
    try{const d=JSON.parse(store?.getItem(key)||'null');if(d&&d.v===1){const b=blank();this.s={...b,...d,cfg:{...b.cfg,...d.cfg,init:{...b.cfg.init,...d.cfg?.init},lev:{...b.cfg.lev,...d.cfg?.lev}}};}}catch{}}
  save(){try{this.store?.setItem(this.key,JSON.stringify(this.s));}catch{}}
  reset(cfg){this.s=blank({...this.s.cfg,...cfg});this.save();}
  setCfg(p){Object.assign(this.s.cfg,p);this.save();}
  mark(sym){return this.s.marks[sym]?.p??this.s.pos[sym]?.avg??null;}
  spec(sym,p){return specOf(sym,p??this.mark(sym)??100);}
  lev(sym){return this.s.cfg.lev[this.spec(sym).cls]||1;}
  upnl(sym){const p=this.s.pos[sym];if(!p)return 0;return p.side*(this.mark(sym)-p.avg)*p.qty*this.spec(sym).mult;}
  /** 帳戶總覽（依幣別分開，不做匯率換算）。 */
  account(cur){
    const s=this.s;let up=0,used=0,held=0;
    for(const [sym,p] of Object.entries(s.pos)){const sp=this.spec(sym);if(sp.cur!==cur)continue;up+=this.upnl(sym);used+=p.avg*p.qty*sp.mult/this.lev(sym);}
    for(const o of s.orders){if(o.reduce)continue;const sp=this.spec(o.sym);if(sp.cur!==cur)continue;held+=o.price*this.opening(o.sym,o.side,o.qty)*sp.mult/this.lev(o.sym);}
    const equity=s.cash[cur]+up,d=new Date();d.setHours(0,0,0,0);
    const today=s.fills.filter(f=>f.t>=+d&&this.spec(f.sym).cur===cur).reduce((a,f)=>a+(f.pnl||0)-f.fee,0);
    return {equity,cash:s.cash[cur],upnl:up,used,held,free:Math.max(0,equity-used-held),today};
  }
  /** 這筆數量中，真正會增加曝險的部分（反向單先抵銷現有部位）。 */
  opening(sym,side,qty){const p=this.s.pos[sym];return p&&p.side!==side?Math.max(0,qty-p.qty):qty;}
  maxQty(sym,side,price){
    const sp=this.spec(sym,price),a=this.account(sp.cur),p=this.s.pos[sym],per=price*sp.mult*(1/this.lev(sym)+this.s.cfg.fee);
    return floorTo((per>0?a.free/per:0)+(p&&p.side!==side?p.qty:0),sp.step);
  }
  estimate({sym,side,qty,price,tp,sl}){
    const sp=this.spec(sym,price),n=price*qty*sp.mult,fee=this.s.cfg.fee,a=this.account(sp.cur);
    const at=x=>ok(x)?side*(x-price)*qty*sp.mult-(price+x)*qty*sp.mult*fee:null;
    const loss=at(sl),gain=at(tp);
    return {notional:n,margin:n/this.lev(sym),fee:n*fee,loss,gain,pct:loss!==null&&a.equity>0?Math.max(0,-loss)/a.equity:null,rr:loss!==null&&gain!==null&&loss<0?gain/-loss:null,cur:sp.cur};
  }
  check({sym,side,type,qty,price,tp,sl,reduce}){
    const m=this.mark(sym),sp=this.spec(sym,m);
    if(!sp.tradable)return sp.why;
    if(!ok(m))return '還沒有這個商品的價格。';
    if(!(ok(qty)&&qty>0))return '請輸入數量。';
    if(Math.abs(roundTo(qty,sp.step)-qty)>1e-9)return `數量的最小單位是 ${sp.step} ${sp.unit}。`;
    const e=type==='market'?m:price;
    if(!(ok(e)&&e>0))return '請輸入價格。';
    if(type==='stop'&&side*(price-m)<=0)return side>0?'停損買進的觸發價要高於現價。':'停損賣出的觸發價要低於現價。';
    if(reduce)return '';
    if(tp!=null&&!(ok(tp)&&side*(tp-e)>0))return side>0?'停利價要高於進場價。':'停利價要低於進場價。';
    if(sl!=null&&!(ok(sl)&&sl>0&&side*(sl-e)<0))return side>0?'停損價要低於進場價。':'停損價要高於進場價。';
    const op=this.opening(sym,side,qty),need=e*sp.mult*(op/this.lev(sym)+qty*this.s.cfg.fee);
    if(op>0&&need>this.account(sp.cur).free+1e-6)return '可用資金不足。';
    return '';
  }
  place(o){
    const err=this.check(o);if(err)return {err};
    const m=this.mark(o.sym),id=this.s.seq++,ord={id,sym:o.sym,side:o.side,type:o.type,price:o.price,qty:o.qty,tp:o.tp??null,sl:o.sl??null,reduce:!!o.reduce,oco:o.oco??null,t:Date.now()};
    if(o.type==='market'||(o.type==='limit'&&o.side*(m-o.price)<=0)){this.exec(ord,m);this.save();return {id,filled:true};}
    this.s.orders.push(ord);this.save();return {id,filled:false};
  }
  /** 掛在部位上的停利／停損（只減倉）。 */
  attach(sym,kind,price,qty,oco=null){const p=this.s.pos[sym];if(!p)return;
    this.s.orders.push({id:this.s.seq++,sym,side:-p.side,type:kind,price,qty:qty??p.qty,tp:null,sl:null,reduce:true,oco,t:Date.now()});}
  protect(sym,price){const p=this.s.pos[sym],m=this.mark(sym);if(!p||!(price>0))return;this.attach(sym,p.side*(price-m)>0?'tp':'sl',price);this.save();}
  amend(id,price){const o=this.s.orders.find(x=>x.id===id);if(!o||!(price>0))return '';
    const m=this.mark(o.sym);
    if(!o.reduce){
      if(o.type==='stop'&&o.side*(price-m)<=0)return '停損單的觸發價不能越過現價。';
      if(o.tp!=null&&o.side*(o.tp-price)<=0)return '新價格越過了這張單的停利價，沒有更改。';
      if(o.sl!=null&&o.side*(o.sl-price)>=0)return '新價格越過了這張單的停損價，沒有更改。';
      const sp=this.spec(o.sym),extra=(price-o.price)*this.opening(o.sym,o.side,o.qty)*sp.mult/this.lev(o.sym);
      if(extra>this.account(sp.cur).free)return '可用資金不足，沒有更改。';
    }else if(this.hit({...o,price},m))return `${o.type==='tp'?'停利':'停損'}價不能越過現價；要立刻出場請按平倉。`;
    o.price=price;if(this.hit(o,m)){this.drop(id);this.exec(o,m);}this.save();return '';}
  drop(id){this.s.orders=this.s.orders.filter(o=>o.id!==id);}
  cancel(id){this.drop(id);this.save();}
  cancelAll(){this.s.orders=[];this.save();}
  close(sym){const p=this.s.pos[sym];if(!p)return;this.exec({id:this.s.seq++,sym,side:-p.side,type:'close',qty:p.qty,reduce:true},this.mark(sym));this.save();}
  closeAll(){for(const s of Object.keys(this.s.pos))this.close(s);}
  hit(o,p){return o.type==='limit'||o.type==='tp'?o.side*(p-o.price)<=0:o.side*(p-o.price)>=0;}
  /** 新價格進來：更新市價並撮合。回傳這次成交的紀錄。 */
  tick(sym,p){
    if(!(ok(p)&&p>0))return [];
    this.s.marks[sym]={p,t:Date.now()};const n0=this.s.fills.length?this.s.fills[0].id:0,out=[];
    for(const o of [...this.s.orders]){if(o.sym!==sym||!this.s.orders.includes(o)||!this.hit(o,p))continue;
      this.drop(o.id);this.exec(o,o.type==='limit'||o.type==='tp'?o.price:p);}
    for(const f of this.s.fills){if(f.id<=n0)break;out.push(f);}
    if(out.length)this.save();return out;
  }
  exec(o,price){
    const s=this.s,sp=this.spec(o.sym,price);let p=s.pos[o.sym],qty=o.qty,pnl=null;
    if(o.reduce){if(!p||p.side===o.side)return;qty=Math.min(qty,p.qty);}
    const fee=price*qty*sp.mult*s.cfg.fee;
    if(p&&p.side!==o.side){
      const q=Math.min(qty,p.qty);pnl=p.side*(price-p.avg)*q*sp.mult;p.qty=roundTo(p.qty-q,sp.step);const rest=roundTo(qty-q,sp.step);
      if(p.qty<=0){delete s.pos[o.sym];s.orders=s.orders.filter(x=>!(x.sym===o.sym&&x.reduce));}
      if(rest>0)s.pos[o.sym]={side:o.side,qty:rest,avg:price,t:Date.now()};
    }else if(p){p.avg=(p.avg*p.qty+price*qty)/(p.qty+qty);p.qty=roundTo(p.qty+qty,sp.step);}
    else s.pos[o.sym]={side:o.side,qty,avg:price,t:Date.now()};
    s.cash[sp.cur]+=(pnl||0)-fee;
    s.fills.unshift({id:s.seq++,t:Date.now(),sym:o.sym,side:o.side,qty,price,pnl,fee,type:o.type});s.fills.length=Math.min(s.fills.length,200);
    if(o.oco)s.orders=s.orders.filter(x=>x.oco!==o.oco);
    p=s.pos[o.sym];
    if(!o.reduce&&p&&p.side===o.side&&(o.tp!=null||o.sl!=null)){
      const oco='g'+s.seq++,q=Math.min(qty,p.qty);if(o.tp!=null)this.attach(o.sym,'tp',o.tp,q,oco);if(o.sl!=null)this.attach(o.sym,'sl',o.sl,q,oco);}
  }
}
