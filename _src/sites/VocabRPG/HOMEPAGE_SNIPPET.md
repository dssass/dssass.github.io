# 留學單字冒險 — 首頁卡片片段

配色：深青 `#0d3b38` → 湖水綠 `#2cc4b0` → 金黃 `#f2b84b`（跟遊戲內的配色一致）。

已在 2026-10-13 依使用者要求加進首頁「所有網站」列表，放在原本「Coming Soon / Project X」的位置。

## a. 網站列表卡片

```html
<a class="tile t-vocab reveal" href="https://www.dssass.com/VocabRPG" target="_blank" rel="noopener"><div class="bg"></div><span class="tile-orb" aria-hidden="true"></span><span class="tile-tag">單字遊戲</span><h3 class="tile-title">留學單字冒險</h3><p class="tile-text">跟著留學生的爆笑故事闖關，點英文看意思、答題拼字，玩完一篇就多記住上百個單字。</p><span class="tile-go" aria-hidden="true">→</span></a>
```

CSS（貼在其他 `.t-xxx` 規則旁邊）：

```css
.t-vocab  { --c1: #2cc4b0; --c2: #f2b84b; --g: linear-gradient(135deg, #0d3b38 0%, #2cc4b0 55%, #f2b84b 100%); --glow: rgba(44, 196, 176, 0.45); }
```

## b. Hero 星系的星球（目前沒放；星系 0.61 是最後一個空位）

```html
<a class="planet" href="https://www.dssass.com/VocabRPG" target="_blank" rel="noopener" data-r="0.61" data-speed="0.09" data-start="0.8" style="--s: 66px; --c1: #2cc4b0; --c2: #f2b84b"><span class="planet-body"></span><span class="p-label">留學單字冒險</span></a>
```

SVG 軌道要多加一條：

```html
<ellipse cx="50" cy="50" rx="61" ry="26.2" class="dash" />
```

## 之後加新故事

故事資料在 `index.html` 的 `STORIES` 陣列裡，每篇是一個物件（`scenes` 單字表＋`build` 劇本）。加 Story 3 就是在陣列後面再加一個物件，選單會自動多一張卡片。
