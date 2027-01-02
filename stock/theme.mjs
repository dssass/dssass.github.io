/**
 * 淺色／深色主題（V7.9）。CSS 的顏色在 desk.css 最前面的兩組變數；畫在 canvas 上的顏色在這裡。
 * C 是同一個物件，換主題時直接改內容，所以畫圖的地方每次畫都會拿到目前的顏色。
 */
export const THEME_KEY='alphaSimTheme';
const DARK={light:false,up:'#3fb68b',down:'#e5625e',upVol:'rgba(63,182,139,.38)',downVol:'rgba(229,98,94,.38)',
  grid:'rgba(255,255,255,.045)',plotGrid:'rgba(255,255,255,.07)',axis:'#8b949e',axisLine:'#20262c',cross:'#5d6771',crossBg:'#39424b',text:'#e6e9ec',label:'#c9d1d8',bg:'#0c0f12',
  onMark:'#07110d',mark:'rgba(230,233,236,.045)',draw:'#7fb2ff',sel:'#ffffff',ema2:'#7d8790',divPos:'#FFEB3B',divNeg:'#7C6CF0'};
const LIGHT={light:true,up:'#109a72',down:'#e0444f',upVol:'rgba(16,154,114,.30)',downVol:'rgba(224,68,79,.28)',
  grid:'rgba(23,32,42,.055)',plotGrid:'rgba(23,32,42,.10)',axis:'#5f6873',axisLine:'#e3e7eb',cross:'#8a939d',crossBg:'#3a434d',text:'#171b20',label:'#3d464f',bg:'#ffffff',
  onMark:'#ffffff',mark:'rgba(23,32,42,.055)',draw:'#1f6feb',sel:'#171b20',ema2:'#8a939d',divPos:'#F2B705',divNeg:'#5B49D6'};
export const C={...DARK};
export const themeName=()=>C.light?'light':'dark';
export function setTheme(name,save=true){
  Object.assign(C,name==='dark'?DARK:LIGHT);
  const d=globalThis.document;if(d){d.documentElement.dataset.theme=themeName();d.querySelector('meta[name="theme-color"]')?.setAttribute('content',C.bg);}
  if(save)try{localStorage.setItem(THEME_KEY,themeName());}catch{/* 無痕模式不能存，這次照樣換 */}
}
/** 淺色底上，太亮的黃、青線條調深一點才看得清楚。 */
export function ink(hex){
  if(!C.light||!/^#[0-9a-f]{6}$/i.test(hex||''))return hex;
  const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255,l=(.2126*r+.7152*g+.0722*b)/255;
  if(l<.55)return hex;const k=.5/l;
  return '#'+[r,g,b].map(x=>Math.round(x*k).toString(16).padStart(2,'0')).join('');
}
