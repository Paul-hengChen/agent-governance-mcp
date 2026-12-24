# Fan-out: E702（沒有角色 subagent 樣板時，每一步都用新的 general-purpose subagent；做出改動的對話不審自己的改動）
base: 74b0a7b1    integration branch: integ/e702
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-24。只有一波：E702 經 `integ/e702` 合進 `main`，票 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-23-review-independence-without-templates.md」，2026-12-24）。票面以 `docs/tickets/E702.md` 與該討論紀錄的 Q1–Q9 為準、不重開。一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-24）

- `main` = `origin/main` = `06a878de`（PR #480，CI run 51532736658 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e701.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目還有發版時間、短流程沒有波次表的缺口、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、`check-tickets` 6 個情境 0 問題；相依的 E700 `done` 且已在 `main`；允許路徑除了要新建的 `test/e702-*.test.mjs`，都對得到已追蹤的檔案。
- 票附的 patch（`docs/discussions/2026-12-23-review-independence-without-templates.diff`）`git apply --check` 通過，它改的 22 個檔案都在票的允許路徑內。

### 讀者測試

- 整合者在丟棄式複本上套用 patch，跑了 227 個提到這些檔案或其組合方式的測試檔（2701 個測試）：15 個變紅。12 個是還沒重抓的 compose golden（`test/fixtures/compose-golden/**`，含 coordinator monolith；`test/e573-capture-stand-in.test.mjs` 的 S1 也是同一個原因），1 個是 `test/fixtures/e606/expected-core.md` 這份複本，都在票的允許路徑內。剩下 2 個（`test/e178a-integrator-role.test.mjs` 的 AC16、`test/release-staging.test.mjs` 的 Partition）在沒套 patch 的複本裡也紅、在 primary 是綠的，是複本環境造成的。沒有跑全套；票的討論紀錄記了在 `d67e90ed` 重抓 snapshot 後全套通過，之後 `main` 只多了四個文件檔的改動。
- S6 的指令在 `main` 上 exit 1、在套了 patch 的複本 exit 0；`check:agent-map` 在複本 exit 0，`docs/agent-map.md` 不用動。
- 共用生成物（補充規則 §2）：`content/**`、compose golden、`test/context-budget.test.mjs` 這一波只歸 e702；`docs/agent-map.md` 不動（裁決索引的兩行已隨討論紀錄合進 `main`）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e702 | E702 | feat/e702-review-independence | ../agent-governance-mcp-lanes/e702 | `content/coord-02-host-dispatch.md`、`content/coord-03-core-fallback.md`、`content/coord-04-host-watermark.md`、`content/coord-05-core-visual-drift.md`、`content/const-05-core-standards.md`、`content/skill-code-reviewer.md`、`templates/agent-adapters/codex.md`、`templates/agent-adapters/antigravity.md`、`AGENTS.md`、`.antigravityrules`、`README.md`、`docs/architecture.md`、`docs/install.md`、`docs/unattended-mode.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e393-builder-judge-core.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e556-fields-schema.test.mjs`、`test/fixtures/e606/expected-core.md`、`test/skill-manifest.test.mjs`、`test/subagent-templates.test.mjs`、`test/e702-*.test.mjs`、`specs/e702-*.md`、`.current/e702/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`docs/agent-map.md`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、`templates/agent-adapters/claude.md`、`templates/claude-code-agents/**`、所有伺服器與 `agc` 程式碼、`dist/**` | 做：E702——coordinator 與 code-reviewer 的 SOP、憲法的一句、兩個 adapter、本 repo 的 `AGENTS.md` 與 `.antigravityrules`、四份文件照 Q1–Q4、Q6–Q9 改（情境以 `docs/tickets/E702.md` 為準）。不做：伺服器檢查 dispatch mechanism（Q5）、安裝樣板或警告缺樣板（Q6）、整合者與 spec-workshop 的派工、`claude.md`、擁有欄以外的檔案。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：一張票一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/e702-*.md`、`.current/e702/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- 補充規則的共用生成物 `content/**`、compose golden、`test/context-budget.test.mjs` 歸這條 lane，這一波沒有別的 lane。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈，分工照票面：沒有一個角色套用整份 patch。pm 把 patch 裡 `test/` 以外的文字逐字抄進 spec；qa-engineer 照 patch 移動測試釘、從帶有 spec 文字的複本抓 `test/fixtures/` 的檔案、寫 S1–S5 的測試，並寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 改 `test/` 以外的檔案，不改 qa 的測試；code-reviewer 裁判、跑 S6 的指令、寫 PASS、`tw_complete_task`。
- 給 agent 讀的文字照 patch 的字句：實跑的行為取決於這些字。要改字就停票，不自己改寫。
- 測試標題不改，只有 `test/context-budget.test.mjs` 裡帶上限數字的標題例外。票面列的保留字句（e96、e130、e403、e440、e408、e412、e434、e392 的釘）不動。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e702.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e702`）；每一跳都在信箱回報進度。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 最多 5 個檔案、300 行。
- 測試不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes e702`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E702.md` 的 S1–S6 | e702 | ✓ |
| Q1–Q4、Q6–Q9 寫進 SOP、憲法、adapter 與文件；Q5 不改伺服器 | e702 | ✓ |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 結案寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`、`npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5），之後的 session 才拿得到新的 SOP 文字。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e702` 自當時的 `main` 開 ← `--no-ff` e702 → merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e702 --shipped --base integ/e702` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e702：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 5a9946e
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e702 @ c2d338a）
- lane-status：primary（main ← integ/e702 @ c2d338a）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 1 波：E702 經 `integ/e702` 合進 `main`（lane merge `3a569a37`），`done`。本清單只有這一張票，沒有停票，沒有新發現要開票。lane 紀錄在 `.current/history/2026-12/e702/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 本波次沒有在真的 client 裡實跑；agent 照新文字行動的依據是討論紀錄裡的實跑。票面寫明一個仍會失敗的情況：沒有 MCP prompts 的 client，人類在做出改動的對話裡下令審查，agent 仍可能寫 PASS。
- code-reviewer 的 optional 意見（不開票）：`docs/architecture.md:275` 說 general-purpose subagent 用樣板寫的 model，沒提 `dispatch_pins` 優先；字句來自核准的 patch，`content/coord-02-host-dispatch.md:1` 寫的順序是對的。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版。本清單沒有待人工驗收的票，不會擋發版。
- 要不要開下一波：本清單沒有下一波；E703–E707 已核准（`docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md`，在 E702 之後做）、還沒有 fan-out 清單。
- 要不要補短流程的缺口（E701 的清單帶過來）：走短流程的票沒有波次表，所以每次 fan-out 都要人類另外核准清單。要補就另外開票。
- 重啟還開著的 session 的 MCP server，下一次載入的 SOP 才是合併後的文字（補充規則 §5）。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-24 | 人類 | 核准票檔 E702、波次表（1 波）、Q1–Q9 與 patch 的字句；E702 在 E700 之後做 | `docs/discussions/2026-12-23-review-independence-without-templates.md`（`## Approval`，spec-workshop 核准），commit `8b97ad86` |
| 2026-12-24 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e701.md` | 本整合者 session |
| 2026-12-24 | 整合者 | 派工：清單經 PR #481 合進 `main`（merge `74b0a7b1`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、patch、`docs/lane-protocol.md`、補充規則與派工 prompt 點名的腳本在該 sha 都在；完成定義每列有票；build 無差異；信箱 e702 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-24 | 整合者 | cut 預審：e702（T-E702-01..09，S1–S6，lane commit `2babca4c`）`close`；spec 的三段文字與 patch 去掉 `test/` 的 14 個檔案逐字相同，`check --cut` 0 out of bounds，沒有追加情境；略過 architect | e702 to-integrator#2 |
| 2026-12-24 | 整合者 | lane 驗證：e702 @ `ffe570c0`，CI run 51552698166 綠，`fanout check` 54 檔 0 out of bounds，T-E702-01..09 的 PASS 證據相符（第 1 輪通過），patch 的 22 個檔案與核准的字句逐字相同，12 個 fixture 與整合者自己重抓的相同，build 無差異，S6 的指令與相關的 72 個測試在分支上重跑都通過，沒有新發現 | e702 to-integrator#6 |
| 2026-12-24 | 整合者 | 合併第 1 波：整合 branch 自 `main` @ `5a9946e8` 開（派工後 `main` 多了 PR #482，只有 E703–E707 的票與紀錄，不碰 e702 的檔案），`--no-ff` 合併 e702 `3a569a37`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、S6 的指令 exit 0；整合層 CI run 51553560094 綠；`finish --shipped` 沒有配號、沒有新發現 | 本整合者 session |
