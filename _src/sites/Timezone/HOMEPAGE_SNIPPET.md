# 跨時區約時間 — 首頁卡片片段

配色：紫羅蘭 `#8b6cff` → 萊姆綠 `#c6f432`（跟現有的紅黃、藍綠、粉紅、天藍、海軍藍紅都不同）。

## a. 網站列表卡片

HTML（貼在網站列表的其他 `.tile` 旁邊）：

```html
<a class="tile t-timezone reveal" href="https://www.dssass.com/Timezone" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">實用工具</span><h3 class="tile-title">跨時區約時間</h3><p class="tile-text">選好城市和日期，一眼看出台灣、美國、歐洲的朋友什麼時候都醒著，點一下就能複製會議時間。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-timezone { --c1: #8b6cff; --c2: #c6f432; --g: linear-gradient(135deg, #8b6cff 0%, #c6f432 100%); --glow: rgba(139, 108, 255, 0.45); }
```

## b. Hero 星系的星球

```html
<a class="planet" href="https://www.dssass.com/Timezone" target="_blank" rel="noopener" data-r="0.94" data-speed="0.42" data-start="4.1" style="--s: 50px; --c1: #8b6cff; --c2: #c6f432"><span class="planet-body"></span><span class="p-label">跨時區約時間</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 94`、`ry = rx × 0.43 = 40.42`：

```html
<ellipse cx="50" cy="50" rx="94" ry="40.42" />
```

（`cx`、`cy` 和其他屬性請照首頁現有 ellipse 的寫法；如果 0.94 跟現有星球的軌道重疊，可以把 `data-r` 改成沒用過的值，ellipse 的 rx／ry 跟著換算。）
