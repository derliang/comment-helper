# 待辦清單（單一入口）

只放現況、未完成與索引；細節放在連結的文件。整理前全文：[archive/todo-history-20261214.md](archive/todo-history-20261214.md)。

## 目前狀態（2026-12-14）

- 正式站 https://derliang.github.io/comment-helper/ ：v1.18.0（NLG 3.5.0）。
- 發布方式：推 main **不會**自動部署；改版號後手動執行 `gh workflow run ci.yml --ref main`，再讀 `version.json` 確認。
- 開啟中的 Issue：[#74](https://github.com/derliang/comment-helper/issues/74)（只剩第 10 項）。

## 未完成

| 項目 | 需要誰 | 說明 |
| --- | --- | --- |
| #74 第 10 項：NLG 人評盲測 | 施工者、使用者 | 第一輪完成（2026-12-14），規則 R1～R15 見 [design/NLG-BLINDTEST.md](design/NLG-BLINDTEST.md)；引擎照規則改完後再盲測一次才發布（R15），Issue 到那時才關 |
| 擴充語意庫與評語結構，並套用盲測規則 R1～R15（使用者 2026-12-14 要求） | 使用者、調度員 | 引擎已在分支 `claude/nlg-expand-corpus-edd7f0` 改完（2026-12-15）；待使用者抽審樣本與新舊句盲測（[nlg-baseline/samples-expand.md](nlg-baseline/samples-expand.md)），通過才併入、發布 |
| 「個別觀察」辨識不到時提示老師（使用者 2026-12-14 裁示要提示） | 施工者 | 待開工（19:00 後）：併入對話 `local_12ebd17d` |
| 代驗 Bug #109–#113 | 施工者 | 待開工（19:00 後）：對話 `local_12ebd17d`；#113 使用者 2026-12-14 裁示匯出欄序改為學號、座號、姓名 |
| T1 真實班級與多 AI 格式驗收、實機 iOS | 使用者 | 合成資料與 CI 的 WebKit 測不到 |
| T2、T3、R2 介面驗收 | 已代驗（v1.18.0），待修 | 結論「有疑慮」，見 [archive/VERIFY-v1.18.0.md](archive/VERIFY-v1.18.0.md)；Issue #109～#113（#113 使用者已裁示欄序改為學號、座號、姓名）。實體手機與真實資料未驗。T3 原話見 [design/UI-ISSUES.md](design/UI-ISSUES.md) |
| 介面第 3 批 F4、F9 | 使用者決定 | 2026-12-12 裁示這次不做；見 [design/UX-AUDIT-20261209.md](design/UX-AUDIT-20261209.md) |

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
| v1.18.0（12-14） | 個性開頭句、介面第 2 批 F3／F5／F7／F10 | [CHANGELOG](../CHANGELOG.md)、[DESIGN.md](design/DESIGN.md) |
| v1.17.0（12-12） | 星等比重、措辭池、觀察辨識、備份安全網、交接最小資料與版本化 | PR #102–#108；#71、#83、#84 |
| v1.16.0（12-12） | 介面第 1 批、匯出與匯入修正、AI 回傳改 Excel、引擎效能 | PR #93–#101；#73 |
| v1.15.x（12-08～11） | 五向度、#68、#69、#74 第 1–6、8 項、#60–#65 | [archive/ISSUE-68.md](archive/ISSUE-68.md)、[archive/ISSUE-69.md](archive/ISSUE-69.md) |
| NLG 3.0 復原清單（12-08） | 引擎已演進到 3.5.0；舊勾選項**未逐項複核**，保留於整理前全文 | [archive/NLG3-RECOVERY-HANDOFF.md](archive/NLG3-RECOVERY-HANDOFF.md) |
| v1.14.x 以前 | 全站改版、第 2 輪改版、稽核 Issue #35–#46 | [archive/README-history.md](archive/README-history.md) |

交接紀錄：[archive/handoff-20261212.md](archive/handoff-20261212.md)、[archive/handoff-batch2-opening.md](archive/handoff-batch2-opening.md)、[archive/HANDOFF.md](archive/HANDOFF.md)（皆已結案）。
