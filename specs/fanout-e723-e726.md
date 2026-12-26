# Fan-out: E723–E726（程式可以啟動已核准的執行，調節器的通知寫進事件檔）
base: a5c55fa7    integration branch: integ/e723-e726
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-27。第 1 波（E723、E724、E725）與第 2 波（E726）都已完成，四張票都是 `done`，還沒發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-27-start-command-and-conductor-events.md」，2026-12-27）。票面以 `docs/tickets/E723.md`–`E726.md` 與該討論紀錄的 B1–B12、Q1–Q16、*Settled while cutting* 1–39 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-27）

- `main` = `origin/main` = `24cda757`（PR #518），該 sha 的 CI run 51992348408 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` 或 `integ/*` 的本機 branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.2.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`、`launchOptions` = lane `sonnet`／`high`、integrator `opus`／`high`、conductor `sonnet`／`high`，各帶三個 `settings` 鍵；沒有 `knowledge`、`laneLaunchLimit`（一次三條 lane）、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e722.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。它的待人類決定項目：E718–E722 已在 v6.2.0 發版；重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：四張的 `status` 都是 `not started`、`needs device or person` 都是 `no`，`check-tickets` 4 檔 43 個情境 0 問題；允許路徑對不到已追蹤檔案的，只有要新建的 `tools/conductor-events.ts`（與它的 `dist/` 輸出）、`docs/bridge-contract.md` 與各票的 `test/e<票號>-*.test.mjs`。
- 票的行號以 `06eb4875` 為準；到 `24cda757` 只多了 PR #518 的紀錄、四個票檔、`docs/backlog.md` 四列與 `docs/agent-map.md` 的裁決索引 12 行，沒有動到程式、測試或票引用的行。
- 票要用的函式都已經匯出（`startSession`、`closeWindow`、`launchCommand`、`laneStoppedTickets`、`isManifestClosed`、`parseWaveTable`），E726 不必改 `tools/lane-launch.ts` 或 `tools/fanout-*.ts`；`list` 印的每一行都經過調節器傳入的 `out`，E723 不必改 `tools/unattended.ts`。
- `24cda757` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial* 最後一段：整個改動面套在 `06eb4875` 的複本上跑過全套（5435 個測試）。因改動而紅的五個測試檔都只透過 `test/fixtures/e466/harness.mjs` 的用法行，那個檔在 E726 的允許路徑內；另外四個只因複本不是 git repo 而紅。整合者沒有重跑全套。
- 整合者在 `24cda757` 上另外搜尋：`test/e428-tracker-mirror.test.mjs` 有票檔格式那一句的舊文字，但它比對的是測試自己的常數，不讀 `docs/ticket-format.md`，E723 改那一句不會讓它紅；`content/skill-integrator.md` 的提問那一條只有 `test/e474-question-relay.test.mjs` 與 `test/e700-sop.test.mjs` 讀，E725 不動那一條；compose golden 沒有整合者的 SOP。
- 票的指令情境在 `24cda757` 上各跑一次：E723 S12–S15、E724 S4、E725 S2、E726 S13–S16 是 exit 1（還沒做）；只比對引用行號的 E724 S5、E725 S3 是 exit 0（改動前後都要成立）。
- 引用：架構地圖引用 `bin/agc-init.mjs` 25 處、`content/skill-integrator.md` 29 處、`docs/install.md` 2 處、`docs/unattended-mode.md` 1 處，E724 與 E725 都不得讓這些行移動；`tools/conductor.ts` 3 處、`tools/config.ts` 5 處、`docs/ticket-format.md` 3 處由 E723（第 2 波由 E726）一起更新。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e723 | E723 | feat/e723-conductor-events | ../agent-governance-mcp-lanes/e723 | `tools/config.ts`、`tools/conductor.ts`、`tools/conductor-events.ts`、`dist/tools/config.*`、`dist/tools/conductor.*`、`dist/tools/conductor-events.*`、`docs/config.md`、`docs/bridge-contract.md`、`docs/ticket-format.md`、`docs/architecture.md`、`docs/agent-map.md`、`README.md`、`test/e723-*.test.mjs`、`specs/e723-*.md`、`.current/e723/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`CLAUDE.md`、`content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E723——`conductorEvents` 為 `true` 時，調節器腳本把每則通知寫成事件檔的一行；新文件 `docs/bridge-contract.md` 的事件檔部分（情境以 `docs/tickets/E723.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：啟動指令（E726）、整合者的規則文字（E725）、`content/skill-conductor.md`、在本 repo 打開 `conductorEvents`。 | 無 | 1 |  |
| e724 | E724 | feat/e724-agc-conductor | ../agent-governance-mcp-lanes/e724 | `bin/agc-init.mjs`、`docs/install.md`、`test/e724-*.test.mjs`、`specs/e724-*.md`、`.current/e724/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/agent-map.md`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、`tools/**`、`scripts/**`、`dist/**`、其他 `bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E724——`agc conductor` 把後面的參數原樣交給調節器腳本（情境以 `docs/tickets/E724.md` 為準）。`bin/agc-init.mjs` 第 1–3815 行與 `docs/install.md` 第 1–389 行不得有任何改動。不做：調節器腳本的新指令（E726）、印出安裝目錄的子指令、`scripts/conductor.mjs`。 | 無 | 1 |  |
| e725 | E725 | feat/e725-integrator-stop-mail | ../agent-governance-mcp-lanes/e725 | `content/skill-integrator.md`、`docs/unattended-mode.md`、`test/e725-*.test.mjs`、`specs/e725-*.md`、`.current/e725/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/agent-map.md`、其他 `docs/**`、`README.md`、`CLAUDE.md`、其他 `content/**`、`tools/**`、`scripts/**`、`dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E725——整合者把每次停下來等人類的事寄給調節器，有計時的提問在主旨標 `question timed`（情境以 `docs/tickets/E725.md` 為準）。`content/skill-integrator.md` 第 1–278 行與 `docs/unattended-mode.md` 第 1–205 行不得有任何改動。不做：`content/skill-conductor.md`、調節器腳本（E723）、新的信件類型。 | 無 | 1 |  |
| e726 | E726 | feat/e726-conductor-start | ../agent-governance-mcp-lanes/e726 | `tools/conductor.ts`、`tools/conductor-events.ts`、`dist/tools/conductor.*`、`dist/tools/conductor-events.*`、`docs/bridge-contract.md`、`docs/config.md`、`docs/agent-map.md`、`test/fixtures/e466/harness.mjs`、`test/e726-*.test.mjs`、`specs/e726-*.md`、`.current/e726/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E726——`conductor.mjs start` 讓 agc 以外的程式啟動已核准紀錄的第一個調節器；`docs/bridge-contract.md` 的啟動部分（情境以 `docs/tickets/E726.md` 為準）。`docs/agent-map.md` 第 2 波歸本 lane。不做：呼叫這個指令的程式、`precheck`、調節器的 prompt 文字、spec-workshop 核准後的交接。 | e723, e724 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：四張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- 補充規則 §2 把整個 `content/**` 列為共享生成物：第 1 波只有 e725 動它的一個檔 `content/skill-integrator.md`，compose golden 與 `test/context-budget.test.mjs` 沒有 lane 會動到。
- `docs/agent-map.md`：第 1 波歸 e723、第 2 波歸 e726，因為它們移動地圖引用的程式行；沒有 lane 動到地圖的生成來源，`npm run agent-map` 不得改出差異。
- `tools/conductor.ts`、`tools/conductor-events.ts`、`docs/bridge-contract.md`、`docs/config.md` 由 e723 與 e726 先後擁有，兩條在不同的波次。
- `dist/**` 依來源檔切開；build 之後別的 `dist/` 檔有差異就停下來回報。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，沒有現成 patch。qa-engineer 先依情境寫測試並寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。票面給了逐字文字的地方照抄，不改寫。
- **task 大小**：每個 task 最多 5 個檔案、300 行；較大的新程式或測試檔分成數個 task 各自核對。每個 AC 都要有實作 task，不只 qa task。
- **e723**：事件檔的寫入點以票面的表為準（十四種 `type`）。架構地圖的行號在程式定稿之後才改，放在最後一個 build task；S15 的 `--cites` 在 commit 之後跑。S11 的並行測試要自己在暫存目錄造 repo，不得讀寫這台機器的 `.git/agc-conductor*`。
- **e724**：`docs/install.md` 點名的 `docs/bridge-contract.md` 由同一波的 e723 新建，本 lane 的 branch 上還沒有這個檔，只寫路徑、不建檔。S5 在 commit 之後跑。
- **e725**：新的那一條用票面的逐字文字，緊接在提問那一條之後；提問那一條一個位元組都不動。S3 在 commit 之後跑。
- **e726**：`test/fixtures/e466/harness.mjs` 是測試檔，歸 qa-engineer，新的用法行寫進預期紅燈清單。所有測試用替身視窗，不得真的開 iTerm2 視窗。票面行號以 `06eb4875` 為準，E723 合併後以當時的行為準。架構地圖的行號放在最後一個 build task。E723 已合併的介面：`openConductorEvents`、`ConductorEventLog.begin`／`.add`、`runStartedEvent`；`beginsRun`（`tools/conductor.ts`）與路徑標記函式 `pathMarker`（`tools/conductor-events.ts`）還沒有匯出，要用時由本 lane 處理。改 `docs/config.md` 的調節器段落時，說誰讀 `unattendedAfterMinutes` 的句子補上 `check`（`conductorEvents` 打開時它也讀這個鍵；e723 的審查意見）。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e723-e726.md, Decisions <核准該 cut 的那一列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e723`）。不必每一跳都寄進度信：只在有問題、cut、停票與收工回報時寫信。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E723.md` 的 S1–S16（B4–B8、B10、Q2、Q6–Q9、Q12） | e723 | ✓（第 1 波） |
| `docs/tickets/E724.md` 的 S1–S5（B12、Q11） | e724 | ✓（第 1 波） |
| `docs/tickets/E725.md` 的 S1–S3（Q7、Q9、Q12） | e725 | ✓（第 1 波） |
| `docs/tickets/E726.md` 的 S1–S19（B1–B3、B9、Q1、Q3–Q5、Q10、Q12–Q15） | e726 | 第 2 波 |
| `docs/install.md` 點名的 `docs/bridge-contract.md` 真的存在 | e723 | ✓（第 1 波，同一個 PR） |
| `question timed` 的信真的寫成帶期限的一行 | e725（主旨）與 e723（讀主旨） | ✓（第 1 波，同一個 PR） |
| `docs/bridge-contract.md` 的啟動部分與第一次啟動前的清單（Q13） | e726 | 第 2 波 |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | 每一波 |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | 每一波 |
| `## 接手步驟`；第 2 波之後結案，狀態行以「已結案」開頭 | 整合者（6） | 每一波 |

B11、Q16 不需要情境（先用哪個聊天程式；切票方式）。

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；全部合併後 build 確認 `dist/` 無差異、`npm run agent-map` 無差異，並重啟 primary 的 MCP server（補充規則 §5）。
- e723 若停票而 e724 要合併：`docs/install.md` 會點名一個還不存在的檔；e725 的主旨字在 e723 合併之前沒有作用，不會壞。記在收尾回報。
- 沒有拆出的接線票。`conductorEvents` 不在本 repo 打開（*Settled while cutting* 31），由人類決定，列進待人類決定。
- pm 用 `sonnet` 的三件事（cut 一次就 `close` 的比例、pm 追加的情境數、pm 佔 lane token 的比例，issue #509）：每波收尾用 `scripts/usage-report.mjs` 與 Decisions 的預審列寫進接手步驟。這是第一次在沒有現成 patch 的票上量。

## 合併順序

1. 第 1 波：`integ/e723-e726` 自當時的 `main` 開 ← `--no-ff` 依序 e723、e724、e725，每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e723-e726` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。
2. 第 2 波（e726）由調節器開的新整合者照 `接手` 執行，lane 自第 1 波合併後的 `main` 開，收尾步驟相同並結案。

## Dispatch pins

- e723、e724、e725、e726：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 9405564
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e723-e726 @ d673fcd）
- lane-status：primary（main ← integ/e723-e726 @ d673fcd）release-cd-v6.2.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 2 波：E726 經 `integ/e723-e726` 合併，票是 `done`，沒有停票，沒有新發現要開票。lane merge `522fc78e`；lane CI run 52016003234、整合層 CI run 52016635041 都綠。
- 第 1 波：E723、E724、E725，PR #520，lane merge e723 `27b85d1a`、e724 `15dda2f6`、e725 `e51ac807`。
- lane 紀錄在 `.current/history/2026-12/<lane>/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：e726 第 1 輪因六個已定的行為沒有測試退回（程式沒有缺陷），第 2 輪通過，全套 5476/5476。追加情境：E724 一個（S6）、E726 九個（S20–S28）。
- E724 S5 與 E725 S3 的指令在 `integ/e723-e726` 上是 exit 1：它們要求架構地圖沒有改動，而 e723 與 e726 都改了它；`--cites` exit 0，第 2 波沒有動到 `bin/`、`docs/install.md`、`content/` 與 `docs/unattended-mode.md`。
- 沒有實測的地方：`conductor.mjs start` 沒有在真的 iTerm2 視窗跑過，測試一律用替身視窗與暫存 repo；`conductorEvents` 沒有在真的執行裡打開過；`question timed` 的信還沒有出現過（這次執行沒有提問）。
- code-reviewer 對 E726 的 recommended 意見（不開票）：視窗關不掉時的第二行、等 session 期間由 `open --manifest` 記下執行、`open --record` 問不到 start 的視窗是否存在，這三種情況沒有測試（程式的行為已由裁判核對）；`osascript` 失敗時，理由那一行是整條指令，約 900 字，真正的原因在最後面。
- code-reviewer 對 E726 的 optional 意見（不開票）：同時多個 start 遇到 origin 有新 commit 時，被擋下的那個印的是 git 的 `cannot lock ref`；只有表頭的波次表會被說成每張票都 `done`；讀設定檔可能先升級舊版設定檔，讓 fast-forward 被拒；`docs/bridge-contract.md` 對「note 不見了」這個原因給的建議不適用；每個票檔跑一次 git，本 repo 約 2.2 秒。
- code-reviewer 對第 1 波的意見（不開票）：E723——`text` 以外欄位的路徑標記沒有測試；`docs/bridge-contract.md` 說可以用 pull request 回答，那只在無人值守模式才成立；`check`、`close`、`wake` 也會把舊版設定檔升級。E724——沒有測試前後帶空白的引數。E725——「until when an answer still counts」比前文寬鬆，是票面原文。`docs/config.md` 少了 `check` 的那一句已由 e726 補上。
- issue #509 要量的三件事（pm 用 `sonnet`、票沒有現成 patch，四條 lane）：四個 cut 都第一次預審就 `close`；pm 追加情境四個（E724 一個、E726 三個）；pm 用 10.1 百萬 cache-read token，佔四條 lane 98.7 百萬的 10.2%（第 2 波 4.4／43.4 百萬）。
### 待人類決定
- 什麼時候發版：E723–E726 都還沒發版；`agc conductor start` 要發版之後，用安裝版 agc 的外部程式才叫得到。
- 要不要在本 repo 打開 `conductorEvents`：票不打開它（*Settled while cutting* 31）。
- 要不要先人工試一次 `conductor.mjs start`：它還沒有開過真的視窗。整合者建議在外部程式接上之前，用一份已核准的紀錄試一次。
- 重啟還開著的 session 的 MCP server，之後的 `tw_*` 呼叫與 prompt 才會用合併後的程式與 SOP；新開的視窗不用。
- issue #509 的數字已量齊，要不要據此結案或調整 pm 的模型。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-27 | 人類 | 核准票檔 E723–E726、波次表（第 1 波 E723、E724、E725，沒有相依；第 2 波 E726，相依 E723、E724）、裁決 B1–B12 與 Q1–Q16、*Settled while cutting* 的 39 點 | `docs/discussions/2026-12-27-start-command-and-conductor-events.md`（`## Approval`，spec-workshop 核准），commit `dd9d1c9b` |
| 2026-12-27 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（4 張票），核准的 2 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單（pm=`sonnet`，依 2026-12-26 紀錄的 Q1；其餘 `opus`），`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e722.md` | 本整合者 session |
| 2026-12-27 | 整合者 | 派工第 1 波：清單經 PR #519 合進 `main`（merge `a5c55fa7`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，build 無差異，三個信箱建好、監看 baseline 0）；`lane-launch.mjs` 啟動，三條 lane 同時跑 | 本整合者 session |
| 2026-12-27 | 整合者 | cut 預審：e725（T-E725-01..03，S1–S3，lane commit `bc305f08`）第一次就 `close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e725 to-integrator#1 |
| 2026-12-27 | 整合者 | cut 預審：e724（T-E724-01..03，S1–S6，預審時尚未 commit）第一次就 `close`；`check --cut` 0 out of bounds；追加情境 S6（調節器程式載不進來時印一行並 exit 1，票的 Context 已定、S1–S5 沒有驗）；不需要更新基準；略過 architect | e724 to-integrator#1 |
| 2026-12-27 | 整合者 | cut 預審：e723（T-E723-01..12，S1–S16，lane commit `1a168920`）第一次就 `close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；要過 architect（三個程式模組、新的對外資料格式，E726 會再擴充），藍圖的 Open Questions 另作第二次預審 | e723 to-integrator#1 |
| 2026-12-27 | 整合者 | 藍圖預審：e723（lane commit `6444f059`）`close`，沒有 Open Questions；`conductorEvents` 用 `loadConfig` 讀，和票指定的 `unattendedAfterMinutes` 讀法相同，所以 `check`、`close`、`wake` 也會把舊版設定檔升到目前的 schema 版本（`docs/config.md` 已寫明的調節器行為）；事件檔用現有的 `withFileLock`，等不到鎖時走 `event not written` | e723 to-integrator#2 |
| 2026-12-27 | 整合者 | lane 驗證：e725 @ `3d07bab2`，CI run 51997446835 綠，`fanout check` 15 檔 0 out of bounds，T-E725-01..03 的 PASS 證據相符（第 1 輪通過，全套 5436/5436），票檔只動 `status:`，新的那一條與票面逐字相同、提問那一條沒有動，S2、S3 的指令 exit 0，沒有新發現；一則 optional 意見（「until when an answer still counts」比前文寬鬆，是票面原文）不開票 | e725 to-integrator#2 |
| 2026-12-27 | 整合者 | lane 驗證：e724 @ `f9548693`，CI run 51999561066 綠，`fanout check` 15 檔 0 out of bounds，T-E724-01..03 的 PASS 證據相符（第 1 輪因 S1 一個驗不出錯的測試斷言退回，第 2 輪通過，全套 5439/5439），票檔只動 `status:`、`## Decisions made during the work` 與追加的 S6，S4、S5 的指令 exit 0，沒有新發現；三則 optional 意見不開票；`docs/install.md` 點名的 `docs/bridge-contract.md` 等 e723 合併才存在 | e724 to-integrator#2 |
| 2026-12-27 | 整合者 | lane 驗證：e723 @ `b12ef8b1`，CI run 52000678754 綠，`fanout check` 45 檔 0 out of bounds，T-E723-01..12 的 PASS 證據相符（第 1 輪通過，全套 5447/5447），票檔只動 `status:`，S12–S15 的指令、`check:no-comments`、`check:md-tables` exit 0，build 與 `npm run agent-map` 無差異，沒有新發現；審查意見不開票：兩則 recommended（`text` 以外欄位的路徑標記沒有測試；`docs/config.md` 說誰讀 `unattendedAfterMinutes` 的句子少了 `check`）、兩則 optional | e723 to-integrator#3 |
| 2026-12-27 | 整合者 | 合併第 1 波：依序 e723 `27b85d1a`、e724 `15dda2f6`、e725 `e51ac807`，沒有衝突，每次 merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`--cites` exit 0；票的指令情境 exit 0，只有 E724 S5 與 E725 S3 因同一波的 e723 改了架構地圖而是 exit 1，受保護的行另外核對都沒有改動；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-27 | 整合者 | 收尾第 1 波：整合層 CI run 52001421508 綠（`e51ac807`）；三條 lane 依序 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：e723 12 task／hop 5、e724 3 task／hop 7／退回 1 次、e725 3 task／hop 4，都在上限內；第 2 波（e726）由調節器開的新整合者接手，清單不結案 | 本整合者 session |
| 2026-12-27 | 整合者 | 派工第 2 波：接手核對 `handoff --check` exit 0（0 DIFF、3 MOVED）；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（擁有檔都在 `main` 上，build 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables` exit 0，E726 S13–S16 的指令都是 exit 1（還沒做），信箱建好、監看 baseline 0）；`lane-launch.mjs` 啟動 e726，lane 自 `94055644`（第 1 波的 merge）開；第 1 波之後的補充事項寫在 e726 to-lane#1 | 本整合者 session |
| 2026-12-27 | 整合者 | cut 預審：e726（T-E726-01..14，S1–S22，lane commit `c2c85202`）第一次就 `close`；`check --cut` 0 out of bounds；追加情境三個：S20（視窗開不起來）、S21（`knowledge` 是 `local` 時讀 primary）、S22（紀錄不在目標分支、內容不同或在別的 worktree），都是票的 Context 已定、原情境沒有驗的行為；不需要更新基準；略過 architect | e726 to-integrator#1 |
| 2026-12-27 | 整合者 | lane 驗證：e726 @ `c204b0e1`，CI run 52016003234 綠，`fanout check` 39 檔 0 out of bounds，T-E726-01..14 的 PASS 證據相符（第 1 輪因六個已定的行為沒有測試退回，程式沒有缺陷；第 2 輪通過，全套 5476/5476），票檔只動 `status:` 與追加的 S20–S28（S20–S22 pm、S23–S28 qa），S13–S16 的指令、`check:no-comments`、`check:md-tables` exit 0，`npm run agent-map` 無差異，沒有新發現；審查意見不開票，列在接手步驟 | e726 to-integrator#2 |
| 2026-12-27 | 整合者 | 合併第 2 波：e726 `522fc78e`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`--cites` exit 0；整合層 CI run 52016635041 綠；票的指令情境 exit 0，只有 E724 S5 與 E725 S3 因架構地圖有改動而是 exit 1，和第 1 波相同；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-27 | 整合者 | 收尾第 2 波並結案：e726 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：14 task／hop 7／退回 1 次，在上限內；沒有後續波次，沒有等人類的票、`留給人類` 列或代理裁決，清單結案 | 本整合者 session |
