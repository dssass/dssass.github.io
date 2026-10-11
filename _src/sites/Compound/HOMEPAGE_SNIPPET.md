# 定期定額複利試算 — 首頁卡片片段

配色：可可棕 `#8c4a24` → 琥珀 `#c9822a`（大地色系，跟現有的紅黃、藍綠、粉紅、天藍、海軍藍紅、紫羅蘭萊姆綠都不同）。

## a. 網站列表卡片

HTML（貼在網站列表的其他 `.tile` 旁邊）：

```html
<a class="tile t-compound reveal" href="https://www.dssass.com/Compound" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">理財試算</span><h3 class="tile-title">定期定額複利試算</h3><p class="tile-text">輸入每月投入、報酬率和年數，用圖表看本金和獲利怎麼一年年長大，也比較晚 5 年開始差多少。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-compound { --c1: #8c4a24; --c2: #c9822a; --g: linear-gradient(135deg, #8c4a24 0%, #c9822a 100%); --glow: rgba(201, 130, 42, 0.45); }
```

## b. Hero 星系的星球

```html
<a class="planet" href="https://www.dssass.com/Compound" target="_blank" rel="noopener" data-r="0.86" data-speed="0.36" data-start="1.7" style="--s: 50px; --c1: #8c4a24; --c2: #c9822a"><span class="planet-body"></span><span class="p-label">複利試算</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 86`、`ry = rx × 0.43 = 36.98`：

```html
<ellipse cx="50" cy="50" rx="86" ry="36.98" />
```

（`cx`、`cy` 和其他屬性請照首頁現有 ellipse 的寫法；如果 0.86 跟現有星球的軌道重疊，可以把 `data-r` 改成沒用過的值，ellipse 的 rx／ry 跟著換算。）
