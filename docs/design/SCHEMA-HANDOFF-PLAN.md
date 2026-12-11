# 包五設計稿：資料版本化（#84）與交接最小資料模式（#83）

> **狀態：已定案（使用者 2026-12-12 裁示，見第 3 節），尚未實作。**
> 階段 A，只有設計，沒有改程式。盤點基準是 main `2f8134d`（2026-12-11 台北），行號以這個版本為準，施工前要重新對照。
> 來源：Issue #74 原文第 7、9 項、#83、#84。階段 B 要等調度員放行，而且包一（AI 回傳 Excel）、包四都併入 main 之後才開始。
> 本文只列缺口；已經做好的部分只寫出處。

## 1. #84 schemaVersion 與穩定向度代號

### 1.1 已經做好的（不重做）

| 項目 | 出處 |
| --- | --- |
| 評分資料版本 `RATING_SCHEMA=2`、穩定代號 `DIMENSION_IDS`（cleanliness、courtesy、service、integrity、selfRegulation） | `five-rating.mjs:2-4` |
| 舊六格轉五格，退場的「日常生活」分數存進 `legacyDailyScore`，不計分；有評語的學生標 stale／manualDraft | `five-rating.mjs:18-24` |
| 整庫遷移（學生、垃圾桶、歷史、已刪班級、自訂語意規則 dim 0→null 並停用待核） | `five-rating.mjs:26-37`；開站時跑 `app.mjs:15` 的 `retireDailySlot` |
| 備份驗證接受 ratingSchema 為 undefined、1、2，較新的版本號會擋下並說明原因 | `advanced.mjs:42`、`advanced.mjs:100` |
| 六向度 Excel 欄名對應、「日常生活表現」欄改存 legacy | `importers.mjs:48-49` |
| 六向度 Word 報表解析 | `importers.mjs:70-71` |
| 交接 JSON 帶 `ratingSchema`、`ratingDimensionIds` | `handoff.mjs:54` |
| 平均只算五向度（`fiveAverage`） | `five-rating.mjs:12` |

遷移是冪等的：第二次執行時第 0 格已是 null，`changed=false`，`legacyDailyScore` 沿用原值（`five-rating.mjs:19-21`）。

### 1.2 缺口

| # | 缺口 | 位置 | 影響 | 建議 |
| --- | --- | --- | --- | --- |
| S1 | 交接規則的分級表 `safeRubric` 還是 6 列，靠 `safeRubric[i+1]` 跳過第一列 | `handoff.mjs:9-16`、`:22` | 這是隱性位移；以後有人改表或改 dims 就會錯開一格 | 改成以 `DIMENSION_IDS` 為鍵的 5 列物件，產表時用代號取值 |
| S2 | `RUBRIC` 6 列，第 0 列是「日常表現」 | `advanced.mjs:40`；匯出評分規準 `export-docs.mjs:93-95` 用 `dims.forEach` 從 i=0 開始 | 需確認匯出的規準表有沒有印出空白向度列（未實測） | 同 S1，改成 5 列並以代號取值；加匯出測試 |
| S3 | 有兩套版本號：容器 `version:1`、評分 `ratingSchema:2` | `app.mjs:14`、`advanced.mjs:42`、`five-rating.mjs:2` | 「schemaVersion 是哪個」不清楚 | 已裁示（Q1）：兩個都沿用，`version` 維持 1，`ratingSchema` 就是資料版本；備份另加 `exportedAt`、`appVersion` |
| S4 | 交接批次（存在本機）沒有記版本；`snapshot` 存原始 `r.scores`（六格） | `app.mjs:168`、`handoff.mjs:57` | v1.15.1 以前產生的批次在遷移後一定 snapshot 不符，畫面卻顯示「交接後學生資料已變更」，誤導老師 | 批次加 `ratingSchema`；沒有這個欄位的舊批次直接拒絕（Q2） |
| S5 | 包一的 AI 回傳 Excel 會帶五向度成績，欄名用中文向度名 | 包一範圍（`roundtrip.mjs`、`importers.mjs`） | 出現「日常生活表現」欄或缺欄時，行為沒有定義 | 回傳的向度欄以中文名對應 `DIMENSION_IDS`；看到舊向度欄就忽略並提示；只標「待核對」，不覆寫（沿用包一規則） |
| S6 | 程式內部仍用槽位索引（`dims[0]=''`，五向度是 1..5） | `engine.mjs:3`；索引用法散在 `app.mjs:184,189,216,217`、`deep-nlg.mjs:27,43,245,246,633,718,721,774,1164,1165`、`importers.mjs:48,63,71`、`engine.mjs:150-170,321` | 只要槽位的意義凍結就不算 bug（`five-rating.mjs:1` 已寫明） | **不重構引擎索引**，以免改到評語輸出。穩定代號只用在對外邊界：備份、交接、回傳、匯出。加一條測試鎖住 `dims.slice(1)` 和 `FIVE_DIMENSIONS` 順序一致 |
| S7 | 自訂語意規則存的是槽位數字 `rule.dim` | `five-rating.mjs:32` | 同 S6 | 不改，納入 S6 的順序鎖測試 |

### 1.3 遷移與回退規則

- **舊 v1 備份**（沒有 ratingSchema、六格）：沿用 `migrateFiveBackup`。還原後保留 `legacyDailyScore`，不納入平均。
- **六向度 Excel／Word**：沿用 1.1 表列的對應，不新增。
- **舊交接批次**（批次沒有 `ratingSchema`）：直接拒絕並請老師重新產生，不換算、不部分採用（Q2）。
- **未來版本**（ratingSchema 大於 2）：維持拒絕，並說明「可能來自較新的版本」。
- **回退**：舊版程式（v1.15.1 以前）讀不了五格資料，不支援降版。回退方式是還原遷移前下載的備份。「遷移前提醒下載備份」屬於包四的備份安全網，本包不做，只在測試中確認遷移不會刪掉 `legacyDailyScore`。
- **冪等**：遷移函式對已遷移的資料再跑一次，輸出要相同（深比較）。

### 1.4 回歸測試清單（階段 B）

1. 五向度 1–5 全排列（3125 組）：`fiveScores`、`asFiveSlots`、`fiveAverage` 往返一致，legacy 不影響平均。
2. 遷移冪等：v1 合成備份跑 `migrateFiveBackup` 兩次，結果深比較相同；`retireDailySlot` 同樣測。
3. 舊備份往返：v1 → 遷移 → 備份 JSON → `validBackup` → 還原，分數、legacy、評語文字都不變。
4. 交接分級表：五列、順序與 `DIMENSION_IDS` 一致，不含「日常」二字（S1）。
5. 匯出規準表沒有空白向度列（S2）。
6. 舊批次（沒有 ratingSchema）匯回時整批拒絕，顯示繁中的「請重新產生交接檔」訊息，不再顯示「交接後學生資料已變更」（S4、Q2）。
7. 回傳 Excel 帶「日常生活表現」欄或缺向度欄時的行為（S5，和包一共用 fixture）。
8. 順序鎖：`dims.slice(1)` 等於 `FIVE_DIMENSIONS`，`DIMENSION_IDS` 長度為 5（S6）。
9. 瀏覽器：全班矩陣評分的鍵盤導航（`app.mjs:189`）在遷移後的資料上，1–5 落在正確向度。

## 2. #83 交接最小資料模式

### 2.1 目前交接檔輸出的欄位（`handoff.mjs:43-58`）

| 欄位 | 內容 | 最小資料建議 |
| --- | --- | --- |
| schema、appVersion、ratingSchema、ratingDimensionIds、promptVersion、task、batchId、scope | 版本與任務 | 保留 |
| classLabel | 勾「含姓名」時是班名，否則是固定字串 | 保留（不勾姓名時已是固定字串） |
| privacy | 揭露旗標與警語 | 保留，改寫警語用「去識別化」 |
| ratingScale、summary | 等第名稱、人數 | 保留 |
| style.preferred、features、structure | 教師慣用詞（已遮罩）、統計特徵 | 保留（是教師的寫作習慣，不是學生資料） |
| targets[].code | 批次代碼 | 保留（回傳必要） |
| targets[].seat | 座號 | 保留（Q3） |
| targets[].name | 只有勾選時才有 | 最小模式固定空白 |
| targets[].scores | 五向度分數 | 保留，鍵改用穩定代號加中文名 |
| targets[].overall | 平均 | **拿掉**（可由分數推算，規則本來就說不寫進評語） |
| targets[].observation | 個別觀察（已做姓名、長數字、email 遮罩） | 保留（生成需要），加敏感提示與手動遮罩（2.3） |
| targets[].prior | 同生**全部**歷史評語 | 最多 2 則，取最新（Q4） |
| targets[].styleExamples | 他生評語樣本，目前上限 4 則 | 最多 3 則（Q4） |
| targets[].currentComment | 非生成任務才有 | 保留（潤飾、覆評需要） |
| excluded[] | 未納入學生的代碼、座號、原因 | **只留人數與原因統計**，拿掉座號和代碼 |
| fixed[] | 永遠是空陣列 | 拿掉（死欄位） |
| historySamples | 勾「含歷史」時放**全部**歷史評語（去重），沒有上限 | **拿掉**：和 styleExamples 重複，又是最大的外流面 |

本機另存的 `mapping`（代碼、id、座號、姓名、snapshot）不會送出，不受影響。

### 2.2 歷史樣本上限

- 同生前次評語：只取最近、且屬於同一學生的（`relatedHistory`）；最多 2 則。只拿來去重，不當事實。
- 風格樣本：沿用 `selectStyleExamples` 的分數相近排序；最多 3 則。
- 理由：去重只需要近期幾則；樣本越多，外流面越大，提示詞也越長，對品質幫助卻越來越小。

### 2.3 逐欄揭露預覽、敏感提示、手動遮罩（本包自行決定的設計）

- **揭露預覽**：下載前列出「這份檔案會送出的欄位」，每欄附人數或筆數，例如「個別觀察：32 人有內容」「前次評語：每人最多 2 則」，旁邊是已開／已關的勾選。沿用 DESIGN.md 現有的清單與勾選元件，不新增元件。
- **敏感提示**：用規則掃描觀察文字，**只標示、不自動刪除**。類別：電話或短號碼、地址（路、街、巷、號、樓）、社群帳號（@ 開頭）、班級年級（例如「3年5班」）、家庭關係（父母、離婚、單親等）、健康或就醫（服藥、就醫、診斷名稱）、懲處（記過、警告）。命中的那一列標黃，並說明命中哪一類。
- **手動遮罩**：預覽中可以逐列編輯「送出用的觀察」，只影響這次的交接檔，**不改本機的個別觀察**；也可以一鍵把命中片段換成「〔已遮罩〕」。
- **文案**：一律用「去識別化」，不用「匿名」。警語改成「已移除已知姓名與長數字，屬去識別化而非匿名；自由文字仍可能可辨識，請上傳前核對」。
- **測試**：只用合成資料，涵蓋班級、地址、社群帳號、家庭關係、短號碼、非目標學生的歷史。驗證輸出不含 historySamples、excluded 座號、overall，且歷史筆數不超過上限。

## 3. 已裁示（使用者 2026-12-12，由調度員以問題卡詢問後轉達）

| 題 | 裁示 | 施工時的意思 |
| --- | --- | --- |
| Q1 資料版本號 | 加 `exportedAt`、`appVersion` 兩個頂層欄位，沿用現有版本號 | 備份的 `version` 維持 1，`ratingSchema` 當資料版本；交接批次與 AI 回傳 Excel 也帶 `ratingSchema`。不新增 `schemaVersion` 欄位，不另做一次遷移 |
| Q2 舊交接批次 | 直接拒絕，請老師重新產生 | 批次沒有 `ratingSchema` 就整批擋下，訊息例：「此交接檔由舊版產生，評分格式已改為五向度，請重新產生交接檔」 |
| Q3 交接檔預設 | 預設最小資料 | 預設保留代碼、座號、五向度分數、去識別化的觀察；平均、未納入學生的座號與代碼、全部歷史樣本不送出，老師可勾選加回（歷史加回時仍受 Q4 上限）。各欄取捨見 2.1 |
| Q4 歷史樣本上限 | 前次評語最多 2 則＋風格樣本 3 則 | 每位學生各自計算；勾選「含歷史」時才附上 |

`exportedAt`、`appVersion` 和包四（備份安全網，`IO-BACKUP-PLAN-20261209.md` §3.1）是同兩個欄位，由包四加進備份檔；本包只沿用，不重複實作。

### 被否決的選項

- **Q1**：新增 `schemaVersion:3` 取代兩個版本號（要多做一層遷移，舊版程式更讀不了）；程式不動、只寫文件（舊批次誤報還在）。
- **Q2**：把舊批次換算成五格再比對（高風險；有「日常生活」分數的舊評語遷移後都要重新核對，採用意義不大）；維持現狀（訊息誤導）。
- **Q3**：連座號也拿掉（交接規則、回傳 Excel、回傳核對都要一起改；單獨座號辨識度低）；預設照舊、最小資料只當選項（預設仍會送出全部歷史）。
- **Q4**：1 則＋2 則（去重與風格參考偏弱）；不設上限、逐則勾選（46 人操作太多）。

## 4. 階段 B 預估施工範圍（尚未開始）

- `five-rating.mjs`、`handoff.mjs`（S1、交接欄位）、`advanced.mjs`（S2 RUBRIC）、`app.mjs`（批次版本、預覽 UI）、`roundtrip.mjs`（舊批次訊息；要和包一已併入的版本整合）、`index.html`、`style.css`（預覽，沿用既有元件）。
- 測試：1.4 全部、2.3 合成資料測試；新增的瀏覽器測試登記到 `tests/browser-suites.json`。
- 不動：評語引擎的文字輸出、G10、G11、備份安全網（包四）。
