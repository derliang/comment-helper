# Issue #68：五向度算法與相容性修復

日期：2026-12-09（台北）。來源：使用者直接指派 B 軌，已明確授權 main 整合與正式發布。原始基準 `e7dad29b7b8cf07440f40766ebd75fe0de2e23cc`。風險：高（評分及舊資料相容）；不處理真實學生資料。

## 範圍與決定

現行向度為整潔習慣、禮節、班級服務、待人誠信、自律自重，各 1–5 分。總平均以五項等權計算，任一現行項缺分即未完成。已移除分數不能改變最低分、肯定、發展方向、相似度、歷史風格排序或評語內容。

保留既有內部槽位 1..5，槽位 0 固定 null；真正五元素輸入由 `five-rating.mjs` 統一轉換。這是為保護舊語意規則、DOM／鍵盤索引、版本與交接證據，不是保留第六評分。持久化有 `ratingSchema:2` 和固定 `ratingDimensionIds`；不改寫原 Prompt、歷史文件或評語正文。

## 全程式檢查與修改

| 路徑 | 修正與驗證重點 |
| --- | --- |
| `five-rating.mjs` | 五向度唯一驗證／平均／轉換；遷移冪等、舊值另存、現役／學生回收／班級回收／歷史全部涵蓋；格式不完整的歷史評分保留原樣並排除配對權重 |
| `engine.mjs` | complete、average、draft、觀察及語意試驗全走五向度；退休具體秩序觀察轉自律；舊限定等第規則停用以免擴大適用範圍；名單解析保留封存值 |
| `deep-nlg.mjs` | 證據、事件規劃、學期規劃及備援入口正規化；空值不作低分；現行詞庫統計排除退休向度 |
| `portrait-nlg.mjs` | 候選審查重用已解析證據，避免每個候選重建計畫；備援也明確提供 audit，未知／衝突／缺漏須教師核對 |
| `advanced.mjs` | 歷史風格距離對齊五元素／六槽；名單合併正規化並保留封存值和待核對旗標；備份檢查未來 schema 及班級回收資料 |
| `importers.mjs` | 六欄／五欄以欄名對應；跨工作表、Word、名單合併與歷史去重保留封存分數；舊評語一致標示人工稿及待核對 |
| `export-docs.mjs` | 內部 Excel、全班平均均從共用五項提取函式取得分數；正式 Excel／Word 維持原有欄位及不含內部分數 |
| `handoff.mjs`、`roundtrip.mjs` | 交接只送五項、共用 schema／ID；回傳維持原證據快照保護，舊批次證據改變會拒絕，需重新下載交接檔 |
| `app.mjs`、`index.html` | 五列／25 個按鈕、5 個進度點、矩陣鍵盤跨列、清除／基準／復原、儲存及備份路徑；未執行 audit 不標示已審查；移除退休語意規則選項 |

## 獨立審查與處理

依共用 WORKFLOW 用全新上下文子代理唯讀審查，僅提供原目標與 diff；不是使用者指定的驗收員，也不冒稱獨立產品驗收。重要發現：歷史畸形評分可能中斷啟動、合併匯入遺失舊評語旗標、舊限定等第規則變成不限等第。三項均已修正並加入 `tests/issue-68.test.mjs`；後續兩個匯入邊界於第三輪限縮複驗 3/3 通過，無剩餘重要問題。空規則容錯、README 現行說明及交接常數重複也已處理。

## 驗證記錄

- 3125 種五向度組合全部實際生成，字數 42–50、硬性檢查與 audit 通過；另做 9375 次舊首欄 1／5／null 的生成等價比對，全部相同，3125 組均走 portrait 路徑。
- 新增整合測試含：五／六欄匯入、五種最弱向度、缺分、歷史風格配對、人工原稿保留、歷史／兩類回收區、連續遷移、限定等第舊規則、畸形歷史與多路徑合併。
- 原先固定輸出若含退休向度，重新建立五向度基準；保留精確文字、歷史去重及效能計數斷言。原 15625 種六向度草稿測試改為全 3125 種五向度 × 四種觀察，退休首欄不變性另由整合測試涵蓋；未刪除品質檢查。
- 46 人 portrait 門檻由至少 40 人提升為 46/46。
- 本機 `browser-smoke.py` 已通過；`class-release.py` 已通過，包含實際檔案、備份、手機畫面與 46 人生成。
- 本機 WebKit：BLOCKED。Windows 應用程式控制原則拒載 `ngtcp2_crypto_quictls.dll`；未變更安全原則。Linux PR CI 的 WebKit 與全套發布門檻必須成功才整合。
- [PR #76 完整 CI](https://github.com/derliang/comment-helper/actions/runs/48227527286)：**207/207 Node，0 fail、0 skipped**；語法、建置、Chromium、WebKit、46 人桌機 Chromium／手機 WebKit 全通過。
- 本機既有 pre-push：181/181；另 `tests/engine.test.mjs` + advanced 共 37/37（其中 advanced 11 項重疊，不加總為新測試數）。版本檢查 16/16。
- 最終 v1.15.1 本機建置兩個 vendor SHA-256 通過；browser-smoke、five-rating-browser、import-protected、ui-round2、ui-round3、multi-tab、storage-quota、import-encoding 共八支瀏覽器測試 exit 0；46 人桌機及手機 Chromium 另通過。
- [正式 main 測試與 Pages 部署](https://github.com/derliang/comment-helper/actions/runs/48228637487) 成功後，實際開啟正式站核對版本、五項平均與缺分判定、25 個評分按鈕、退休值另存、儲存與 375px 無橫向溢出；無 page error。測試限全新瀏覽器 context 與合成資料，未操作使用者真實名單。

## 保留限制與其他議題

#71 的 NLG 品質與語感、#70 重新生成多樣性、#74 其他回傳／儲存交易／個資問題不在本次修復完成聲稱內。多項矛盾或過長觀察仍可能交由備援並要求教師核對，不能以 42–50 字保證涵蓋任意多觀察。真實教師語感與實體 iPhone 未測。原 PR #67 的 #61／#62 修復仍由其分支處理；本次只處理五向度遷移所需的班級回收結構防護。

## 發布與回復

main push 會正式上線，依 `.github/workflows/ci.yml`：Node → 建置 → Chromium／WebKit／46 人 E2E → Pages。使用者本次已授權發布；測試失敗不得跳過。工作分支 `codex/issue-68-five-dimensions`；[PR #76](https://github.com/derliang/comment-helper/pull/76) 已合併。

| 狀態 | 證據 |
| --- | --- |
| 本機修復 commit | `08c652e`（修復提交縮寫） |
| 升版／分支遠端 SHA | `6ad9b62401a5b688986758d82454ea9d9958da97` |
| 功能整合 main SHA | `eee1aff84f6db3eadce02cd9f3c3ecf40bb714ea`，遠端祖先檢查通過，本機主目錄已 ff-only 同步 |
| 部署 | GitHub Pages，v1.15.1；run `48228637487` test/deploy success |
| 正式站 | https://derliang.github.io/comment-helper/ |
| Release | https://github.com/derliang/comment-helper/releases/tag/v1.15.1 |
| 程式自驗與審查 | Codex B 軌整合；獨立 code review 三輪通過；未由使用者指定驗收員，沒有宣稱獨立產品驗收 |

本文件的後續收尾提交只更新發布證據，沒有更動已發布程式。

回復程式需透過新的 revert PR，不能 force push。評分資料保留舊首欄於 JSON；回復舊程式不代表自動還原資料形狀，教師應保留升級前 JSON，不擅自修改正式資料。

正式站實測時間（UTC）：`2026-12-09T04:35:53.678460+00:00`；實際 module asset：`app.mjs?v=0f58d9ed2f26fc5e`。本次無遺留阻擋；其餘已知限制沿各自 Issue，不混為 #68 完成內容。

Issue #68 已於 `2026-12-09T04:36:42Z` 關閉；已附修復摘要、Release、SHA 與部署證據：[結案留言](https://github.com/derliang/comment-helper/issues/68#issuecomment-7540494295)。
