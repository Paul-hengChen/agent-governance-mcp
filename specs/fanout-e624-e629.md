# Fan-out: E624–E629（6.0.0 之前的文件過時清查）
base: e82d03c0    integration branch: integ/e624-e629
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：進行中。第 1 波（E624、E625、E626、E627）經 `integ/e624-e629` 合進 `main`；第 2 波（E628）經 `integ/e624-e629` 合進 `main`；第 3 波（E629）經 `integ/e624-e629` 合進 `main`；下一個要開的是第 4 波（E630，6.0.0 之後）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-20-doc-staleness-sweep.md」，2026-12-20）。票面以 `docs/tickets/E624.md`..`E629.md` 與討論紀錄的裁定 R1–R21（無 R11）為準、不重開；波次表取自該紀錄的 `## Wave table`。3 個波次，每波一個 PR 合進 `main`。發版不在本清單：照 R8，三波都合併後另開一個 docs PR 在 `CHANGELOG.md` 的 `## [Unreleased]` 補上這六張票的條目，再做 dry run、發 6.0.0。

## 派工前核對（整合者，2026-12-20）

- `main` = `origin/main` = `4537ac6b`（PR #432）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地 `feat/*`、`integ/*` branch（remote 還留著已合併的 `integ/e601-e622`、`integ/e623`，與本清單無關）。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-e623.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。
- 票檔：`node scripts/check-tickets.mjs docs/tickets/E62{4..9}.md` 6 檔 40 情境 0 問題；`docs/backlog.md` 有 E624–E629 六列。票面列出的允許路徑都在 `4537ac6b` tracked（含 E627 要刪的八份報告、`.current/history/2026-09/e232/tasks.md`、E625 的 `dist/tools/transitions.*`、E626 的 `dist/index.*`、`dist/tools/role.*`）。

### 讀者測試

- 整合者，2026-12-20，在 `4537ac6b`，以 `git grep` 核對（文件改動，沒有 diff 可跑）。
  - E624：沒有測試讀 `docs/arming.md`；讀 `docs/config.md`、`docs/install.md`、`docs/http-mode.md` 的測試都不比對票要改的句子（`every other prompt reads`、`stricter PM gate`、`domain-specific QA`、`Caveat for every override`、`running total crosses`、server-root 那一行、`.current/<lane>/` 的 commit 建議都在 `test/` 零命中）。
  - E625：整行比對 `content/skill-integrator.md:102` 的 `test/e262-architect-hop-order.test.mjs:19`、比對 `docs/lane-protocol.md` 架構 hop 那一行的 `:21`、比對子句的 `test/e178a-integrator-role.test.mjs:304`、釘 mirror 路徑的 `test/check-version.test.mjs`、`test/e539-dockerfile-sources.test.mjs` 都在允許路徑內。`docs/architecture.md`、`docs/gate-retro-procedure.md` 沒有測試讀；`docs/ticket-format.md`、`docs/dependency-advisories.md` 的測試不比對票要改的句子。`content/skill-integrator.md` 不在 compose golden 或 `test/context-budget.test.mjs`；`test/e437-repo-only-paths.test.mjs` 仍禁止它引用 repo 專屬路徑。
  - E626：`CLAUDE.md`、`CONTRIBUTING.md`、`index.ts`、`tools/role.ts`、`package.json`、`templates/agent-adapters/claude.md` 要改的句子在 `test/` 零命中（`test/fixtures/e612/content-changes.patch` 含舊的 Governance context 行，但沒有測試 apply 它）；票面列出的禁止字串由 lane 遵守。
  - E627：八份報告與 `docs/qa-flow-enforcement-architecture.md` 都不被 `docs/agent-map.md` 引用，刪除不會讓 `check:agent-map` 的「檔案存在」檢查變紅；讀 `CHANGELOG.md`、`docs/backlog.md` 的測試用 fixture 或只看結構，不比對要刪的引用。
  - E628（第 2 波）、E629（第 3 波）：基準是前一波合併後的 `main`；該波的整合者在 Stage 3 核對 1 對當時的 `main` 重查。
  - 同波 lane 的檔案：第 1 波四條 lane 的允許路徑兩兩不相交（`qa_reports/`、`review_reports/` 照慣例共用，檔名各帶 feature）。
- 共用生成物（補充規則 §2）：`content/**` 第 1 波只歸 e625（只動 `content/skill-integrator.md`）；`docs/agent-map.md` 只歸第 3 波的 e629；compose golden、`test/context-budget.test.mjs` 沒有 lane 碰。`tools/role.ts`（e626）是 agent-map 生成來源，但 e626 只改註解，生成區塊不變；若 `check:agent-map` 說生成區塊過期，停票回報。
- `docs/agent-map.md`：引用行號只在超出檔尾時才讓 `check:agent-map`（`npm test` 的 `pretest`）失敗；第 1、2 波的 lane 不擁有它，紅了停票回報，不自己改。行號對回由 e629 統一做。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e624 | E624 | feat/e624-user-guides | ../agent-governance-mcp-lanes/e624 | `docs/config.md`、`docs/install.md`、`docs/arming.md`、`docs/http-mode.md`、`specs/e624-*.md`、`.current/e624/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`docs/agent-map.md`、`content/**`、`test/**` | 做：E624——四份使用者文件對齊 6.0.0（情境 S1–S7 以 `docs/tickets/E624.md` 為準）。標題不改；非改不可時同一變更更新所有連到它的錨點。不做：usage hook 的 matcher 行（`docs/install.md:514`、`docs/arming.md:18`、`:25`、`:33`、`docs/config.md:135`，第 2 波 E628）；`docs/agent-map.md` | 無 | 1 |  |
| e625 | E625 | feat/e625-architecture-guides | ../agent-governance-mcp-lanes/e625 | `docs/architecture.md`、`docs/qa-flow-enforcement-architecture.md`、`docs/lane-protocol.md`、`content/skill-integrator.md`、`docs/ticket-format.md`、`docs/gate-retro-procedure.md`、`docs/dependency-advisories.md`、`scripts/check-transitions-sync.mjs`、`Dockerfile`、`tools/transitions.ts`、`dist/tools/transitions.*`、`test/check-version.test.mjs`、`test/e539-dockerfile-sources.test.mjs`、`test/e262-architect-hop-order.test.mjs`、`test/e178a-integrator-role.test.mjs`、`docs/tickets/E563.md`、`specs/e625-*.md`、`.current/e625/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`docs/agent-map.md`、其他 `content/**`、compose golden、`test/context-budget.test.mjs` | 做：E625——轉移矩陣與 judge 規則搬進 `docs/architecture.md` 並保持機器檢查、刪 `docs/qa-flow-enforcement-architecture.md`、其他過時句（情境 S1–S11 以 `docs/tickets/E625.md` 為準；S11 與 `docs/tickets/E563.md` 依 R22 歸 E625：E563 不再引用舊檔、S2 的驗證指向 CTS-11 的新完整測試名、S4 刪除）。`tools/transitions.ts` 只改註解，保留其他測試釘或禁止的字串（票面 Context 列出）。測試 re-baseline 歸 qa-engineer。不做：CHANGELOG、backlog、票檔、討論紀錄裡對舊檔的引用（E627）；`.current/history/`；`docs/agent-map.md`（E629） | 無 | 1 |  |
| e626 | E626 | feat/e626-contributor-docs | ../agent-governance-mcp-lanes/e626 | `CLAUDE.md`、`CONTRIBUTING.md`、`index.ts`、`tools/role.ts`、`package.json`、`templates/agent-adapters/claude.md`、`dist/index.*`、`dist/tools/role.*`、`specs/e626-*.md`、`.current/e626/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`docs/agent-map.md`、`content/**`、`test/**`、`AGENTS.md`、`.antigravityrules` | 做：E626——貢獻者文件、`CLAUDE.md`、`index.ts` 與 `tools/role.ts` 標頭註解、`package.json` description 對齊程式碼與 About 文字（情境 S1–S9 以 `docs/tickets/E626.md` 為準）。`CLAUDE.md` 的 Governance context 行與 template 那行逐字相同；template 行不得等於任何憲法行。不做：adapter 版本戳記；`docs/agent-map.md` | 無 | 1 |  |
| e627 | E627 | feat/e627-delete-dated-reports | ../agent-governance-mcp-lanes/e627 | `docs/retro-2026-07-13-gate-fire.md`、`docs/retro-2026-07-15-gate-fire.md`、`docs/retro-2026-12-14-gate-fire.md`、`docs/postmortem-visual-fidelity-gate.md`、`docs/prompt-audit-2026-11-02.md`、`docs/agc-feedback-2026-11-20-tracked-claude-md.md`、`docs/backlog-refactor-report.md`、`docs/existing-test-allowlist-drift-2026-10-19.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/tickets/E531.md`、`docs/tickets/E539.md`、`docs/tickets/E588.md`、`docs/tickets/E591.md`、`docs/tickets/E592.md`、`docs/tickets/E593.md`、`docs/tickets/E612.md`、`docs/tickets/E613.md`、`docs/tickets/E614.md`、`docs/tickets/E615.md`、`docs/tickets/E616.md`、`docs/tickets/E623.md`、`docs/discussions/2026-12-07-doc-audit.md`、`docs/discussions/2026-12-07-e539-dockerfile.md`、`docs/discussions/2026-12-11-delete-specs-at-finish.md`、`docs/discussions/2026-12-14-gate-retro-followups.md`、`docs/discussions/2026-12-14-specs-research-cleanup.md`、`docs/discussions/2026-12-17-role-guide-doc-writer.md`、`docs/discussions/2026-12-17-role-guide-release-engineer.md`、`.current/history/2026-09/e232/tasks.md`、`specs/e627-*.md`、`.current/e627/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔（含 `docs/tickets/E624.md`..`E629.md` 的他人票檔、依 R22 歸 e625 的 `docs/tickets/E563.md`）、本次討論紀錄 `docs/discussions/2026-12-20-doc-staleness-sweep.md`、`specs/fanout-*.md`、`docs/agent-map.md`、`docs/qa-flow-enforcement-architecture.md`、`content/**`、`test/**`、其他 `.current/history/**` | 做：E627——刪八份報告，刪掉它們與 `docs/qa-flow-enforcement-architecture.md` 的引用（情境 S1–S5 以 `docs/tickets/E627.md` 為準；依 R22 不碰 `docs/tickets/E563.md`，S2 的 grep 排除它）。裁定表裡的引用只改儲存格，不刪列、不重新編號；`e232/tasks.md` 只刪路徑，保留整行與 task id。不做：刪 `docs/qa-flow-enforcement-architecture.md` 本身與它的程式讀者（E625）；`docs/gate-retro-procedure.md` 的 retro 寫檔規則（R14） | 無 | 1 |  |
| e628 | E628 | feat/e628-usage-hook-agent | ../agent-governance-mcp-lanes/e628 | `bin/agent-governance-usage-hook.mjs`、`test/usage-accounting.test.mjs`、`docs/install.md`、`docs/arming.md`、`docs/config.md`、`specs/e628-*.md`、`.current/e628/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`docs/agent-map.md`、`content/**`、其他 `test/**` | 做：E628——usage hook 接受 `tool_name` `Agent` 與 `Task`，三份文件的 matcher 改成同時含 `Agent` 與 `Task`（情境 S1–S7 以 `docs/tickets/E628.md` 為準；S6、S7 依 R23、R24 新增：找不到 token 數時不寫行、三份文件說背景 `Agent` 派工煞車不計）。S5 要人在真的 Claude Code 上派一次背景 subagent：ticket 停在 `stopped — awaiting manual verification`，由人類驗收後重開。不做：token 來源（E630）不做：三份文件的其他句子（E624）；`docs/agent-map.md`（E629） | e624 | 2 |  |
| e629 | E629 | feat/e629-agent-map-citations | ../agent-governance-mcp-lanes/e629 | `docs/agent-map.md`、`specs/e629-*.md`、`.current/e629/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`content/**`、`test/**` | 做：E629——agent map 的行號引用對回所引文字、刪 Rulings index 的 release-spec 那行（情境 S1–S4 以 `docs/tickets/E629.md` 為準）。生成區塊交給 `npm run agent-map`，不手改。不做：改寫 map 條目；仍正確的引用 | e624, e625, e626, e627, e628 | 3 |  |
| e630 | E630 | feat/e630-usage-hook-subagent-stop | ../agent-governance-mcp-lanes/e630 | `bin/agent-governance-usage-hook.mjs`、`docs/tickets/E628.md`、`CONTRIBUTING.md`、`CLAUDE.md`、`test/usage-accounting.test.mjs`、`docs/install.md`、`docs/arming.md`、`docs/config.md`、`content/coord-06-host-token.md`、`test/e618-coordinator-post-split.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/context-budget.test.mjs`、`docs/agent-map.md`、`specs/e630-*.md`、`.current/e630/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、其他 `content/**`、其他 `test/**` | 做：E630——usage hook 只在 `SubagentStop` 記錄，從 subagent transcript 每個 `message.id` 加總一次 token；`PostToolUse` 不寫；文件、coord-06 第 7 行的 hook 名、agent map 改成 `SubagentStop`；刪 E628 的 S1、S2 與其測試（情境 S1–S9 以 `docs/tickets/E630.md` 為準，裁定 R25–R34）。compose golden 與 `test/context-budget.test.mjs` 的 re-baseline 歸 qa-engineer。不做：coord-06 hand-sum 讀錯目錄（E631，只記 backlog）。6.0.0 之後才 ship（R28） | e628, e629 | 4 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：六張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- 共用生成物每波只歸一條 lane（見派工前核對）；第 1 波 e624 與第 2 波 e628 共用三份文件，分在不同波次，e628 從第 1 波合併後的 `main` 開。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；文件票的情境多是指令驗證，沒有新測試時照憲法 §2 在 `pending_notes` 與 qa 測試報告寫明；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e624-e629.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內（E627 檔案多，PM 要拆成多個 task）。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e624`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 每張票檔 `## Scenarios` 的全部情境（含各票的建置與全套測試情境） | 該票的 lane（e624..e629） | ✓（各自波次） |
| E627 S2 的 grep 在第 1 波合併、`finish` 配號之後的 `integ/e624-e629` 上仍為 0（E625 的 done-mark 以描述稱呼舊檔、不寫檔名） | 整合者（5c，第 1 波） | ✓ |
| E628 S5 由人在真的 Claude Code 上驗收 | 人類（第 2 波，驗收列記進 Decisions） | ✓ |
| 合併後 `npm audit --audit-level=high`、`agc check`、`check:agent-map`、`check:transitions-sync` exit 0、CI 綠 | 整合者（5b，每波） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c，每波） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 3 波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。R8 的 CHANGELOG 補記與 6.0.0 dry run 不在本清單（三波合併後的人類決定）。

## 合併順序

1. 第 1 波：`integ/e624-e629` 自當時的 `main` 開 ← `--no-ff` e625（唯一碰 `content/**` 的 lane）、e624、e626、e627，每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、E627 S2 grep、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e624-e629` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done
2. 第 2、3 波：由調節器開的新整合者照 `接手` 執行；lane 自前一波合併後的 `main` 開，同樣步驟。第 2 波 e628 若停在 `awaiting manual verification`，等人類驗收列寫進 Decisions、`--relaunch` 收尾後才合；第 3 波 e629 要等 e628 合進 `main`。

## Dispatch pins

- e624、e625、e626、e627、e628、e629、e630：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 975b6c9
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e624-e629 @ 9a2e297）
- lane-status：primary（main ← integ/e624-e629 @ 9a2e297）release-cd-v6.0.0／PASS／code-reviewer，hop 6，commits 0，clean
### 已結案
- 第 1 波：E624–E627 經 PR #436 合進 `main`（紀錄 `.current/history/2026-12/e624/`..`e627/`）；第 2 波：E628 經 PR #439 合進 `main`（紀錄 `.current/history/2026-12/e628/`）。
- 第 3 波：E629 經 `integ/e624-e629` 合進 `main`（lane merge `c1e38206`），紀錄 `.current/history/2026-12/e629/`；lane 層 CI run 50718829813 綠；code-reviewer APPROVED T-E629-01..02，review_round 0，hop 4，sr_return 0。agent map 改了 13 處引用（14 個位置）、刪 Rulings index 的 release-spec 那行；生成區塊不變。無新發現、無配號。
### 待人類決定
- 6.0.0 發版（R8）：第 1–3 波都已合併；照 R8 另開一個 docs PR 在 `CHANGELOG.md` 的 `## [Unreleased]` 補上 E624–E629 的條目，再做 dry run、發 6.0.0。
- 第 4 波（E630，`SubagentStop` 取 token）照 R28 等 6.0.0 發布後由調節器開新的整合者；本清單在第 4 波結案前不結案。
- 合併後要重啟 primary 的 MCP server（補充規則 §5），下一次 `tw_*` 才跑合併後的程式。
- code-reviewer 的 optional 項（未開票）：`content/skill-qa-engineer.md:46` 改成 `45`（step 6 Record 第一項），可改引 `44-47` 或 `18-19` 涵蓋三份檔，屬改寫、未做。第 2 波留下的：`test/usage-accounting.test.mjs` 舊的 `t-hook-noop-*` 測試看平面路徑 `.current/usage.jsonl`，不論 hook 做什麼都會過；hook 的 transcript 備援在最新一筆 usage 四欄皆 0 時不再往前找；測試名 `t-hook-no-usage-anywhere-all-zeros` 仍帶「all-zeros」；`docs/install.md`、`docs/arming.md` 改過的兩行比周圍長、未重排。第 1 波留下的四項（`test/e262-architect-hop-order.test.mjs` W2 常數、`docs/tickets/E563.md` S2 Given、`docs/config.md:17`、`CONTRIBUTING.md`「Adding a gate」漏列 `documentedInProse`）。都未開票，要不要開由人類決定。
- 既有問題：`check:md-tables` 在 `docs/discussions/2026-12-16-role-guide-pm.md:40-47` 失敗（CI 不跑）；remote 仍留著已合併的 `integ/e601-e622`、`integ/e623`。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-20 | 人類 | 裁定 R1–R21（無 R11）、票檔 E624–E629、backlog 六列與波次表（第 1 波 E624、E625、E626、E627；第 2 波 E628 相依 E624；第 3 波 E629 相依其他五張） | `docs/discussions/2026-12-20-doc-staleness-sweep.md`（`## Wave table`、`## Approval`，spec-workshop 核准），commit `323e1b01`（PR #432 merge `4537ac6b`） |
| 2026-12-20 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（6 張票），核准的 6 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e623.md` | 本整合者 session |
| 2026-12-20 | 人類 | 裁定 R22：`docs/tickets/E563.md` 從 E627 移到 E625（E625 加 S11：E563 不再引用舊檔、S2 的驗證指向 CTS-11 新的完整測試名、S4 刪除；E627 移除 E563.md、S2 的 grep 排除它、S4 清單移除它）；本清單照改 e625、e627 兩列，以中途修 base 把本清單與兩張票送進 e625、e627 | `docs/discussions/2026-12-20-doc-staleness-sweep.md`（R22、`## Approval`），PR #434 merge `ac0871ef`；本整合者 session 人類回覆 |
| 2026-12-20 | 人類 | 裁決 E625：照 R22 與 main 上的 `docs/tickets/E625.md`（允許路徑含 `docs/tickets/E563.md`、新增 S11）續做——清掉票檔的 `## Open question`、status 改回；PM 把 S11 補進 cut（`docs/tickets/E563.md` 去掉舊檔引用、S2 的 Verification 改成 CTS-11 新的完整測試名、刪 S4），cut 經整合者預審 `close` 後照 manifest tier 自動核准，再走 qa → sr → code-reviewer | 本整合者 session（R22） |
| 2026-12-20 | 人類 | 裁決 E627：照 R22 與 main 上的 `docs/tickets/E627.md`（允許路徑不含 `docs/tickets/E563.md`、S2 的 grep 排除它、S4 清單不含它）續做——清掉票檔的 `## Open question`、status 改回、T-E627-06 移除 E563.md；改過的 cut 經整合者預審 `close` 後照 manifest tier 自動核准 | 本整合者 session（R22） |
| 2026-12-20 | 整合者 | 中途修 base（e627）：R22 fix 在 `origin/main`（PR #435 merge `2fe3ff13`）；`owners --range` 0 hit；lane 停票後 worktree 乾淨、branch = 回報 sha `4b9b2ffa`；`merge-tree` exit 0；`merge --no-ff origin/main` → `e77e6c33`，merge-invariants PASS、build、audit exit 0；`--resume-ruled e627 E627` | e627 to-integrator#1、to-lane#1 |
| 2026-12-20 | 人類 | e625 中途修 base 條件 4 不成立（`merge-tree` 預測 `docs/tickets/E625.md` 衝突）：由整合者在 e625 worktree 合併、逐 hunk 兩邊都保留 | 本整合者 session（回覆「整合者合併並保留兩邊」） |
| 2026-12-20 | 整合者 | 中途修 base（e625）：條件 1–3 成立（branch = 回報 sha `6904dffb`、worktree 乾淨、`owners` 0 hit）；`merge --no-ff origin/main` → `c764d632`，`docs/tickets/E625.md` 衝突兩邊原文都留（S11 在前、lane 的 Open question 在後，非實質解衝突），check-tickets 0 問題、merge-invariants PASS、build、audit exit 0；`--resume-ruled e625 E625` | e625 to-integrator#2 |
| 2026-12-20 | 整合者 | 派工：清單經 PR #433 合進 `main`（merge `e82d03c0`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票面允許路徑、`docs/lane-protocol.md`、補充規則、`scripts/lane-launch.mjs` 都在 `e82d03c0` tracked；完成定義每列有票；信箱 e624–e627 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-20 | 整合者 | cut 預審：e624（T-E624-01..05）、e626（T-E626-01..05）、e625（T-E625-01..05，R22 後加 T-E625-06）、e627（R22 版 T-E627-01..10）各自 `check --cut` exit 0、0 越界，每條 AC 都有實作 task，Gate Summary 無選項或 needs human ruling 項，回 `close`，manifest tier 自動核准 | e624、e626 to-integrator#1；e625 #1、#3；e627 #2 |
| 2026-12-20 | 整合者 | 5a：e624 @ `defd9de4`（CI run 50634753873）、e626 @ `f2b70c4a`（50636739968）、e625 @ `16a947f6`（50638653851）、e627 @ `978bf884`（50639125097）——`fanout check` 0 越界、證據 APPROVED 涵蓋全部 task、worktree 乾淨、無 `pending-tickets.md`、CI 綠；各回 `close` | 各 lane to-integrator 最後一封回報 |
| 2026-12-20 | 整合者 | 5b：`integ/e624-e629` 自 `main` `2fe3ff13` 開，依序 `--no-ff` 合 e625（`1ed5ea33`）、e624（`20a0bda6`）、e626（`277fca61`）、e627（`c8ad1c5f`），每次 merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突、無需 qa 重生共享生成物；`npm run build` 無 `dist/` 差異，`npm audit --audit-level=high`、`agc check`、`check:agent-map`、`check:transitions-sync` exit 0；E627 S2 grep 在合併後仍為 0。roll-up：e624 5 task／hop 4、e625 6／8、e626 5／4、e627 10／4，review_round 全 0。記帳：backlog E624–E627 done-mark、`check:bookkeeping` exit 0。code-reviewer 的 recommended／optional 項只列在 wave 報告，不開票 | 本檔 |
| 2026-12-21 | 人類 | 裁決 E628：照 R23、R24 與 main 上修過的 `docs/tickets/E628.md` 續做——lane 刪票檔的 `## Open question`、status 改回 `not started`；S1–S4 與其測試保留；新增 S6（找不到 usage 就不寫行，`t-hook-no-usage-anywhere-all-zeros` 列入 expected-red）、S7（三份文件說背景 `Agent` 派工煞車不計）；S5 改寫，S6、S7 建好後由人再跑一次。另：R25–R34 新增 E630，第 4 波，相依 E628、E629，6.0.0 之後 ship；E631 只記 backlog | `docs/discussions/2026-12-20-doc-staleness-sweep.md`（R23–R34、`## Approval` 2026-12-21，spec-workshop 核准），commit `b008d40a`（PR #437 merge `38b08e0d`） |
| 2026-12-21 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（7 張票），核准的 8 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0）；e630 列入 Lanes（波次 4）與 Dispatch pins（`opus`，沿用） | 本整合者 session |
| 2026-12-21 | 整合者 | e628 lane 層 5a（停票前）：branch @ `8407578f`、`fanout check` 0 越界、證據 APPROVED covers T-E628-01..03、worktree 乾淨、CI run 50642436664 綠；S5 人工驗收失敗（Agent 派工四欄全 0），lane 停於 `91d83ce8` | e628 to-integrator#3、#4 |
| 2026-12-21 | 人類 | e628 中途修 base 條件 2 不成立（`owners --range` 命中 `docs/agent-map.md`（e629，第 3 波未開）、`docs/backlog.md`（e627，第 1 波已結案））：照 mid-wave base fix 把 main 上修過的 `docs/tickets/E628.md` 送進 e628；e628 範圍切線改為 S1–S7 | 本整合者 session（人類指示「用 mid-wave base fix 把 main 上修改後的 docs/tickets/E628.md 送進 e628 lane」） |
| 2026-12-21 | 人類 | 驗收 E628：S5 通過（Claude Code v2.1.353）——臨時 workspace 設了 `tokenBudgetPerFeature`，hook 指向 lane worktree 的 `bin/agent-governance-usage-hook.mjs`、matcher `Agent\|Task`，以 `Agent` 工具派一次背景 Explore subagent；debug log 顯示 `PostToolUse:Agent` hook 執行完、status 0；`.current/` 下沒有產生 `usage.jsonl`，沒有四欄皆 0 的行 | 本整合者 session（人類回覆） |
| 2026-12-21 | 整合者 | 5a：e628 @ `da1991d8`（CI run 50715719255）——`fanout check` 0 越界、證據 APPROVED covers T-E628-01..06、票 status done、worktree 乾淨、無 `pending-tickets.md`、CI 綠；回 `close` | e628 to-integrator#7 |
| 2026-12-21 | 整合者 | 5b：`integ/e624-e629` 自 `main` `e28ad1af` 開，`--no-ff` 合 e628（`84b294c1`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突、無需 qa 重生共享生成物；`npm run build` 無 `dist/` 差異，`npm audit --audit-level=high`、`agc check`、`check:agent-map` exit 0；hook 第 166 行仍是 `appendUsageRecord`。roll-up：e628 6 task／hop 10／review_round 0（sr_return 1）。記帳：backlog E628 done-mark。code-reviewer 的 recommended／optional 項只列在 wave 報告，不開票 | 本檔 |
| 2026-12-21 | 整合者 | 派工第 3 波：接手 `handoff --check` exit 0（3 MOVED、0 DIFF）；Stage 3 核對 1–3 通過（E624–E628 已 done、E629 票檔 0 問題、`check:agent-map` exit 0、讀實際 map 的測試只有 `test/e562` S8 且只看結構；信箱 e629 建好、baseline 0）；`lane-launch.mjs` 啟動 e629 | 本整合者 session |
| 2026-12-21 | 整合者 | cut 預審：e629（T-E629-01..02）`check --cut` exit 0、0 越界，S1–S4 都有實作 task，Gate Summary 無選項或 needs human ruling 項；整合者以 `e82d03c0` 逐條比對與 PM 調查一致，另提醒範圍兩端都要對回；回 `close`，manifest tier 自動核准 | e629 to-integrator#1 |
| 2026-12-21 | 整合者 | 5a：e629 @ `003746e5`（CI run 50718829813）——`fanout check` 0 越界、證據 APPROVED covers T-E629-01..02、worktree 乾淨、無 `pending-tickets.md`、CI 綠；回 `close` | e629 to-integrator#2 |
| 2026-12-21 | 整合者 | 5b：`integ/e624-e629` 自 `main` `975b6c90` 開，`--no-ff` 合 e629（`c1e38206`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突、無需 qa 重生共享生成物；`npm run build` 無 `dist/` 差異，`npm audit --audit-level=high`、`agc check`、`check:agent-map`、`check:transitions-sync` exit 0。roll-up：e629 2 task／hop 4／review_round 0。記帳：backlog E629 done-mark、`check:bookkeeping` exit 0。code-reviewer 的 optional 項只列在 wave 報告，不開票 | 本檔 |
| 2026-12-21 | 人類 | 第 4 波（E630）暫緩：調節器開窗時 6.0.0 尚未發布（最新 tag `v5.3.0`、R8 的 CHANGELOG docs PR 未開），照 `prAutoMerge` 合併會讓 E630 進 6.0.0、違反 R28；選 A——先做 R8 的 CHANGELOG PR、dry run、發 6.0.0，再由調節器開第 4 波。本 session 未啟動任何 lane | 本整合者 session（人類回覆「我選 A」），調節器信箱 to-lane#40 |
| 2026-12-21 | 整合者 | 派工第 4 波：暫緩條件已解除（6.0.0 已發布，tag `v6.0.0`、PR #443 merge `8f014f61`，R28 成立）；接手 `handoff --check` exit 0（3 MOVED、0 DIFF）；Stage 3 核對 1–3 通過（E630 擁有檔全部 tracked、票檔 0 問題、相依 E628、E629 已 done；完成定義由 e630 承擔；信箱 e630 建好、baseline 0）；`lane-launch.mjs` 啟動 e630 @ `8f014f61`。E630 `needs device or person: yes`，預期停在 `awaiting manual verification` 由人類驗收 | 本整合者 session |
| 2026-12-21 | 人類 | 驗收 E630：S8 通過（Claude Code v2.1.353）——臨時 workspace 設 `tokenBudgetPerFeature`，hook 依 lane 分支新版 install 指南註冊在 `SubagentStop`（無 matcher）、指向 lane worktree 的 `bin/agent-governance-usage-hook.mjs`；以 `Agent` 工具派一次背景 Explore subagent；`usage.jsonl` 新增一行，四欄 6／3169／47874／26949，與 transcript 依 `message.id` 手算的總和相同（3 則回覆，每個 id 各 1 行，這次未用到跨行去重） | 本整合者 session（人類回覆） |
| 2026-12-21 | 整合者 | cut 預審：e630（T-E630-01..03，PM 加 S10 歸 qa re-baseline）`check --cut` exit 0、13 token 0 越界，S1–S10 都有實作 task（S8 人工驗收），Gate Summary 無選項或 needs human ruling 項；整合者另查逐字讀 coord-06 那句的測試只有 e618 pin 與 compose golden（皆在擁有欄）；回 `close`，manifest tier 自動核准 | e630 to-integrator#1、to-lane#1 |
| 2026-12-21 | 整合者 | 5a：e630 停票前 @ `89e6e0f5`（CI run 50728388683）、驗收後 @ `8f2a3328`（CI run 50737335697）——`fanout check` 0 越界、證據 APPROVED covers T-E630-01..03、票 status done、worktree 乾淨、無 `pending-tickets.md`、CI 綠；回 `close` | e630 to-integrator#2、#3 |
| 2026-12-21 | 整合者 | 5b：`integ/e624-e629` 自 `main` `8f014f61` 開，`--no-ff` 合 e630（`4b508798`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突、共享生成物（compose golden、context-budget、agent map）都在 e630 擁有欄、無需 qa 重生；`npm run build` 無 `dist/` 差異，`npm audit --audit-level=high`、`agc check`、`check:agent-map`、`check:transitions-sync` exit 0；hook 第 169 行是 `appendUsageRecord`。roll-up：e630 3 task／hop 4／review_round 0。記帳：backlog E630 done-mark、`check:bookkeeping` exit 0。code-reviewer 的 recommended（同一 `message.id` 多行時取第一行；S8 實測每個 id 只有一行，未驗到跨行去重）與 optional 項只列在 wave 報告，不開票 | 本檔 |
