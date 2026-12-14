# Fan-out: 第 1 波觀察的修正（E572–E579，三個波次）
base: 66d6216c    integration branch: integ/wave1-observations
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-14。人類核准 2026-12-12（spec-workshop 波次表）；第 1 波（E572、E573、E575、E576）經 PR #352 進 `main`（merge `9649ed25`）；第 2 波（e574：E574、E577）經 PR #353 進 `main`（merge `a13e1bc6`）；第 3 波（e578：E578、E579）合進 `integ/wave1-observations`（merge `18e272cb`，自 `main` `e8c8d16c`），經本波 PR 進 `main`。例外：第 3 波開波前清掉上一波 abandoned 的 e578 殘留（見 Decisions 2026-12-14）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-12-wave1-observations.md」，2026-12-13）。票面以 `docs/tickets/E572.md`..`E579.md` 與討論紀錄的裁定 R1–R16（E579 另依 `docs/discussions/2026-12-12-release-and-map-leftovers.md` R2、R5）為準、不重開。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 列，PR #349 merge `3807ba6a`；E579 併入第 3 波見 PR #350 merge `294858e2`）。每個波次各一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-13）

- `main` = `origin/main` = `294858e2`（PR #350）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。
- primary handoff 停在 `release-cd-v5.1.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試

- 整合者，2026-12-13，在 `294858e2`，讀票面並 grep `test/` 中讀各改動檔或改動字串的測試，未跑測試。各票票面已列出要移的釘；grep 結果：
  - E572（`OUT` 行加原因、自有票檔改從 lane branch 讀）：比對 `OUT  ` 整行的測試（`test/e178b-fanout-unmatched`、`test/e296-manifest-tier`、`test/e500-cut-rebaseline`、`test/e541-extensionless-root-path`、`test/e331-git-diff-failure`、`test/e177a-check-cli`）的輸入都不是 lane 自有票檔，改動部分不落在它們上；未驗證的是：fixture 把票檔只放在工作目錄、沒 commit 到 lane branch 的測試，改讀 branch 後行為可能不同——PM probe 跑全套時逐檔列出。
  - E573：讀 capture script 原始碼的是 `test/e90-golden-capture-completeness`（在 allowed paths）、`test/compose-equivalence`、`test/e514-no-shell-rm-rule`（只讀，不比對要改的段落；票面要求保留 `BUILD_MODES` 與呼叫形式）。
  - E575：`refRelaunchStopped` 字串只被 `test/e550-relaunch-after-sendback` 釘；`scripts/lane-launch.mjs:7` 的 `type: reply` 只被 `test/e465-config` 釘；`content/skill-integrator.md:165,167,188` 與 `docs/lane-protocol.md:68` 的整行釘在 `test/e550-rules-text`、`test/e552-rules-text`、`test/e425-stop-ticket-batch`，都在 allowed paths。`docs/lane-protocol.md:69`（待人工驗收）沒有整行釘；`test/e465-window`、`test/e424-per-scenario-acceptance` 只用 `awaiting manual verification` 這個狀態字串，不讀該行。
  - E576：沒有測試讀附錄文字（`test/e290-lane-protocol-generic` 只查檔案存在）。
- 共用生成物：`content/**` 第 1 波只歸 e575（`content/skill-integrator.md`），第 2 波只歸 e574；`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` 只在第 2 波歸 e574（integrator SOP 不在 compose golden 也不被 budget 量）；`docs/agent-map.md` 第 1、2 波沒有 lane 擁有、第 3 波歸 e578。
- `docs/agent-map.md` 的引用：`check:agent-map`（`pretest`）只查行存在。第 1 波各 lane 改的檔被地圖引用的最大行號：`docs/lane-protocol.md:177`（檔案正好 177 行）、`content/skill-integrator.md:206`、`tools/lane-launch.ts:921`、`tools/fanout-manifest.ts:2871`；這些檔不得短於所引行號。改了行號的引用由 E578 在第 3 波改指。
- `dist/**`：e572 只改 `dist/tools/fanout-manifest.*`、e575 只改 `dist/tools/lane-launch.*`；`scripts/*.mjs` 不編譯。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e572 | E572 | feat/e572-own-ticket-from-branch | ../agent-governance-mcp-lanes/e572 | `tools/fanout-manifest.ts`、`dist/tools/fanout-manifest.*`、`test/e471-ticket-bookkeeping.test.mjs`、`test/e500-check-rebaseline.test.mjs`、`test/e572-own-ticket-unparsed.test.mjs`、`specs/e572-*.md`、`.current/e572/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/tools/fanout-manifest.*` 以外的 `dist/**`、其他 `test/**` | 做：E572——`ownTicketFiles` 從 lane branch 的副本（`git show <branch>:<path>`）認出並解析 lane 自有票檔，不讀工作目錄；branch 上解析失敗的自有票檔仍算越界，`OUT` 行在路徑後兩個空格接上 `lookupTicketFiles` 已組好的解析原因；exit code 不變；多票 lane 測試（S1–S3，裁定 R2、R6）。`tools/fanout-manifest.ts` 不得短於 2871 行（地圖引用），`npm run check:agent-map` 保持 exit 0，不改地圖。不做：`check --cut`、`owners`、`waves`；第二張票 id 命名的報告（R9） | 無 | 1 |  |
| e573 | E573 | feat/e573-capture-stand-in | ../agent-governance-mcp-lanes/e573 | `scripts/capture-constitution-golden.mjs`、`test/e90-golden-capture-completeness.test.mjs`、`test/e573-capture-stand-in.test.mjs`、`specs/e573-*.md`、`.current/e573/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/**`、`prompts/**`、`test/fixtures/compose-golden/**`、`test/compose-equivalence.test.mjs`、其他 `test/**` | 做：E573——capture script 寫任何 fixture 前，把 checkout root 與其 realpath（長的先換，同 `test/compose-equivalence.test.mjs:24-32`）換成 `<AGC_INSTALL_ROOT>`；保留 `const BUILD_MODES = [...]` 與 `captureHook("<file>"`／`writeFixture("<file>"` 呼叫形式；S2 的測試在 scratch 副本上跑、自建 symlink（S1–S2，裁定 R3）。golden 內容不改：S1 就是跑 capture 後 `git diff --exit-code -- test/fixtures/compose-golden/`。不做：`fillInstallRoot`、equivalence 測試、golden 內容 | 無 | 1 |  |
| e575 | E575 | feat/e575-relaunch-accepted | ../agent-governance-mcp-lanes/e575 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`scripts/lane-launch.mjs`、`content/skill-integrator.md`、`docs/lane-protocol.md`、`test/e465-config.test.mjs`、`test/e550-relaunch-after-sendback.test.mjs`、`test/e550-rules-text.test.mjs`、`test/e552-rules-text.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e575-relaunch-accepted.test.mjs`、`specs/e575-*.md`、`.current/e575/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、其他 `content/**`、`dist/tools/lane-launch.*` 以外的 `dist/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、其他 `test/**` | 做：E575——`--relaunch <lane>` 接受每張停票都在 `stopped — awaiting manual verification` 且各有 `人類` Decisions 列以 `驗收 <id>` 接 `：` 或空格開頭（id 為完整 token）的 lane，從 primary 的清單讀列（同 `--resume-ruled`）；這種 lane 不要求 `reply`；新 session 的 prompt 帶每列全文，只把那些票的 `status:` 改 `done`、commit、送一份 lane 回報（R14）；其他 lane 照舊拒絕；`refRelaunchStopped` 改寫並移 `test/e550-relaunch-after-sendback.test.mjs:59` 的釘；`scripts/lane-launch.mjs:7` 加驗收情形並移 `test/e465-config.test.mjs` 的釘；`content/skill-integrator.md` 與 `docs/lane-protocol.md:69` 待人工驗收條寫明記 `驗收 <id>` 列並 `--relaunch`（S1–S6，裁定 R5、R12、R13、R14）。`content/skill-integrator.md:165` 與 `:167` 之間不得加段落（`test/e552-rules-text.test.mjs:47`）；`docs/lane-protocol.md` 不得少於 177 行、`content/skill-integrator.md` 不得少於 206 行、`tools/lane-launch.ts` 不得少於 921 行（地圖引用），`npm run check:agent-map` 保持 exit 0，不改地圖。不做：排隊（E577）、`--resume-ruled` 本身、地圖（E578） | 無 | 1 |  |
| e576 | E576 | feat/e576-addendum-scenario-check | ../agent-governance-mcp-lanes/e576 | `docs/lane-protocol-addendum.md`、`specs/e576-*.md`、`.current/e576/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`docs/lane-protocol.md`、`content/**`、`dist/**`、`scripts/**`、`.github/**`、`test/**` | 做：E576——附錄 §3 加一條：code-reviewer PASS 前的全套是 `npm run pretest` 後 `node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<file> test/*.test.mjs`，再跑 `node scripts/check-scenario-tests.mjs --results <file>`，exit 0 才 PASS；不多跑一次全套（S1，裁定 R7）。只改附錄；沒有測試讀附錄文字，S1 為 code-reviewer 照跑的指令情境。不做：通用 `docs/lane-protocol.md`、code-reviewer SOP、CI | 無 | 1 |  |
| e574 | E574、E577 | feat/e574-trial-and-launch-queue | ../agent-governance-mcp-lanes/e574 | `content/const-15-core-tail.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e516-spec-workshop-git-grant.test.mjs`、`test/e517-coord-batch-stop-lease.test.mjs`、`test/e269-budget-title-sync.test.mjs`、`tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`content/skill-integrator.md`、`docs/lane-protocol.md`、`test/e443b-scheduling.test.mjs`、`test/e552-resume-ruled-ticket.test.mjs`、`test/e550-relaunch-after-sendback.test.mjs`、`test/e550-rules-text.test.mjs`、`test/e552-rules-text.test.mjs`、`test/e507-iterm-timeout.test.mjs`、`test/e476-origin-main-reads.test.mjs`、`test/e577-launcher-request-queue.test.mjs`、`specs/e574-*.md`、`.current/e574/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、其他 `content/**`、`dist/tools/lane-launch.*` 以外的 `dist/**`、`scripts/**`、其他 `test/**` | 做：每張票的 spec 一律以 lane 名開頭（`specs/e574-<票>-*.md`，例如 `specs/e574-e577-queue.md`），才在 lane bookkeeping 內。（依序）E574——§6 *Sanctioned git operations* 條最後一句之後加一句：要試改再丟棄，用 `agc trial`；不提 `git stash`；仍為一行、不落在 `test/e297-main-protected-sop`、`test/e178a-integrator-role`、`test/e438-origin-fenced-labels` 釘的區段；用 E573 後的 capture script 重產 11 份 golden（不手補 stand-in）；四個含 const-15 的 budget cap 重定基準並加歷史註解（S1–S3，裁定 R4、R15）。E577——另一個 launcher run 持鎖時，`--relaunch`／`--resume-ruled` 在鎖旁寫請求檔、exit 0 說已排隊；執行中的 run 下一次輪詢照直接呼叫的檢查處理；結束前先處理剩下的請求；鎖記下清單路徑，清單不同（含舊鎖沒記清單）照今天的忙碌拒絕、不排隊；改寫 `content/skill-integrator.md:165,167` 與 `docs/lane-protocol.md:68` 的「等它結束再重跑」並移釘，改 E552 S3a（S1–S7、S5b，裁定 R8、R16）。`docs/lane-protocol.md` 不得少於 177 行，`npm run check:agent-map` 保持 exit 0，不改地圖。不做：hook 或 deny 規則、其他 §6 文字、排隊一般 run 或 `--close-finished`、驗收重開的檢查（E575） | e573, e575 | 2 |  |
| e578 | E578、E579 | feat/e578-agent-map-citations | ../agent-governance-mcp-lanes/e578 | `docs/agent-map.md`、`specs/e578-*.md`、`.current/e578/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`content/**`、`dist/**`、`test/**`、`scripts/**`、`bin/**`、`tools/**` | 做：每張票的 spec 一律以 lane 名開頭（`specs/e578-<票>-*.md`）。（依序）E578——地圖中指向 E572–E577 改動檔的每個 `file:line` 引用改指合併後的同一內容，只在合併後行為使句子錯時改句子（重開、排隊請求、`fanout check` 的票檔讀取）（S1–S2，裁定 R11）。E579——Lane lifecycle 的 `--abandoned` 句、fan-out 清單 Instance 改 `git show beb8be3a:` 形式、feature spec 條的 release 7a 句只在 tracked 時刪（S1–S3）。`npm run check:agent-map` exit 0、檔案 ≤ 102,400 bytes；兩張票都停在 awaiting manual verification，S1 由人類判。不做：Rulings index 行、其他地圖文字 | e572, e573, e574, e575, e576 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- **併 lane**（不是拆票，票面不變）：
  - e574 = E574 + E577：兩票都改 `content/**`（補充規則 §2 的共用生成物，每波只能一條 lane）；擁有欄 = 兩票 allowed paths 的聯集。E574 先、E577 後。討論紀錄 *Tickets and waves* 的 grouping note 已用 `fanout.mjs waves` 試過這個分組。
  - e578 = E578 + E579：兩票都只改 `docs/agent-map.md`（共用生成物）；E579 依討論紀錄放第 3 波 E578 的 lane。
- **跨波同檔**：`tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`content/skill-integrator.md`、`docs/lane-protocol.md`、`test/e550-*`、`test/e552-rules-text.test.mjs` 第 1 波歸 e575、第 2 波歸 e574（E577 相依 E575，第 2 波從合併 E575 後的 `main` 開）。
- **`dist/**`**：只給各 lane 自己原始碼的建置產物（`dist/tools/fanout-manifest.*`、`dist/tools/lane-launch.*`），與 allowed paths 一字不差；合併後重建，不手解。
- **多票 lane 的 spec 命名**：lane bookkeeping 只認 `specs/<lane>-*.md`，所以 e574 lane 的 E577 spec 寫成 `specs/e574-e577-*.md`、e578 lane 的 E579 spec 寫成 `specs/e578-e579-*.md`。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-wave1-observations.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e572`）；多票 lane 每張票各送一次 cut；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。
- **人類驗收的票**（E578 S1、E579 S1）：code-reviewer PASS 後停在 awaiting manual verification 並回報；人類判過後，整合者記 `驗收 <id>` 列（E575 合併後）以 `--relaunch` 開新 session 改 `done`。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `fanout check` 從 lane branch 讀自有票檔，解析失敗的 `OUT` 行帶原因，多票 lane 有測試（E572 S1–S3） | e572 | ✓（第 1 波） |
| capture script 自己寫 `<AGC_INSTALL_ROOT>`，primary 與 worktree 跑 capture 都不改 golden（E573 S1–S2） | e573 | ✓（第 1 波） |
| `--relaunch` 接受人類驗收過的停票 lane，新 session 只改 `done`、commit、回報；SOP 與 lane protocol 寫明（E575 S1–S6） | e575 | ✓（第 1 波） |
| 附錄 §3 要 code-reviewer 在 PASS 前跑情境檢查（E576 S1） | e576 | ✓（第 1 波） |
| §6 git 條指名 `agc trial`、golden 與 budget cap 相符（E574 S1–S3） | e574 | ✓（第 2 波） |
| 另一個 run 執行中時 `--relaunch`／`--resume-ruled` 排隊並被處理、不遺失、他清單照拒；SOP 與 lane protocol 不再說等（E577 S1–S7、S5b） | e574 | ✓（第 2 波） |
| 地圖引用改指合併後的行、`--abandoned`／Instance／7a 三句對上程式，通過檢查且在 cap 內（E578 S1–S2、E579 S1–S3） | e578 | ✓（第 3 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 3 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E572／E575 改的是 `scripts/fanout.mjs`／`scripts/lane-launch.mjs` 用的模組，不在 MCP server 路徑，不需重啟。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/wave1-observations` 自當時的 `main` 開 ← `--no-ff` e575（共用生成物 `content/**`）→ e572 → e573 → e576，每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/wave1-observations` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波（e574）、第 3 波（e578）：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）；e578 等人類驗收 S1 才合併。

## Dispatch pins

- e572、e573、e575、e576、e574、e578：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ e8c8d16
- 目標分支對 origin：一致
- git status：5 項： M docs/tickets/E552.md； M docs/tickets/E584.md；?? docs/discussions/2026-12-14-finish-reports-and-e580.md；?? docs/tickets/E580.md；?? docs/tickets/E585.md
- worktree：primary（main ← integ/wave1-observations @ 727ea66）
- lane-status：primary（main ← integ/wave1-observations @ 727ea66）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，dirty
### 已結案
- 第 1 波：E572、E573、E575、E576 經 PR #352 進 `main`（merge `9649ed25`）；第 2 波：E574、E577 經 PR #353 進 `main`（merge `a13e1bc6`）。
- 第 3 波：E578、E579（lane e578）合進 `integ/wave1-observations`（自 `main` `e8c8d16c` 重開；merge `18e272cb`），經本波 PR 進 `main`。lane 層 CI run 49202192790、49202977102 綠；兩票 S1 經人類驗收（Decisions 2026-12-14 `驗收 E578`、`驗收 E579`）。
- lane e578 已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/e578/`；無新發現、無未配號的發現。上一波 abandoned 的殘留改名留在 `.current/history/2026-12/e578-abandoned-20261214/`（git-ignored）。
- `git status` 的 5 項（`docs/tickets/E552.md`、`E584.md`、`E580.md`、`E585.md`、`docs/discussions/2026-12-14-finish-reports-and-e580.md`）是另一個 session 在 primary 的未提交工作，整合者未動。
### 待人類決定
- 是否發版（E563–E569、E572–E579 為 not yet released）。
- finish 對多票 lane 只刪以 lane 名與第一張票命名的報告：E579 的 `qa_reports/review_T-E579-01.md`、`02.md`、`review_reports/review_T-E579-01.md` 仍 tracked（同第 2 波 E577 的 4 份）；要不要手動刪或等修 finish 的票。
- 審查 optional 要不要開票（整合者不開）：E578 commit 訊息 23／49 實為 25／47；地圖 Resume 句未提送回後的 `--relaunch`；E579 引 `scripts/release.mjs:443-452` 未含其後的 `git add --update`。`lane-status --rollup` 對多票 lane 報 EVIDENCE MISMATCH（lane handoff 每票重設 feature）。
- 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`）的 drift，照規則只回報、不 sync。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-12 | 人類 | 波次表（第 1 波 E572、E573、E575、E576；第 2 波 E574 相依 E573、E577 相依 E575；第 3 波 E578 相依 E572–E577、E579）、裁定 R1–R16、票檔 E572–E578；E579 依 `docs/discussions/2026-12-12-release-and-map-leftovers.md` R2 加入第 3 波 | `docs/discussions/2026-12-12-wave1-observations.md`（*Approval* 列，spec-workshop 核准），commit `a1d48ac4`，PR #349 merge `3807ba6a`、PR #350 merge `294858e2` |
| 2026-12-13 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（8 張票），核准的 8 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。分組：E574+E577 併 lane e574（`content/**` 每波一條 lane），E578+E579 併 lane e578（都只改 `docs/agent-map.md`） | 本檔；`docs/discussions/2026-12-12-wave1-observations.md` |
| 2026-12-13 | 整合者 | 派工：清單經 PR #351 合進 `main`（merge `66d6216c`，CI test (20)、test (22) 綠），同一 commit 刪掉 53 份狀態行為 `狀態：已結案` 的清單；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面引用的檔與行在 `66d6216c`（`tools/fanout-manifest.ts:2331-2351,1539-1541`、`scripts/capture-constitution-golden.mjs:109-112`、`content/const-15-core-tail.md:12`、`tools/lane-launch.ts:783,957-961`、`content/skill-integrator.md:165,167`、`.github/workflows/ci.yml:34`、`bin/agc-init.mjs:13`、`scripts/scenario-results-node.mjs`、`scripts/check-scenario-tests.mjs`、`beb8be3a:specs/fanout-agent-architecture-map.md`；票檔 E572–E579 都 tracked）；完成定義每列都對到票；信箱 `e572`、`e573`、`e575`、`e576` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-13 | 整合者 | cut 預審：e573 E573 cut（`b9111f58`）`fanout check --cut` exit 0、S1（指令情境）與 S2 由 T-E573-01 實作、2 檔、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e573 to-integrator#1、#2 |
| 2026-12-13 | 整合者 | cut 預審：e575 E575 cut 第一版（`cd6a07de`）送回——單一 task 估 9 檔，超過 `task_size`。e572 E572 cut（`eaae70e2`）`fanout check --cut` exit 0、S1 由 T-E572-03、S2–S3 由 T-E572-02 實作、每 task ≤ 2 檔、PM probe 全套 0 失敗，回 `close`；lane 照 manifest tier 自行核准 | e575 to-integrator#1；e572 to-integrator#1 |
| 2026-12-13 | 整合者 | cut 預審：e575 E575 重切版（`3a312ebb`）拆成 T-E575-01（S1–S4 與 header，3 檔）、T-E575-02（S5–S6，2 檔），`fanout check --cut` exit 0、`:165`／`:167`／`:188` 不動、行數下限照舊，回 `close`；lane 照 manifest tier 自行核准 | e575 to-integrator#2 |
| 2026-12-13 | 整合者 | cut 預審：e576 E576 cut（`de50faa4`）`fanout check --cut` exit 0、S1（指令情境）由 T-E576-01 實作、1 檔、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e576 to-integrator#1 |
| 2026-12-13 | 整合者 | lane 層核對：e573 `012565b4`（5 commits，11 檔 0 越界、證據 APPROVED covers T-E573-01、工作目錄乾淨、無新發現檔、未動共用生成物），CI run 49113971769 綠，回 `close`。審查 optional（root 置換 helper 與 `test/compose-equivalence.test.mjs` 重複；新測試檔註解長度 advisory）列入波次報告 | 本檔；e573 to-integrator#3 |
| 2026-12-13 | 整合者 | lane 層核對：e572 `324410a6`（5 commits，17 檔 0 越界、證據 APPROVED covers T-E572-01..03、工作目錄乾淨、無新發現檔、未動共用生成物），CI run 49114807590 綠，回 `close`。審查 recommended（`fanout check` 每個票檔一次 `git show`，本 repo 由約 0.3 秒變約 2.6 秒；可改 `git cat-file --batch`）與新測試檔檔頭註解 advisory 列入波次報告 | 本檔；e572 to-integrator#4 |
| 2026-12-13 | 整合者 | lane 層核對：e576 `8447732c`（7 commits，10 檔 0 越界、證據 APPROVED covers T-E576-01、工作目錄乾淨、無新發現檔、未動共用生成物），CI run 49114960043 綠，回 `close` | 本檔；e576 to-integrator#2 |
| 2026-12-13 | 整合者 | lane 層核對：e575 `637ee82a`（7 commits，21 檔 0 越界、證據 APPROVED covers T-E575-01..02、工作目錄乾淨、無新發現檔；共用生成物只動本波歸它的 `content/skill-integrator.md`，290 行；`docs/lane-protocol.md` 仍 177 行），CI run 49115231467 綠，回 `close`。審查 recommended（多票 lane 的驗收重開沒有測試）列入波次報告；地圖引用位移（`content/skill-integrator.md` 舊 `:188` 現在 `:190`、`tools/lane-launch.ts` 整體下移）交 E578 | 本檔；e575 to-integrator#3 |
| 2026-12-13 | 整合者 | 合併：`integ/wave1-observations` 自 `main` `66d6216c` 開，`--no-ff` e575（`8472f887`）→ e572（`32d87185`）→ e573（`3afa2cfb`）→ e576（`63db187b`），無衝突、每次 merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`check:bookkeeping`、`agc check` 都 exit 0；合併後在 primary 跑 capture，golden 無差異（E573 S1）。無實質衝突解決，不需 merge 審查；E572／E575 不在 MCP server 路徑，不需重啟。roll-up：四條 lane 各 hop 4（上限 14）、review_round 0（上限 4），tickets 3／1／2／1（e572／e573／e575／e576） | 本檔 |
| 2026-12-13 | 整合者 | 第 2 波接手與派工：`handoff --check` exit 0（3 MOVED：PR #352 合併後 `main` 前進到 `9649ed25`）。Stage 3 核對 1–3 通過：e574 擁有欄的檔在 `9649ed25` 都 tracked（`test/e577-launcher-request-queue.test.mjs` 為新檔）；相依 E573（capture script 已寫 `<AGC_INSTALL_ROOT>`）、E575（`--relaunch` 驗收重開）已在 `main`；`content/skill-integrator.md:165,167` 與 `docs/lane-protocol.md:68` 的「等它結束再重跑」句仍在原行；`docs/lane-protocol.md` 177 行。信箱 `e574` 建立並 armed（baseline 0）；啟動器開 e574（worktree 自 `9649ed25`） | 本檔 |
| 2026-12-13 | 整合者 | cut 預審：e574 E574 cut（`d599fe88`，probe 補在 `619f32b3`）`fanout check --cut` exit 0、S1–S3 由 T-E574-01 實作（手改 3 檔，另 11 份 capture 重產的 golden 不計手改檔數）；PM probe（`agc trial` 全套）18 紅全為預期重定基準：`test/compose-equivalence.test.mjs` ×11 與 `test/e573-capture-stand-in.test.mjs` ×1 在禁止欄、只靠 golden 重產轉綠不改測試，`test/context-budget.test.mjs` ×4、e516 ×1、e517 ×1 在擁有欄；非預期紅 0；無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e574 to-integrator#1–#3 |
| 2026-12-13 | 整合者 | cut 預審：e574 E577 cut（`b31f8d73`，probe `a5fabfdc`）`fanout check --cut` exit 0（8 token、0 越界）；T-E577-01 qa 紅測（新檔 `test/e577-launcher-request-queue.test.mjs`、改 E552 S3a），S1–S5b 與規劃者加的 S1b 由 T-E577-02（`tools/lane-launch.ts`＋建置產物）實作，S6–S7 由 T-E577-03（SOP 與 lane protocol 原地改寫＋移釘）實作；每 task 在 `task_size` 內；文字改動 trial 2 紅皆為本票移的釘，非預期紅 0；無選項與 needs human ruling，回 `close`（附 S4 競態須由實作關掉的提醒）；lane 照 manifest tier 自行核准 | e574 to-integrator#5 |
| 2026-12-14 | 人類 | e574 在 E577 qa-engineer（hop 2）時遇每週額度上限，啟動器暫停（`paused e574 — weekly limit, no automatic wake`）；人類告知額度已恢復、繼續，整合者以 `lane-launch.mjs --wake-weekly` 喚醒 e574（window 14747），同一 worktree 接續 E577 | 整合者 session（人類訊息） |
| 2026-12-14 | 整合者 | e574 問 E577 讓已完成票 E552 的 S3a Verification 標題與 S5 command（及 `docs/tickets/E552.md:92,102` 的 Then 句）過時，該檔不在 lane 擁有範圍：lane 不改 E552.md、不改測試標題（`docs/ticket-format.md` 改名須同一改動改 done 票 Verification 行），改寫 `.current/e574/pending-tickets.md` 發現 block，finish 配號後由整合者排入佇列 | e574 to-integrator#6 |
| 2026-12-14 | 整合者 | lane 層核對：e574 `00a615bf`（13 commits，43 檔 0 越界、證據 APPROVED：T-E574-01、covers T-E577-01..03、工作目錄乾淨；新發現 E577-NEW-1 已 commit 於 `.current/e574/pending-tickets.md`；共用生成物只動本波歸它的 `content/const-15-core-tail.md`、`content/skill-integrator.md`、11 份 golden、`test/context-budget.test.mjs`；`docs/lane-protocol.md` 177 行），CI run 49152841225 綠，回 `close`。審查 recommended（`run()` 拋錯時已排隊請求留到下一次 run；當掉留下的請求與 `.tmp` 不清；e577 測試檔頭 24 行註解）與 optional（`acquireLaunchLock` 把剛建未寫的鎖當 stale）列入波次報告 | 本檔；e574 to-integrator#4、#7 |
| 2026-12-14 | 整合者 | 合併：`integ/wave1-observations` 自 `main` `9649ed25` 重開，`--no-ff` e574（`6bbbba02`），無衝突、merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`check:bookkeeping`、`agc check` 都 exit 0；合併後在 primary 跑 capture，golden 無差異。無實質衝突解決，不需 merge 審查；E577 改的是 `scripts/lane-launch.mjs` 用的模組，不在 MCP server 路徑，E574 只改送出的憲法文字，不需重啟。roll-up：e574 兩張票各 hop 4（上限 14）、review_round 0（上限 4） | 本檔 |
| 2026-12-14 | 人類 | 第 3 波接手：`handoff --check` exit 0（3 MOVED：PR #353 合併後 `main` 前進到 `a13e1bc6`）。上一波 `finish e578 --abandoned` 留下三個殘留擋住重開，人類照整合者建議核准清掉：`git branch -d feat/e578-agent-map-citations`（停在 `9649ed25`、0 獨有 commit）；以 node 從啟動器紀錄刪掉本清單的 e578 一筆（沒有工具指令可做）；git-ignored 的 `.current/history/2026-12/e578/`（只有 base-sha）改名 `e578-abandoned-20261214`。Stage 3 核對 1–3 通過：`docs/agent-map.md`、`docs/tickets/E578.md`、`E579.md` tracked，`beb8be3a:specs/fanout-agent-architecture-map.md` 存在，`check:agent-map` exit 0（48,129 bytes）；信箱 `e578` 建立並 armed（baseline 0）；啟動器開 e578（worktree 自 `a13e1bc6`），由整合者（AskUserQuestion 回覆）執行 | 整合者 session；調節器 to-lane#65 |
| 2026-12-14 | 整合者 | cut 預審：e578 E578 cut（`31f78c1d`）`fanout check --cut` exit 0（1 token、0 越界）、S1（人判）與 S2（指令）由 T-E578-02 實作、T-E578-01 記無新測試、1 檔、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e578 to-integrator#1 |
| 2026-12-14 | 整合者 | lane 回報 e578 / E578（`c75fcfaa`，code-reviewer PASS、停在 awaiting manual verification）：多票 lane 非最後一票，不核對不 `close`。cut 預審：e578 E579 cut（`67528cb5`）`fanout check --cut` exit 0（1 token、0 越界）、S1（人判）與 S2、S3（指令）由 T-E579-02 實作、T-E579-01 記無新測試、1 檔、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e578 to-integrator#2、#3 |
| 2026-12-14 | 整合者 | lane 層核對：e578 `a3c3b270`（14 commits，18 檔 0 越界、證據 APPROVED：covers T-E578-01..02、covers T-E579-01..02、工作目錄乾淨、無新發現檔、共用生成物只動 `docs/agent-map.md`，48,758 bytes），CI run 49202192790 綠，回 `close`。兩票停在 awaiting manual verification，等人類驗收 S1。審查 optional（E578 commit 訊息 23／49 實為 25／47；Resume 句未提送回後的 `--relaunch`；E579 引 `scripts/release.mjs:443-452` 未含其後 `git add --update`）列入波次報告 | 本檔；e578 to-integrator#2、#4 |
| 2026-12-14 | 人類 | 驗收 E578：S1 通過——地圖指向 E572–E577 改動檔的引用改指合併後同一內容（25 改、47 不動），第 216 行 Resume 句補驗收重開與排隊（lane 分支 `a3c3b270`） | 整合者 session（AskUserQuestion 回覆） |
| 2026-12-14 | 人類 | 驗收 E579：S1 通過——第 216 行 `--abandoned` 子句、第 130 行 Instance（`git show beb8be3a:` 形式）、第 139 行 release 7a 句與所引程式相符（lane 分支 `a3c3b270`） | 整合者 session（AskUserQuestion 回覆） |
| 2026-12-14 | 整合者 | 驗收 relaunch 後 lane 回報 e578（`84166cbd`，只改 E578、E579 兩票 status 行為 `done`，0 越界），CI run 49202977102 綠，回 `close`。合併：`integ/wave1-observations` 自 `main` `e8c8d16c`（PR #354 只加票檔）重開，`--no-ff` e578（`18e272cb`），無衝突、merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`check:bookkeeping`、`agc check` 都 exit 0。無實質衝突解決，不需 merge 審查；只改文件，不需重啟。roll-up：e578 兩張票各 hop 4（上限 14）、review_round 0（上限 4）；`lane-status --rollup` 報 EVIDENCE MISMATCH（lane handoff 只記 E579 的 2 個 task，E578 的 T-E578-01..02 證據在 `review_reports/review_T-E578-01.md`），多票 lane 每票重設 feature 所致，只列報告 | 本檔 |
