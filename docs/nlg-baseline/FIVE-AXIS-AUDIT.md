# 五向度一致性稽核（2026-12-11，引擎線步驟 1）

> 起因：使用者原話「向度已經剩五個了，請注意所有程式評語相關的都改成以五個向度來評分」。
> 範圍：評語生成、品質檢查、歷史與風格、匯入匯出、AI 交接、備份、語意庫、測試。
> 方法：在 `c9fe2fd` 上搜尋 `dims`、`RUBRIC`、`scores` 迭代、`Array(6)`、`slice(1)`、索引 0、`dim===0`、`日常生活`、`六向度`。用 `scripts/nlg-eval.mjs` 實際生成全部 3125 種組合加觀察組合，看輸出有沒有評價退役向度的說法。
> 判定原則：內部仍是「六格、第一格固定 null」的相容格式（`[null, 整潔習慣, 禮節, 班級服務, 待人誠信, 自律自重]`）。第一格只用來讀舊資料，不能計分、比較或出句。「在日常生活中」這類一般副詞用法不算評價退役向度。

## 結論

- 計分、平均、比較、匯入匯出、AI 交接、備份這些路徑都已經是五向度，第一格不會被計分。**本次沒有改資料結構，也沒有改 `app.mjs`。**
- 找到並修好 3 處：
  1. 線上引擎在全低分時會用「日常生活…」開頭。
  2. 舊引擎沒有優點可寫時，用來代替的句子在評價「日常生活」。
  3. 舊引擎拿到不完整的 5 元素陣列時，會整體錯位一格。
- 有 1 項還沒做：全同分時選哪個向度寫改進，要依使用者裁示的五向度順序。目前 0/5 組合符合，這屬於步驟 3（批 1）。

## 稽核清單

| # | 位置 | 現況 | 處置 |
| --- | --- | --- | --- |
| 1 | `five-rating.mjs` | `fiveScores`／`fiveAverage` 除以 5。遷移時把舊第一格存成 `legacyDailyScore`，不計分 | 符合。新增 `slotScores()`：任何 5 或 6 格的陣列（含未填完的）一律轉成第一格 null |
| 2 | `engine.mjs` `dims`、`complete`、`average` | `dims=['',…五向度]`；`complete`／`average` 直接用五向度版本 | 符合。第一格是相容用的空位 |
| 3 | `engine.mjs` 觀察規則（`analyzeObservation`） | 規則的向度只有 1–5 或 null，沒有 0 | 符合 |
| 4 | `engine.mjs` 舊 `draft()`、`alternativeDrafts()`、`inspectObservation()` | 用語裡有「日常生活可從具體小事…」「日常生活各方面仍有成長空間…」 | **不改**。`app.mjs` 只 import、從沒呼叫；`deep-nlg` 的 `eventGenerate()` 也不在線上路徑；`engine.test.mjs:38` 逐字斷言舊輸出。建議另開清理工作把這些舊函式移除 |
| 5 | `engine.mjs` `positive`、`gradeGuidance` 等六列表格的第 0 列 | 第 0 列只是讓索引對齊，選向度時從 1 開始 | 保留 |
| 6 | `deep-nlg.mjs` 五個入口（`planComment`、`eventGenerate`、`semesterPlan`、`deepGenerate` 等） | 只有評分填完整時才轉成第一格 null。未填完的 5 元素陣列會錯位一格，第一個向度落到退役格 | **已修**：一律呼叫 `slotScores()`。線上的 `app.mjs` 都傳六格資料，所以這是防禦性修正 |
| 7 | `deep-nlg.mjs` `termNeutral`（沒有優點可寫時的代替句） | 4 句裡有 3 句評價「日常生活」 | **已修**：改成「各項基本習慣仍在養成中」等不提退役向度的說法 |
| 8 | `deep-nlg.mjs` 只給退役向度用的表格與判斷：`naturalGrade[0]`、`termGrade[0]`、`{0:'日常生活表現亦良好'}`、`blocked.add(0)`、`crossConflict`、`g.dim===0` | 等第證據只來自 1–5 向度，觀察規則也沒有向度 0，所以這些分支跑不到 | 保留（索引對齊用）。`tests/deep-nlg.test.mjs:13` 斷言 `blockedGradeDimensions` 含 0，封鎖退役格沒有害處 |
| 9 | `deep-nlg.mjs`／`portrait-nlg.mjs` 一般片語：「在日常生活中」「延伸至日常生活」「團體生活」 | 一般副詞，不是評價退役向度 | 保留。批 3 擴充措辭池時可再降低出現頻率 |
| 10 | `portrait-nlg.mjs` 表格與 `portraitPlan` | 表格第 0 列是 null；挑優點與改進時排除 null；稽核時 `dim<1` 視為不合格 | 符合 |
| 11 | `portrait-nlg.mjs` 沒有優點時的開頭句 | 「日常生活中的基本習慣仍有逐步養成的空間」，基準時有 **115／3125** 組合用到 | **已修**：改成「各方面的基本習慣仍有逐步養成的空間」。真正的 1～2 星具體肯定句屬於步驟 3（批 1） |
| 12 | `portrait-nlg.mjs` 退回舊引擎時的五向度檢查 | `quality.evidence.strengths[].dimension` 是數字，`<1`、`scores[d]<3` 的檢查有效 | 符合（已查證型別） |
| 13 | `advanced.mjs` `RUBRIC` 第 0 列（舊日常準則） | 畫面（`app.mjs` 跳過 i=0）、匯出（`RUBRIC.slice(1)`）、交接（`safeRubric[i+1]`）都不用第 0 列 | 保留相容 |
| 14 | `advanced.mjs` `mergeRoster`、`validBackup` | 合併前兩邊都先轉成第一格 null，再逐格合併；備份接受 5 或 6 格 | 符合 |
| 15 | `advanced.mjs` 歷史比對 | 用 `fiveScores` 比較五向度 | 符合 |
| 16 | `importers.mjs`、`engine.mjs` `historyEntries` | 舊「日常生活表現」欄讀進 `legacyDailyScore`，不計分 | 符合 |
| 17 | `export-docs.mjs` | 平均用 `fiveScores`；準則表用 `dims.slice(1)` | 符合 |
| 18 | `handoff.mjs` | AI 交接內容用 `fiveScores` 和 `DIMENSION_IDS`（5 個） | 符合 |
| 19 | `roundtrip.mjs` | 不含分數 | 無關 |
| 20 | `app.mjs` 工作台、矩陣、快速評分、批次填補、語意 lab | 都跳過第 0 格。新學生的 `Array(6).fill(null)` 是六格相容格式。語意規則若是舊向度 0，顯示「舊版日常觀察」（遷移時已停用） | 符合，未改 |
| 21 | 語意庫遷移 | 向度 0 的規則改成「不限向度」並停用、標示需人工確認（`five-rating.mjs`、`engine.mjs:132`） | 符合 |
| 22 | 備份資料結構 | 未改 | — |
| 23 | 測試 | 很多測試傳六元素陣列，代表「舊資料第一格」的相容路徑，第一格會被丟掉；`tests/five-portrait.test.mjs` 已驗 3125 組規劃與第一格無關 | 不改舊測試。新增 `tests/five-axis-audit.test.mjs` |
| 24 | 全同分時選哪個向度寫改進 | 使用者裁示順序是「自律自重→整潔習慣→禮節→班級服務→待人誠信」，目前 0/5 符合（見評測報告） | **未做，屬步驟 3（批 1）** |

## 評語文字改變的組合

只有「沒有優點可寫」的情形開頭句會變，把「日常生活中的」換成「各方面的」，其餘字不變。影響範圍是基準報告裡退役向度用語計數那 115 組；完整前後對照見 `baseline-c9fe2fd.md` 與 `after-step1.md`。例：

- 11111：~~日常生活中的~~**各方面的**基本習慣仍有逐步養成的空間，盼能逐步建立言行一致的習慣，使自己的表現更加穩定成熟。

舊引擎 `termNeutral` 只在退回舊引擎、而且完全沒有優點時才會用到，這次評測沒有任何組合用到（基準 D 層退役向度用語只有 1 筆，來自第 11 項）。

## 防回歸

`tests/five-axis-audit.test.mjs`：

- `slotScores` 的行為。
- 未填完的 5 元素陣列不會錯位。
- 32 種全低分組合都不出現退役向度用語。
- 舊引擎代替句只用五向度說法。
- 抽樣組合在第一格填 1 或 5 時，評語完全不變。
