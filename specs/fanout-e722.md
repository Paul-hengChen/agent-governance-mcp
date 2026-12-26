# Fan-out: E722（專案審查後續第 2 批：lane 的每次請求帶得更少——工具說明、專案檔、視窗設定）
base: 2b127363    integration branch: integ/e722
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-26。一波、一條 lane：E722 經 `integ/e722` 合進 `main`，票是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-26-review-followups-run-2.md」，2026-12-26）。票面以 `docs/tickets/E722.md` 與該討論紀錄的 Q1–Q18 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-26）

- `main` = `origin/main` = `f603cf73`（PR #512），該 sha 的 CI run 51907495899 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` 或 `integ/*` 的本機 branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.1.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`、`launchOptions` = lane `sonnet`／`high`、integrator `opus`／`high`、conductor `sonnet`／`high`，各帶三個 `settings` 鍵；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- `launchOptions` 的 `settings` 要等 E722 合併才生效：目前的程式只讀 model 與 effort，本波的視窗照舊帶著帳號的連接器與技能。
- 已結案清單：`specs/fanout-e718-e721.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除。它的待人類決定項目：`launchOptions` 已由人類核准寫入（PR #512）；重啟還開著的 session 的 MCP server 與什麼時候發版，帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`，`check-tickets` 1 檔 17 個情境 0 問題；允許路徑對不到已追蹤檔案的，只有要新建的 `test/e722-*.test.mjs`。
- 票的行號以 `1130a1d3` 為準；到 `f603cf73` 只多了 PR #512 的紀錄、票檔、patch、`docs/backlog.md` 一列、`docs/agent-map.md` 的裁決索引與 `.current/.config.json`，沒有動到程式、測試或票引用的行。
- 兩份 patch 在 `f603cf73` 上 `git apply --check` 都通過；它們動到的 16 個檔都在票的允許路徑內。
- `f603cf73` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *The changes as tried* 與 *Ready patches*：兩份 patch 套用並建置後，全套 5434 個測試全過；既有測試只有 `test/e617-hook-install-root.test.mjs` 要改，在票的允許路徑內。`test/` 裡比對 `tw_update_state` 說明文字的六個測試（五個檔）不必改，patch 逐字保留那些句子。整合者沒有重跑全套。
- 票的指令情境在 `f603cf73` 上各跑一次：S4、S5、S8、S14、S17 是 exit 1（還沒做）；S15 是 exit 0（改動前後都要成立）。
- 引用：架構地圖引用 `CLAUDE.md` 3 處、`tools/config.ts` 5 處，會因本票移動，由 patch 一起更新；它對 `tools/lane-launch.ts`、`tools/registry.ts`、`docs/config.md` 的引用不得移動（S15）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e722 | E722 | feat/e722-lighter-requests | ../agent-governance-mcp-lanes/e722 | `tools/registry.ts`、`tools/config.ts`、`tools/lane-launch.ts`、`dist/tools/registry.*`、`dist/tools/config.*`、`dist/tools/lane-launch.*`、`bin/agent-governance-context.mjs`、`templates/agent-adapters/claude.md`、`templates/agent-adapters/codex.md`、`templates/agent-adapters/antigravity.md`、`CLAUDE.md`、`AGENTS.md`、`.antigravityrules`、`docs/architecture.md`、`docs/config.md`、`docs/agent-map.md`、`test/e617-hook-install-root.test.mjs`、`test/e722-*.test.mjs`、`docs/discussions/2026-12-26-review-followups-run-2/**`、`specs/e722-*.md`、`.current/e722/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/` 的其他檔案（含討論紀錄本身）、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、其他 `bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、其他 `templates/**` | 做：E722——套用兩份現成 patch：`tw_update_state` 的欄位說明變短、`CLAUDE.md` 的 `## Layout` 改列目錄、`launchOptions` 每種視窗可帶四個 `settings` 鍵、浮水印規則從有角色開始、hook 的模型提示不帶 tier（情境以 `docs/tickets/E722.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：其他工具的說明、`CLAUDE.md` 的其他段落、第五個設定鍵、本 repo 的 `launchOptions` 內容。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- `docs/agent-map.md` 歸本 lane：它動到生成來源 `tools/registry.ts`，也會移動地圖引用的行。
- `dist/**` 只有三個模組的輸出；build 之後別的 `dist/` 檔有差異就停下來回報。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，有現成 patch。qa-engineer 從 repo 根目錄套用 `docs/discussions/2026-12-26-review-followups-run-2/E722-tests.diff`，不讀另一份；sr-engineer 套用同一個目錄的 `E722.diff`，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。套用指令是 `patch --no-backup-if-mismatch -p1 < <file>`。spec 只點名這兩個檔，不抄內容。改動 patch 的文字要有審查查得到的理由。
- **task 大小**：每個 task 最多 5 個檔案、300 行，由 cut 分成數個 task 各自核對與 commit；每份 patch 只套用一次，在該角色的第一個 task。每個 AC 都要有實作 task，不只 qa task。
- **預期紅燈**：只套用測試 patch 時有九個測試紅（S1、S3、S6、S7、S9、S11、S12、S13 的八個新測試，加上 `test/e617-hook-install-root.test.mjs` 的那一個），全部列進 `qa_reports/expected-red_<feature>.txt`；S2 與 S10 的測試改動前後都綠。
- **patch 目錄**：sr-engineer 在最後一個 build commit、送審之前刪掉 `docs/discussions/2026-12-26-review-followups-run-2/` 整個目錄（S17）；討論紀錄本身不動。
- build 之後跑 `npm run agent-map` 不得改出差異；S15 的 `--cites` 在 commit 之後跑。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e722.md, Decisions <核准該 cut 的那一列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e722`）。不必每一跳都寄進度信：只在有問題、cut、停票與收工回報時寫信。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e722`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E722.md` 的 S1–S4（Q5） | e722 | ✓（第 1 波） |
| S5（Q6） | e722 | ✓（第 1 波） |
| S6、S8、S16（Q9、Q17） | e722 | ✓（第 1 波） |
| S7（Q11） | e722 | ✓（第 1 波） |
| S9–S14（Q15） | e722 | ✓（第 1 波） |
| S15、S17（地圖引用、patch 目錄刪除） | e722 | ✓（第 1 波） |
| pm 的 pin 改為 `sonnet`（Q1） | 本清單的 Dispatch pins | ✓ |
| 本 repo 三種視窗的 `settings` 真的進到視窗（Q12、Q18） | 設定已在 `main`（PR #512），程式由 e722 | ✓（下一次啟動器或調節器開窗時第一次用到） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟` 與結案，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

Q2、Q3、Q4、Q7、Q10、Q13、Q14 不採納，不需要情境；Q8 的第一步已做完；Q16 是切票方式。

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；build 確認 `dist/` 無差異、`npm run agent-map` 無差異，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。Q1 要從本清單開始量的三件事（pm 的 cut 一次就 `close` 的比例、pm 追加的情境數、pm 佔 lane token 的比例），收尾時用 `scripts/usage-report.mjs` 與 Decisions 的預審列寫進接手步驟；討論在 issue #509。

## 合併順序

1. 第 1 波：`integ/e722` 自當時的 `main` 開 ← `--no-ff` e722，merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e722 --shipped --base integ/e722` → `fanout.mjs handoff --closing`、結案 → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e722：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 2b12736
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e722 @ 7a219ae）
- lane-status：primary（main ← integ/e722 @ 7a219ae）release-cd-v6.1.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E722 一條 lane 經 `integ/e722` 合進 `main`，票是 `done`，沒有停票，沒有新發現要開票。lane merge：e722 `e9664384`。
- lane 紀錄在 `.current/history/2026-12/e722/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。兩份 patch 已照 S17 刪除，留在加入討論紀錄的 commit `1d396425`。
- 審查：第 1 輪因視窗設定的兩個測試缺口退回（實作沒有缺陷），第 2 輪通過。追加情境 1 個：S18（設定鍵名 64 字元的上限）。
- 沒有實測的地方：三種視窗的 `settings` 還沒有在真的視窗用過，本波的視窗是用合併前的程式開的；下一次啟動器或調節器開窗時第一次用到。`docs/config.md` 裡 Claude Code 自身行為的敘述來自討論紀錄的試跑，code-reviewer 沒有另行查證。
- code-reviewer 的 optional 意見（不開票）：`test/e722-launch-settings.test.mjs` 的 S11 測試只讀含 `launchOptions` 的 stderr 行；S18 對同一個分支比對整個 stderr。
- Q1 要量的三件事（issue #509，pm 第一次用 `sonnet`）：cut 第一次預審就 `close`；pm 追加情境 0 個（S18 是審查後由測試作者追加）；pm 用 1.7 百萬 cache-read token，佔 lane 22.9 百萬的 7.4%。只有一條 lane，而且票附現成 patch。
- 用量（`scripts/usage-report.mjs`，lane 收工時）：lane 22.9 百萬、整合者視窗 5.7 百萬、調節器 1.1 百萬 cache-read token。
### 待人類決定
- 重啟還開著的 session 的 MCP server，之後的 `tw_*` 呼叫與 prompt 才會用合併後的程式與較短的欄位說明。
- 什麼時候發版：E718–E722 還沒發版。
- 要不要開下一波：本清單沒有下一波，結案。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-26 | 人類 | 核准票檔 E722、波次表（第 1 波 E722，沒有相依）與其下的 dispatch pins（pm 改 `sonnet`）、裁決 Q1–Q18 與 *Open questions* 列出的各點 | `docs/discussions/2026-12-26-review-followups-run-2.md`（`## Approval`，spec-workshop 核准），commit `1d396425` |
| 2026-12-26 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 照核准的波次表（pm=`sonnet`，其餘 `opus`），`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e718-e721.md` | 本整合者 session |
| 2026-12-26 | 整合者 | 派工第 1 波：清單經 PR #513 合進 `main`（merge `2b127363`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，build 無差異，信箱建好、監看 baseline 0）；`lane-launch.mjs` 啟動，一條 lane | 本整合者 session |
| 2026-12-26 | 整合者 | cut 預審：e722（T-E722-01..07，S1–S17，lane commit `1b184ba9`）第一次就 `close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect；T-E722-07 的刪除行數超過 300 行是 S17 要求刪的 patch 檔 | e722 to-integrator#1 |
| 2026-12-26 | 整合者 | lane 驗證：e722 @ `fc43417a`，CI run 51913099447 綠，`fanout check` 42 檔 0 out of bounds，T-E722-01..07 的 PASS 證據相符（第 1 輪因視窗設定的兩個測試缺口退回，第 2 輪通過，全套 5435/5435），票檔只動 `status:` 行與追加的 S18，build 與 `npm run agent-map` 無差異，S4、S5、S8、S14、S15、S17 的指令、audit、`check:agent-map`、`check:no-comments` exit 0，`E722.diff` 可以從 lane 的樹完整反向套用（文字沒有改動），沒有新發現；一則 optional 意見不開票 | e722 to-integrator#2 |
| 2026-12-26 | 整合者 | 合併第 1 波：e722 `e9664384`，沒有衝突，merge-invariants PASS；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping` 與票的六個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-26 | 整合者 | 收尾第 1 波：整合層 CI run 51913635645 綠（`e9664384`）；e722 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：e722 7 task／hop 7／退回 1 次，在上限內；清單結案 | 本整合者 session |
