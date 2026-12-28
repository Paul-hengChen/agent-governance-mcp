# Fan-out: E731–E733（發版演練與發版 skill、CI 的兩個檢查、工具拋出錯誤時的回覆文字）
base: 3585ecde    integration branch: integ/e731-e733
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-28。第 1 波（E731、E732、E733）經 `integ/e731-e733` 合進 `main`，三張票都 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-28-release-preparation-ci-checks-and-tool-error-text.md」，2026-12-28）。票面以 `docs/tickets/E731.md`、`docs/tickets/E732.md`、`docs/tickets/E733.md` 與該討論紀錄的 Q1–Q3、*Settled while cutting* 1–20 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-28）

- `main` = `origin/main` = `70165f8c`（PR #543），該 sha 的 CI run 52255496138 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.4.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，討論紀錄 *Seen on the way* 3 已寫明與本批無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e727-e728.md` 與本清單同一 commit 刪除。
- 票檔：三張的 `status` 都是 `not started`、`needs device or person` 都是 `no`、沒有 `source`（不寫 tracker）；`check-tickets` 3 檔 25 個情境 0 問題。允許路徑裡既有的檔案都在；要新建的是 `test/e731-tool-error-text.test.mjs`、`test/e732-*.test.mjs`、`test/fixtures/e732/**`、`test/e733-*.test.mjs`、`scripts/check-dist.mjs`、發版 skill 的 `scripts/check-entry.mjs` 與三個 `references/` 檔。
- 推 branch 的 token 有 `workflow` 權限，E732、E733 改 workflow 檔推得上去。
- `70165f8c` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial* 的第 3 次全套：三張票的原型套在 `main` 的複本上，紅的只有 5 個測試，都在擁有它的票的允許路徑內（`test/e405-release-workflow.test.mjs` 三個、`test/e178a-integrator-role.test.mjs` 一個屬 E732；`test/e427-ci-wiring.test.mjs` 一個屬 E733）。整合者沒有重跑全套。
- 整合者另外搜尋：`docs/agent-map.md` 沒有用行號引用 `release.yml`、`release.mjs` 或發版 skill 的檔案，所以 E732 不必動地圖；它引用 `ci.yml`、`package.json`、`CLAUDE.md`、`index.ts` 的行號，票的 Context 都已處理。
- 票的指令情境在 `70165f8c` 上各跑一次：E731 S4、E732 S11、S12、E733 S6、S7、S8 都是 exit 1（還沒做；S7、S8 只跑第一段）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e731 | E731 | feat/e731-tool-error-text | ../agent-governance-mcp-lanes/e731 | `index.ts`、`dist/index.*`、`docs/architecture.md`、`test/e731-tool-error-text.test.mjs`、`specs/e731-*.md`、`.current/e731/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`docs/agent-map.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`content/**`、`tools/**`、`guards/**`、`transport/**`、其他 `dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E731——工具拋出 `Error` 時只回訊息本身，工具名稱與 stack 寫到 standard error，`docs/architecture.md` 補一句（情境以 `docs/tickets/E731.md` 為準）。不做：任何訊息的字句、prompt 的錯誤、HTTP 的測試。 | 無 | 1 |  |
| e732 | E732 | feat/e732-release-rehearsal | ../agent-governance-mcp-lanes/e732 | `.github/workflows/release.yml`、`.claude/skills/agc-release-engineer/SKILL.md`、`.claude/skills/agc-release-engineer/references/release-cd.md`、`.claude/skills/agc-release-engineer/references/manual-fallback.md`、`.claude/skills/agc-release-engineer/references/preparing-a-release.md`、`.claude/skills/agc-release-engineer/references/release-gate-spec.md`、`.claude/skills/agc-release-engineer/scripts/release.mjs`、`.claude/skills/agc-release-engineer/scripts/check-entry.mjs`、`CLAUDE.md`、`test/e405-release-workflow.test.mjs`、`test/e732-*.test.mjs`、`test/fixtures/e732/**`、`test/e178a-integrator-role.test.mjs`、`specs/e732-*.md`、`.current/e732/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`docs/agent-map.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`AGENTS.md`、`CONTRIBUTING.md`、`content/**`、`tools/**`、`index.ts`、`dist/**`、`scripts/**`、`bin/**`、其他 `.github/**`、其他 `.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E732——發版 workflow 的 dry run 演練到推送之前，`release.mjs` 的 `prepare --no-push`，新腳本 `check-entry.mjs`，發版 skill 的五份文字，`CLAUDE.md` 的 *Releasing* 一節（情境以 `docs/tickets/E732.md` 為準）。不做：真的發版或觸發 workflow、`publish` 的演練、dry run 用的 token、`AGENTS.md`。 | 無 | 1 |  |
| e733 | E733 | feat/e733-ci-checks | ../agent-governance-mcp-lanes/e733 | `.github/workflows/ci.yml`、`scripts/check-dist.mjs`、`package.json`、`test/e427-ci-wiring.test.mjs`、`test/e733-*.test.mjs`、`docs/agent-map.md`、`CONTRIBUTING.md`、`specs/e733-*.md`、`.current/e733/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、`tools/**`、`index.ts`、`dist/**`、其他 `scripts/**`、`bin/**`、其他 `.github/**`、`.claude/**`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E733——CI 加兩個步驟（建置產物、文件表格），新腳本 `scripts/check-dist.mjs`，架構地圖的兩行與 `CONTRIBUTING.md` 的兩項（情境以 `docs/tickets/E733.md` 為準）。不做：CI 裡的 dependency audit（Q3）、`pretest`、role guide。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：三張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- 補充規則 §2 的共享生成物：本波只有 e733 動 `docs/agent-map.md`，只改手寫的兩行；沒有 lane 動到架構地圖的生成來源，`npm run agent-map` 不得改出差異。

### 交給 lane 的 PM（只寫這批票特有的事）

- **e731**：`index.ts` 第 97 行以上不加行（地圖引用 `index.ts:70-84`、`:92-97`）；`docs/architecture.md` 那句接在原段落尾，不加行。
- **e732**：五份文字用複製的，不重打；`CLAUDE.md` 第 172 行以上不加行；`AC-W3 …` 與 `AC16 …` 的測試標題不改（已完成的票點名它們）。這條 lane 不觸發 `Release` workflow，新的 dry run 在 GitHub runner 上沒有跑過，收工回報照實寫。
- **e733**：`AC14 …` 的測試標題不改；`package.json` 的新 script 放在 `scripts` 最後一項；`check:md-tables` 與 `check:dist` 都只看已追蹤的檔案，commit 之後再跑。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e731-e733.md, Decisions 2026-12-28)`。cut 的信件 `type: proposal`，`re:` 含 `cut`（例如 `re: cut e731`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E731.md` 的 S1–S4（issue #539） | e731 | ✓ |
| Q1：dry run 演練到第一次推送之前（`docs/tickets/E732.md` 的 S1–S6） | e732 | ✓ |
| Q2：發版 skill 是發版的入口，含準備階段、`check-entry.mjs` 與 `CLAUDE.md` 的指標（E732 的 S7–S13） | e732 | ✓ |
| Q3：CI 檢查建置產物與文件表格，audit 不進 CI（`docs/tickets/E733.md` 的 S1–S8） | e733 | ✓ |
| 合併後 build 無差異、`check:dist` exit 0、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；全部合併後 build、`npm run agent-map` 確認無差異，再跑 e733 帶來的 `npm run check:dist`。
- 沒有拆出的接線票。新的 dry run 第一次在 GitHub runner 上執行，是下一次發版的 gate 合併之後，不在本清單。

## 合併順序

1. `integ/e731-e733` 自當時的 `main` 開 ← `--no-ff` e733（共享生成物的 lane）→ e731 → e732 → 檢查、記帳 commit → 每條 lane 依序 `finish --shipped --base integ/e731-e733` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e731、e732、e733：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 3585ecd
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e731-e733 @ bd765be）
- lane-status：primary（main ← integ/e731-e733 @ bd765be）release-cd-v6.4.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E731、E732、E733 三條 lane 經 `integ/e731-e733` 合併，沒有新發現要開票。lane merge：e733 `a95e21e2`、e731 `c637d176`、e732 `02a95b08`；lane CI run 52282934701、52276497367、52285622223 與整合層 CI run 52286661689 都綠。
- lane 紀錄在 `.current/history/2026-12/e731/`、`e732/`、`e733/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：e731 第 1 輪通過；e733 第 2 輪通過（第 1 輪缺「git 不能執行」的情境）；e732 第 3 輪通過（前兩輪都是測試缺口，實作沒有改）。追加情境 21 個：E731 S5、E732 S14–S29、E733 S9–S12，都是票的 Context 已定的行為或本 repo 既有的規則。
- 做的角色自己決定的事：E731 在 standard error 那行的字句是 `agc tool <name> threw: <stack>`；E732、E733 錯誤行的字句由 PM 定。
- code-reviewer 的意見（不開票）：E733 兩則 optional——`dist/` 下四種結尾都沒有的檔案，若 repo 根目錄剛好追蹤 `undefined.ts` 就不會被報；只從 index 移除的建置檔會印兩行。E732 一則 recommended——沒有測試守住「兩個票號之間夾了別的字就不算範圍」，程式現在是對的；三則 optional——`--has` 的大小寫、相對路徑的 `--file` 沒有測試，`--tickets` 清單帶空格時報缺票而不是拒絕。
- 沒有驗過的：新的 dry run 還沒有在 GitHub runner 上跑過，第一次是下一次發版的 gate 合併之後。
### 待人類決定
- 什麼時候發版：E731、E732、E733 都是 `done`、還沒發版，沒有待人工驗收的票。發版照新的發版 skill，從準備階段開始。
- issue #535（E732、E733）與 #539（E731）要不要結案：討論紀錄寫明本批不寫 tracker，兩個 issue 都還開著。
- 討論紀錄 *Seen on the way* 1：dry run 要不要改用只能讀的 token，讓它本身就推不上去；沒有開票。
- `docs/drafts/release-rehearsal-6.4.0` 是 6.4.0 手動演練留下的草稿，E732 合併後用不到，要不要刪由人類決定。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-28 | 人類 | 核准票檔 E731、E732、E733、波次表（第 1 波三張，沒有相依）、裁決 Q1–Q3、五份文字與 *Settled while cutting* 的 20 點 | `docs/discussions/2026-12-28-release-preparation-ci-checks-and-tool-error-text.md`（`## Approval`，spec-workshop 核准），commit `46e71cbb` |
| 2026-12-28 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e727-e728.md` | 本整合者 session |
| 2026-12-28 | 整合者 | 派工第 1 波：清單經 PR #544 合進 `main`（merge `3585ecde`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，三條 lane | 本整合者 session |
| 2026-12-28 | 整合者 | cut 預審：e731（T-E731-01..03，S1–S4，lane commit `e7161f2a`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；略過 architect | e731 to-integrator#1 |
| 2026-12-28 | 整合者 | cut 預審：e732（T-E732-01..08，S1–S17，lane commit `3c1816ce`）第一次就 `close`；`check --cut` 0 out of bounds；追加情境四個 S14–S17（同一 checkout 再演練一次；哪些字算票號；沒有 tag、引用的檔案不存在、在子目錄執行；選項缺值），都是票的 Context 已定、原情境沒有驗的行為；不需要更新基準；略過 architect | e732 to-integrator#1 |
| 2026-12-28 | 整合者 | cut 預審：e733（T-E733-01..04，S1–S9，lane commit `a14f22c6`）第一次就 `close`；`check --cut` 0 out of bounds；追加情境一個 S9（`dist/` 下被 ignore 的檔案不算錯誤），是票的 Context 已定的行為；不需要更新基準；略過 architect | e733 to-integrator#1 |
| 2026-12-28 | 整合者 | lane 驗證：e731 @ `c8beac1d`，CI run 52276497367 綠，`fanout check` 17 檔 0 out of bounds，T-E731-01..03 的 PASS 證據相符（第 1 輪就通過，全套 5521/5521），票檔只動 lane 可以改的部分、追加 S5（被拒的參數與未知工具的回覆維持原樣），S4 的指令 exit 0，沒有新發現 | e731 to-integrator#2 |
| 2026-12-28 | 整合者 | cut 再預審：e733 在審查第 1 輪退回（情境缺口：git 不能執行時的結果沒有情境）後追加 S12 與 T-E733-05（lane commit `6699bf3d`），`close`；只釘住腳本現有的行為（exit 2，本 repo 對新指令的規則），程式不改，`check --cut` 0 out of bounds | e733 to-integrator#2 |
| 2026-12-28 | 整合者 | lane 驗證：e733 @ `54ad67e8`，CI run 52282934701 綠（`Check built output`、`Check document tables` 在 Node 20、22 都通過），`fanout check` 21 檔 0 out of bounds，T-E733-01..05 的 PASS 證據相符（第 1 輪因一個情境缺口退回，第 2 輪通過，全套 5525/5525），票檔只動 lane 可以改的部分、追加 S9–S12，S6–S8 的指令 exit 0，沒有新發現；兩則 optional 意見不開票，列在接手步驟 | e733 to-integrator#3 |
| 2026-12-28 | 整合者 | lane 驗證：e732 @ `eb117f88`，CI run 52285622223 綠，`fanout check` 30 檔 0 out of bounds，T-E732-01..08 的 PASS 證據相符（前兩輪因測試缺口退回，實作沒有改；第 3 輪通過，全套 5541/5541），票檔只動 lane 可以改的部分、追加 S14–S29，S11、S12 的指令 exit 0，沒有新發現；一則 recommended、三則 optional 意見不開票，列在接手步驟 | e732 to-integrator#2 |
| 2026-12-28 | 整合者 | 合併第 1 波：e733 `a95e21e2`、e731 `c637d176`、e732 `02a95b08`，都沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`--cites`、`agc check` exit 0，六個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-28 | 整合者 | 收尾第 1 波並結案：整合層 CI run 52286661689 綠（ce3d7bce）；e733、e731、e732 依序 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：16 task，hop e731 4、e732 10、e733 8，審查退回 e731 0 次、e732 2 次、e733 1 次，都在上限內；中途因用量上限停過一次，恢復後接續，沒有重做；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
