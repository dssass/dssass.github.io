# dssass.com 專案規則（給 Claude）

使用者：dssass。回報一律用繁體中文，手機好讀、標題清楚。

## 做網站的時候：不要用 emoji

使用者不喜歡網站上出現一堆 emoji。

- 不要用 emoji 當圖示、按鈕、標題裝飾、清單符號或分隔線。
- 需要圖示就用 inline SVG 或純 CSS 畫，顏色跟著網站的配色。
- 文字內容（說明、提示、Toast 訊息、表格）也不要夾 emoji。
- 這條適用於所有新網站、每日子網站，以及修改既有頁面時新增的內容。改舊頁面時不用順手刪掉原本就有的 emoji，除非使用者要求。

## 子網站的位置與上線方式

- 每日子網站放在 `_src/sites/<Slug>/index.html`（單一自包含 HTML），點子紀錄在 `_src/sites/IDEAS.md`。
- PR 合併到 main 後，`.github/workflows/deploy-sites.yml` 會自動把它上傳到 `https://www.dssass.com/<Slug>/`，所以「合併＝上線」。
- Travel 的原始檔是 `_src/travel/Travel.html`，由 `deploy-travel.yml` 部署。
- 首頁不在這個 repo 裡；首頁卡片片段寫在 `_src/sites/<Slug>/HOMEPAGE_SNIPPET.md`，由使用者手動貼上。
