# 美國小費怎麼給 — 首頁卡片片段

配色：美鈔綠 `#2d6a4f` → 薄荷 `#d8f3dc`（首頁目前沒有綠色系的網站）。

## a. 網站列表卡片

```html
<a class="tile t-tipusa reveal" href="https://www.dssass.com/TipUSA" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">J-1 Guide</span><h3 class="tile-title">美國小費怎麼給</h3><p class="tile-text">餐廳、酒吧、飯店、計程車各給多少？一頁看懂行情，再用帳單計算機算小費和分帳。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-tipusa { --c1: #2d6a4f; --c2: #d8f3dc; --g: linear-gradient(135deg, #2d6a4f 0%, #74c69d 60%, #d8f3dc 100%); --glow: rgba(64, 145, 108, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet" href="https://www.dssass.com/TipUSA" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="0.9" style="--s: 66px; --c1: #2d6a4f; --c2: #d8f3dc"><span class="planet-body"></span><span class="p-label">美國小費怎麼給</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.2`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" />
```

（首頁軌道每條間隔 0.07，最外圈目前是 0.54。這是第 7 顆，放上去後星系就滿了。）
