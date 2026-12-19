# Fan-out: E623（design format 與 design-extract skill 不再提已刪除的 design-auditor）
base: fe9c41fd    integration branch: integ/e623
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-20。第 1 波（E623）經 `integ/e623` 合進 `main`；本清單只有這一波。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-20-e623-design-auditor-leftovers.md」，2026-12-20）。票面以 `docs/tickets/E623.md` 與討論紀錄的裁定 R1–R2 為準、不重開。一張票、一條 lane、一個波次，一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-20）

- `main` = `origin/main` = `e1e835d6`（PR #428）；`git status` 乾淨；`git worktree list` 只有 primary。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v5.3.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-e594-e596.md`、`specs/fanout-e601-e622.md` 的狀態行都以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。
- 討論紀錄沒有波次表（一張票，相依 E612 已完成）：`fanout.mjs waves` 不適用，Stage 2 由人類在整合者 session 核准。

### 讀者測試

- 整合者，2026-12-20，在 `e1e835d6`，以 grep 核對（文件改動，未 trial）。
  - 票面引用的三句原文都在：`docs/design-format.md:52`「Design-auditor is the upstream owner」、`.claude/skills/agc-design-extract/SKILL.md:27` 的 geometric-density flag（含 *Source manifest* `reason`、*Out of Scope*、`.current/feature-split.md`）、`test/fixtures/e611/design-extract-body.txt:22` 同句；`tail -n +6` skill 與 fixture 目前 diff 為空（S3 基準成立）。`content/skill-pm.md:60,62`、`content/skill-spec-workshop.md:33`、`docs/design-format.md:21-22,33,66` 與票面所述一致。
  - 讀這三個檔的測試：`test/` 中以路徑提到它們的 9 個檔（`e178a`、`e448`、`pixel-perfect-design-coverage`、`e516`、`e611-design-file`、`e462`、`e445`、`pixel-perfect-visual-compare`、`e434`）都只引用路徑字串、列 tracked 檔清單，或整段比對別的檔（`content/skill-spec-workshop.md`、`content/skill-reviewer-visual.md`）；沒有測試讀 `docs/design-format.md` 或 skill 的原文，也沒有測試讀 fixture（E611 S5 是指令情境）。沒有在允許路徑外、需要 re-baseline 的測試。
  - `docs/agent-map.md:133` 引用 `docs/design-format.md:5-13`、`:19-91`；本票只改一句，行數變動很小，`check:agent-map` 只在引用行號超出檔尾時紅；不擁有它，紅了停票回報。
- 共用生成物（補充規則 §2）：本票不碰 `content/**`、compose golden、`test/context-budget.test.mjs`、`docs/agent-map.md`；不改 `dist/`。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e623 | E623 | feat/e623-design-auditor-leftovers | ../agent-governance-mcp-lanes/e623 | `docs/design-format.md`、`.claude/skills/agc-design-extract/SKILL.md`、`test/fixtures/e611/design-extract-body.txt`、`specs/e623-*.md`、`.current/e623/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`content/**`、`docs/agent-map.md`、`dist/**`、其他 `test/**` | 做：E623——`docs/design-format.md` Visual Widgets 段的 upstream owner 句改成 spec-workshop's design file；skill 的 geometric-density flag 改成「The extraction only **flags**; PM owns the split decision (`skill-pm` Geometric-Density Split Gate).」，刪掉 `.current/feature-split.md` 子句，flag 記在該 surface 的 Visual Baselines 列 `notes` 欄，沒有 Visual Baselines 列的 surface 記在 `## Layout / Canvas`（裁定 R1、R2）；fixture 與 skill 同步改（S3）。情境以 `docs/tickets/E623.md` S1–S4 為準。不做：其他提到 design-auditor 的檔（票面 Out of scope）；兩檔其他句子 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；本票情境都是指令驗證，fixture `test/fixtures/e611/design-extract-body.txt` 歸 qa（補充規則 §2）；sr-engineer 改兩份文件，不改 qa 的檔；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e623.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e623`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e623`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E623.md` 的 S1–S4（含 S4 全套測試） | e623 | ✓（第 1 波） |
| 合併後 `npm audit --audit-level=high`、`agc check`、`check:agent-map` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/e623` 自當時的 `main` 開 ← `--no-ff` e623，merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e623 --shipped --base integ/e623` → `fanout.mjs handoff --closing` 寫交接、結案 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done

## Dispatch pins

- e623：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ fe9c41f
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e623 @ 043d29a）
- lane-status：primary（main ← integ/e623 @ 043d29a）release-cd-v5.3.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E623 經 `integ/e623` 合進 `main`（lane merge `8ecf6eae`），紀錄 `.current/history/2026-12/e623/`；lane 層 CI run 50515043912 綠；code-reviewer 第一輪 APPROVED；hop 4／14、review_round 0。無新發現、無配號。
### 待人類決定
- 是否發 6.0.0（E601–E623 都已合進 `main`、未發版）。
- 其他未結項目：E420（E612 之後可能已過時）、stale-test audit、drift baseline 的 R4 id。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-20 | 人類 | 票檔 E623、裁定 R1–R2 | `docs/discussions/2026-12-20-e623-design-auditor-leftovers.md`（`## Approval`，spec-workshop 核准），PR #428 merge `e1e835d6` |
| 2026-12-20 | 人類 | 核准本清單（lane e623、第 1 波、target `main`、Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier）；同一 commit 刪除已結案的 `specs/fanout-e594-e596.md`、`specs/fanout-e601-e622.md` | 本整合者 session（Stage 2，回覆「核准」） |
| 2026-12-20 | 整合者 | 派工：清單經 PR #429 合進 `main`（merge `fe9c41fd`），同一 commit 刪掉兩份已結案清單；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：擁有欄三檔與票檔、`docs/lane-protocol.md`、補充規則、`scripts/lane-launch.mjs` 都在 `fe9c41fd` tracked；完成定義每列都對到票；信箱 `e623` 建好、監看 baseline 0；`lane-launch.mjs` 啟動 e623 | 本檔 |
| 2026-12-20 | 整合者 | cut 預審：e623 E623 cut（`58e3412a`，spec `specs/e623-design-auditor-leftovers.md`，T-E623-01..03）`check --cut` exit 0、3 token、0 越界；S1 由 T-E623-02、S2 由 T-E623-03、S3 由 T-E623-01 與 T-E623-03 實作，S4 由 T-E623-03 跑、judge 再跑；Gate Summary 無選項或 needs human ruling 項，回 `close`，manifest tier 自動核准 | e623 to-integrator#1 |
| 2026-12-20 | 整合者 | 5a：e623 回報核對通過——`feat/e623-design-auditor-leftovers` @ `94ea3fd7`（`main` 之上 7 個 commit）、`fanout check` 15 檔 0 越界、證據 `review_reports/review_T-E623-01.md` APPROVED（covers T-E623-01..03）、worktree 乾淨、無 `pending-tickets.md`、共享生成物未動；CI run 50515043912 綠；回 `close` | e623 to-integrator#5 |
| 2026-12-20 | 整合者 | 5b：`integ/e623` 自 `main` `fe9c41fd` 開，`--no-ff` 合 e623（`8ecf6eae`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突、無需 qa 重生共享生成物；`npm run build` 無 `dist/` 差異，`npm audit --audit-level=high`、`check:agent-map`、`agc check` exit 0。roll-up：e623 3 task、hop 4／14、review_round 0。記帳：backlog E623 done-mark | 本檔 |
