# dssass.com 專案規則（給 Claude）

使用者：dssass。回報一律用繁體中文，手機好讀、標題清楚。

- 寫進這份 CLAUDE.md 的內容：凡是描述使用者的偏好或決定，只寫使用者明確說過的；技術經驗可以照寫（使用者 2026-10-13 指定）。
- 做完網站要附手機截圖；網站上線後我這邊的沙盒連不到 dssass.com，要請使用者自己用手機打開確認，不要說成「我已經看過線上版」。

## 目前的上線方式（2026-12-30 起，優先於下面所有舊的部署說明）

- 網站檔案直接放在 repo 根目錄，例如 `SciLab/`、`Games/`、`index.html`。推到 main 後，`.github/workflows/deploy-cloudflare.yml` 會部署到 Cloudflare Pages 專案 `dssass-site`（www.dssass.com）。
- Namecheap 主機已取消。舊的 SFTP workflow 移到 `_old/workflows/`，不會執行。
- 下面提到的 `_src/`、`deploy-sites.yml`、`deploy-home.yml`、`deploy-travel.yml`、`snapshot-*.yml` 都是舊做法，舊檔在 `_old/`。
- 不公開到網站的檔案列在 `.github/not-published.txt`。這個 repo 是公開的，不要提交金鑰或私人檔案。
- `todo/` 不放上 GitHub 和網站（使用者 2026-12-30 決定）。
- 每次部署都會更新整個網站，推送前先抓最新的 main。不要強制推送 main。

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
- 星球 `data-r` 以 `_src/home/index.html` 實際最大的值 +0.07 為準，ellipse 的 rx／ry 跟著算。早期片段寫過 0.94、0.86 是錯的，不要再用。
- 每日 routine「dssass 每日新增兩個子網站」每天 09:47（台北）做 2 個網站、各開一個 PR；同一天已經做過的數量要扣掉，使用者另外要求做的網站（例如 VocabRPG）不算。兩個網站方向要不同（工具／指南／資料視覺化／小遊戲輪流），配色、視覺風格要跟首頁和其他子網站明顯不同。
- 這個 routine 綁在固定的工作階段（session_01P4D5yr1Ln4F66S5pZqRps5）上跑，因為每次開新工作階段的排程沒有 repo 推送權限。舊的「dssass 每日新子網站」routine 已停用，不要再打開，不然一天會跑兩次。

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

## 部署與主機（踩過的坑）

- 部署被擋下「主機上的 <Slug>/index.html 不是 git 裡的任何版本」時，代表主機上有人改過：先手動執行 `snapshot-sites.yml`（輸入 Slug），它會把主機版本推到 `snapshot-site/<Slug>` 分支；把那個檔案原封不動 commit 進工作分支（讓它進 git 紀錄），再在上面改。不要用 force 硬蓋。
- 部署的比對會忽略 BOM、CRLF、行尾空白和空行（Windows 記事本／FileZilla 常改到這些）；擋下時紀錄裡會印出清理後的差異，可以用 `get_job_logs` 讀。
- `deploy-sites.yml` 只會上傳每個子網站的 `index.html` 和 `og.png`，其他檔案（圖片、JS、CSS）不會上傳，所以網站要維持單一檔案；要加新的檔案類型得先改 workflow。
- 沙盒連不到 dssass.com（代理會擋），也下載不了 GitHub Actions 的 artifact；要看主機上的檔案，就用 snapshot workflow 推到分支或讀 job log。
- `server-snapshot` 分支已經存在，所以不能建立 `server-snapshot/...` 這種名字的分支（git 會衝突），這也是新的 snapshot 分支叫 `snapshot-site/<Slug>` 的原因。
- 同一天兩個網站 PR 都會改 `IDEAS.md`，第一個合併後第二個一定衝突：把 main 合進第二個分支解決（不要 rebase、不要 force push），等試跑重新通過再合併。
- 只改 `.claude/`、`.github/`、`_src/` 的變更不會觸發舊的 Jekyll 整站部署（`deploy.yml` 的 paths-ignore）；只改 `IDEAS.md` 或規則的 PR 也不會觸發子網站部署。
- LINE／FB 會快取分享預覽，改了 og.png 之後舊連結可能還是舊圖；可以在網址後面加 `?v=2` 再分享，FB 可用 Sharing Debugger 重新抓。

## 做網站的檢查技巧（踩過的坑）

- playwright 要指定 `executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'`（不要 `playwright install`）；測語言用 `browser.newContext({ locale: 'en-US' | 'zh-TW' })`；測手機觸控加 `hasTouch: true`。Google Fonts 在沙盒裡載得到。
- 手機版要讓主要功能先出現：用 grid 的 `order`／`grid-row` 讓手機順序是「標題 → 主功能 → 說明」，桌機再排成兩欄。
- 固定定位的 Toast 平常要 `visibility: hidden`，不然整頁截圖會把它拍進去。
- canvas 在迴圈裡畫格子會改 `fillStyle`，畫文字（刻度、標籤）前要重新設定顏色，不然會被前一格的顏色蓋掉。
- 疊在淺色格子上的標記要用對比夠的顏色（例如青綠 `#2ec4b6`），整格填色比小圓點清楚。
- 查證事實時 WebFetch 常連不到原網站（例如 emilypost.com），改用 WebSearch 找官方頁面的內容，頁尾附官方網址；查不到權威數字的項目（例如網約車小費）就不寫。
- 分享文字、分享連結不要放個資（例如 LifeWeeks 只分享週數，不含生日）。
