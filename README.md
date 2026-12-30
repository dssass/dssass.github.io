# 台南美食地圖 (Tainan Food Map)

這是一個使用純 HTML 和 CSS 建立的台南美食清單網站。專為記錄與分享個人喜愛的台南美食店家而設計。

## 網站連結 (Live Site)

您可以直接透過以下網址瀏覽這個網站：

https://www.dssass.com

## 主要功能 (Features)

- **純靜態網頁**：使用基礎的 HTML 和 CSS，載入速度快。
- **固定側邊導覽**：左側有固定的分類目錄，方便在長長的頁面中快速跳轉。
- **Google 地圖連結**：點擊店家名稱即可直接開啟對應的 Google 地圖位置，方便尋找。

## 如何更新內容？

這個 repo 放的是整個 www.dssass.com，台南美食是其中的 `tainanfood.html`。

1. 先抓最新的內容：`git pull`
2. 修改檔案並在瀏覽器打開檢查。
3. 送出：
    ```bash
    git add .
    git commit -m "說明改了什麼"
    git push
    ```
4. 推到 main 後，GitHub Actions 會自動部署到 www.dssass.com。

新增子網站的完整步驟寫在 [.claude/CLAUDE.md](.claude/CLAUDE.md)。
