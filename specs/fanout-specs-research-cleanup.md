# Fan-out: 清理現有的 specs、research 與退役文件（E586–E588，兩個波次）
base: 1e05b74f    integration branch: integ/specs-research-cleanup
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-14。人類核准 2026-12-14（spec-workshop 波次表）；第 1 波（E587、E588）經 PR #360 進 `main`（merge `315960b1`）；第 2 波（e586：E586）合進 `integ/specs-research-cleanup`（merge `9a6e0eac`，自 `main` `c0f17ea0` 重開），經本波 PR 進 `main`。例外：第 1 波合併順序偏離清單（見 Decisions 2026-12-14 5b 列）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-14-specs-research-cleanup.md」，2026-12-14）。票面以 `docs/tickets/E586.md`..`E588.md` 與討論紀錄的裁定 R1–R13 為準、不重開。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 列，PR #358 merge `fda5797e`）。每個波次各一個 PR 合進 `main`，不發版；v5.2.0 等本清單兩波都合併（`docs/discussions/2026-12-12-release-and-map-leftovers.md` R1、R4）。

## 派工前核對（整合者，2026-12-14）

- `main` = `origin/main` = `fda5797e`（PR #358）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地 `feat/*`、`integ/*` branch；remote 還留著 `origin/integ/wave1-observations`（上一份清單的 integration branch，未被 repo 設定刪掉，只回報）。
- primary handoff 停在 `release-cd-v5.1.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-*.md` 中狀態行以 `狀態：已結案` 開頭的只有 `specs/fanout-wave1-observations.md`，與本清單同一 commit 刪除；其餘 22 份由 E586 刪（它們在 `daa628f2` 已 tracked）。

### 讀者測試

- 整合者，2026-12-14，在 `fda5797e`，讀票面並 grep `test/` 中讀各改動檔或改動字串的測試，未跑測試。
  - E587：釘改動字串的是 `test/e394-release-sop`、`test/feature-lease`、`test/e439-rationale-fenced-stories`（都在 allowed paths）；`test/e437-repo-only-paths` 只斷言不存在，不需改；`test/e130-lane-default:242`、`test/render-structure:128,199` 只在註解提到 `specs/release-sop-history.md`（R5，不改）。compose golden 不含這些行（`grep -rl "research/\|release-sop-history" test/fixtures/compose-golden` 空）；`test/context-budget.test.mjs` 是上限，content 只縮短。`embedding_model` 錯誤訊息：`test/rag*.test.mjs`、`test/e461-*`、`test/e453-*` 不比對 `research/` 子字串。
  - E588：`test/e539-dockerfile-sources` 只查 `docs/qa-flow-enforcement-architecture.md` 存在；`test/check-version` CTS 測試在 fixture 裡自寫該檔；`scripts/check-transitions-sync.mjs`（`postbuild`）只讀轉移矩陣，S4 的 `npm run build` 驗證；`test/e562-agent-map-index` S8 只看地圖索引開頭兩行，地圖行數不變。
  - E586：票面已列出要移的釘（`test/e299-check-bookkeeping`、`test/e158-range-subject:127`、`test/e549-cite-prs-remove-reports:44`、`test/agc-adapters:955-985`）。
- 共用生成物：`content/**` 只在第 1 波歸 e587；`docs/agent-map.md` 只在第 1 波歸 e588；`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` 沒有 lane 擁有、也不需重產。
- `docs/agent-map.md` 的引用（`check:agent-map` 只查行存在）：地圖引用 `content/skill-design-auditor.md:20-30,25-26,20`、`content/skill-pm.md` 最大 `:97`、`content/skill-release-engineer.md` 最大 `:52`、`tools/registry.ts:515,1248`；e587 的改動都在這些行之後或是行內修改，不得移動這些行號。地圖不引用 E588 改的三份文件。
- `tools/registry.ts` 是地圖的生成來源，但 `:676` 的錯誤訊息不輸出到地圖（E587 票面）；e587 不跑 `npm run agent-map`、不改地圖，`npm run check:agent-map` 保持 exit 0。
- `dist/**`：只有 e587 改 `dist/tools/registry.js`、`dist/tools/registry.js.map`；`scripts/*.mjs` 不編譯。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e587 | E587 | feat/e587-shipped-pointers | ../agent-governance-mcp-lanes/e587 | `content/skill-release-engineer.md`、`content/constitution-rationale.md`、`content/skill-design-auditor.md`、`content/skill-pm.md`、`tools/registry.ts`、`dist/tools/registry.js`、`dist/tools/registry.js.map`、`test/e394-release-sop.test.mjs`、`test/feature-lease.test.mjs`、`test/e439-rationale-fenced-stories.test.mjs`、`specs/e587-*.md`、`.current/e587/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、其他 `content/**`、`dist/tools/registry.*` 以外的 `dist/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e437-repo-only-paths.test.mjs`、其他 `test/**` | 做：E587——刪 `content/skill-release-engineer.md:108` 整行；`content/constitution-rationale.md:12-13` 兩個 `research/` 來源（句子保留其餘來源）；`content/skill-design-auditor.md:27`、`:55` 的 `research/mode-feature-process-retrospective.md` 引用連同 `§四#` 節號（故事文字保留）、`:62` 只含指標的 fence 整個刪；`content/skill-pm.md:104` 的 `; see research/process-retrospective.md`；`tools/registry.ts:676` 錯誤訊息的 `— see research/xenova-reachability.md`；重建 `dist/`；移三個測試檔的釘（S1–S4，裁定 R6）。`content/skill-design-auditor.md` 第 1–30 行、`content/skill-pm.md` 第 1–97 行、`content/skill-release-engineer.md` 第 1–52 行、`tools/registry.ts` 第 1–676 行的行號不得移動（地圖引用），`npm run check:agent-map` 保持 exit 0，不改地圖。不做：`specs/<feature>.md`、`research/<topic>.md` 這類佔位路徑；程式與測試註解中的 spec 指標（R5） | 無 | 1 |  |
| e588 | E588 | feat/e588-doc-git-show | ../agent-governance-mcp-lanes/e588 | `docs/agent-map.md`、`docs/architecture.md`、`docs/qa-flow-enforcement-architecture.md`、`docs/schema-versions.md`、`specs/e588-*.md`、`.current/e588/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`CHANGELOG.md`、`docs/backlog.md`、`content/**`、`dist/**`、`scripts/**`、`tools/**`、`test/**` | 做：E588——地圖 `:138`、`:139`、`:140` 的 spec 引用改 `git show 8b5ab4ed:specs/e552-resume-ruled-ticket.md`（保留行 26、91）、`git show 6dc9abe9:specs/e560-agent-map-content.md`、`git show 8f308947:specs/e443b-lane-launcher-architecture.md`，每行留在原位、地圖行數不變（R10）；刪 `docs/architecture.md:254`（兩個連結）與 `:285`、`docs/qa-flow-enforcement-architecture.md:5`、`:193`（三個引用）、`:588`、`:749`、`docs/schema-versions.md:4-5` 的 spec 指標，句子改寫成沒有指標也讀得通（R11）（S1–S4）。不做：`docs/architecture.md:280` 的 `specs/PRD.md`（server 探測的路徑）；佔位路徑；歷史紀錄；Rulings index 行 | 無 | 1 |  |
| e586 | E586 | feat/e586-bulk-delete | ../agent-governance-mcp-lanes/e586 | `specs/**`、`research/**`、`NEW-TICKETS.md`、`docs/v4.0.0-new-tickets.md`、`docs/v4.0.0-execution-plan.md`、`docs/prompt-audit-2026-11-18.md`、`docs/prompt-audit-2026-11-18.diff`、`docs/agc-feedback-2026-09-08.md`、`docs/integrator-session-per-wave-2026-10-07.md`、`docs/integrator-revision-2026-10-08.md`、`docs/discussion-2026-11-10-gate-retro-and-full-auto.md`、`docs/lane-protocol-addendum.md`、`scripts/check-bookkeeping.mjs`、`test/e299-check-bookkeeping.test.mjs`、`test/e158-range-subject.test.mjs`、`test/e549-cite-prs-remove-reports.test.mjs`、`test/agc-adapters.test.mjs`、`.current/e586/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-specs-research-cleanup.md`（本清單）、`CHANGELOG.md`、`docs/backlog.md`、`docs/tickets/**`、`docs/discussions/**`、`docs/agent-map.md`、`tasks.md`、`content/**`、`dist/**`、`tools/**`、其他 `test/**` | 做：E586——一次 `git rm` 刪掉 `git ls-tree -r --name-only daa628f2 -- specs research` 列出的每個檔（不刪整個資料夾；本清單在 `daa628f2` 之後才寫，保留），刪 R9 的八份文件與根目錄 `NEW-TICKETS.md`；拿掉 `scripts/check-bookkeeping.mjs` 的檢查 (3) 與三個測試檔的 queue fixture；刪 `test/agc-adapters.test.mjs` 的 E104(ii)、留 E104(i)；刪 `docs/lane-protocol-addendum.md` 提到 `NEW-TICKETS.md` 的兩行，§4 空了就連標題刪、後面各節不重編（S1–S8，裁定 R1、R2、R4、R7、R8、R9、R12、R13）。依 R8 本票不受 `task_size` 的五檔上限（理由寫在票面）。lane 刪 `NEW-TICKETS.md` 是 R13 核准的改動，整合者的退役發現檔檢查不套用。不做：程式與測試註解的 spec 指標（R5）、`content/` 與 `tools/registry.ts`（E587）、現行文件的指標（E588）、歷史紀錄、`tasks.md`、凍結的測試 fixture | e588 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：三張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping。
- **`docs/agent-map.md`**：補充規則 §2 要地圖歸擁有生成來源的 lane；本波擁有生成來源的是 e587（`tools/registry.ts`），擁有地圖的是 e588。e587 改的訊息不輸出到地圖、行號不動，不需重產，所以地圖只歸 e588；整合時 `npm run agent-map` 後 `git diff --exit-code -- docs/agent-map.md` 驗證地圖未因 e587 過期。
- **`specs/**`**：e586 擁有整個資料夾（票的 allowed paths），但只刪 `daa628f2` 列出的檔；本清單列在禁止欄，S7 驗證。
- **`dist/**`**：只給 e587 自己原始碼的建置產物，與 allowed paths 一字不差；合併後重建，不手解。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-specs-research-cleanup.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；e587、e588 每個 task 在 `task_size` 內；e586 的刪除 task 依 R8 例外，其他 task 仍在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e587`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `content/`、`templates/` 不再指向具體的 specs 或 research 檔；release SOP 結尾無歷史指標；design-auditor 與 pm 的故事保留、無引用；embedding-model 錯誤不提 research 檔（E587 S1–S4） | e587 | ✓（第 1 波） |
| 地圖三個 spec 引用改 `git show` 形式且通過檢查；現行文件只剩 `specs/PRD.md`；build 與轉移檢查通過（E588 S1–S4） | e588 | ✓（第 1 波） |
| `daa628f2` 的 specs 與 research 檔全刪、R9 文件與 `NEW-TICKETS.md` 刪除、記帳檢查不讀 queue 檔且通過、E104(ii) 移除、附錄不提 `NEW-TICKETS.md`、本清單保留、地圖引用仍可解析（E586 S1–S8） | e586 | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run agent-map` 後地圖無差異、`npm run check:agent-map` exit 0。E587 改 `tools/registry.ts`（MCP server 路徑），合併建置後重啟 primary 的 MCP server（補充規則 §5）。
- 第 2 波：E586 刪掉 `docs/v4.0.0-new-tickets.md` 並拿掉檢查 (3)，該波整合者的 `check:bookkeeping` 跑的是合併後的腳本。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/specs-research-cleanup` 自當時的 `main` 開 ← `--no-ff` e587（共用生成物 `content/**`）→ e588（共用生成物 `docs/agent-map.md`），每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/specs-research-cleanup` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波（e586）：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）。

## Dispatch pins

- e587、e588、e586：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ c0f17ea
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/specs-research-cleanup @ 263f14d）
- lane-status：primary（main ← integ/specs-research-cleanup @ 263f14d）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E587、E588 經 PR #360 進 `main`（merge `315960b1`）。
- 第 2 波：E586（lane e586）合進 `integ/specs-research-cleanup`（自 `main` `c0f17ea0` 重開；merge `9a6e0eac`），經本波 PR 進 `main`。lane 層 CI run 49217702861 綠；刪 511 檔（`daa628f2` 列出且仍 tracked 的 502 個 specs／research 檔、R9 八份文件、`NEW-TICKETS.md`），`specs/fanout-wave1-observations.md` 已在 PR #359 刪掉。
- lane e586 已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/e586/`；無新發現、無未配號的發現。
### 待人類決定
- 是否發版：v5.2.0 依 `docs/discussions/2026-12-12-release-and-map-leftovers.md` 等本清單兩波都合併，本波合併後條件成立。
- primary 的 MCP server 要重啟，才會跑 E587 改過的 `tools/registry.ts`（第 1 波起未確認）。
- 審查 recommended／optional 要不要開票（整合者不開）：`scripts/check-bookkeeping.mjs` 的 backlogModel 仍算已無檢查讀取的 closed 狀態（`:235` 註解還寫 closed state）；`test/agc-adapters.test.mjs` 的 `More: specs/e260e-comment-rationale.md` 註解指向已刪的檔（R5，留給 comments 題目）。
- 舊 drift：primary 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），只回報、未 sync。
- remote 留有 `origin/integ/wave1-observations`，是否刪除。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-14 | 人類 | 波次表（第 1 波 E587、E588；第 2 波 E586 相依 E588）、裁定 R1–R13、票檔 E586–E588 | `docs/discussions/2026-12-14-specs-research-cleanup.md`（*Approval* 列，spec-workshop 核准），commit `811d9e5e`，PR #358 merge `fda5797e` |
| 2026-12-14 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。三張票各一條 lane，無併 lane、無拆票 | 本檔；`docs/discussions/2026-12-14-specs-research-cleanup.md` |
| 2026-12-14 | 整合者 | 派工：清單經 PR #359 合進 `main`（merge `1e05b74f`，CI test (20)、test (22) 綠），同一 commit 刪掉狀態行為 `狀態：已結案` 的 `specs/fanout-wave1-observations.md`；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面引用的檔與行在 `fda5797e` 都在（`content/skill-release-engineer.md:108`、`content/constitution-rationale.md:12-13`、`content/skill-design-auditor.md:27,55,62`、`content/skill-pm.md:104`、`tools/registry.ts:676`、`docs/agent-map.md:138-140`、`docs/architecture.md:254,280,285`、`docs/qa-flow-enforcement-architecture.md:5,193,588,749`、`docs/schema-versions.md:4-5`、`docs/lane-protocol-addendum.md:28,38`、`scripts/check-bookkeeping.mjs:38`、`test/agc-adapters.test.mjs:955`；`daa628f2` 的 specs 與 research 共 503 檔；三個 git show sha 皆為各檔最後一次 commit）；完成定義每列都對到票；信箱 `e587`、`e588` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e588 E588 cut（`90b425c9`）`fanout check --cut` exit 0、S1–S4 由 T-E588-02、T-E588-03 實作、4 檔、無選項與 needs human ruling，同意 `qa-flow:193` 一併拿掉 `AC-4`、`:748` 以 `no-design.";` 收尾（與 `gates/registry.ts:203` 一致），回 `close`；e587 E587 cut（`ca27397a`）`fanout check --cut` exit 0、S1–S4 由 T-E587-02、T-E587-03 實作，回 `close`；接受 E8：刪 `tools/registry.ts:651` 註解中的 `see research/xenova-reachability.md`（tsc 保留到 `dist/tools/registry.js:574`，不刪則 S4 必紅；擁有檔內、行內修改、行號不動）。兩條 lane 照 manifest tier 自行核准 | e588 to-integrator#1、to-lane#1；e587 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e588 回報核對通過——`feat/e588-doc-git-show` @ `2ce761be`、`fanout check` 0 越界、證據 Round 1 APPROVED（covers T-E588-01..03）、worktree 乾淨、無新發現；CI run 49212999447 綠；回 `close` | e588 to-integrator#2、to-lane#2 |
| 2026-12-14 | 整合者 | 5a：e587 回報核對通過——`feat/e587-shipped-pointers` @ `28a146dd`、`fanout check` 21 檔 0 越界、證據 Round 1 APPROVED（covers T-E587-01..03）、worktree 乾淨、無新發現；CI run 49213749681 綠；回 `close`。code-reviewer 的 comments advisory（`test/e439-rationale-fenced-stories.test.mjs:1` 檔頭註解 15 行）只列入波次報告、不開票 | e587 to-integrator#3、to-lane#2 |
| 2026-12-14 | 整合者 | 5b：合併順序偏離清單（清單寫 e587 先）：我的指令串中途失敗，e588 的 `--no-ff` merge 落在本地 `main`（`ca3f8628`，未 push）；不用破壞性操作，改自該 commit 開 `integ/specs-research-cleanup` 再合 e587（`3233f380`），兩次 merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突。兩條 lane 的改動檔互不重疊，順序不影響結果。本地 `main` 暫時領先 `origin/main`，本波 PR 合併後 `pull --ff-only` 即回到一致。合併後 `npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`npm run agent-map` 後地圖無差異、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping` 皆 exit 0。E587 改了 `tools/registry.ts`：primary 的 MCP server 需重啟（交人類） | 本檔 |
| 2026-12-14 | 整合者 | 交接段事實更新：PR #360（merge `315960b1`）合併後，交接段的「目標分支對 origin」「未 push 的 commit」仍是合併前本地 `main` 領先 5 的狀態，`handoff --check` 報 DIFF；改成合併後的事實（另一個 docs PR） | 本檔 |
| 2026-12-14 | 整合者 | 第 2 波接手：調節器以「接手 specs/fanout-specs-research-cleanup.md，開始第 2 波次」開窗；`handoff --check` exit 0（目標分支 MOVED `315960b`→`c0f17ea`）；Stage 3 核對 1–3 通過（E586 的 15 個檔皆 tracked、票面行號在 `c0f17ea0` 皆在、`check:agent-map` exit 0、`daa628f2` 列出的 503 檔中 `specs/fanout-wave1-observations.md` 已刪）；信箱 `e586` 建立並 armed（baseline 0）；啟動器開 e586 | 本檔 |
| 2026-12-14 | 整合者 | cut 預審：e586 E586 cut（`cfa532d1`）`fanout check --cut` exit 0、S1–S9 皆有實作 task（S9 為 `test/e299-check-bookkeeping.test.mjs` 的改基準，在擁有欄內）、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e586 to-integrator#1、to-lane#1 |
| 2026-12-14 | 整合者 | 5a：e586 回報核對通過——`feat/e586-bulk-delete` @ `57e4e3cf`、`fanout check` 528 檔 0 越界、證據 Round 1 APPROVED（covers T-E586-01..03）、worktree 乾淨、無新發現；CI run 49217702861 綠；回 `close`。code-reviewer 的 recommended／optional 只列入波次報告、不開票 | e586 to-integrator#3、to-lane#2 |
| 2026-12-14 | 整合者 | 5b：`integ/specs-research-cleanup` 自 `main` `c0f17ea0` 重開（第 1 波的 remote 同名 branch 已是 `main` 的祖先）、`--no-ff` 合 e586（`9a6e0eac`），merge-invariants PASS、無衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`npm run agent-map` 後地圖無差異、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping`（合併後的腳本，無檢查 (3)）皆 exit 0。roll-up：e586 3 task、hop 4／14、review_round 0／4 | 本檔 |
