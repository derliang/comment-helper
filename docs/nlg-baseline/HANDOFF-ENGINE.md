# 引擎線（包二）交接

寫給在別台電腦接手、沒看過之前對話的人。更新日：2026-12-12（台北）。

## 進度

| 步驟 | 內容 | 狀態 |
| --- | --- | --- |
| 1 | 五向度一致性稽核、評測腳本與基準 | 已併入 main（PR #94） |
| 2 | 效能 A＋C，評語逐字不變 | 已併入 main（PR #98） |
| 3 | 星等比重（批 1） | 已併入 main（PR #102），使用者抽審通過 |
| 4 | 措辭池擴充（批 3） | 施工完成（PR 待審）；紀錄在 `docs/design/COMMENT-STRUCTURE.md`〈17〉、樣本 `samples-step4.md` |
| 批 4 | 觀察辨識擴充（合成語料） | 施工完成（PR 待審）；紀錄在 `docs/design/COMMENT-STRUCTURE.md`〈18〉、數字 `after-batch4.md` 與 `corpus/` |
| 2b | 舊引擎選擇迴圈剪枝 | 未開始，建議不做（理由見下） |

每一步一個 PR，併入後才做下一步。批 2 個性開頭句：詞清單與設計稿使用者已確認，等介面第 2 批併入後由調度員通知開工。

## 使用者裁示（不要重問）

- 評語一律以五向度評分：整潔習慣、禮節、班級服務、待人誠信、自律自重。「日常生活」已退役，不得計分，也不得出現評價它的說法。
- 全部同分時的改進順序：自律自重 → 整潔習慣 → 禮節 → 班級服務 → 待人誠信。
- 單一評語最多 4 個分句；放不下的觀察標「請老師核對」。
- 個性詞清單與語料沒到之前，不得自己編詞寫進程式。

## 步驟 3 做了什麼

規則與待抽審的措辭在 `docs/design/COMMENT-STRUCTURE.md`〈16〉；前後對照樣本 24 組在 `samples-step3.md`；數字在 `after-step3.md`。

程式都在 `portrait-nlg.mjs`（線上路徑，`app.mjs` 以 `deepGenerate` 的名字匯入它）：

- `portraitPlan()`：決定寫哪些向度、各幾個分句，回傳 `messages`。
- `realize()`：把一個 message 組成句子。措辭組合很多，只依評分與觀察算出的固定順序取一部分，所以同樣輸入會得到同樣結果。
- `portraitGenerate()`：挑分數最高的一句；全部不合格才退回 `deep-nlg.mjs` 的舊引擎。評測與 1500 組隨機觀察的壓力測試裡，目前沒有任何一筆退回。
- 措辭表在檔案開頭：`praise`、`directions`、`lowDirections`、`outcomes`、`maintain`、`lowPraise`、`attitudePraise`。

## 步驟 4 的起點

規格：`docs/design/NLG3-PLAN.md`〈3〉批 3。做法是擴充上面那幾張措辭表與 `leads`、`seconds`、`fillers`，不必改規劃邏輯。

依 `after-step3.md`，缺口在「全班同分」這種情況（E1 層，46 人全 3 分）：

- 相異開頭只有 15 種、相異結尾 17 種，是各班情境裡最少的。
- 步驟 3 為了不讓 E1 的相似度退步，已先補了自律與整潔的 3 分期許、收尾。禮節、班級服務、待人誠信還是每格 3 句。
- 3 分的肯定每格 4 句，1～2 分的期許每格 3 句，2 分的「願意…」每格 2 句。

驗收：E 班的相異句型數、最高頻收尾占比、相似 >0.6 的比例都優於 `after-step3`；語病 0；另附至少 12 組前後樣本給使用者抽審。

## 步驟 2b（建議不做）

原本要解決「全 4 分＋常遲到」在瀏覽器要 2.1 秒。慢的是舊引擎；步驟 3 之後這種輸入已由 `portrait-nlg.mjs` 直接處理，不再走舊引擎。做不做由使用者決定。

## 評測腳本

```sh
node scripts/nlg-eval.mjs --seed 20261211 --label after-step4
```

- 輸出 `docs/nlg-baseline/<label>.json` 與 `.md`。種子固定用 `20261211`，才能和前幾步比。
- `--layers A,B`：只跑部分層。`--out <資料夾>`：換輸出位置。
- `--dump <檔.jsonl>`：逐筆輸出評語，供前後比對。
- 層：A 同分 5 組、B 各星等 40 組、C 全部 3125 組、D 有觀察 60 組、E1 同分整班、E2 混合班、E3 有歷史評語的混合班。
- 內容雜湊不含耗時：同種子重跑應相同，評語一改就會變。
- 前後對照：用 `git show origin/main:<檔>` 把 main 的根目錄 `.mjs` 複製到暫存資料夾，兩邊各 import `portraitGenerate` 生成同一批評分。

## 基準檔（都在 `docs/nlg-baseline/`）

`baseline-c9fe2fd.*`（步驟 1 前）→ `after-step1.*` → `after-step2.*` → `after-step3.*`。步驟 4 要和 `after-step3.*` 比。

## 已知坑

- **計時受電腦負載影響很大**：同時跑別的測試時可慢 5 到 10 倍。比速度前先確認電腦閒置，不要只看一次的數字。
- **pre-push 會跑完整測試**，約 5 到 10 分鐘，push 要放背景、不設時限，不要用 `--no-verify`。
- **改了程式要先 `bash scripts/build-site.sh`**，瀏覽器測試讀的是 `site/`，不是原始檔。瀏覽器測試執行中不要重建。
- **`tests/batch-yield.py`** 只檢查整批生成「開始後 250 毫秒到結束前 250 毫秒」之間畫面有沒有喘息。生成變快後 3 位學生不夠久，步驟 3 改成用更多學生；再變快時同樣要加人數，不要放寬斷言。
- **`mobile-webkit`** 需要 WebKit，筆電沒有，沒跑過。
- **rebase 或 merge 會因沒有 git 身分而停住**：帶 `-c user.name=… -c user.email=noreply@anthropic.com`，名稱依全域規則的裝置簡稱。
- 「上學期常遲到，這學期已改善」被當成現在常遲到的舊問題，已在步驟 4 修掉（`COMMENT-STRUCTURE.md`〈17〉）。
- 兩個以上都需要提醒句的觀察（例如「服儀不整；常說謊」）放不進 4 個分句：第二項只寫期許方向，並標「請老師核對」。這是裁示的結果，不是漏寫。

## 測試指令

```sh
node --check app.mjs
node --test
bash scripts/build-site.sh
python tests/run-browser.py --keep-going fast browser-smoke five-rating-browser return-selection regenerate-variety class-release generation-speed
```
