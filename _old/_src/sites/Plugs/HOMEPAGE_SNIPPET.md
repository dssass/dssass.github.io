# 出國插頭電壓速查 Plug & Voltage Checker — 首頁卡片片段

配色：警示黃 `#ffd23f` → 墨黑 `#161616`，底色米白（首頁目前沒有黃黑配色的網站）。

## a. 網站列表卡片

```html
<a class="tile t-plugs reveal" href="https://www.dssass.com/Plugs" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">實用工具</span><h3 class="tile-title">出國插頭電壓速查</h3><p class="tile-text">選好住的國家和要去的地方，馬上知道要不要轉接頭、吹風機會不會燒壞，還能看當地插座長什麼樣子。中英雙語。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-plugs { --c1: #ffd23f; --c2: #161616; --g: repeating-linear-gradient(-45deg, #161616 0 14px, #ffd23f 14px 28px); --glow: rgba(255, 210, 63, 0.45); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet" href="https://www.dssass.com/Plugs" target="_blank" rel="noopener" data-r="0.61" data-speed="0.11" data-start="1.3" style="--s: 48px; --c1: #ffd23f; --c2: #161616"><span class="planet-body"></span><span class="p-label">插頭電壓速查</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.23`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.23" />
```

（0.61 是最後一個空位，/PackList、/LifeWeeks 的片段也寫 0.61，只能選一個放上星系，由使用者決定。如果首頁已改成資料驅動（[PR #25](https://github.com/dssass/dssass.github.io/pull/25)），就改成在 `SITES` 加一筆，不用 data-r 和 ellipse。）
