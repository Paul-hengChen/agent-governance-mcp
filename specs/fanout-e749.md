# Fan-out: E749（prompt 的參數與 `list` 行的種類）
base: 88637f96    integration branch: integ/e749
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-30。第 1 波（E749）經 `integ/e749` 合進 `main`，票是 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-30-e737-real-window-trial.md」，2026-12-30）。票面以 `docs/tickets/E749.md` 與該討論紀錄的 Q1–Q4、*Settled while cutting* 1–20 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單；PR #554（E738–E748）依 Q4 先放著，不在本清單。

## 派工前核對（整合者，2026-12-30）

- `main` = `origin/main` = `d9bd5469`（PR #555）；該 sha 的 CI run 52706850440 綠。`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；開著的 PR 只有草稿 #554。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.5.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，和前一份清單記的相同，與本票無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e735-e737.md` 與本清單同一 commit 刪除。它的回覆庫還有三則沒搬進清單的人類回覆，都已做完：E737 實機試跑（就是本討論紀錄）、刪 `docs/drafts/release-rehearsal-6.4.0`（已不在）、issue #535、#537、#539 結案（查過，都是 CLOSED）。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、沒有 `source`（不寫 tracker）、沒有 `design`；`check-tickets` 11 個情境 0 問題。允許路徑裡既有的檔案都在；要新建的只有 `test/e749-*.test.mjs`。票引用的行號以 `84aabc0b` 為準，從那裡到 base 只多了這次切票的四個文件，程式與測試沒有變；其中 `docs/agent-map.md` 只在裁決索引多一行。
- `d9bd5469` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check:dist` 都 exit 0。
- 票的五個指令情境（S6、S8、S9、S10、S11）在 `d9bd5469` 上各跑一次，都是 exit 1（還沒做）。

### 讀者測試

- 依據是討論紀錄 *Survey* 第 5 部分：在 `84aabc0b` 的複本上做出整張票的原型跑過全套，5,589 個測試 0 失敗。會被改動碰紅的既有測試只有四個檔案：`test/e705-role-check-and-start.test.mjs`、`test/context-budget.test.mjs`（都在允許路徑內），以及 `test/e516-spec-workshop-git-grant.test.mjs` 的 S5、`test/e719-context-budget.test.mjs` 的 S12（檔案不改，新上限和新大小一致後自己變綠）。整合者沒有重跑全套。
- 整合者另外搜尋：用行號引用 `index.ts` 與 `content/skill-spec-workshop.md` 的現行文件只有 `docs/agent-map.md`，其中會移動的是票列的四處；`docs/backlog.md` 的列是紀錄，不改。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e749 | E749 | feat/e749-prompt-argument | ../agent-governance-mcp-lanes/e749 | `index.ts`、`dist/index.*`、`content/skill-spec-workshop.md`、`docs/install.md`、`docs/bridge-contract.md`、`docs/agent-map.md`、`test/e705-role-check-and-start.test.mjs`、`test/context-budget.test.mjs`、`test/e749-*.test.mjs`、`specs/e749-*.md`、`.current/e749/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、其他 `content/**`、`tools/**`、`prompts/**`、其他 `dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：prompt 的參數指到檔案，或指不到東西又不是從根目錄或家目錄寫起時，不當成工作區路徑；安裝說明改一句；刪掉 spec-workshop SOP 最後一段，連同它的大小上限；架構地圖的四處引用；橋接合約說明 `list` 行的種類。不做：啟動器打進視窗的字、哪些參數看起來像路徑、在服務文字裡說參數沒被採用、`list` 行本身的行為、HTTP 模式的開關或情境。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 補充規則 §2 的共享生成物中，本票動到 `content/skill-spec-workshop.md`、`test/context-budget.test.mjs`、`docs/agent-map.md`，都歸 e749，本波沒有別條 lane。沒有動到地圖的生成來源，`npm run agent-map` 不得改出差異；compose golden 不含 spec-workshop 的 SOP，不必重生。
- lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（只寫這張票特有的事）

- **預期紅燈**：測試先改、程式未改時，紅的是 S1、S2、S3、S7 的新測試，加上 `test/context-budget.test.mjs` 的 spec-workshop 上限、`test/e516-spec-workshop-git-grant.test.mjs` 的 S5、`test/e719-context-budget.test.mjs` 的 S12（後兩個檔案不改）。S4、S5 描述不變的行為，一開始就是綠的，不列入預期紅燈。
- **標題不改**：`test/e705-role-check-and-start.test.mjs` 只拿掉對那兩句話的要求，測試標題留著，E705 點名它。
- **地圖的引用數不變**：S9 的 `check-no-comments.mjs --cites` 比對引用次數；引用只改行號，不增不減。它對末行消失的那段範圍會印兩行 `check by hand`，照樣 exit 0，由 code-reviewer 看過。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e749.md, Decisions 2026-12-30)`。cut 的信件 `type: proposal`，`re:` 含 `cut` 與票號（例如 `re: cut E749`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| Q1、Q3：檔案與指不到東西的相對路徑不當成工作區（S1–S3）；其餘照舊（S4、S5） | e749 | ✓ |
| 兩處寫著舊規則的文字，和 SOP 的大小上限（S6–S8） | e749 | ✓ |
| 架構地圖的引用（S9） | e749 | ✓ |
| Q2：橋接合約說明 `list` 行的種類（S10、S11） | e749 | ✓ |
| 地圖裁決索引的一行（*Settled while cutting* 18） | 已成立（PR #555） | ✓ |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`，再 build、`npm run agent-map` 確認無差異。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e749` 自當時的 `main` 開 ← `--no-ff` e749 → 檢查、記帳 commit → `finish --shipped --base integ/e749` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e749：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 88637f9
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e749 @ c07e219）
- lane-status：primary（main ← integ/e749 @ c07e219）release-cd-v6.5.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E749 由一條 lane 做完，經 `integ/e749` 合併，沒有新發現要開票。lane merge `fce2a2a5`；lane CI run 52713038013 與整合層 CI run 52713957557 都綠。
- lane 紀錄在 `.current/history/2026-12/e749/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查第 1 輪通過。開工後追加的情境：S12（從根目錄或 `~` 寫起、檔案系統拒絕查的路徑照舊當成工作區）。沒有更新基準的列。
- code-reviewer 的意見（不開票）：一則 optional——`index.ts` 的 `startsAtRootOrHome` 重複了 `prompts/build.ts` 對 `~` 寫法的判斷，兩邊目前一致。
- Windows 的 `~\` 寫法只在程式裡處理，沒有在 Windows 上跑過。
- 新規則在合併後才啟動的 server 上生效：已經開著的 session 要重開，或重啟它的 MCP server。
### 待人類決定
- 什麼時候發版：E735、E736、E737、E749 都是 `done`、還沒發版，沒有待人工驗收的票。
- PR #554（E738–E748）依 Q4 先放著。本批合併後它在 `docs/backlog.md` 與 `docs/agent-map.md` 有衝突，再談它時要先更新。整合者的建議：談定後由 spec-workshop 處理。
- 要不要在真的 tmux 視窗上試一次 `reply`：要另外開票。討論紀錄的建議是，把聊天程式那一側搬到 tmux 之前先試。
- 前一份清單留下的題目還在：`docs/config.md` 的 `launchOptions` 表沒寫 `reply` 開的調節器；`list` 可能漏列一題未答的問題；發版 dry run 要不要改用只能讀的 token。整合者的建議：前兩則由下一張改到這些檔的票順手帶上。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-30 | 人類 | 核准票檔 E749、波次表（一波一張）、裁決 Q1–Q3 與 *Settled while cutting* 的 20 點；Q4：這批先核准先合併，PR #554 先放著 | `docs/discussions/2026-12-30-e737-real-window-trial.md`（`## Approval`，spec-workshop 核准），commit `626f855a` |
| 2026-12-30 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e735-e737.md` | 本整合者 session |
| 2026-12-30 | 整合者 | 派工第 1 波：清單經 PR #556 合進 `main`（merge `88637f96`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane 一張票 | 本整合者 session |
| 2026-12-30 | 整合者 | cut 預審：E749（T-E749-01..06，S1–S11，lane commit `baf3ce99`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；不走 architect | e749 to-integrator#1 |
| 2026-12-30 | 整合者 | lane 驗證：e749 @ `9f3da2e4`，CI run 52713038013 綠，`fanout check` 26 檔 0 out of bounds，6 個 task 的 PASS 證據相符（第 1 輪通過，全套 5596 全過），票檔只動 lane 可以改的部分、追加情境 S12；五個指令情境 exit 0，沒有新發現；一則 optional 意見不開票，列在接手步驟 | e749 to-integrator#2 |
| 2026-12-30 | 整合者 | 合併第 1 波：e749 `fce2a2a5`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check-tickets`、`agc check` exit 0，五個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-30 | 整合者 | 收尾第 1 波並結案：整合層 CI run 52713957557 綠（`6cdccc76`）；e749 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：6 task，hop 4，審查退回 0 次，都在上限內；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
