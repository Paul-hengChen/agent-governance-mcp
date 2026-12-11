# Fan-out: 工作結束時刪 spec（E563–E569，兩個波次）
base: 6b50f8c4    integration branch: integ/delete-specs-at-finish
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：第 1 波（E563–E568）已合進 `integ/delete-specs-at-finish`，經本波 PR 進 `main`；下一個要開的是第 2 波（E569），由調節器在本波 PR 合併後開新的整合者接手。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-11-delete-specs-at-finish.md」，2026-12-11）。票面以 `docs/tickets/E563.md`..`E569.md` 與討論紀錄的裁定 R1–R22 為準、不重開。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 列，PR #345 merge `2f5a2d1c`）。每個波次各一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-11）

- `main` = `origin/main` = `2f5a2d1c`（PR #345）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。
- primary handoff 停在 `release-cd-v5.1.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試

- 整合者，2026-12-11，在 `2f5a2d1c`，讀票面並 grep `test/` 中讀各改動檔或改動字串的測試，未跑測試。各票票面已列出要移的釘；grep 沒找到落在 allowed paths 外、又比對到改動部分的測試：
  - `specs/qa-flow-enforcement-architecture.md` 只被 `test/check-version.test.mjs`、`test/e437-repo-only-paths.test.mjs`、`test/e539-dockerfile-sources.test.mjs` 讀，都在 E563。
  - `specs/archive`／`specs/abandoned`／`abandoned/`／`SHIPPED_EVIDENCE_DIRS`／`ABANDON_HARVEST_DIRS` 的讀者（`test/e213-*`、`test/e447-mode-off`、`test/e217-*`、`test/e447-lane-seed-finish`、`test/agc-feature-lifecycle`、`test/e180-*`、`test/e351-*`）都在 e564 lane（E564 ∪ E565）；`test/release-staging.test.mjs:668` 的 `specs/abandoned/lane/e-other.md` 是 `deriveRangeSpecs` 的輸入資料，不讀 finish 的輸出。`test/e447-init-knowledge.test.mjs:249-275` 釘 usage 的 `init`、`feature start`、`feature reseed` 段落，沒釘 E564／E565 改的 finish 段落。
  - `Long rationale`／`spec/design file` 只在 `test/e258a-comment-rule.test.mjs`；compose golden 都在 E566。`test/context-budget.test.mjs` 不量 release-engineer 與 integrator SOP；E566 字數不變（票面 S2）。
- 共用生成物：`content/**`、`test/fixtures/compose-golden/**` 第 1 波只歸 e566（E566、E567、E568 都改 `content/**`，併成一條 lane）；`test/context-budget.test.mjs` 沒有 lane 改；`docs/agent-map.md` 第 1 波沒有 lane 擁有、第 2 波歸 e569。
- `docs/agent-map.md` 的引用：第 1 波各 lane 改的檔被地圖引用 95 處；`check:agent-map`（`pretest`）只查行存在。最緊的是 `docs/lane-protocol.md:177`（檔案正好 177 行）：e564 lane 不得讓它少於 177 行。改了行號的引用由 E569 在第 2 波改指。
- `dist/**`：`bin/agc-init.mjs` 不編譯，E564／E565 不動 `dist/`；`dist/tools/transitions.*` 歸 e563、`dist/tools/comment-scan.*` 歸 e566。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e563 | E563 | feat/e563-transitions-matrix-docs | ../agent-governance-mcp-lanes/e563 | `specs/qa-flow-enforcement-architecture.md`、`docs/qa-flow-enforcement-architecture.md`（新，`git mv`）、`scripts/check-transitions-sync.mjs`、`Dockerfile`、`tools/transitions.ts`、`dist/**`（只改 `dist/tools/transitions.*`）、`test/e539-dockerfile-sources.test.mjs`、`test/check-version.test.mjs`、`test/e437-repo-only-paths.test.mjs`、`specs/e563-*.md`、`.current/e563/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`templates/**`、`dist/tools/transitions.*` 以外的 `dist/**`、其他 `test/**` | 做：E563——`git mv` 整份矩陣文件到 `docs/`、內容不改；`scripts/check-transitions-sync.mjs` 讀新路徑（`:17` 及 `:3`、`:174`、`:181`）；`Dockerfile:16` COPY 來源與目的；`tools/transitions.ts` 六處註解改路徑且行數不變；三個測試改新路徑（S1–S4，裁定 R3）。歷史紀錄（`CHANGELOG.md`、`docs/backlog.md`、已結案票、`docs/discussions/*`、`research/*`、其他 `specs/*`）不改。`npm run check:agent-map` 保持 exit 0，不改地圖。不做：刪任何 spec、改寫矩陣內容 | 無 | 1 |  |
| e564 | E564、E565 | feat/e564-finish-deletes-specs | ../agent-governance-mcp-lanes/e564 | `bin/agc-init.mjs`、`docs/install.md`、`docs/lane-protocol.md`、`docs/config.md`、`test/e547-finish-deletes-reports.test.mjs`、`test/e213-shipped-ignored-shape.test.mjs`、`test/e447-mode-off.test.mjs`、`test/e447-lane-seed-finish.test.mjs`、`test/e351-lane-protocol-gaps.test.mjs`、`test/e385-worktree-evidence.test.mjs`、`test/e205-primary-side-effects.test.mjs`、`test/e180-abandoned-harvest.test.mjs`、`test/e217-abandoned-specs-harvest.test.mjs`、`test/agc-feature-lifecycle.test.mjs`、`test/e335-symlinked-pending-harvest.test.mjs`、`test/e564-*.test.mjs`（新，qa 定名）、`test/e565-*.test.mjs`（新，qa 定名）、`specs/e564-*.md`、`.current/e564/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、`content/**`、`dist/**`、`scripts/**`、`tools/**`、其他 `test/**`（含 `test/e447-init-knowledge.test.mjs`、`test/release-staging.test.mjs`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`） | 做：每張票的 spec 一律以 lane 名開頭（`specs/e564-<票>-*.md`，例如 `specs/e564-e565-abandon.md`），才在 lane bookkeeping 內。（依序）E564——`finish --shipped` 刪 lane 自己加的 spec：`specs/` 第一層、lane 自己 first-parent 上非 merge commit 在記下的 fork point（`base-sha`）之後新增的檔，排除 `specs/fanout-*.md`，限 `--base` 上仍在的檔；與 E547 報告刪除同一個 commit；fork point `unknown` 不刪並印一行；被 ignore 的 spec 不再複製到 `specs/archive/<ticket>/`；knowledge mode 下 lane 新建的 spec 不複製回去、改過的 seeded spec 照舊複製；usage、`docs/install.md`、`docs/lane-protocol.md`、`docs/config.md` 與 `bin/agc-init.mjs` 註解跟著改（S1–S7，裁定 R2、R13、R16、R17、R18）。E565——`finish --abandoned` 在保留分支的 commit 裡刪報告與 lane 加的 spec（同一判定），commit 標題 `chore(lane): abandon <t> — reports and specs removed`；不再複製到 `qa_reports/abandoned/`、`review_reports/abandoned/`、`specs/abandoned/`；knowledge mode 不複製任何 spec；用不到的常數移除；分支照留（S1–S6，裁定 R9、R11、R13、R17、R18、R21）。`docs/lane-protocol.md` 不得少於 177 行（地圖引 `:177`），`npm run check:agent-map` 保持 exit 0，不改地圖。不做：fan-out 清單（E568）、沒有 lane 加的 spec 與現有 spec（R4）、`design/`、`research/`（R12）、已存在的 `specs/archive/`、`abandoned/` 資料夾 | 無 | 1 |  |
| e566 | E566、E567、E568 | feat/e566-specs-deleted-rules | ../agent-governance-mcp-lanes/e566 | `content/const-15-core-tail.md`、`tools/comment-scan.ts`、`dist/**`（只改 `dist/tools/comment-scan.*`）、`test/e258a-comment-rule.test.mjs`、`test/fixtures/compose-golden/*.txt`、`test/e566-*.test.mjs`（新，qa 定名）、`scripts/release.mjs`、`content/skill-release-engineer.md`、`docs/release-cd.md`、`test/e548-release-removes-reports.test.mjs`、`test/e394-release-script.test.mjs`、`test/release-staging.test.mjs`、`test/e394-release-sop.test.mjs`、`test/e405-release-runner.test.mjs`、`test/e463-release-gh-checks.test.mjs`、`test/e567-*.test.mjs`（新，qa 定名）、`content/skill-integrator.md`、`test/e178a-integrator-role.test.mjs`、`test/e288-integrator-stage0.test.mjs`、`test/e292-integrator-sop.test.mjs`、`test/e329-integrator-sop-followups.test.mjs`、`test/e349-integrator-repo-facts.test.mjs`、`test/e443a-integrator-sop.test.mjs`、`test/e443b-scheduling.test.mjs`、`test/e447-served-text.test.mjs`、`test/e482-integrator-test-impact.test.mjs`、`test/e491-target-branch.test.mjs`、`test/e495-same-wave-deps.test.mjs`、`test/e568-*.test.mjs`（新，qa 定名）、`specs/e566-*.md`、`.current/e566/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`docs/backlog.md`、`docs/agent-map.md`、其他 `content/**`、`bin/**`、其他 `scripts/**`、其他 `tools/**`、`dist/tools/comment-scan.*` 以外的 `dist/**`、其他 `test/**`（含 `test/context-budget.test.mjs`、`test/compose-equivalence.test.mjs`、`test/e486-insertion-lane.test.mjs`、`test/e285-integrator-session-handoff.test.mjs`） | 做：每張票的 spec 一律以 lane 名開頭（`specs/e566-<票>-*.md`，例如 `specs/e566-e567-release-spec.md`），才在 lane bookkeeping 內。（依序）E566——憲法註解規則句改成「a tracked file under docs/」（字數不變，`test/context-budget.test.mjs` 不改且要綠）；`tools/comment-scan.ts:58` 同義改；重產 compose golden（`npm run build && node scripts/capture-constitution-golden.mjs`）（S1–S4，裁定 R8）。E567——release script Step 7a 依 handoff `active_feature` 刪 tracked 的 `specs/<active_feature>.md`，併入 `ctx.removedReports`；8a-3 把 7a 刪除集合裡的 spec 算在；untracked 的照舊由 release commit 加入；`content/skill-release-engineer.md:29`、`:48` 與 `docs/release-cd.md:10` 改寫且行位置不變（S1–S6，裁定 R15、R22）。E568——integrator SOP Stage 1 step 6 加一句：寫新清單的同一個 commit 刪目標分支上其他狀態行為 `狀態：已結案` 的 `specs/fanout-*.md`，狀態行指名下一波的保留；`"knowledge": "local"` 時從 primary 的 `specs/` 刪；Stage 6 不動（S1–S3，裁定 R14）。`npm run check:agent-map` 保持 exit 0，不改地圖。不做：重寫既有註解、舊 release spec、conductor／launcher／`scripts/fanout.mjs`、地圖（E569） | 無 | 1 |  |
| e569 | E569 | feat/e569-agent-map-deletions | ../agent-governance-mcp-lanes/e569 | `docs/agent-map.md`、`specs/e569-*.md`、`.current/e569/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`content/**`、`dist/**`、`test/**`、`scripts/**`、`bin/**`、`tools/**` | 做：E569——地圖 Artifact genealogy 的 fan-out 清單、feature spec、architecture spec、`qa_reports/*`、`review_reports/*` 的 **Deleted** 行改成本討論裁定的刪除方式並引合併後的程式行；地圖中指向 E563–E568 改動檔的每個 `file:line` 引用改指合併後的同一內容；`npm run check:agent-map` exit 0、檔案 ≤ 102,400 bytes；停在 awaiting manual verification，S1 由人類判（S1–S2，裁定 R3、R9、R11、R13–R17）。不做：Rulings index 行、其他地圖文字 | e563, e564, e566 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- **併 lane**（不是拆票，票面不變）：
  - e564 = E564 + E565：兩票都改 `bin/agc-init.mjs`、`docs/install.md`、`docs/lane-protocol.md`，並共用 `test/e213-*`、`test/e351-*`、`test/e447-lane-seed-finish`、`test/e205-*`；擁有欄 = 兩票 allowed paths 的聯集。E564 先、E565 後（同一組函式）。
  - e566 = E566 + E567 + E568：三票都改 `content/**`（補充規則 §2 的共用生成物，每波只能一條 lane）；擁有欄 = 三票 allowed paths 的聯集。
- **`dist/**`**：e563、e566 都擁有 `dist/**`（`fanout.mjs waves` 只接受與 allowed paths 一字不差的 glob），實際只各改自己原始碼的建置產物（`dist/tools/transitions.*`、`dist/tools/comment-scan.*`），範圍切線與禁止欄寫明；合併後重建，不手解。E564 的 `dist/**` 不給（`bin/agc-init.mjs` 不編譯）。
- **多票 lane 的 spec 命名**：lane bookkeeping 只認 `specs/<lane>-*.md`，所以 e564 lane 的 E565 spec 寫成 `specs/e564-e565-*.md`、e566 lane 的 E567／E568 spec 寫成 `specs/e566-e567-*.md`／`specs/e566-e568-*.md`。
- **跨波**：`docs/agent-map.md` 只在第 2 波歸 e569。
- lane bookkeeping：`specs/<ticket>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-delete-specs-at-finish.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e564`）；多票 lane 每張票各送一次 cut；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。
- **人類驗收的票**（E569 S1）：code-reviewer PASS 後停在 awaiting manual verification 並回報；人類判過後，**lane 視窗不要關**，由同一個 lane session 只改 status 行為 `done` 並 commit。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 矩陣文件移到 `docs/`，建置、Docker、測試都讀新路徑，沒有活引用指舊路徑（E563 S1–S4） | e563 | ✓（第 1 波） |
| `finish --shipped` 刪 lane 自己加的 spec，不靠檔名、不刪 merge 進來的、fork point 不明不刪；ignore 的不再進 `specs/archive/`；knowledge mode 規則（E564 S1–S6） | e564 | ✓（第 1 波） |
| `finish --abandoned` 在保留分支刪報告與 lane 加的 spec，不再複製到任何 `abandoned/`（E565 S1–S5） | e564 | ✓（第 1 波） |
| usage 與 `docs/install.md`、`docs/lane-protocol.md`、`docs/config.md` 說明刪除（E564 S7、E565 S6） | e564 | ✓（第 1 波） |
| 註解規則指向 `docs/` 下的檔、字數不變、golden 相符、comment scan 同義（E566 S1–S4） | e566 | ✓（第 1 波） |
| release commit 刪 tracked release spec、8a-3 不停、名稱取自 `active_feature`、dry run 列出、untracked 照舊、runbook 記載（E567 S1–S6） | e566 | ✓（第 1 波） |
| integrator Stage 1 刪已結案清單、knowledge mode 從 primary 刪、Stage 6 不變（E568 S1–S3） | e566 | ✓（第 1 波） |
| 地圖的 Deleted 行與改了行號的引用對上合併後程式、通過檢查且在 cap 內（E569 S1–S2） | e569（S1 人類驗收） | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E563 改 `tools/transitions.ts` 只動註解；E566 改 `tools/comment-scan.ts`（`agc check` 的 advisory，不在 MCP server 路徑）。
- 第 1 波 Stage 6 的 `agc feature finish` 由 primary 在 `integ/delete-specs-at-finish` 上跑，用的是合併後含 E564／E565 的 `bin/agc-init.mjs`：本波 lane 自己加的 spec 會在 finish 時刪掉（dogfood）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/delete-specs-at-finish` 自當時的 `main` 開 ← `--no-ff` e566（共用生成物 `content/**`、compose golden）→ e563 → e564，每次 merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐 lane `finish <lane> --shipped --base integ/delete-specs-at-finish` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）；e569 等人類驗收 S1 才合併。

## Dispatch pins

- e563、e564、e566、e569：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 6b50f8c
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/delete-specs-at-finish @ 3efd396）
- lane-status：primary（main ← integ/delete-specs-at-finish @ 3efd396）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E563（lane e563，合併 `f4cf863c`）、E564 與 E565（lane e564，合併 `dbf27bef`）、E566、E567 與 E568（lane e566，合併 `5dde3abc`）合進 `integ/delete-specs-at-finish`，自 `main` `6b50f8c4` 開，經本波 PR 進 `main`。lane 層 CI：e563 run 48820249231、e564 run 48841452645、e566 run 48848471899，都綠。三條 lane 已 `agc feature finish --shipped`，紀錄在 `.current/history/2026-12/<lane>/`；finish 用合併後的 E564 程式刪掉各 lane 自己加的 spec（共 6 份）與報告（共 30 份）。沒有新發現檔、沒有未配號的發現。
- E567 兩次停票由人類裁決（Decisions 兩列「裁決 E567：」），以 `--resume-ruled` 重開；hop 用到 14/14。
### 待人類決定
- 是否發版（E563–E568 為 not yet released）。
- 第 2 波 E569（已核准）由調節器開；E569 S1 需人類驗收。地圖的 Instance 引用 `specs/fanout-agent-architecture-map.md`（不帶行號，`check:agent-map` 不查）在 E568 生效後的下一次 fan-out 會被刪，E569 改地圖時一併看。
- 下列觀察是否開票（整合者不開）：(1) lane 的 agent 兩次用 `git checkout --`（憲法 §6 禁止），lane 核對無遺失；(2) `scripts/capture-constitution-golden.mjs` 在 lane worktree 會把絕對路徑寫進 golden；(3) `check-scenario-tests` 只在 CI 跑、本機 git 2.39 與 CI 較新 git 行為不同，兩條 lane 因此 lane 層 CI 紅過；(4) 啟動器同一時間只跑一個 run，`--relaunch` 與 `--resume-ruled` 只能排隊；(5) e564 回報 `fanout check` 把多票 lane 的第二張票檔算越界，整合者在 `7479bd10` 重跑為 0 越界，未重現。
- 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`）的 drift，沿自前幾份清單，照規則只回報、不 sync。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-11 | 人類 | 波次表（第 1 波 E563–E568；第 2 波 E569 相依 E563–E568）、裁定 R1–R22（R1、R2、R5、R6、R7、R20 被取代或撤回）、票檔 E563–E569 | `docs/discussions/2026-12-11-delete-specs-at-finish.md`（*Approval* 列，spec-workshop 核准），commit `870699c1`，PR #345 merge `2f5a2d1c` |
| 2026-12-11 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（7 張票），核准的 6 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。分組：E564+E565 併 lane e564（共用 `bin/agc-init.mjs` 與兩份 docs），E566+E567+E568 併 lane e566（`content/**` 每波一條 lane） | 本檔；`docs/discussions/2026-12-11-delete-specs-at-finish.md` |
| 2026-12-11 | 整合者 | `npm run check:md-tables` 在 `2f5a2d1c` 報討論紀錄的 Rulings 表被兩個空行切斷（`:23`、`:28`）；刪掉這兩個空行（只動空行、不動裁定文字），隨本清單的 docs PR 進 `main`。CI 不跑這項檢查，`main` 的 CI 照樣綠 | 本檔；`docs/discussions/2026-12-11-delete-specs-at-finish.md` |
| 2026-12-11 | 整合者 | 派工：清單經 PR #346 合進 `main`（merge `6b50f8c4`，CI run 48811060819 綠），`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面與 lane 規則引用的檔都在 `6b50f8c4`（`scripts/check-transitions-sync.mjs:17`、`Dockerfile:16`、`tools/transitions.ts` 六處註解、`bin/agc-init.mjs:1627-1633` 與 `base-sha` 記錄、`tools/comment-scan.ts:58`、`content/const-15-core-tail.md:33`、`scripts/release.mjs:405`、`docs/release-cd.md:10`、`tools/fanout-manifest.ts:1127,1204`、`content/skill-integrator.md:94`；擁有的既有檔都 tracked，`docs/qa-flow-enforcement-architecture.md` 為新檔）；完成定義每列都對到票；信箱 `e563`、`e564`、`e566` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-11 | 整合者 | cut 預審：e566 E566 cut 第一版（`2ee31379`）送回兩點——sr 跑 capture 寫進 `test/` 違反測試擁有權、單一 task 估 17 檔超過 `task_size`；修正版（`cbb5ce2f`）golden 歸 qa、拆成 T-E566-01..05（各 ≤ 4 檔），`fanout check --cut` exit 0、S1–S4 有實作 task、無選項與 needs human ruling，回 `close`。e563 E563 cut（`4f1017e3`）`check --cut` exit 0、S1–S4 有實作 task、每 task ≤ 3 檔，回 `close`。兩條 lane 照 manifest tier 自行核准 | e566 to-integrator#1、#2；e563 to-integrator#1 |
| 2026-12-11 | 整合者 | cut 預審：e564 E564 cut（`03e4fdf1`）`fanout check --cut` exit 0、S1–S7 有實作 task（T-E564-04..06）、每 task ≤ 5 檔、無選項與 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e564 to-integrator#2 |
| 2026-12-12 | 整合者 | lane 層核對：e563 `402d2025`（11 commits，22 檔 0 越界、證據 APPROVED covers T-E563-01..04、工作目錄乾淨、無新發現檔、未動共用生成物），CI run 48820249231 綠，回 `close`。審查的 recommended（`test/e539-dockerfile-sources.test.mjs` 不查 COPY 目的地，既有缺口）列入波次報告 | 本檔；e563 to-integrator#3 |
| 2026-12-12 | 人類 | 裁決 E567：S6 拆開——`content/skill-release-engineer.md` 的 Step 7a 移除清單點名 release 自己的 spec，維持 automated test；`docs/release-cd.md` 的一半（Step 7a 移除清單點名 release 自己的 spec、`prepare` 列仍在第 10 行）改為 command 驗證，由 code-reviewer 照跑（例如 `sed -n 10p docs/release-cd.md` 與 `grep`），比照 E548；lane 照此改 E567 票檔 S6 的 `Verification:` 行。其餘情境不變 | 整合者 session（AskUserQuestion）；e566 to-integrator#4；`docs/tickets/E567.md` 的 `## Open question`（commit `338c8732`） |
| 2026-12-12 | 整合者 | cut 預審：e566 E568 cut（`f56bdd22`）`fanout check --cut` exit 0、S1–S2 由 T-E568-02 實作、S3 為 code-reviewer 照跑的指令情境、每 task 1 檔、插入句與 R14 一致，回 `close`；lane 照 manifest tier 自行核准 | e566 to-integrator#5 |
| 2026-12-12 | 整合者 | cut 預審：e564 E565 cut（`20f9f61f`）`fanout check --cut` exit 0、S1–S6 與建置中加的 S7（保留現行的未追蹤報告提示）都有實作 task（T-E565-05..07）、每 task ≤ 5 檔、守住地圖引用的行數，回 `close`；lane 照 manifest tier 自行核准 | e564 to-integrator#8 |
| 2026-12-12 | 整合者 | lane 層核對：e564 `7479bd10`（44 檔 0 越界、證據 APPROVED covers T-E564-01..06 與 T-E565-01..07、工作目錄乾淨、無新發現檔、未動共用生成物；`docs/tickets/E565.md` 只改 status、Added during build、Decisions 節），CI run 48832211564 紅：`check-scenario-tests` 找不到 E547 S1 的 Verification 行所指的測試（E564 改了該測試名）。送回；接受 `docs/tickets/E547.md:64` 一行 Verification 改名為機械性越界 | 本檔；e564 to-integrator#15 |
| 2026-12-12 | 整合者 | cut 預審：e566 E567 cut（`260f27d5`，`--resume-ruled` 重開）`fanout check --cut` exit 0、S1–S5 由 T-E567-02、S6 由 T-E567-03 實作、S6 拆法與「裁決 E567：」列一致，回 `close`；lane 照 manifest tier 自行核准 | e566 to-integrator#7 |
| 2026-12-12 | 人類 | 裁決 E567：第二題選 (a)——只在 SPEC_REQUIRE 點名的 spec 就是 Step 7a 刪掉的 release spec 時，停止訊息的補救改為「在 release branch commit 一次 `specs/<active_feature>.md` 的修改（讓它進 `<prev-tag>..HEAD`）再重跑」，只 stage 仍不夠；S8 不變；新增一個情境：commit 修改後重跑通過，且 release commit 刪掉該 spec。PM 加的 S10（7a 之後任一步停下再重跑要通過）照做。第一題（S6 拆開）的裁決照舊有效。S7 的重跑跳過 8a-3 未裁決、照現狀 | 整合者 session（AskUserQuestion）；e566 to-integrator#8；`docs/tickets/E567.md` 的 `## Open question` 第二題（commit `bc140e47`） |
| 2026-12-12 | 整合者 | cut 預審：e566 E567 依裁決 (a) 重切（`8c2dad14`）`fanout check --cut` exit 0、S10–S12 由 T-E567-05 實作、S13 為既有測試預期字串 re-baseline、與第二筆「裁決 E567：」列一致，回 `close`。e564 送回修正 `459d8b66`（只改 `docs/tickets/E547.md:64`）已推，CI 待確認 | e566 to-integrator#9；e564 to-integrator#16 |
| 2026-12-12 | 整合者 | lane 層核對：e564 `459d8b66` CI run 48841452645 綠，回 `close`。審查意見列入波次報告：`fanout check` 不認多票 lane 的第二張票檔（recommended）、`gitRmReports` 失敗還原路徑已用不到、票檔 Decisions 條目沒寫 reason 結尾、base-sha 讀不到時的提示措辭、rebase 情況（optional） | 本檔；e564 to-integrator#16 |
| 2026-12-12 | 整合者 | lane 層核對：e566 `875089a1`（55 檔 0 越界、證據 APPROVED covers T-E566-01..05、T-E567-01..05、T-E568-01..02、工作目錄乾淨、無新發現檔、golden 只換一句且無絕對路徑），CI run 48844950517 紅：E567 S10–S12 在較新 git 上重跑 `prepare` 時 `git add --update` 對已無追蹤檔的 `qa_reports/` pathspec 失敗（exit 35）。送回 | 本檔；e566 to-integrator#10 |
| 2026-12-12 | 整合者 | cut 預審：e566 E567 CI 修正（`aaa3162b`）T-E567-06 一檔、測試不改，`fanout check --cut` exit 0，回 `close`；較新 git 的驗證以 CI 為準（本機 git 2.39） | e566 to-integrator#11 |
| 2026-12-12 | 整合者 | lane 層核對：e566 `0c24f7d0`（T-E567-06 修正後 57 檔 0 越界、證據 APPROVED），CI run 48848471899 綠，回 `close`。審查意見列入波次報告：兩次 `git checkout --`（§6 禁止，lane 核對無遺失）、`scripts/capture-constitution-golden.mjs` 在 worktree 寫入絕對路徑、`stagedRemovals` 也把人工 stage 的刪除算進去（結果相同）、測試檔頭註解長度提示 | 本檔；e566 to-integrator#12 |
| 2026-12-12 | 整合者 | 合併：`integ/delete-specs-at-finish` 自 `main` `6b50f8c4` 開，`--no-ff` e566（`5dde3abc`）→ e563（`f4cf863c`）→ e564（`dbf27bef`），無衝突、每次 merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`check:bookkeeping`、`agc check` 都 exit 0。無實質衝突解決，不需 merge 審查；golden 無需重產。E563／E566 只改註解與 `agc check` 的 advisory，不需重啟 MCP server | 本檔 |
| 2026-12-12 | 人類 | 驗收 E569 S1：通過——地圖 Deleted 句（:130、:139、:140、:143、:144）與改指的引用和合併後的程式一致。審查的 optional（:139 的 release 7a 只刪 tracked 的 spec）列入波次報告，不改票。lane 只把票檔 status 改為 `done` 並 commit | 整合者 session（AskUserQuestion）；e569 to-integrator#2；`feat/e569-agent-map-deletions` @ `1a817159` |
| 2026-12-12 | 整合者 | 第 2 波接手：`handoff --check` exit 0（3 項 MOVED，第 1 波 PR #347 合併所致）；Stage 3 核對 1–3 通過（票面引用檔在 `57c52708`、E563–E568 已在 `main`、完成定義每列對到票；信箱 `e569` 建立並 armed，baseline 0）；啟動器以 `main` `57c52708` 開 e569 | 本檔 |
| 2026-12-12 | 整合者 | cut 預審：e569 E569 cut（`14aa84c3`）`fanout check --cut` exit 0、S1–S2 由 T-E569-02／03 實作、13 處位移引用與整合者比對一致、無選項與 needs human ruling，回 `close`；附建置指示 `bin/agc-init.mjs:2612` 改引 `:2613`（sr 已照做）；lane 照 manifest tier 自行核准 | e569 to-integrator#1 |
| 2026-12-12 | 整合者 | lane 層核對：e569 `8ae6450a`（5 commits，13 檔 0 越界、證據 APPROVED covers T-E569-01..03、工作目錄乾淨、發現檔 E569-NEW-1、E569-NEW-2 待 finish 配號），CI run 48856053164 綠，回 `close`。`--relaunch` 因票為停票被拒；lane 視窗仍開，自讀信件改 status | 本檔；e569 to-integrator#2、#3 |
| 2026-12-12 | 整合者 | 合併：`integ/delete-specs-at-finish` 自 `main` `57c52708` 重開，`--no-ff` e569（`d2316a07`），無衝突、merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`（地圖 47,724 bytes）、`check:md-tables`、`check:bookkeeping`、`agc check` 都 exit 0；無實質衝突解決，不需 merge 審查 | 本檔 |
