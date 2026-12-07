# Fan-out: v5.1.0 的 README 改寫（E520，一個波次）
base: ea4fd00f    integration branch: integ/readme-v5.1.0
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-07。一張票（E520）一個波次，已合進 `integ/readme-v5.1.0`、經 wave PR 合進 `main`。未發版；新票 E521 須在 v5.1.0 發版前完成。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-07-readme-v5.1.0.md」，2026-12-07）。票面以 `docs/tickets/E520.md` 與討論紀錄的裁定 R1–R22 為準、不重開；波次表在 spec-workshop 核准（討論紀錄 *核准* 一列，PR #294 merge `e7a7124d`）。一個波次一個 PR 合進 `main`，不發版（R5：README 先合併，再發版）。

## 派工前核對（整合者，2026-12-07）
- `main` = `origin/main` = `e7a7124d`（PR #294）；`git worktree list`：只有 primary；`git status` 乾淨；`../agent-governance-mcp-lanes/_mailbox/` 是空的。本清單經 PR 合進 `main` 後，lane 由該 merge sha 開，`base:` 改為該 sha（記帳 commit 時一起 commit）。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- 讀真正 `README.md` 的測試：`test/subagent-templates.test.mjs:293,313`、`test/e433-test-first-rules.test.mjs:548`、`test/e434-reviewer-visual.test.mjs:777`、`test/e481-ticket-reviewer.test.mjs:508`（四支都在 allowed paths，R13、R17 刪除其 README 斷言）、`test/e457-doc-numbers.test.mjs:56`（比對事實數字，留著；票面 *Constraints* 已寫）。其他 `test/*.mjs` 的 `README.md` 都寫 scratch fixture。`test/e446-doc-writer-close.test.mjs:100` 只比對 doc-writer SOP 文字（README 零 `####` 標題的約束，S2 驗）。
- 讀 `docs/install.md` 的測試九支（票面 *Constraints* 逐一列出），都比對子字串或指名段落、不讀檔尾；搬入段落接在檔尾。
- 被完成票指名的測試標題：只有 `docs/tickets/E481.md:133` 指名 e481 的 S7 標題，已在 allowed paths（R18）；e433 AC10、e434 AC11 的標題無票檔指名。
- 不碰共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e520 | E520 | feat/e520-readme | ../agent-governance-mcp-lanes/e520 | `README.md`、`docs/install.md`、`research/agent-governance-mcp-introduction-zh.md`、`test/subagent-templates.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`docs/tickets/E481.md`、`specs/e520-*.md`、`.current/e520/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含 `content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e457-doc-numbers.test.mjs`、`scripts/release.mjs`、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E520——README 以全新角度重寫（R1、R6、R7、R9、R11、R12、R20、R21），安裝 pin 保持 `#v5.0.0`（R5）；PostToolUse 段逐字搬到 `docs/install.md` 末尾、標題升 `##`（R14、R22）；刪除中文介紹（R8）；qa-engineer 刪四支測試的 README 斷言並改 `docs/tickets/E481.md:133`（R13、R17、R18）（S1–S8）。S1 是 `device-or-person`：照批次規則跑到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，人類在 GitHub 上讀已 push 的 lane branch 的 README 驗收，驗收後由本 lane 改 done。不做：CHANGELOG、`content/**`、`docs/install.md` 其他內容、測試盤點（R15）；不重開裁定 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃。
- **共用生成物**：本波沒有 lane 擁有。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先改四支測試與 `docs/tickets/E481.md`，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 寫 README、搬段、刪檔，不改 qa 的測試；code-reviewer 裁判、跑 S2–S8 的指令、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-readme-v5.1.0.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內（README 重寫若超過 300 行，cut 要說明怎麼切）。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試，標明是上面的讀者還是新發現的；禁止欄的檔紅了是寫法問題。
- README 是公開的：不得含絕對路徑、使用者名稱、內部網址；README 數字句照 `test/e457-doc-numbers.test.mjs` 的規則寫活數字或改寫法。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e520`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄），並在最終 HEAD 跑 `node --test test/e234-hygiene-scan.test.mjs`。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| README 照裁定重寫，人類讀過驗收（E520 S1） | e520 | ✓（第 1 波） |
| 舊內容不在 README、release 腳本仍找到 pin、PostToolUse 段在 install 指南、中文介紹刪除、測試不再比對 README（E520 S2–S6） | e520 | ✓（第 1 波） |
| 全套綠、完成票指名的測試都找得到（E520 S7、S8） | e520 | ✓（第 1 波） |
| 合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、全套 CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`；結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 無差異（本票不改 `.ts`）。
- 本波無拆出的接線票。
- 新票 E521（人類裁定，見 Decisions）：記帳 commit 在 `docs/backlog.md` 寫完整一列，排在 v5.1.0 發版之前。

## 合併順序
1. 人類驗收 S1 後（lane 把 E520 改 done）：`integ/readme-v5.1.0` 自當時的 `main` 開 ← `--no-ff` e520 → merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → `finish`（`--shipped --base integ/readme-v5.1.0`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/readme-v5.1.0` → 回報調節器 wave-done 1。

## Dispatch pins
- e520：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。）
### 核對 primary
- 目標分支：main @ ea4fd00
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/readme-v5.1.0 @ d37b4eb）
- lane-status：primary（main ← integ/readme-v5.1.0 @ d37b4eb）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波（唯一一波）：e520 經 code-reviewer APPROVED（T-E520-01..05）、lane 層 CI 綠，人類驗收 S1（README）後 `--no-ff` 合進 `integ/readme-v5.1.0` 無衝突；已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e520/`。沒有未配號的項目。
- roll-up（取自 lane report）：e520 5 task、hop 8、review_round 0。
- 人類在驗收時裁定兩件事：README 不介紹 `doc-writer`、`release-engineer`（lane 第二輪 T-E520-05 已改）；`docs/install.md` 的 `#v4.0.0` pin 另開 E521（已寫進 `docs/backlog.md`）。
- 審查的建議項（列出、不開票）：`test/e433-test-first-rules.test.mjs` AC10 標題仍寫 "pin sentence"，留給 R15 的測試盤點。
### 待人類決定
- E521：用 spec-workshop 寫票檔與波次表，在 v5.1.0 發版前完成。
- v5.1.0 發版：E520、E521 都合進 `main` 後，重切 v5.1.0 的發版 cut。
- R15 的測試盤點：另開一輪 spec-workshop。
### 進行中的背景工作
無

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-07 | 人類 | 票 E520（S1–S8）、裁定 R1–R22、波次表（第 1 波 E520，無依賴） | `docs/discussions/2026-12-07-readme-v5.1.0.md`（*核准* 一列，spec-workshop 核准），commit `0040218b`，PR #294 merge `e7a7124d` |
| 2026-12-07 | 整合者 | Stage 1：1 條 lane、一個波次；擁有欄 = 票的 allowed paths 加 lane bookkeeping；不碰共用生成物；無重劃、無拆票。S1（device-or-person）照 lane-protocol §3 待人工驗收：lane 停在 `stopped — awaiting manual verification`，人類驗收前不合併 | 本檔 |
| 2026-12-07 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `e7a7124d` 之上） | 本檔 |
| 2026-12-07 | 整合者 | cut 預審：e520（`7b127259`）以 `close` 收（to-lane#1）；4 個 task 涵蓋 S1–S8，每個情境都有實作 task，`check --cut` exit 0；照 manifest tier 自動核准 | 本檔；e520 to-integrator#1 |
| 2026-12-07 | 整合者 | e520 lane 層核對 `565845b9`：commit 清單與 report 一致，`fanout check` 0 越界，審查證據 APPROVED 涵蓋 T-E520-01..04，review_round 0，無新發現，工作目錄乾淨，CI 綠 run 47683198615。票 status 為 `stopped — awaiting manual verification`（S1 需人類讀 README），照 5b-3 不合併、保留 worktree；lane report（to-integrator#5）待 S1 後 close | 本檔；e520 to-integrator#5 |
| 2026-12-07 | 人類 | E520 S1 未通過：README 不介紹 `doc-writer`、`release-engineer`（只服務本 repo 自己的發版，採用者不應呼叫）——刪 README 第 64 行該句與角色表第 163 行；其餘不變。交回 e520（to-lane#2） | 本整合者 session 中人類回答（2026-12-07） |
| 2026-12-07 | 人類 | `docs/install.md` 十處安裝 pin 停在 `#v4.0.0`（E520 票面刻意排除）：另開新票 E521，不併入 E520——(a) pin 改為現行版本；(b) 發版腳本同時改 `docs/install.md` 的 pin。E521 在 v5.1.0 發版前完成；backlog 列由整合者在本波記帳 commit 寫入 | 本整合者 session 中人類回答（2026-12-07） |
| 2026-12-07 | 整合者 | e520 修正後 lane 層核對 `aabc9852`：T-E520-05 只改 README +1 −3（刪 doc-writer／release-engineer 一句與角色表一列），審查 APPROVED，`fanout check` 0 越界，工作目錄乾淨，CI 綠 run 47740052910；修正的 cut 由人類在 lane session 打字核准（to-integrator#7）。票仍 `stopped — awaiting manual verification`，待 S1 | 本檔；e520 to-integrator#6、#7 |
| 2026-12-07 | 人類 | E520 S1 人工驗收通過：在 GitHub 讀 `feat/e520-readme`（`aabc9852`）的 `README.md`，接受。E520 由整合者在整合分支把票檔 status 改 done（照第 8 波 E515 前例） | 本整合者 session 中人類回答「接受」（2026-12-07） |
| 2026-12-07 | 整合者 | 合併：`integ/readme-v5.1.0` 自 `main` `ea4fd00f` 開，`--no-ff` e520 → `962eb94`，無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0；done-mark E520（票檔 status 由整合者改 done）、E521 寫進 backlog，`check:bookkeeping` OK；`agc feature finish e520 --shipped` 完成 | 本檔 |
