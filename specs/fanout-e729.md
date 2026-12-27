# Fan-out: E729（本 repo 的五份 role guide 改寫成本 repo 自己的規則與檢查）
base: 151be3d4    integration branch: integ/e729
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-27。一波、一條 lane：E729 經 `integ/e729` 合進 `main`，票是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-27-role-guides-of-this-repository.md」，2026-12-27）。票面以 `docs/tickets/E729.md` 與該討論紀錄的 B1、B2、Q1–Q4、*Settled while cutting* 1–20 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。E727、E728 等本清單合併之後才另外開跑（B1）。

## 派工前核對（整合者，2026-12-27）

- `main` = `origin/main` = `f6edc019`（PR #525），寫清單時該 sha 的 CI run 52101975176 還在跑；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` 或 `integ/*` 的本機 branch，沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.3.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e723-e726.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。它的待人類決定項目：E723–E726 已在 v6.3.0 發版；`conductorEvents` 要不要打開、`conductor.mjs start` 要不要先人工試一次、issue #509（還開著）、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`，`check-tickets` 1 檔 15 個情境 0 問題；允許路徑全部對得到已追蹤的檔案，沒有要新建的檔。
- 票的行號以 `cfb5cf68` 為準；到 `f6edc019` 只多了 PR #525 的紀錄、五份指南文字、票檔、`docs/backlog.md` 一列與 `docs/agent-map.md` 的裁決索引 2 行，沒有動到測試、五份指南或補充規則。
- `f6edc019` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial*：票的每一處改動套在 `cfb5cf68` 的複本上，全套 5476 個測試全過。整合者沒有重跑全套。
- 整合者在 `f6edc019` 上另外搜尋：讀 `test/fixtures/e603/role-guide-body.txt`、`role-guide-body` 或那句訊息的測試檔，都在票的允許路徑內。`test/e178a-integrator-role.test.mjs` 只列 `.claude/` 下的路徑；提到補充規則檔名的五個測試檔（e289 兩個、e290、e292、e469）只用路徑或檔案存在與否，不比對它的內容。架構地圖不引用五份指南與補充規則。
- 要改標題的五個測試，沒有任何票檔的 `Verification: test` 行點名它們；迴圈所在的五個測試（`E603 S2`、`E605 S3`、`E606 S3`、`E607 S3`、`E609 S3`）被點名，標題不改。
- 票的 15 個指令情境在 `f6edc019` 上各跑一次，全部 exit 1（還沒做）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e729 | E729 | feat/e729-role-guides | ../agent-governance-mcp-lanes/e729 | `.claude/skills/agc-sr-engineer/SKILL.md`、`.claude/skills/agc-qa-engineer/SKILL.md`、`.claude/skills/agc-code-reviewer/SKILL.md`、`.claude/skills/agc-pm/SKILL.md`、`.claude/skills/agc-architect/SKILL.md`、`docs/lane-protocol-addendum.md`、`test/e329-integrator-sop-followups.test.mjs`、`test/e393-builder-judge-core.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e438-origin-fenced-labels.test.mjs`、`test/e439-rationale-fenced-stories.test.mjs`、`test/phase-0-5-sop.test.mjs`、`test/e603-sr-engineer-core.test.mjs`、`test/e605-qa-engineer-core.test.mjs`、`test/e606-code-reviewer-core.test.mjs`、`test/e607-pm-core.test.mjs`、`test/e609-architect-core.test.mjs`、`test/fixtures/e603/role-guide-body.txt`、`specs/e729-*.md`、`.current/e729/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`（含紀錄旁邊的五份指南文字）、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/agent-map.md`、`docs/lane-protocol.md`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、`tools/**`、`scripts/**`、`dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**`、其他 `.claude/**` | 做：E729——五份 role guide 逐字換成已核准的文字、補充規則改兩處、11 個測試檔拿掉對舊指南文字的斷言、刪掉沒有讀者的凍結副本（情境以 `docs/tickets/E729.md` 為準）。不做：另外三個 skill（`agc-design-extract`、`agc-research`、`agc-release-engineer`）、改寫指南文字、其他凍結副本、E727、E728。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- 沒有動到共享生成物：`content/**`、compose golden、`test/context-budget.test.mjs`、`docs/agent-map.md`、`dist/**` 都不得有差異。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，沒有現成 patch。qa-engineer 改 11 個測試檔並刪凍結副本（S8–S15）；sr-engineer 改五份指南與補充規則（S1–S7）；code-reviewer 裁判、跑票面的 15 個指令情境、寫 PASS、`tw_complete_task`。
- **S8–S15 的實作就是 qa-engineer 的 task**：那些檔案是測試檔，sr-engineer 不碰。AC 表照實寫，不另外湊 sr task。
- **沒有新測試、沒有預期紅燈**：每個測試改動前後都綠。qa-engineer 寫 no-new-test 紀錄並在測試報告說明；不要為指南或補充規則的文字寫測試（測試不得讀文件）。
- **逐字複製**：五份指南各用一個 `cp` 從 `docs/discussions/2026-12-27-role-guides-of-this-repository/` 複製過去，一個字都不改，也不要用編輯工具重打；補充規則的兩句照票面組字，其他行不動。覺得指南文字有錯就回報，不要改。
- **task 大小**：每個 task 最多 5 個檔案、300 行；11 個測試檔分成數個 task，五份指南可以分成兩個。
- **行號**：票面的測試行號以 `cfb5cf68` 為準，lane 的 base 上相同；同一個檔裡先改後面的行。
- **指南生效的時間**：lane 開工時載入的是舊指南，sr-engineer commit 之後才派的角色會載入新指南。code-reviewer 用新指南審查是預期的；新指南說「fan-out 清單不重抄常設規則」，從下一份清單開始適用，本清單仍寫出下面幾條。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e729.md, Decisions <核准該 cut 的那一列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e729`）。不必每一跳都寄進度信：只在有問題、cut、停票與收工回報時寫信。
- 測試不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit；lane 裡不跑 `npm ci`、`npm install`。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e729`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E729.md` 的 S1–S5（B1、B2、Q2） | e729 | ✓（第 1 波） |
| S6、S7（Q3） | e729 | ✓（第 1 波） |
| S8–S15（Q4） | e729 | ✓（第 1 波） |
| 新指南在 `main` 上，E727、E728 可以開跑（B1） | e729 的合併 | ✓（第 1 波的 PR） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:md-tables`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟` 與結案，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

Q1 不需要情境（走票與 lane 的決定）。

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；build 確認 `dist/` 無差異、`npm run agent-map` 無差異。
- 沒有拆出的接線票。討論紀錄 *Seen on the way* 的六點與 issue #511 的第一格（npm 10 的規則已寫進 sr-engineer 指南）由人類決定，列進待人類決定。
- 審查報告裡同類缺陷有沒有再出現（*Settled while cutting* 17），要等 E727、E728 的 lane 才看得到，不在本清單量。

## 合併順序

1. 第 1 波：`integ/e729` 自當時的 `main` 開 ← `--no-ff` e729，merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e729 --shipped --base integ/e729` → `fanout.mjs handoff --closing`、結案 → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e729：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 151be3d
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e729 @ 878cbcf）
- lane-status：primary（main ← integ/e729 @ 878cbcf）release-cd-v6.3.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E729 一條 lane 經 `integ/e729` 合併，票是 `done`，沒有停票，沒有新發現要開票。lane merge `9c516a08`；lane CI run 52105585184、整合層 CI run 52106349543 都綠。
- lane 紀錄在 `.current/history/2026-12/e729/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：第 1 輪通過，全套 5476/5476，沒有 required、recommended 或 optional 意見，沒有追加情境。裁判在複本裡把舊段落放回去，確認留下的斷言會紅。
- 五份 role guide 與已核准的文字逐位元相同；新 session 與之後派出的角色會載入新指南。
- 沒有實測的地方：角色用了新指南之後行為有沒有不同，沒有評估過（*Settled while cutting* 17），第一次看得到是 E727、E728 的 lane。本 lane 的 pm 與 qa-engineer 用的是舊指南。指南引用的事實，裁判只抽查。
- issue #509 的數字（pm 用 `sonnet`，票沒有現成 patch）：cut 第一次預審就 `close`；pm 追加情境 0 個；pm 用 1.5 百萬 cache-read token，佔 lane 8.6 百萬的 18%（票小，其他角色用得少，所以比例比前幾條 lane 高）。
- 用量（`scripts/usage-report.mjs`，finish 之前）：lane 8.6 百萬、整合者視窗 4.8 百萬、調節器 1.1 百萬 cache-read token。
### 待人類決定
- E727、E728（tmux 視窗）什麼時候開跑：它們等的新指南隨本清單的 PR 進 `main`。
- 什麼時候發版：E729 還沒發版；它只動本 repo 自己的指南、補充規則與測試，adopter 拿到的檔案沒有改變，可以跟下一次發版一起走。
- 討論紀錄 *Seen on the way* 的六點要不要開票：工具丟出的錯誤帶 stack 給模型、MCP SDK 第 2 版、三項只靠角色記得跑的檢查要不要進 CI、StrykerJS、`scripts/check-version.mjs` 用字串起 shell、測試裡的個人 git 設定。
- issue #511 的第一格（`package-lock.json` 只用 npm 10 寫）已寫進 sr-engineer 指南，要不要勾掉。
- 前一份清單帶過來、還沒有答案的：要不要在本 repo 打開 `conductorEvents`；要不要先人工試一次 `conductor.mjs start`；issue #509 要不要結案或調整 pm 的模型。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-27 | 人類 | 核准票檔 E729、波次表（第 1 波 E729，沒有相依）、紀錄旁邊的五份 role guide 文字、裁決 Q1–Q4 與 *Settled while cutting* 的 20 點 | `docs/discussions/2026-12-27-role-guides-of-this-repository.md`（`## Approval`，spec-workshop 核准），commit `c89a825e` |
| 2026-12-27 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單（pm=`sonnet`，其餘 `opus`），`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e723-e726.md` | 本整合者 session |
| 2026-12-27 | 整合者 | 派工第 1 波：清單經 PR #526 合進 `main`（merge `151be3d4`），`base:` 改為該 sha；`f6edc019` 的 CI run 52101975176 綠；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在，完成定義每列有票，build 無差異，信箱建好、監看 baseline 0）；`lane-launch.mjs` 啟動，一條 lane | 本整合者 session |
| 2026-12-27 | 整合者 | cut 預審：e729（T-E729-01..05，S1–S15，lane commit `917d30a3`）第一次就 `close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e729 to-integrator#1 |
| 2026-12-27 | 整合者 | lane 驗證：e729 @ `c39371c4`，CI run 52105585184 綠，`fanout check` 32 檔 0 out of bounds，T-E729-01..05 的 PASS 證據相符（第 1 輪通過，全套 5476/5476），票檔只動 `status:`，S1–S15 的指令、`check:no-comments`、`check:md-tables` exit 0，測試只少了票面列出的斷言、常數與迴圈，沒有新發現，沒有審查意見 | e729 to-integrator#2 |
| 2026-12-27 | 整合者 | 合併第 1 波：e729 `9c516a08`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables` exit 0，S1–S15 的指令 exit 0；整合層 CI run 52106349543 綠；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-27 | 整合者 | 收尾第 1 波並結案：e729 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：5 task／hop 4／退回 0 次，在上限內；沒有後續波次，沒有等人類的票、`留給人類` 列或代理裁決，清單結案 | 本整合者 session |
