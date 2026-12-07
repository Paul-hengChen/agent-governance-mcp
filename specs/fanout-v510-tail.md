# Fan-out: v5.1.0 發版前的最後一波（E539、E540，一個波次）
base: 2e0fa883    integration branch: integ/v510-tail
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-07。第 1 波（E539、E540）合進 `integ/v510-tail`，經本波 PR 合進 `main`。沒有後續波次。未發版；v5.1.0 由人類另行決定。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-07-v510-tail.md」，2026-12-07）。票面以 `docs/tickets/E539.md`、`docs/tickets/E540.md` 與各自討論紀錄的裁定為準、不重開；波次表與 R1–R5 在 spec-workshop 核准（討論紀錄 *核准* 一列，commit `878e1ef0`，PR #304 merge `e7e27f2e`）。本波一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-07）
- `main` = `origin/main` = `e7e27f2e`（PR #304）；`git worktree list`：只有 primary；`git status` 乾淨。本清單經 PR 合進 `main` 後，lane 由該 merge sha 開，`base:` 改為該 sha（記帳 commit 時一起 commit）。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- E539：`grep -n 'Dockerfile\|http-mode' test/*.test.mjs` 只命中 `test/e296-manifest-tier.test.mjs:398,466`，把 `Dockerfile` 當字串、不讀檔；沒有測試讀 `Dockerfile` 或 `docs/http-mode.md` 原文。新測試 `test/e539-dockerfile-sources.test.mjs` 在 allowed paths。
- E540：讀者候選（提到 `CONTRIBUTING`、`install.md` 的測試）跑 `node scripts/check-doc-reads.mjs` exit 0；`test/release-staging.test.mjs`、`test/e394-release-script.test.mjs` 只把 `CONTRIBUTING.md` 當路徑字串或在暫存 repo 寫假檔。release 腳本改寫的 install pin 本票不動。
- 兩票 allowed paths 不交集；共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）兩條 lane 都不碰。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e539 | E539 | feat/e539-dockerfile-sources | ../agent-governance-mcp-lanes/e539 | `Dockerfile`、`docs/http-mode.md`、`test/e539-dockerfile-sources.test.mjs`、`specs/e539-*.md`、`.current/e539/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`tsconfig.json`、`lib/tsconfig-source-dirs.ts`、`CHANGELOG.md` | 做：E539——builder stage 補 `COPY` `gates/`、`schema/`、`lib/` 與 `specs/qa-flow-enforcement-architecture.md`，保留 `npm run build` 與其檢查；刪 `docs/http-mode.md` 的 Known problem 註記；新測試比對 `tsconfig.json` `include` 每一項與 builder stage 的 `COPY`（S1、S2）。S3 由人類以 Docker 驗收：lane PASS 後停在 `stopped — awaiting manual verification`，整合者不 merge（R3c）。`Dockerfile` 在票的允許路徑內，`fanout.mjs check` 報它越界是已知工具限制（R3b、R4、E541）。不做：runtime stage 超出 S3 所需、Node 版本、建 image 的 CI job、E541；不重開裁定 | 無 | 1 | human |
| e540 | E540 | feat/e540-doc-contradictions | ../agent-governance-mcp-lanes/e540 | `CONTRIBUTING.md`、`docs/install.md`、`specs/e540-*.md`、`.current/e540/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`tasks.md`、`CLAUDE.md`、`CHANGELOG.md` | 做：E540——`CONTRIBUTING.md` 開頭段改說任務清單是 `.current/<lane>/tasks.md`、root `tasks.md` 是 `tw_*` 不寫的索引（S1）；`docs/install.md` SessionStart hook 的 timeout 門檻統一為 60 秒（S2）。不做：兩份文件的其他句子、install pin、PostToolUse hook 的 `"timeout": 10`；不重開裁定 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **`Dockerfile`**：fan-out 工具不把根目錄無副檔名檔案當路徑（`tools/fanout-manifest.ts` 的 `isPathToken`，E541），擁有欄寫了也不算進擁有集合。依 R3b，收工時 `fanout.mjs check` 對它報越界不退回 lane，記一列 Decisions 後照常 merge。
- **共用生成物**：本波沒有 lane 擁有。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **e539：approval = human（R3a）**：cut 經整合者信箱預審 `close` 後，由人類在 e539 視窗打字核准，不走 manifest tier。S3（`device-or-person`）照 lane-protocol §3 停在 `stopped — awaiting manual verification`，不自行改 `done`；人類驗收通過、整合者通知後才改。
- **e540：approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-v510-tail.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e540`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| builder stage 複製 `npm run build` 讀的每個來源，有測試守住（E539 S1） | e539 | ✓（第 1 波） |
| `docs/http-mode.md` 的 Known problem 註記移除、範例不變（E539 S2） | e539 | ✓（第 1 波） |
| image 建得起來、container 印出 online（E539 S3，人類以 Docker 驗收，R3c） | e539＋人類 | ✓（第 1 波） |
| `CONTRIBUTING.md` 指向 lane 任務清單（E540 S1） | e540 | ✓（第 1 波） |
| `docs/install.md` hook timeout 門檻一律 60 秒（E540 S2） | e540 | ✓（第 1 波） |
| 合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`；結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- 每次 merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 無差異（兩票都不改原始碼）。
- 本清單無拆出的接線票；E541 只在 backlog，不排入本波（R4）。

## 合併順序
1. `integ/v510-tail` 自當時的 `main` 開 ← `--no-ff` e540 → e539（e539 待 S3 人類驗收通過才 merge，R3c），每次之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/v510-tail`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/v510-tail` → 回報調節器 wave-done 1。

## Dispatch pins
- e539：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e540：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 2e0fa88
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/v510-tail @ af81c79）
- lane-status：primary（main ← integ/v510-tail @ af81c79）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E540（`7f6c209`）、E539（`8e0ce05`）合進 `integ/v510-tail`，兩條 lane 都已 `agc feature finish --shipped`；lane 紀錄在 `.current/history/2026-12/e539/`、`.current/history/2026-12/e540/`。E539 S3 由人類以 Docker 驗收通過。沒有新發現、沒有未配號的發現。
### 待人類決定
- 是否發 v5.1.0（討論紀錄：兩張票合併後才發）。
- `main` 上原有的兩處表格錯誤（`docs/ticket-format.md:342`、`specs/e532-docs-install-arming-http.md:35`，`check:md-tables` exit 1）是否開票；整合者建議發版前開一張小票修掉。
- E541（fan-out 工具不把根目錄無副檔名檔案當路徑）何時排入。
### 進行中的背景工作
無

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-07 | 人類 | 波次表（第 1 波 E539、E540，無相依）、裁定 R1–R5、「給整合者」一節、`docs/backlog.md` 的 E541 列 | `docs/discussions/2026-12-07-v510-tail.md`（*核准* 一列，spec-workshop 核准），commit `878e1ef0`，PR #304 merge `e7e27f2e` |
| 2026-12-07 | 整合者 | Stage 1：兩條 lane、一個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；無共用生成物、無重劃、無拆票；e539 `approval` 填 `human`（照 R3a） | 本檔 |
| 2026-12-07 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `e7e27f2e` 之上） | 本檔 |
| 2026-12-07 | 人類 | 手動開 e539（R3、R5）：啟動器只開 e540、對 e539 印 `not started e539 — approval is human`；人類在整合者視窗同意手動開，整合者以 `fanout.mjs render` 產出派工 prompt、人類貼到新視窗；e539 的 cut 由人類在 e539 視窗打字核准 | 本 session（整合者視窗）；問題同送調節器 to-lane#35 |
| 2026-12-07 | 整合者 | cut 預審：e540（`f0898c09`，to-lane#2）、e539（`a55b72ab`，to-lane#2）都以 `close` 收；每個情境都有實作 task。e540 `check --cut` exit 0、照 manifest tier 自動核准；e539 `check --cut` 對 `Dockerfile` exit 2（`CUT_TOUCHES_MALFORMED_PATH`，已知工具限制 R3b、R4、E541），cut 由人類在 e539 視窗打字核准（R3a） | 本檔；各 lane to-integrator#1 |
| 2026-12-07 | 整合者 | lane 層核對：e540 `f67051b4`（T-E540-01..03 APPROVED、13 檔 0 越界）CI 綠 run 47791640959；工作目錄乾淨、無新發現、票檔 status 已由 lane 改 done。lane 回報 main 上原有的兩處表格錯誤（`docs/ticket-format.md:342`、`specs/e532-docs-install-arming-http.md:35`，`check:md-tables` exit 1；CI 與發版腳本都不跑此檢查）：不在本波範圍、不開票，列在本波報告 | 本檔；e540 to-integrator#4、#5 |
| 2026-12-07 | 整合者 | lane 層核對：e539 `9ef1aa2e`（T-E539-01..03 APPROVED、14 檔）CI 綠 run 47792649847；工作目錄乾淨、無新發現；票檔 status 為 `stopped — awaiting manual verification`（R3c）。`fanout.mjs check` 對 `Dockerfile` 報越界，依 R3b 視為票已授權（已知工具限制，E541），不退回 lane。審查建議兩項（不開票，列在本波報告）：S1 測試只接受單一 spec 檔的 `COPY`、不接受整個 `specs/`；測試檔頭註解 8 行超過 7 行（`agc check` 提示） | 本檔；e539 to-integrator#2 |
| 2026-12-07 | 人類 | E539 S3 驗收通過：人類在本機以 colima 執行 `docker build -t agent-governance-mcp .`（`Successfully tagged agent-governance-mcp:latest`），container 以 `TW_AUTH_TOKEN`、`TW_ALLOWED_ORIGINS` 執行後印出 `Agent Governance MCP is online (HTTP :3000)`；e539 lane 改 E539 為 `done`，整合者照合併順序 merge（R3c） | 本 session（整合者視窗，人類貼上終端機截圖），在 e539 worktree `9ef1aa2e` |
| 2026-12-07 | 整合者 | 合併：`integ/v510-tail` 自 `main` `2e0fa883` 開，`--no-ff` e540（`7f6c209`）→ e539（`8e0ce05`，S3 驗收通過、lane 改 done 於 `2f6260f5`）；兩次都無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` OK（5.0.0）。無實質衝突解決，不需 merge 審查。兩票不改原始碼，合併後不需重啟 MCP server | 本檔 |
| 2026-12-07 | 整合者 | roll-up（`lane-status.mjs --lanes e539,e540`）：e539 3 task、hop 4、review_round 0；e540 3 task、hop 4、review_round 0；兩條都在各自上限內，evidence 與 completed_tasks 一致。done-mark：`docs/backlog.md` E539、E540 | 本檔 |
