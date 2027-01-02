/** 交易學堂章節：依教材觀念重新整理，並註明本網站的實際計算規則。 */
const UP='#3fb68b',DN='#e5625e',AM='#e0a73a',BL='#5b9dff',TX='#e6e9ec',MU='#8b949e';

const candleSVG=`<svg class="mini-diagram" viewBox="0 0 320 170" role="img" aria-label="K 棒結構示意：上影線、實體、下影線">
 <line x1="80" y1="18" x2="80" y2="150" stroke="${UP}" stroke-width="2"/><rect x="62" y="50" width="36" height="62" fill="${UP}" rx="2"/>
 <line x1="230" y1="18" x2="230" y2="150" stroke="${DN}" stroke-width="2"/><rect x="212" y="40" width="36" height="74" fill="${DN}" rx="2"/>
 <g fill="${TX}" font-size="11"><text x="104" y="22">最高價</text><text x="104" y="54">收盤價</text><text x="104" y="114">開盤價</text><text x="104" y="152">最低價</text>
 <text x="254" y="44">開盤價</text><text x="254" y="118">收盤價</text></g>
 <g fill="${MU}" font-size="10"><text x="18" y="36">上影線</text><text x="26" y="84">實體</text><text x="18" y="134">下影線</text></g>
 <text x="58" y="168" fill="${UP}" font-size="11">陽線（收 &gt; 開）</text><text x="206" y="168" fill="${DN}" font-size="11">陰線（收 &lt; 開）</text></svg>`;

const bosSVG=`<svg class="mini-diagram" viewBox="0 0 340 176" role="img" aria-label="BOS 與 CHoCH 示意：多頭結構中順勢突破前高為 BOS，跌破最後一個更高低點為 CHoCH">
 <polyline points="10,150 50,100 75,125 115,75 140,100 180,45 205,85 228,68 262,120 282,100 320,150" fill="none" stroke="${TX}" stroke-width="2" stroke-linejoin="round"/>
 <line x1="115" y1="75" x2="158" y2="75" stroke="${UP}" stroke-width="1.5" stroke-dasharray="4 3"/>
 <line x1="205" y1="85" x2="239" y2="85" stroke="${DN}" stroke-width="1.5" stroke-dasharray="4 3"/>
 <g font-size="10" font-weight="700">
  <text x="42" y="93" fill="${UP}">HH</text><text x="68" y="139" fill="${UP}">HL</text><text x="107" y="68" fill="${UP}">HH</text><text x="133" y="114" fill="${UP}">HL</text><text x="172" y="38" fill="${UP}">HH</text><text x="181" y="97" fill="${UP}">HL</text>
  <text x="222" y="61" fill="${DN}">LH</text><text x="256" y="134" fill="${DN}">LL</text><text x="276" y="93" fill="${DN}">LH</text>
  <text x="122" y="88" fill="${UP}">BOS</text><text x="211" y="99" fill="${DN}">CHoCH</text></g>
 <text x="10" y="170" fill="${MU}" font-size="10">順勢收盤突破前高＝BOS；收盤跌破最後一個 HL＝CHoCH（性質改變）</text></svg>`;

const fvgSVG=`<svg class="mini-diagram" viewBox="0 0 320 170" role="img" aria-label="FVG 失衡區示意：第 1 根高點與第 3 根低點之間的價格真空">
 <rect x="40" y="80" width="268" height="32" fill="${BL}" opacity=".2"/>
 <line x1="40" y1="80" x2="308" y2="80" stroke="${BL}" stroke-dasharray="3 3" opacity=".7"/><line x1="40" y1="112" x2="308" y2="112" stroke="${BL}" stroke-dasharray="3 3" opacity=".7"/>
 <line x1="70" y1="112" x2="70" y2="152" stroke="${UP}" stroke-width="2"/><rect x="58" y="120" width="24" height="22" fill="${UP}"/>
 <line x1="160" y1="30" x2="160" y2="142" stroke="${UP}" stroke-width="2"/><rect x="148" y="40" width="24" height="92" fill="${UP}"/>
 <line x1="222" y1="18" x2="222" y2="80" stroke="${UP}" stroke-width="2"/><rect x="210" y="28" width="24" height="42" fill="${UP}"/>
 <g fill="${TX}" font-size="10"><text x="86" y="126">第 1 根高點</text><text x="238" y="76">第 3 根低點</text></g>
 <text x="262" y="100" fill="${BL}" font-size="11" font-weight="700">FVG</text>
 <text x="14" y="166" fill="${MU}" font-size="10">兩者沒有重疊 → 中間是價格真空，之後常被回補</text></svg>`;

const ratio=(rows)=>`<div class="table-scroller"><table class="table lesson-table"><thead><tr><th>型態</th><th>AB / XA</th><th>BC / AB</th><th>CD / BC</th><th>D 點（相對 XA）</th><th>性格</th></tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i===0?'strong':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export const LESSONS=[
{title:'K 棒的結構與形成',sub:'實體、影線、收盤位置',html:`${candleSVG}
<p>一根 K 棒記錄一段時間內的開盤、最高、最低、收盤，是多空力量拉扯後的結果。</p>
<ul><li><b>實體</b>：開盤到收盤的距離。實體大代表力道強；實體小代表猶豫或換手。</li>
<li><b>上影線</b>：價格曾被推高但守不住，常見於高位賣壓、追高失敗或洗盤。</li>
<li><b>下影線</b>：價格曾被砸低但有買盤拉回，代表低位承接或守價。</li>
<li><b>收盤位置</b>：收在上緣＝多方控制；收在下緣＝空方控制；收在中間＝市場猶豫。</li></ul>
<p>一根 K 棒的形成可以拆成四段：<b>推動</b>（試著建立方向）→<b>拉回</b>（對手盤出現）→<b>拉鋸</b>（多空換手）→<b>收盤定價</b>。收盤後，這根 K 就成為下一根 K 的結構基準。</p>
<p class="tip-line">K 棒看的是「過程」，不是單一訊號；成交量才是有沒有真的下重手的證據。</p>`},
{title:'K 棒型態與背後意圖',sub:'強弱訊號、反轉、洗盤',html:`
<div class="two-list"><div><h4>偏多</h4><ul><li><b>大陽棒</b>：實體大、影線短、收在高點附近，延續機率較高。</li><li><b>下影陽（Pin Bar）</b>：長下影、收陽，代表掃掉下方止損後被買回。</li><li><b>突破陽棒</b>：收盤站上壓力或箱體上緣，結構可能進入趨勢段。</li><li><b>多頭吞噬</b>：陽線實體完整包住前一根陰線實體。</li></ul></div>
<div><h4>偏空</h4><ul><li><b>大陰棒</b>：實體長、收在低點附近，通常仍有續跌空間。</li><li><b>上影陰（Pin Bar）</b>：長上影、收陰，高點誘多後被砸下。</li><li><b>跌破陰棒</b>：收盤跌破支撐或箱體下緣。</li><li><b>空頭吞噬</b>：陰線實體完整包住前一根陽線實體。</li></ul></div></div>
<ul><li><b>母子線（Inside Bar）</b>：整根 K 包在前一根之內，代表壓縮蓄能，突破方向常帶出下一段。</li>
<li><b>十字線</b>：開收盤幾乎相同。高位十字＋放量要提防轉折；低位十字＋縮量可能是止跌。</li>
<li><b>假突破（流動性獵取）</b>：創新高或新低後迅速收回，常是 SMC 的進場線索。</li></ul>
<p class="rule"><b>本站判斷規則</b>：大陽／大陰＝實體 ≥ 70% 全長且全長 ≥ 1.2 ATR；Pin Bar＝主要影線 ≥ 實體 2 倍且 ≥ 55% 全長；十字＝實體 ≤ 10% 全長；突破／跌破＝收盤越過前 20 根最高／最低點。</p>`},
{title:'成交量的核心邏輯',sub:'五種量能狀態與主力三階段',html:`
<p>主力可以畫出 K 棒，卻很難偽造大量成交，所以量能是「真實資金有沒有參與」的證據。</p>
<ul><li><b>放量上漲</b>：買盤確認，多頭健康。</li><li><b>縮量回檔</b>：賣壓弱，多半是正常回測（只適用上升趨勢）。</li><li><b>放量下跌</b>：砸盤，空方趨勢確立。</li><li><b>縮量橫盤</b>：觀望或控盤，準備方向性突破。</li><li><b>天量</b>：高位天量常是出貨；低位天量常是恐慌賣壓出清。</li></ul>
<p><b>量價四關係</b>：量增＝趨勢啟動；量縮＝趨勢疲乏；價漲量縮＝虛漲、不追；價跌量縮＝洗盤、偏良性。</p>
<p><b>主力三階段</b>：吸貨（量低、不破前低、低位下影＋量增）→ 拉高（量群放大、實體變長）→ 出貨（高位巨量＋長上影，或價漲量縮）。</p>
<p class="rule"><b>本站判斷規則</b>：以 20 期均量為基準；≥ 2.5 倍為天量（依近 60 根區間位置分高位／低位）；≥ 1.5 倍為放量；≤ 0.7 倍為縮量。量能不能單獨當進場理由，要搭配價格與結構。</p>`},
{title:'斐波那契：回撤與延伸',sub:'健康回調、深度洗盤、延伸目標',html:`
<div class="table-scroller"><table class="table lesson-table"><thead><tr><th>回撤比例</th><th>意義</th></tr></thead><tbody>
<tr><td class="strong">0.382 ～ 0.618</td><td>最常見的健康回調區，主力常在此重新佈局；止跌後多半延續原趨勢。</td></tr>
<tr><td class="strong">0.705 ～ 0.786</td><td>深度洗盤區，散戶容易被洗出、主力重新吸籌；守住仍可能延續。</td></tr>
<tr><td class="strong">跌破 0.786</td><td>整段上漲結構可能失效，價格可能回到 1.0（起漲點）。</td></tr></tbody></table></div>
<p><b>延伸目標</b>：回調結束後，以「回調低點＋區間長度 × 1 / 1.272 / 1.618」估算第一、第二、第三目標，常用於分批止盈。</p>
<p><b>反彈做空模型</b>：上漲 → 第一段下跌 → 技術性反彈到 0.618～0.786 → 空方重新進場 → 延伸下跌。多頭看 0.5～0.786 回調做多，空頭看 0.618～0.786 反彈做空；市場漲跌更替，不要死守單一方向。</p>
<p class="rule"><b>本站計算方式</b>：多頭結構取最近一個已確認擺動低點到其後最高點為區間（空頭反之），並把 0.5 當成折價／溢價分界、0.618～0.786 標為 OTE。</p>`},
{title:'SMC 聰明錢概念',sub:'結構、流動性、OB、FVG、溢價折價',html:`${bosSVG}
<ul><li><b>市場結構</b>：HH（更高高點）＋HL（更高低點）＝多頭；LH＋LL＝空頭。看趨勢靠結構，不靠感覺。</li>
<li><b>BOS</b>（Break of Structure）：順勢突破前一個擺動點，趨勢延續。<b>CHoCH</b>（Change of Character）：逆勢突破，趨勢可能反轉。結構轉換要有<b>實體 K 收盤</b>越過，只有影線刺破不算。</li>
<li><b>流動性</b>：上方是空單止損（買方流動性），下方是多單止損（賣方流動性）。等高點／等低點是止損最集中的地方。</li>
<li><b>流動性掃蕩</b>：假突破高低點、掃完止損再反轉，也就是常說的針尖、誘多誘空。</li>
<li><b>訂單塊 OB</b>：上漲前最後一根陰 K（多方 OB）、下跌前最後一根陽 K（空方 OB），是機構最後進場的位置。</li>
<li><b>破壞塊 Breaker</b>：OB 被收盤跌破後，支撐轉壓力；若價格又收復回來，可能是假跌破（PO3／AMD）。</li>
<li><b>溢價／折價</b>：區間 0.5 以上是溢價區（找做空），以下是折價區（找做多）。</li></ul>
${fvgSVG}
<p><b>多時區用法</b>：先看大時區（4H／日線）在溢價還是折價，再到小時區找同方向的位置。例如 4H 在溢價區、15 分在折價區，應等 15 分反彈到它的溢價區，順著 4H 的方向找空。</p>
<p class="rule"><b>本站計算方式</b>：擺動點需左右各 N 根確認（可在上方調整），BOS／CHoCH 以收盤價判斷；OB 取推動段起點附近最後一根反向 K；FVG 需大於 0.1 ATR；收盤穿越 FVG 後改標為 IFVG。</p>`},
{title:'諧波型態 XABCD',sub:'找潛在反轉區（D 點）',html:`
<p>諧波是用斐波那契比率去量測「推進 → 回調 → 再推進」的節奏，最後一段延伸常伴隨情緒極端、假突破或動能衰竭，終點 D 就是潛在反轉區。重點不是圖形本身，而是市場走到極限後的反應。</p>
${ratio([['加特利 Gartley','0.618','0.382～0.886','1.272～1.618','0.786','教科書型，結構最工整，但完美型態少見'],['蝙蝠 Bat','0.382～0.5','0.382～0.886','1.618～2.618','0.886','穩定型，回調有秩序，像整理後延續'],['蝴蝶 Butterfly','0.786','0.382～0.886','1.618～2.24','1.27～1.618','假突破反轉型，D 點突破 X，掃流動性後反殺'],['螃蟹 Crab','0.382～0.618','0.382～0.886','2.24～3.618','1.618','極限反轉型，最後一段延伸誇張、常爆量'],['深蟹 Deep Crab','0.886','0.382～0.886','2.0～3.618','1.618','螃蟹的深回撤版本'],['鯊魚 Shark','0.382～0.886','1.13～1.618','1.618～2.24','0.886～1.13','陷阱型，結構不對稱，常見於震盪區']])}
<ul><li>型態只是提示：到 D 點後要等反應（收針、停滯、小反彈或假突破），價格直接穿越 D 點、沒有反轉 K、無停滯直接延伸，都代表失效。</li>
<li>大時區趨勢強的時候，不要硬接逆勢諧波。把 D 點反轉區視為 SMC 的供需區，會更容易理解行情在供需之間震盪。</li>
<li>諧波 D 點若同時出現 MACD 背離，品質較高。</li></ul>
<p class="rule"><b>本站計算方式</b>：以已確認擺動點組成高低交錯的鋸齒線，比率容許誤差 ±6%；最近四點符合 X-A-B-C 時，推算「形成中」的 D 點反轉區。</p>`},
{title:'MACD 背離',sub:'價格創新，動能不跟',html:`
<p>MACD（12, 26, 9）以快慢 EMA 的差（DIF）與其平滑線（DEA）判斷動能。<b>頂背離</b>：價格創更高高點，DIF 卻更低，多頭乏力；<b>底背離</b>：價格創更低低點，DIF 卻抬高，空頭衰竭。</p>
<div class="table-scroller"><table class="table lesson-table"><thead><tr><th>強度</th><th>頂背離（看跌）</th><th>底背離（看漲）</th></tr></thead><tbody>
<tr><td class="strong">強</td><td>價格更高高點＋DIF 更低高點</td><td>價格更低低點＋DIF 更高低點</td></tr>
<tr><td class="strong">中</td><td>價格約略等高＋DIF 更低</td><td>價格約略等低＋DIF 更高</td></tr>
<tr><td class="strong">弱</td><td>價格更高高點＋DIF 約略相等</td><td>價格更低低點＋DIF 約略相等</td></tr>
<tr><td class="strong">隱藏</td><td>價格更低高點＋DIF 更高高點（空頭延續）</td><td>價格更高低點＋DIF 更低低點（多頭延續）</td></tr></tbody></table></div>
<p><b>確認方式</b>：頂背離後等價格掃前高站不穩、柱體縮短、DIF 跌破 DEA、小週期結構轉弱並跌破前一個短線低點；底背離反之。強趨勢中背離可能一再出現，沒有結構轉換就不算。</p>
<p class="rule"><b>說明</b>：原教材的「弱背離」與「隱藏背離」描述相同，本站改用常見分類：弱背離＝價格創新、DIF 持平；隱藏背離＝價格未創新、DIF 創新，代表趨勢延續。</p>`},
{title:'實戰 SOP 與不做單條件',sub:'多共振才執行',html:`
<ol class="sop"><li><b>看方向（4H／日線）</b>：HH/HL 偏多、LH/LL 偏空，不明就不做。</li>
<li><b>找位置（1H）</b>：流動性、OB／FVG／供需、諧波 D 點。</li>
<li><b>等訊號（至少 2～3 個）</b>：掃流動性、收針、背離、回補 FVG 後有反應、結構轉換。</li>
<li><b>低週期進場（15M／5M）</b>：CHoCH 或小結構轉向。</li>
<li><b>風控</b>：止損放前高／前低外；單筆風險 1～2%；報酬風險比至少 1:2。</li></ol>
<div class="two-list"><div><h4>做多共振</h4><ul><li>SMC：低位＋掃下方流動性＋需求區</li><li>諧波：看漲 D 點完成</li><li>MACD：底背離</li><li>結構：低週期 CHoCH 轉多</li></ul></div><div><h4>做空共振</h4><ul><li>SMC：高位＋掃上方流動性＋供給區</li><li>諧波：看跌 D 點完成</li><li>MACD：頂背離</li><li>結構：低週期 CHoCH 轉空</li></ul></div></div>
<p><b>不做單</b>：沒有結構或回測、沒有流動性可掃、沒有關鍵價格行為、無量震盪。<b>強趨勢</b>：不做逆勢背離、不硬接諧波、不猜頂底，等結構轉換。</p>
<p><b>假突破判斷</b>：突破後快速收回（15 分以上有量收針）、留長影線、沒有延續動能、伴隨背離，四者越多越像掃流動性。</p>
<p class="tip-line">結構定方向，流動找戰場；D 點等反應，動能看力量；轉折才進場，破位就退場。</p>`},
{title:'本站與 TradingView 指標對照',sub:'教材推薦的指標怎麼對應',html:`
<div class="table-scroller"><table class="table lesson-table"><thead><tr><th>教材使用的指標</th><th>本站對應功能</th><th>差異</th></tr></thead><tbody>
<tr><td class="strong">Smart Money Concepts（LuxAlgo）</td><td>結構 HH/HL、BOS／CHoCH、等高等低、溢價折價</td><td>本站只算單一擺動長度，沒有內部／外部雙層結構</td></tr>
<tr><td class="strong">FVG / IFVG</td><td>失衡 FVG、反轉 IFVG</td><td>以 0.1 ATR 過濾太小的缺口</td></tr>
<tr><td class="strong">Order Blocks &amp; Breaker Blocks（LuxAlgo）</td><td>訂單塊 OB、破壞塊 BB</td><td>OB 依結構突破事件產生，畫法可能不同</td></tr>
<tr><td class="strong">Auto Harmonic Pattern（Trendoscope）</td><td>諧波 XABCD、潛在 D 區</td><td>型態種類較少，容許誤差固定 ±6%</td></tr>
<tr><td class="strong">RTA MACD／Divergence for Many Indicators</td><td>MACD 面板、頂底背離（含隱藏背離）</td><td>只用 MACD 的 DIF 判斷背離</td></tr>
<tr><td class="strong">ICT Killzones（銀彈時區）</td><td>15 分圖的紫色背景、FVG 表的「銀彈時區」標記</td><td>採紐約時間 03–04、10–11、14–15 點；日線與 1H 不適用</td></tr></tbody></table></div>`}
];
