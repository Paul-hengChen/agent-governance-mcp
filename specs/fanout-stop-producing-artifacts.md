# Fan-out: 判官報告改由欄位產生、審查報告縮短（E556、E557，兩個波次）
base: 8dcd613b    integration branch: integ/stop-producing-artifacts
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：第 1 波（E556）已合進 `integ/stop-producing-artifacts`，經本波 PR 進 `main`；下一個要開的是第 2 波（E557，相依 E556），由調節器在本波 PR 合併後開新的整合者接手。不發版（是否發版由人類決定）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-09-stop-producing-artifacts.md」，2026-12-10）。票面以 `docs/tickets/E556.md`、`docs/tickets/E557.md` 與討論紀錄的裁定為準、不重開；E553–E555 由 R91、R99 暫停（status `stopped`），不在波次表、不在本清單。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 最後一列，commit `6c280970`，PR #333 merge `2dd8b91d`）。每個波次各一個 PR 合進 `main`，不發版。調節器下每個波次由新的整合者接手本清單開下一波。

## 派工前核對（整合者，2026-12-10）

- `main` = `origin/main` = `2dd8b91d`（PR #333）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `e556`／`e557` 的 branch。
- primary handoff 停在 `release-cd-v5.1.0`（v5.1.0 已發版）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試

- E556（整合者，2026-12-10，在 `2dd8b91d`，讀票面與 grep 原始碼，未跑測試）：票面列出會移動的釘（pin 值、`qa_suite_result` 的鍵與 suite 行、SOP 文字、hint 字串、寫 PASS 的測試改拿 pin 4），全部在 `test/**` 內；`content/skill-code-reviewer.md` 改動會移動的 compose golden（`test/fixtures/compose-golden/**`）與 `test/context-budget.test.mjs` 也在 `test/**` 內。allowed paths 以外的原始碼：`tools/handoff-write.ts`、`tools/handoff-parse.ts`、`tools/evidence-file.ts`、`gates/visual.ts`、`schema/migrations-handoff.ts` 讀 `evidence_schema` pin，但只以 `=== 1` 或 `>= EVIDENCE_SCHEMA_ACCEPTED_LISTING`（3）分支，pin 4 不需要改它們——寫成 e556 的「保持不動」條件。沒有要退回的釘、沒有 `需要更新基準：`。
- E557：第 2 波從第 1 波合併後的 `main` 開；E556 會改 `content/skill-code-reviewer.md` 與它的釘。第 2 波的整合者在 Stage 3 核對時，於合併後的 `main` 重做一次本節的讀者測試（E557 的 allowed paths 一樣含 `test/**`）。
- 共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）每個波次只歸一條 lane：第 1 波 e556、第 2 波 e557。`tools/**`、`gates/**` 編譯成 tracked 的 `dist/**`，由 e556 擁有並 commit（已在票的 allowed paths）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e556 | E556 | feat/e556-judge-report-fields | ../agent-governance-mcp-lanes/e556 | `tools/registry.ts`、`tools/handoff-orchestrator.ts`、`tools/handoff-types.ts`、`gates/expected-red.ts`、`gates/ac-execution.ts`、`gates/qa-review.ts`、`gates/evidence-schema.ts`、`gates/registry.ts`、`content/skill-code-reviewer.md`、`docs/architecture.md`、`docs/schema-versions.md`、`scripts/smoke-qa-flow.mjs`、`dist/**`、`test/**`、`specs/e556-*.md`、`.current/e556/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`content/const-*.md` | 做：E556——`qa_suite_result` 加 `exit_code`、`failed`；新欄位 `expected_red_diff`、`ac_execution_log`；code-reviewer 的 PASS/FAIL 帶 `qa_review` 或任一新欄位時，伺服器把 suite 行、`qa_review`、`## Expected-Red Diff`、`## AC Execution Log` 依序寫進每個 id 的 `qa_reports/review_<task-id>.md`；`EVIDENCE_SCHEMA_CURRENT` 3 → 4，pin 4 檔案模式下的拒絕規則照票面（沿用既有錯誤碼與步驟，不加新碼、不加新步驟）；pin 3 或無 pin 不拒絕；SQLite 模式只檢查形狀；served text 改成傳欄位（S1–S21，裁定 R80–R88、R90、R92–R100）。保持不動（否則 allowed paths 以外的原始碼要改）：`tools/handoff-write.ts`、`tools/handoff-parse.ts`、`tools/evidence-file.ts`、`gates/visual.ts`、`schema/migrations-handoff.ts` 對 pin 的分支；`content/const-06-chain-31-head.md:9`（R96）；gate 數與 pipeline 步數（S19）。不做：qa-engineer 的檔、審查報告 `review_reports/review_<task-id>.md` 的格式（E557，第 2 波）、visual 報告、sidecar；不重開裁定 | 無 | 1 |  |
| e557 | E557 | feat/e557-short-review-report | ../agent-governance-mcp-lanes/e557 | `content/skill-code-reviewer.md`、`content/skill-integrator.md`、`docs/lane-protocol.md`、`docs/ticket-format.md`、`test/**`、`specs/e557-*.md`、`.current/e557/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`scripts/batch-summary.mjs`、`content/const-*.md` | 做：E557——審查報告八個段落順序不變、每段一行（`ok` 或每個發現一行 `<tier> — <where> — <finding>`），AC Completeness 照舊每個 AC 一行，Verdict 一句，不重複 suite 指令與數字（`qa_suite_result` 帶）；後續 round 照舊附加、不必重述；SOP 範例改成新格式、檔案不變大；整合者的批次摘要保留整批一次，另加每條 lane 讀它自己報告的一次（S1–S12，裁定 R72–R76、R101、R103–R107）。沿用 E556 合併後的 `content/skill-code-reviewer.md`。保持不動：`gates/code-review.ts` 只查審查報告存在；`scripts/batch-summary.mjs` 不改（用既有 `--reports`）。不做：伺服器檢查審查報告格式（R77）；不重開裁定 | e556 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **跨波共有**（不同 `波次`，時間上不重疊）：`content/skill-code-reviewer.md`、`test/**`（e556 → e557）。
- **共用生成物**：`content/**`、compose golden、`test/context-budget.test.mjs` 每個波次只歸該波唯一的 lane。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-stop-producing-artifacts.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內（E556 有 22 個情境、跨 8 個原始碼檔，cut 要切成多個 task）。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e556`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 新欄位被接受並檢查形狀；pin 3 照舊、也可用欄位；新 feature 蓋 pin 4（E556 S1–S4） | e556 | ✓（第 1 波） |
| pin 4 的 PASS 規則：缺 suite 結果拒絕、FAIL 不需欄位、乾淨或全列出才過、bugfix 不容紅、manifest 計數比對、AC 日誌必帶、`qa_review` 蓋不過欄位、無票無 manifest 只要 suite 結果（E556 S5–S14、S12a） | e556 | ✓（第 1 波） |
| 伺服器寫判官報告、被拒的寫入不留痕跡、SQLite 不變（E556 S15–S17） | e556 | ✓（第 1 波） |
| served text 教 code-reviewer 傳欄位；gate 與步數不變；smoke flow 與全套通過（E556 S18–S21） | e556 | ✓（第 1 波） |
| 審查報告每段一行、AC 段照舊、不重複 suite 數字、範例改新格式、round 附加、檔案不變大、新格式仍過 gate（E557 S1–S7） | e557 | ✓（第 2 波） |
| 整合者整批一次加每條 lane 一次的批次摘要、讀 lane 的報告、文件寫明時機、context budget、全套（E557 S8–S12） | e557 | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異。E556 改 MCP server 本身（`tools/`、`gates/`）：第 1 波合併並建置後重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/stop-producing-artifacts` 自當時的 `main` 開 ← `--no-ff` e556 → merge-invariants → build、audit、`check:md-tables`、`check:bookkeeping`、記帳 commit → `finish e556 --shipped --base integ/stop-producing-artifacts` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）。

## Dispatch pins

- e556：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e557：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-10 | 人類 | 波次表（第 1 波 E556、第 2 波 E557 相依 E556）、裁定 R79–R107、票檔 E556、E557、E553–E555 暫停、`docs/backlog.md` 的 E556、E557 列 | `docs/discussions/2026-12-09-stop-producing-artifacts.md`（*Approval* 最後一列，spec-workshop 核准），commit `6c280970`，PR #333 merge `2dd8b91d` |
| 2026-12-10 | 整合者 | Stage 1：兩條 lane、兩個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；共用生成物每波只歸該波唯一的 lane；無重劃、無拆票；`approval` 全部留空 | 本檔 |
| 2026-12-10 | 整合者 | 讀者測試（讀票面與 grep，未跑測試）：E556 會移動的釘全在 `test/**`（allowed paths 內），無退票、無更新基準；allowed paths 以外讀 pin 的原始碼寫成 e556 的「保持不動」條件；E557 的釘在第 2 波 Stage 3 於合併後的 `main` 重查 | 本檔《讀者測試》 |
| 2026-12-10 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `2dd8b91d`） | 本檔 |
| 2026-12-10 | 整合者 | 派工：清單經 PR #334 合進 `main`（merge `8dcd613b`），`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過；第 1 波 e556 由啟動器開 | 本檔 |
| 2026-12-10 | 整合者 | cut 預審：e556 第一版（`aac506e4`）`close`。17 task（qa T-01..T-11、sr T-12..T-17），S1–S21 與 S12a 每個都有實作 task；`check --cut` 0 越界；決定 D1–D10 與票面一致；無 architect hop | 本檔；e556 to-integrator#2 |
| 2026-12-10 | 整合者 | lane 層核對：e556 `ef9736bd`（7 commits，0 越界、證據 APPROVED covers T-E556-01..17、工作目錄乾淨、無新發現檔），CI run 48522395014 綠 | 本檔；e556 to-integrator#6 |
| 2026-12-10 | 整合者 | 整合層：`integ/stop-producing-artifacts` 自 `main` `8dcd613b` 開，`--no-ff` e556，merge-invariants PASS、build 0 錯、audit exit 0、`agc check` OK（5.1.0）；但 `check:md-tables` 失敗於 lane 的 `specs/e556-judge-report-fields.md:131`（儲存格內的 `\|` 被當成欄分隔），CI 不跑這項。已 reopen 收工回報並送回（to-lane#3、#4），以 `lane-launch.mjs --relaunch e556` 開新 session；lane 修好後再合一次 | 本檔 |
| 2026-12-10 | 整合者 | lane 層核對（退回後）：e556 `1e6d5040`（只改 spec 一行），CI run 48523535602 綠；合併：`--no-ff` 再合一次（`e5a35fd3`），無衝突、merge-invariants PASS、`check:md-tables` exit 0、build 無 `dist/` 差異；無實質衝突解決，不需 merge 審查。done-mark：`docs/backlog.md` E556 | 本檔；e556 to-integrator#7 |
| 2026-12-10 | 整合者 | roll-up（`lane-status.mjs --lanes e556`）：17 task、hop 4、review_round 0，在上限內，evidence 與 completed_tasks 一致。審查建議（不開票，列在本波報告）：欄位值以 `covers:` 開頭會被 covers reader 接受（與 `qa_review` 自由文字同等）；`gates/evidence-schema.ts` 檔頭各 pin 規則可移到 `docs/schema-versions.md`；`ac_execution_log` 的字串欄位無最短長度；`agc check` 長註解提示 8 則 | 本檔 |
| 2026-12-10 | 整合者 | 第 2 波接手：`handoff --check` exit 0（0 DIFF、3 MOVED，第 1 波 PR #335 已合進 `main` `fe997bce`）。Stage 3 核對 1–3 通過：E557 的擁有檔與 `scripts/batch-summary.mjs`、`gates/code-review.ts` 都在；讀者測試於 `fe997bce` 重做（讀票面與 grep，未跑測試）——讀 E557 四個檔原文的測試全在 `test/**`（allowed paths 內），`tools/`、`gates/`、`scripts/`、`prompts/` 只以檔名引用、不比對內容，無退票、無更新基準；完成定義 E557 兩列皆對到 e557；信箱 `e557` 建立並 armed（baseline 0）。第 2 波 e557 由啟動器開，base = `main` `fe997bce` | 本檔 |
| 2026-12-10 | 整合者 | cut 預審：e557 第一版（`e2f37666`）`close`。3 task（qa T-01、sr T-02、T-03），S1–S13 每個都有實作 task 或只需測試（S7 gate 不變、S9 腳本既有行為）；`check --cut` 0 越界；無 architect hop | 本檔；e557 to-integrator#1 |
| 2026-12-10 | 整合者 | lane 層核對：e557 `beddb30c`（6 commits，0 越界、證據 APPROVED covers T-E557-01..03、工作目錄乾淨、無新發現檔、`check:md-tables` exit 0），CI run 48530817659 綠 | 本檔；e557 to-integrator#2 |
| 2026-12-10 | 整合者 | 整合層：`integ/stop-producing-artifacts` 自 `main` `1dc22696`（已含 PR #336）重開，`--no-ff` e557（`554fb294`），無衝突、merge-invariants PASS、build 無 `dist/` 差異、audit exit 0、`agc check` OK（5.1.0）、`check:md-tables` exit 0；無實質衝突解決，不需 merge 審查。done-mark：`docs/backlog.md` E557。roll-up（`lane-status.mjs --lanes e557`）：3 task、hop 4、review_round 0，在上限內。每條 lane 的批次摘要於 finish 前跑過（E557 的新規則）。審查與 qa 的 optional 意見（不開票，列在本波報告）：spec 的 byte cap 多算 1 byte（實際 14640）；`agc check` 長註解提示 3 則（測試檔檔頭） | 本檔 |

## 接手步驟

（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）

### 核對 primary

- 目標分支：main @ 8dcd613
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/stop-producing-artifacts @ f7de087）
- lane-status：primary（main ← integ/stop-producing-artifacts @ f7de087）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean

### 已結案

- 第 1 波：E556（lane 合併 `e5a35fd3`）合進 `integ/stop-producing-artifacts`，經本波 PR 進 `main`；lane e556 已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e556/`，finish 在 lane-close commit（`f7de0874`）刪掉 e556 的 20 個報告。lane 層 CI：`ef9736bd` run 48522395014 綠；整合層 `check:md-tables` 退回一次（spec 表格一格），修正 `1e6d5040` run 48523535602 綠。沒有新發現、沒有未配號的發現。
- 剩下第 2 波（E557，相依 E556）未開：由調節器在本波 PR 合併後開新的整合者接手本清單；第 2 波 Stage 3 於合併後的 `main` 重做讀者測試。

### 待人類決定

- 是否發版（v5.1.0 之後的票，含 E550、E552、E556）。
- E556 改了 MCP server（`tools/`、`gates/`）：本波 PR 合併、`main` 建置後要重啟 primary 的 MCP server，新欄位才會被接受（補充規則 §5）；第 2 波的 lane 也要在新 server 上跑。
- 審查建議是否開票（見 Decisions roll-up 列：`covers:` 開頭的欄位值、`gates/evidence-schema.ts` 檔頭移到文件、`ac_execution_log` 字串無最短長度、長註解提示）。整合者建議都不開票。
- primary 的 drift 基準（沿自前幾份清單）：任務清單比 handoff 多 6 個舊 release task；整合者建議把這 6 個 id 加進 `.current/.config.json` 的 `driftBaselineIds`（needs human ruling）。
- 整合層檢查 `check:md-tables` 不在 CI 裡，本波 lane 的表格錯只在合併後才抓到；是否把它加進 CI（整合者不開票，列給人類）。

### 進行中的背景工作

無
