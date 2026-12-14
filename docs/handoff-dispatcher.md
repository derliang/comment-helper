# 調度員交接（2026-12-14）

現況、未完成項目、常設裁示以 [todo.md](todo.md) 為準，這裡只記換手需要的事。接手完成後刪除本檔。

## 現況

- 正式站 v1.18.0；`main` 與遠端一致，沒有開啟中的 PR；開啟中的 Issue 只有 #74（第 10 項人評盲測，需使用者本人）。
- 沒有進行中或待命的施工對話（包一～包五已封存），沒有背景工作，沒有要重建的巡檢排程，沒有待答的問題卡。
- 本週額度在交接時約用到 98%，台北時間 2026-12-14 14:00 重置；重置前不要開新對話、不跑子代理。

## 下一步（依序）

1. 封存舊調度員 `local_23b744a6-c2e3-4576-80b3-4347163b855e`。
2. 使用者 2026-12-12 交代代驗：派一個驗收員、一個測試員（可合併成一個對話省額度）驗正式站 v1.18.0；v1.17.0、v1.18.0 只有施工者自驗。
3. 清理本機多餘的 git worktree（`git worktree list`）：先確認沒有未提交與未推送的成果。`Documents/comment-helper-dispatch` 有 2 個未推送 commit，先看內容再決定。
4. 在 `~/.claude/skills/共同記憶/RULE_VIOLATIONS.md` 補一行：PR #93 的 commit `db68027`、`2caa05e` 在筆電誤用 `Claude-desktop` 作者（已推送，不改寫）。

## 踩坑

- pre-push 測的是「執行 push 的工作目錄」的檔案；要邊推邊改檔就另開 worktree。
- 推 main 不會自動部署；部署前本機跑 `python tests/run-browser.py release` 與 `slow`（本機沒有 WebKit，該部分靠 CI）。
- 筆電 commit 作者用一次性參數 `Claude-laptop <noreply@anthropic.com>`。
