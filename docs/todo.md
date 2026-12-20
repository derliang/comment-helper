# 待辦清單（單一入口）

只放現況、未完成與索引；細節放在連結的文件。整理前全文：[archive/todo-history-20261214.md](archive/todo-history-20261214.md)。

## 目前狀態（2026-12-20）

- 正式站 https://derliang.github.io/comment-helper/ ：v1.22.1（2026-12-20 手動發布並讀回 version.json 確認；沒有待發布版本）。
- 發布方式：推 main **不會**自動部署；改版號後手動執行 `gh workflow run ci.yml --ref main`，再讀 `version.json` 確認。
- 2026-12-15 深度檢查開出 Issue #119～#143，已修並關閉；GitHub 目前沒有未結 Issue。2026-12-20 另清掉已併入的遠端分支，遠端只剩 main；未併入的計畫與驗證文件分支（io-backup-plan 728ae7c、nlg3-plan a5d318e、perf-plan a86dba3、qa-shots b236715、ux-audit 30b9910）已依使用者要求刪除，需要時可用這些 SHA 還原。

## 未完成

| 項目 | 需要誰 | 說明 |
| --- | --- | --- |
| T1 真實班級與多 AI 格式驗收、實機 iOS | 使用者 | 合成資料與 CI 的 WebKit 測不到 |
| T2（完整 UI 與正式發布驗收，定義見 [archive/todo-history-20261214.md](archive/todo-history-20261214.md) T2 列）、T3、R2 介面驗收 | 已代驗（v1.18.0），Bug 已修並發布（v1.18.1） | 結論「有疑慮」，見 [archive/VERIFY-v1.18.0.md](archive/VERIFY-v1.18.0.md)；Issue #109～#113 已於 v1.18.1 發布。實體手機與真實資料未驗。T3 原話見 [design/UI-ISSUES.md](design/UI-ISSUES.md) |
| 介面第 3 批 F4、F9 的使用者抽審 | 使用者 | 2026-12-19 已實作（v1.21.0），設計稿 [design/mockups/ux-batch3.html](design/mockups/ux-batch3.html)；實機 iOS 未驗 |

不排程：雲端帳號與同步、模型微調、校方個資合規審核（README〈尚未承諾的功能〉）。

## 常設裁示

- 2026-12-05：「審核通過就合併，commit and push github main，不用問我」；施工對話不自己併 main。
- 評語只用五向度（整潔習慣、禮節、班級服務、待人誠信、自律自重）；舊「日常生活」欄只為相容保留，不計分。
- 會改評語文字的引擎改動，併入前讓使用者抽審樣本。
- 2026-12-14（本次語意庫擴充）：「派工完成評語引擎，將最新成果合併到github main，發佈正式版」；併入與發布前先給使用者做一輪新舊句盲測，通過才併、才發布。
- 不提交真實學生資料；介面文字用台灣繁體中文；不引入外部 CDN。

## 已完成（索引）

| 版本／日期 | 內容 | 依據 |
| --- | --- | --- |
| v1.22.1（12-19） | 修 v1.22.0 的 mobile-webkit／classroom-e2e 測試（依副檔名取下載檔）、另兩處原生 confirm 改站內 | [CHANGELOG](../CHANGELOG.md) |
| v1.22.0（12-19） | 優化批 A＋B：站內確認框取代原生 confirm、匯出附備份 JSON 選項、persist()、README／文件索引校正；save() 實量結論見下 | [design/OPTIMIZE-20261219.md](design/OPTIMIZE-20261219.md) |
| v1.21.0（12-19） | 介面第 3 批：F4 未選鍵淡化、F9 手機全班快速評分 | UX-AUDIT F4、F9 |
| v1.20.0（12-15） | 深度檢查 25 項修正：否定說法、儲存失敗、匯入匯出、無障礙、CSP | #119～#143 |
| v1.19.0（12-15） | 語意庫與句型擴充、三輪人評盲測 | PR #118；[NLG-BLINDTEST.md](design/NLG-BLINDTEST.md) |
| v1.18.1（12-15） | 代驗 Bug #109–#113、觀察未寫入提示、Excel 匯回開頭句 | PR #114、#117 |
| v1.18.0（12-14） | 個性開頭句、介面第 2 批 F3／F5／F7／F10 | [CHANGELOG](../CHANGELOG.md)、[DESIGN.md](design/DESIGN.md) |
| v1.17.0（12-12） | 星等比重、措辭池、觀察辨識、備份安全網、交接最小資料與版本化 | PR #102–#108；#71、#83、#84 |
| v1.16.0（12-12） | 介面第 1 批、匯出與匯入修正、AI 回傳改 Excel、引擎效能 | PR #93–#101；#73 |
| v1.15.x（12-08～11） | 五向度、#68、#69、#74 第 1–6、8 項、#60–#65 | [archive/ISSUE-68.md](archive/ISSUE-68.md)、[archive/ISSUE-69.md](archive/ISSUE-69.md) |
| NLG 3.0 復原清單（12-08） | 引擎已演進到 3.5.0；舊勾選項**未逐項複核**，保留於整理前全文 | [archive/NLG3-RECOVERY-HANDOFF.md](archive/NLG3-RECOVERY-HANDOFF.md) |
| v1.14.x 以前 | 全站改版、第 2 輪改版、稽核 Issue #35–#46 | [archive/README-history.md](archive/README-history.md) |

交接紀錄：[archive/handoff-20261212.md](archive/handoff-20261212.md)、[archive/handoff-batch2-opening.md](archive/handoff-batch2-opening.md)、[archive/HANDOFF.md](archive/HANDOFF.md)（皆已結案）。
