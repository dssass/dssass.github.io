# dssass.com 專案規則（給 Claude）

使用者：dssass。回報一律用繁體中文，手機好讀、標題清楚。

- 寫進這份 CLAUDE.md 的內容：凡是描述使用者的偏好或決定，只寫使用者明確說過的；技術經驗可以照寫（使用者 2026-10-13 指定）。
- 做完網站要附手機截圖；上線後要打開正式站確認。如果你的環境連不到 dssass.com，就請使用者自己用手機打開確認，不要說成「我已經看過線上版」。

## 上線方式（2026-12-30 起）

- 這個 repo（`dssass/dssass.github.io`）的 main 就是正式站的內容。推到 main，或把 PR 合併到 main，`.github/workflows/deploy-cloudflare.yml` 就會部署到 Cloudflare Pages 專案 `dssass-site`，更新 www.dssass.com。
- 網站檔案直接放在 repo 根目錄，例如 `SciLab/`、`Games/`、`Travel.html`、`index.html`。
- 每次部署都會更新整個網站，所以動手前和推送前都要先抓最新的 main。不要強制推送 main。
- 不要用 wrangler 或任何上傳工具把某個資料夾直接部署上去，會蓋掉別人剛推上來的內容。
- 不公開到網站的檔案列在 `.github/not-published.txt`。這個 repo 是公開的，不要提交金鑰、token 或私人檔案。
- `todo/` 不放上 GitHub 和網站（使用者 2026-12-30 決定）。
- `_old/` 是舊檔備份，不會公開也不會執行，不要在裡面改網站。Namecheap、SFTP、FileZilla 都已經不用了。

## 新增子網站

1. 抓最新的 main，開一個分支。先看首頁和 `_old/_src/sites/IDEAS.md`，確認沒有做過類似的網站。
2. 建立 `<Slug>/index.html`，放在 repo 根目錄。需要的 JS、CSS、圖片可以放在同一個資料夾。
3. 做分享預覽圖 `<Slug>/og.png`，`<head>` 照下面「分享預覽圖」寫。
4. 首頁分類：在根目錄 `index.html` 的 `MORE` 陣列加一行。欄位是 `cat`、`href`、`title`、`text`、`c1`、`c2`、`kw`（搜尋用的關鍵字），新網站可加 `isNew: true`；`cat` 用上方 `MORE_CATS` 已有的代號：`travel` 旅行與留學、`food` 美食、`money` 投資理財、`science` 科學、`habit` 健康與習慣、`life` 生活工具。改分類或名稱時，金色跑馬燈的文字要一起改。首頁的星球和精選大卡片不要自己加，見「首頁」。
5. 在 `sitemap.xml` 加一行 `https://www.dssass.com/<Slug>/`。
6. 照「上線前檢查」做完，再推到 main 或合併 PR，就會自動上線。

新遊戲不要另開子網站，加進 `Games/`：遊戲放 `Games/play/<id>/`，再到 `Games/app.js` 的 `GAMES` 加一項。

## 更新現有網頁

1. 抓最新的 main，直接改根目錄裡的那個檔案。網址 `/Travel` 對應 `Travel.html`，`/SciLab/` 對應 `SciLab/index.html`。
2. 只改使用者要改的部分，不要順手改他已經決定的結構、內容和結論。
3. 網站改名、合併或刪除要先問使用者。同意後在 `_redirects` 加舊網址的轉址，並更新 `MORE` 和 `sitemap.xml`。
4. 不要改 `localStorage` 的鍵名和格式，不然使用者存過的資料和遊戲進度會不見。`AllDark/`、`StateQuiz/`、`CodeBreak/`、`Chopsticks/`、`BrainLab/` 是舊遊戲網址的轉址頁，不要刪。`TVFit/`、`FridgeLife/`、`DayCount/` 是併進 `LifeKit/` 的舊網址轉址頁，舊分享連結和工具裡的分享按鈕都靠它們，也不要刪。
5. 照「上線前檢查」做完再推到 main。

## 每罐複製文、每家台南店自己的網頁（上線時自動產生）

- 部署時 `.github/pages/build.mjs` 會讀 `CopyPasta/texts.js` 和 `tainanfood.html` 裡的店家清單，產生 `/CopyPasta/<id>`、`/CopyPasta/list`、`/tainanfood/<代號>`、`/tainanfood/<分類>`、`/tainanfood/all`、每一頁的分享預覽圖，並把網址加進 `sitemap.xml`。這些檔案不在 repo 裡，不要手動建立，也不要手動寫進 `sitemap.xml`。
- 加新的複製文或店家：照舊只改 `texts.js` 或 `tainanfood.html`，下次上線就會多出它的頁面。
- 複製文的網址是 `id`，上線後不要改。店家的網址代號由 Google 地圖連結算出來；要換連結又想留住舊網址，就在那家店加 `id: '原本的代號'`。
- 改版面：複製文在 `.github/pages/cans.mjs`，台南美食在 `food.mjs`，插圖在 `art.mjs`。罐子的畫法直接讀 `CopyPasta/index.html` 裡「畫飲料」到「狀態」那一段，那兩行註解要保留。
- 在本機看成果：`CHROME_PATH=<Chrome 的路徑> node .github/pages/build.mjs <輸出資料夾>`，不需要安裝套件。開 PR 時 GitHub Actions 也會試跑一次（不部署）。資料寫錯會讓部署停下來，網站維持原樣，錯誤訊息會說是哪一項。

## 上線前檢查

- 手機（390 寬）和桌機（1280 寬）都打開看過：沒有左右捲動、沒有程式錯誤，主要功能實際操作過一次。
- 站內連結和首頁的新連結都打得開。
- 部署完到 GitHub Actions 看「Deploy to Cloudflare Pages」有沒有成功，再打開正式站確認。

## 首頁

- 首頁只放幾個主要網站，其他用分類呈現（使用者 2026-12 決定）。
- 新子網站要不要放上首頁由使用者決定，先問再加。使用者說不要的不用再問：定期定額複利試算（2026-10-11）。
- 首頁星系最多 7 顆星球（只放精選），滿了要請使用者選一顆換下來；其他網站只放在分類清單。
- 星球 `data-r` 以 `index.html` 實際最大的值 +0.07 為準，ellipse 的 rx／ry 跟著算。
- 首頁不用寫使用者是誰；寫信、Instagram、Facebook 三個按鈕保留（使用者 2026-12-30）。

## 設計

- 設計的美感要放在最前面（使用者 2026-12-30）。
- 台南美食維持原本的設計（使用者 2026-12-30 說原本的比較好）。

## 做網站的時候：不要用 emoji

使用者不喜歡網站上出現一堆 emoji。

- 不要用 emoji 當圖示、按鈕、標題裝飾、清單符號或分隔線。
- 需要圖示就用 inline SVG 或純 CSS 畫，顏色跟著網站的配色。
- 文字內容（說明、提示、Toast 訊息、表格）也不要夾 emoji。
- 這條適用於所有新網站、每日子網站，以及修改既有頁面時新增的內容。改舊頁面時不用順手刪掉原本就有的 emoji，除非使用者要求。

## 每日新子網站

- 使用者 2026-10-12 決定：每日子網站「檢查通過就自動上線」。每日排程自己做品質檢查（node --check、手機／桌機截圖、實際操作主要功能），全部通過就由 Claude 自己合併到 main，不用等使用者按 Merge；沒通過就不合併並回報原因。這只適用於每日排程，其他改動照使用者當次的指示。
- 每日排程一天做 2 個網站；同一天已經做過的數量要扣掉，使用者另外要求做的網站（例如 VocabRPG）不算。兩個網站方向要不同（工具／指南／資料視覺化／小遊戲輪流），配色、視覺風格要跟首頁和其他子網站明顯不同。
- 舊的「dssass 每日新子網站」routine 已停用，不要再打開，不然一天會跑兩次。
- 排程的說明如果還寫 `_src/sites/`、`deploy-sites.yml` 或 SFTP，以這份檔案為準。

## 中英雙語（使用者 2026-10-12 決定）

- 新的子網站一律做成「同一個 index.html 裡有英文和中文」，**英文優先**（使用者 2026-10-12 決定）：右上角放「EN / 中」切換按鈕（純文字或 SVG，不用國旗 emoji），EN 在前。
- 預設語言順序：網址參數 `?lang=en` 或 `?lang=zh` → localStorage 記住的選擇（包 try/catch）→ 瀏覽器語言（`navigator.language` 以 zh 開頭就用中文，其他一律英文）。也就是中文手機打開是中文、英文或其他語言手機打開是英文（使用者 2026-10-12 決定）。
- HTML 原始碼本身就用英文：`<html lang="en">`、英文 `<title>`、英文 meta description，讓沒有 JS 的爬蟲和分享預覽看到英文。
- 切換時要一起改：`<html lang>`（zh-TW / en）、`<title>`、meta description、所有介面文字、提示、Toast、分享文字、表格標題、頁尾出處說明。分享連結要帶上目前的 `lang`。
- 英文要自然、像給外國朋友看的，不是逐字翻譯；只對台灣人有意義的內容（例如台幣、台灣專有名詞）在英文版加簡短說明。
- 驗證時兩種語言都要截圖看過：用 en-US 瀏覽器打開要是英文，且畫面上沒有殘留中文（切換按鈕的「中」除外）；用 zh-TW 瀏覽器打開、`?lang=zh` 或按「中」要是完整中文；切換後重新整理要記得選擇。
- 首頁的卡片和分類清單維持中文，因為首頁是中文。

## 分享預覽圖（使用者 2026-10-12 發現 LINE／FB 分享時預覽是空白）

- 每個子網站都要有 `<Slug>/og.png`（1200×630 PNG，跟網站同一套配色，大字標題＋一個代表功能的圖形＋ dssass.com），跟 `index.html` 放在同一個資料夾。
- `<head>` 要有：`og:type`、`og:site_name`、`og:title`、`og:description`、`og:url`（`https://www.dssass.com/<Slug>/`）、`og:image`（`https://www.dssass.com/<Slug>/og.png`，一定要絕對網址）、`og:image:width`、`og:image:height`、`twitter:card`=`summary_large_image`。
- 可以用 playwright 開一個 1200×630 的 HTML 卡片截圖產生 og.png，做完要親自看過圖（字不能被切到、斷行要好看）。

## 分享預覽的快取

- LINE／FB 會快取分享預覽，改了 og.png 之後舊連結可能還是舊圖；可以在網址後面加 `?v=2` 再分享，FB 可用 Sharing Debugger 重新抓。

## 做網站的檢查技巧（踩過的坑）

- playwright 測語言用 `browser.newContext({ locale: 'en-US' | 'zh-TW' })`；測手機觸控加 `hasTouch: true`。沙盒可能擋掉外部圖片和字型，評論外觀前先看正式站。
- 手機版要讓主要功能先出現：用 grid 的 `order`／`grid-row` 讓手機順序是「標題 → 主功能 → 說明」，桌機再排成兩欄。
- 固定定位的 Toast 平常要 `visibility: hidden`，不然整頁截圖會把它拍進去。
- canvas 在迴圈裡畫格子會改 `fillStyle`，畫文字（刻度、標籤）前要重新設定顏色，不然會被前一格的顏色蓋掉。
- 疊在淺色格子上的標記要用對比夠的顏色（例如青綠 `#2ec4b6`），整格填色比小圓點清楚。
- 查證事實時 WebFetch 常連不到原網站（例如 emilypost.com），改用 WebSearch 找官方頁面的內容，頁尾附官方網址；查不到權威數字的項目（例如網約車小費）就不寫。
- 分享文字、分享連結不要放個資（例如 LifeWeeks 只分享週數，不含生日）。
