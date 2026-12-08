
# Fan-out: 收工時刪除 QA 與審查報告（E547–E549，三個波次）
base: 7d866a88    integration branch: integ/delete-evidence-reports
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-08。第 1 波（E547，PR #317）、第 2 波（E548，PR #318）、第 3 波（E549，merge `7d6c5998`，經本波 PR）各經一個 PR 合進 `main`。例外：無。未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-08-delete-evidence-reports.md」，2026-12-08）。票面以 `docs/tickets/E547.md`–`docs/tickets/E549.md` 與討論紀錄的裁定 R1–R17 為準、不重開；波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 一列，commit `8ad6033c`，PR #315 merge `16d36642`）。每個波次各一個 PR 合進 `main`，不發版。調節器下每個波次由新的整合者接手本清單開下一波。

## 派工前核對（整合者，2026-12-08）
- `main` = `origin/main` = `16d36642`（PR #315）；`git worktree list`：只有 primary；`git status` 乾淨。
- primary handoff 停在 `release-cd-v5.1.0`（v5.1.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- E547：讀 `SHIPPED_EVIDENCE_DIRS` 的 `test/e213-shipped-ignored-shape.test.mjs`、`test/e351-lane-protocol-gaps.test.mjs`；逐字比對 `agc check` 警告的 `test/e385-worktree-evidence.test.mjs:146,156`；比對 coord-03 Worktree bootstrap 句的 `test/e130-lane-default.test.mjs:172`；compose golden `skill-coordinator-monolith.txt` 與 `test/context-budget.test.mjs` 的 teamwork 上限——全在 allowed paths。只比對不變字串的不在其內也不會紅：`test/e425-stop-ticket-batch.test.mjs:72`（只引標題 Worktree bootstrap obligation）、`test/agc-feature-finish-history.test.mjs`（`.current/<lane>/` 收割，不變）、`test/e180-abandoned-harvest.test.mjs`（`--abandoned`，不變）、`test/e447-lane-seed-finish.test.mjs:220-222`（斷言沒有 `archive/e9/`，改後仍成立）、`test/e447-mode-off.test.mjs:122`（`specs/archive/`，不變）、`test/e447-init-knowledge.test.mjs:265`（只用 `feature finish` 段落起點定位）。
- E548：一定會紅的測試都在 allowed paths（`test/e394-release-sop.test.mjs:198,287`、`test/feature-lease.test.mjs:1354`、`test/release-staging.test.mjs`、`test/e394-release-script.test.mjs`、`test/e463-release-gh-checks.test.mjs:140,489`、`test/e405-release-runner.test.mjs:83`）；沒有 compose golden 或上限收 `skill-release-engineer.md`。只在寫法特定時才紅、不在 allowed paths：`test/e166-template-defers-staging.test.mjs:58-62,70-71` 與 `test/e130-lane-default.test.mjs:254-259`（`planStage` 的 `exists` 過濾與 `git add -- …` 暫存）、`test/render-structure.test.mjs:134,150,161`（第 12 步以 `12. Prepare (` 開頭）、`test/e295-hop-cap-and-sop-halves.test.mjs:118`（SOP 仍含 `check:bookkeeping`）——寫進 e548 的範圍切線。
- E549：一定會紅的測試都在 allowed paths（`test/e299-check-bookkeeping.test.mjs`、`test/e295-hop-cap-and-sop-halves.test.mjs:117`、`test/render-structure.test.mjs:174-190`、`test/e438-origin-fenced-labels.test.mjs:39`、compose golden 與 `test/context-budget.test.mjs:673`；`test/skill-manifest.test.mjs:102-106` 只需重抓 golden）。沒有測試讀本 repo 真實的 `qa_reports/`、`review_reports/` 檔（`e367`、`e299`、`e394-release-script` 都在暫存目錄建檔；`release-staging.test.mjs:767` 刪資料夾不會紅；`pretest`／`build` 不讀報告）。只在寫法特定時才紅、不在 allowed paths：`test/e349-integrator-repo-facts.test.mjs:43,53`（`content/skill-integrator.md:198` 後半句逐字一次）——寫進 e549 的範圍切線。
- 共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）三個波次各只歸一條 lane：第 1 波 e547、第 2 波 e548、第 3 波 e549。`bin/agc-init.mjs`、`scripts/*.mjs` 不經編譯，三條 lane 都不產生 `dist/` 差異。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e547 | E547 | feat/e547-finish-deletes-reports | ../agent-governance-mcp-lanes/e547 | `bin/agc-init.mjs`、`content/coord-03-core-fallback.md`、`docs/lane-protocol.md`、`docs/install.md`、`test/e213-shipped-ignored-shape.test.mjs`、`test/e351-lane-protocol-gaps.test.mjs`、`test/e385-worktree-evidence.test.mjs`、`test/e130-lane-default.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/context-budget.test.mjs`、`test/e547-*.test.mjs`、`specs/e547-*.md`、`.current/e547/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`scripts/release.mjs`、`scripts/check-bookkeeping.mjs`、`content/skill-release-engineer.md`、`content/skill-integrator.md`、`tools/evidence-lookup.ts`、`tools/lane-status.ts`、`CHANGELOG.md` | 做：E547——`finish --shipped` 不再收割 `qa_reports/`、`review_reports/`（`SHIPPED_EVIDENCE_DIRS` 只剩 `specs`，`specs/` 照舊）；`artifacts: repo` 時在 base 上的 commit 裡 `git rm` 第一層檔名以票號為 token 的報告（`--abandoned` 的同一規則，不分大小寫），finish 本身沒有 commit 時（重跑、帳本未追蹤）另起一個 commit；`assertPrimaryWritable` 涵蓋被刪的路徑；沒有可刪的檔不算失敗（S1–S6）。coord-03:17、`docs/lane-protocol.md:44,48`、`docs/install.md` 的 finish 步驟、兩則 `agc check` 警告與 usage 的 `--shipped` 段改成相符；不 symlink 的規則保留。coordinator bundle 不得變長（零餘裕，只可往下 re-baseline）。本波唯一的共用生成物 lane。不做：`--abandoned`、無 lane 的 primary 工作（R6）、`review_merge-*`（R11）、讀 `qa_reports/archive/` 的程式（R12）、既有的 archive 目錄；不重開裁定 | 無 | 1 |  |
| e548 | E548 | feat/e548-release-removes-reports | ../agent-governance-mcp-lanes/e548 | `scripts/release.mjs`、`content/skill-release-engineer.md`、`docs/release-cd.md`、`test/release-staging.test.mjs`、`test/e394-release-script.test.mjs`、`test/e394-release-sop.test.mjs`、`test/feature-lease.test.mjs`、`test/e405-release-runner.test.mjs`、`test/e463-release-gh-checks.test.mjs`、`test/e548-*.test.mjs`、`specs/e548-*.md`、`.current/e548/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`bin/agc-init.mjs`、`scripts/check-bookkeeping.mjs`、`content/coord-03-core-fallback.md`、`content/skill-integrator.md`、`CHANGELOG.md` | 做：E548——release 第 7a 步由「搬進 `archive/<feature>/`」改為「在 release commit 裡移除 `qa_reports/`、`review_reports/` 第一層的每個檔」，`EMPTY_BASELINE` 停止與 `<CODES>` 推導拿掉（R14）；release-engineer 的「沒有報告就不得宣稱審查過」改為引該票合併 PR 的編號（R7）；`docs/release-cd.md` 相符。保持不動（否則禁止欄的測試會紅）：`planStage` 的 `exists` 過濾與 `git add -- …` 暫存方式（S1a 用 7a 的 `git rm` 解）、SOP 第 12 步以 `12. Prepare (` 開頭且仍含「staging and citation checks, release commit」、SOP 仍提 `check:bookkeeping`。本波唯一的共用生成物 lane。不做：`finish`（E547）、`check:bookkeeping` 與既有報告的刪除（E549）；不重開裁定 | 無 | 2 |  |
| e549 | E549 | feat/e549-cite-prs-remove-reports | ../agent-governance-mcp-lanes/e549 | `scripts/check-bookkeeping.mjs`、`content/coord-03-core-fallback.md`、`content/skill-integrator.md`、`test/e299-check-bookkeeping.test.mjs`、`test/e295-hop-cap-and-sop-halves.test.mjs`、`test/render-structure.test.mjs`、`test/e438-origin-fenced-labels.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/context-budget.test.mjs`、`test/e549-*.test.mjs`、`qa_reports/**`、`review_reports/**`、`specs/e549-*.md`、`.current/e549/**` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`bin/agc-init.mjs`、`scripts/release.mjs`、`content/skill-release-engineer.md`、`docs/backlog.md`、`tools/evidence-lookup.ts`、`tools/lane-status.ts`、`CHANGELOG.md` | 做：E549——`check:bookkeeping` 拿掉報告路徑檢查（R8）；coord-03:65 與 `content/skill-integrator.md` 的證據引用改為引 PR 編號；一個 commit 刪除本 repo 既有的 `qa_reports/`、`review_reports/` 追蹤檔（R9、R16，`v5.1.0` 仍可 `git show`）。保持不動（否則禁止欄的測試會紅）：`content/skill-integrator.md:198` 後半句「Before the bookkeeping commit, run the repo's bookkeeping check when the addendum names one, and require exit 0.」逐字只出現一次、仍在 5c。本波唯一的共用生成物 lane。依賴 e547（同改 coord-03 與 golden），在第 1 波 PR 合進 `main` 之後開。不做：`finish`、release、讀 archive 的程式（R12）、`review_merge-*`（R11）；不重開裁定 | e547 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **共用生成物**：每個波次只有一條 lane，各自擁有該波的 `content/**` 檔、compose golden 與 context-budget。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-delete-evidence-reports.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e547`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `finish --shipped` 不再收割被 ignore 的報告，`specs/` 照舊（E547 S1） | e547 | ✓（第 1 波） |
| `artifacts: repo` 時 `finish --shipped` 在 base 上 commit 刪除該 lane 的報告，含重跑與無檔可刪（E547 S2、S3、S3a） | e547 | ✓（第 1 波） |
| coord-03 與 `agc check` 警告不再說 finish 保留報告，coordinator bundle 不變長（E547 S4、S5） | e547 | ✓（第 1 波） |
| release 第 7a 步刪除而非歸檔報告、release-engineer 引 PR 編號（E548） | e548 | ✓（第 2 波） |
| `check:bookkeeping` 不再要求報告路徑、coord-03 與整合者 SOP 引 PR 編號、本 repo 既有報告刪除（E549） | e549 | ✓（第 3 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 3 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異；e547 改 `bin/agc-init.mjs`（不經 MCP server），不需重啟 MCP server。
- 第 1 波的 `finish e547 --shipped --base integ/delete-evidence-reports` 會在 integ 上跑 e547 新的程式，自己刪掉 e547 的報告——這就是 E547 S2 的真實演練，結果記進 Decisions。
- 本清單無拆出的接線票。

## 合併順序
1. 第 1 波：`integ/delete-evidence-reports` 自當時的 `main` 開 ← `--no-ff` e547 → merge-invariants → build、audit、`check:md-tables`、`check:bookkeeping`、記帳 commit → `finish e547 --shipped --base integ/delete-evidence-reports` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波、第 3 波：調節器開新的整合者接手本清單，各自同樣的流程（integration branch 每波重開）。

## Dispatch pins
- e547：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e548：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e549：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
（整合者提案，沿用前幾波人類的選擇。）

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-08 | 人類 | 波次表（第 1 波 E547、第 2 波 E548、第 3 波 E549 相依 E547）、裁定 R1–R17、票檔 E547–E549、`docs/backlog.md` 的 E547–E549 列 | `docs/discussions/2026-12-08-delete-evidence-reports.md`（*Approval* 一列，spec-workshop 核准），commit `8ad6033c`，PR #315 merge `16d36642` |
| 2026-12-08 | 整合者 | Stage 1：三條 lane、三個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；共用生成物每波只歸該波唯一的 lane；無重劃、無拆票；`approval` 全部留空 | 本檔 |
| 2026-12-08 | 整合者 | 讀者測試（唯讀 verifier，grep 與讀原始碼，未跑測試）：三票一定會紅的測試都在 allowed paths，不退票；只在特定寫法才紅的禁止欄測試寫成 e548、e549 範圍切線的「保持不動」條件 | 本檔《讀者測試》 |
| 2026-12-08 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `16d36642` 之上） | 本檔 |
| 2026-12-08 | 整合者 | 機械修正：討論紀錄裁定表在 R9／R10、R10／R11 之間的兩個空行把表格切斷（`check:md-tables` 在 `main` `16d36642` 就失敗），刪掉兩個空行，內容不變；與本清單同一個 PR | 本檔；`docs/discussions/2026-12-08-delete-evidence-reports.md` |
| 2026-12-08 | 整合者 | 派工：清單經 PR #316 合進 `main`（merge `7d866a88`），`base:` 改為該 sha（記帳 commit 時一起 commit）；第 1 波 e547 由啟動器開 | 本檔 |
| 2026-12-08 | 整合者 | cut 預審：e547 一輪修正（golden 與上限移到 qa task T-E547-05，T-E547-04 降到 4 個檔）後以 `close` 收（`0a014442`），`check --cut` 0 越界、每個情境都有實作 task，照 manifest tier 自動核准。附帶：`test/skill-manifest.test.mjs` 在 T-E547-05 與 T-E547-04 之間中途紅，列進 expected-red、不改它 | 本檔；e547 to-integrator#2 |
| 2026-12-08 | 整合者 | lane 層核對：e547 `341dfe28`（13 commits，0 越界、證據 APPROVED covers T-E547-01..05、工作目錄乾淨、無新發現），CI run 47993470006 綠；sr-engineer 加改的 `docs/lane-protocol.md:47` 在擁有欄內，接受 | 本檔；e547 to-integrator#6 |
| 2026-12-08 | 整合者 | 合併：`integ/delete-evidence-reports` 自 `main` `7d866a88` 開，`--no-ff` e547（`2d0c53cf`），無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.1.0）。無實質衝突解決，不需 merge 審查；e547 只改 `bin/agc-init.mjs`（不在 MCP server 內），不需重啟。done-mark：`docs/backlog.md` E547，依 R8 不引報告路徑。roll-up 見下一列 | 本檔 |
| 2026-12-08 | 整合者 | roll-up（`lane-status.mjs --lanes e547`）：5 task、hop 4、review_round 0，在上限內，evidence 與 completed_tasks 一致。審查建議（不開票，列在本波報告）：`bin/agc-init.mjs:2838` 兩段註解間補空行以消 `agc check` 長註解提示；`bin/agc-init.mjs:1043` 註解換行（base 上已超長） | 本檔 |
| 2026-12-08 | 整合者 | 接手第 2 波：`handoff --check` exit 0（3 MOVED，0 DIFF）；Stage 3 核對 1–3 通過；e548 由啟動器開（base `5c048714`） | 本檔 |
| 2026-12-08 | 整合者 | cut 預審：e548 第一版（`818ecd85`）`close`，`check --cut` 0 越界、每個情境都有實作 task；未追蹤的第一層報告從磁碟刪除，符合 R14 | 本檔；e548 to-integrator#1 |
| 2026-12-08 | 整合者 | lane 層核對：e548 `6f3059cd` 其餘核對通過，但 CI run 48000791881 紅（`git add --update` 對已無追蹤檔的報告資料夾回 pathspec 錯誤，本機 git 綠），不在負載敏感清單，退回 | 本檔；e548 to-integrator#3、to-lane#2 |
| 2026-12-08 | 整合者 | 退回後 lane 的 session 已停止監看信箱（批次 lane 送出回報即停），約一小時無人讀；約 07:19Z 一則使用者訊息進到 e548 的視窗才恢復，來源未能證實（調節器確認不是它） | 本檔 |
| 2026-12-08 | 整合者 | cut 預審：修正版（`02ce413f`，加 T-E548-09，只改 `scripts/release.mjs`）`close` | 本檔；e548 to-integrator#4 |
| 2026-12-08 | 整合者 | lane 層核對：e548 `24d5408f`（0 越界、證據 APPROVED covers T-E548-01..09、工作目錄乾淨、無新發現），CI run 48011890435 綠 | 本檔；e548 to-integrator#5 |
| 2026-12-08 | 整合者 | 合併：`integ/delete-evidence-reports` 自 `main` `5c048714` 開，`--no-ff` e548（`314f4d5a`），無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.1.0）；無實質衝突解決。done-mark：`docs/backlog.md` E548 | 本檔 |
| 2026-12-08 | 人類 | 開新票 E550：批次 lane 送出最後回報後，整合者的退回沒有任何機制叫醒 lane；之後修正，不進本清單 | 本整合者 session；`docs/tickets/E550.md` |
| 2026-12-08 | 整合者 | roll-up（`lane-status.mjs --lanes e548`）：9 task、hop 10、review_round 0、sr_return 1，在上限內，evidence 與 completed_tasks 一致。審查建議（不開票，列在本波報告）：兩段測試註解超過建議長度；使用者在 prepare 前自行 `git rm` 某暫存目錄全部檔案時 8a-1 仍可能拿到對不上的 pathspec（E548 之前就存在） | 本檔 |
| 2026-12-08 | 整合者 | 接手第 3 波：`handoff --check` exit 0（3 MOVED，0 DIFF）；Stage 3 核對 1–3 通過；e549 由啟動器開（base `a5ab525c`） | 本檔 |
| 2026-12-08 | 整合者 | cut 預審：e549 第一版（`62815e50`）`close`，`check --cut` 0 越界、每個情境都有實作 task；T-E549-05 只因機械刪除超過 `task_size`，接受 | 本檔；e549 to-integrator#1 |
| 2026-12-08 | 整合者 | lane 層核對：e549 `e8d2954a`（0 越界、證據 APPROVED covers T-E549-01..05、工作目錄乾淨、無新發現檔），CI run 48017670425 綠 | 本檔；e549 to-integrator#2 |
| 2026-12-08 | 整合者 | 合併：`integ/delete-evidence-reports` 自 `main` `a5ab525c` 開，`--no-ff` e549（`7d6c5998`），無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.1.0）；無實質衝突解決。done-mark：`docs/backlog.md` E549 | 本檔 |
| 2026-12-08 | 整合者 | 開新票 E551（lane 回報的建議項，整合者確認達開票門檻）：`check:bookkeeping` 讀 base 的 `docs/backlog.md` 時超過 git 呼叫的 1 MiB 輸出上限，id 順序檢查被略過，連 `--base origin/main` 也一樣；第 3 波之前就存在。排在本里程碑之後 | 本檔；e549 to-integrator#2 |
| 2026-12-08 | 整合者 | roll-up（`lane-status.mjs --lanes e549`）：5 task、hop 4、review_round 0，在上限內，evidence 與 completed_tasks 一致。審查選項（不開票，列在本波報告）：`scripts/check-bookkeeping.mjs:12` 只講理由的標頭行可刪；`findCitationQuoteRanges` 與 `check-md-tables.mjs` 差一個既有行尾註解（parity 測試通過） | 本檔 |

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ a5ab525
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/delete-evidence-reports @ a5ec975）
- lane-status：primary（main ← integ/delete-evidence-reports @ a5ec975）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E547，經 PR #317 合進 `main`。第 2 波：E548，經 PR #318 合進 `main`。
- 第 3 波：E549（`7d6c5998`）合進 `integ/delete-evidence-reports`，lane e549 已 `agc feature finish --shipped`；lane 紀錄在 `.current/history/2026-12/e549/`。lane 刪掉本 repo 既有的 2614 個追蹤報告，finish 在 lane-close commit（`a5ec975e`）再刪掉 e549 自己的 8 個；`qa_reports/`、`review_reports/` 已無追蹤檔。CI 一次綠（run 48017670425）。沒有未配號的發現。
- 新票 E551（整合者開）：`check:bookkeeping` 讀 base 的 backlog 超過 git 輸出上限，id 順序檢查被略過。
- 本清單三個波次全部完成，已結案。
### 待人類決定
- 是否發版（v5.1.0 之後的票，含 E547、E548、E549）。
- E550、E551 何時排進哪一波。
- primary 的 drift 基準：舊報告刪除後，primary 任務清單中 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`）的 drift 不再有證據檔支撐，`tw_detect_drift` 可能改報偏差。整合者建議把這 6 個 id 加進 `.current/.config.json` 的 `driftBaselineIds`（needs human ruling）。
- 審查選項是否開票：`scripts/check-bookkeeping.mjs:12` 只講理由的標頭行；`findCitationQuoteRanges` 與 `check-md-tables.mjs` 差一個既有行尾註解。前兩波的審查建議亦同。整合者建議都不開票。
### 進行中的背景工作
無
