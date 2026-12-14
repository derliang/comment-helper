> 2026-12-09 更新：Issue #68 的五向度算法、遷移與回歸修復進度見 [ISSUE-68.md](ISSUE-68.md)。下方為先前交接原始紀錄，不代表最新發布狀態；本次不將 #71 等 NLG 品質新需求宣稱完成。

# NLG 3.0 緊急善後交接（2026-12-09 台北）

## 0. 交接結論與使用者要求

使用者要求停止本次代理的功能開發，保留所有既有成果，把未完成事項、錯誤與風險清楚寫入 main，交由另一位開發者善後。不要把六向度改五向度當成 NLG 3.0 完成；不要回退、重置、強制推送或刪除既有功能。先在現有 main 的獨立 worktree 完整審查，避免零碎提交。未取得實際驗收結果，不宣稱正式上線。

- repo: https://github.com/derliang/comment-helper
- 本次文件提交前 main: ec0a9ec93bb6f37cb193dc961048365c90b770d3
- 最後一次成功部署：1bef045d684cc42650db186f6647ba2b8d69c8f7（v1.14.2 / NLG 2.8.0），https://github.com/derliang/comment-helper/actions/runs/47434729414
- 現有 main 候選版本：v1.15.0 / NLG 3.0.0-rc.1，PR #75 已合併，merge 14f7d09403439d1e7c9ff17c01965593bb6d26e7。
- 最新已查 CI：48100328656，尚未完成。正式站 https://derliang.github.io/comment-helper/ 尚未確認新版本上線。
- 本次代理未能提供完整本機測試結果、完整 NLG 品質盲測或部署驗收，不得引用先前「已實作」回報作為驗收證據。

## 1. 實際變更清冊（與最後成功部署 SHA 比較）

| 檔案 | 狀態 | 增行 | 刪行 |
| --- | --- | ---: | ---: |
| `README.md` | modified | 1 | 1 |
| `advanced.mjs` | modified | 4 | 4 |
| `app.mjs` | modified | 25 | 23 |
| `deep-nlg.mjs` | modified | 1 | 1 |
| `docs/todo.md` | modified | 28 | 0 |
| `engine.mjs` | modified | 4 | 4 |
| `export-docs.mjs` | modified | 3 | 3 |
| `five-rating.mjs` | added | 31 | 0 |
| `handoff.mjs` | modified | 9 | 8 |
| `index.html` | modified | 1 | 1 |
| `portrait-nlg.mjs` | added | 154 | 0 |
| `scripts/build-site.sh` | modified | 1 | 1 |
| `scripts/version-assets.mjs` | modified | 1 | 1 |
| `tests/advanced.test.mjs` | modified | 1 | 1 |
| `tests/browser-smoke.py` | modified | 3 | 3 |
| `tests/class-release.py` | modified | 2 | 2 |
| `tests/classroom-e2e.py` | modified | 1 | 1 |
| `tests/export-docs.test.mjs` | modified | 2 | 2 |
| `tests/five-portrait.test.mjs` | added | 30 | 0 |
| `tests/handoff.test.mjs` | modified | 3 | 3 |
| `tests/import-protected.py` | modified | 4 | 4 |
| `tests/import-protected.test.mjs` | modified | 8 | 1 |
| `tests/ui-round2.py` | modified | 2 | 2 |
| `tests/ui-round3.py` | modified | 1 | 1 |

提交紀錄（不包含本次純文件交接提交）：

- [d6b8a24](https://github.com/derliang/comment-helper/commit/d6b8a24f9e5ab034fd32a6bd2100fe7612659ea7) feat(nlg): prototype portrait-first semester message planning
- [23b78d2](https://github.com/derliang/comment-helper/commit/23b78d256db85cb896602fd3f30b09d8d96cc664) feat(nlg): prioritize explicit observation and enforce evidence coverage
- [1c0d821](https://github.com/derliang/comment-helper/commit/1c0d821fdabb2f23509b9bdc090d071e57cb7871) feat(rating): add five-dimension migration preserving retired score
- [eb2c120](https://github.com/derliang/comment-helper/commit/eb2c120814fc26b070fba9b283d6ceafa335a16f) feat: integrate portrait generation and retire daily rating in workbench and exports
- [d7e1c67](https://github.com/derliang/comment-helper/commit/d7e1c6791bad31729ffd89adfcdd570e638e1bf8) fix: enforce five-rating boundary for generation, imports, handoff and semantic lab
- [538a98c](https://github.com/derliang/comment-helper/commit/538a98ce0bcb75659fa55473779369697a673a91) fix: complete five-axis rubric display and improve evidence review and rating-specific growth
- [94aa089](https://github.com/derliang/comment-helper/commit/94aa0892c3454d1c6ced3af8073bd8d1e29e5585) test: add exhaustive five-axis planning regression and update release fixtures
- [2fe5e34](https://github.com/derliang/comment-helper/commit/2fe5e34c41a52dbe78ae87d479c4793c53c91e47) fix(nlg): remove retired lexical axis, correct realization and evidence traceability
- [2168d87](https://github.com/derliang/comment-helper/commit/2168d876387732663c3347bb1e5f639d4e30a7bb) improve: multi-observation portrait planning, thematic diversity and review invalidation
- [6e3d6a1](https://github.com/derliang/comment-helper/commit/6e3d6a16c39446eb2788966132dbad3686d1d16a) fix(nlg): preserve critical five-axis growth evidence alongside observations
- [0dc979e](https://github.com/derliang/comment-helper/commit/0dc979e5c8fc222bf294054a0293bac1195eac2a) test: align version assertion with five-axis release
- [f02be21](https://github.com/derliang/comment-helper/commit/f02be211516fc8584c3910158bae53fc0e11884a) feat(nlg): compose multi-evidence portraits with bounded semantic variants and review metadata
- [1ce5c9a](https://github.com/derliang/comment-helper/commit/1ce5c9a81f61e44e5d7bf76d4972e6e03ae9468c) feat(nlg): independently audit five-axis evidence and candidate realization
- [ce19c6f](https://github.com/derliang/comment-helper/commit/ce19c6f7b40d6968236bed1da9513b998e49b75c) feat(nlg): rank discourse diversity and exercise synthetic classroom generation
- [14f7d09](https://github.com/derliang/comment-helper/commit/14f7d09403439d1e7c9ff17c01965593bb6d26e7) Merge NLG 3.0 candidate and five-axis assessment (not final release)
- [2be922f](https://github.com/derliang/comment-helper/commit/2be922f91e0e8a2d703ef86eb430fbf95594c9de) docs: record outstanding NLG 3.0 implementation and release gates
- [55c57a4](https://github.com/derliang/comment-helper/commit/55c57a48edfd9f01ff96713af3a3c369a01a32fb) fix(ci): align round-trip and partial-rating fixtures with five-axis schema
- [ec0a9ec](https://github.com/derliang/comment-helper/commit/ec0a9ec93bb6f37cb193dc961048365c90b770d3) fix(ci): migrate remaining browser rating selectors to five active dimensions

## 2. 已確認發布失敗原因（不是推測）

| CI run | 結果 | 確認原因 |
| --- | --- | --- |
| 48091382382 | cancelled | main 合併後又推 todo 文件，同分支 concurrency cancel-in-progress:true |
| 48091577869 | failure | 195 tests, 194 pass / 1 fail；tests/import-protected.test.mjs 第10行期望舊六分，實際首槽 null；55c57a4 修改測試並加入遷移驗證 |
| 48094522791 | failure | 196 tests 全過；靜態建置及瀏覽器依賴安裝成功；browser-smoke.py 第38行等待 data-matrix="1:0" 12秒逾時（該向度已刪）；後續瀏覽器測試及 Pages 未執行 |
| 48100328656 | in progress（交接時） | ec0a9ec 修改 browser-smoke、import-protected、ui-round2、ui-round3；尚無結果 |

各 run 可由 https://github.com/derliang/comment-helper/actions/runs/ 加編號開啟。最後一次完整 Node 測試約 674 秒。反覆提交會取消 CI；本次純文件提交亦可能取消最新 run 並重啟，需查交接提交的新 run。不要為了綠燈刪測試、跳過 browser gate 或強制部署。Node 20 action deprecation 警告不是上述失敗原因。

## 3. 必須善後的實際程式架構與風險

以下為原始碼靜態觀察及待驗證風險，不等於已重現每項 bug。

### 五向度（P0）
- `five-rating.mjs`：fiveScores/fiveComplete/fiveAverage、migrateFiveRecord/migrateFiveBackup、retireDailySlot/retireRecord/asFiveSlots。存在兩種遷移表示：真正五元素與六槽首 null。migrateFiveRecord 對已遷移六槽首 null 會把原 legacyDailyScore 覆蓋為 null；需驗證呼叫路徑與冪等性。不得丟棄歷史值、評語、人工修訂與版本記錄。
- 現行 UI 五向度：整潔習慣、禮節、班級服務、待人誠信、自律自重；各 1–5。內部仍沿用六槽 [null,...five]；engine.dims 仍六項，complete/average 對舊六槽另有相容分支。不能聲稱全系統已原生五維。集中相容邊界，所有現行算法、平均、最低分、相似度、語意 mapping、歷史風格、匯入匯出及 AI 交接均須排除退役分數。
- 逐一搜尋 dims、RUBRIC、scores、Array(6)、slice(1)、slice(-5)、索引0、除6、六向度、日常生活表現、data-score/data-matrix；區分歷史相容或具體行為觀察與現行第六個評分，不可機械全域替換。歷史資料及舊文件保留。
- `app.mjs`：工作台、矩陣鍵盤移動、批次、快速評分、語意 lab、版本復原、名單匯入、備份、歷史、評語品質標誌皆需驗證；退役首槽不得透過操作重新寫入。確認新舊 backup、trash/deletedProjects 與歷史資料互通。
- `advanced.mjs`：歷史相似度、mergeRoster、validBackup、風格模型；五元素及六槽資料須對齊，不可索引錯位。舊歷史首槽仍可能有數值，須驗證是否參與權重或相似度。
- `importers.mjs`、`export-docs.mjs`：舊六欄匯入仍可讀取；新內部 Excel 只輸出五欄（因此不能把 Excel 當完整舊分數備份）；確認學號、座號、觀察、評語、空白分數、重複匯入、匯出總平均、準則欄正確。JSON 完整備份才需保留 legacyDailyScore。
- `handoff.mjs`、`roundtrip.mjs`：交接 payload 五欄、回傳覆核與既有批次 snapshot 相容；不得因遷移造成無提示資料錯配。

### NLG 3.0 算法（P0/P1）
- `portrait-nlg.mjs` 是候選實作，不是完成的 NLG 3.0。入口 portraitGenerate / portraitAlternatives，portraitPlan 依賴舊 semesterPlan，realize 仍用固定 praise/directions/outcomes/maintain 與少數句型。pairs 僅列少數跨向度關聯；分數高低與硬編碼 priority 不是完整教育意義推導。
- 觀察分支要求全部肯定/目標，以字串串接，組合上限125、目標字數34；過多證據易全部落入 fallback，欠缺真正語意融合與壓縮、分層優先級。未知/矛盾/單次事件不能推論長期特質；保留教師核對。
- 無觀察時只取最低分或維持高分方向；多項低分、分數組合、程度語氣、優缺點比重需重新設計。學業成效是原始提示中的歷史項，不得新增第六評分。以 original-prompt.md 的尊嚴、證據、發展性與字數規則為準，核對現行五向度裁示。
- `auditPortrait` 多依賴 message metadata 與字串包含，未真正從生成文本獨立辨識無依據陳述；first/second 僅檢查分數，不驗證實際文字完整語意。fallback 直接返回 deepGenerate，未經同一審查。app 對缺 audit 採 !==false，可能仍顯示已審查；需修正判定與風險提示。
- `portraitDiversity` 只計開頭/結尾/轉折精確重用與相似度；未建立跨班級主題分布或真正觀點切換。portraitAlternatives 只是加入排除文字重跑；風格只以 styleFit 小權重加分，尚無完整個人風格決策。
- `deep-nlg.mjs` / `engine.mjs`：舊 NLG 2.8 仍是 parser、coverage 及 fallback。檢查 null 數值比較（null<=2 為 true）、dim 0 的語意觀察與等第區分、gradeGuidance/goalTone、候選 ranking、舊版計分接口。保留觀察實際內容，不因退役向度而刪除具體行為證據。
- 效能：每個候選 audit 再呼叫 semesterCoverage（會重建 semesterPlan）、validate 重複跑、歷史篇章 signature 反覆計算。應預先解析/快取不可變證據與歷史特徵，量測 46 人及長歷史，不得以刪除品質規則加速。
- metadata：chosenStrengths/Goals、quality、coverage、source、portraitEngine 的 schema 與舊引擎不同；檢查 lab、UI、匯出、審查旗標及 fallback 結果，不得顯示假成功。
- Issue #74 仍須核對：AI 回傳座號/數量/enum、保存失敗卻顯示成功、匯入衝突、班級 pending/error、批次原子性、個資、過時旗標。勿假定已全修。

## 4. 驗收規格（尚未完成）
- 全 3125 種評分組合目前主要測規劃，而非全量生成；測試 samples 與 46 人混合班目前只要求至少40/46，不是使用者正式驗收標準。完整班級應測 46/46、同分極端、混合分、短長觀察、未知與衝突、重生與長歷史；若無足夠可靠證據不得捏造，明示需人工處理並列入報告。
- 42–50 字（含標點），最佳46–50；無人格/動機推斷、無虛構觀察、無制式空話、低分語氣有程度差異。獨立檢查歷史相似度、主題/篇章多樣性、觀察覆蓋、人工修改保留。
- 同一合成資料對 NLG 2.8 與 3.0 做去版本標籤的品質盲測，記錄人評與自動指標、fallback 比率、耗時及失敗案例；不以單元測試通過冒充自然度驗收。
- 查所有 Python 測試（不只 CI 目前執行的三個）。ec0a9ec 只修四個檔案已知 selector，未完成全套驗證。accessibility.py 另有早期已知步驟列過時問題；batch-yield.py 等也要核對。不要無理由放寬斷言。
- 讀 AGENTS.md、CLAUDE.md、設計文件；不得任意改 UI。執行 node --check、node --test、bash scripts/build-site.sh、python tests/browser-smoke.py、class-release.py、mobile-webkit.py、classroom-e2e.py，以及其餘適用回歸測試。測桌面與375px手機、真實瀏覽器（只用合成資料）。
- 所有現有功能保持；一個完整 PR 附修改清冊、測試報告、版本差異及已知限制。驗收後再正式升版（不得單改 rc 字串）、合併、確認 GitHub Pages deploy 成功及實際線上版本。
- 不提交真實學生資料、金鑰、備份。備份/還原與人工評語是高風險，先建立合成 fixture 再改。

## 5. 接手命令

```sh
git fetch origin
git worktree add -b repair/nlg3-integration ../comment-helper-repair origin/main
cd ../comment-helper-repair
git status
git diff --stat 1bef045d684cc42650db186f6647ba2b8d69c8f7 HEAD
node --check app.mjs
node --test
bash scripts/build-site.sh
# 依 .github/workflows/ci.yml 安裝 Playwright 與相依套件後執行：
python tests/browser-smoke.py
python tests/class-release.py
python tests/mobile-webkit.py
python tests/classroom-e2e.py
```

先查最新 CI 失敗紀錄，再對照全量 diff 審查，集中修復，保留原有歷史，不 force push、不回退、不在 main 上反覆試錯。上述指令為接手者執行指引，本文件提交不代表已執行。
