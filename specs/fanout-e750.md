# Fan-out: E750（由票號查出核准紀錄的 `record-of`）
base: 4d2a6521    integration branch: integ/e750
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-30。第 1 波（E750）經 `integ/e750` 合進 `main`，票是 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-30-ticket-assigned-in-the-tracker.md」，2026-12-30）。票面以 `docs/tickets/E750.md` 與該討論紀錄的 Q1–Q8、*Settled while cutting* 1–16 為準、不重開。一波一個 PR 合進 `main`。發版、合併後用聊天程式試跑（Q8）與 PR #554（E738–E748）都不在本清單。

## 派工前核對（整合者，2026-12-30）

- `main` = `origin/main` = `1236389d`（PR #558）；該 sha 的 CI run 52759185201 綠。`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；開著的 PR 只有草稿 #554。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.5.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，和前一份清單記的相同，與本票無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e749.md` 與本清單同一 commit 刪除；`conductor.mjs list` 顯示它沒有未答的問題，只有不擋流程的待決事項。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、`source` 空白（不寫 tracker）、沒有 `design`；`check-tickets` 20 個情境 0 問題。允許路徑裡既有的檔案都在；要新建的只有 `test/e750-*.test.mjs`。票引用的行號以 `77b8f04d` 為準，從那裡到 base 只多了這次切票的四個文件，程式與測試沒有變；其中 `docs/agent-map.md` 只在裁決索引多了 7 行。
- `1236389d` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check:dist` 都 exit 0。
- 票的六個指令情境（S14–S18、S20）在 `1236389d` 上各跑一次，都是 exit 1（還沒做）。

### 讀者測試

- 依據是討論紀錄的 *Trial*：在 `77b8f04d` 的複本上做出原型跑過全套。會被改動碰紅的既有測試，都是拿印出的用法行和 `test/fixtures/e466/harness.mjs` 的那一份比對；兩邊都改之後 0 失敗，既有測試檔一個都不改。整合者沒有重跑全套。
- 整合者另外搜尋：舊的用法行只出現在 `tools/conductor.ts`、它的 `dist/` 與那份 fixture；`check-doc-reads` 對全部測試 exit 0，沒有測試讀這四份文件的內容。用行號引用這些檔的現行文件只有 `docs/agent-map.md`。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e750 | E750 | feat/e750-record-of | ../agent-governance-mcp-lanes/e750 | `tools/conductor.ts`、`dist/tools/conductor.*`、`docs/bridge-contract.md`、`docs/ticket-format.md`、`docs/config.md`、`docs/agent-map.md`、`test/fixtures/e466/harness.mjs`、`test/e750-*.test.mjs`、`specs/e750-*.md`、`.current/e750/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`content/**`、其他 `tools/**`、`prompts/**`、其他 `dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：`conductor.mjs record-of --ticket <id>` 由票號查出核准紀錄與它的每張票，只查不啟動；橋接合約加一節（含 tracker 項目被指派時的規則）；票格式規定替票建立的項目的標題；設定文件一句；架構地圖的調節器一條。不做：對 `start`、`precheck`、`open` 的任何改動、只跑一張票、連 tracker、給 spec-workshop 的服務文字、合併前用聊天程式試跑。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 補充規則 §2 的共享生成物中，本票只動到 `docs/agent-map.md`，歸 e750，本波沒有別條 lane。沒有動到地圖的生成來源，`npm run agent-map` 不得改出差異；沒有動 `content/**`，compose golden 不必重生。
- lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（只寫這張票特有的事）

- **預期紅燈**：fixture 的用法行先改、程式未改時，既有測試有 7 個會紅，下列檔案各一個：`test/e466-window-state.test.mjs`、`test/e488-conductor-target.test.mjs`、`test/e490-wave-done-host.test.mjs`、`test/e699-answer.test.mjs`、`test/e704-conductor-precheck.test.mjs`、`test/e726-conductor-start.test.mjs`、`test/e736-reply.test.mjs`（檔案都不改），再加上 `test/e750-*.test.mjs` 的新測試。
- **一開始就綠的風險**：今天的 `record-of` 只印用法行、exit 2，什麼都不寫。S3、S19 只斷言「沒有寫、沒有開視窗」的話，還沒做就會綠；要連同 exit code 與輸出一起斷言。
- **地圖的引用數不變**：S18 的 `check-no-comments.mjs --cites` 比對引用次數。`tools/conductor.ts` 的新程式放在地圖引用的行之後，就不會移動引用；`docs/ticket-format.md:297-299` 的引用會移動，要改行號。調節器那一條不加行號引用。
- **票號不進 git 的參數**：討論紀錄的 *Trial* 試過，`git grep -e <id>` 在 Mac 上找不到含組合字元的票號（S11）。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e750.md, Decisions 2026-12-30)`。cut 的信件 `type: proposal`，`re:` 含 `cut` 與票號（例如 `re: cut E750`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| Q1、Q5、Q6：`record-of` 的結果、理由、讀取位置、不留下任何東西（S1–S13、S19） | e750 | ✓ |
| Q1、Q2、Q4、Q5、Q7：橋接合約的新一節與 *Who may start*（S14、S15、S20） | e750 | ✓ |
| Q3：替票建立的項目的標題（S16） | e750 | ✓ |
| 設定文件一句與架構地圖一條（S17、S18） | e750 | ✓ |
| 地圖裁決索引的 7 行 | 已成立（PR #558） | ✓ |
| Q8：合併後用聊天程式試一次 | 不是本票的完成條件；由人類在合併後做，草稿由 spec-workshop 寫 | — |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`，再 build、`npm run agent-map` 確認無差異。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e750` 自當時的 `main` 開 ← `--no-ff` e750 → 檢查、記帳 commit → `finish --shipped --base integ/e750` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e750：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 4d2a652
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e750 @ 99c8c0e）
- lane-status：primary（main ← integ/e750 @ 99c8c0e）release-cd-v6.5.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E750 由一條 lane 做完，經 `integ/e750` 合併，沒有新發現要開票。lane merge `1f21864c`；lane CI run 52775220933 與整合層 CI run 52776337364 都綠。
- lane 紀錄在 `.current/history/2026-12/e750/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查第 1 輪退回一次，第 2 輪通過。退回的原因：設 `"knowledge": "local"` 時，Markdown 檔的路徑清單超過 1 MiB 就查詢失敗；已修好，由 S24、S25 守住。
- 開工後追加的情境：S21（其他 git 呼叫拋出錯誤）、S22（`start` 收得下的各種紀錄寫法）、S23（本機知識檔下已從工作樹刪掉的紀錄）、S24（git 列檔以錯誤結束）、S25（很長的 Markdown 清單）。沒有更新基準的列。
- code-reviewer 的意見（不開票）。recommended 兩則：紀錄的 git object 從物件庫遺失時，那份紀錄會被略過，要 `git fsck` 會報損壞的物件庫才會遇到；票格式不認得的 `status` 回 `has no status`，橋接合約有寫，沒有情境守住。optional：`.current/` 底下的紀錄從哪一側讀沒有測試守住；本機知識檔下指向紀錄的 symlink 算第二份紀錄；`.md` 的過濾重複了一次。
- qa-engineer 補 S24、S25 時讀了實作程式，違反它的角色規則，自己在報告裡說明；code-reviewer 判定這兩個測試不依賴它。
### 待人類決定
- 什麼時候發版：E735、E736、E737、E749、E750 都是 `done`、還沒發版，沒有待人工驗收的票。
- 用聊天程式試一次由票號開始執行（討論紀錄 Q8）：由 spec-workshop 先寫兩份草稿（試跑 repo 的範圍、代替外部程式的 session 的步驟），再由人類試。
- PR #554（E738–E748）先放著。它在 `docs/backlog.md` 與 `docs/agent-map.md` 有衝突，再談它時要先更新。整合者的建議：談定後由 spec-workshop 處理。
- 要不要在真的 tmux 視窗上試一次 `reply`：要另外開票。先前討論紀錄的建議是，把聊天程式那一側搬到 tmux 之前先試。
- 前面的清單留下的題目還在：`docs/config.md` 的 `launchOptions` 表沒寫 `reply` 開的調節器；`list` 可能漏列一題未答的問題；發版 dry run 要不要改用只能讀的 token。整合者的建議：前兩則由下一張改到這些檔的票順手帶上。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-30 | 人類 | 核准票檔 E750、波次表（一波一張）、裁決 Q1–Q8 與 *Settled while cutting* 的 16 點 | `docs/discussions/2026-12-30-ticket-assigned-in-the-tracker.md`（`## Approval`，spec-workshop 核准），commit `f75abbf7` |
| 2026-12-30 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e749.md` | 本整合者 session |
| 2026-12-30 | 整合者 | 派工第 1 波：清單經 PR #559 合進 `main`（merge `4d2a6521`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane 一張票 | 本整合者 session |
| 2026-12-30 | 整合者 | cut 預審：E750（T-E750-01..05，S1–S20，lane commit `7b34b08f`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；不走 architect | e750 to-integrator#1 |
| 2026-12-30 | 整合者 | lane 驗證：e750 @ `c95e5231`，CI run 52775220933 綠，`fanout check` 25 檔 0 out of bounds，5 個 task 的 PASS 證據相符（第 2 輪通過，全套 5615 全過），票檔只動 lane 可以改的部分、追加情境 S21–S25；沒有新發現；recommended 與 optional 意見不開票，列在接手步驟 | e750 to-integrator#2 |
| 2026-12-30 | 整合者 | 合併第 1 波：e750 `1f21864c`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check-tickets`、`agc check` exit 0，六個指令情境 exit 0；在本 repo 實跑 `record-of --ticket E750` 指名正確的紀錄；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-30 | 整合者 | 收尾第 1 波並結案：整合層 CI run 52776337364 綠（`1f21864c`）；e750 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：5 task，hop 7，審查退回 1 次，都在上限內；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
