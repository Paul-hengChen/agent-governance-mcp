# Fan-out: E718–E721（專案審查後續第 1 批：視窗的模型與 git 限制、整合者的監看、審票的讀法、用量報告）
base: 6272c845    integration branch: integ/e718-e721
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-26。一波、四條 lane：E718–E721 都經 `integ/e718-e721` 合進 `main`，票都是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-25-review-followups-run-1.md」，2026-12-26）。票面以 `docs/tickets/E718.md`–`E721.md` 與該討論紀錄的 Q1–Q17 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-26）

- `main` = `origin/main` = `57a03fff`（PR #507）；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，Q17 裁定不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` 或 `integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.1.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`（一次三條 lane）、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e710-e717.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。它的待人類決定項目只剩重啟還開著的 session 的 MCP server，帶進本清單的收尾回報；6.1.0 已發版，其餘發現在 GitHub issue #502–#506。
- 票檔：四張的 `status` 都是 `not started`、`needs device or person` 都是 `no`，`check-tickets` 4 檔 35 個情境 0 問題；允許路徑對不到已追蹤檔案的，只有要新建的 `scripts/usage-report.mjs` 與各票的 `test/e<票號>-*.test.mjs`。
- 票的行號以 `d10315a7` 為準；到 `57a03fff` 只多了 PR #507 的紀錄、票檔、`docs/backlog.md` 與 `docs/agent-map.md` 的裁決索引 7 行（E718 改架構地圖時以目前的行為準）。
- `57a03fff` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial* 段：E718（只有 deny rules）、E719（文字加上試作的監看程式）、E720 各在複本上跑過全套，因改動而紅的測試檔都在該票的允許路徑內，或票面寫明本身不必改（`test/e515-handover.test.mjs`、`test/skill-manifest.test.mjs`、`test/e573-capture-stand-in.test.mjs`）。
- 沒有試作過的部分由整合者在 `57a03fff` 上搜尋：E718 的 `launchOptions` 沒有測試比對設定鍵的完整清單或讀 `docs/config.md` 的鍵表；E721 的新腳本沒有測試列舉 `scripts/` 的內容，也沒有測試讀 repo 的 `docs/install.md` 最後一節；讀 `docs/agent-map.md` 的只有 `test/e562-agent-map-index.test.mjs`，它不比對 §6 那一行。
- 票的指令情境在 `57a03fff` 上各跑一次：E718 S7–S9、E719 S11、E721 S9 是 exit 1（還沒做）；只比對引用行號的 E719 S13、E720 S2、E721 S10 是 exit 0（改動前後都要成立）。
- 引用：架構地圖引用 `content/skill-integrator.md` 29 處、`docs/lane-protocol.md` 26 處、`content/skill-ticket-reviewer.md` 13 處、`docs/install.md` 2 處，E719、E720、E721 都不得讓這些行移動；沒有引用 `tools/lane-status.ts` 與 `scripts/mailbox-watch.mjs`。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e719 | E719 | feat/e719-integrator-window | ../agent-governance-mcp-lanes/e719 | `tools/lane-status.ts`、`dist/tools/lane-status.*`、`scripts/mailbox-watch.mjs`、`content/skill-integrator.md`、`content/coord-01-core-head.md`、`docs/lane-protocol.md`、`test/context-budget.test.mjs`、`test/e516-spec-workshop-git-grant.test.mjs`、`test/e517-coord-batch-stop-lease.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/e178b-lane-watch.test.mjs`、`test/e223-watch-rearm-gone.test.mjs`、`test/e719-*.test.mjs`、`specs/e719-*.md`、`.current/e719/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/agent-map.md`、其他 `docs/**`、`README.md`、`CLAUDE.md`、其他 `content/**`、其他 `tools/**`、其他 `scripts/**`、其他 `dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E719——兩個監看只為整合者要處理的事叫醒它、兩份長 SOP 在對話壓縮後重讀、context 預算改以字元計（情境以 `docs/tickets/E719.md` 為準）。compose golden 與 `test/context-budget.test.mjs` 本波歸本 lane。不做：輪替的門檻、`scripts/measure-context-cost.mjs`、`docs/agent-map.md`、`launchOptions` 的程式（E718）。 | 無 | 1 |  |
| e718 | E718 | feat/e718-launch-options | ../agent-governance-mcp-lanes/e718 | `tools/lane-launch.ts`、`tools/conductor.ts`、`tools/config.ts`、`dist/tools/lane-launch.*`、`dist/tools/conductor.*`、`dist/tools/config.*`、`docs/config.md`、`docs/agent-map.md`、`docs/tickets/E701.md`、`test/e443b-window.test.mjs`、`test/e466-rotation.test.mjs`、`test/e466-window-state.test.mjs`、`test/e468-close-window.test.mjs`、`test/e550-relaunch-after-sendback.test.mjs`、`test/e552-resume-ruled-ticket.test.mjs`、`test/e575-relaunch-accepted.test.mjs`、`test/e577-launcher-request-queue.test.mjs`、`test/e583-launcher-queue-recovery.test.mjs`、`test/e698-helpers.test.mjs`、`test/e701-launch-setting.test.mjs`、`test/fixtures/e466/harness.mjs`、`test/e718-*.test.mjs`、`specs/e718-*.md`、`.current/e718/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含 E701 以外的其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E718——啟動器與調節器開的視窗從 `launchOptions` 取得模型與 effort，並拒絕其角色不得執行的 git 操作（情境以 `docs/tickets/E718.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：在本 repo 的設定檔寫入 `launchOptions`（人類的設定）、subagent 的模型、19 條以外的規則、`content/**`。 | 無 | 1 |  |
| e721 | E721 | feat/e721-usage-report | ../agent-governance-mcp-lanes/e721 | `scripts/usage-report.mjs`、`docs/install.md`、`test/e721-*.test.mjs`、`specs/e721-*.md`、`.current/e721/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、`tools/**`、`dist/**`、`bin/**`、其他 `scripts/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E721——用量報告腳本讀 Claude Code 的 session 紀錄，加總每個視窗與 subagent 的 token（情境以 `docs/tickets/E721.md` 為準）。不做：價格、預算或警告、usage hook、`tools/usage-accounting.ts`、`tw_gate_stats`。 | 無 | 1 |  |
| e720 | E720 | feat/e720-reviewer-reading | ../agent-governance-mcp-lanes/e720 | `content/skill-ticket-reviewer.md`、`test/e481-ticket-reviewer.test.mjs`、`test/e720-*.test.mjs`、`specs/e720-*.md`、`.current/e720/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/**`、`README.md`、`CLAUDE.md`、其他 `content/**`、`tools/**`、`dist/**`、`bin/**`、`scripts/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E720——審票者只開被引用的行與判斷所需的上下文，不印整個檔案、diff 或 log（情境以 `docs/tickets/E720.md` 為準）。不做：輪數上限、審查項目的改動、`docs/agent-map.md`。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：四張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- 補充規則 §2 把整個 `content/**` 列為共享生成物。本波照核准的波次表分給兩條 lane，依檔案切開：e719 拿 `content/skill-integrator.md` 與 `content/coord-01-core-head.md`，e720 只拿 `content/skill-ticket-reviewer.md`。由它們組成的 compose golden 與 `test/context-budget.test.mjs` 只歸 e719；審票 SOP 不在任何 golden 或預算上限裡，所以 e720 不會動到。
- `dist/**` 依來源檔切開：e718 拿三個模組、e719 拿 `lane-status`；一個來源檔只產生自己的四個輸出檔。build 之後別的 `dist/` 檔有差異就停下來回報。
- `docs/agent-map.md` 本波歸 e718：沒有 lane 動到它的生成來源，只有 E718 會移動它引用的程式行。
- 列的順序是啟動順序：改動大的先開，一次三條，e720 等第一個空位。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，沒有現成 patch。qa-engineer 先依情境寫測試並寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。票面給了逐字文字的地方照抄，不改寫。
- **task 大小**：每個 task 最多 5 個檔案、300 行；較大的新腳本或測試檔分成數個 task 各自核對。每個 AC 都要有實作 task，不只 qa task。
- **e719**：golden 與七個上限是測試檔，歸 qa-engineer：用票面的逐字文字在暫存複本上產生（`node scripts/capture-constitution-golden.mjs`），列進預期紅燈清單；sr-engineer 改好文字後重跑 capture 不得改出差異。不再成立的測試由 qa-engineer 刪除，不保留。`content/skill-integrator.md` 與 `docs/lane-protocol.md` 的行數不變。第 3 b 段提到的 `launchOptions.integrator` 由 E718 實作，不必等。
- **e718**：`test/e701-launch-setting.test.mjs` 的 S1 測試刪除，`docs/tickets/E701.md` 只改 S1 的 Verification 行。架構地圖的行號在程式定稿之後才改，放在最後一個 build task。`npm run agent-map` 不得改出差異。模型名稱與 effort 不檢查是否存在。
- **e720**：`SOP_COPY` 與 SOP 要逐字相同；檔案行數不變。
- **e721**：測試自己在暫存目錄造紀錄，不讀這台機器的紀錄；對真實紀錄試跑可以，但輸出不得寫進任何 tracked 檔。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e718-e721.md, Decisions <核准該 cut 的那一列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e718`）。不必每一跳都寄進度信：監看 handoff 就看得到，只在有問題、cut、停票與收工回報時寫信。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E718.md` 的 S1–S9（Q2、Q7、Q8、Q9、Q16） | e718 | ✓（第 1 波） |
| `docs/tickets/E719.md` 的 S1–S13（Q2 的 B5 那一句、Q3、Q10–Q13、Q15） | e719 | ✓（第 1 波） |
| `docs/tickets/E720.md` 的 S1–S2（Q1、Q4） | e720 | ✓（第 1 波） |
| `docs/tickets/E721.md` 的 S1–S11（Q6） | e721 | ✓（第 1 波） |
| E719 S9 那一句指名的 `launchOptions.integrator` 真的存在 | e718 | ✓（第 1 波，同一個 PR） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、四張票的 `--cites` 指令 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟` 與結案，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

Q5、Q14、Q17 不需要情境（討論紀錄 *Tickets* 段與 Q17）。

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；全部合併後 build 確認 `dist/` 無差異、`node scripts/capture-constitution-golden.mjs` 無差異，並重啟 primary 的 MCP server（補充規則 §5）。
- e718 若停票而 e719 要合併：E719 第 3 b 段那一句會指名一個還不存在的設定鍵，討論紀錄已接受；記在收尾回報。
- 沒有拆出的接線票。各種視窗用哪個模型與 effort（`launchOptions` 的內容）是人類的設定，列進待人類決定。

## 合併順序

1. 第 1 波：`integ/e718-e721` 自當時的 `main` 開 ← `--no-ff` 依序 e719、e718、e720、e721，每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e718-e721` → `fanout.mjs handoff --closing`、結案 → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e718、e719、e720、e721：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 6272c84
- 目標分支對 origin：一致
- git status：2 項：?? docs/discussions/2026-12-26-review-followups-run-2.md；?? docs/drafts/
- worktree：primary（main ← integ/e718-e721 @ 1af07d2）
- lane-status：primary（main ← integ/e718-e721 @ 1af07d2）release-cd-v6.1.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E718–E721 四條 lane 經 `integ/e718-e721` 合進 `main`，票都是 `done`，沒有停票，沒有新發現要開票。lane merge：e719 `c6a0055e`、e718 `e8e3be8a`、e721 `deefdd13`、e720 `6aa09de0`。
- lane 紀錄在 `.current/history/2026-12/<lane>/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：e718、e720、e721 第 1 輪通過；e719 第 1 輪因信箱監看的三個測試缺口退回，第 2 輪通過。追加情境 6 個：E718 S10、E719 S14–S18。
- 沒有實測的地方：E718 的拒絕規則與變長的啟動命令沒有在真的終端機視窗試過；這台機器上 lane 的命令是 655 bytes（不帶模型與 effort），票面提到的 1,024 bytes 上限也沒有實測。下一次啟動器或調節器開窗時就會第一次用到。
- code-reviewer 的 recommended 意見（不開票）：E721——`scripts/usage-report.mjs` 依字面比對目錄，`--workspace` 給符號連結路徑時會印 no session matched 並 exit 0，說明文件沒有提醒；用預設的目前目錄不受影響。
- code-reviewer 的 optional 意見（不開票）：E721——`docs/install.md` 沒說 left out 的行數只算報告內的 session，exit 64 沒列出缺少選項值與 `--since` 晚於 `--until`，沒有測試會在把其他目錄 session 的壞行也算進去時變紅；E719——`tools/lane-status.ts` 移除了沒人用的匯出 `diffWatchState`，有扣住的 ack 時每次讀取都重讀 `to-lane.md`；E720——已移除的 qa 報告有一句過時。
- 用新的用量報告量這一波（到收尾時）：四條 lane 56.1 百萬、整合者視窗 27.8 百萬、調節器 1.3 百萬 cache-read token。整合者視窗還是用舊的監看跑的，新監看的效果要到下一次 fan-out 才量得到。
### 待人類決定
- 各種視窗用哪個模型與 effort：`launchOptions` 還沒有寫進 `.current/.config.json`，沒有設就用 Claude Code 自己的預設。調節器從 `origin/main` 讀這個鍵，所以要先合進 `main` 才生效。
- 重啟還開著的 session 的 MCP server，之後的 `tw_*` 呼叫與 prompt 才會用合併後的程式與 SOP。
- 什麼時候發版：E718–E721 還沒發版。
- 要不要開下一波：本清單沒有下一波，結案。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-26 | 人類 | 核准票檔 E718–E721、波次表（第 1 波 E718、E719、E720、E721，沒有相依）、裁決 Q1–Q17 與 *Settled while cutting* 各點 | `docs/discussions/2026-12-25-review-followups-run-1.md`（`## Approval`，spec-workshop 核准），commit `31231481` |
| 2026-12-26 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（4 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單的全 `opus`、`approval` 欄留空走 manifest tier；`content/**` 依核准的波次表按檔案分給 e719 與 e720；同一 commit 刪除已結案的 `specs/fanout-e710-e717.md` | 本整合者 session |
| 2026-12-26 | 整合者 | 派工第 1 波：清單經 PR #508 合進 `main`（merge `6272c845`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，build 無差異，四個信箱建好、監看 baseline 0）；`lane-launch.mjs` 啟動，一次三條 lane；primary 裡另一個 session 的未追蹤討論紀錄（`docs/discussions/2026-12-26-review-followups-run-2.md`）不屬於本清單，不 commit | 本整合者 session |
| 2026-12-26 | 整合者 | cut 預審：e721（T-E721-01..07，S1–S11，lane commit `23fbb90e`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e721 to-integrator#1 |
| 2026-12-26 | 整合者 | cut 預審：e718（T-E718-01..08，S1–S10，lane commit `c1d4ca82`）`close`；`check --cut` 0 out of bounds；追加情境 S10（五個比對完整命令的測試檔更新基準，都在擁有欄內）；`launchCommand` 以視窗種類決定拒絕清單，預設是較嚴的 lane；略過 architect | e718 to-integrator#1 |
| 2026-12-26 | 整合者 | cut 預審：e719（T-E719-01..08，S1–S14，lane commit `5499f770`）`close`；`check --cut` 0 out of bounds；追加情境 S14（不帶 `--lanes` 的監看在到期時把消失的 lane 列為 `gone`）；監看新訊息行的格式由 pm 訂在 spec，整合者同意；略過 architect | e719 to-integrator#1 |
| 2026-12-26 | 整合者 | cut 預審：e720（T-E720-01、T-E720-02，S1–S2，lane commit `16b4df78`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e720 to-integrator#1 |
| 2026-12-26 | 整合者 | lane 驗證：e721 @ `c74fffcf`，CI run 51832457862 綠，`fanout check` 21 檔 0 out of bounds，T-E721-01..07 的 PASS 證據相符（第 1 輪通過，全套 5407/5407），票檔只動 `status:` 與 `Verification:` 行，S9、S10 的指令 exit 0，整合者對這台機器的紀錄實跑腳本正常，沒有新發現；審查意見 1 則 recommended（`--workspace` 給符號連結路徑時印 no session matched）、3 則 optional，不開票 | e721 to-integrator#2 |
| 2026-12-26 | 整合者 | lane 驗證：e718 @ `3e824fad`，CI run 51832779948 綠，`fanout check` 43 檔 0 out of bounds，T-E718-01..08 的 PASS 證據相符（第 1 輪通過，全套 5399/5399），票檔只動 `status:`、`Verification:` 行與追加的 S10，`docs/tickets/E701.md` 只動 S1 的 Verification 行，S7–S10 的指令、`check:agent-map`、`check:no-comments` exit 0，建置出的命令實測 lane 與 conductor 各 19 條、integrator 14 條拒絕規則，沒有新發現、沒有審查意見；拒絕規則與命令長度沒有在真的視窗試過 | e718 to-integrator#2 |
| 2026-12-26 | 整合者 | lane 驗證：e719 @ `d5a0ce54`，CI run 51833237222 綠，`fanout check` 36 檔 0 out of bounds，T-E719-01..08 的 PASS 證據相符（第 1 輪因信箱監看的三個測試缺口退回，第 2 輪通過，全套 5413/5413），票檔只動 `status:`、`Verification:` 行與追加的 S14–S18，票面七段文字逐字寫入、兩個被引用的檔案行數不變，S11、S13 的指令、`check:agent-map`、`check:no-comments` exit 0，golden 重擷取無差異，沒有新發現；兩則 optional 意見不需處理 | e719 to-integrator#2 |
| 2026-12-26 | 整合者 | lane 驗證：e720 @ `c00c6b2c`，CI run 51834423543 綠，`fanout check` 14 檔 0 out of bounds，T-E720-01、T-E720-02 的 PASS 證據相符（第 1 輪通過，全套 5399/5399），票檔只動 `status:` 與 S1 的 `Verification:` 行，第 16 行與票面逐字相同、檔案維持 47 行，S2 的指令 exit 0，沒有新發現；一則 optional 意見不需處理 | e720 to-integrator#2 |
| 2026-12-26 | 整合者 | 合併第 1 波：e719 `c6a0055e`、e718 `e8e3be8a`、e721 `deefdd13`、e720 `6aa09de0`，沒有衝突，每次 merge-invariants PASS；e721 先於 e720 合併（e720 的 CI 還在跑，兩條沒有共用檔案）；合併後 build 與 golden 無差異，audit、`check:agent-map`、`check:no-comments`、`--cites`、`check:bookkeeping` exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-26 | 整合者 | 收尾第 1 波：整合層 CI run 51835122778 綠（`6aa09de0`）；四條 lane 依序 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：e718 8 task／hop 4、e719 8 task／hop 7／退回 1 次、e720 2 task／hop 4、e721 7 task／hop 4，都在上限內；清單結案 | 本整合者 session |
