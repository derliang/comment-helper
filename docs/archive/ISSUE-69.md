# Issue #69：AI 回傳審查批次選取

作者：Codex  
日期：2026-12-09（台北）

## 問題與修正

先以真實 Chromium 重現審查畫面沒有全選與全部取消。沿用既有 toolbar／button 新增「全選可採用項目」「全部取消」；只勾選通過硬性檢查的啟用列。待核對提醒列仍預設不勾選，教師主動全選才納入；採用時仍逐筆重新驗證。手動勾選、空預覽、修改輸入與非同步預覽同步更新按鈕，避免使用過期選取。

這是小幅 UI 操作修復，沒有更動評語算法或儲存契約。版號 v1.15.2。

## 驗證與審查

- 回填單元測試 6/6；版本／相關測試 16/16；既有 pre-push 181/181。
- 新增 `tests/return-selection.py`，已接入 CI：桌機、375px、全選／全部取消、手動選取、錯誤列停用、輸入失效與實際採用均通過。
- 獨立程式碼審查未發現阻擋問題；未另跑一次完整 suite 的審查者不冒稱獨立產品驗收。覆核通過列的預設勾選及改選檔案沿既有流程，尚無獨立新增專測。
- [PR #78 CI](https://github.com/derliang/comment-helper/actions/runs/48234888857)：207/207 Node、Chromium／WebKit、46 人 E2E 全通過。
- [正式部署](https://github.com/derliang/comment-helper/actions/runs/48235886832)：test／deploy 成功。公開站 v1.15.2 在全新 context 用合成資料重跑選取、採用與桌機／手機回歸通過。

## 交付

- 修復 commit：`21a0984`；升版／工作分支：`966a87a7278111497a6a32b267cfd787ec070718`。
- [PR #78](https://github.com/derliang/comment-helper/pull/78) 已合併；功能 main／正式版 SHA：`26b8c339837dec596532410c130ba81e225b37ba`。
- [Release v1.15.2](https://github.com/derliang/comment-helper/releases/tag/v1.15.2)。
- [Issue #69](https://github.com/derliang/comment-helper/issues/69) 已於 `2026-12-09T05:33:07Z` 關閉，附修復、SHA 與驗證證據。
- 正式站實測時間（UTC）：`2026-12-09T05:33:03.009884+00:00`。本文件收尾只新增／更新 Markdown，保留上述已驗證程式。

## 本輪選擇與保留

依使用者「額度不足，先做容易修復的 Issue」裁示，本輪先交付 #69。#72 在 v1.15.1 正式站用 46 位合成學生、1440px／375px 重跑，最後一位生成皆由 45/46 更新為 46/46，學生及品質檢查均已評；無法重現，未修改或關閉。[查證留言](https://github.com/derliang/comment-helper/issues/72#issuecomment-7541237340)。#61／#62 已有並行 PR #67；較大算法、格式與稽核項目保留，不擴大本輪。真實學生資料與實體 iPhone 未測。
