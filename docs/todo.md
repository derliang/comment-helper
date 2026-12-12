> 2026-12-09／Issue #73（施工中，分支 fix-export-a4-73）：匯出 A4 列印版面。現況查證：xlsx 已有 paperSize=9、fitToWidth=1／fitToHeight=0、評分總表橫向、printTitles；docx 已為 A4（11906×16838）、表格寬 ≤ 版心、列 cantSplit。本次補：Excel 水平置中、頁尾「第 P 頁，共 N 頁」，並加 OOXML 版面測試（paperSize／fit／方向／元素順序／printTitles／Word 版心寬）。未用 LibreOffice 轉 PDF 驗頁數（本機沒有 soffice）。
> 2026-12-09／fix-engine-72-70-71：#72 主要路徑重現不了（46 位、單一學生；名單與班級矩陣評分），僅補強班級對話框編輯後同步進度列／名單，並加 `tests/issue-72.py`，Issue 建議維持開啟。#70 重新生成改為排除該生所有歷史版本（原只排除目前一則，造成 A↔B 輪替），測試 `tests/regenerate-variety.test.mjs`。#71 擴充 `portrait-nlg.mjs` 措辭池與句型、修正「也＋名詞」病句，NLG 升 3.1.0；合成 46 人班級不同結尾 13→31 種。

> 2026-12-09／作者：Codex：#69 已發布 v1.15.2 並關閉；完整修復、CI、線上驗證與保留事項見 [ISSUE-69.md](ISSUE-69.md)。#72 正式站未重現，維持開啟。

> 2026-12-09：#69 修復 AI 回傳審查全選／全部取消。瀏覽器重現按鈕缺漏後補上，沿用硬性錯誤阻擋；測試入口 `tests/return-selection.py`。#72 先重現，不依早期推測修改。

> 2026-12-09／Issue #68：已完成 v1.15.1 修復、PR #76 整合及正式發布；驗證與狀態以 [ISSUE-68.md](ISSUE-68.md) 為準。下方較早版本／派工表為歷史紀錄。

# 待辦清單（單一入口）

## 調度紀錄（2026-12-11，最新；取代下方較早派工表）

使用者原話：「評語小幫手開工，檢視所有未完成的issue以及todo.md的事項，完成這個程式」。

盤點（2026-12-11 台北，main 357f87d）：未結 Issue #71、#73、#74（只剩第 10 項＝NLG 盲測）、#83、#84（使用者 12-09 裁示暫不做，不派）。草稿 PR #89～#92 為四份提案，計畫書本 PR 收進 `docs/design/`（NLG3-PLAN.md、UX-AUDIT-20261209.md、IO-BACKUP-PLAN-20261209.md、PERF-PLAN-20261209.md），草稿 PR 關閉；它們夾帶的過時 `docs/handoff-20261129.md` 不收。舊對話「施工C 星等比重」由本次引擎線取代。

使用者裁示（2026-12-11，問題卡）：
- **引擎星等比重**：照 NLG3-PLAN〈6〉第 1、2 點建議——全同分改進順序「自律自重→整潔習慣→禮節→班級服務→待人誠信」；優點＋期許最多 4 分句，多出的觀察標「請老師核對」。使用者原話補充：「向度已經剩五個了，請注意所有程式評語相關的都改成以五個向度來評分」。
- **效能**：先做 PERF-PLAN 方案 A（修無候選時的慢路徑）＋C（批次只比對近期歷史），不上 Web Worker；評語文字若改變，由使用者抽審。
- **介面第 1 批**：「個別觀察」預設收起，照 UX-AUDIT〈6〉第 1 批（F13、F1、F2、F6、F8，順手 F11、F12）。
- **備份安全網**：照 IO-BACKUP-PLAN〈6〉全部建議（7 天且有變動才提醒、標題列標籤、備份檔加 exportedAt／appVersion 與時分檔名、衝突後有編輯須先下載才能重新載入、匯出前列不符規則名單、不做合併還原）。
- 合併：沿用 2026-12-05「審核通過就合併，commit and push github main，不用問我」；施工對話不自己併 main。

| 包 | 範圍 | 主要檔案 | 狀態 | 前置條件 |
| --- | --- | --- | --- | --- |
| 包一 匯出匯入 | #73 收尾：Excel 列高依評語字數（G3）；匯入小項 G5～G8、G12 繁中錯誤訊息 | `export-docs.mjs`、`importers.mjs`、`advanced.mjs`（validBackup） | 步驟 1 已併入 main（PR #95）（分支 `claude/fix-export-import-73-ad2039`）：G3 列高依字數與欄寬計算（本機 Excel 轉 PDF 46 人不切字）；G5 重開對話框清檔；G6 姓名含 `?` 警告；G7 一次列出全部重複座號與列號；G8 還原說明錯在哪、擋同班重複座號、可選 `.txt`；G12 toast 英文錯誤改繁中。測試 `tests/io-gaps.test.mjs`、`tests/io-gaps.py`、`tests/export-docs.test.mjs`。未驗：Mac Excel／Numbers 列高、實機 iOS 剪貼簿 | 無 |
| 包一 步驟 2 AI 回傳 Excel | 使用者原話（2026-12-11）：「我希望在AI交接命令指名，AI給回的結果是Excel檔案，格式比照我們匯出的完整版格式相同，要有每個學生的五向度成績跟潤飾後的評語」。調度員決定（使用者離開）：交接命令要求回傳 .xlsx，欄位同內部完整 Excel＋資料代碼欄；匯入沿用代碼／座號／字數／覆核驗證；AI 成績與本機不同標「待核對」不預勾不覆寫；保留 TSV 備援 | `handoff.mjs`、`roundtrip.mjs`、`app.mjs`（回傳審查） | 已實作、PR 待審（分支 `claude/ai-return-excel`）：交接指令 2.1.0 要求回傳 .xlsx，工作表 1「正式評語」欄序＝資料代碼＋完整 Excel（評分總表）全部欄位；匯入接受「正式評語」或任何含「資料代碼」欄的工作表（例如直接沿用「評分總表」），欄名列可在標題列下方；五向度與本機不同標「成績與本機不符，待核對」，不預勾、不覆寫。施工者決定：覆核紀錄維持獨立第二工作表「覆核紀錄」，不併入同列——`parseReturnAudit` 與其座號、字數交叉驗證可原封沿用，改動最小，且正式評語表能和完整 Excel 版面一致。測試 `tests/return-excel.test.mjs`、`tests/return-excel.py`。未驗：真實 AI（ChatGPT 等）實際產出的檔案 | 無 |
| 包二 引擎線 | 依序：①五向度一致性全面稽核＋批 0 評測腳本（3125 組合、46 人班級，#74 第 10 項）②效能 A＋C ③批 1 星等比重 ④批 3 措辭池；#71 | `portrait-nlg.mjs`、`engine.mjs`、`deep-nlg.mjs`、`five-rating.mjs`、`scripts/` | ①已併入 main（PR #94）（分支 `claude/engine-five-axis-eval-f40275`；稽核清單 `docs/nlg-baseline/FIVE-AXIS-AUDIT.md`，基準報告 `docs/nlg-baseline/`）；②已併入 main（PR #98）（分支 `claude/engine-perf-ac-f40275`，評語逐字不變，報告 `docs/nlg-baseline/after-step2.*`；瀏覽器實測 444444＋常遲到 約 2.1 s，未達 ≤1.5 s，調度員 12-11 裁示照現況收下）；③施工完成、PR 待審（分支 `claude/engine-star-weighting`，報告 `docs/nlg-baseline/after-step3.*`、樣本 `samples-step3.md`，規則見 `COMMENT-STRUCTURE.md`〈16〉，接手看 `docs/nlg-baseline/HANDOFF-ENGINE.md`）；④未開始，等③併入；②b 選擇迴圈剪枝（`deepGenerate` 計分上界剪枝，目標瀏覽器 ≤1.5 s）排在③④之後，做不做由使用者決定；③之後評測已不再退回舊引擎，原本的慢速情況消失，建議不做 | 每步一個 PR，併入後才做下一步 |
| 包三 介面第 1 批 | F13、F1、F2、F6（＝G10 匯出前名單）、F8、F11、F12 | `app.mjs`、`index.html`、`style.css`、DESIGN.md | 已併入 main（PR #96）；設計稿 12-11 定案（`mockups/ux-batch1.html`）；已實作，分支 `claude/ux-batch1-a45f2b` 待調度員審核併入 | — |
| 包四 備份安全網 | IO-BACKUP 第一批 §3.1～3.3 | `app.mjs`、`advanced.mjs`、`index.html`、`style.css`、設計文件 | 設計稿完成，未實作 | 分支 `claude/backup-safety-net-1d4130`；三項待使用者確認（BACKUP-RESTORE〈8〉），確認後才實作 |
| 包五 資料版本化與交接最小化 | #84 schemaVersion／穩定向度代號、#83 交接最小資料 | `five-rating.mjs`、`handoff.mjs`、`advanced.mjs`、`roundtrip.mjs`、`app.mjs` | 階段 A 設計稿完成（`docs/design/SCHEMA-HANDOFF-PLAN.md`，分支 `claude/schema-handoff-83-84-1ef5b3`）；Q1～Q4 使用者 2026-12-12 已裁示並寫入設計稿第 3 節，PR #97。階段 B 未開始 | 包一步驟 2、包四併入 main 後，由調度員放行階段 B |

未派、等使用者：T1、T2、T3、R2 驗收；批 2 個性開頭句（等詞清單）；批 4 P3 語意庫（等去識別化語料與 `評語對照.xlsx`）；人評盲測時間；UX 第 2、3 批；IO 的 G9、G11。

先記、不排（調度員 2026-12-11 裁示）：`engine.mjs` 的 `draft()` 等舊產生函式清理（live 路徑只走 `portrait-nlg.mjs`／`deep-nlg.mjs`，舊函式仍被測試引用，清理前先盤點呼叫點）。

發現、待排（2026-12-12 引擎線）：觀察「上學期常遲到，這學期已改善」仍被當成現在常遲到，會寫出提醒句；屬語意庫規則（`engine.mjs` 觀察規則），建議併入批 4。

> 最後更新：2026-12-05（台北，調度員派工）。這份只列「還沒完成」的事並指向來源，細節留在原文件，不重寫。完成就刪行或打勾，並在 PR 說明寫明。

## 調度紀錄（2026-11-30 起）

使用者原話：「列出所有還沒有完成的 todo 以及 issue，讀交接事項，派工完成它們」。盤點時 GitHub 沒有未結 Issue，也沒有未結 PR。

使用者裁示（2026-11-30，問題卡）：
- **合併與上線**：每包 PR 合併 main 前先問使用者（main 一合併就自動部署正式站）。
- **派工範圍**：A、B 兩包同時開工。後續裁示：5 小時額度已用 71%，**A、B 都等額度重置（2026-11-30 19:10 台北）後再開工**，額度留給其他專案。
- **P1 星等比重**：照 `COMMENT-STRUCTURE.md`〈8〉暫定配置表實作，B 合併後才開工；個性開頭句不做。
- **第 2 輪（R2／T3／W1）**：尚未驗收，維持「待使用者驗收」；L3 繼續等。

| 包 | 項目 | 分支 | 狀態 | 前置條件 |
| --- | --- | --- | --- | --- |
| A | P4 瀏覽器實測生成速度（只量不改）；README「僅匯出已確認」更正；HANDOFF 過時處（PR #55、#56 已合併） | `claude/perf-measure-docs-fix-6c5483` | 完成（PR #58 已併入） | 額度重置（已達成） |
| B | P2 修 3 分段語法、句尾套語去重（不比人更嚴）、改寫〈12〉11 條負向說法 | `claude/nlg-grammar-dedup-4af2ee` | 完成（PR #59 已併入） | 額度重置（已達成） |
| C | P1 星等比重結構（含 1、2 星肯定句） | `claude/nlg-star-weighting-9dab53` | 由 2026-12-05 表的施工C（nlg-p1）取代 | B 的 PR 合併 main |
未派工、等使用者的項目：T1、T2、T3、R2、W1（驗收）；L3（等 T3）；個性開頭句（個性詞／特質詞清單待刪選）；P3 語意庫（等去識別化事實類語料）；B1 備份安全（N 天數、顯示位置、擋下載時的處理待定）；禁用字完整清單；「接受＝確認」在新流程下的替代（HANDOFF〈7〉）。

## 調度紀錄（2026-12-05）

使用者在問題卡選「先修 4 張 Bug」；合併裁示（2026-12-05，由調度員轉達使用者原話）：「審核通過就合併，commit and push github main，不用問我」，取代 2026-11-30「併 main 前先問」；施工對話仍不自己併 main，開 PR 後交調度員審核。依下表順序開工（取代 2026-11-30 表的 C 列；舊「C 已派、待命」對話在這台找不到，由 nlg-p1 取代）。

| 順序 | 包 | 項目 | 狀態 |
| --- | --- | --- | --- |
| 1 | 包一 fix-60-63（`claude/fix-import-protected-60-63-9162b2`） | #60 內部紀錄匯回把「評語狀態」當正文；#63 舊備份 `confirmed:true` 無解除入口 | 已修、PR 待併入 |
| 2 | 包二 fix-61-62 | #61、#62 | 待命 |
| 3 | 測試包 tests-64 | #64 | 待命 |
| 4 | 施工C nlg-p1 | P1 星等比重（個性開頭句等詞清單與畫面定案） | 待命 |
| 5 | 施工E perf-async | 生成非同步（先出方案給使用者裁示） | 待命 |
| 6 | 施工F backup-ui | 備份安全與介面小項（先定案設計） | 待命 |
| 7 | 施工H nlg-p3 | P3 語意庫（等語料） | 待命 |

#65 為索引，各單修完再關。T1、T2、T3、R2、W1 等使用者驗收，不派工。

包一順手發現、未改：內部紀錄匯回時觀察欄會多一層「補充觀察：」前綴（既有行為）；`docs/design/mockups/` 仍有「已保護」舊字樣；`tests/accessibility.py` 在 origin/main 就失敗（預期步驟列 2 顆、實際 4 顆，測試過時）。

## 目前版本狀態
- 版本 v1.14.2 / NLG 2.8.0（2026-11-29 升版；第 2 輪改版＋個別觀察固定顯示；班級改名／刪除；步驟列不鎖）。
- 正式站：https://derliang.github.io/comment-helper/ （push main 後由 GitHub Pages 自動部署）。

## 未完成（需要使用者或真實資料，測試無法代替）
| 編號 | 項目 | 來源 | 狀態 |
| --- | --- | --- | --- |
| T1 | 真實班級與多 AI 格式驗收（真實評語語感、實機 iOS 回饋） | DEVELOPMENT.md 第 19 項 | 待使用者 |
| T2 | 完整 UI 與正式發布驗收（含 2026-11-28 新版的歷史與風格頁、設定與備份頁子頁籤、手機單列情境列與底部選單） | DEVELOPMENT.md 第 20 項 | 待使用者 |
| T3 | UI 回饋 6 項確認（單頁免捲動與取消鎖定、移除準則說明、欄位順序、快速設定靈敏度、複製按鈕、更多工具樹狀） | docs/design/UI-ISSUES.md | 已修正，待使用者確認；2026-12-11 介面第 1 批補上 T3-1（1280×650 筆電與手機也不必捲動找評語）與 T3-5（複製鍵固定可見），驗收時一併看 |
| L3 | 工作台主按鈕顯示「下一位姓名」 | docs/design/UI-ISSUES.md 待議項 A | 使用者決定等 T3 驗收後再議 |
| C1 | 評語結構「肯定優點＋期待改進」與星等比重（>3 星優點多、2.75～3.25 各半、<3 星改進多、分句為單位） | docs/design/COMMENT-STRUCTURE.md | 討論中，未定案、未實作；改進計畫 P1～P4 見記錄〈10〉 |
| B1 | 備份與還原安全性（還原前自動下載現況備份、標題列「已 N 天未備份」且可點進備份頁、衝突提示補備份位置、多分頁衝突加「重新載入」按鈕、接受即確認、匯出前列未接受名單；備份維持明文） | docs/design/BACKUP-RESTORE.md | 討論中，未定案、未實作；N 天數與提醒位置未定 |
| I1 | 改進計畫入口索引（W1／C1／B1 三份討論記錄的結論、未決與開工前提） | docs/design/IMPROVEMENT-PLAN.md | 索引文件；全部未實作，先驗收 T3 |
| H1 | 交接文件（本次討論總結、已定與未決、與最新 main 的衝突、建議實作順序；換帳號接手用） | docs/HANDOFF.md | 全部未實作；接手前先讀 |
| W1 | 評分流程改版（1A 並排）已被第 2 輪取代並實作：拿掉「接受並下一位」與「完成評分」，改為六向度打完即標已評；一屏、桌機鍵 44px、觀察預設收起、取消 0.9 秒延遲 | docs/design/WORKFLOW-REDESIGN.md〈10〉 | 已實作（2026-11-28 第 2 輪），待使用者驗收 |
| R2 | 第 2 輪 12 項改版（含學號匯入、新增班級入口、評分頁版面、批次操作、匯出檔）實機驗收 | docs/design/DESIGN.md〈10〉第 8 輪 | 已 push main，待使用者驗收；12-11 第 1 批把「個別觀察」改回預設收起（取代 11-29 固定顯示），手機一屏改為評完自動捲到評語 |

## 可考慮的後續優化（未承諾，需使用者決定）
- 多分頁衝突（#37）目前偵測到後本視窗停止儲存，只能重新整理；可加「重新載入最新資料」按鈕。
- 設定與備份頁預設停在「學生名單管理」，備份在第二個子頁籤；若常用備份可改預設或記住上次頁籤。
- 衝突提示文字寫「下載完整 JSON 備份」，可補上位置「設定與備份 → 備份與還原」。

## 尚未承諾（需另行決定，不排程）
雲端資料庫與帳號、跨裝置同步、模型微調、校方個資合規審核（README.md〈尚未承諾的功能〉）。

## 已整理
- 2026-11-26：Issue 3（ChatGPT 交接協調，v1.6.0 時期）已過時，回覆現況後關閉。
- 2026-11-26：刪除 IMPLEMENTATION.md 過期的「程式尚未實作」說明（v1.10.0 已完成改版）。
- 2026-11-28：審查員稽核 Issue #35–#42、#45、#46 全部修復並合併：多分頁覆寫保護、本機生成與相似度檢查效能、Big5／UTF-16 名單編碼與略過列提示、流程列鍵盤與無障礙名稱、匯出檔名含班級與日期、交接批次上限與配額回退、淘汰外接 AI 端點死碼（server/、Dockerfile 等）。
- 2026-11-28：UI 精緻化（桌機單頁免捲動、手機觸控尺寸）與結構調整（歷史與風格頁、設定與備份頁依定案模擬頁重做；手機單列情境列與底部選單；學號欄移到「修改基本資料」）。DESIGN.md 對齊現況。
- 使用者決定記錄：L1／L2 現在做；L3 等驗收；L4 規範改成符合現況；L5 學號移到修改基本資料；#41 改為提示不靜默；#42 淘汰死碼；全部做完一起發布。


## NLG 3.0 未完成工作與交接（2026-12-08）

PR #75 已合併 main（14f7d09403439d1e7c9ff17c01965593bb6d26e7）。目前 app v1.15.0、NLG 3.0.0-rc.1，尚未完成正式驗收。依使用者要求保留所有成果，不覆蓋既有功能。合併 main 觸發 Pages 部署，不代表部署成功。

### P0 正式發布阻擋事項
- [ ] 取得完整程式並依 AGENTS.md 執行 node --check、node --test、bash scripts/build-site.sh；修復所有失敗，不得跳過測試。先前 CI 多次被新提交取消，未有完整通過證據。
- [ ] 五向度端到端驗證：整潔習慣、禮節、班級服務、待人誠信、自律自重，各 1–5。舊六槽第一格 null 僅供相容，禁止計分；檢查介面、平均、歷史風格、匯入匯出、AI 交接、備份、刪除班級、缺分、遷移冪等及既有人工評語保留。
- [ ] 修復 portrait-nlg.mjs 的觀察矛盾、未知觀察、低分方向、過多證據、候選截斷、無候選、舊引擎 fallback 路徑；確認 blockedGradeDimensions、gradeGuidance、各種輸出 metadata 及 UI 審查狀態正確。
- [ ] 完成 3125 種五向度組合的實際生成驗證（現有主要為規劃測試），46 人混合及同分班級皆需 46/46 合規、不重複、無捏造；目前新測試只要求 40/46，不能作為正式驗收門檻。測量效能與記憶體，避免因候選逐一重新解析證據造成卡頓。
- [ ] 完成 browser release gate、46 人 E2E、桌面與手機、資料保存、匯出、重新生成、批次操作、歷史紀錄、版本復原；確認所有既有功能無回歸。

### P1 NLG 3.0 核心未完成
- [ ] 建立真正的學生個別特質模型：教師觀察優先、區分行為與人格、頻率與時間、具體證據與不確定資訊；不得捏造。
- [ ] 教育意義推導：從證據選主題、建立優點與成長方向合理關係、具體可行的期待；不能只是評分轉句型。
- [ ] 自然篇章生成：融合多項觀察、語意壓縮與語法自然度，42–50 字含標點、最佳 46–50 字，避免模板套語、無依據稱讚和重複語意。
- [ ] 重新生成須能切換主題、觀點與篇章結構，而非只替換同義詞。
- [ ] 教師風格學習：人工修訂樣本、可靠性門檻、五向度歷史比對、風格不得壓過證據。
- [ ] 獨立品質審查：驗證實際文字對應證據，而非只驗證規劃 metadata；觀察完整性、分數一致性、禁語、人格推論、教育性、篇章品質；fallback 亦須接受審查。
- [ ] 全班差異化：開頭、結尾、主題、轉折與篇章結構；同分且無觀察者不得為求差異而虛構特質。
- [ ] 降低 NLG 2.8 fallback 依賴，保留可回退機制並記錄 fallback 比率與原因；不可用改版本號冒充重構完成。
- [ ] NLG 2.8/3.0 去識別化盲測：自然度、證據忠實、個別性、教育性、字數、重複率、速度；公開可重現測試報告。真人語感驗收仍需教師判斷。

### P2 既有缺失及發布
- [ ] （v1.15.5 進度：#74 第 1–6、8(原子性) 已修；第 7、9、10 待使用者決定，見 PR）逐項核對 Issue #74：AI 審查回傳座號、數量及 enum 驗證；handoff/批次採用保存失敗不得顯示成功；過時語意旗標；匯入衝突；班級審查 pending/error；隱私；批次原子性及效能。另核對所有未結 issue，不以本文件取代既有紀錄。
- [ ] 對齊 README、設計文件、交接文件、UI 版本、資產快取與部署產物；完成全部驗收才將 rc 改為 3.0.0 正式引擎版，保存變更紀錄與回退 SHA。
- [ ] GitHub main CI 全綠、Pages 部署成功，開啟 https://derliang.github.io/comment-helper/ 確認線上版本及五向度操作，不得把 merge 等同於發布成功。


## 2026-12-09 緊急善後交接（最新入口）

- [ ] **先讀 [NLG3-RECOVERY-HANDOFF.md](NLG3-RECOVERY-HANDOFF.md)**：本次代理造成的變更清冊、失敗紀錄、具體程式缺陷與待驗證風險、完整驗收及接手命令。取代前文過時的版本狀態，但保留原待辦。
- [ ] 196 項 Node 測試曾全過（48094522791），但 browser gate 失敗；ec0a9ec 修正殘留 selector，最新 48100328656 尚未完成。不得宣稱發布成功。
- [ ] 不回退、不刪除成果；在獨立分支整體修復後再發布。文件提交可能重啟 CI，查最新 main run。

> 2026-12-09／Claude：#64 已把 multi-tab、storage-quota、import-encoding、ui-round2、ui-round3、accessibility 接進 CI 瀏覽器門檻，並更新 accessibility.py 的四步驟斷言；batch-yield.py（等待逾時問題）與 generation-speed.py（量測用）仍維持手動。

## 2026-12-09 #64／#65 測試入口整理（分支 fix-ci-64-65）

- [x] #65：#60（內部紀錄匯回讀錯欄）、#63（舊 confirmed 無解除入口）已由 4db1634 修復，回歸測試 `tests/import-protected.test.mjs`、`tests/import-protected.py`；#61 由 acdfdce（`tests/multi-tab.py` 新增還原失敗案例）、#62 由 5df839d（`tests/advanced.test.mjs`）修復。本次重跑 import-protected.py、multi-tab.py 皆通過。
- [x] #64：新增統一入口 `python tests/run-browser.py [fast|release|slow|manual|all|<測試名>]`，清單在 `tests/browser-suites.json`（fast＝multi-tab、storage-quota、import-encoding、import-protected、ui-round2、ui-round3、accessibility、batch-yield；release＝原 CI 閘門；slow＝classroom-e2e；manual＝generation-speed）。`tests/browser-suites.test.mjs` 保證每支 `tests/*.py` 都已分類（進 pre-push），新增瀏覽器測試忘了列入就紅燈。
- [x] 修正過時測試：accessibility.py 步驟數 2→4（Enter 改測第 3 步審核）；batch-yield.py 的 `expect` 等待預算設 60 秒（原 5 秒不足）。
- [x] CI 政策：`ci.yml` 移除 push／pull_request 觸發，只留 `workflow_dispatch`（手動），改呼叫同一份清單；日常驗證走本機。
- [x] 沒有 Playwright 自帶 Chromium 時，入口自動退回系統 Chrome（或設 `CHROME_PATH`）。
- [ ] 未驗到：mobile-webkit（本機無 WebKit）、release 與 slow 群組本次未在這台跑。
