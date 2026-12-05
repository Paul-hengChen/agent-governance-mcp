# Fan-out: 20 張未開工票的合併波次（E483、E499–E510、E511a–f、E512，五個波次）
base: 501035a5    integration branch: integ/merged-waves
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：第 1 波（E511a–f、E483、E502、E503、E504、E512）已合進 `integ/merged-waves`，經本波 PR 進 `main`；下一個要開的是第 2 波（E500、E505、E509），由調節器開新的整合者。未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-05-merged-waves.md」，2026-12-05）。票面以 `docs/tickets/<id>.md` 與六份來源討論紀錄的裁定為準、不重開；合併波次表與 R1–R6 在 spec-workshop 核准（討論紀錄 *核准* 一列，commit `27cb3f4e`，PR #268 merge `cfe73efd`）。每個波次一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-05）
- `main` = `origin/main` = `cfe73efd`（PR #268）。`git worktree list`：只有 primary；`git status` 乾淨；`../agent-governance-mcp-lanes/` 下沒有 worktree，`_mailbox/` 是空的。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- 第 1 波（整合者派唯讀查證子代理，2026-12-05，在 `cfe73efd`）：逐票讀情境與 Context，以檔案路徑、模組名、匯出函式名與改到的字串 grep 讀者，分整檔比對與部分值比對兩類；E483、E502、E503、E504、E512 另在 scratch 複本套用近似改動跑測試（base 5177 測試 0 fail；E502、E504、E512 全套 0 fail；E483 的 `e427-*` 16/16；E503 與 fanout、lane-status、conductor、launcher 相關的 1376 測試全過）。11 張票都沒有 allowed paths 以外會紅的測試；11 張票的 allowed paths 兩兩不交集（glob 以 `git ls-files` 展開）。
- 邊界（寫法要避開，不改清單）：`test/e292-integrator-sop.test.mjs:109-111` 讀 `test/e178a-integrator-role.test.mjs` 原始碼、要求 `stage4Layers` 字面留著（e511e 照票面保留即可）；`test/e234-hygiene-scan.test.mjs`（約 :528）掃整個已追蹤樹，任何新文字不得含絕對路徑或主機完整網址；e512 的 `host` 一節不得以 "The conductor (the `conductor` MCP prompt" 開頭一行（`test/e490-wave-done-host.test.mjs:549`）、不得出現 `tracker`／`write-back`（`test/e428-tracker-mirror.test.mjs:502`），且 Conductor 一節仍緊接 `prAutoMerge` 一節（`test/e498-*:259`）；e504 之後 `## Sprint-3` 會解析成 lane `sprint-3`，`test/drift-archived-tasks.test.mjs:377/409` 仍綠（該 lane 的 `tasks.md` 不存在）。
- E511a–f 改到的舊票檔（`docs/tickets/E466.md` 等）沒有測試讀；`test/fixtures/e466/skill-conductor.expected.md` 只被 `test/e466-prompt.test.mjs:32` 讀，兩者都在 e511a 擁有欄。
- 第 2–5 波：各波整合者派工前在含前幾波的 `main` 上重做（*整合後*）。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e511a | E511a | feat/e511a-conductor-sop-pins | ../agent-governance-mcp-lanes/e511a | `test/e474-question-relay.test.mjs`、`test/e476-origin-main-reads.test.mjs`、`test/e488-sop-reads.test.mjs`、`test/e490-wave-done-host.test.mjs`、`test/e493-launcher-precheck.test.mjs`、`test/e466-prompt.test.mjs`、`test/fixtures/e466/skill-conductor.expected.md`、`docs/tickets/E474.md`、`docs/tickets/E476.md`、`docs/tickets/E488.md`、`docs/tickets/E490.md`、`docs/tickets/E493.md`、`specs/e511a-*.md`、`.current/e511a/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511a——conductor SOP 的測試不再釘行數與行號（S1–S3），改成以內容定位、拿掉規則時仍會紅。只改測試與列出的舊票檔。不做：改 `content/**`；不重開裁定 | 無 | 1 |  |
| e511b | E511b | feat/e511b-integrator-sop-pins-1 | ../agent-governance-mcp-lanes/e511b | `test/e410-task-alias-content-tail.test.mjs`、`test/e443a-integrator-sop.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/e472-integrator-merge.test.mjs`、`test/e473-close-before-finish.test.mjs`、`docs/tickets/E466.md`、`docs/tickets/E472.md`、`docs/tickets/E473.md`、`specs/e511b-*.md`、`.current/e511b/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511b——integrator SOP 第一組測試不再釘行數與行號（S1–S3）。只改測試與列出的舊票檔。不做：改 `content/**`；不重開裁定 | 無 | 1 |  |
| e511c | E511c | feat/e511c-integrator-sop-pins-2 | ../agent-governance-mcp-lanes/e511c | `test/e482-integrator-test-impact.test.mjs`、`test/e486-insertion-lane.test.mjs`、`test/e491-target-branch.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`docs/tickets/E482.md`、`docs/tickets/E486.md`、`docs/tickets/E491.md`、`docs/tickets/E492.md`、`docs/tickets/E494.md`、`specs/e511c-*.md`、`.current/e511c/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511c——integrator SOP 第二組測試不再釘行數與改動前文字（S1–S3）。只改測試與列出的舊票檔。不做：改 `content/**`；不重開裁定 | 無 | 1 |  |
| e511d | E511d | feat/e511d-integrator-sop-pins-3 | ../agent-governance-mcp-lanes/e511d | `test/e495-same-wave-deps.test.mjs`、`test/e496-checks-wait.test.mjs`、`test/e497-raw-text-tests.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e430-mailbox-outside-lane.test.mjs`、`docs/tickets/E495.md`、`docs/tickets/E496.md`、`docs/tickets/E497.md`、`specs/e511d-*.md`、`.current/e511d/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511d——integrator SOP 第三組測試拿掉行數、改動前文字與整檔雜湊（S1–S3）；`test/e497-raw-text-tests.test.mjs:127` 那條整行比對保留（討論紀錄 R5，第 3 波 E499 會重釘）。不做：改 `content/**`；不重開裁定 | 無 | 1 |  |
| e511e | E511e | feat/e511e-lane-protocol-pins | ../agent-governance-mcp-lanes/e511e | `test/e425-stop-ticket-batch.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e178a-integrator-role.test.mjs`、`specs/e511e-*.md`、`.current/e511e/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511e——lane protocol 的測試不再釘行號、段落大小與整段小節（S1–S3）。只改測試。不做：改 `docs/lane-protocol.md`、`content/**`；不重開裁定 | 無 | 1 |  |
| e511f | E511f | feat/e511f-last-line-pins | ../agent-governance-mcp-lanes/e511f | `test/e285-integrator-session-handoff.test.mjs`、`test/e286-integrator-trust-and-git.test.mjs`、`test/e290-lane-protocol-generic.test.mjs`、`specs/e511f-*.md`、`.current/e511f/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E511f——integrator 與 lane protocol 的測試不再釘最後一行、最後一節與整份標題清單（S1–S3）。只改測試。不做：改 `docs/**`、`content/**`；不重開裁定 | 無 | 1 |  |
| e483 | E483 | feat/e483-quoted-test-names | ../agent-governance-mcp-lanes/e483 | `scripts/scenario-results-node.mjs`、`test/e483-*.test.mjs`、`test/fixtures/e483/**`、`test/e427-scenario-results-node.test.mjs`、`test/e427-check-scenario-tests.test.mjs`、`specs/e483-*.md`、`.current/e483/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E483——CI 情境測試檢查找得到名稱含雙引號的測試（S1–S3）。提醒：`scripts/scenario-results-node.mjs` 是 E511 各票 S3 驗證用的 reporter；第 1 波合併後整合層用新版（審票 A5）。不做：改 `scripts/check-scenario-tests.mjs` 以外的 CI 設定；不重開裁定 | 無 | 1 |  |
| e502 | E502 | feat/e502-init-help | ../agent-governance-mcp-lanes/e502 | `bin/agc-init.mjs`、`test/e502-*.test.mjs`、`specs/e502-*.md`、`.current/e502/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E502——`agc init --help`／`-h` 印用法、什麼都不寫；不認得的參數是用法錯誤、在寫任何檔前結束（S1–S4、S2b）。不做：改其他子指令；不重開裁定 | 無 | 1 |  |
| e503 | E503 | feat/e503-origin-only-target | ../agent-governance-mcp-lanes/e503 | `tools/fanout-handoff.ts`、`tools/fanout-manifest.ts`、`dist/tools/fanout-handoff.*`、`dist/tools/fanout-manifest.*`、`test/e503-*.test.mjs`、`specs/e503-*.md`、`.current/e503/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E503——`fanout check`／`handoff` 接受只存在 origin 的目標分支，`origin/<b>` 指同一分支，本地分支仍優先，`handoff --check` 合併後讀成 MOVED（S1–S7）。不做：改 lane launcher、conductor；不重開裁定 | 無 | 1 |  |
| e504 | E504 | feat/e504-hyphen-ticket-id | ../agent-governance-mcp-lanes/e504 | `tools/lane-paths.ts`、`dist/tools/lane-paths.*`、`docs/install.md`、`test/e504-*.test.mjs`、`specs/e504-*.md`、`.current/e504/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E504——帶連字號的票號（如 `ABC-123`）解析成自己的 lane，既有結果不變，`agc feature start`／`finish` 接受，task 區段標題同規則，安裝說明示範此格式（S1–S6）。不做：改 lane 目錄結構；不重開裁定 | 無 | 1 |  |
| e512 | E512 | feat/e512-config-key-cleanup | ../agent-governance-mcp-lanes/e512 | `.current/.config.json`、`docs/config.md`、`test/e512-*.test.mjs`、`specs/e512-*.md`、`.current/e512/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E512——`.current/.config.json` 的 `driftBaselineIds` 拿掉不對應任何 task 列的 id、保留有對應的，其他 key 不變；`docs/config.md` 在 Conductor 一節後記載 `host` key（S1–S5）。不做：改 config 載入程式；不重開裁定 | 無 | 1 |  |
| e500 | E500 | feat/e500-rebaseline-unowned | ../agent-governance-mcp-lanes/e500 | `tools/fanout-manifest.ts`、`dist/tools/fanout-manifest.*`、`test/e500-*.test.mjs`、`test/e471-ticket-bookkeeping.test.mjs`、`test/e177a-check-cli.test.mjs`、`test/e296-manifest-tier.test.mjs`、`test/e178b-fanout-unmatched.test.mjs`、`test/e178b-cut-prereview.test.mjs`、`test/e390-check-recorded-base.test.mjs`、`test/e316-cut-heading-variants.test.mjs`、`test/e447-mode-off.test.mjs`、`test/e447-cut-reseed.test.mjs`、`specs/e500-*.md`、`.current/e500/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E500——`fanout check` 讓 lane 重設一個不歸它擁有、但新增情境會跑到的測試（S1–S7 等票面情境）。提醒：E500 在 E503 之後，收尾時加跑 `test/e503-*`（審票 A4）。不做：改 lane protocol 與 SOP（第 3 波 E499）；不重開裁定 | e503 | 2 |  |
| e505 | E505 | feat/e505-wave-done-prs | ../agent-governance-mcp-lanes/e505 | `tools/conductor.ts`、`dist/tools/conductor.*`、`content/skill-integrator.md`、`content/skill-conductor.md`、`test/fixtures/e466/integrator-relaunch.expected.md`、`test/fixtures/e466/skill-conductor.expected.md`、`test/e428-tracker-mirror.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/e466-prompt.test.mjs`、`test/e490-wave-done-host.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`test/e505-*.test.mjs`、`test/fixtures/e505/**`、`specs/e505-*.md`、`.current/e505/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E505——conductor 的 wave-done 檢查接受一個波次的每個 PR（S1–S9），兩份 SOP 同步。提醒：新測試不要凍結 conductor SOP 的 *Limits* 段（審票 A2）。不做：iTerm 逾時（第 3 波 E507）、換整合者（第 4 波 E506）；不重開裁定 | 無 | 2 |  |
| e509 | E509 | feat/e509-batch-stop-lease | ../agent-governance-mcp-lanes/e509 | `gates/feature-lease.ts`、`gates/registry.ts`、`tools/handoff-orchestrator.ts`、`dist/gates/feature-lease.*`、`dist/gates/registry.*`、`dist/tools/handoff-orchestrator.*`、`test/e509-*.test.mjs`、`specs/e509-*.md`、`.current/e509/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E509——批次 lane 停票時釋放 feature lease，讓同 lane 下一張票能開始；一般 Blocked、沒有原因的 Blocked、FAIL 仍持有（S1–S5）。不做：PASS 時的 open-task 檢查（第 3 波 E510）；不重開裁定 | 無 | 2 |  |
| e499 | E499 | feat/e499-batch-rebaseline | ../agent-governance-mcp-lanes/e499 | `docs/ticket-format.md`、`docs/lane-protocol.md`、`content/skill-integrator.md`、`content/skill-code-reviewer.md`、`content/skill-pm.md`、`content/const-08-chain-31-mid.md`、`test/e499-*.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e482-integrator-test-impact.test.mjs`、`test/e118-reviewer-ac-completeness.test.mjs`、`test/context-budget.test.mjs`、`test/fixtures/compose-golden/*`、`test/e497-raw-text-tests.test.mjs`、`specs/e499-*.md`、`.current/e499/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E499——批次 lane 對只需重設基準的測試直接重設、不停下找人：票格式、lane protocol、integrator、PM、code-reviewer 與憲法 §3.1 manifest tier 條件各加一段（票面 S1–S7）；照 R5 重釘 `test/e497-raw-text-tests.test.mjs`，照 R6 不釘 `docs/lane-protocol.md` 總行數。compose goldens 與 `test/context-budget.test.mjs` 只在本 lane 重產。不做：`fanout check` 程式（第 2 波 E500）；不重開裁定 | e500, e505 | 3 |  |
| e507 | E507 | feat/e507-iterm-timeout | ../agent-governance-mcp-lanes/e507 | `tools/lane-launch.ts`、`tools/conductor.ts`、`dist/tools/lane-launch.*`、`dist/tools/conductor.*`、`content/skill-conductor.md`、`test/fixtures/e466/skill-conductor.expected.md`、`test/e466-prompt.test.mjs`、`test/e507-*.test.mjs`、`test/fixtures/e507/**`、`specs/e507-*.md`、`.current/e507/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E507——iTerm 視窗呼叫 30 秒逾時，逾時的視窗檢查讀成 unknown、launcher 讓該 lane 繼續、conductor SOP 說繼續看（S1–S6）。提醒：新測試不要凍結 conductor SOP 的 *Limits* 段（審票 A2）。不做：換整合者（第 4 波 E506）；不重開裁定 | e505 | 3 |  |
| e510 | E510 | feat/e510-open-task-sibling | ../agent-governance-mcp-lanes/e510 | `gates/open-tasks.ts`、`tools/handoff-orchestrator.ts`、`dist/gates/open-tasks.*`、`dist/tools/handoff-orchestrator.*`、`test/e510-*.test.mjs`、`specs/e510-*.md`、`.current/e510/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E510——PASS 時的 open-task 檢查跳過同 lane 另一張票的列，本票自己的列仍擋（S1–S5）。不做：lease（第 2 波 E509 已做）；不重開裁定 | e509 | 3 |  |
| e506 | E506 | feat/e506-integrator-rotation | ../agent-governance-mcp-lanes/e506 | `content/skill-conductor.md`、`content/skill-integrator.md`、`test/fixtures/e466/skill-conductor.expected.md`、`test/fixtures/e466/integrator-relaunch.expected.md`、`test/e410-task-alias-content-tail.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e430-mailbox-outside-lane.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/e466-prompt.test.mjs`、`test/e472-integrator-merge.test.mjs`、`test/e473-close-before-finish.test.mjs`、`test/e474-question-relay.test.mjs`、`test/e476-origin-main-reads.test.mjs`、`test/e482-integrator-test-impact.test.mjs`、`test/e486-insertion-lane.test.mjs`、`test/e488-sop-reads.test.mjs`、`test/e490-wave-done-host.test.mjs`、`test/e491-target-branch.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e493-launcher-precheck.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`test/e495-same-wave-deps.test.mjs`、`test/e496-checks-wait.test.mjs`、`test/e497-raw-text-tests.test.mjs`、`test/e506-*.test.mjs`、`specs/e506-*.md`、`.current/e506/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E506——conductor 與 integrator SOP 在波次中途換整合者：重試、放棄、接手 launcher 而非重派、第 1 波不換、服務文字對 adopter 安全（S1–S7）。提醒：新測試不要凍結 conductor SOP 的 *Limits* 段（審票 A2）。不做：程式改動；不重開裁定 | e505, e507, e499 | 4 |  |
| e508 | E508 | feat/e508-fresh-session-per-ticket | ../agent-governance-mcp-lanes/e508 | `tools/lane-launch.ts`、`tools/fanout-manifest.ts`、`dist/tools/lane-launch.*`、`dist/tools/fanout-manifest.*`、`docs/lane-protocol.md`、`content/skill-integrator.md`、`test/e425-stop-ticket-batch.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e443a-*.test.mjs`、`test/e443b-*.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`test/fixtures/e443a/**`、`test/fixtures/e443b/**`、`test/e508-*.test.mjs`、`test/fixtures/e508/**`、`specs/e508-*.md`、`.current/e508/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E508——多票批次 lane 每張票換新 session：done 或停票都開下一個 session、只改狀態不結束、第一張票的 lane report 不結束 lane、最後一張結束（票面情境）。不做：conductor SOP（同波 e501）；不重開裁定 | e506, e507, e500, e499 | 5 |  |
| e501 | E501 | feat/e501-no-conductor-supplement | ../agent-governance-mcp-lanes/e501 | `content/skill-conductor.md`、`test/e501-*.test.mjs`、`specs/e501-*.md`、`.current/e501/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E501——conductor 不替整合者寫自己的補充規則，SOP 與凍結副本同步（S1–S2）。E501 落在已有 `test/e505-*`、`test/e506-*`、`test/e507-*` 的 base 上（審票 A2）。不做：integrator SOP（同波 e508）；不重開裁定 | e505, e506, e507 | 5 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：20 張票各一條 lane（與討論紀錄的試用 manifest 相同）；lane 名 = 票號小寫。同波的擁有欄兩兩不交集（逐對展開 allowed paths 比對）。
- **擁有欄 = 該票 allowed paths**，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。E511a–d 擁有欄列的舊票檔（`docs/tickets/E474.md` 等）照票面只改測試名稱的對應。
- **`content/**` 以檔案為單位**（前例 `specs/fanout-conductor-precheck.md`）：第 1 波沒有 lane 動 `content/**`；第 2 波 e505（`content/skill-integrator.md`、`content/skill-conductor.md`）；第 3 波 e499（`content/skill-integrator.md`、`content/skill-code-reviewer.md`、`content/skill-pm.md`、`content/const-08-chain-31-mid.md`）與 e507（`content/skill-conductor.md`）；第 4 波 e506（兩份 SOP）；第 5 波 e508（`content/skill-integrator.md`）與 e501（`content/skill-conductor.md`）。
- **共用生成物**：compose goldens 與 `test/context-budget.test.mjs` 只有第 3 波 e499 擁有。
- **跨波共有**（不同 `波次`，時間上不重疊）：`tools/fanout-manifest.ts`／dist（e503 → e500 → e508）；`tools/conductor.ts`／dist（e505 → e507）；`tools/lane-launch.ts`／dist（e507 → e508）；`tools/handoff-orchestrator.ts`／dist（e509 → e510）；`docs/lane-protocol.md`（e499 → e508）；`content/skill-integrator.md`（e505 → e499 → e506 → e508）；`content/skill-conductor.md`（e505 → e507 → e506 → e501）；第 1 波 E511a–f 改的 SOP 測試，在第 2–5 波由 e505、e499、e506、e508 再改（R7：E511 先做）。
- **常設規則：無主紅檔直接劃給該 lane（沿用人類 2026-11-25 在 `specs/fanout-pre-v5-w2.md` 採用的規則）**：只因本 lane 改動而紅、不在任何擁有欄也不在禁止欄的測試檔，整合者在 cut 預審時核對（base 上綠、本 lane 改動下紅）後劃給該 lane，記一列 Decisions（裁決者 `整合者`）。該檔不在票的 allowed paths 內時批次 lane 會停票——以寫法避開為先。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫每個情境的測試與 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作、不改 qa 的測試；code-reviewer 裁判、寫 PASS、`tw_complete_task`。只改測試的票（E511a–f）照常走主鏈：qa-engineer 寫、sr-engineer 確認沒有要建的、code-reviewer 裁判。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-merged-waves.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試，標明是上表讀者還是新發現的；禁止欄的檔紅了是寫法問題。
- 新的 SOP 文字寫進 cut 的 Copy / Strings。`content/**` 隨套件發給每個 adopter：不得引用只在本 repo 存在的路徑或裸票號。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e503`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄），並在最終 HEAD 跑 `node --test test/e234-hygiene-scan.test.mjs`。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| conductor 與 integrator SOP、lane protocol 的測試不再釘行數、行號、改動前文字、整檔雜湊、最後一行與標題清單（E511a–f 情境） | e511a–e511f | ✓（第 1 波） |
| CI 情境測試檢查找得到名稱含雙引號的測試（E483 情境） | e483 | ✓（第 1 波） |
| `agc init --help` 印用法、不認得的參數是用法錯誤（E502 情境） | e502 | ✓（第 1 波） |
| `fanout check`／`handoff` 接受只存在 origin 的目標分支（E503 情境） | e503 | ✓（第 1 波） |
| 帶連字號的票號解析成自己的 lane（E504 情境） | e504 | ✓（第 1 波） |
| config 的 `driftBaselineIds` 清理、`host` key 文件（E512 情境） | e512 | ✓（第 1 波） |
| `fanout check` 允許新增情境會跑到的未擁有測試重設基準（E500 情境） | e500 | ✓（第 2 波） |
| conductor wave-done 接受一個波次的每個 PR（E505 情境） | e505 | ✓（第 2 波） |
| 批次停票釋放 feature lease（E509 情境） | e509 | ✓（第 2 波） |
| 批次 lane 直接重設只需重設基準的測試（E499 情境） | e499 | ✓（第 3 波） |
| iTerm 視窗呼叫逾時、逾時讀成 unknown（E507 情境） | e507 | ✓（第 3 波） |
| PASS 時的 open-task 檢查跳過同 lane 另一張票的列（E510 情境） | e510 | ✓（第 3 波） |
| 波次中途換整合者（E506 情境） | e506 | ✓（第 4 波） |
| 多票批次 lane 每張票換新 session（E508 情境） | e508 | ✓（第 5 波） |
| conductor 不替整合者寫補充規則（E501 情境） | e501 | ✓（第 5 波） |
| 每波合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、全套 CI 綠 | 整合者（5b） | ✓ |
| 每張票 done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 5 波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 只有該 lane 擁有的輸出；改了 `.ts` 就重啟 primary 的 MCP server。
- 第 1 波合併後：整合層用 E483 的新 reporter（審票 A5）；E512 改的是 primary 的 `.current/.config.json`，合併後重讀。
- 後續每一波的整合者在派工前，於含前幾波的 `main` 上重做該波的測試影響檢查（整檔比對與部分值比對兩類）；會紅且不在 allowed paths 就送回票檔作者，不派工。

## 合併順序
1. 第 1 波：`integ/merged-waves` 自當時的 `main` 開 ← `--no-ff` e503 → e504 → e502 → e483 → e512 → e511a → e511b → e511c → e511d → e511e → e511f，每次之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/merged-waves`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/merged-waves` → 回報調節器 wave-done 1。
2. 第 2–5 波（各由接手的整合者）：同上；`integ/merged-waves` 自當時的 `main` 重開；有共用生成物的 lane 先合（第 3 波 e499）。

## Dispatch pins
- e511a：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e511b：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e511c：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e511d：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e511e：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e511f：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e483：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e502：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e503：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e504：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e512：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e500：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e505：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e509：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e499：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e507：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e510：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e506：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e508：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e501：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 13c4520
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/merged-waves @ 064c8f2）
- lane-status：primary（main ← integ/merged-waves @ 064c8f2）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：e503（E503）、e504（E504）、e502（E502）、e483（E483）、e512（E512）、e511a–e511f（E511a–f），11 條 lane 經本波 PR 進 `main`；lane 紀錄 `.current/history/2026-12/<lane>/`。
- 11 條 lane 都沒有新發現、沒有未配號的發現。
- roll-up：11 條 lane、30 個 task，每條 hop 4（上限 14）、code-reviewer 退回 0 次；e511d 因證據檔含絕對路徑被 CI 擋下一次、送回修正。
- 本波合併後尚未向調節器回報 wave-done：在本 PR 合併後由整合者回報 `wave-done 1`。
### 待人類決定
- 要不要發 v5.x：第 1 波 11 張票已合併未發版。
- 裁判列出、未開票的 recommended／optional 項，要不要開票：`test/e428-tracker-mirror.test.mjs` AC12 只掃 integrator SOP 的 C-IN1 列（SOP 其他地方新增的禁用詞不再被抓）；`test/e490-wave-done-host.test.mjs` 以整句規則句定位，只改寫該句會讓 E490 S8 紅；`test/e410-task-alias-content-tail.test.mjs` 全檔搜尋在一段文字出現兩次時刪掉一次仍綠；`test/e443a-integrator-sop.test.mjs` 的 `STAGE2_PREFIX` 仍整行比對 Stage 2；e512 的 S4 事實測試只要清單項中一句陳述該事實就算過；`agc check` 註解 advisory（多個測試檔頭註解超過 7 行、`tools/lane-paths.ts:104`、`tools/fanout-handoff.ts:533`、`bin/agc-init.mjs:444`）。
- 整合者的流程缺口（建議記入波次報告，不另開票）：lane launcher 照 manifest 的 `base:` 行開第 1 波，`base:` 沒在 manifest PR 合併後改成合併 sha，前三條 lane 缺 manifest，以中途修 base 補上（Decisions 2026-12-05）。
### 進行中的背景工作
無

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-05 | 人類 | 合併波次表（第 1 波 E511a–f、E483、E502、E503、E504、E512；第 2 波 E500、E505、E509；第 3 波 E499、E507、E510；第 4 波 E506；第 5 波 E508、E501）、裁定 R1–R6，以及依 R5、R6 對 E499 的修改 | `docs/discussions/2026-12-05-merged-waves.md`（*核准* 一列），commit `27cb3f4e` |
| 2026-12-05 | 整合者 | Stage 1：20 條 lane、五個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；`content/**` 以檔案為單位劃分；共用生成物只在第 3 波 e499；後續各波派工前重做測試影響檢查 | 本檔 |
| 2026-12-05 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（20 張票），核准的 15 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `cfe73efd` 之上） | 本檔 |
| 2026-12-05 | 整合者 | 中途修 base：lane launcher 第一次執行照 manifest 當時的 `base: cfe73efd` 開出 e511a、e511b、e511c，三條 lane branch 沒有本清單（PR #269 merge `501035a5`），manifest tier 條件 (2) 不成立。停 launcher、把 primary 的 `base:` 改成 `501035a5`（記帳 commit 時一起 commit）後重跑，其餘八條從 `501035a5` 開；三條已開的 lane 照 Stage 4 *Mid-wave base fix* 暫停、ack 後 `merge --no-ff origin/main`：e511a `7ba50cf8`、e511c `a36f81e0`、e511b `f28b0641`，五個條件都成立（`owners --range` exit 0、`merge-tree` exit 0、ack sha 等於 HEAD 且工作目錄乾淨、merge-invariants PASS、build 無 `dist/` 差異、audit exit 0） | 本檔；e511a、e511b、e511c to-lane 議題 `base-fix main@501035a5` |
| 2026-12-05 | 整合者 | 第 1 波 lane 層核對：11 條 lane 的 lane report 都對過 branch（sha、乾淨工作目錄、`fanout check` 0 越界、審查證據 APPROVED、無新發現），CI 綠——e511b `cc989e07` run 47541161048、e511a `fae141ad` 47541330971、e511c `c08dabf3` 47541354325、e511e `a4f8a722` 47543927387、e511f `06a2fb7a` 47544073087、e511d `8b795f7e` 47545112267、e483 `7270a8e9` 47545513499、e502 `8251c23f` 47547121324、e503 `df62ab7d` 47547380688、e504 `39b52e8b` 47548755266、e512 `30da8c86` 47548941494。e511d 第一次回報的 `ce1a314e` CI 紅（run 47544049662：三份審查報告含絕對暫存路徑，hygiene 測試擋下），送回後 lane 以後續 commit 改成類別描述再送 | 本檔；各 lane to-integrator |
| 2026-12-05 | 整合者 | cut 預審：e511a（T-E511A-01 估 10 檔）、e511c（T-E511C-01 估 9 檔）超過 `task_size`，送回拆分後 close；e503 的 T-E503-02 估 7 檔，其中只有兩個手寫原始檔、其餘是重建的 `dist/`，照此接受；e503 照票檔保留 S8（清單範圍切線寫 S1–S7 是簡寫） | 本檔；e511a、e511c、e503 to-lane |
| 2026-12-06 | 整合者 | 第 1 波合併：`integ/merged-waves` 自 `main` `13c45203`（PR #270 之後）開，`--no-ff` e503 → e504 → e502 → e483 → e512 → e511a → e511b → e511c → e511d → e511e → e511f，皆無衝突、每次之後 merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0；done-mark 11 張票、票檔 status 改 done，`check:bookkeeping` OK | 本檔 |
