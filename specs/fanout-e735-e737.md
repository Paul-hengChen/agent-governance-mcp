# Fan-out: E735、E736、E737（從聊天程式回答一次執行的問題）
base: 67489c23    integration branch: integ/e735-e737
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-29。第 1 波（E735、E736、E737）經 `integ/e735-e737` 合進 `main`，三張票都是 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-29-answers-in-the-chat-program.md」，2026-12-29）。票面以 `docs/tickets/E735.md`、`E736.md`、`E737.md` 與該討論紀錄的 B1、Q1–Q8、*Settled while cutting* 1–27 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-29）

- `main` = `origin/main` = `37af436f`（PR #551），該 sha 的 CI run 52509324625 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.5.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，和前一份清單記的相同，與本批無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e734.md` 與本清單同一 commit 刪除。
- 票檔：三張的 `status` 都是 `not started`、`needs device or person` 是 `no`、沒有 `source`（不寫 tracker）、沒有 `design`；`check-tickets` 3 檔 36 個情境 0 問題。允許路徑裡既有的檔案都在；要新建的只有 `test/e735-*.test.mjs`、`test/e736-*.test.mjs`、`test/e737-*.test.mjs`。
- `37af436f` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`check:dist` 都 exit 0。
- 票的指令情境在 `37af436f` 上各跑一次：E735 S7 是 exit 0（地圖的引用現在正確，改完要維持），其餘十個（E735 S5、S6；E736 S15–S19；E737 S6–S8）都是 exit 1（還沒做）。

### 讀者測試

- 依據是討論紀錄 *The whole suite with a prototype*：在 `de414745` 的複本上跑過三次全套。整行比對而會紅的既有測試只有 `test/e723-conductor-events.test.mjs` 的 S3、S4、S8、S9（在 E735 的允許路徑內）；比對 usage 行的六個測試（`test/e466-window-state`、`test/e488-conductor-target`、`test/e490-wave-done-host`、`test/e699-answer`、`test/e704-conductor-precheck`、`test/e726-conductor-start`）都從 `test/fixtures/e466/harness.mjs` 的那一份讀（在 E736 的允許路徑內），那六個檔案不改。整合者沒有重跑全套。
- 整合者另外搜尋：沒有測試的檔名搜尋命中 `docs/bridge-contract.md`；提到 `docs/unattended-mode.md`、`docs/config.md`、`docs/architecture.md` 的測試，命中的行比對的是別的文字；用行號引用本批改動檔的現行文件只有 `docs/agent-map.md`（三張票都處理）與 `docs/backlog.md` 的列（紀錄，不改）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e735 | E735、E736、E737 | feat/e735-answers-from-outside | ../agent-governance-mcp-lanes/e735 | `tools/config.ts`、`tools/conductor.ts`、`tools/conductor-events.ts`、`tools/unattended.ts`、`dist/tools/config.*`、`dist/tools/conductor.*`、`dist/tools/conductor-events.*`、`dist/tools/unattended.*`、`docs/bridge-contract.md`、`docs/unattended-mode.md`、`docs/config.md`、`docs/architecture.md`、`docs/agent-map.md`、`test/e723-conductor-events.test.mjs`、`test/fixtures/e466/harness.mjs`、`test/e735-*.test.mjs`、`test/e736-*.test.mjs`、`test/e737-*.test.mjs`、`specs/e735-*.md`、`.current/e735/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`content/**`、其他 `tools/**`、`index.ts`、其他 `dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：依序做三張票，每張票只動自己票檔的允許路徑。E735——事件檔的 `question`、`list` 行多出清單、票或題目、裁決與待驗收的欄位，無人值守文件加信件主旨的規則；E736——`conductor.mjs reply` 與設定鍵 `conductorAnswers`；E737——最後一波之後，存下的回覆告訴調節器或開一個新的。不做：聊天程式那一側、人類自己的文字、`content/**` 的服務文字、`answer`／`list`／`cap` 的行為、tracker 指派的票、Teams。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 三張票併一條 lane：核准的波次表就是這樣排（E735 → E736 → E737），三張都改 `tools/conductor.ts`、`tools/conductor-events.ts`、`tools/unattended.ts`、`docs/bridge-contract.md`、`docs/unattended-mode.md`、`docs/agent-map.md`，同一波只能有一條 lane 擁有。擁有欄 = 三張票 allowed paths 的聯集加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- 補充規則 §2 的共享生成物：只有 `docs/agent-map.md`，歸 e735，本波沒有別條 lane。沒有動到生成來源，`npm run agent-map` 不得改出差異。

### 交給 lane 的 PM（只寫這批票特有的事）

- **spec 命名**：lane bookkeeping 只認 `specs/e735-*.md`，所以 E736、E737 的 spec 寫成 `specs/e735-e736-*.md`、`specs/e735-e737-*.md`。
- **不對真的回覆庫試跑**：`conductor.mjs` 讀寫的是 primary checkout，在 lane 的 worktree 裡跑也一樣，而本 repo 的 `conductorAnswers` 與 `conductorEvents` 都是 `true`。所以 `reply`、`answer`、`check`、`list` 只在測試的 fixture repo 或另建的 scratch git repo 裡跑，不在這個 worktree 或 primary 裡跑：會存進這次執行的回覆庫、寫進它的事件檔，E737 之後還會對真的視窗打字。
- **地圖的引用數不變**：E735 S7、E736 S19、E737 S8 的 `check-no-comments.mjs --cites` 以 lane 的 base 比對，本批改過的檔案在 `docs/agent-map.md` 被 `檔案:行號` 引用的次數一變就 exit 1。引用只改行號；新加的句子提到這些檔案時不帶行號。
- **預期紅燈**：E735 是 `test/e723-conductor-events.test.mjs` 的 S3、S4、S8、S9（標題不改，E723 點名它們）；E736 是上面列的六個 usage 行測試，從 fixture 改好到程式改好為止，六個檔案都不改。
- **approval 留空（manifest tier）**：每張票的 cut 各自經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e735-e737.md, Decisions 2026-12-29)`。cut 的信件 `type: proposal`，`re:` 含 `cut` 與票號（例如 `re: cut E735`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| Q6 第 1、2 部分：主旨帶清單與票或題目，事件檔的欄位（E735 的 S1–S7） | e735 | ✓ |
| Q1、Q3、Q6 第 3、4 部分：`reply` 的五種選擇、存法與拒絕（E736 的 S1、S2、S5–S7、S9–S14、S20、S21） | e735 | ✓ |
| Q4、Q5：只在無人值守模式且 `conductorAnswers` 開啟時接受（E736 的 S8、S15） | e735 | ✓ |
| Q2、Q8：算人類的回答，清單只標外部程式，標籤只在不追蹤的檔案（E736 的 S3、S4、S16–S18） | e735 | ✓ |
| Q7：最後一波之後告訴或開啟調節器（E737 的 S1–S8） | e735 | ✓ |
| 架構文件與地圖（E735 S7、E736 S19、E737 S8） | e735 | ✓ |
| 本 repo 的設定 `conductorAnswers: true`（Q5、第 23 點） | 已成立（PR #551） | ✓ |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`，再 build、`npm run agent-map` 確認無差異。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e735-e737` 自當時的 `main` 開 ← `--no-ff` e735 → 檢查、記帳 commit → `finish --shipped --base integ/e735-e737` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e735：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 67489c2
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e735-e737 @ 2b52a08）
- lane-status：primary（main ← integ/e735-e737 @ 2b52a08）release-cd-v6.5.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E735、E736、E737 由一條 lane 依序做完，經 `integ/e735-e737` 合併，沒有新發現要開票。lane merge `848c81ae`；lane CI run 52531724218 與整合層 CI run 52532767939 都綠。
- lane 紀錄在 `.current/history/2026-12/e735/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 三張票都在審查第 1 輪通過。開工後追加的情境：E735 S8、S9，E736 S22，E737 S9、S10。沒有更新基準的列。
- 做的角色自己決定的事寫在票檔的 `## Decisions made during the work`：通知整合者的信寄不出去時 `reply` 仍是 exit 0，加一行 stderr；兩個 `reply` 同時對活著的調節器視窗打字時，兩段文字可能接成一行，接受。
- code-reviewer 的意見（不開票）：一則 recommended——`docs/config.md` 的 `launchOptions` 表，conductor 那一列沒寫 `reply` 開的調節器（同一節的內文有寫）；四則 optional——信件時間寫了該月沒有的日子時，會讀成後面的日期（本來就這樣）；`list` 會拿掉一題主題是 `reply #<n>` 的未答問題，只要較晚的人類回覆內文提到同一個 `reply #<n>`；合約文件說 `run-ended` 之後還可能有事件時，只舉了一種結束方式；`reply` 開失敗的視窗關不掉時，不另外說明它還開著。
- lane 裡有一次用帶變數路徑的 `rm -r` 刪自己的暫存目錄，違反憲法 §6；據回報沒有刪到別的東西，後面的 session 已提醒。
- 調節器與整合者的新規則寫在 `docs/unattended-mode.md`，合併後開的 session 才會讀到；`conductor.mjs` 的新指令合併後就生效。
### 待人類決定
- 什麼時候發版：E735、E736、E737 都是 `done`、還沒發版，沒有待人工驗收的票。
- E737 只用測試的視窗替身驗過，沒有在真的 iTerm2 或 tmux 上試過。整合者的建議：接上聊天程式之前，先在一個拋棄式的 repo 對真的視窗試一次 `reply`。
- 上面兩則意見要不要處理：`docs/config.md` 表格那一句，和 `list` 可能漏列一題未答的問題。整合者的建議：下一次改這兩個檔的票順手帶上，不單獨開票。
- 前面的清單留下的題目還在：issue #535、#537、#539 要不要結案；發版 dry run 要不要改用只能讀的 token；`docs/drafts/release-rehearsal-6.4.0` 要不要刪。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-29 | 人類 | 核准票檔 E735、E736、E737、波次表（第 1 波三張，一條 lane 依序做）、裁決 Q1–Q8 與 *Settled while cutting* 的 27 點 | `docs/discussions/2026-12-29-answers-in-the-chat-program.md`（`## Approval`，spec-workshop 核准），commit `97d1388f` |
| 2026-12-29 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 2 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e734.md` | 本整合者 session |
| 2026-12-29 | 整合者 | 派工第 1 波：清單經 PR #552 合進 `main`（merge `67489c23`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane，三張票一張一個 session | 本整合者 session |
| 2026-12-29 | 整合者 | cut 預審：E735（T-E735-01..07，S1–S7，lane 尚未 commit）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；走 architect | e735 to-integrator#1、#2（架構沒有 Open Questions，`close`） |
| 2026-12-29 | 整合者 | cut 預審：E736（T-E736-01..12，S1–S21，lane 尚未 commit）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；走 architect；E735 已 `done`（lane commit `42ee747c`），整條 lane 做完再驗 | e735 to-integrator#3、#4、#5（架構沒有 Open Questions，`close`；請 lane 為「信寄不出去」追加一個情境） |
| 2026-12-29 | 整合者 | cut 預審：E737（T-E737-01..07，S1–S8，lane commit `c0bf9420`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；走 architect；E736 已 `done`（lane commit `1eb1756d`，第 1 輪通過，追加 S22：通知整合者的信寄不出去時回覆照存、exit 0） | e735 to-integrator#6、#7、#8（架構沒有 Open Questions，追加 S9、S10，`close`） |
| 2026-12-29 | 整合者 | lane 驗證：e735 @ `bd5e8008`，CI run 52531724218 綠，`fanout check` 79 檔 0 out of bounds，26 個 task 的 PASS 證據相符（三張票都在第 1 輪通過，全套依序 5565、5582、5589 全過），票檔只動 lane 可以改的部分、追加情境 E735 S8、S9，E736 S22，E737 S9、S10；十一個指令情境 exit 0，沒有新發現；一則 recommended、四則 optional 意見不開票，列在接手步驟 | e735 to-integrator#9 |
| 2026-12-29 | 整合者 | 合併第 1 波：e735 `848c81ae`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`agc check` exit 0，十一個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-29 | 整合者 | 收尾第 1 波並結案：整合層 CI run 52532767939 綠（e5d7401b）；e735 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：26 task，三張票的 hop 都是 5，審查退回 0 次，都在上限內；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
