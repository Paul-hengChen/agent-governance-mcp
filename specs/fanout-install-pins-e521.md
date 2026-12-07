# Fan-out: E521 安裝 pin、測試不讀文件、v5 文件翻新（E521–E538，三個波次）
base: 3b36863d    integration branch: integ/install-pins-e521
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：第 1 波（E521、E522）已經 wave PR 合進 `main`；第 2 波（E523–E531）已合進 `integ/install-pins-e521`，經 wave PR 合進 `main`；下一個要開的是第 3 波（E532–E538），由調節器在第 2 波 PR 合併後開新整合者。未發版；v5.1.0 等全部合併後才發版（R9）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-07-install-pins-e521.md」，2026-12-07）。票面以 `docs/tickets/E521.md`–`docs/tickets/E538.md` 與討論紀錄的裁定 R1–R28 為準、不重開；波次表在 spec-workshop 核准（討論紀錄 *核准* 一列，PR #297 merge `85b40ffa`）。每個波次一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-07）
- `main` = `85b40ffa`（PR #297）；`git worktree list`：只有 primary；`git status` 乾淨。本清單經 PR 合進 `main` 後，lane 由該 merge sha 開，`base:` 改為該 sha（記帳 commit 時一起 commit）。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- E521：在 `85b40ffa` 的 scratch 複本把 `docs/install.md` 十處 pin 改 `#v5.0.0`、SOP 第 27、43 行加 `docs/install.md`，跑所有讀 `content/skill-release-engineer.md` 或 `docs/install.md` 的 31 支測試（783 個）：真正的紅只有 `test/e394-release-sop.test.mjs` 的 `L:E67a`（在 allowed paths，R5）；另 4 個紅（e234 AC16、e258b AC14、e299 AC12、E66 Partition）是 scratch 複本不是 git repo 造成，與改動無關。會執行 release `start`／`prepare` 的測試：`test/e405-release-runner.test.mjs`、`test/e394-release-script.test.mjs`、`test/e463-release-gh-checks.test.mjs` 在 allowed paths；`test/e432-judge-report-checks.test.mjs` 的 fixture 沒有 README、`start --dry-run` 只斷言非 `PRECONDITION_NOT_PASS`、`prepare` 停在 pre-input 檢查，都在新檢查之前，不受影響。其他讀 `scripts/release.mjs` 原文的測試比對拉取、staging、PR 流程的片段，不在 E521 改的 `bumpVersionFiles` 與 383-385 行。
- E522：只新增兩個檔案，沒有讀者。
- 第 2 波：只改測試檔與 done 票的 Verification 行；第 3 波：在第 2 波刪光讀文件的測試後才改文件，`MIGRATION_HINT` 的行為測試在 E537 allowed paths。兩波的讀者檢查由該波整合者在 Stage 3 前置核對時對當時的 `main` 重做。
- 同一波次的 allowed paths 兩兩不交集（討論紀錄 *波次表* 檢查）；共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）只有 e521 的 `content/skill-release-engineer.md`（第 1 波）。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e521 | E521 | feat/e521-install-pins | ../agent-governance-mcp-lanes/e521 | `docs/install.md`、`scripts/release.mjs`、`content/skill-release-engineer.md`、`test/e405-release-runner.test.mjs`、`test/e394-release-script.test.mjs`、`test/e463-release-gh-checks.test.mjs`、`test/e394-release-sop.test.mjs`、`specs/e521-*.md`、`.current/e521/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E521——`docs/install.md` 十處 pin 改 `#v5.0.0`（R4）；`bumpVersionFiles` 一起改 install 的 pin、缺 pin 以 `VERSION_INCOHERENT` 停（R2）；prepare 前置檢查同時看 install（R3）；release-engineer SOP 第 27、43 行加 install（R5，共用生成物，SOP ≤ 15000 bytes）；三個 release fixture 寫 `docs/install.md`（S1–S6）。不做：install 其他措辭（E532）、staging 清單、release notes 來源；不重開裁定 | 無 | 1 |  |
| e522 | E522 | feat/e522-check-doc-reads | ../agent-governance-mcp-lanes/e522 | `scripts/check-doc-reads.mjs`、`test/e522-check-doc-reads.test.mjs`、`specs/e522-*.md`、`.current/e522/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E522——新增 `scripts/check-doc-reads.mjs`，列出讀 repo 文件原文的測試檔，exit 0／1／2（R11、R23、R28）；其測試以假測試檔驗證（S1–S6）。S5 以 lane 開工時的 `test/` 為準。不做：刪改任何現有測試（E523–E531）、全 `test/` 的守門測試（E538）；不重開裁定 | 無 | 1 |  |
| e523 | E523 | feat/e523-doc-reads-guides | ../agent-governance-mcp-lanes/e523 | `test/e114-cut-approval-inheritance.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e391-prompt-audit-stale-facts.test.mjs`、`test/e393-builder-judge-core.test.mjs`、`test/e395-claude-md-tail.test.mjs`、`test/e432-judge-report-checks.test.mjs`、`test/e436-stale-handoff-paths.test.mjs`、`test/e457-doc-numbers.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e489-pr-host.test.mjs`、`docs/tickets/E481.md`、`docs/tickets/E489.md`、`specs/e523-*.md`、`.current/e523/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E523——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E523 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e524 | E524 | feat/e524-doc-reads-config | ../agent-governance-mcp-lanes/e524 | `test/e289-config-key.test.mjs`、`test/e291-start-link-locations.test.mjs`、`test/e292-config-sister-repos.test.mjs`、`test/e342-config-doc-wording.test.mjs`、`test/e422-ticket-dir-config.test.mjs`、`test/e443b-config-ancestry.test.mjs`、`test/e465-config.test.mjs`、`test/e490-wave-done-host.test.mjs`、`test/e498-pr-auto-merge.test.mjs`、`test/e512-config-key-cleanup.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`docs/tickets/E465.md`、`docs/tickets/E490.md`、`docs/tickets/E498.md`、`specs/e524-*.md`、`.current/e524/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E524——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E524 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e525 | E525 | feat/e525-doc-reads-install-scans | ../agent-governance-mcp-lanes/e525 | `test/agc-feature-lifecycle.test.mjs`、`test/e234-hygiene-scan.test.mjs`、`test/e258b-comment-scan.test.mjs`、`test/e259-comment-scan-limits.test.mjs`、`test/e444-claude-local-adapter.test.mjs`、`test/e447-served-text.test.mjs`、`test/e504-hyphen-ticket-id.test.mjs`、`specs/e525-*.md`、`.current/e525/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E525——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E525 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e526 | E526 | feat/e526-doc-reads-lane-a | ../agent-governance-mcp-lanes/e526 | `test/e177a-manifest.test.mjs`、`test/e246-mailbox-teardown.test.mjs`、`test/e262-architect-hop-order.test.mjs`、`test/e286-integrator-trust-and-git.test.mjs`、`test/e289-render-addendum.test.mjs`、`test/e290-lane-protocol-generic.test.mjs`、`test/e294-lane-enterworktree.test.mjs`、`test/e295-hop-cap-and-sop-halves.test.mjs`、`test/e296-manifest-tier.test.mjs`、`specs/e526-*.md`、`.current/e526/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E526——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E526 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e527 | E527 | feat/e527-doc-reads-lane-b | ../agent-governance-mcp-lanes/e527 | `test/e329-integrator-sop-followups.test.mjs`、`test/e349-integrator-repo-facts.test.mjs`、`test/e351-lane-protocol-gaps.test.mjs`、`test/e355-integrator-generic-wording.test.mjs`、`test/e383-lane-ledger-worktree.test.mjs`、`test/e385-worktree-evidence.test.mjs`、`test/e416-filing-bar.test.mjs`、`test/e430-mailbox-outside-lane.test.mjs`、`test/e471-ticket-bookkeeping.test.mjs`、`test/e499-batch-rebaseline.test.mjs`、`test/e508-fresh-session.test.mjs`、`docs/tickets/E471.md`、`docs/tickets/E479.md`、`docs/tickets/E499.md`、`specs/e527-*.md`、`.current/e527/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E527——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E527 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e528 | E528 | feat/e528-doc-reads-tickets | ../agent-governance-mcp-lanes/e528 | `test/e422-ticket-format-doc.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e426-ticket-scenarios-fixed.test.mjs`、`test/e427-ticket-format-doc.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e455-ticket-checker-strict.test.mjs`、`test/e513-ticket-rules.test.mjs`、`test/e513-trial.test.mjs`、`docs/tickets/E513.md`、`specs/e528-*.md`、`.current/e528/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E528——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E528 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e529 | E529 | feat/e529-doc-reads-release-a | ../agent-governance-mcp-lanes/e529 | `test/e130-lane-default.test.mjs`、`test/e164-e167-content.test.mjs`、`test/e166-template-defers-staging.test.mjs`、`test/e18-write-provenance.test.mjs`、`test/e297-main-protected-sop.test.mjs`、`test/e394-release-sop.test.mjs`、`test/render-structure.test.mjs`、`test/verify-release.test.mjs`、`specs/e529-*.md`、`.current/e529/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E529——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E529 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e521, e522 | 2 |  |
| e530 | E530 | feat/e530-doc-reads-release-b | ../agent-governance-mcp-lanes/e530 | `test/release-staging.test.mjs`、`test/feature-lease.test.mjs`、`test/e394-release-script.test.mjs`、`test/e405-release-docs.test.mjs`、`test/e463-release-gh-checks.test.mjs`、`test/e248-relative-mailbox-header.test.mjs`、`test/pixel-perfect-design-coverage.test.mjs`、`test/pixel-perfect-visual-compare.test.mjs`、`test/qa-visual-skill-split.test.mjs`、`test/baseline-manifest-gate.test.mjs`、`test/pixel-gate-attestation.test.mjs`、`test/visual-evidence-gate.test.mjs`、`specs/e530-*.md`、`.current/e530/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E530——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E530 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e521, e522 | 2 |  |
| e531 | E531 | feat/e531-doc-reads-migration-sweeps | ../agent-governance-mcp-lanes/e531 | `test/e431-test-first-server-path.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e435-remove-old-path.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e462-stale-comments-wording.test.mjs`、`test/check-md-tables.test.mjs`、`test/e299-check-bookkeeping.test.mjs`、`test/e283-validate-handoff.test.mjs`、`test/e235b-relative-worktree.test.mjs`、`test/e443a-wave-columns.test.mjs`、`test/e92-e86-handoff-write-boundary.test.mjs`、`specs/e531-*.md`、`.current/e531/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E531——刪除擁有欄測試中讀 repo 文件原文的測試或斷言（R11、R12、R20），以假檔案取代以文件為輸入的行為測試（R11）；被刪測試若被 done 票的 Verification 行點名，改成不具名寫法並註明由 E531 刪除（R14）；驗收含 `node scripts/check-doc-reads.mjs <本票測試檔>` exit 0（R23）。不做：與文件無關的過時測試（R15）、文件本身；不重開裁定 | e522 | 2 |  |
| e532 | E532 | feat/e532-docs-install-arming-http | ../agent-governance-mcp-lanes/e532 | `docs/install.md`、`docs/arming.md`、`docs/http-mode.md`、`specs/e532-*.md`、`.current/e532/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E532——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。不做：README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e521, e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e533 | E533 | feat/e533-docs-config | ../agent-governance-mcp-lanes/e533 | `docs/config.md`、`specs/e533-*.md`、`.current/e533/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E533——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。不做：README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e534 | E534 | feat/e534-docs-claude-contributing | ../agent-governance-mcp-lanes/e534 | `CLAUDE.md`、`CONTRIBUTING.md`、`specs/e534-*.md`、`.current/e534/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E534——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。`CLAUDE.md` 的 `agc-adapter` 區塊原樣保留（R19）。不做：README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e535 | E535 | feat/e535-docs-architecture-schema | ../agent-governance-mcp-lanes/e535 | `docs/architecture.md`、`docs/schema-versions.md`、`specs/e535-*.md`、`.current/e535/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E535——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。不做：README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e536 | E536 | feat/e536-docs-lane-ticket-format | ../agent-governance-mcp-lanes/e536 | `docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`docs/ticket-format.md`、`specs/e536-*.md`、`.current/e536/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E536——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。`docs/ticket-format.md` 加「測試不讀文件」規則句（R13、R23）；addendum 維持獨立（R17）。不做：README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e537 | E537 | feat/e537-docs-release-retro-advisories | ../agent-governance-mcp-lanes/e537 | `docs/release-cd.md`、`docs/gate-retro-procedure.md`、`docs/dependency-advisories.md`、`.github/workflows/release.yml`、`docs/migration-v5.md`、`tools/transitions.ts`、`dist/tools/transitions.js`、`dist/tools/transitions.js.map`、`dist/tools/transitions.d.ts`、`dist/tools/transitions.d.ts.map`、`test/e32-e33-gate-hardening.test.mjs`、`test/e151-resume-of-rejection-hint.test.mjs`、`test/e431-test-first-server-path.test.mjs`、`test/e432-judge-report-checks.test.mjs`、`test/e435-remove-old-path.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e462-stale-comments-wording.test.mjs`、`test/qa-flow.test.mjs`、`specs/e537-*.md`、`.current/e537/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E537——照 R6、R24–R27 翻新擁有欄文件，只描述現行工具，刪除沿革；一次性指令檢查已知錯誤消失；`device-or-person` 情境：跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 PR／已 push 的 lane branch 讀完整份文件驗收（R18）。刪 `docs/migration-v5.md`、改 `MIGRATION_HINT` 與其行為測試、重建 `dist/tools/transitions.*`（R16）；`release.yml:4` 註解改 code-reviewer（R25）；gate retro 由 release-engineer 執行（R26）。不做：`CHANGELOG.md:33` 連結、README（R21）、`content/**`、`templates/`（R8）、歷史紀錄（R6、R7）；不重開裁定 | e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |
| e538 | E538 | feat/e538-no-doc-reads-guard | ../agent-governance-mcp-lanes/e538 | `test/e538-no-doc-reads.test.mjs`、`specs/e538-*.md`、`.current/e538/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E538——新增測試，對整個 `test/` 跑 `scripts/check-doc-reads.mjs` 須 exit 0（R13、R23）。不做：腳本本身（E522）；不重開裁定 | e521, e522, e523, e524, e525, e526, e527, e528, e529, e530, e531 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃。
- **共用生成物**：第 1 波由 e521 擁有 `content/skill-release-engineer.md`（不在 compose goldens 與 `test/context-budget.test.mjs` 內）；第 2、3 波沒有 lane 擁有。
- **跨波次的同一檔**：e529、e530 改 e521 也改的 release 測試；e537 改 e523、e531 也改的測試——不同波次，相依已記在相依欄，後一波從合併後的 `main` 開。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。刪測試票（第 2 波）由 qa-engineer 刪改測試，sr-engineer 確認無須實作；翻新票（第 3 波）的 `device-or-person` 情境照 lane-protocol §3 停在 `stopped — awaiting manual verification`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-install-pins-e521.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e521`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/install.md` 十處 pin 為 `#v5.0.0`；發版腳本 bump 與 prepare 檢查涵蓋 install；release-engineer SOP 兩行（E521 S1–S6） | e521 | ✓（第 1 波） |
| 檢查腳本列出讀文件的測試檔（E522 S1–S6） | e522 | ✓（第 1 波） |
| 第 2 波每張刪除票的測試檔以檢查腳本 exit 0；done 票 Verification 行改不具名（R14） | e523–e531 | ✓（第 2 波） |
| 現行參考文件翻新、人類讀過驗收（R6、R18、R24–R27）；`docs/migration-v5.md` 刪除、`MIGRATION_HINT` 更新（R16） | e532–e537 | ✓（第 3 波） |
| 整個 `test/` 跑檢查腳本 exit 0（R13、R23） | e538 | ✓（第 3 波） |
| 改文件不讓測試變紅（R10、R11） | e523–e531 刪讀者、e538 守門 | ✓（第 2、3 波） |
| 每波合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 3 波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- 每次 merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/`（e537 改 `tools/transitions.ts`）。
- 本清單無拆出的接線票。

## 合併順序
1. 第 1 波：`integ/install-pins-e521` 自當時的 `main` 開 ← `--no-ff` e521（共用生成物）→ e522，每次之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/install-pins-e521`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/install-pins-e521` → 回報調節器 wave-done 1。
2. 第 2 波：同上，e523 → … → e531 照 lane 名順序。
3. 第 3 波：同上，e532 → … → e538；翻新票待人類驗收後才合併。

## Dispatch pins
- e521：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e522：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e523：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e524：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e525：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e526：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e527：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e528：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e529：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e530：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e531：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e532：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e533：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e534：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e535：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e536：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e537：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e538：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 735d77e
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/install-pins-e521 @ ef58fea）
- lane-status：primary（main ← integ/install-pins-e521 @ ef58fea）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 2 波：e523–e531 都經 code-reviewer APPROVED（e528 第 2 輪）、lane 層 CI 綠，`--no-ff` 合進 `integ/install-pins-e521` 無衝突；已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e523/` … `.current/history/2026-12/e531/`。沒有未配號的新發現。合併後 `node scripts/check-doc-reads.mjs test/*.test.mjs` 已 exit 0。
- roll-up（取自 lane report）：e523 2 task、hop 4、review_round 0；e524 2、4、0；e525 1、4、0；e526 1、4、0；e527 2、4、0；e528 2、7、1；e529 1、4、0；e530 1、4、0；e531 2、4、0。
- 審查與 lane 的建議項（列出、不開票）：幾個保留下來的斷言只比對測試常數（e395 AC-E395-5、e443b A2-21、e351、e355、e430 AC2、e499 S2）；數個測試檔頭註解已過時（e351、e443b、e499、e431:884、e453:2，後兩者第 3 波 e537 會動到）；`test/fixtures/e463/doc-paragraphs.json` 已無測試讀取；e290 `renderHere()` 可改寫佔位 addendum；`agc check` 註解長度提示。
### 待人類決定
- 第 3 波（E532–E538）已在本清單核准，由調節器在本波 PR 合併後開新整合者，不需另外裁定；E532–E537 有人工驗收（`stopped — awaiting manual verification`）。
- 上列建議項要不要另開清理票（整合者建議：不開；只比對常數的斷言可在之後的 R15 回合一併清理）。
- 整合者在本波收尾時誤用 `git stash drop`（Constitution §6 禁用），丟棄的只是自己未 commit、寫壞的清單編輯；見 Decisions。
- v5.1.0 發版：全部三波合進 `main` 後，重切 v5.1.0 的發版 cut。
### 進行中的背景工作
無

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-07 | 人類 | 票 E521–E538、裁定 R1–R28、波次表（第 1 波 E521、E522；第 2 波 E523–E531；第 3 波 E532–E538） | `docs/discussions/2026-12-07-install-pins-e521.md`（*核准* 一列，spec-workshop 核准），commit `4b74dc8e`，PR #297 merge `85b40ffa` |
| 2026-12-07 | 整合者 | Stage 1：18 條 lane、三個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；共用生成物只在 e521（第 1 波）；無重劃、無拆票 | 本檔 |
| 2026-12-07 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（18 張票），核准的 77 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `85b40ffa` 之上） | 本檔 |
| 2026-12-07 | 整合者 | cut 預審：e522（`ff8221cf`，to-lane#2）、e521（`23056e16`，to-lane#1）都以 `close` 收；每個情境都有實作 task、`check --cut` exit 0；兩條 lane 照 manifest tier 自動核准 | 本檔；各 lane to-integrator#1 |
| 2026-12-07 | 整合者 | lane 層核對：e521 `d4869269`（T-E521-01..06 APPROVED、16 檔 0 越界）CI 綠 run 47753875995；e522 `27f91dd6`（T-E522-01 APPROVED、11 檔 0 越界）CI 綠 run 47754196863；兩條都工作目錄乾淨、無新發現、票檔 status 已由 lane 改 done。e522 審查三項建議（不開票，列在本波報告）：無法解析的測試檔以 exit 1 結束且不印列（應為 exit 2，與 E538 相關）、腳本 787 行超出 `task_size`（審查接受為不可分的一支腳本）、兩段過長的檔頭註解（`agc check` 提示） | 本檔；e521 to-integrator#3、e522 to-integrator#2 |
| 2026-12-07 | 整合者 | 合併：`integ/install-pins-e521` 自 `main` `3b36863d` 開，`--no-ff` e521 → `f9762246`、e522 → `020b11f0`，皆無衝突、每次之後 merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0（兩個註解長度提示）；done-mark E521、E522（not yet released），`check:bookkeeping` OK | 本檔 |
| 2026-12-07 | 整合者 | 第 2 波接手：`fanout.mjs handoff --check` exit 0（只有合併後預期的 MOVED）；派工前核對 1–3 通過（票檔、擁有路徑、`scripts/check-doc-reads.mjs` 在 `main` `735d77ea`、DoD 對應無空格）；九條 lane 的信箱建立後才啟動 `lane-launch.mjs`，同時開 3 條 | 本檔 |
| 2026-12-07 | 整合者 | 第 2 波 cut 預審：e523（`7a312725`）、e524（`a4ac241d`）、e525、e526（`46e13482`）、e527（`17d1ec51`）、e528（`333086de`）、e529（`2ddde1c7`）、e530（`98ad1e15`）、e531（`0ecd3eb4`）都以 `close` 收，`check --cut` 皆 exit 0、每個情境都有 task；九條照 manifest tier 自動核准。lane 自己找出、票面未列但同屬「讀文件」的讀取（e526 AC15 own spec、e528 e426 AC9 等）照票的總規則一併刪除；保留只比對測試常數的斷言（S2 字面）照收 | 本檔；各 lane to-integrator#1 |
| 2026-12-07 | 整合者 | lane 層核對（皆工作目錄乾淨、0 越界、無新發現）：e523 `21526e93` CI 47759457986、e524 `6524186c` CI 47760217299、e525 `bb6f665a` CI 47758863313、e526 `94877122` CI 47761172010、e527 `1452b076` CI 47762630164、e528 `146be5f3` CI 47764711988（review 第 1 輪 CHANGES_REQUESTED、第 2 輪 APPROVED）、e529 `4f1e9702` CI 47764614888、e530 `8e24e470` CI 47765916727、e531 `e080e0cb` CI 47767394767，全部綠 | 本檔；各 lane to-integrator#2 |
| 2026-12-07 | 整合者 | 合併：`integ/install-pins-e521` 自 `main` `735d77ea` 開，`--no-ff` e523 → e531 照 lane 名順序，皆無衝突、每次之後 merge-invariants PASS；E523、E527、E528、E530 的 lane 把票檔 `status` 留在 `not started`，由整合者在整合分支改成 `done`（lane 已結束，票檔 status 屬 lane 記帳，整合者在 5b 有設定票檔狀態的前例）；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0；done-mark E523–E531（not yet released），`check:bookkeeping` OK；`check-doc-reads.mjs test/*.test.mjs` 已 exit 0 | 本檔 |
| 2026-12-07 | 整合者 | 收尾時一次寫壞清單的 `## 接手步驟`（比對到完成定義表裡的同名字串），整合者以 `git stash push` 加 `git stash drop` 丟棄該未 commit 編輯；`git stash drop` 是 Constitution §6 禁用的指令，被丟棄的只有整合者自己剛寫壞的那份編輯（可由 `fanout.mjs handoff --closing` 重新產生），沒有其他內容遺失；記錄於此並列入待人類決定 | 本檔 |
