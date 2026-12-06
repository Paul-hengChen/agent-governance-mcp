# Fan-out: 第 8 波後的三項待辦（E517、E518、E519，一個波次）
base: 21999284    integration branch: integ/wave8-followups
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-07。三張票（E517、E518、E519）一個波次，都已合進 `integ/wave8-followups`、經 wave PR 合進 `main`。未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-06-wave8-followups.md」，2026-12-06）。票面以 `docs/tickets/<id>.md` 與討論紀錄的裁定 R1–R10 為準、不重開；波次表在 spec-workshop 核准（討論紀錄 *核准* 一列，PR #291 merge `6c067be6`）。一個波次一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-06）
- `main` = `origin/main` = `6c067be6`（PR #291）；本清單經 PR #292 合進 `main`（merge `21999284`），lane 由 `21999284` 開，`base:` 改為該 sha（記帳 commit 時一起 commit）。`git worktree list`：只有 primary；`git status` 乾淨；`../agent-governance-mcp-lanes/` 下沒有 worktree，`_mailbox/` 是空的。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- 三張票的測試影響檢查都在 `1ce9000f` 以 scratch 複本跑全套做過（票面 *Context*）：E517 紅三個（`test/context-budget.test.mjs`、`test/skill-manifest.test.mjs:102`、`test/e516-spec-workshop-git-grant.test.mjs:270`），前兩者的改動在 allowed paths，第三個在上限調整後轉綠、檔案不改；E518、E519 無紅。`1ce9000f..6c067be6` 只改 `docs/backlog.md`、討論紀錄與三份票檔，不碰任何讀者，結論沿用。
- 三張票的 allowed paths 兩兩不交集；共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）只在 e517。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e517 | E517 | feat/e517-coord-batch-stop-lease | ../agent-governance-mcp-lanes/e517 | `content/coord-03-core-fallback.md`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/context-budget.test.mjs`、`test/e517-*.test.mjs`、`specs/e517-*.md`、`.current/e517/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E517——coordinator SOP 的 Feature-Scope Gate 段寫出批次停票例外（S1–S3）；照 R1 coordinator 組合包上限上調到實測值並記一行歷史、重產 compose golden。不做：gate 行為、其他 coordinator 片段、憲法；不重開裁定 | 無 | 1 |  |
| e518 | E518 | feat/e518-close-stopped-lane | ../agent-governance-mcp-lanes/e518 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`test/e518-*.test.mjs`、`test/fixtures/e518/*`、`specs/e518-*.md`、`.current/e518/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E518——`--close-finished` 對停票 lane 讀整合分支（knowledge local 時讀主 checkout）上的同一張票，每張都 `done` 才關窗，其餘保留並印 `kept <lane> — ticket stopped`（S1–S8）。不做：integrator SOP（R8）、conductor、哪些 lane 算 finished；不重開裁定 | 無 | 1 |  |
| e519 | E519 | feat/e519-plan-once | ../agent-governance-mcp-lanes/e519 | `tools/conductor.ts`、`dist/tools/conductor.*`、`test/e519-*.test.mjs`、`specs/e519-*.md`、`.current/e519/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E519——`wave-done` 沒有下一波時沿用已算出的 `planAfterWave`，manifest 讀取由 3 次降為 2 次，行為與輸出不變（S1–S3）。不做：conductor 其他重複讀取、`closeFinished` 與 plan 的順序；不重開裁定 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃。
- **共用生成物**：compose goldens 與 `test/context-budget.test.mjs` 本波只由 e517 擁有。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫每個情境的測試與 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作、不改 qa 的測試；code-reviewer 裁判、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-wave8-followups.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試，標明是上表讀者還是新發現的；禁止欄的檔紅了是寫法問題。
- `content/**` 隨套件發給每個 adopter：不得引用只在本 repo 存在的路徑或裸票號。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e517`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄），並在最終 HEAD 跑 `node --test test/e234-hygiene-scan.test.mjs`。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| coordinator SOP 的 Feature-Scope Gate 段寫出批次停票例外，golden 與上限照實測值（E517 情境） | e517 | ✓（第 1 波） |
| `--close-finished` 在整合分支上票已 done 時關掉停票 lane 的視窗，保留時印一行（E518 情境） | e518 | ✓（第 1 波） |
| `wave-done` 沒有下一波時只算一次 `planAfterWave`（E519 情境） | e519 | ✓（第 1 波） |
| 合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、全套 CI 綠 | 整合者（5b） | ✓ |
| 每張票 done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`；結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 只有各 lane 擁有的輸出；改了 `.ts` 就重啟 primary 的 MCP server。
- 本波無拆出的接線票。

## 合併順序
1. `integ/wave8-followups` 自當時的 `main` 開 ← `--no-ff` e517（共用生成物）→ e518 → e519，每次之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/wave8-followups`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/wave8-followups` → 回報調節器 wave-done 1。

## Dispatch pins
- e517：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e518：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。
- e519：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。）
### 核對 primary
- 目標分支：main @ 2199928
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/wave8-followups @ ee75921）
- lane-status：primary（main ← integ/wave8-followups @ ee75921）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波（唯一一波）：e517、e518、e519 三條 lane 都經 code-reviewer APPROVED、lane 層 CI 綠，`--no-ff` 合進 `integ/wave8-followups` 無衝突；三條都已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e517/`、`e518/`、`e519/`。沒有新發現、沒有未配號的項目。
- roll-up（取自各 lane report，上限按 lane 算）：e517 3 task、hop 6、review_round 0（一次 sr 退回 qa）；e518 4 task、hop 4、review_round 0；e519 2 task、hop 4、review_round 0。
- 審查的建議項（列出、不開票）：E518 的 `refTicketStatuses` 用不帶 `-z` 的 `git ls-tree`，非 ASCII 檔名的票會被略過（結果是保留視窗，安全側）；三條 lane 新測試檔的檔頭註解超過 `agc check` 的行數建議（advisory）。
### 待人類決定
- 要不要發版：E517–E519 已在 `main`、未發版（ships in a v5.x release）。
- 要不要再開下一批票：本清單沒有後續波次。
### 進行中的背景工作
無

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-06 | 人類 | 票 E517（S1–S3）、E518（S1–S8）、E519（S1–S3），裁定 R1–R10，波次表（第 1 波 E517、E518、E519，互不依賴） | `docs/discussions/2026-12-06-wave8-followups.md`（*核准* 一列，spec-workshop 核准），commit `a329a93b`，PR #291 merge `6c067be6` |
| 2026-12-06 | 整合者 | Stage 1：3 條 lane、一個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；共用生成物只在 e517；無重劃、無拆票 | 本檔 |
| 2026-12-06 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `6c067be6` 之上） | 本檔 |
| 2026-12-06 | 整合者 | cut 預審：e517（`ea7ec227`）、e518（`f3bf0815`）、e519（`d1bd588a`）都以 `close` 收；每個情境都有實作 task、`check --cut` exit 0；三條 lane 照 manifest tier 自動核准 | 本檔；各 lane to-lane |
| 2026-12-07 | 整合者 | lane 層核對：三條 lane 的 lane report 都對過 branch（sha、乾淨工作目錄、`fanout check` 0 越界、審查證據 APPROVED、無新發現），CI 綠——e518 `ac6bc8b8` run 47669771556、e519 `207aa7a7` 47669989611、e517 `64c2da52` 47670773514。e517 有一次 sr 退回 qa（S1 測試的選取也比對到 coord-07 第 4 步），qa 在 `8a5f3a95` 修正 | 本檔；各 lane to-integrator |
| 2026-12-07 | 整合者 | 合併：`integ/wave8-followups` 自 `main` `21999284`（PR #292 之後）開，`--no-ff` e517 → e518 → e519，皆無衝突、每次之後 merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0；done-mark 三張票（票檔 status 已由 lane 改 done），`check:bookkeeping` OK | 本檔 |
