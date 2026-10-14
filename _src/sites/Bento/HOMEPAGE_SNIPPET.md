# 一週便當計畫 Bento Week Planner — 首頁卡片片段

配色：漆器朱紅 `#7a1f16` → 金 `#d4a64a`（便當盒的漆器感，首頁沒有深紅＋金的組合）。

## a. 網站列表卡片

```html
<a class="tile t-bento reveal" href="https://www.dssass.com/Bento" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">實用工具</span><h3 class="tile-title">一週便當計畫</h3><p class="tile-text">選每天幾個便當、不想吃的菜一鍵換掉，採買清單自動加總，還能拆成週末和週三兩次採買。中英雙語。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-bento { --c1: #7a1f16; --c2: #d4a64a; --g: linear-gradient(135deg, #7a1f16 0%, #b5492a 55%, #d4a64a 100%); --glow: rgba(181, 73, 42, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet" href="https://www.dssass.com/Bento" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="4.1" style="--s: 66px; --c1: #7a1f16; --c2: #d4a64a"><span class="planet-body"></span><span class="p-label">一週便當計畫</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.2`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" />
```

（0.61 是最後一個空位，PackList、LifeWeeks、Plugs、StateQuiz 的片段也寫 0.61，只能選一個放上星系。）
