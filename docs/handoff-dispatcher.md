# 調度員交接（2026-12-15，第三次換手）

現況、未完成項目、常設裁示以 [todo.md](todo.md) 為準，這裡只記換手需要的事。接手完成後刪除本檔。

## 現況

- 正式站 v1.19.0（NLG 3.6.0），CI run 49501130540 成功、`version.json` 已讀回；`main` 為 `ed4e009`。沒有開啟中的 Issue 與 PR。
- 2026-12-15 已發布兩版：v1.18.1（代驗 Bug #109–#113、觀察未寫入提示、Excel 匯回開頭句選詞）、v1.19.0（語意庫與句型擴充，三輪人評盲測通過，紀錄在 [design/NLG-BLINDTEST.md](design/NLG-BLINDTEST.md)）。
- 沒有進行中的施工對話、背景工作與巡檢排程。已完成的子對話（都已脫離與否不影響）：`local_7152e04c`（代驗）、`local_581a6426`（Excel）、`local_12ebd17d`（修 Bug）、`local_003c9edd`（盲測）、`local_56bef940`（語意庫）。

## 下一步（依序）

1. 封存舊調度員 `local_e8b82558-6f18-421d-9ff2-4e3a520df6ff`（接手第一項工作），再把自己標題的「（接手中）」拿掉。
2. 對使用者回報一行後待命；問使用者要不要封存上面五個已完成的子對話（`archive_session` 需使用者核准）。
3. 未完成的只剩需使用者的事：T1（真實班級、多家 AI 格式、實機 iOS）；介面第 3 批 F4、F9（2026-12-12 裁示這次不做）。
4. 可再議：句型種類 39→33（中低分改成固定骨架）；使用者想要更多變化時，另派施工加具體期許的寫法，改評語文字併入前先給使用者抽審並盲測。

## 踩坑

- 發布流程：改版號（`advanced.mjs`、`index.html`、`tests/advanced.test.mjs`、`tests/browser-smoke.py`、`README.md`、`CHANGELOG.md`）→ 先 commit 才能 `bash scripts/build-site.sh`（版本檔要有升版 commit）→ push main → `gh workflow run ci.yml --ref main`（含 WebKit，通過才部署）→ 讀 `version.json`。推 main 不會自動部署。
- 偶發網路斷線：push 或 `gh run watch` 失敗先比對 `git ls-remote origin refs/heads/main` 再重試；等 CI 用迴圈查 `gh run view`，不要靠 `gh run watch`。
- pre-push 跑全套測試約 4～6 分鐘；落後遠端時 push 會被拒，先 `git rebase origin/main`。`docs/todo.md` 是 CRLF，用腳本改要保留換行。
- 筆電（`Liang-NB`）commit 作者用一次性參數 `Claude-laptop <noreply@anthropic.com>`。
- 5 小時額度與每週額度用量大時，施工對話先開成待命，額度重置後再用 `SendMessage` 放行。
- 遠端分支 `qa-shots` 是代驗截圖（只有虛擬資料，repo 公開）；使用者不要就刪除。
