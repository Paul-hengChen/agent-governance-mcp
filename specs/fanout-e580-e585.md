# Fan-out: E580–E585 合併波次（兩個波次）
base: f7dfa2ea    integration branch: integ/e580-e585
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-14。第 1 波（E580、E581、E582、E583、E585）經 PR #369 合進 `main`；第 2 波（e584：E584）合進 `integ/e580-e585`，經本波 PR 進 `main`。人類核准 2026-12-14（spec-workshop 合併波次表）。不發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-14-e580-e585-merged-waves.md」，2026-12-14）。票面以 `docs/tickets/E580.md`..`E585.md`、合併紀錄的裁定 R1、R2 與兩份來源紀錄（`docs/discussions/2026-12-14-finish-reports-and-e580.md`、`docs/discussions/2026-12-14-wave1-review-followups.md`）的裁定為準、不重開。每個波次各一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-14）

- `main` = `origin/main` = `ad9433a6`（PR #367）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地或 remote 的 `feat/*`、`integ/*` branch。
- primary handoff 停在 `release-cd-v5.2.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-*.md` 中狀態行以 `狀態：已結案` 開頭的只有 `specs/fanout-specs-research-cleanup.md`，與本清單同一 commit 刪除。

### 讀者測試

- 整合者，2026-12-14，在 `ad9433a6`，讀票面並 grep `test/` 中讀各改動檔或改動字串的測試，未跑測試。
  - E580：`scripts/check-scenario-tests.mjs` 比對 S3a 標題與 `docs/tickets/E552.md` 的 Verification 行，兩檔都在 allowed paths。
  - E581：讀 `tools/fanout-manifest.ts` 原文的測試是 `test/e178a-integrator-role`、`test/e316-cut-heading-variants:114`（`parseCutSection` 的註解）、`test/e337-subitem-order:47`（`HANDOFF_SUBITEMS` 上方註解）、`test/e343-render-pointer-guard:140`，比對的都不是 `fileAt()` 與其呼叫點；S2 的輸出不變由新測試釘。
  - E583：讀 `tools/lane-launch.ts` 原文的只有 `test/e507-iterm-timeout:63`（`createItermDriver`、`runOsascript`、`OSASCRIPT_TIMEOUT_MS`），不在本票改動範圍；`test/e465-config:131` 讀的是 `scripts/lane-launch.mjs`，本票不改。
  - E582：`test/e575-relaunch-accepted.test.mjs` 持有 `docs/lane-protocol.md` 的凍結副本，不讀文件（合併紀錄 *跨組重疊*）。
  - E585：讀 finish 使用說明字句的是 `test/e564-shipped-specs-not-copied`、`test/e565-abandon-no-copies`（都在 allowed paths）；`test/e502-init-help` 只比檔案快照、不比說明文字。讀實際 `docs/lane-protocol.md` 的 `test/e425-stop-ticket-batch:470`、`test/e513-ticket-rules:180` 只查無裸票號、無 repo-only 路徑（`docs/lane-protocol.md` 是 agc 隨附文件）；`test/e550-rules-text`、`test/e552-rules-text` 持有凍結副本。`docs/install.md` 只被 release 測試的 fixture 讀。
- 共用生成物：本清單沒有 lane 改 `content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`；`docs/agent-map.md` 只在第 2 波歸 e584。
- `docs/agent-map.md` 的引用（`check:agent-map` 只查行存在，`pretest` 與 CI 都跑）：地圖引用 `tools/fanout-manifest.ts` 最大 `:2940`（檔長 3444）、`tools/lane-launch.ts` 最大 `:1131`（檔長 1521）、`bin/agc-init.mjs` 最大 `:4634`（檔長 5164）；第 1 波的 lane 讓地圖過期但不會讓檢查失敗，除非把檔案縮到這些行以下。地圖行號由第 2 波的 E584 依合併後的程式重指。
- `dist/**`：e581 只改 `dist/tools/fanout-manifest.*`、e583 只改 `dist/tools/lane-launch.*`；`bin/agc-init.mjs` 不編譯。
- 人工驗證：E585 S6、E584 S1 是 `device-or-person`，這兩張票做完會停在 `stopped — awaiting manual verification`；e585 要人類在本 session 驗收（Decisions 列 `驗收 E585`）後才能合併，第 2 波的 e584 相依它。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e580 | E580 | feat/e580-s3a-queued-title | ../agent-governance-mcp-lanes/e580 | `test/e552-resume-ruled-ticket.test.mjs`、`docs/tickets/E552.md`、`specs/e580-*.md`、`.current/e580/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/**`、`tools/**`、`bin/**`、其他 `test/**` | 做：E580——S3a 測試標題改成說 resume 排進執行中的 run、刪掉解釋保留舊標題的註解（`:427-429`），`docs/tickets/E552.md` 的 S3a Verification 行同步改成新標題（S1、S2，裁定 R7、R11）。不做：測試本體與斷言；`docs/tickets/E552.md` 的其他行 | 無 | 1 |  |
| e581 | E581 | feat/e581-fanout-cat-file-batch | ../agent-governance-mcp-lanes/e581 | `tools/fanout-manifest.ts`、`dist/tools/fanout-manifest.js`、`dist/tools/fanout-manifest.js.map`、`dist/tools/fanout-manifest.d.ts`、`dist/tools/fanout-manifest.d.ts.map`、`test/e581-fanout-cat-file-batch.test.mjs`、`specs/e581-*.md`、`.current/e581/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/tools/fanout-manifest.*` 以外的 `dist/**`、`tools/lane-launch.ts`、`bin/**`、其他 `test/**` | 做：E581——`fanout check` 讀 lane 票檔改走每個 revision 至多一個 `git cat-file --batch`（branch 與 merge-base），不再逐檔 `git show <rev>:<file>`，檔案存在與不存在的結果不變；新測試檔（S1、S2，裁定 R1、R5、R9）。不做：`check` 印什麼、判什麼；`check` 的其他 git 呼叫；`docs/agent-map.md`（E584） | 無 | 1 |  |
| e582 | E582 | feat/e582-two-accepted-relaunch | ../agent-governance-mcp-lanes/e582 | `test/e575-relaunch-accepted.test.mjs`、`specs/e582-*.md`、`.current/e582/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/**`、`tools/**`、`bin/**`、其他 `test/**` | 做：E582——加一個測試：兩張都在 `stopped — awaiting manual verification` 且各有 `驗收` 列的 lane，`--relaunch` 關舊窗、開一個新 session，prompt 依票序帶兩列全文，印出列兩張票的 relaunched 行（S1，裁定 R1、R5、R7）。只加測試、預期不改程式；sr-engineer 確認無需實作。不做：launcher 程式；其他 relaunch 情況 | 無 | 1 |  |
| e583 | E583 | feat/e583-launcher-queue-recovery | ../agent-governance-mcp-lanes/e583 | `tools/lane-launch.ts`、`dist/tools/lane-launch.js`、`dist/tools/lane-launch.js.map`、`dist/tools/lane-launch.d.ts`、`dist/tools/lane-launch.d.ts.map`、`test/e577-launcher-request-queue.test.mjs`、`test/e583-launcher-queue-recovery.test.mjs`、`specs/e583-*.md`、`.current/e583/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/tools/lane-launch.*` 以外的 `dist/**`、`tools/fanout-manifest.ts`、`scripts/**`、`bin/**`、其他 `test/**` | 做：E583——`run.run()` 拋錯時釋放鎖後再取鎖處理排隊請求一次、再拋原錯；啟動取鎖時清掉死 pid 寫者的 `.tmp`；比 run 早的請求先印 `lane-launch: handling a request queued at <ISO time>, before this run started`；沒有 pid 的鎖以注入時鐘的 `now` 比 mtime，10 秒內視為持有、超過才清；E577 測試檔開頭註解縮到 7 行以內並指向 `docs/tickets/E577.md`（S1–S6，裁定 R1–R5、R8、R10–R12）。不做：佇列格式；拒絕理由；`docs/agent-map.md`（E584） | 無 | 1 |  |
| e585 | E585 | feat/e585-finish-lane-added-reports | ../agent-governance-mcp-lanes/e585 | `bin/agc-init.mjs`、`docs/lane-protocol.md`、`docs/install.md`、`test/e585-finish-lane-added-reports.test.mjs`、`test/agc-feature-lifecycle.test.mjs`、`test/e565-abandon-no-copies.test.mjs`、`test/e564-shipped-specs-not-copied.test.mjs`、`specs/e585-*.md`、`.current/e585/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`docs/lane-protocol-addendum.md`、`content/**`、`dist/**`、`tools/**`、`scripts/**`、其他 `test/**`（含 `test/e180-abandoned-harvest.test.mjs`、`test/e213-shipped-ignored-shape.test.mjs`） | 做：E585——`finish --shipped`、`--abandoned` 在檔名比對之外，再 `git rm` lane 自己的非 merge commit 在記錄的 fork point 之後加進 `qa_reports/`、`review_reports/` 第一層、且仍 tracked 的報告；沒有 fork point 記錄只做檔名比對；改 finish 使用說明（`:1495-1496`、`:1504-1505`）、`docs/lane-protocol.md:44`（仍是一行，檔案保持 177 行）、`docs/install.md:290`、`:301`；重做 `test/agc-feature-lifecycle.test.mjs:506-535` 的誘餌報告（S1–S8，裁定 R2、R5、R6、R8、R9、R10，合併紀錄 R2）。S6 是人工驗證，票做完停在 `stopped — awaiting manual verification`。不做：刪任何報告檔（`81cd0050` 已刪）；specs 刪除規則；abandoned 證據去處；`docs/agent-map.md`（E584） | 無 | 1 |  |
| e584 | E584 | feat/e584-map-citations | ../agent-governance-mcp-lanes/e584 | `docs/agent-map.md`、`specs/e584-*.md`、`.current/e584/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`content/**`、`dist/**`、`tools/**`、`bin/**`、`scripts/**`、`test/**` | 做：E584——依合併後的 `tools/fanout-manifest.ts`、`tools/lane-launch.ts`、`bin/agc-init.mjs`，把地圖每個引用這三檔的行號重指到它描述的內容，只在合併後的行為讓句子變錯時改句子；`npm run check:agent-map` exit 0、地圖不超過 102,400 bytes（S1、S2，裁定 R5、R6）。S1 是人工驗證，票做完停在 `stopped — awaiting manual verification`。不做：本紀錄的 Rulings index 行；地圖其他文字 | e581, e583, e585 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：六張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；`dist/tools/<模組>.*` 展開成該模組實際 tracked 的建置產物。
- **`docs/agent-map.md`**：補充規則 §2 要地圖歸擁有生成來源的 lane；第 1 波沒有 lane 擁有生成來源（`tools/fanout-manifest.ts`、`tools/lane-launch.ts`、`bin/agc-init.mjs` 都不是），第 1 波不改地圖；第 2 波地圖歸 e584。
- **`dist/**`**：e581、e583 各只擁有自己原始碼的建置產物；合併後重建，不手解。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e580-e585.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e581`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| E552 S3a 測試標題說排隊、E552 票的 Verification 行同步（E580 S1、S2） | e580 | ✓（第 1 波） |
| `fanout check` 每個 revision 至多一個 `cat-file --batch`、輸出不變（E581 S1、S2） | e581 | ✓（第 1 波） |
| 兩張驗收票的 relaunch 有測試（E582 S1） | e582 | ✓（第 1 波） |
| launcher 拋錯後仍處理排隊請求、清死寫者暫存檔、舊請求加註、新建無 pid 鎖保留、舊的才清、E577 測試檔註解縮短（E583 S1–S6） | e583 | ✓（第 1 波） |
| finish 兩種模式移除 lane 自己加的報告、文件與使用說明同步、lane-protocol 保持 177 行、E577／E579 殘留報告不在（E585 S1–S8） | e585 | ✓（第 1 波） |
| 地圖引用三檔的行號指向合併後的內容、檢查通過、不超過上限（E584 S1、S2） | e584 | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E581、E583 改的是腳本工具（`scripts/fanout.mjs`、`scripts/lane-launch.mjs` 讀的 `dist/`），不是 MCP server 路徑；`bin/agc-init.mjs` 也不在 server 路徑上。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/e580-e585` 自當時的 `main` 開 ← `--no-ff` e580 → e581 → e582 → e583 → e585（e585 需先經人類驗收），每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/e580-e585` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波（e584）：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）。

## Dispatch pins

- e580、e581、e582、e583、e585、e584：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ f7dfa2e
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e580-e585 @ 7e222a4）
- lane-status：primary（main ← integ/e580-e585 @ 7e222a4）release-cd-v5.2.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E580（e580，merge `2c51bd5f`）、E581（e581，`e4a1a831`）、E582（e582，`76d60b07`）、E583（e583，`036ff93f`）、E585（e585，`3f0f2fc8`，人類驗收 S6 後）合進 `integ/e580-e585`（自 `main` `f7dfa2ea` 開），經本波 PR 進 `main`。lane 層 CI run 49230427117、49232172356、49230524782、49233246509、49234633857 綠。
- 五條 lane 已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/<lane>/`；worktree、branch、信箱已清；無新發現、無未配號的發現。
### 待人類決定
- 第 2 波（e584：E584，重指地圖引用 `tools/fanout-manifest.ts`、`tools/lane-launch.ts`、`bin/agc-init.mjs` 的行號）由調節器在本波 PR 合併後開新的整合者；E584 S1 是人工驗證，做完要人類驗收。
- 審查 recommended／optional 要不要開票（整合者不開）：E581、E585 新測試檔開頭註解超過 7 行（`agc check` 註解長度 advisory）；E585 `--abandoned` 遇到 lane 加的報告有未 commit 改動時以「unrelated」字樣拒絕、沒有測試覆蓋 lane 加了又刪的報告、新 git log 程式與 spec 刪除 helper 重複；E583 S3 提示行不在重取鎖後被別份清單持有的拒絕迴圈印出、`removeDeadRequestTemps` 的非 ENOENT 錯誤未捕捉；E582 fixture 分不出票序與列序。
- 是否發版：本清單兩波都合併後再決定。
- 舊 drift：primary 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），只回報、未 sync。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-14 | 人類 | 合併波次表（第 1 波 E580、E581、E582、E583、E585；第 2 波 E584 相依 E581、E583、E585）、裁定 R1、R2、票檔 E580–E585 | `docs/discussions/2026-12-14-e580-e585-merged-waves.md`（*Approval* 列，spec-workshop 核准），commit `d9261702`，PR #367 merge `ad9433a6` |
| 2026-12-14 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（6 張票），核准的 3 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。六張票各一條 lane，無併 lane、無拆票 | 本檔；`docs/discussions/2026-12-14-e580-e585-merged-waves.md` |
| 2026-12-14 | 整合者 | 派工：清單經 PR #368 合進 `main`（merge `f7dfa2ea`），同一 commit 刪掉狀態行為 `狀態：已結案` 的 `specs/fanout-specs-research-cleanup.md`；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面引用的檔與行在 `f7dfa2ea` 都在（`test/e552-resume-ruled-ticket.test.mjs:427-430`、`docs/tickets/E552.md:94`、`tools/fanout-manifest.ts` 的 `fileAt()`、`tools/lane-launch.ts` 的 `acquireLaunchLock`／`writeLaunchRequest`／`pendingLaunchRequests`／`runLaneLaunch`、`bin/agc-init.mjs:3326,4470`、`docs/lane-protocol.md` 177 行、`test/agc-feature-lifecycle.test.mjs:506`；三個新測試檔尚不存在）；完成定義每列都對到票；信箱 `e580`、`e581`、`e582`、`e583`、`e585` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e580 E580 cut（`5a6c8235`）、e582 E582 cut（`6088fa60`）`fanout check --cut` 0 越界、純測試票由 qa task 實作、sr-engineer 確認無需實作，回 `close`；e581 E581 cut（`8a58e677`）單一 task 碰 6 檔超過 `task_size`，請拆成 qa（1 檔）與 sr（5 檔）兩個 task，修訂版（`a248cf50`）回 `close`。三條 lane 照 manifest tier 自行核准 | e580、e582 to-integrator#1、to-lane#1；e581 to-integrator#1–2、to-lane#1–2 |
| 2026-12-14 | 整合者 | 5a：e580 回報核對通過——`feat/e580-s3a-queued-title` @ `7fe2ef2b`、`fanout check` 12 檔 0 越界、證據 APPROVED（T-E580-01）、worktree 乾淨、無新發現；CI run 49230427117 綠；回 `close` | e580 to-integrator#2、to-lane#2 |
| 2026-12-14 | 整合者 | 5a：e582 回報核對通過——`feat/e582-two-accepted-relaunch` @ `01469563`、`fanout check` 11 檔 0 越界、證據 APPROVED（T-E582-01）、worktree 乾淨、無新發現；CI run 49230524782 綠；回 `close`。optional 意見只列入波次報告、不開票 | e582 to-integrator#2、to-lane#2 |
| 2026-12-14 | 整合者 | cut 預審：e583 E583 cut（`8f34a41a`）6 個 task、0 越界、S1–S5 各有 sr task、S6（測試檔註解）歸 qa，回 `close`；e585 E585 cut（`5f6eb13b`）4 個 task、0 越界、S1–S8 皆有實作 task，回 `close`，提醒 e564、e565 測試若需改只由 qa 改。兩條 lane 照 manifest tier 自行核准 | e583、e585 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e581 回報核對通過——`feat/e581-fanout-cat-file-batch` @ `69d8fed3`、`fanout check` 16 檔 0 越界、證據 APPROVED（T-E581-01、T-E581-02）、worktree 乾淨、無新發現；CI run 49232172356 綠；回 `close`。recommended（測試檔頭註解 12 行）與 optional 只列入波次報告、不開票 | e581 to-integrator#4、to-lane#3 |
| 2026-12-14 | 整合者 | 5a：e583 回報核對通過——`feat/e583-launcher-queue-recovery` @ `d546c0cf`、`fanout check` 21 檔 0 越界、證據 APPROVED（T-E583-01..06）、worktree 乾淨、無新發現；CI run 49233246509 綠；回 `close`。兩項 optional 只列入波次報告、不開票 | e583 to-integrator#3、to-lane#2 |
| 2026-12-14 | 整合者 | 5a：e585 回報核對通過——`feat/e585-finish-lane-added-reports` @ `6c1c2ebb`、`fanout check` 17 檔 0 越界、證據 APPROVED（T-E585-01..04）、worktree 乾淨、無新發現；CI run 49233933976 綠；回 `close`。票停在 `stopped — awaiting manual verification`（S6），已請人類驗收。四項 recommended／optional 只列入波次報告、不開票 | e585 to-integrator#3、to-lane#2 |
| 2026-12-14 | 人類 | 驗收 E585：S6 人工驗證通過——`feat/e585-finish-lane-added-reports` @ `6c1c2ebb` 的 finish 使用說明兩段、`docs/lane-protocol.md:44`、`docs/install.md` 的 `--shipped` 第 5 步與 `--abandoned` 第 3 步，都寫明移除的報告是檔名帶 lane 名的加上 lane 自己的 commit 在記錄的 fork point 之後加的，沒有 fork point 記錄只比對檔名 | 整合者 session，2026-12-14 |
| 2026-12-14 | 整合者 | 5a：e585 驗收後回報（`182eb66b`，只改票檔 `status: done`）核對通過，`fanout check` 0 越界；CI run 49234633857 綠；回 `close` | e585 to-integrator#4、to-lane#3 |
| 2026-12-14 | 整合者 | 5b：`integ/e580-e585` 自 `main` `f7dfa2ea` 開，`--no-ff` 依序合 e580（`2c51bd5f`）、e581（`e4a1a831`）、e582（`76d60b07`）、e583（`036ff93f`）、e585（`3f0f2fc8`，人類驗收後），每次 merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping` 皆 exit 0。roll-up：e580 1 task、e581 2、e582 1、e583 6、e585 4，每條 hop 4／14、review_round 0／4 | 本檔 |
| 2026-12-14 | 整合者 | 第 2 波接手：調節器開窗「接手 specs/fanout-e580-e585.md，開始第 2 波次」；`fanout handoff --check` exit 0（3 MOVED，PR #369 合併後預期）；Stage 3 核對 1–3 通過（E581、E583、E585 的 merge 都在 `origin/main` `2b589f1d`、`docs/agent-map.md` 與 `docs/tickets/E584.md` 在、`check:agent-map` exit 0、地圖 48,820 bytes）；信箱 `e584` 建立並 armed（baseline 0）；第 2 波由啟動器開 | 本檔；`agc-conductor.json` |
| 2026-12-14 | 整合者 | cut 預審：e584 E584 cut（`801490dc`）`fanout check --cut` 0 越界、S1、S2 皆有 sr task（T-E584-02、03）、qa 稽核表先於實作、無選項無 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e584 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e584 回報核對通過——`feat/e584-map-citations` @ `46c9d01f`、`fanout check` 14 檔 0 越界、證據 APPROVED（T-E584-01..03）、worktree 乾淨、無新發現；CI run 49238886780 綠；回 `close`。票停在 `stopped — awaiting manual verification`（S1）。審查註記同模型偏差只列入波次報告 | e584 to-integrator#3、to-lane#2 |
| 2026-12-14 | 人類 | 驗收 E584：S1 人工驗證通過——`feat/e584-map-citations` @ `46c9d01f` 的 `docs/agent-map.md` 引用 `tools/fanout-manifest.ts`、`tools/lane-launch.ts`、`bin/agc-init.mjs` 的 47 處指到合併後的內容，finish 刪除句（:143、:144、:216）補上 E585 行為 | 整合者 session，2026-12-14 |
| 2026-12-14 | 整合者 | 5b：`integ/e580-e585` 自 `main` `2b589f1d` 重開，`--no-ff` 合 e584（`8f2248e0`，人類驗收後 `ccf1b166`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping` 皆 exit 0。roll-up：e584 3 task、hop 4／14、review_round 0／4 | 本檔 |
