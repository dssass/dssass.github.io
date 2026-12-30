# 打包清單產生器 Packing List — 首頁卡片片段

配色：橄欖綠 `#556b2f` → 行李吊牌紅 `#c8553d`（帆布行李的感覺，首頁沒有橄欖綠系）。

## a. 網站列表卡片

```html
<a class="tile t-packlist reveal" href="https://www.dssass.com/PackList" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">實用工具</span><h3 class="tile-title">打包清單產生器</h3><p class="tile-text">選好天數、天氣和旅行類型，自動產生可以打勾的打包清單，連襪子要帶幾雙都幫你算好。中英雙語。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-packlist { --c1: #556b2f; --c2: #c8553d; --g: linear-gradient(135deg, #556b2f 0%, #8a8f4a 55%, #c8553d 100%); --glow: rgba(111, 138, 60, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet" href="https://www.dssass.com/PackList" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="2.2" style="--s: 66px; --c1: #556b2f; --c2: #c8553d"><span class="planet-body"></span><span class="p-label">打包清單產生器</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.2`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" />
```

（0.61 是最後一個空位，今天的 /LifeWeeks 也用 0.61，只能選一個放上星系。）
