# Fan-out: E589、E590（wave1 收尾遺留）
base: ddd4f2b3    integration branch: integ/e589-e590
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-14。第 1 波（E589、E590）合進 `integ/e589-e590`，經本波 PR 進 `main`。人類核准 2026-12-14（spec-workshop 波次表）。不發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-14-wave1-review-leftovers.md」，2026-12-14）。票面以 `docs/tickets/E589.md`、`docs/tickets/E590.md` 與討論紀錄的裁定 R1–R11 為準、不重開。一個波次、一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-14）

- `main` = `origin/main` = `91c568df`（PR #371）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地或 remote 的 `feat/*`、`integ/*` branch（remote 只剩已合併的 `docs/2026-12-14-wave1-review-leftovers`）。
- primary handoff 停在 `release-cd-v5.2.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），討論紀錄 R4 交人類或下次 release 處理，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-*.md` 中狀態行以 `狀態：已結案` 開頭的只有 `specs/fanout-e580-e585.md`，與本清單同一 commit 刪除。

### 讀者測試

- 整合者，2026-12-14，在 `91c568df`，讀票面並 grep `test/` 中讀各改動檔的測試，未跑測試。
  - E589：讀 `docs/agent-map.md` 的測試只有 `test/e562-agent-map-index.test.mjs` S8（讀地圖的 index 段並比對 root pm prompt）；`test/e558-agent-map-generator` 只用暫存目錄的替身地圖；`e558-wiring`、`e427-ci-wiring` 只查 `package.json` 與 CI 步驟；`e480`、`e497`、`e428`、`e559` 讀的是 SOP 原文，不讀地圖。本票只改第 216 行、行數保持 263，index 段的行號範圍不動；`npm run check:agent-map`（`pretest` 與 CI 都跑）由票面 S2 驗。
  - E590：引用 `checkLaneEvidence` 或 roll-up 的 15 個測試檔，fixture 沒有一個用「票號-票號-…」形式的 feature 名稱（含 `e486-e2e` 型），既有的整段輸出比對不會變；讀 `tools/lane-status.ts` 原文的測試（票面列出的六處）比對的是 fan-out、watch、decode、judge-report 程式，不是取 token 的程式；`test/e177b-lane-status.test.mjs:359` 釘 `featureTicketToken("release-v4-wave9")` 為 null，維持綠。新測試檔 `test/e590-*.test.mjs` 尚不存在。
- 共用生成物（補充規則 §2）：`docs/agent-map.md` 只歸 e589；本波沒有 lane 改 `content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`。地圖沒有引用 `tools/lane-status.ts`，E590 改行號不會讓地圖過期。
- `dist/**`：e590 只改 `dist/tools/lane-status.*`（4 個 tracked 檔）；e589 不改 `dist/`。
- 人工驗證：兩張票都是 `needs device or person: no`，不會停在 `awaiting manual verification`。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e589 | E589 | feat/e589-map-resume-relaunch | ../agent-governance-mcp-lanes/e589 | `docs/agent-map.md`、`specs/e589-*.md`、`.current/e589/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`content/**`、`dist/**`、`tools/**`、`bin/**`、`scripts/**`、`test/**` | 做：E589——`docs/agent-map.md:216` 的 `Resume:` 子句加第三種恢復：批次 lane 最終報告後送回再 `--relaunch`，引 `content/skill-integrator.md:165`；`either request` 改為涵蓋三種（S1、S2，裁定 R2）。地圖保持 263 行、`check:agent-map` exit 0。不做：地圖其他行；`:139` 的 `scripts/release.mjs:443-452` 引用（R3） | 無 | 1 |  |
| e590 | E590 | feat/e590-evidence-second-ticket | ../agent-governance-mcp-lanes/e590 | `tools/lane-status.ts`、`dist/tools/lane-status.js`、`dist/tools/lane-status.js.map`、`dist/tools/lane-status.d.ts`、`dist/tools/lane-status.d.ts.map`、`test/e590-*.test.mjs`、`test/e177b-lane-status.test.mjs`、`specs/e590-*.md`、`.current/e590/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/tools/lane-status.*` 以外的 `dist/**`、`tools/lane-paths.ts`、`tools/handoff-write.ts`、`bin/**`、`scripts/**`、其他 `test/**` | 做：E590——`checkLaneEvidence` 取證據 token 改用新取法：領頭票號之後的文字交 `resolveLaneName`，第二段與領頭票號字母相同且數字較大時取第二段，否則照舊（S1–S6，裁定 R6、R8、R10、R11）。不做：`featureTicketToken`、`laneIdFromBranch`、voided 帳本 fallback；`tools/lane-paths.ts`；feature 命名規則 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：兩張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；`dist/tools/lane-status.*` 是該模組實際 tracked 的 4 個建置產物。
- **`docs/agent-map.md`**：補充規則 §2 要地圖歸擁有生成來源的 lane；本波沒有 lane 擁有生成來源，E589 只手改第 216 行的文字，不跑 `npm run agent-map`；地圖歸 e589。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **E589 是純文件票**：S1、S2 是指令驗證；qa-engineer 記「無新測試」與情境清單，sr-engineer 改第 216 行，code-reviewer 跑兩個指令。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e589-e590.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e590`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 地圖 `:216` 的 Resume 子句列出送回後的 `--relaunch`、引 `content/skill-integrator.md:165`、不再寫 `either request`（E589 S1） | e589 | ✓（第 1 波） |
| 地圖保持 263 行、`check:agent-map` exit 0（E589 S2） | e589 | ✓（第 1 波） |
| 雙票 lane 第二張票 `checkLaneEvidence` 無 mismatch、roll-up VERDICT 為 agrees（E590 S1、S2） | e590 | ✓（第 1 波） |
| 單票 lane 行為不變、字母與數字規則（`e486-e2e-tests`、`e177b-e180-x`、`e511a-e511b-x`）、`laneId` 不變、build 通過（E590 S3–S6） | e590 | ✓（第 1 波） |
| 合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`；結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E590 改的是 `scripts/lane-status.mjs` 讀的 `dist/`，不是 MCP server 路徑。
- 本清單無拆出的接線票。

## 合併順序

1. `integ/e589-e590` 自當時的 `main` 開 ← `--no-ff` e589 → e590，每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/e589-e590` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。

## Dispatch pins

- e589、e590：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ a2fdc0b
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e589-e590 @ 25305d1）
- lane-status：primary（main ← integ/e589-e590 @ 25305d1）release-cd-v5.2.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E589（e589，merge `a5d474d5`）、E590（e590，merge `a94595fd`）合進 `integ/e589-e590`（自 `main` `a2fdc0b6` 開），經本波 PR 進 `main`。lane 層 CI run 49254943439、49256732782 綠。
- 兩條 lane 已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/e589/`、`.current/history/2026-12/e590/`；worktree、branch、信箱已清；無新發現、無未配號的發現。本清單只有一波，結案。
- 批次摘要：E589、E590 皆 done，無停票、無新增情境、無代理決定。逐 lane 的 `--reports` 摘要漏在 finish 前跑，worktree 已移除，視為缺。
### 待人類決定
- 是否發版：E589、E590 合進 `main` 後由人類決定（目前 E580–E585 也未發版）。
- 審查 optional 要不要開票（整合者不開）：E589 審查指出 `docs/agent-map.md:216` 的問題型停票恢復沒點名 `--resume-ruled`；E590 審查指出 `evidenceTicketToken` 以 `Number()` 解析數字段、超過 15 位數會失精度；`test/e590-evidence-second-ticket.test.mjs` 檔頭註解 9 行（`agc check` 建議上限 7）。
- 舊 drift：primary 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），討論紀錄 R4 交人類手動或下次 release 加進 `driftBaselineIds`。
- E591–E593（gate retro 後續，PR #374）的 fan-out 時機。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-14 | 人類 | 波次表（第 1 波 E589、E590，互不依賴）、裁定 R1–R11、票檔 E589、E590 | `docs/discussions/2026-12-14-wave1-review-leftovers.md`（*Approval* 列，spec-workshop 核准），commit `289b590e`，PR #371 merge `91c568df` |
| 2026-12-14 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。兩張票各一條 lane，無併 lane、無拆票 | 本檔；`docs/discussions/2026-12-14-wave1-review-leftovers.md` |
| 2026-12-14 | 整合者 | 派工：清單經 PR #372 合進 `main`（merge `ddd4f2b3`），同一 commit 刪掉狀態行為 `狀態：已結案` 的 `specs/fanout-e580-e585.md`；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面引用的檔與行在 `ddd4f2b3` 都在（`docs/agent-map.md:216`、263 行、`check:agent-map` exit 0；`content/skill-integrator.md:165`；`tools/lane-status.ts:209-212,221-224,346-348`；`tools/handoff-write.ts:416`；`test/e177b-lane-status.test.mjs:359`；`test/e590-*.test.mjs` 尚不存在）；完成定義每列都對到票；信箱 `e589`、`e590` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e589 E589 cut（`97586fb6`）`fanout check --cut` 0 越界、S1、S2 由 T-E589-02 實作、qa 記無新測試，回 `close`；e590 E590 cut（`755d5dfc`）6 路徑 0 越界、取法照 R6、R8、R10、R11，S1–S4 由 T-E590-02、S5–S6 由 T-E590-03 實作，回 `close`。兩條 lane 照 manifest tier 自行核准 | e589、e590 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e589 回報核對通過——`feat/e589-map-resume-relaunch` @ `8a089665`、`fanout check` 0 越界、證據 APPROVED（T-E589-01、T-E589-02）、worktree 乾淨、無新發現；CI run 49254943439 綠；回 `close`。optional（`:216` 問題型停票未點名 `--resume-ruled`）只列入波次報告、不開票 | e589 to-integrator#5、to-lane#2 |
| 2026-12-14 | 整合者 | 5a：e590 回報核對通過——`feat/e590-evidence-second-ticket` @ `0cb2e938`、`fanout check` 16 檔 0 越界、證據 APPROVED（T-E590-01..03）、worktree 乾淨、無新發現；票檔只改 status 與 S1–S5 的 Verification 行（綁定測試名）；CI run 49256732782 綠；回 `close`。兩項 optional（`Number()` 解析超長數字段、新測試檔頭註解 9 行）只列入波次報告、不開票 | e590 to-integrator#3、to-lane#2 |
| 2026-12-14 | 人類 | 5b 暫停：primary 有另一個 session（spec-workshop，gate-retro-followups，E591–E593）未 commit 的改動（`docs/backlog.md`、討論紀錄、票檔 E591–E593），等它 commit 到自己的 docs 分支、primary 回到乾淨的 `main` 後再合併 | 整合者 session，2026-12-14 |
| 2026-12-14 | 整合者 | 5b：primary 回到乾淨的 `main`（PR #373 merge `a2fdc0b6`，只加 `docs/retro-2026-12-14-gate-fire.md`，`fanout owners --range ddd4f2b3...main` 0 命中）後，`integ/e589-e590` 自 `main` `a2fdc0b6` 開，`--no-ff` 依序合 e589（`a5d474d5`）、e590（`a94595fd`），每次 merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping` 皆 exit 0。roll-up：e589 2 task、e590 3 task，每條 hop 4／14、review_round 0／4，evidence agrees | 本檔 |
