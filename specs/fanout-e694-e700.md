# Fan-out: E694–E700（無人值守模式：人沒回答時 fan-out 繼續走）
base: a16ec365    integration branch: integ/e694-e700
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：第 1 波（E694、E695、E696）與第 2 波（E697、E698、E699）經 `integ/e694-e700` 合進 `main`；下一波是第 3 波（E700），也是最後一波。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-22-unattended-mode.md」，2026-12-23）。票面以 `docs/tickets/E694.md`–`E700.md` 與 `docs/discussions/2026-12-22-unattended-mode.md` 的 Q1–Q23 為準、不重開。每一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-23）

- `main` = `origin/main` = `cbfb32ad`（PR #469，CI run 51253180308 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。
- 已結案清單：`specs/fanout-e691.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目只剩發版時間與重啟 MCP server，帶進本清單的收尾回報。
- 票檔：七張的 `status` 都是 `not started`，`check-tickets` 7 檔 83 個情境 0 問題；允許路徑在 `cbfb32ad` 都對得到已追蹤的檔案，對不到的只有票要新建的：各票的 `test/e69x-*`／`test/e700-*` 測試、`templates/claude-code-agents/spec-workshop.md`、`docs/unattended-mode.md`、`tools/unattended.ts` 與它的 `dist`。
- 票的行號以 `589ae698` 為準；`589ae698` 到 `cbfb32ad` 只動了 `docs/agent-map.md`、`docs/backlog.md`、討論紀錄與七張票檔，沒有動原始碼、測試或 SOP。

### 讀者測試

- 依據是討論紀錄的試改（票檔 Pins 段與 *Tickets* 段）：每張票在 scratch 複本試改，變紅的測試都列進該票的允許路徑；七份試改合在一份複本跑全套，沒有別的檔案變紅。整合者沒有重跑這些試改。
- 試改的 SOP 新段落用的是佔位文字，所以比對用字的測試仍可能變紅；這種情況照票檔格式 *Batch summary* 的基準更新處理，不在允許路徑又不符合三個條件就停票。
- 同一波任兩張票的允許路徑，對 `git ls-files` 展開後沒有交集。
- 共用生成物（補充規則 §2）：第 1 波 `content/skill-conductor.md` 與 `docs/agent-map.md` 歸 e695；第 2 波 `content/**` 的兩份 SOP、`test/context-budget.test.mjs`、`docs/agent-map.md` 歸 e697；第 3 波全部歸 e700。`check:agent-map` 只查引用的檔案存在、行號不超出檔尾，別條 lane 移動行號不會讓它變紅；e700 把行號對回。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e694 | E694 | feat/e694-agent-decider-rows | ../agent-governance-mcp-lanes/e694 | `tools/fanout-manifest.ts`、`dist/tools/fanout-manifest.*`、`scripts/check-bookkeeping.mjs`、`tools/config.ts`、`dist/tools/config.*`、`test/e299-check-bookkeeping.test.mjs`、`test/e694-*.test.mjs`、`specs/e694-*.md`、`.current/e694/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`docs/agent-map.md`、`content/**`、compose golden、`test/context-budget.test.mjs` | 做：E694——`代理` 裁決者、它的列的格式檢查、設定鍵 `unattendedAfterMinutes`（情境以 `docs/tickets/E694.md` 為準）。不做：`docs/config.md` 的說明（E700）、改 `.current/.config.json`、擁有欄以外的檔案。 | 無 | 1 |  |
| e695 | E695 | feat/e695-held-lanes-only-dependents | ../agent-governance-mcp-lanes/e695 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`tools/conductor.ts`、`dist/tools/conductor.*`、`content/skill-conductor.md`、`docs/agent-map.md`、`test/e466-wave-done.test.mjs`、`test/e488-read-location.test.mjs`、`test/e506-integrator-rotation.test.mjs`、`test/e515-state-fields.test.mjs`、`test/fixtures/e466/**`、`test/e695-*.test.mjs`、`specs/e695-*.md`、`.current/e695/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、compose golden、`test/context-budget.test.mjs` | 做：E695——停下的票或等人看 cut 的 lane 只擋相依它的 lane，啟動器與調節器共用一個函式（情境以 `docs/tickets/E695.md` 為準）。`docs/agent-map.md` 本波歸本 lane；`test/e466-wave-done`、`test/e488-read-location`、`test/e515-state-fields` 只改測試資料，標題不變（done 票點名它們）。不做：擁有欄以外的檔案。 | 無 | 1 |  |
| e696 | E696 | feat/e696-release-stops-unchecked | ../agent-governance-mcp-lanes/e696 | `.claude/skills/agc-release-engineer/scripts/release.mjs`、`.claude/skills/agc-release-engineer/SKILL.md`、`.claude/skills/agc-release-engineer/references/release-cd.md`、`scripts/check-scenario-tests.mjs`、`docs/ticket-format.md`、`test/e696-*.test.mjs`、`specs/e696-*.md`、`.current/e696/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`docs/agent-map.md`、`content/**`、compose golden、`test/context-budget.test.mjs` | 做：E696——發版腳本遇到 `stopped — awaiting manual verification` 的票以 `DONE_MARK` 停下，CI 照樣檢查它點名的測試（情境以 `docs/tickets/E696.md` 為準）。exit 表維持 33 列、`check-scenario-tests` 的摘要行用字不變。不做：擁有欄以外的檔案。 | 無 | 1 |  |
| e697 | E697 | feat/e697-spec-workshop-one-ruling | ../agent-governance-mcp-lanes/e697 | `tools/role.ts`、`dist/tools/role.*`、`tools/registry.ts`、`dist/tools/registry.*`、`templates/claude-code-agents/spec-workshop.md`、`content/skill-spec-workshop.md`、`content/skill-ticket-reviewer.md`、`docs/unattended-mode.md`、`CLAUDE.md`、`docs/agent-map.md`、`docs/architecture.md`、`docs/config.md`、`docs/install.md`、`docs/tickets/E559.md`、`test/context-budget.test.mjs`、`test/e392-subagent-templates.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e516-spec-workshop-git-grant.test.mjs`、`test/e559-premise-check.test.mjs`、`test/e622-ticket-reviewer-docs.test.mjs`、`test/subagent-templates.test.mjs`、`test/e697-*.test.mjs`、`specs/e697-*.md`、`.current/e697/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、compose golden | 做：E697——spec-workshop 可以當 subagent 裁一題，ticket-reviewer 最多回五次，建立 `docs/unattended-mode.md` 的第一部分（情境以 `docs/tickets/E697.md` 為準）。本波的共用生成物（`content/**`、`test/context-budget.test.mjs`、`docs/agent-map.md`）歸本 lane。`docs/agent-map.md` 若引用 e698、e699 改動的檔案，行號由 E700 對回。不做：擁有欄以外的檔案。 | e694, e695 | 2 |  |
| e698 | E698 | feat/e698-launcher-agent-ruling | ../agent-governance-mcp-lanes/e698 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`tools/ticket-file.ts`、`dist/tools/ticket-file.*`、`test/e465-config.test.mjs`、`test/e550-relaunch-after-sendback.test.mjs`、`test/e552-resume-ruled-ticket.test.mjs`、`test/e698-*.test.mjs`、`specs/e698-*.md`、`.current/e698/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`docs/agent-map.md`、`content/**`、compose golden、`test/context-budget.test.mjs` | 做：E698——啟動器依代理裁決重開票、讀得到執行中寫的裁決、每列只用一次、只用現行票檔開 lane、關掉已合併未驗收 lane 的視窗（情境以 `docs/tickets/E698.md` 為準）。`docs/config.md:410`、`docs/agent-map.md:212` 的舊說法歸 E700。不做：擁有欄以外的檔案。 | e694, e695 | 2 |  |
| e699 | E699 | feat/e699-conductor-list-answers | ../agent-governance-mcp-lanes/e699 | `tools/unattended.ts`、`dist/tools/unattended.*`、`tools/conductor.ts`、`dist/tools/conductor.*`、`test/fixtures/e466/**`、`test/e490-wave-done-host.test.mjs`、`test/e699-*.test.mjs`、`specs/e699-*.md`、`.current/e699/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`docs/agent-map.md`、`content/**`、compose golden、`test/context-budget.test.mjs` | 做：E699——`conductor.mjs` 的 `list`、`cap`、`answer`、`take-answers`（情境以 `docs/tickets/E699.md` 為準）。`CLAUDE.md` 的 `tools/unattended.ts` 那行歸 E700。不做：`content/**`、擁有欄以外的檔案。 | e694, e695 | 2 |  |
| e700 | E700 | feat/e700-unattended-mode-rules | ../agent-governance-mcp-lanes/e700 | `docs/unattended-mode.md`、`content/skill-integrator.md`、`content/skill-conductor.md`、`content/const-08-chain-31-mid.md`、`docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`docs/config.md`、`docs/agent-map.md`、`CLAUDE.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e329-integrator-sop-followups.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e447-served-text.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/e474-question-relay.test.mjs`、`test/e476-origin-main-reads.test.mjs`、`test/e486-insertion-lane.test.mjs`、`test/e488-sop-reads.test.mjs`、`test/e516-spec-workshop-git-grant.test.mjs`、`test/e517-coord-batch-stop-lease.test.mjs`、`test/e552-rules-text.test.mjs`、`test/e700-*.test.mjs`、`specs/e700-*.md`、`.current/e700/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**` | 做：E700——整合者與調節器在無人值守時的規則、lane protocol、憲法那幾句（情境以 `docs/tickets/E700.md` 為準）。S17 是 `device-or-person`：lane 做到 code-reviewer PASS 後停在 `stopped — awaiting manual verification`，等人驗收。驗證方式照 Decisions 表的 `裁決 E700` 列：讀 `docs/unattended-mode.md` 的部分改用指令，讀 SOP 的部分維持自動測試。不做：擁有欄以外的檔案。 | e696, e697, e698, e699 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：七張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先替每個 `automated test` 情境寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。
- done 票點名的測試標題不改；票的 Pins 段說標題維持的，就維持。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e694-e700.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e694`）；每一跳都在信箱回報進度。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 最多 5 個檔案、300 行。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 每張票檔 `## Scenarios` 的全部情境 | 該票的 lane（e694..e700） | ✓（各自波次） |
| Q3、Q5、Q14 的列格式與設定鍵 | e694 | ✓（第 1 波） |
| Q13 停下的票只擋相依它的 lane | e695 | ✓（第 1 波） |
| Q15 有未驗收的票就不能發版 | e696 | ✓（第 1 波） |
| Q1、Q1a、Q7、Q8、Q17、Q20–Q23 兩個 subagent 的規則 | e697 | ✓（第 2 波） |
| Q1、Q9 依代理裁決重開票、關已合併未驗收 lane 的視窗 | e698 | ✓（第 2 波） |
| Q4、Q6、Q12、Q18 清單、計數、回覆 | e699 | ✓（第 2 波） |
| Q1b、Q2、Q9、Q10、Q12、Q16、Q19–Q23 整合者與調節器的規則，把前六張票的零件接起來 | e700 | ✓（第 3 波） |
| E700 S17 真實執行 | e700，人驗收（`device-or-person`） | ✓（第 3 波，等人） |
| 合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b，每波） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c，每波） | ✓ |
| 每波收尾寫 `## 接手步驟`；最後一波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。`.current/.config.json` 的 `unattendedAfterMinutes` 由人類自己開，不屬於任何票。

## 合併順序

1. 每一波：`integ/e694-e700` 自當時的 `main` 開 ← `--no-ff` 該波各 lane，擁有共用生成物的先合（第 1 波 e695、e694、e696；第 2 波 e697、e698、e699；第 3 波 e700），每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e694-e700` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。
2. 第 2、3 波由調節器開的新整合者照 `接手` 執行，lane 自前一波合併後的 `main` 開。

## Dispatch pins

- e694、e695、e696、e697、e698、e699、e700：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 898d149
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e694-e700 @ d21172f）
- lane-status：primary（main ← integ/e694-e700 @ d21172f）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 2 波：E697、E698、E699 經 `integ/e694-e700` 合進 `main`，三張都 `done`，沒有停票留下，沒有新發現要開票。lane 紀錄在 `.current/history/2026-12/e697/`、`e698/`、`e699/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀各 lane 的 merge（`24cca310`、`e06974c7`、`04c913ed`）。第 1 波（E694、E695、E696）在 `39a6eda1`、`d82cff4a`、`3435c3c0`。
- 給 E700，驗證方式：人類裁決（Decisions 的 `裁決 E700` 列）——情境內容不改；讀 `docs/unattended-mode.md` 的部分（S2–S9、S11、S16、S19–S22）改用指令驗證，讀 SOP 的部分維持自動測試。啟動 lane 時把這一列放進給 lane 的提醒；PM 在切票時寫指令，cut 預審逐條核對。
- 給 E700，`docs/unattended-mode.md`：標題已定，不要改名——`## An agent ruling` 下面是 `### What spec-workshop does`、`### The shape of a ruling`（內含 `#### A ruling that gives up a ticket`）、`### A changed or new ticket`、`### What stays with the human`、`### What ticket-reviewer checks`；E700 加自己的 `## ` 段。順手補三處（E697 的 review 意見）：人類的回覆放棄一張票但沒提到相依的票時，以「不加自己的裁決、點名缺口」為準；移除票的 `改後：` 寫什麼；它引用的 SOP 條目也要求寫 backlog，但這裡禁止寫進 checkout。
- 給 E700，指令：`conductor.mjs list [--ticket <id>]`、`cap`、`answer (--ratify | --overturn <n> | --ticket <id> | --accept <id> [--scenarios <ids>] | --topic <topic>) --text <reply>`（`--ratify` 不帶 `--text`）、`take-answers`，都可加 `--manifest <manifest>`。`cap` 的 exit 是 0／1（到上限）／2（任何失敗）；其他三個讀不到清單為 2、拒絕為 1。`take-answers` 寫的 `出處` 整格是 `reply #<number>`，推翻一條裁決的兩列相同，可直接給 `lane-launch.mjs --resume-ruled <lane> <ticket> --source <出處>`。`answer --topic X` 存好的回覆，要等 `take-answers` 搬完 `list --ticket X` 才認得。
- 給 E700，啟動器：設了 `unattendedAfterMinutes` 才接受 `代理` 裁決列；用過的裁決列會被拒，要寫新的一列或用 `--source` 指名另一列；開 lane 前會重讀清單並比對票檔與清單列，primary 缺目標分支上的改動時不開；沒有設這個鍵的 repo，退回後重開的 lane 也只有 lane report 能結束它。
- 給 E700，文件：`docs/config.md`、`docs/agent-map.md` 仍寫 finish 紀錄就足夠；`docs/agent-map.md` 引用 `tools/lane-launch.ts`、`tools/ticket-file.ts`、`tools/conductor.ts`、`tools/fanout-manifest.ts`、`tools/config.ts` 的行號要對回，`docs/agent-map.md` 仍寫只檢查 `done` 票（E696 之後待人工驗收的票也檢查）；`CLAUDE.md` 要加 `tools/unattended.ts` 那行。
- 給 E700，用字與流程：`test/e615-remove-releases.test.mjs` 的 S6 不准 `content/skill-*.md` 與 `content/coord-*.md` 出現 `releas`（released 也算），「Released dependents」寫進整合者 SOP 時要換字；沒有相依的 `human` lane 清掉 `approval` 之後，調節器不會回頭開它，要由整合者重跑啟動器；以 `no wave can open` 結束的 run 怎麼接續，SOP 還沒寫。
- E700 的 S17 是 `device-or-person`：lane 做到 code-reviewer PASS 後停在待人工驗收，等人在拋棄式 repo 真的跑一次。
- code-reviewer 的 recommended（不開票）：前一次啟動器開的 lane 還在跑時改了 `mailbox:`，程式正確但沒有測試；「開著的整合者屬於別份清單」時的 `answer` 沒有測試；finish 紀錄未追蹤、目標分支在 squash 前移動過、整合 branch 又有新 commit 時，相依的 lane 會一直等到整合 branch 被刪（本 repo 用 merge commit，不會遇到）。
- `test/verify-release.test.mjs` 的 E326 AC-E326-7 在 e698 的一次本地全套紅過，單獨跑 3/3 綠，之後的全套與每次 CI 都綠；原因未證實，它不在負載敏感清單上，CI 紅了照一般紅燈處理。
- 本波期間 `main` 多了 PR #472（只有文件）：E701，人類核准、排在 E694–E700 之後，相依 E698 與 E700，不在本清單。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版。
- 重啟還開著的 session 的 MCP server，下一次 `tw_*` 呼叫才會跑合併後的程式（補充規則 §5）；`tw_switch_role("spec-workshop")` 也要重啟後才能用。
- 把 `templates/claude-code-agents/spec-workshop.md` 複製到自己的 agents 目錄，無人值守模式才派得出 spec-workshop subagent（E700 合併後才用得到）。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-23 | 人類 | 裁定 Q1–Q23、票檔 E694–E700、波次表（三波）與 *Settled while cutting* 各點 | `docs/discussions/2026-12-22-unattended-mode.md`（`## Wave table`、`## Approval`，spec-workshop 核准），commit `a0749020`（PR #469 merge `cbfb32ad`） |
| 2026-12-23 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（7 張票），核准的 10 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄全部留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e691.md` | 本整合者 session |
| 2026-12-23 | 整合者 | 派工：清單經 PR #470 合進 `main`（merge `a16ec365`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、`docs/lane-protocol.md`、補充規則與它們點名的腳本在該 sha 都在；完成定義每列有票；信箱 e694、e695、e696 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-23 | 整合者 | cut 預審：e694（T-E694-01..04，S1–S8，lane commit `f87ff8dd`）、e695（T-E695-01..06，S1–S13）、e696（T-E696-01..05，S1–S9，lane commit `1bfdd164`）皆 `close`；三條 `check --cut` 0 out of bounds，追加的情境只補票面 Context 已定的規則。留給 E700：`docs/agent-map.md:184` 仍寫只檢查 `done` 票並引用 `scripts/check-scenario-tests.mjs` 的行號；沒有相依的 `human` lane 清掉 `approval` 後由整合者重跑啟動器；以 `no wave can open` 結束的 run 怎麼接續 | e694 to-integrator#2、e695 to-integrator#1、e696 to-integrator#1 |
| 2026-12-23 | 整合者 | lane 驗證：e696 @ `daed8304`，CI run 51263795417 綠，`fanout check` 21 檔 0 out of bounds，T-E696-01..05 的 PASS 證據相符，沒有新發現 | e696 to-integrator#4 |
| 2026-12-23 | 整合者 | lane 驗證：e694 @ `725e72fd`，CI run 51266656295 綠，`fanout check` 26 檔 0 out of bounds，T-E694-01..04 的 PASS 證據相符（第 1 輪退回一次），沒有新發現；依整合者建議多匯出 `readAgentDecision`，因為 E699 的允許路徑不含 `tools/fanout-manifest.ts` | e694 to-integrator#7、#10 |
| 2026-12-23 | 整合者 | lane 驗證並合併第 1 波：e695 @ `cea9b83c`，CI run 51271238513 綠，`fanout check` 35 檔 0 out of bounds，T-E695-01..06 的 PASS 證據相符（第 1 輪因測試缺口退回一次）；依序 `--no-ff` 合併 e695 `d82cff4a`、e694 `39a6eda1`、e696 `3435c3c0`，沒有衝突，每次 merge-invariants PASS；build 無差異，audit、`check:agent-map`、`check:no-comments`、`agc check` exit 0；三條 `finish --shipped` 沒有配號、沒有新發現 | e695 to-integrator#8 |
| 2026-12-23 | 整合者 | 派工第 2 波：接手核對 `handoff --check` 0 differ；`main` @ `92278e3d` 的內容與 PR #471 已綠的 head `bb675ea9` 相同（CI run 51273159054）；`validate`、`waves`、`check-tickets`（3 檔 36 情境）、`check:agent-map` exit 0，build 無差異；信箱 e697、e698、e699 建好、監看 baseline 0，第 1 波留給各票的提醒寄進各 lane 的 `to-lane.md`；`lane-launch.mjs` 啟動 e697、e698、e699 | 本整合者 session |
| 2026-12-23 | 人類 | 裁決 E697：採 `docs/tickets/E697.md` 的 Open question (a)（lane commit `d8abb08f`）：S3、S4、S5、S7 的 Given／When／Then 一字不改，四條 Verification 改成該節列好的指令；指令沒查到的內容由 code-reviewer 讀文件判斷 | 本整合者 session，回覆 e697 to-integrator#1 |
| 2026-12-23 | 人類 | 裁決 E700：與 E697 同一原則：情境的 Given／When／Then 不改；讀 `docs/unattended-mode.md` 的部分（S2–S9、S11、S16、S19–S22）改用指令驗證，讀 SOP 的部分維持自動測試；指令由 E700 的 PM 在切票時寫進票檔，整合者在 cut 預審逐條核對 | 本整合者 session，回覆 e697 to-integrator#1 |
| 2026-12-23 | 整合者 | cut 預審：e698（T-E698-01..12，S1–S19，lane commit `17337254`）、e699（T-E699-01..10，S1–S15，lane commit `0a71ecae`）、e697（T-E697-01..06，S1–S8，裁決後 lane commit `4c7be92d`）皆 `close`；三條 `check --cut` 0 out of bounds，追加的情境只補票面已定的規則。啟動器在裁決後重啟一次，因為執行中的 run 讀不到新寫的裁決列（E698 S7 修這個缺陷） | e698 to-integrator#1、e699 to-integrator#1、e697 to-integrator#2 |
| 2026-12-23 | 整合者 | lane 驗證：e699 @ `724758ce`，CI run 51283341002 綠，`fanout check` 35 檔 0 out of bounds，T-E699-01..10 的 PASS 證據相符（第 1 輪通過），沒有新發現；`cap`、`state`、`list --ticket` 在本清單上實跑正常 | e699 to-integrator#5 |
| 2026-12-23 | 整合者 | lane 驗證：e697 @ `7cd1d38c`，CI run 51283693269 綠，`fanout check` 42 檔 0 out of bounds，S3–S8 的指令在分支上重跑都 exit 0，T-E697-01..06 的 PASS 證據相符（第 1 輪通過），沒有新發現 | e697 to-integrator#3 |
| 2026-12-23 | 整合者 | lane 驗證並合併第 2 波：e698 @ `f2399dd7`，CI run 51292156087 綠，`fanout check` 45 檔 0 out of bounds，T-E698-01..15 的 PASS 證據相符（第 1 輪因一行文字沒有出處與五處測試缺口退回，修正 cut 追加 S20–S24 後第 2 輪通過）；整合 branch 自 `898d149f`（含 PR #472，只有文件）開，依序 `--no-ff` 合併 e697 `24cca310`、e698 `e06974c7`、e699 `04c913ed`，沒有衝突，每次 merge-invariants PASS；build 無差異，audit、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets` exit 0；整合層 CI run 51293331096 綠；三條 `finish --shipped` 沒有配號、沒有新發現。e700 的範圍切線補上裁決的驗證方式 | e698 to-integrator#5、#7 |
