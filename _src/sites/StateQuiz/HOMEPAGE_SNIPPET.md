# 美國 50 州地圖挑戰 50 States Map Quiz — 首頁卡片片段

配色：黑板墨綠 `#1d3a2f` → 粉筆黃 `#ffe066`，點綴粉紅 `#ff8fab`（首頁目前沒有黑板綠＋粉筆色的網站）。

## a. 網站列表卡片

```html
<a class="tile t-statequiz reveal" href="https://www.dssass.com/StateQuiz" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">小遊戲</span><h3 class="tile-title">美國 50 州地圖挑戰</h3><p class="tile-text">題目出一個州名，在空白地圖上點出它的位置，答對還會告訴你首府。快速 10 題或全部 50 州，看你第一次就答對幾題。中英雙語。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-statequiz { --c1: #ffe066; --c2: #1d3a2f; --g: linear-gradient(140deg, #1d3a2f 0%, #2f5747 55%, #ffe066 100%); --glow: rgba(255, 224, 102, 0.4); }
```

## b. Hero 星系的星球（星系最多 7 顆，目前 6 顆）

```html
<a class="planet" href="https://www.dssass.com/StateQuiz" target="_blank" rel="noopener" data-r="0.61" data-speed="0.1" data-start="3.4" style="--s: 52px; --c1: #ffe066; --c2: #1d3a2f"><span class="planet-body"></span><span class="p-label">美國 50 州</span></a>
```

**記得：** SVG 軌道要多加一條 ellipse，`rx = data-r × 100 = 61`、`ry = rx × 0.43 = 26.23`：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.23" />
```

（0.61 是最後一個空位，/PackList、/LifeWeeks、/Plugs 的片段也寫 0.61，只能選一個放上星系，由使用者決定。如果首頁已改成資料驅動（[PR #25](https://github.com/dssass/dssass.github.io/pull/25)），就改成在 `SITES` 加一筆，不用 data-r 和 ellipse。）
