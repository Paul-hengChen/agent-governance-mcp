# Fan-out: E708（伺服器連線時告訴 session agc 是什麼）
base: c83b6ef4    integration branch: integ/e708
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-25。一波：E708 經 `integ/e708` 合進 `main`，票是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-24-agc-introduces-itself.md」，2026-12-25）。票面以 `docs/tickets/E708.md` 與該討論紀錄的 Q1 為準、不重開。一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-25）

- `main` = `origin/main` = `81aa8edc`（PR #490，CI run 51646319623 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` branch，本機沒有 `integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e703-e707.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目還有發版時間、短流程沒有波次表的缺口、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`，`check-tickets` 8 個情境 0 問題；相依的 E703、E706、E707 都是 `done` 且已在 `main`；允許路徑對不到已追蹤檔案的，只有要新建的 `content/server-introduction.md` 與 `test/e708-*.test.mjs`。
- 票的行號以 `e3ddd02d` 為準；E703–E707 之後都移動過，lane 以內容找位置，不照行號。

### 讀者測試

- 依據是討論紀錄 *Trial* 段：在帶著 E703–E707 的 `main` 複本上試做，全套 5322 個測試 0 失敗、1 個跳過，沒有既有測試要改。那份複本不是現在的 `81aa8edc`，整合者沒有重跑試改，也沒有追蹤中的 diff 可以重放。
- 整合者在 `81aa8edc` 上用 grep 找過點名這些檔案的測試，沒有找到比對 E708 要改的句子、又不在允許路徑內的測試。掃描整個 `content/` 的測試會讀到新檔，跑全套時確認。
- S8 的指令在 `81aa8edc` 上跑一次，exit 1（還沒做）。
- 共用生成物（補充規則 §2）：`docs/agent-map.md` 與 `content/server-introduction.md` 都歸 e708；同一波沒有別的 lane。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e708 | E708 | feat/e708-server-introduction | ../agent-governance-mcp-lanes/e708 | `index.ts`、`prompts/build.ts`、`content/server-introduction.md`、`dist/index.*`、`dist/prompts/build.*`、`README.md`、`CLAUDE.md`、`docs/install.md`、`docs/config.md`、`docs/architecture.md`、`docs/agent-map.md`、`test/e708-*.test.mjs`、`specs/e708-*.md`、`.current/e708/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、compose golden、`templates/**`、`transport/**`、`tools/**` | 做：E708——伺服器以 stdio 連上有 `.current/` 的工作區時，在 `initialize` 的回答送出一段短介紹；工作區可以換掉或關掉它；六份文件跟著改（情境以 `docs/tickets/E708.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：HTTP 的介紹、各客戶端或各語言的版本、沒有 `CLAUDE_PROJECT_DIR` 又從工作區外啟動的客戶端、`agc init` 寫的區塊、擁有欄以外的檔案。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先替每個 `automated test` 情境（S1–S7）寫測試，寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑 S8 的指令、寫 PASS、`tw_complete_task`。
- 介紹的文字照票面 Context 段逐字使用：它是用三個模型試過的措辭。
- 票面說工作分成兩個 task：文字、送出它的程式碼與 `docs/config.md` 那一行；其餘五份文件。每個 task 最多 5 個檔案、300 行；每個 AC 都要有實作 task，不只 qa task。
- `docs/agent-map.md` 的引用行號：改正自己移動的每一條（`index.ts`、`prompts/build.ts`、`CLAUDE.md`、`docs/config.md` 等），不只是 S8 指令抽查的那幾條。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e708.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e708`）；每一跳都在信箱回報進度。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E708.md` 的 S1–S8（Q1） | e708 | ✓（第 1 波） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓（第 1 波） |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓（第 1 波） |
| 寫 `## 接手步驟` 並結案，狀態行以「已結案」開頭 | 整合者（6） | ✓（第 1 波） |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5），之後連上的 session 才拿得到介紹。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e708` 自當時的 `main` 開 ← `--no-ff` e708，merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e708 --shipped --base integ/e708` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e708：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ c83b6ef
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e708 @ 41e7413）
- lane-status：primary（main ← integ/e708 @ 41e7413）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 1 波：E708（lane merge `c6062d5d`）經 `integ/e708` 合進 `main`，`done`。清單只有這一張票，沒有停票，沒有新發現要開票。
- lane 紀錄在 `.current/history/2026-12/e708/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 追加的情境：S9（啟動前工作目錄已被刪除）、S10（安裝目錄缺介紹檔時不送出錯誤文字）。
- code-reviewer 的 optional 意見（不開票）：`README.md` 沒有寫明介紹只經 stdio 送出，它連過去的 `docs/config.md` 有寫；工作區的 `.current/server-introduction.md` 若是斷掉的 symlink，會被當成不存在，送出內建文字而 stderr 沒有訊息；缺選用套件 `better-sqlite3` 時，S3 的測試會失敗而不是跳過。
- 沒有測試比對 `content/server-introduction.md` 與票面的文字；code-reviewer 逐 byte 比對過一次，相同。
- 介紹只在 Claude Code 上試過（討論紀錄 *Trial*）；其他客戶端會不會把 `instructions` 放進 system prompt，沒有查。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版，含 E703–E708。本清單沒有待人工驗收的票，不會擋發版。
- 要不要開下一波：本清單沒有下一波，結案。
- 要不要補短流程的缺口（前幾份清單帶過來）：走短流程的票沒有波次表，所以每次 fan-out 都要人類另外核准清單。要補就另外開票。
- 重啟還開著的 session 的 MCP server：重啟之後連上的 session 才拿得到介紹（補充規則 §5）。
- 這次執行沒有把任何 pull request 當成人類的回答。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-24 | 人類 | 核准 Q1、票檔 E708、波次表（1 波，在 E703–E707 合併之後）與 *Settled while cutting* 各點 | `docs/discussions/2026-12-24-agc-introduces-itself.md`（`## Approval`，spec-workshop 核准），commit `84822254` |
| 2026-12-25 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e703-e707.md` | 本整合者 session |
| 2026-12-25 | 整合者 | 派工：清單經 PR #491 合進 `main`（merge `c83b6ef4`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、派工 prompt 點名的檔案都在或標明新建；完成定義每列有票；build 無差異；S8 的指令仍是 exit 1；信箱 e708 建好、監看 baseline 0）；`cap` 0／10；`lane-launch.mjs` 啟動 e708 | 本檔 |
| 2026-12-25 | 整合者 | cut 預審：e708（T-E708-01..03，S1–S10，lane commit `967dbbee`）`close`；`check --cut` 0 out of bounds；追加情境 S9（啟動前工作目錄已被刪除）、S10（安裝目錄缺介紹檔時不送出錯誤文字）；`docs/agent-map.md` 要改正的引用清單與整合者查到的一致；不需要更新基準；略過 architect | e708 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e708 @ `ea5f10ed`，CI run 51655195037 綠，`fanout check` 29 檔 0 out of bounds，T-E708-01..03 的 PASS 證據相符（第 1 輪通過，全套 5353/5353），票檔只動 `status:`、`Verification:` 行與 `## Added during build`，S8 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，實測有 `.current/` 的工作區收到介紹、空目錄沒有，沒有新發現 | e708 to-integrator#6 |
| 2026-12-25 | 整合者 | 合併第 1 波並結案：整合 branch 自 `main` @ `c83b6ef4` 開，`--no-ff` 合併 e708 `c6062d5d`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、`check:bookkeeping`、S8 的指令 exit 0；整合層 CI run 51656097845 綠；`finish --shipped` 沒有配號、沒有新發現；沒有後續波次，清單結案 | 本整合者 session |
