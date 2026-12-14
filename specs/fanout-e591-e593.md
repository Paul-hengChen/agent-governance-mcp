# Fan-out: E591、E592、E593（gate 觸發檢討後續）
base: c9b5df02    integration branch: integ/e591-e593
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-14。第 1 波（E591、E593）經 PR #378 進 `main`；第 2 波（E592）merge `7a499d87` 合進 `integ/e591-e593`，經第 2 波 PR 進 `main`。例外：無。不發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-14-gate-retro-followups.md」，2026-12-14）。票面以 `docs/tickets/E591.md`、`docs/tickets/E592.md`、`docs/tickets/E593.md` 與討論紀錄的裁定 R1–R21 為準、不重開。兩個波次，每波一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-14）

- `main` = `origin/main` = `99080673`（PR #375，E589、E590 已合進）；E591 的 `depends on: [E589]` 成立。`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地或 remote 的 `feat/*` branch（remote 只剩已合併的 `docs/*` 與 `integ/e589-e590`）。
- primary handoff 停在 `release-cd-v5.2.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與上一份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-*.md` 中狀態行以 `狀態：已結案` 開頭的只有 `specs/fanout-e589-e590.md`，與本清單同一 commit 刪除。

### 讀者測試

- 整合者，2026-12-14，在 `99080673`。
  - E593：用 `agc trial` 在 `content/coord-02-host-dispatch.md` 尾端暫加一行 `Red-test manifest:` 文字（近似票面的改動，放在 fence 外），build 後跑讀 coord-02 或 teamwork prompt 的 34 個測試檔：4 個紅——`test/context-budget.test.mjs` AC8（teamwork bundle cap，允許路徑內）、`test/skill-manifest.test.mjs` t-golden-byte-identity（golden 在允許路徑內）、`test/e43-test-file-ask-at-dispatch.test.mjs` t-e43-coord02-rule-is-target-conditional（試改把行放在 fence 外才紅；票面要求放在 fence 內），以及 `test/e517-coord-batch-stop-lease.test.mjs` S3。e517 S3 不在允許路徑內，但它不釘數值：它讀 `test/context-budget.test.mjs` 的 teamwork cap 再自己重量，要求標題 cap = 斷言 cap = 重量的大小、且只有一行 `// E517 re-baseline:`。所以 E593 把 cap 重訂為**剛好等於**重量的大小（零餘裕，標題與斷言同值、不動 E517 那行）時它維持綠，不用改測試檔；這條寫進 e593 的範圍切線。
  - E591：grep `test/` 中提到 `visual_round`、`VISUAL_ROUND`、`NON_QA_COMPLETED_TASKS_REJECTED`、handoff 版本 17、registry 數 33 的檔，比對票的允許路徑。路徑外的命中都是輸入用的原始 handoff fixture（`visual_round: 0`；`tools/handoff-parse.ts` 只取具名欄位）、`.mjs` 裡傳給 `resolvePrdPath` 的物件字面值、或對 `content/const-08` 與 SOP 文字的否定檢查（`e16`、`e393`、`phase-0-5-sop`、`reviewer-completed-tasks-gate`），E591 不改那些文字。與票面的測試影響調查一致；未跑測試（程式改動，無法 trial）。
- 共用生成物（補充規則 §2）：第 1 波 `docs/agent-map.md` 只歸 e591（擁有生成來源 `gates/registry.ts`、`tools/handoff-orchestrator.ts`）；`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` 只歸 e593。地圖的生成區塊只讀 registry，不讀 `content/coord-*.md`，所以 E593 不會讓地圖過期；E593 加的行在 coord-02 第 9 行之後，地圖引用的 `:8`、`:9` 不動，`:22-25` 下移一行由 E592 修（票面第 5 點）。第 2 波 e592 擁有 `content/**` 的四個檔、compose golden、`test/context-budget.test.mjs`、`docs/agent-map.md`，與第 1 波不同波，不衝突。
- `dist/**`：e591 改 `dist/gates/*`、`dist/tools/*`、`dist/schema/*`；e593 不改 `dist/`。
- 人工驗證：三張票都是 `needs device or person: no`，不會停在 `awaiting manual verification`。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e591 | E591 | feat/e591-retire-visual-round | ../agent-governance-mcp-lanes/e591 | `gates/registry.ts`、`gates/pipeline.ts`、`tools/transitions.ts`、`tools/handoff-orchestrator.ts`、`tools/handoff-types.ts`、`tools/handoff-parse.ts`、`tools/handoff-write.ts`、`tools/storage.ts`、`tools/storage-sqlite.ts`、`tools/metrics.ts`、`tools/gate-stats.ts`、`schema/versions.ts`、`schema/migrations-handoff.ts`、`scripts/summarize-metrics.mjs`、`dist/gates/*`、`dist/tools/*`、`dist/schema/*`、`docs/agent-map.md`、`docs/schema-versions.md`、`docs/architecture.md`、`docs/gate-retro-procedure.md`、`CLAUDE.md`、`test/e591-*.test.mjs`、`test/drift-skew.test.mjs`、`test/cut-approval-gate.test.mjs`、`test/dispatch-pins.test.mjs`、`test/e114-cut-approval-inheritance.test.mjs`、`test/e116-archive-on-feature-change.test.mjs`、`test/e123b9-lane-flip.test.mjs`、`test/e183-summarize-metrics-lane.test.mjs`、`test/e22-stale-notify.test.mjs`、`test/e23-evidence-schema.test.mjs`、`test/e26-gate-stats.test.mjs`、`test/e295-hop-cap-and-sop-halves.test.mjs`、`test/e308-single-source-tier-enum.test.mjs`、`test/e35-pipeline-order.test.mjs`、`test/e419-retired-write-mechanisms.test.mjs`、`test/e424-per-scenario-acceptance.test.mjs`、`test/e431-test-first-server-path.test.mjs`、`test/e432-judge-report-checks.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e435-remove-old-path.test.mjs`、`test/e448-judge-evidence-checks.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e461-sr-return-rag-cleanup.test.mjs`、`test/e462-stale-comments-wording.test.mjs`、`test/e509-batch-stop-lease.test.mjs`、`test/error-code-contract.test.mjs`、`test/handoff-migration.test.mjs`、`test/handoff-versioning.test.mjs`、`test/hop-count-transitions.test.mjs`、`test/qa-flow.test.mjs`、`test/repro-first-gate.test.mjs`、`test/schema-versions.test.mjs`、`test/skill-evolution-v3.11.test.mjs`、`test/stale-dispatch-detection.test.mjs`、`test/success-metrics.test.mjs`、`test/visual-gate-e2e.test.mjs`、`test/visual-round-sqlite.test.mjs`、`test/visual-round-transitions.test.mjs`、`test/writestate-options-object.test.mjs`、`specs/e591-*.md`、`.current/e591/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`gates/lease-override.ts`、`gates/cut-approval.ts`、`gates/scope-decision.ts`、`tools/registry.ts`、`bin/**`、其他 `scripts/**`、其他 `test/**` | 做：E591——移除 `VISUAL_ROUND_EXCEEDED`、`VISUAL_ROUND_CAP`(`_EXPORTED`)；handoff 移除 `visual_round`、`visual_rounds_total`，schema 17→18 加刪欄 migration；`computeNewRound` 保留 `prev_visual_round` 位置、刪尾端 `prev_visual_rounds_total`；SQLite 欄留著不讀、schema 維持 2；metrics 去掉 visual 項；`tw_gate_stats` 加舊名→新名對照表（一筆）；地圖生成區塊用 `npm run agent-map` 重產、手寫引用手改（S1–S8，裁定 R2、R5、R12、R16、R17、R21）。不做：其他 visual code（E420）；`qa_round`；改寫舊 sidecar；`content/**` | 無 | 1 |  |
| e593 | E593 | feat/e593-red-test-manifest-brief | ../agent-governance-mcp-lanes/e593 | `content/coord-02-host-dispatch.md`、`test/context-budget.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/e593-*.test.mjs`、`specs/e593-*.md`、`.current/e593/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、其他 `content/**`、其他 `test/fixtures/compose-golden/**`、`dist/**`、`tools/**`、`gates/**`、`prompts/**`、`bin/**`、`scripts/**`、其他 `test/**` | 做：E593——Dispatch Brief Template 的 fence 內、`Test-file placement:` 行之後加一行 `Red-test manifest:`，點名 `qa_reports/expected-red_<feature>.txt` 與 `qa_reports/no-new-test_<feature>.txt`、含刪除型票；fence 後段落加一句同形式的「僅 qa-engineer 派工時出現」（`ONLY when`）；新文字不以反引號寫 gate code（S1–S4，裁定 R13）。重產 monolith golden；teamwork bundle cap 重訂為**剛好等於**重量的大小（標題與斷言同值，加一行既有格式的 re-baseline 註解，不動 `// E517 re-baseline:` 那行），否則 `test/e517-coord-batch-stop-lease.test.mjs` S3 會紅。不做：qa、sr SOP；檢查本身；manifest 骨架工具 | 無 | 1 |  |
| e592 | E592 | feat/e592-fold-lease-scope-codes | ../agent-governance-mcp-lanes/e592 | `gates/registry.ts`、`gates/lease-override.ts`、`gates/cut-approval.ts`、`gates/scope-decision.ts`、`tools/handoff-orchestrator.ts`、`tools/transitions.ts`、`tools/registry.ts`、`tools/handoff-types.ts`、`dist/gates/*`、`dist/tools/*`、`content/const-08-chain-31-mid.md`、`content/skill-pm.md`、`content/constitution-rationale.md`、`docs/agent-map.md`、`docs/architecture.md`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`test/e592-*.test.mjs`、`test/context-budget.test.mjs`、`test/cut-approval-gate.test.mjs`、`test/e26-gate-stats.test.mjs`、`test/e308-single-source-tier-enum.test.mjs`、`test/e35-pipeline-order.test.mjs`、`test/e419-retired-write-mechanisms.test.mjs`、`test/e424-per-scenario-acceptance.test.mjs`、`test/e431-test-first-server-path.test.mjs`、`test/e432-judge-report-checks.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e448-judge-evidence-checks.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e462-stale-comments-wording.test.mjs`、`test/e509-batch-stop-lease.test.mjs`、`test/error-code-contract.test.mjs`、`test/feature-lease.test.mjs`、`test/qa-flow.test.mjs`、`test/visual-evidence-gate.test.mjs`、`test/e128-blocked-self-loop-repro.test.mjs`、`test/e128-orchestrator-blocked-repair.test.mjs`、`test/fixtures/compose-golden/constitution-monolith.txt`、`test/fixtures/compose-golden/hook-full.txt`、`test/fixtures/compose-golden/build-full-design.txt`、`test/fixtures/compose-golden/build-full-design-fd.txt`、`test/fixtures/compose-golden/build-full-nondesign.txt`、`test/fixtures/compose-golden/build-full-nondesign-fd.txt`、`specs/e592-*.md`、`.current/e592/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、其他 `content/**`、其他 `test/fixtures/compose-golden/**`、`bin/**`、`scripts/**`、其他 `test/**` | 做：E592——無 audit note 的 lease override 回 `FEATURE_LEASE_HELD`（hint 點名 `lease-override:`），`gates/lease-override.ts` 保留；移除 pipeline 第 2 步與 `SCOPE_DECISION_REQUIRED`，design-armed 時 cut approval 步一併要求 scope decision、兩者都缺回一次並列出兩者；registry 32→30、pipeline 17→16 步；served text 與文件照票面第 4、5 點改，地圖生成區塊重產（S0–S7，裁定 R6、R7、R18、R19、R20）。teamwork／constitution cap 若移動，照 `e517` S3 的規則重訂為剛好等於重量的大小。不做：`DISPATCH_PIN_TIER_REJECTED`（R19）、`EXTERNAL_REFS_UNRESOLVED`（R9）、visual code（E420） | e591, e593 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：三張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- **`docs/agent-map.md`**：第 1 波歸 e591（擁有生成來源），第 2 波歸 e592（同理）；兩條都需要它，所以分在不同波次（補充規則 §2）。
- **`content/**`、compose golden、`test/context-budget.test.mjs`**：第 1 波歸 e593，第 2 波歸 e592。
- `CLAUDE.md`：e591（`:79`）與 e592（`:47,61`）不同波。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e591-e593.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內（E591 檔案多，PM 要拆成多個 task）。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e591`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `VISUAL_ROUND_EXCEEDED`、`VISUAL_ROUND_CAP` 消失，registry 32（E591 S1） | e591 | ✓（第 1 波） |
| handoff 17→18 migration 刪 visual 欄、新寫入不帶 visual 欄（E591 S2、S3） | e591 | ✓（第 1 波） |
| `computeNewRound` 其他計數不變、metrics 去 visual 項、SQLite 不受影響（E591 S4、S5、S7） | e591 | ✓（第 1 波） |
| `tw_gate_stats` 舊名算到新名、退役 code 仍列 `unregistered`（E591 S6） | e591 | ✓（第 1 波） |
| 地圖 `check:agent-map` exit 0（E591 S8、E592 S7） | e591、e592 | ✓（各自波次） |
| Dispatch Brief Template 有 `Red-test manifest:` 行、僅 qa-engineer 派工時出現（E593 S1、S2） | e593 | ✓（第 1 波） |
| teamwork bundle cap 重訂、served code set 與 golden 一致（E593 S3、S4） | e593 | ✓（第 1 波） |
| 兩者都缺回一次 `CUT_APPROVAL_REQUIRED`；未 audit 的 override 回 `FEATURE_LEASE_HELD`；scope decision 由 cut approval 步檢查（E592 S0–S5） | e592 | ✓（第 2 波） |
| 兩個 code 消失、registry 30、pipeline 16 步（E592 S6） | e592 | ✓（第 2 波） |
| 合併後 `npm audit --audit-level=high`、`agc check`、`check:md-tables`、`check:agent-map` exit 0、CI 綠 | 整合者（5b，每波） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c，每波） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/e591-e593` 自當時的 `main` 開 ← `--no-ff` e593（共用生成物 lane）→ e591，每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/e591-e593` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：由調節器開的新整合者照 `接手` 執行；e592 自第 1 波合併後的 `main` 開。

## Dispatch pins

- e591、e592、e593：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 9bd4eed
- 目標分支對 origin：一致
- git status：1 項： M .current/_primary/handoff.md
- worktree：primary（main ← integ/e591-e593 @ be4a56d）
- lane-status：primary（main ← integ/e591-e593 @ be4a56d）release-cd-v5.2.0／In_Progress／release-engineer，hop 5，commits 0，dirty
### 已結案
- 第 1 波：E591（e591，merge `476faade`）、E593（e593，merge `5edfd833`），經 PR #378 進 `main`；lane 層 CI run 49273546866、49267846862 綠。
- 第 2 波：E592（e592，merge `7a499d87`）合進 `integ/e591-e593`（自 `main` `9bd4eedb` 重開），經第 2 波 PR 進 `main`；lane 層 CI run 49283674000 綠；cut 經整合者預審 `close` 後照 manifest tier 自動核准，sr_return 1 次（計畫內的 golden／cap 重訂），review_round 0。
- 三條 lane 都已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/e591/`、`.current/history/2026-12/e592/`、`.current/history/2026-12/e593/`；worktree、branch、信箱、視窗已清；無新發現、無未配號的發現。
- 批次摘要：E591、E592、E593 done；無停票、無代理決定；新增情境 3 個（E592 S8–S10，只改基準：`test/e591-retire-visual-round.test.mjs`、`test/e499-batch-rebaseline.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`）。
- 本清單所有波次已完成，不再有下一個波次。
### 待人類決定
- 是否發版：E589–E593、E580–E585 合進 `main` 後都未發版。
- 合併後要重啟 primary 的 MCP server：`GATE_REGISTRY` 30 筆、pipeline 16 步、handoff schema 18。
- primary 的 `.current/_primary/handoff.md` 在本 session 被改寫且未 commit：schema 17→18（預期，E591 的 migration），但同時少了 `next_role` 與 `dispatched_at` 兩欄；E591 的 17→18 migration 只刪 visual 欄，寫入來源未查明，要不要查。
- 審查 recommended／optional 要不要開票（整合者不開）：`docs/qa-flow-enforcement-architecture.md:313` 仍寫 `visual_round`、`VISUAL_ROUND_EXCEEDED` 與 17-step；`test/context-budget.test.mjs:1003-1004` 註解仍寫舊 cap 9727／7815（斷言正確）；`test/e453-served-text-v5.test.mjs` 對 `content/constitution-rationale.md` 的特例略放寬檢查；`gates/lease-override.ts:5` 註解偏長；`tools/handoff-orchestrator.ts:341` 註解 9 行、新測試檔頭註解超過 `agc check` 建議的 7 行；`tools/transitions.ts` 的 `TransitionRequest.prev_visual_round?` 仍保留；E593 新句未用 target-conditional 一詞。
- 工具缺陷要不要開票（第 1 波）：lane 停票時寫入不合法 YAML 的 status 行，`lane-launch` 讀不到停票，`--resume-ruled` 被拒。
- 舊 drift：primary 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），交人類手動或下次 release 加進 `driftBaselineIds`。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-14 | 人類 | 波次表（第 1 波 E591、E593，第 2 波 E592 依賴兩者，排在 E589 合進 `main` 之後）、裁定 R1–R21、票檔 E591、E592、E593 | `docs/discussions/2026-12-14-gate-retro-followups.md`（*Approval* 列，spec-workshop 核准），commit `8bb4e3e8`，PR #374 merge `758f72da` |
| 2026-12-14 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 2 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。三張票各一條 lane，無併 lane、無拆票 | 本檔；`docs/discussions/2026-12-14-gate-retro-followups.md` |
| 2026-12-14 | 整合者 | 派工：清單經 PR #376 合進 `main`（merge `c9b5df02`），同一 commit 刪掉狀態行為 `狀態：已結案` 的 `specs/fanout-e589-e590.md`；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面引用的檔在 `c9b5df02` 都在（`tools/transitions.ts:391,627,634`、`schema/versions.ts:8` = 17、registry 33 筆、`docs/agent-map.md` 263 行且 `check:agent-map` exit 0、`content/coord-02-host-dispatch.md:3-17`）；票面的 `test/context-budget.test.mjs:682` 實際在 `:680`、`tools/handoff-orchestrator.ts:1512` 是 `computeNewRound(` 呼叫的下一行附近，由 lane PM 以實際行為準；`test/e591-*`、`test/e593-*` 尚不存在；完成定義每列都對到票；信箱 `e591`、`e593` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e593 E593 cut（`74fe1b83`）0 越界、S1/S2 由 T-E593-02、S3/S4 由 T-E593-03（qa 重產 golden、cap 剛好等於重量，多一次 sr→qa 回退）實作，回 `close`；e591 第一版 cut（`db6d861b`）T-E591-05 碰 6 個原始碼檔超過 `task_size`，要求拆分，新版（`8d3a4db8`）拆成 05＋09 後回 `close` | e591 to-integrator#1–#2、to-lane#1–#2；e593 to-integrator#1、to-lane#1 |
| 2026-12-14 | 人類 | 裁決 E591：在 `main` 的 `.current/.config.json` 設 `cutApprovalAutoTier.allowSchemaChange: true`（常設，之後含 schema 變更的 cut 也可在整合者預審 `close` 後照 manifest tier 自動核准），經 PR 合進 `main` 後併入 e591，lane 重開並沿用已預審 `close` 的 cut（`8d3a4db8`）；e591 停票原因是 manifest tier 條件 (5)（schema 17→18、`allowSchemaChange` 未設），整合者 Stage 1 漏看 | 整合者 session，2026-12-14（e591 to-integrator#3–#4） |
| 2026-12-14 | 整合者 | 中途修 base：設定改動經 PR #377 合進 `main`（merge `f5401c96`）；e591 五個條件皆成立——`merge-base --is-ancestor` 0、`fanout owners --range` 0 命中、lane 已停且 worktree 乾淨（`1f509741`）、`merge-tree` exit 0（git 2.39）；`merge --no-ff origin/main` 得 `3004b044`，merge-invariants PASS、`npm run build` 無差異、`npm audit --audit-level=high` exit 0 | 本檔；e591 worktree |
| 2026-12-14 | 人類 | e591 重開改由人類在 lane 視窗（window 16992）直接貼指示：lane 停票時寫的 `docs/tickets/E591.md` status 行值含「: 」不是合法 YAML，啟動器讀不到停票、把兩封停票回報計入 report floor，`--resume-ruled e591 E591` 被拒（`not recorded finished`）。指示內容：status 改回 `not started` 並 commit、沿用 cut `8d3a4db8` 照 manifest tier 核准、跑 v5 鏈到 PASS、收工寄 lane report。啟動器的 floor 行為列入波次報告 | 整合者 session，2026-12-14 |
| 2026-12-14 | 整合者 | 5a：e593 回報核對通過——`feat/e593-red-test-manifest-brief` @ `2a1268ed`、`fanout check` 15 檔 0 越界、證據 APPROVED（T-E593-01..03）、worktree 乾淨、無新發現；teamwork cap 20134→20213；CI run 49267846862 綠；回 `close`。optional（新句未用 target-conditional 一詞、新測試檔頭註解 10 行）只列入波次報告 | e593 to-integrator#2、to-lane#2 |
| 2026-12-14 | 整合者 | 5a：e591 回報核對通過——`feat/e591-retire-visual-round` @ `55884e3d`、`fanout check` 117 檔 0 越界、證據 APPROVED（T-E591-01..09）、worktree 乾淨、無新發現；sr_return 1 次（e453 AC9、error-code-contract AC-5 與票面衝突，qa 在允許路徑內重釘）；CI run 49273546866 綠；回 `close`。recommended（`docs/qa-flow-enforcement-architecture.md:313` 仍寫 visual_round）與 optional 只列入波次報告、不開票 | e591 to-integrator#5–#7、to-lane#5 |
| 2026-12-14 | 整合者 | 5b：`integ/e591-e593` 自 `main` `f5401c96` 開，`--no-ff` 依序合 e593（`5edfd833`）、e591（`476faade`），每次 merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 皆 exit 0。roll-up：e591 9 task、e593 3 task，每條 hop 6／14、review_round 0／4，evidence agrees | 本檔 |
| 2026-12-14 | 整合者 | 第 2 波接手與派工：`handoff --check` exit 0（0 DIFF、3 MOVED，PR #378 合併所致）；調節器 `step` = `integrator-open`、第 2 波。Stage 3 核對 1–3 通過：e592 擁有欄的既有檔在 `main` `9bd4eedb` 都在（`test/e592-*`、`specs/e592-*` 為新檔），`GATE_REGISTRY` 32 筆、pipeline 17 步、兩個待移除 code 仍在、`check:agent-map` exit 0；票面行號因 E591 位移（如 orchestrator lease 分支在 `:357`），由 lane PM 以實際行為準；完成定義第 2 波兩列對到 e592；信箱 `e592` 建立並 armed（baseline 0）；由啟動器自 `main` `9bd4eedb` 開 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e592 E592 cut（`7f3e9d8b`，T-E592-01..12）`fanout check --cut` exit 0、0 越界、3 個 re-baseline（`test/e591-retire-visual-round.test.mjs`、`test/e499-batch-rebaseline.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`，由票檔追加的 S8–S10 點名）；S0–S10 每條都有實作 task、每個 task 在 `task_size` 內、無 schema 變更、非 design-armed，回 `close` | e592 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e592 回報核對通過——`feat/e592-fold-lease-scope-codes` @ `c87ce384`、`fanout check` 87 檔 0 越界（3 個 re-baseline 由 S8–S10 點名）、證據 APPROVED（T-E592-01..12）、worktree 乾淨、無新發現；sr_return 1 次（計畫內的 T-10..12）；CI run 49283674000 綠；回 `close`。recommended／optional（context-budget 註解舊值、e453 特例、註解長度）與 `docs/qa-flow-enforcement-architecture.md:313` 只列入波次報告 | e592 to-integrator#5、to-lane#2 |
| 2026-12-14 | 整合者 | 5b（第 2 波）：`integ/e591-e593` 自 `main` `9bd4eedb` 重開，`--no-ff` 合 e592（`7a499d87`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`check:bookkeeping`、`agc check` 皆 exit 0。roll-up：e592 12 task、hop 6／14、review_round 0／4，evidence agrees。backlog：E592 標 done，E591、E593 改為引用 PR #378 | 本檔 |
