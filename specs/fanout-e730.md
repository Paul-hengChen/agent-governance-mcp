# Fan-out: E730（清理本 repo 自己的 skill：刪一個、換一個、改五句）
base: a5cca3df    integration branch: integ/e730
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-28。一波、一條 lane：E730 經 `integ/e730` 合進 `main`，票是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-27-project-skills-cleanup.md」，2026-12-27）。票面以 `docs/tickets/E730.md` 與該討論紀錄的 Q1–Q9、*Settled while cutting* 1–11 為準、不重開。一波一個 PR 合進 `main`。發版與 E727、E728 不在本清單。

## 派工前核對（整合者，2026-12-27）

- `main` = `origin/main` = `3eac1642`（PR #528），寫清單時該 sha 的 CI run 52131921496 還在跑；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` 或 `integ/*` 的本機 branch，沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.3.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，人類已裁決忽略，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e729.md` 與本清單同一 commit 刪除；它的待人類決定項目帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`，`check-tickets` 1 檔 8 個情境 0 問題；九個允許路徑都是已追蹤的檔案，沒有要新建的檔。
- 票的行號以 `2da6af57` 為準；到 `3eac1642` 只多了討論紀錄、`agc-research` 的核准文字、票檔與 `docs/backlog.md` 一列，九個檔都沒有動。
- `3eac1642` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial*：整張票套在 `2da6af57` 的複本上，全套 5476 個測試全過；只改測試清單、還沒刪 skill 的狀態只有 `AC16` 一個紅。整合者沒有重跑全套。
- 整合者在 `3eac1642` 上另外搜尋：`test`、`scripts`、`tools`、`bin`、`.github` 裡沒有檔案提到兩份 fixture 副本；`.claude/` 的路徑清單只有 `test/e178a-integrator-role.test.mjs` 比對；另外五個測試檔只從 server 讀 role guide 的 front matter，本票不動它。
- S2–S8 的指令在 `3eac1642` 上各跑一次，全部 exit 1（還沒做）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e730 | E730 | feat/e730-skills-cleanup | ../agent-governance-mcp-lanes/e730 | `.claude/skills/agc-design-extract/SKILL.md`、`.claude/skills/agc-research/SKILL.md`、`.claude/skills/agc-code-reviewer/SKILL.md`、`.claude/skills/agc-sr-engineer/SKILL.md`、`.claude/skills/agc-pm/SKILL.md`、`.claude/skills/agc-qa-engineer/SKILL.md`、`test/e178a-integrator-role.test.mjs`、`test/fixtures/e611/design-extract-body.txt`、`test/fixtures/e613/research-body.txt`、`specs/e730-*.md`、`.current/e730/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含 `.claude/skills/agc-release-engineer/**`、`.claude/skills/agc-architect/SKILL.md`、其他票檔、`docs/**`、`specs/fanout-*.md`、`CLAUDE.md`、`content/**`、`tools/**`、`scripts/**`、`dist/**`、`package.json`、`package-lock.json`、其他 `test/**` | 做：E730——刪掉 `agc-design-extract`、把 `agc-research` 換成已核准的文字、改四份 role guide 的五個句子、拿掉測試清單的一列、刪兩份沒有讀者的 fixture（情境以 `docs/tickets/E730.md` 為準）。不做：`agc-release-engineer`、role guide 的其他句子、已完成的票檔、E727、E728。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- 沒有動到共享生成物：`content/**`、compose golden、`test/context-budget.test.mjs`、`docs/agent-map.md`、`dist/**` 都不得有差異。

### 交給 lane 的 PM（只寫這張票特有的事）

- **分工**：qa-engineer 改 `test/e178a-integrator-role.test.mjs` 並刪兩份 fixture（S1 的測試、S2）；sr-engineer 改六個 `SKILL.md`（S1 的刪檔、S3–S8）。S2 的實作就是 qa-engineer 的 task，AC 表照實寫，不另外湊 sr task。
- **預期紅燈只有一個**：`AC16: the paths tracked under .claude/ are exactly this repository's skills`，到 sr-engineer 把刪除 stage 之後才綠。測試標題不改，也不另寫新測試。
- **刪檔**：刪工作區的檔案，再 `git add <該路徑>`；不用 `git rm`。lane 開工時載入的 sr-engineer 指南第 13 行還寫 `git rm`，以票為準（那一句正是本票要改的）。資料夾一起消失時 git 會印 `could not open directory` 的警告，刪除照樣 stage。
- **`agc-research` 逐字複製**：用一個 `cp` 從 `docs/discussions/2026-12-27-project-skills-cleanup/agc-research.md` 複製，不重打、不改字；覺得文字有錯就回報。
- **五個句子**：只換票面表格中間欄的字，同一行的其他字不動。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e730.md, Decisions 2026-12-27)`。cut 的信件 `type: proposal`，`re:` 含 `cut`（例如 `re: cut e730`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| S1、S2（Q2、Q7） | e730 | ✓（第 1 波） |
| S3（Q3、Q6） | e730 | ✓（第 1 波） |
| S4–S7（Q4、Q8） | e730 | ✓（第 1 波） |
| S8（Q9） | e730 | ✓（第 1 波） |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟` 與結案，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

Q1、Q5 不需要情境（範圍，與不動 `agc-release-engineer`）。

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；build 與 `npm run agent-map` 確認無差異。
- 沒有拆出的接線票。討論紀錄 *Seen on the way* 的九點由人類決定，列進待人類決定。

## 合併順序

1. 第 1 波：`integ/e730` 自當時的 `main` 開 ← `--no-ff` e730 → 檢查、記帳 commit → `finish e730 --shipped --base integ/e730` → `fanout.mjs handoff --closing`、結案 → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e730：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ a5cca3d
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e730 @ 150ec46）
- lane-status：primary（main ← integ/e730 @ 150ec46）release-cd-v6.3.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E730 一條 lane 經 `integ/e730` 合併，票是 `done`，沒有停票，沒有新發現要開票。lane merge `cfd12a2b`；lane CI run 52135611471、整合層 CI run 52136369644 都綠。
- lane 紀錄在 `.current/history/2026-12/e730/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：第 1 輪通過，全套 5476/5476，沒有 required、recommended 或 optional 意見，沒有追加情境。裁判在複本裡把刪掉的 skill 放回 index，確認 `AC16` 會紅。
- 本 repo 現在有七個 skill：五份 role guide、`agc-research`（與核准的文字逐位元相同）、`agc-release-engineer`（沒有動，Q5）。
- 沒有實測的地方：新的 `agc-research` 會不會改變研究的做法，沒有評估過（討論紀錄 *Trial*）。
- 五張已完成的票（E611、E613、E623、E712、E729）裡有些指令情境現在重跑會失敗，這是核准時就知道的（*Settled while cutting* 7），沒有程式會重跑它們。
- issue #509 的數字（pm 用 `sonnet`，票沒有現成 patch）：cut 第一次預審就 `close`；pm 追加情境 0 個；pm 用 0.6 百萬 cache-read token，佔 lane 6.2 百萬的 10%。
- 用量（`scripts/usage-report.mjs`，finish 之前）：lane 6.2 百萬、整合者視窗 3.0 百萬、調節器 1.1 百萬 cache-read token。
### 待人類決定
- E727、E728（tmux 視窗）什麼時候開跑：它們的票已核准，本清單沒有動到它們的檔案。
- 什麼時候發版：E729、E730 還沒發版；兩張都只動本 repo 自己的 skill、補充規則與測試，adopter 拿到的檔案沒有改變，可以跟下一次發版一起走。
- 討論紀錄 *Seen on the way* 的九點要不要開票：發版準備的程序放哪裡、`agc-release-engineer` 的形式、切票時沒檢查的兩條規則、測試用裸 `node` 起子行程、指南裡手寫的日期、MCP SDK 第 2 版、Node.js 20 已終止支援、`test/eval/run-eval.mjs` 的舊模型 id、agc 要不要授權 `git rm` 與 `git mv`。
- 前一份清單帶過來、還沒有答案的：E729 討論紀錄 *Seen on the way* 的六點要不要開票；issue #511 的第一格（npm 10 的規則已寫進 sr-engineer 指南）要不要勾掉；要不要在本 repo 打開 `conductorEvents`；要不要先人工試一次 `conductor.mjs start`；issue #509 要不要結案或調整 pm 的模型。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-27 | 人類 | 核准票檔 E730（8 個情境）、波次表（第 1 波 E730，沒有相依）、`agc-research` 的新文字與裁決 Q1–Q9 | `docs/discussions/2026-12-27-project-skills-cleanup.md`（`## Approval`，spec-workshop 核准），commit `fb4c0d98` |
| 2026-12-27 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e729.md` | 本整合者 session |
| 2026-12-27 | 整合者 | 派工第 1 波：清單經 PR #529 合進 `main`（merge `a5cca3df`），`base:` 改為該 sha；`3eac1642` 的 CI run 52131921496 綠；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane | 本整合者 session |
| 2026-12-27 | 整合者 | cut 預審：e730（T-E730-01..03，S1–S8，lane commit `48ca2ed8`）第一次就 `close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e730 to-integrator#1 |
| 2026-12-28 | 整合者 | lane 驗證：e730 @ `efb1a23f`，CI run 52135611471 綠，`fanout check` 21 檔 0 out of bounds，T-E730-01..03 的 PASS 證據相符（第 1 輪通過，全套 5476/5476），票檔只動 `status:`，S2–S8 的指令、`check:no-comments`、`check:md-tables` exit 0，role guide 只改票面的六處，沒有新發現，沒有審查意見 | e730 to-integrator#2 |
| 2026-12-28 | 整合者 | 合併第 1 波：e730 `cfd12a2b`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` exit 0，S2–S8 的指令 exit 0、`AC16` 綠；整合層 CI run 52136369644 綠；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-28 | 整合者 | 收尾第 1 波並結案：e730 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：3 task／hop 4／退回 0 次，在上限內；沒有後續波次，沒有等人類的票、`留給人類` 列或代理裁決，清單結案 | 本整合者 session |
