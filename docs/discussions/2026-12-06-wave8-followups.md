# 2026-12-06 — 第 8 波後的三項待辦開票

狀態：已核准（2026-12-06）。

## 問題

`specs/fanout-merged-waves.md` 八個波次結案後，留下三項未開票的待辦（`specs/fanout-merged-waves.md:149-150`）：

- E517（`docs/backlog.md:647`）：coordinator SOP 的 Feature-Scope Gate 段仍寫「`Blocked` counts as held」（`content/coord-03-core-fallback.md:11`），但 E509 之後批次停票（`blocking_reason` 以 `stopped — ` 開頭的 Blocked）不佔租約（`gates/feature-lease.ts:60-65`）。
- E518（`docs/backlog.md:648`）：`lane-launch.mjs <manifest> --close-finished` 只讀 lane worktree 的票檔狀態（`tools/lane-launch.ts:300-311`），票在 worktree 寫著 `stopped — …` 就不關窗且不印任何字（`tools/lane-launch.ts:655-656`）。人工驗收後票只在整合分支上改成 done，視窗因此留著（第 8 波 e515，`specs/fanout-merged-waves.md:193-194`）。
- `planAfterWave` 重複執行：`wave-done` 在條件成立、沒有下一波時，`tools/conductor.ts:731` 與 `:742` 各呼叫一次，兩次之間只有 `closeFinished`（只關視窗，不 fetch、不改 manifest，`tools/conductor.ts:741`、`:1001-1008`）。來源：E515 審查的 recommended 項（`review_reports/review_T-E515-01.md:38`）。

已有的：整合分支名由 `integrationBranchOf`（`tools/fanout-handoff.ts:211`）從 manifest 基準行解析，所有 `specs/fanout-*.md` 都有此行；從 git ref 讀檔的先例在 `tools/conductor.ts:310-320`。coordinator 組合包上限 20161 ~tok、目前恰為 20161（`test/context-budget.test.mjs:670`）；coord-03 的那句只出現在 golden `test/fixtures/compose-golden/skill-coordinator-monolith.txt`，由 `test/skill-manifest.test.mjs:102-107` 逐位元比對，以 `scripts/capture-constitution-golden.mjs` 重產。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-06 | Q1 E517 的措辭與 token 上限 | `content/coord-03-core-fallback.md:11` 改為「`Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `)」；coordinator 組合包上限上調到改後實測值並記一筆歷史；重產 compose golden | — |
| R2 | 2026-12-06 | Q2 E518 的做法 | `--close-finished` 遇 worktree 票為 `stopped — …` 的 lane，再讀 manifest 所記整合分支上的同一張票；那邊每張票都不是 stopped 就照常關窗；讀不到分支或票則保留視窗（今天的行為） | — |
| R3 | 2026-12-06 | Q3 保留時印一行 | 因票停住而保留視窗的 lane 印 `kept <lane> — ticket stopped` | — |
| R4 | 2026-12-06 | Q4 `planAfterWave` 重複執行 | 第 742 行沿用第 731 行已算出的結果，不重算；行為與輸出不變；加一個測試確認此路徑只讀一次 manifest | — |
| R5 | 2026-12-06 | Q5 E518 讀哪個分支 | 先讀本機整合分支，沒有再讀 `origin/<整合分支>`，都讀不到則保留視窗 | — |
| R6 | 2026-12-06 | Q6 knowledge local 的工作區 | `.current/.config.json` 設 `"knowledge": "local"` 時，改讀主 checkout 的票檔，不讀分支 | — |
| R7 | 2026-12-06 | Q7 票號、優先級與波次 | E517、E518 沿用 backlog 票號，`planAfterWave` 一項為 E519；三張皆 P3；`docs/backlog.md` 加 E519 一行；三張同一波、互不依賴 | — |
| R8 | 2026-12-06 | Q8 E518 是否改整合者 SOP | 不改 `content/skill-integrator.md`，只改程式與測試 | — |
| R9 | 2026-12-06 | Q9 E518 關窗條件 | 整合分支上（knowledge local 時為主 checkout）該 lane 每張票都讀到 `done` 才關窗；`not started`、`stopped — …`、讀不到、manifest 沒有 `integration branch:` 行，一律保留並印 `kept` 行 | R2（判斷條件）；R6 照同一條件 |
| R10 | 2026-12-06 | Q10 E519 的目標 | `planAfterWave` 在此路徑只算一次，manifest 讀取由 3 次降為 2 次（`manifestIn` 一次、plan 一次），不把 `manifestIn` 的內容傳進 plan | R4（「只讀一次 manifest」一句） |

R1–R10 人類全數照建議作答，未改任何一題。Q4 的例子原寫「現在跑兩次 `git cat-file`」，實為三次（`tools/conductor.ts:694` 的 `manifestIn` 先讀一次），已向人類更正並由 Q10 重裁。人類於 2026-12-06 確認 R1–R10 是自己的決定。

## 審票

| date | mode | challenges | how closed |
|---|---|---|---|
| 2026-12-06 | ticket-reviewer 子代理，第 1 輪 | 2 阻擋、6 建議 | 阻擋 B1（R2「不是 stopped」會把合併前讀到 `not started` 的票當成可關窗）、B2（R4「只讀一次 manifest」與 `manifestIn` 先讀一次矛盾）交人類裁定為 R9、R10；建議 A1–A6 照改（E519 加全部跳過情境與明確輸出、E518 寫明以 `id` 找票與已知落差、E517 標題與斷言兩處、fenced block、backlog 檔數欄） |
| 2026-12-06 | ticket-reviewer 子代理，第 2 輪（末輪） | 0 阻擋、3 建議 | 回覆 `close`；建議照改：E519 S3 的 `ls-tree` 計數限定 `.current/history/` 本身、本紀錄「票」一節情境數、情境依編號排列 |

## 票

- `docs/tickets/E517.md` — coordinator SOP 的 Feature-Scope Gate 段寫出批次停票例外（S1–S3，自動測試與指令）。
- `docs/tickets/E518.md` — `--close-finished` 在整合分支上票已 done 時關掉停票 lane 的視窗，保留時印一行（S1–S8，自動測試與指令）。
- `docs/tickets/E519.md` — `wave-done` 沒有下一波時只算一次 `planAfterWave`（S1–S3，自動測試與指令）。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E517 | — |
| 1 | E518 | — |
| 1 | E519 | — |

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-06 | human | 票 E517（S1–S3）、E518（S1–S8）、E519（S1–S3），裁定 R1–R10，波次表（第 1 波 E517、E518、E519，互不依賴） | 本紀錄；`docs/tickets/E517.md`、`docs/tickets/E518.md`、`docs/tickets/E519.md` |
