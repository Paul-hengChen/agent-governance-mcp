# Fan-out: E701（調節器與啟動器開的視窗拒絕要人按 Yes / No 的指令，不再等人）
base: 1a2aad74    integration branch: integ/e701
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-24。只有一波：E701 經 `integ/e701` 合進 `main`，票 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-23-deny-permission-prompts.md」，2026-12-24）。票面以 `docs/tickets/E701.md` 與 `docs/discussions/2026-12-23-deny-permission-prompts.md` 的 Q25 為準、不重開。一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-24）

- `main` = `origin/main` = `a28a5ece`（PR #476，CI 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- 核准前 PR #477（E702 的票）合進 `main`（`118f72ed`），只動了 `docs/agent-map.md`（多兩行）、`docs/backlog.md`、討論紀錄與票檔；E701 的核對不受影響，lane 自清單合併後的 `main` 開。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e694-e700.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目只剩發版時間與重啟 MCP server（無人值守模式已由 PR #476 開啟），帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、`check-tickets` 3 個情境 0 問題；相依的 E698、E700 都 `done` 且已在 `main`；允許路徑除了要新建的 `test/e701-*.test.mjs`，在 `a28a5ece` 都對得到已追蹤的檔案。
- 討論紀錄走 spec-workshop 的短流程，沒有波次表，所以 `fanout.mjs waves` 不能用（`WAVE_TABLE_ABSENT`），Stage 2 照規則停下等人類核准本清單。
- 票的行號以 `92278e3d` 為準，之後 E697–E700 改過 `tools/lane-launch.ts`、`tools/conductor.ts`、`docs/config.md`、`docs/agent-map.md` 與 `test/fixtures/e466/harness.mjs`：`launchCommand` 現在在 `tools/lane-launch.ts:681`，呼叫它的是 `tools/lane-launch.ts:1193`、`tools/conductor.ts:509`、`:746`，仍然只有這三處。

### 讀者測試

- 整合者在丟棄式複本上重跑票面的試改（`launchCommand` 加上 `--settings`，測試不改）：讀啟動器或調節器的 74 個測試檔裡，變紅的只有 `test/e443b-window.test.mjs`、`test/e468-close-window.test.mjs` S2、`test/e515-handover.test.mjs` S1（經 `test/fixtures/e466/harness.mjs` 的 `conductorCommand`），都由票的允許路徑修得好，與票面相符。`test/e178a-integrator-role.test.mjs` AC16 在複本裡沒有這項改動也紅、在 primary 是綠的，是複本環境造成的。沒有跑全套。
- `docs/config.md` 與 `docs/agent-map.md`：沒有測試比對啟動器那一節的原文；索引由 `check:agent-map` 檢查。
- 共用生成物（補充規則 §2）：`docs/agent-map.md` 歸 e701；`content/**`、compose golden、`test/context-budget.test.mjs` 不動。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e701 | E701 | feat/e701-deny-permission-prompts | ../agent-governance-mcp-lanes/e701 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`docs/config.md`、`docs/agent-map.md`、`test/e443b-window.test.mjs`、`test/e468-close-window.test.mjs`、`test/fixtures/e466/harness.mjs`、`test/e701-*.test.mjs`、`specs/e701-*.md`、`.current/e701/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`content/**`、compose golden、`test/context-budget.test.mjs` | 做：E701——`launchCommand` 一律加上只含 `permissions.denyInsteadOfPrompting` 的 `--settings`，並寫進 `docs/config.md` 與地圖的裁決索引（情境以 `docs/tickets/E701.md` 為準）。不做：關掉它的設定鍵、使用者自己的 settings 檔、`tools/conductor.ts`、擁有欄以外的檔案。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/e701-*.md`、`.current/e701/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫 S1、S2 的測試，並更新三處寫死指令的測試（`test/e443b-window.test.mjs`、`test/e468-close-window.test.mjs`、`test/fixtures/e466/harness.mjs`），寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 實作與寫文件，不改 qa 的測試；code-reviewer 裁判、跑 S3 的指令、寫 PASS、`tw_complete_task`。
- 測試標題不改（done 票 E468、E515 點名其中幾個）。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e701.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e701`）；每一跳都在信箱回報進度。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 最多 5 個檔案、300 行。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e701`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E701.md` 的 S1–S3 | e701 | ✓ |
| Q25：啟動器開的 lane、調節器開的整合者與新調節器都帶這個設定 | e701（三處都呼叫 `launchCommand`） | ✓ |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 結案寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`、`npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。本次執行開的視窗用的是合併前的啟動器，還不帶這個設定；合併後新開的視窗才有。

## 合併順序

1. `integ/e701` 自當時的 `main` 開 ← `--no-ff` e701 → merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e701 --shipped --base integ/e701` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e701：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 1a2aad7
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e701 @ 934780f）
- lane-status：primary（main ← integ/e701 @ 934780f）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 1 波：E701 經 `integ/e701` 合進 `main`（lane merge `4248e50b`），`done`。本清單只有這一張票，沒有停票，沒有新發現要開票。lane 紀錄在 `.current/history/2026-12/e701/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 合併後新開的視窗才帶 `permissions.denyInsteadOfPrompting`；本次執行開的視窗，以及開著的調節器，都是用舊指令開的。
- 沒有用新指令開過真的 Claude Code 視窗：測試用假的視窗 driver 與替身 `claude`，拒絕的行為依據票面記錄的 2.1.357 試驗。下一次由調節器或啟動器開的視窗就是第一次實跑。
- code-reviewer 的 optional 意見（不開票）：`test/e468-close-window.test.mjs:126` 的斷言訊息仍寫「launchCommand unchanged」。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版。本清單沒有待人工驗收的票，不會擋發版。
- 要不要開下一波：本清單沒有下一波；E702 已核准、還沒有 fan-out 清單。
- 要不要補短流程的缺口：走短流程的票沒有波次表，所以每次 fan-out 都要人類另外核准清單。要補就另外開票。
- 重啟還開著的 session 的 MCP server，下一次 `tw_*` 呼叫才會跑合併後的程式（補充規則 §5）。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-23 | 人類 | 裁定 Q25 與票檔 E701，在 E694–E700 之後做（沒有波次表；本清單另外核准） | `docs/discussions/2026-12-23-deny-permission-prompts.md`（`## Approval`，spec-workshop 核准），commit `f1d53080` |
| 2026-12-24 | 人類 | 裁決 清單核准：問題「核准 specs/fanout-e701.md（E701，一條 lane、一波，Dispatch pins 全部 opus，approval 欄留空走 manifest tier）並派工嗎」：核准，派工，不用另看 cut | reply #1 |
| 2026-12-24 | 整合者 | Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e694-e700.md` | 本整合者 session |
| 2026-12-24 | 整合者 | 派工：清單經 PR #478 合進 `main`（merge `1a2aad74`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、`docs/lane-protocol.md`、補充規則與派工 prompt 點名的腳本在該 sha 都在；完成定義每列有票；build 無差異；信箱 e701 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-24 | 整合者 | cut 預審：e701（T-E701-01..04，S1–S4，lane commit `e75cf25c`）`close`；`check --cut` 0 out of bounds，追加的 S4 只用指令檢查票面 Context 已寫的三個基準更新檔，S1–S3 沒有改動；略過 architect | e701 to-integrator#1 |
| 2026-12-24 | 整合者 | lane 驗證：e701 @ `96dc3611`，CI run 51506467558 綠，`fanout check` 22 檔 0 out of bounds，T-E701-01..04 的 PASS 證據相符（第 1 輪通過），build 無差異，S3 的指令與相關的 39 個測試在分支上重跑都通過，沒有新發現；`lane-status` 印的 EVIDENCE MISMATCH 是證據檔 `covers:` 行後面接了說明文字，四個 id 都有證據 | e701 to-integrator#4 |
| 2026-12-24 | 整合者 | 合併第 1 波：整合 branch 自 `main` @ `1a2aad74` 開，`--no-ff` 合併 e701 `4248e50b`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets` exit 0；整合層 CI run 51507422803 綠；`finish --shipped` 沒有配號、沒有新發現 | 本整合者 session |
