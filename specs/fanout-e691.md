# Fan-out: E691（刪 `test/` 的註解、過時測試與標題、清理的遺留項）
base: 74ae60ae    integration branch: integ/e691
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-23。第 1 波（E691）經 `integ/e691` 合進 `main`；只有一波、一張票，已完成，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-22-comment-cleanup-leftovers.md」，2026-12-23）。票面以 `docs/tickets/E691.md` 與 `docs/discussions/2026-12-22-comment-cleanup-leftovers.md` 的 R1–R6 為準、不重開。一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-23）

- `main` = `origin/main` = `b4ba91fb`（PR #466）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。
- 已結案清單：`specs/fanout-e631-e692.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目都已收進本討論紀錄（R1、R2）或 E691。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、`check-tickets` 0 問題；允許路徑的每一項在 `b4ba91fb` 都對得到已追蹤的檔案。
- 票面前提：`a6a245c9` 到 `b4ba91fb` 只動了 backlog、討論紀錄與票檔，票上的行號仍準；兩張表共 86 列，每一列的行號在 `a6a245c9` 都是一個測試的開頭；`test/` 下有 452 個 `.mjs`、沒有 `.ts`；要改的 14 行已完成票的 `Verification` 行都在票上寫的位置。

### 讀者測試

- 讀這張票所改檔案的測試都是 `test/` 下的 `.mjs`，全部在允許路徑內。測試資料中，提到被刪內容的只有 `test/fixtures/e259/js-baseline.fixture.txt` 與 `test/fixtures/e612/content-changes.patch`，也都在允許路徑內。
- 共用生成物（補充規則 §2）：compose golden 只刪 `constitution-monolith.txt`，其他 golden 不變；`test/context-budget.test.mjs` 與 `docs/agent-map.md` 歸 e691；`content/**` 不動。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e691 | E691 | feat/e691-delete-test-comments | ../agent-governance-mcp-lanes/e691 | `test/*.mjs`、`test/eval/*.mjs`、`test/eval/lib/*.mjs`、`test/fixtures/*/*.mjs`、`test/fixtures/compose-golden/constitution-monolith.txt`、`test/fixtures/e259/js-baseline.fixture.txt`、`test/fixtures/e463/doc-paragraphs.json`、`test/fixtures/e602/qa-guide/SKILL.md`、`test/fixtures/e612/content-changes.patch`、`scripts/check-no-comments.mjs`、`scripts/capture-constitution-golden.mjs`、`tools/comment-tags.ts`、`tools/comment-lang-js.ts`、`tools/comment-langs.ts`、`tools/comment-lex.ts`、`tools/comment-types.ts`、`tools/lane-migrate.ts`、`tools/handoff-orchestrator.ts`、`tools/storage-sqlite.ts`、`dist/tools/comment-*`、`dist/tools/lane-migrate.*`、`dist/tools/handoff-orchestrator.*`、`dist/tools/storage-sqlite.*`、`docs/agent-map.md`、`docs/dependency-advisories.md`、`docs/ticket-format.md`、`docs/tickets/E481.md`、`docs/tickets/E497.md`、`docs/tickets/E517.md`、`docs/tickets/E543.md`、`docs/tickets/E557.md`、`docs/tickets/E587.md`、`docs/tickets/E602.md`、`docs/tickets/E607.md`、`docs/tickets/E611.md`、`docs/tickets/E612.md`、`docs/tickets/E615.md`、`docs/tickets/E618.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`specs/e691-*.md`、`.current/e691/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`content/**`、`package.json`、`.github/**`、其他 compose golden 與其他測試資料 | 做：E691——先手改 `test/`（過時測試、標題、快照、沒人讀的測試資料），再用一支不進版控的腳本以單一 commit 刪掉 `test/` 全部註解，最後改檢查範圍、原始碼遺留項與文件（情境以 `docs/tickets/E691.md` 為準；只有刪註解那個 commit 的行不計 `task_size`，R4）。不做：擁有欄以外的檔案、R2 說不補的兩個測試、`release.mjs:563` 的測試。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/e691-*.md`、`.current/e691/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，順序照票的「Order and size (R4)」。第 1、2 步（`test/` 的手改、刪註解的單一 commit，以及跟著測試改的已完成票 `Verification` 行）由 qa-engineer 做；第 3 步（`scripts/`、`tools/`、`dist/`、文件）由 sr-engineer 做，不改 qa 的測試。code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。
- **預期紅**：第 3 步之前有五個測試會紅，票上已點名；qa 把它們寫進 `qa_reports/expected-red_<feature>.txt`，各附理由。
- **刪註解的 commit** 不能重做（禁止 amend、reset）：commit 前先跑票上第 2 步的檢查指令，exit 0 才 commit；第一行一字不差照票。之後補的測試 commit 也不得加註解。
- 每個 task 最多 5 個檔案、300 行；例外只有刪註解的那個 commit（R4）。每個 AC 都要有實作 task。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e691.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e691`）；每一跳都在信箱回報進度。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e691`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E691.md` 的 S1–S16（含建置與全套測試） | e691 | ✓ |
| R1–R6；backlog E693（刪憲法快照）關閉 | e691，整合者在合併後的記帳標 done | ✓ |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 結案寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`、`npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e691` 自當時的 `main` 開 ← `--no-ff` e691 → merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e691 --shipped --base integ/e691` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e691：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 74ae60a
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e691 @ 2b0f684）
- lane-status：primary（main ← integ/e691 @ 2b0f684）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 1 波（E691）經 `integ/e691` 合進 `main`，本清單唯一的票完成，沒有停票；backlog E693 隨它關閉。lane 紀錄在 `.current/history/2026-12/e691/`；finish 沒有配號，沒有 `pending-tickets.md`，沒有未配號的新發現。還沒發版。
- 給之後的票：`test/` 的 `.mjs` 也不能再有註解，`pretest` 與 CI 的 `check:no-comments` 都會擋。`test/` 的行號大幅位移，以前寫的測試行號引用不再準；要看刪掉的註解，讀刪註解的 commit `e1525fe6` 的前一版。
- code-reviewer 的 optional（不開票）：`test/feature-lease.test.mjs` 的 SQ4 仍用舊的暫存目錄前綴 `flease-e13ac4b-`，失敗訊息仍寫 unchanged from pre-E13；`test/e448-judge-evidence-checks.test.mjs` 的一則失敗訊息仍寫 (code and comments)；本票之前就沒人用、票上沒列的名稱留在原處。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票（E631–E693 這一批與本清單）都還沒發版。
- 重啟還開著的 session 的 MCP server，下一次 `tw_*` 呼叫才會跑合併後的程式（補充規則 §5）；本波沒有改變工具行為。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-23 | 人類 | 裁定 R1–R6、票檔 E691（58 個測試刪除、25 個改標題、三個沒人讀的測試資料檔）、backlog 列 E691 與 E693、波次表（一張票、一波） | `docs/discussions/2026-12-22-comment-cleanup-leftovers.md`（`## Wave table`、`## Approval`，spec-workshop 核准），commit `bfb59ffc`（PR #466 merge `b4ba91fb`） |
| 2026-12-23 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e631-e692.md` | 本整合者 session |
| 2026-12-23 | 整合者 | 派工：清單經 PR #467 合進 `main`（merge `74ae60ae`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（允許路徑在該 sha 都對得到檔案；`docs/lane-protocol.md`、補充規則、`scripts/check-no-comments.mjs`、`bin/agc-init.mjs`、`scripts/lane-launch.mjs` 都在；完成定義每列有票；信箱 e691 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-23 | 整合者 | cut 預審：e691（T-E691-01..19，lane commit `c941440e`）`close`；`check --cut` 0 out of bounds；人類列的 58 與 25 只算 R5 的測試，票檔兩張表是 59 與 27，多出的三列（E693 的快照比對、E517 S3 的標題、e90 標題的數字）在核准的討論紀錄與票檔內，範圍相同 | e691 to-integrator#2、#3 |
| 2026-12-23 | 整合者 | lane 驗證並合併：e691 @ `fdd44ac5`，CI run 51247984104 綠（Node 20、22），`fanout check` 0 out of bounds，19 份 PASS 證據相符，刪註解的 commit `e1525fe6` 由整合者重跑 `--same-code` exit 0；`--no-ff` 合併 `d90f9ed2`，無衝突，merge-invariants PASS，build 無差異，audit、`check:agent-map`、`check:no-comments` exit 0；`finish e691 --shipped` 沒有配號、沒有新發現 | e691 to-integrator#9 |
