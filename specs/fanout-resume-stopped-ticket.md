
# Fan-out: 批次 lane 重新拿到 session（E550、E552，兩個波次）
base: f117e401    integration branch: integ/resume-stopped-ticket
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-08。第 1 波（E550，merge `c92a37f0`，PR #325）與第 2 波（E552，merge `ca095fd7`，經本波 PR）都合進 `main`；完成定義每一條都成立，無例外；沒有拆出的接線票、沒有新發現。不發版（是否發版由人類決定）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-08-resume-stopped-ticket.md」，2026-12-08）。票面以 `docs/tickets/E550.md`、`docs/tickets/E552.md` 與討論紀錄的裁定 Q1–Q11 為準、不重開；波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 一列，commit `60fb807a`，PR #320 merge `19f6069c`）。每個波次各一個 PR 合進 `main`，不發版。調節器下每個波次由新的整合者接手本清單開下一波。

## 派工前核對（整合者，2026-12-08）
- `main` = `origin/main` = `19f6069c`（PR #320）；`origin` 的 HEAD 指向 `main`。`git status` 乾淨。
- `git worktree list`：primary，加上不屬於任何清單的 lane e551（`feat/e551`，E551，只改 `scripts/check-bookkeeping.mjs` 與 `test/e299-check-bookkeeping.test.mjs`），和本清單的擁有欄不交集。
- primary handoff 停在 `release-cd-v5.1.0`（v5.1.0 已發版）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），即上一份清單《待人類決定》的那一項，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- E550（整合者派唯讀查證子代理，2026-12-08，在 `19f6069c`，grep 與讀原始碼，未跑測試）：票的 allowed paths 不含任何既有測試。會因 E550 的改動而紅、而且修法只是更新基準的釘（整段比對或子字串比對）：
  - `test/e443b-served-text.test.mjs`（:35、:58-60，整段釘 Stage 3 `**Lane launcher**:` 段落）；
  - `test/e466-integrator-sop.test.mjs` 與 `test/fixtures/e466/integrator-relaunch.expected.md`（:28-33、:50-55，`or is paused. ` 之後整段一次）；
  - `test/e508-fresh-session.test.mjs`（:280、:301 輪詢子句 `pollNew`；:282、:304-306 5a 的 `Pass → …` 與 `A multi-ticket batch lane sends one report per ticket…` 句）；
  - `test/e494-launcher-refusal.test.mjs`（:33-38、:80-90，段落以 `those waiting lanes finish. ` 加 refusal 句結尾）；
  - `test/e465-config.test.mjs`（:43-46、:121-129，`LANE_LAUNCH_USAGE` 與 `scripts/lane-launch.mjs` 第 5-6 行標頭註解逐字）——只在加了啟動器選項時紅。
  以上各檔在第 1 波沒有別的 lane 擁有、禁止欄沒有逐字點名、也不是補充規則 §2 列的共用生成物，照 `docs/ticket-format.md` 的批次規則不退票，寫進 e550 範圍切線的 `需要更新基準：`。
- 不是更新基準、會變成越界的情況：啟動器在「這一波沒有任何 lane 在跑」時結束（`tools/lane-launch.ts` 的 `exit`）。若 E550 讓啟動器在所有 lane `finished` 之後繼續等，`test/e443b-scheduling.test.mjs`、`test/e443b-window.test.mjs`、`test/e465-window.test.mjs`、`test/e477-slash-fallback.test.mjs`、`test/e508-fresh-session.test.mjs` 斷言 exit 0 或最後一行是 `EXIT(n)` 的測試要改邏輯，不在 allowed paths。票面給的另一個做法（整合者帶點名 lane 的選項重跑啟動器）不動這個結束規則——寫成 e550 範圍切線的「保持不動」條件。
- 不受影響：`docs/lane-protocol.md` 的批次 lane、§5 規則 3、§6 的內文沒有測試從檔案讀（`e425` C-LP2、`e499`、`e443b` 的 lpStep1／lpS3、`e430` C_LP1 都是凍結字面，不比對檔案）；`e491`:190-191、`e492`:172-173、`e425`:49-51 只在改到它們釘的那幾句才紅；`OUT.finished` 與 `FinishedHow` 字串（`e443b-window`:156、`e443b-scheduling`:463、:486）只在改這些字串時紅；`e443b-window`:188-189 只在改一般 resume prompt 時紅。compose golden 與 `test/context-budget.test.mjs` 不收 `content/skill-integrator.md` 或 `docs/lane-protocol.md` 的內文。
- E552：第 2 波從第 1 波合併後的 `main` 開；票面說 E550 可能移動它列的釘、建置入口要重查。第 2 波的整合者在 Stage 3 核對時，於合併後的 `main` 重做一次本節的讀者測試，allowed paths 以外的新紅照同一規則處理。
- E552 重查（整合者派唯讀查證子代理，2026-12-08，在 `62ab55ec`，grep 與讀原始碼，未跑測試）：票列的釘都在 allowed paths 內、修法只是更新基準（`e425` 的 C-IN1、C-IN3 會因 S4 改）。allowed paths 以外兩個 E550 測試：`test/e550-relaunch-after-sendback.test.mjs`（:51 usage 字面整段比對、:274-280 `--relaunch` 對有停下票的 lane 的拒絕原因、:323-352 argv 語法）與 `test/e550-rules-text.test.mjs`（:22、:31-43 整段釘 5a 的 send-back 段落）。前者的 usage 字面只是更新基準，寫進 e552 範圍切線的 `需要更新基準：`；拒絕原因、argv 語法與後者的段落改了就是改邏輯或越界，寫成 e552 的「保持不動」條件。結束規則（`EXIT(n)`）的測試在 resume 是另開選項時不受影響。compose golden 與 `test/context-budget.test.mjs` 仍不收這兩份文件的內文。
- 共用生成物（`content/**`；`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` 兩票都不碰）每個波次只歸一條 lane：第 1 波 e550、第 2 波 e552。`tools/lane-launch.ts` 編譯成 tracked 的 `dist/tools/lane-launch.*`，由該波 lane 擁有並 commit。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e550 | E550 | feat/e550-relaunch-after-sendback | ../agent-governance-mcp-lanes/e550 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`scripts/lane-launch.mjs`、`docs/lane-protocol.md`、`content/skill-integrator.md`、`test/e550-*.test.mjs`、`specs/e550-*.md`、`.current/e550/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`scripts/check-bookkeeping.mjs`、`CHANGELOG.md` | 做：E550——批次 lane 送出最後回報、啟動器記成 `finished` 之後，整合者的 `type: reply` 讓該 lane 在同一個 worktree、用記錄的 base 重新拿到 session，prompt 指向那封 reply；`type: close` 不重開；`docs/lane-protocol.md` 與 `content/skill-integrator.md` 寫明退回會重開 session、整合者不必請人類叫醒（S1–S3）。需要更新基準：`test/e443b-served-text.test.mjs`；需要更新基準：`test/e466-integrator-sop.test.mjs`；需要更新基準：`test/fixtures/e466/integrator-relaunch.expected.md`；需要更新基準：`test/e508-fresh-session.test.mjs`；需要更新基準：`test/e494-launcher-refusal.test.mjs`；需要更新基準：`test/e465-config.test.mjs`（各檔只在改到它釘的文字時才需要，見《讀者測試》）。保持不動（否則 allowed paths 以外的測試要改邏輯）：啟動器在這一波沒有 lane 在跑時照舊結束；重開走票面的「整合者帶點名 lane 的選項重跑啟動器」一類做法。不做：停下的票經裁決後重開（E552，第 2 波）；不重開裁定 | 無 | 1 |  |
| e552 | E552 | feat/e552-resume-ruled-ticket | ../agent-governance-mcp-lanes/e552 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`scripts/lane-launch.mjs`、`docs/lane-protocol.md`、`content/skill-integrator.md`、`test/e552-*.test.mjs`、`test/e465-config.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/fixtures/e466/integrator-relaunch.expected.md`、`test/e494-launcher-refusal.test.mjs`、`test/e491-target-branch.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e508-fresh-session.test.mjs`、`specs/e552-*.md`、`.current/e552/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md` | 做：E552——人類在整合者 session 的裁決記成 Decisions 表 `人類` 列、`內容` 以 `裁決 <票號>：` 開頭（票號整字比對）；整合者帶點名 lane 與票的 resume 選項重跑啟動器，啟動器從 primary 的清單讀出那一列、全文放進新 session 的 prompt，先關舊視窗（關不掉就不開新的）；新 session 第一步把該票與同 lane `stopped — waiting on <id>` 的票改回 `not started` 並 commit；沒有裁決列就印原因、不開窗；另一個啟動器還持有鎖就以既有的 busy 原因拒絕；只恢復問題型停票（S1–S4，裁定 Q2–Q11）。沿用 E550 選出的重開機制。需要更新基準：`test/e550-relaunch-after-sendback.test.mjs`（只在 `LANE_LAUNCH_USAGE` 改變時，:51 的 usage 字面）。保持不動（否則 allowed paths 以外的測試要改邏輯）：`--relaunch <lane>` 的語法與拒絕原因（含「有停下的票就拒絕」）照舊，resume 用另一個選項；`content/skill-integrator.md` 的 `**Send-back after a batch lane's final report**` 段落不改（新文字另起一段）；`--close-finished` 那一對句子、busy 原因字串、沒帶 resume 選項時啟動器的結束規則照舊；裁決全文接在 `tools/lane-launch.ts` 的 prompt 後面（同 `withSendBack`），不動 `tools/fanout-render*`。不做：別條 lane 裡被整合者標成 `stopped — waiting on <id>` 的票（Q7）、問題型以外的停票（Q8）、E550 的收工後退回；不重開裁定 | e550 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 `dist/tools/lane-launch.*`（`tools/lane-launch.ts` 的 tracked 建置產物）與 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **跨波共有**（不同 `波次`，時間上不重疊）：`tools/lane-launch.ts`／dist、`scripts/lane-launch.mjs`、`docs/lane-protocol.md`、`content/skill-integrator.md`（e550 → e552）。
- **共用生成物**：`content/skill-integrator.md` 每個波次只歸該波唯一的 lane。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-resume-stopped-ticket.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 範圍切線的 `需要更新基準：` 各檔：cut 時改到它釘的文字，就在票檔 `## Added during build` 加一個情境寫出完整路徑，再送 cut 預審。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e550`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 收工回報後的 `type: reply` 讓 lane 在同一個 worktree、用記錄的 base 重新拿到 session，prompt 指向那封 reply（E550 S1） | e550 | ✓（第 1 波） |
| `type: close` 不重開，lane 維持 `finished`（E550 S2） | e550 | ✓（第 1 波） |
| lane-protocol 與整合者 SOP 寫明退回會重開、不必請人類叫醒（E550 S3） | e550 | ✓（第 1 波） |
| 有 `裁決 <票號>：` 的 `人類` 列時，resume 選項先關舊視窗再開新 session，prompt 帶裁決全文與第一步（E552 S1、S1a） | e552 | ✓（第 2 波） |
| 沒有裁決列、或另一個啟動器持鎖時，拒絕且不開窗（E552 S2、S3a） | e552 | ✓（第 2 波） |
| 同 lane `stopped — waiting on` 的票在被裁決的票 `done` 後依序開（E552 S3） | e552 | ✓（第 2 波） |
| lane-protocol 與整合者 SOP 寫明裁決記錄、resume、只限問題型停票、等其他啟動器結束（E552 S4） | e552 | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異。`tools/lane-launch.ts` 只經 `scripts/lane-launch.mjs` 執行（不在 MCP server 內），合併後不需重啟 MCP server。
- 本清單無拆出的接線票。

## 合併順序
1. 第 1 波：`integ/resume-stopped-ticket` 自當時的 `main` 開 ← `--no-ff` e550 → merge-invariants → build、audit、`check:md-tables`、`check:bookkeeping`、記帳 commit → `finish e550 --shipped --base integ/resume-stopped-ticket` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）。

## Dispatch pins
- e550：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e552：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
（整合者提案，沿用前幾波人類的選擇。）

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-08 | 人類 | 波次表（第 1 波 E550、第 2 波 E552 相依 E550）、裁定 Q1–Q11、票檔 E552、`docs/backlog.md` 的 E552 列；人類確認裁定是自己的 | `docs/discussions/2026-12-08-resume-stopped-ticket.md`（*Approval* 一列，spec-workshop 核准），commit `60fb807a`，PR #320 merge `19f6069c` |
| 2026-12-08 | 整合者 | Stage 1：兩條 lane、兩個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 `dist/tools/lane-launch.*` 與 lane bookkeeping；共用生成物每波只歸該波唯一的 lane；無重劃、無拆票；`approval` 全部留空 | 本檔 |
| 2026-12-08 | 整合者 | 讀者測試（唯讀 verifier，grep 與讀原始碼，未跑測試）：E550 會紅的 6 個既有釘修法都只是更新基準，照批次規則寫進 e550 範圍切線的 `需要更新基準：`，不退票；啟動器結束規則寫成 e550 的「保持不動」條件；E552 的釘在第 2 波 Stage 3 於合併後的 `main` 重查 | 本檔《讀者測試》 |
| 2026-12-08 | 人類 | 票檔 E550、E552 的 allowed paths 加 `dist/tools/lane-launch.*`（`tools/lane-launch.ts` 的 tracked 建置產物，補充規則 §3 要 lane commit）；由整合者在本清單的 PR 裡改兩個票檔，其他票面不變。起因：`fanout.mjs waves` 第一次跑時以 `OWNED_OUTSIDE_ALLOWED` 停在 Stage 2 | 本整合者 session 中人類回答（2026-12-08）；調節器 to-lane#43 |
| 2026-12-08 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `19f6069c` 之上加上一列的票檔修改） | 本檔 |
| 2026-12-08 | 整合者 | 派工：清單與兩個票檔的修改經 PR #322 合進 `main`（merge `f117e401`；人類按了 update branch，`main` 先收了 E551 的 PR #321、#323），`base:` 改為該 sha（記帳 commit 時一起 commit）。《派工前核對》寫的 lane e551 已合併、收掉，不再在跑。Stage 3 核對 1–3 通過；第 1 波 e550 由啟動器開 | 本檔 |
| 2026-12-08 | 整合者 | cut 預審：e550 第一版（`914c0af7`）`close`。機制為 `lane-launch.mjs <manifest> --relaunch <lane>`（整合者重跑啟動器），啟動器結束規則不變；`check --cut` 0 越界、更新基準只有 `test/e465-config.test.mjs`（加開情境 S5）；S1–S5 每個都有實作 task；新的 SOP 文字是 5a 自成一段，不動被釘的 launcher 段、Pass 行與 fiveA 句 | 本檔；e550 to-integrator#1 |
| 2026-12-08 | 整合者 | lane 層核對：e550 `349112d6`（7 commits，0 越界、證據 APPROVED covers T-E550-01..04、工作目錄乾淨、無新發現檔），CI run 48033676917 綠 | 本檔；e550 to-integrator#5 |
| 2026-12-08 | 整合者 | 合併：`integ/resume-stopped-ticket` 自 `main` `497d7765`（PR #324，只改 `docs/backlog.md` 的 E551 列）開，`--no-ff` e550（`c92a37f0`），無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.1.0）；無實質衝突解決，不需 merge 審查；`tools/lane-launch.ts` 不在 MCP server 內，不需重啟。done-mark：`docs/backlog.md` E550 | 本檔 |
| 2026-12-08 | 整合者 | roll-up（`lane-status.mjs --lanes e550`）：4 task、hop 4、review_round 0，在上限內，evidence 與 completed_tasks 一致。審查建議（不開票，列在本波報告）：`relaunch()` 與 `resume()` 重複約 3 行票過濾，可抽小 helper；兩個新測試檔標頭註解觸發 `agc check` 長註解提示；已有 `.current/history` finish 紀錄的單票 lane 重開後仍可能讀成 finished（既有路徑）；重開較早波次的 lane 會讓該波次成為目前波次（較晚波次的啟動器持鎖時被拒） | 本檔 |
| 2026-12-08 | 整合者 | 第 2 波接手（`handoff --check` exit 0，3 個 MOVED）；Stage 3 於 `62ab55ec` 重做 E552 讀者測試：`test/e550-relaunch-after-sendback.test.mjs` 的 usage 字面寫成 e552 的 `需要更新基準：`，`--relaunch` 的語法與拒絕、5a send-back 段落、busy 原因、預設結束規則、`tools/fanout-render*` 寫成「保持不動」；不退票、不改票面與波次 | 本檔《讀者測試》 |
| 2026-12-08 | 整合者 | cut 預審：e552 第一版（`8b5ab4ed`）`close`。機制為另開的 `--resume-ruled <lane> <ticket>`，`--relaunch` 的語法與拒絕照舊；`check --cut` 0 越界、更新基準只有 `test/e550-relaunch-after-sendback.test.mjs`（加開情境 S6）；S1–S7 每個都有實作 task | 本檔；e552 to-integrator#1 |
| 2026-12-08 | 整合者 | lane 層核對：e552 `d7b7bbc1`（11 commits，0 越界、證據 APPROVED covers T-E552-01..04、工作目錄乾淨、無新發現檔），CI run 48042036019 綠 | 本檔；e552 to-integrator#4 |
| 2026-12-08 | 整合者 | 合併：`integ/resume-stopped-ticket` 自 `main` `3eaab899`（PR #326）重開，`--no-ff` e552（`ca095fd7`），無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.1.0）、`check:bookkeeping` exit 0；無實質衝突解決，不需 merge 審查。done-mark：`docs/backlog.md` E552 | 本檔 |
| 2026-12-08 | 整合者 | roll-up（`lane-status.mjs --lanes e552`）：4 task、hop 4、review_round 0，在上限內，evidence 與 completed_tasks 一致。審查建議（不開票，列在本波報告）：`resumeRuled` 的 render 失敗拒絕發生在關掉舊視窗之後（實際上到不了）；重開的多票 lane 在 session 改回票狀態前失去視窗時，window-gone 的 resume 會列出每張票；`scripts/lane-launch.mjs` 標頭註解 8 行與兩個新測試檔標頭觸發 `agc check` 長註解提示 | 本檔 |

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 3eaab89
- 目標分支對 origin：一致
- git status：1 項：?? docs/discussions/2026-12-08-reports-out-of-repo.md
- worktree：primary（main ← integ/resume-stopped-ticket @ 71f5b0d）
- lane-status：primary（main ← integ/resume-stopped-ticket @ 71f5b0d）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，dirty
### 已結案
- 第 1 波：E550（`c92a37f0`）經 PR #325 進 `main`；lane 紀錄在 `.current/history/2026-12/e550/`。
- 第 2 波：E552（`ca095fd7`）合進 `integ/resume-stopped-ticket`，經本波 PR 進 `main`；lane e552 已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e552/`，finish 在 lane-close commit（`71f5b0df`）刪掉 e552 的 7 個報告。lane 層 CI 一次綠（run 48042036019）。開波前的讀者測試修正經 PR #326 進 `main`。沒有新發現、沒有未配號的發現。
- 本清單兩個波次都已結案，沒有剩下的 `波次`。
### 待人類決定
- 是否發版（v5.1.0 之後的票，含 E550、E552）。
- 審查建議是否開票（第 1 波四項見 Decisions；第 2 波：`resumeRuled` 的 render 失敗拒絕在關舊視窗之後、重開的多票 lane 在改回票狀態前失去視窗時 resume 列出每張票、`scripts/lane-launch.mjs` 標頭與兩個新測試檔標頭的長註解提示）。整合者建議都不開票。
- primary 的 drift 基準（沿自上一份清單）：任務清單比 handoff 多 6 個舊 release task；整合者建議把這 6 個 id 加進 `.current/.config.json` 的 `driftBaselineIds`（needs human ruling）。
- primary 上未追蹤的 `docs/discussions/2026-12-08-reports-out-of-repo.md` 不是本整合者的檔，未動；它被 commit 或移走後，`handoff --check` 會報 `DIFF`，接手時照常列出、由人類說繼續。
### 進行中的背景工作
無
