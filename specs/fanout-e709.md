# Fan-out: E709（短流程的票也有波次表，核准一次就能執行）
base: f923b5d7    integration branch: integ/e709
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-25。一波：E709 經 `integ/e709` 合進 `main`，票是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-25-short-form-waves.md」，2026-12-25）。票面以 `docs/tickets/E709.md` 與該討論紀錄的 Q1–Q5 為準、不重開。一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-25）

- `main` = `origin/main` = `83bce541`（PR #493，CI run 51718913002 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` branch，本機沒有 `integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e708.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目還有發版時間、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。短流程沒有波次表的缺口就是本票。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`，`check-tickets` 6 個情境 0 問題；相依的 E705、E706 都是 `done` 且已在 `main`；允許路徑對不到已追蹤檔案的，只有要新建的 `test/e709-*.test.mjs`。
- 票的行號以 `b4350e38` 為準；`main` 之後只多了 PR #493 的四份文件，票要改的檔案中只有 `docs/agent-map.md` 多了 *Rulings index* 的一行。

### 讀者測試

- 整合者在 `83bce541` 的暫存複本上套用票面 1–6 點的措辭（不含第 6 點的 README 圖與第 7 點的架構地圖），跑讀到這些檔案的 217 個測試檔：2643 個測試，14 個失敗。
- 8 個由本票的措辭造成。7 個在允許路徑內：`test/e423-spec-workshop.test.mjs` 的 AC6、AC9，`test/e480-spec-workshop-sourcing.test.mjs` 的 S3 與兩個 E480 測試，`test/e481-ticket-reviewer.test.mjs` 的 S6，`test/context-budget.test.mjs` 的 AC21。第 8 個是 `test/e516-spec-workshop-git-grant.test.mjs` 的 S5，它只是重跑 `test/context-budget.test.mjs`，上限調好就會過，不用改。
- 6 個與本票無關：`test/e178a-integrator-role.test.mjs` 的 AC16、`test/e522-check-doc-reads.test.mjs` 的 S1、S2、S3、S6、`test/release-staging.test.mjs` 的 Partition。它們在沒改過的暫存複本上一樣失敗，在 checkout 裡全部通過。
- S5、S6 的指令在 `83bce541` 上各跑一次，都是 exit 1（還沒做）。
- 共用生成物（補充規則 §2）：`content/skill-spec-workshop.md`、`test/context-budget.test.mjs`、`docs/agent-map.md` 都歸 e709；同一波沒有別的 lane。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e709 | E709 | feat/e709-short-form-waves | ../agent-governance-mcp-lanes/e709 | `content/skill-spec-workshop.md`、`docs/ticket-format.md`、`docs/agent-map.md`、`README.md`、`test/context-budget.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e480-spec-workshop-sourcing.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e709-*.test.mjs`、`specs/e709-*.md`、`.current/e709/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、compose golden、`templates/**`、`tools/**`、`dist/**` | 做：E709——短流程的票也寫波次表，和票一起核准一次；幾份紀錄裡已核准的票要一起執行時寫一份新紀錄排波次；短流程的票用同樣的方式開始；票格式、README、架構地圖跟著改（情境以 `docs/tickets/E709.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：`fanout.mjs`、`conductor.mjs`、整合者 SOP 的任何改動，`precheck` 對沒有波次表的紀錄提出警告（Q4），改動之前核准的紀錄，擁有欄以外的檔案。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先替每個 `automated test` 情境（S1–S4）寫測試、改上面列出的釘值與大小上限，寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 改四份文件，不改 qa 的測試；code-reviewer 裁判、跑 S5、S6 的指令、寫 PASS、`tw_complete_task`。
- S2 在現在的程式上就會通過（票不改工具），qa-engineer 在報告裡寫明它不在預期紅燈清單內。
- 措辭照票面 Context 段逐字使用：它是在 `main` 的複本上試過的。大小上限由 3936 改為照該措辭量到的值（票面量到 4118），標題與訊息跟著改。
- `docs/agent-map.md`：改第 7 點的三處；票說沒有引用的行號會移動，仍以 `npm run check:agent-map` 確認。
- 每個 task 最多 5 個檔案、300 行；每個 AC 都要有實作 task，不只 qa task。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e709.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e709`）；每一跳都在信箱回報進度。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E709.md` 的 S1–S6（Q1–Q3、Q5） | e709 | ✓（第 1 波） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓（第 1 波） |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓（第 1 波） |
| 寫 `## 接手步驟` 並結案，狀態行以「已結案」開頭 | 整合者（6） | ✓（第 1 波） |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e709` 自當時的 `main` 開 ← `--no-ff` e709，merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e709 --shipped --base integ/e709` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e709：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ f923b5d
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e709 @ 6eda91c）
- lane-status：primary（main ← integ/e709 @ 6eda91c）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 1 波：E709（lane merge `40223c48`）經 `integ/e709` 合進 `main`，`done`。清單只有這一張票，沒有停票，沒有新發現要開票。
- lane 紀錄在 `.current/history/2026-12/e709/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 前幾份清單帶過來的缺口（走短流程的票沒有波次表）由本票補上。
- code-reviewer 的 optional 意見（不開票）：人類拒絕短流程的票時，角色只刪票檔，紀錄裡的波次表還留著、指到不存在的票，`fanout.mjs waves` 會拒絕這種紀錄；`README.md` 改到的那一行比前後的行長；`docs/agent-map.md` 說 `teamwork` 是短流程的替代走法，沒寫帶 `Merge:` 行的票是例外，它引用的段落有寫。
- 沒有測試逐字比對另外三段 SOP 措辭（幾份紀錄一起執行、開始的方式、波次表以外的相依）；code-reviewer 用腳本比對過一次，相同。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版，含 E703–E709。本清單沒有待人工驗收的票，不會擋發版。
- 要不要開下一波：本清單沒有下一波，結案。
- 重啟還開著的 session 的 MCP server：重啟之後才會送出新的 spec-workshop SOP（補充規則 §5），前一份清單的介紹也一樣。
- 這次執行沒有把任何 pull request 當成人類的回答。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-25 | 人類 | 核准票檔 E709、波次表（1 波，沒有相依）、裁決 Q1–Q5 與 *Settled while cutting* 各點；對模型與是否要看 pm 的 cut 沒有要求 | `docs/discussions/2026-12-25-short-form-waves.md`（`## Approval`，spec-workshop 核准），commit `0743f44c` |
| 2026-12-25 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e708.md` | 本整合者 session |
| 2026-12-25 | 整合者 | 派工：清單經 PR #494 合進 `main`（merge `f923b5d7`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、派工 prompt 點名的檔案都在或標明新建；完成定義每列有票；build 無差異；S5、S6 的指令仍是 exit 1；信箱 e709 建好、監看 baseline 0）；`cap` 0／10；`lane-launch.mjs` 啟動 e709 | 本檔 |
| 2026-12-25 | 整合者 | cut 預審：e709（T-E709-01..04，S1–S6，lane commit `177de6f2`）`close`；`check --cut` 0 out of bounds；六段措辭與票面逐字相同；S2 現在的工具已符合，只有測試、沒有 sr task；`test/e516-spec-workshop-git-grant.test.mjs` 的 S5 列進預期紅燈清單、不改檔案；不需要更新基準；略過 architect | e709 to-integrator#2 |
| 2026-12-25 | 整合者 | lane 驗證：e709 @ `49c8a170`，CI run 51724705122 綠，`fanout check` 22 檔 0 out of bounds，T-E709-01..04 的 PASS 證據相符（第 1 輪通過，全套 5357/5357），票檔只動 `status:`，S5、S6 的指令、`check:no-comments` exit 0，build 無差異，四份文件的改動與票面一致，沒有新發現 | e709 to-integrator#6 |
| 2026-12-25 | 整合者 | 合併第 1 波並結案：整合 branch 自 `main` @ `f923b5d7` 開，`--no-ff` 合併 e709 `40223c48`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、`check:bookkeeping`、S5、S6 的指令 exit 0；整合層 CI run 51725483759 綠；`finish --shipped` 沒有配號、沒有新發現；沒有後續波次，清單結案 | 本整合者 session |
