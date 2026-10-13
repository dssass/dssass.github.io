# 人生週數 Life in Weeks — 首頁卡片片段

配色：米白 `#ece6da` → 珊瑚紅 `#ff6b5b`，底色炭黑（首頁目前沒有黑白＋珊瑚紅的網站）。

## a. 網站列表卡片

```html
<a class="tile t-lifeweeks reveal" href="https://www.dssass.com/LifeWeeks" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">資料視覺化</span><h3 class="tile-title">人生週數</h3><p class="tile-text">輸入生日，把一輩子畫成一格一週的格子：看看已經走了幾週、現在在哪裡，還能標上重要的時刻。中英雙語。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-lifeweeks { --c1: #ff6b5b; --c2: #ece6da; --g: linear-gradient(140deg, #2b2b2b 0%, #5a3a35 50%, #ff6b5b 100%); --glow: rgba(255, 107, 91, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet ringed" href="https://www.dssass.com/LifeWeeks" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="4.8" style="--s: 66px; --c1: #ff6b5b; --c2: #ece6da"><span class="planet-body"></span><span class="p-label">人生週數</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.2`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" class="dash" />
```

（0.61 是最後一個空位，今天的 /PackList 也用 0.61，只能選一個放上星系。）
