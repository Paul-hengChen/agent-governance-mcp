# Fan-out: E734（核准 cut 之前的兩個檢查）
base: 5e3339a8    integration branch: integ/e734
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-29。第 1 波（E734）經 `integ/e734` 合進 `main`，票是 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-28-checks-before-the-approval-of-a-cut.md」，2026-12-29）。票面以 `docs/tickets/E734.md` 與該討論紀錄的 Q1–Q3、*Settled while cutting* 1–12 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-29）

- `main` = `origin/main` = `cb4eabcb`（PR #546），該 sha 的 CI run 52449596041 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.4.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，和前一份清單記的相同，與本批無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e731-e733.md` 與本清單同一 commit 刪除。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、沒有 `source`（不寫 tracker）；`check-tickets` 1 檔 10 個情境 0 問題。允許路徑裡既有的檔案都在；要新建的只有 `test/e734-*.test.mjs`。
- `cb4eabcb` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`check:dist` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *The whole change* 與 *After the approval*：整個改動在 `331dbe09` 的複本上做過一次，全套 5,553 個測試 0 失敗；會因文字改動而紅的既有測試是 `test/context-budget.test.mjs`、`test/e481-ticket-reviewer.test.mjs`（都在允許路徑內），以及 `test/e516-spec-workshop-git-grant.test.mjs`、`test/e719-context-budget.test.mjs`（檔案不改，文字與上限都更新後自己變綠）。整合者沒有重跑全套。
- 整合者另外搜尋：用行號引用 `docs/ticket-format.md` 的現行文件只有 `docs/agent-map.md:117`，三處之中只有 `278-280` 在插入點之後，票的第 4 部分已處理；沒有現行文件用行號引用 `tools/ticket-file.ts`；`content/skill-spec-workshop.md` 的改動留在第 22 行同一行，地圖引用的其他行號不動。
- 票的指令情境 S6、S7、S9、S10 在 `cb4eabcb` 上各跑一次，都是 exit 1（還沒做）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e734 | E734 | feat/e734-checks-before-approval | ../agent-governance-mcp-lanes/e734 | `tools/ticket-file.ts`、`dist/tools/ticket-file.*`、`docs/ticket-format.md`、`content/skill-spec-workshop.md`、`docs/agent-map.md`、`test/context-budget.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e734-*.test.mjs`、`specs/e734-*.md`、`.current/e734/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、其他 `content/**`、其他 `tools/**`、`index.ts`、其他 `dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E734——`check-tickets` 回報「用測試驗證卻要讀文件」的情境，票檔格式加一節與一段，spec-workshop 第 5 步加票審前的搜尋，架構地圖四行（情境以 `docs/tickets/E734.md` 為準）。不做：ticket-reviewer 的第九項檢查、pm 與 qa-engineer 補情境的做法、無人值守模式裡代理裁決寫的票、改寫已完成的票。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- 補充規則 §2 的共享生成物：`content/skill-spec-workshop.md`、`test/context-budget.test.mjs`、`docs/agent-map.md` 都歸 e734，本波沒有別條 lane。地圖只改手寫的四行；沒有動到生成來源，`npm run agent-map` 不得改出差異。

### 交給 lane 的 PM（只寫這張票特有的事）

- 票裡四個反引號圍起的三段文字用複製的，不重打：S6、S7 逐字比對。
- `test/e516-spec-workshop-git-grant.test.mjs` 的 S5 與 `test/e719-context-budget.test.mjs` 的 S12 從測試 commit 起會紅，到文字改好為止：列進預期紅燈清單，兩個檔案都不改。
- `test/e481-ticket-reviewer.test.mjs` 那個測試的標題不改（已完成的票點名它）。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e734.md, Decisions 2026-12-29)`。cut 的信件 `type: proposal`，`re:` 含 `cut`（例如 `re: cut e734`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| Q1：檢查器在核准前回報用測試驗證卻要讀文件的情境（`docs/tickets/E734.md` 的 S1–S6） | e734 | ✓ |
| Q3：每個已決定的情況都有情境，票審前由新的 subagent 逐句找（E734 的 S7–S9） | e734 | ✓ |
| 架構地圖寫到這個搜尋（E734 的 S10） | e734 | ✓ |
| Q2：討論紀錄在 E731–E733 合併後才進 repo | 已成立（PR #546） | ✓ |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`，再 build、`npm run agent-map` 確認無差異。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e734` 自當時的 `main` 開 ← `--no-ff` e734 → 檢查、記帳 commit → `finish --shipped --base integ/e734` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e734：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 5e3339a
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e734 @ 9fe53a5）
- lane-status：primary（main ← integ/e734 @ 9fe53a5）release-cd-v6.4.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E734 一條 lane 經 `integ/e734` 合併，沒有新發現要開票。lane merge `5576e456`；lane CI run 52456183981 與整合層 CI run 52457065942 都綠。
- lane 紀錄在 `.current/history/2026-12/e734/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查第 1 輪通過，沒有追加情境，沒有更新基準的列。
- 做的角色自己決定的事：同一張票有多條問題行時的先後順序，票沒有規定，S1、S3 的測試排序後比對。
- code-reviewer 的意見（不開票）：一則 recommended——role guide 的地圖引用檢查（`check-no-comments.mjs --cites`）對改過的檔案不接受多一處引用，這次因為票的文字多引用 `content/skill-spec-workshop.md` 一次而 exit 1，引用的行號已另外核對；一則 optional——檢查器不認帶 `#` 錨點、粗體或單獨放在方括號裡的文件路徑，現有的票沒有這些寫法。
- 新的 spec-workshop 文字要重啟 MCP server 才會送到新的 session；`check-tickets` 的新檢查合併後就生效。
### 待人類決定
- 什麼時候發版：E731、E732、E733、E734 都是 `done`、還沒發版，沒有待人工驗收的票。
- issue #537（E734）要不要結案：討論紀錄寫明本批不寫 tracker，issue 還開著。
- 前一份清單留下的題目還在：issue #535、#539 要不要結案；發版 dry run 要不要改用只能讀的 token；`docs/drafts/release-rehearsal-6.4.0` 要不要刪。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-29 | 人類 | 核准票檔 E734、波次表（第 1 波一張，沒有相依）、裁決 Q1–Q3 與 *Settled while cutting* 的 12 點 | `docs/discussions/2026-12-28-checks-before-the-approval-of-a-cut.md`（`## Approval`，spec-workshop 核准），commit `5b271212` |
| 2026-12-29 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e731-e733.md` | 本整合者 session |
| 2026-12-29 | 整合者 | 派工第 1 波：清單經 PR #547 合進 `main`（merge `5e3339a8`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane | 本整合者 session |
| 2026-12-29 | 整合者 | cut 預審：e734（T-E734-01..05，S1–S10，lane commit `b3beff9a`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；略過 architect | e734 to-integrator#1 |
| 2026-12-29 | 整合者 | lane 驗證：e734 @ `245268a9`，CI run 52456183981 綠，`fanout check` 25 檔 0 out of bounds，T-E734-01..05 的 PASS 證據相符（第 1 輪就通過，全套 5559/5559），票檔只動狀態與 Verification 行、沒有追加情境，S6、S7、S9、S10 的指令 exit 0，沒有新發現；`--cites` 檢查 exit 1 只因為票的文字多一處對 `content/skill-spec-workshop.md` 的引用（26 → 27），引用的行號正確，CI 不跑它；一則 recommended、一則 optional 意見不開票，列在接手步驟 | e734 to-integrator#2 |
| 2026-12-29 | 整合者 | 合併第 1 波：e734 `5576e456`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`agc check` exit 0，四個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-29 | 整合者 | 收尾第 1 波並結案：整合層 CI run 52457065942 綠（994d6e5d）；e734 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：5 task，hop 4，審查退回 0 次，都在上限內；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
