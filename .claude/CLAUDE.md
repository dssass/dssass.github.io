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
- 使用者 2026-10-12 決定：每日子網站「檢查通過就自動上線」。每日 routine 自己做品質檢查（node --check、playwright 手機／桌機截圖、實際操作主要功能）和 PR 上的部署試跑，全部通過就由 Claude 自己合併，不用等使用者按 Merge；沒通過就不合併並回報原因。
- Travel 的原始檔是 `_src/travel/Travel.html`，由 `deploy-travel.yml` 部署。
- 首頁原始檔是 `_src/home/index.html`，合併到 main 後由 `deploy-home.yml` 上傳到 `https://www.dssass.com/`（手動執行選 snapshot 可把主機版本存回 main）。
- 新子網站要不要放上首頁由使用者決定：「dssass 首頁加入新子網站」routine 每晚先問，使用者同意才照 `_src/sites/<Slug>/HOMEPAGE_SNIPPET.md` 加進首頁。使用者說不要的記在 `_src/home/NOT_ON_HOMEPAGE.md`，之後不再問。
- 首頁星系最多 7 顆星球（只放精選），滿了要請使用者選一顆換下來；其他網站只放在「所有網站」列表。

## 中英雙語（使用者 2026-10-12 決定）

- 新的子網站一律做成「同一個 index.html 裡有英文和中文」，**英文優先**（使用者 2026-10-12 決定）：右上角放「EN / 中」切換按鈕（純文字或 SVG，不用國旗 emoji），EN 在前。
- 預設語言順序：網址參數 `?lang=en` 或 `?lang=zh` → localStorage 記住的選擇（包 try/catch）→ 瀏覽器語言（`navigator.language` 以 zh 開頭就用中文，其他一律英文）。也就是中文手機打開是中文、英文或其他語言手機打開是英文（使用者 2026-10-12 決定）。
- HTML 原始碼本身就用英文：`<html lang="en">`、英文 `<title>`（寫在同一行，部署檢查會用它）、英文 meta description，讓沒有 JS 的爬蟲和分享預覽看到英文。
- 切換時要一起改：`<html lang>`（zh-TW / en）、`<title>`、meta description、所有介面文字、提示、Toast、分享文字、表格標題、頁尾出處說明。分享連結要帶上目前的 `lang`。
- 英文要自然、像給外國朋友看的，不是逐字翻譯；只對台灣人有意義的內容（例如台幣、台灣專有名詞）在英文版加簡短說明。
- 驗證時兩種語言都要截圖看過：用 en-US 瀏覽器打開要是英文，且畫面上沒有殘留中文（切換按鈕的「中」除外）；用 zh-TW 瀏覽器打開、`?lang=zh` 或按「中」要是完整中文；切換後重新整理要記得選擇。
- 首頁卡片（HOMEPAGE_SNIPPET.md）維持中文，因為首頁是中文。

## 分享預覽圖（使用者 2026-10-12 發現 LINE／FB 分享時預覽是空白）

- 每個子網站都要有 `_src/sites/<Slug>/og.png`（1200×630 PNG，跟網站同一套配色，大字標題＋一個代表功能的圖形＋ dssass.com），`deploy-sites.yml` 會跟 `index.html` 一起上傳。
- `<head>` 要有：`og:type`、`og:site_name`、`og:title`、`og:description`、`og:url`（`https://www.dssass.com/<Slug>/`）、`og:image`（`https://www.dssass.com/<Slug>/og.png`，一定要絕對網址）、`og:image:width`、`og:image:height`、`twitter:card`=`summary_large_image`。
- 可以用 playwright 開一個 1200×630 的 HTML 卡片截圖產生 og.png，做完要親自看過圖（字不能被切到、斷行要好看）。
