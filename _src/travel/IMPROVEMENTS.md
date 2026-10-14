# Travel.html 每日優化紀錄

這個資料夾放「全球自由行攻略」(Travel.html) 的原始檔。資料夾名稱以底線開頭，Jekyll 不會把它發佈出去。

每天的排程會：檢查 Travel.html → 挑 1–2 個改進 → 在新分支改好 → 開 Pull Request。

**自動上線**：PR 合併到 main 後，`.github/workflows/deploy-travel.yml` 會自動用 SFTP 把 Travel.html 傳到 Namecheap（public_html/Travel.html），不需要 FileZilla。
- 上傳前會先備份主機上的舊版（在該次 Actions 執行的 Artifacts，保留 90 天）。
- 如果主機上的檔案不是 git 裡的任何版本（例如用 FileZilla 直接改過），會停止部署，避免蓋掉你的修改。
- 以後要改 Travel.html，請改這裡的檔案再推上來，不要直接改主機。

## 紀錄（排程每次追加一行，避免重複提同樣的建議）

| 日期 | 改了什麼 | PR | 狀態 |
|---|---|---|---|
| 2026-10-11 | 打開分享連結前，若自己已有不同的行程先跳確認，避免被整個覆蓋 | [#1](https://github.com/dssass/dssass.github.io/pull/1) | 待審 |
| 2026-10-14 | 新增「分帳」分頁：多幣別記帳、自填匯率換算或各幣別分開算、算出誰付誰（使用者要求） | [#30](https://github.com/dssass/dssass.github.io/pull/30) | 待審 |
