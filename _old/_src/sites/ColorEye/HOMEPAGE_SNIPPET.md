# 色感挑戰 — 首頁卡片片段

配色：寶藍 `#3a86ff` → 向日葵黃 `#ffbe0b`（藍黃對比，跟首頁現有的配色都不同）。

## a. 網站列表卡片

```html
<a class="tile t-coloreye reveal" href="https://www.dssass.com/ColorEye" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">小遊戲</span><h3 class="tile-title">色感挑戰</h3><p class="tile-text">60 秒內找出顏色不一樣的那一格，越後面差異越小。你能過幾關？</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-coloreye { --c1: #3a86ff; --c2: #ffbe0b; --g: linear-gradient(135deg, #3a86ff 0%, #8338ec 55%, #ffbe0b 100%); --glow: rgba(58, 134, 255, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet ringed" href="https://www.dssass.com/ColorEye" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="3.0" style="--s: 66px; --c1: #3a86ff; --c2: #ffbe0b"><span class="planet-body"></span><span class="p-label">色感挑戰</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.2`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" class="dash" />
```

（0.61 是最後一個空位；今天的 /TipUSA 也用 0.61，兩個只能選一個放上星系，另一個放在「所有網站」列表。）
