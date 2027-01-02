/**
 * 策略驗證工具（預先訂好的規則，跑完不回頭調參數）
 *  - runSMC：把「價格行為／SMC 共振訊號」變成可交易規則，以 R 評估
 *  - bootstrapCI：逐筆 R 重抽樣的期望值 95% 信賴區間
 *  - randomBaseline：同方向、同持有長度、同風險倍數（以 ATR 計）、同一段期間的隨機進場對照組
 */
import {analyze,confluenceAt,decide} from './pa.mjs?v=7.50';
import {atr as pineAtr,rStats} from './strategies.mjs?v=7.50';

/**
 * SMC 共振交易規則（2026/10/14 訂定）：
 *  進場：收盤時共振判斷由非該方向轉為「做多／做空」（訊號出現的第一根），下一根開盤進場
 *  停損：共振檢查表給的參考止損（前低／前高外 0.1 ATR）；1R＝進場價到停損的距離
 *       停損距離小於 0.25 ATR 或在進場價錯誤一側時，該筆不進場
 *  出場：盤中觸及停損（跳空以開盤價）→ 出現反向訊號（收盤）→ 持有滿 10 根（收盤）
 *  一次一個部位；單邊手續費 0.05%
 */
export function runSMC(rows,{swing=5,recent=10,horizon=10,fee=0.0005,minRiskAtr=0.25}={}){
  const A=analyze(rows,{swing,recent}),{bars,n}=A,at=A.atr;
  const start=Math.max(60,swing*4);
  let prev='flat',pos=0,entry=0,stop=0,risk=0,entryI=-1,pend=null;const trades=[];
  for(let i=start;i<n;i++){
    const b=bars[i];
    if(pend){
      const e=b.open,r=(e-pend.stop)*pend.dir;
      if(r>0&&r>=minRiskAtr*(at[i-1]||Infinity)){pos=pend.dir;entry=e;stop=pend.stop;risk=r;entryI=i;}
      pend=null;
    }
    const ck=confluenceAt(A,i,recent),d=decide(ck).action;
    if(pos){
      let px=null,reason='';
      if(pos===1&&b.low<=stop){px=Math.min(stop,b.open);reason='停損';}
      else if(pos===-1&&b.high>=stop){px=Math.max(stop,b.open);reason='停損';}
      else if((pos===1&&d==='short'&&prev!=='short')||(pos===-1&&d==='long'&&prev!=='long')){px=b.close;reason='反向訊號';}
      else if(i-entryI>=horizon-1){px=b.close;reason='持有滿 10 根';}
      if(px!==null){
        trades.push({side:pos,entryI,exitI:i,entry,exit:px,stop,risk,R:(pos*(px-entry)-fee*(entry+px))/risk,reason,entryTime:bars[entryI].time,date:bars[entryI].date,exitDate:b.date});
        pos=0;
      }
    }
    if(!pos&&d!=='flat'&&d!==prev){const side=d==='long'?ck.long:ck.short;if(Number.isFinite(side.stop))pend={dir:d==='long'?1:-1,stop:side.stop};}
    prev=d;
  }
  return {trades,all:rStats(trades),long:rStats(trades.filter(t=>t.side===1)),short:rStats(trades.filter(t=>t.side===-1))};
}

function rng(seed){let x=(seed>>>0)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}

/** 逐筆 R 的期望值 bootstrap 95% 信賴區間。 */
export function bootstrapCI(R,B=2000,seed=7){
  const n=R.length;if(n<2)return null;
  const r=rng(seed),means=new Float64Array(B);
  for(let b=0;b<B;b++){let s=0;for(let k=0;k<n;k++)s+=R[(r()*n)|0];means[b]=s/n;}
  means.sort();return [means[Math.floor(B*0.025)],means[Math.floor(B*0.975)]];
}

/**
 * 隨機進場對照組。items：[{bars, trades, lo, hi}]，lo/hi＝可抽樣的 K 棒索引範圍（同一段期間）。
 * 每筆真實交易配一筆隨機交易：同方向、同持有根數、同「風險／ATR」倍數，並套用停損。
 * 回傳隨機期望值的平均，以及隨機結果 ≥ 真實期望值的比例（p 值，越小代表進場時機越有用）。
 */
export function randomBaseline(items,{runs=300,fee=0.0005,seed=11}={}){
  const prep=items.map(it=>({...it,atr:it.atr||pineAtr(it.bars,14)}));
  const actual=[];for(const it of prep)for(const t of it.trades)actual.push(t.R);
  if(!actual.length)return null;
  const actMean=actual.reduce((a,v)=>a+v,0)/actual.length;
  const r=rng(seed),means=[];
  for(let run=0;run<runs;run++){
    let s=0,c=0;
    for(const it of prep){
      const {bars,atr:at}=it;
      for(const t of it.trades){
        const hold=Math.max(1,t.exitI-t.entryI+1),k=t.risk/(at[t.entryI-1]||at[t.entryI]);
        const lo=Math.max(it.lo,15),hi=Math.min(it.hi,bars.length-hold-1);if(hi<=lo)continue;
        const j=lo+Math.floor(r()*(hi-lo)),e=bars[j].open,risk=k*(at[j-1]||at[j]),side=t.side,st=e-side*risk;
        let px=null;
        for(let m=j;m<j+hold;m++){const bb=bars[m];if(side===1&&bb.low<=st){px=Math.min(st,bb.open);break;}if(side===-1&&bb.high>=st){px=Math.max(st,bb.open);break;}}
        if(px===null)px=bars[j+hold-1].close;
        s+=(side*(px-e)-fee*(e+px))/risk;c++;
      }
    }
    if(c)means.push(s/c);
  }
  const base=means.reduce((a,v)=>a+v,0)/means.length;
  return {actual:actMean,base,edge:actMean-base,p:means.filter(v=>v>=actMean).length/means.length,runs:means.length};
}

/** 摘要：rStats＋信賴區間。 */
export function summarize(trades){
  const st=rStats(trades);if(!st.n)return st;
  st.ci=bootstrapCI(trades.map(t=>t.R));return st;
}

/** 驗證等級：同時看樣本外期望值、信賴區間下界與對照組。 */
export function verdict(holdout,baseline){
  if(!holdout||!holdout.n||holdout.n<20)return {level:'樣本不足',tone:'flat'};
  const lo=holdout.ci?.[0]??-Infinity,p=baseline?.p??1;
  if(holdout.ev>0&&lo>0&&p<0.05)return {level:'證據強',tone:'long'};
  if(holdout.ev>0&&(lo>0||p<0.1))return {level:'證據中等',tone:'long'};
  if(holdout.ev>0)return {level:'證據弱',tone:'flat'};
  return {level:'未通過',tone:'short'};
}
