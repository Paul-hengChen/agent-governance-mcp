# Fan-out: E703–E707（憲法送到每個 session；核准的票知道怎麼開工）
base: 3c5866bb    integration branch: integ/e703-e707
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-25。四波：E703、E704 與 E707、E705、E706 都經 `integ/e703-e707` 合進 `main`，五張票都是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md」，2026-12-24）。票面以 `docs/tickets/E703.md`–`E707.md` 與該討論紀錄的 Q1–Q11 為準、不重開。每一波一個 PR 合進 `main`。E708 有自己的討論紀錄與 fan-out，在本清單之後做；發版不在本清單。

## 派工前核對（整合者，2026-12-24）

- `main` = `origin/main` = `0b171033`（PR #485，CI 綠）；`git status` 乾淨；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*`、`integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e702.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目還有發版時間、短流程沒有波次表的缺口、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：五張的 `status` 都是 `not started`、`needs device or person` 都是 `no`，`check-tickets` 5 檔 26 個情境 0 問題；清單外的相依只有 E702，`done` 且已在 `main`；允許路徑對不到已追蹤檔案的，只有各票要新建的 `test/e70x-*.test.mjs`。
- 票的行號以 `06a878de` 為準；之後 E702 改過 `content/const-05-core-standards.md`、`content/skill-code-reviewer.md`、`test/context-budget.test.mjs`、compose golden 等檔案，前面的波次也會再移動行號：lane 以內容找位置，不照行號。

### 讀者測試

- 依據是討論紀錄 *Trial* 段：五張票照第二次審查的文字全部做在 `f6ce2c31` 的複本上，57 個檔案都在各自票的允許路徑內，全套 5322 個測試 0 失敗、1 個跳過。`f6ce2c31` 到 `0b171033` 只動了 `docs/agent-map.md`、`docs/backlog.md`、討論紀錄與票檔。整合者沒有重跑這次試改，也沒有追蹤中的 diff 可以重放。
- 五張票的指令情境（E703 S6、E704 S6、E705 S4、E706 S5、E707 S3）整合者在 `0b171033` 上各跑一次，都是 exit 1（還沒做）。
- 共用生成物（補充規則 §2）：`docs/agent-map.md` 第 1 波歸 e703、第 2 波歸 e704、第 3 波歸 e705、第 4 波歸 e706；`test/context-budget.test.mjs` 第 1、3、4 波依序歸 e703、e705、e706；`content/**` 第 3 波歸 e705、第 4 波歸 e706；compose golden 只歸 e706。同一波沒有兩條 lane 共用檔案。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e703 | E703 | feat/e703-constitution-every-session | ../agent-governance-mcp-lanes/e703 | `index.ts`、`prompts/build.ts`、`tools/role.ts`、`tools/registry.ts`、`bin/agent-governance-context.mjs`、`dist/**`、`docs/architecture.md`、`docs/config.md`、`docs/agent-map.md`、`CLAUDE.md`、`.gitignore`、`test/context-budget.test.mjs`、`test/prompt-state-footer.test.mjs`、`test/e137-render-sanitise.test.mjs`、`test/e703-*.test.mjs`、`specs/e703-*.md`、`.current/e703/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`content/**`、compose golden、`templates/**` | 做：E703——每個 prompt 與 `tw_switch_role` 都送出整份憲法，拿掉省略的機制與標記檔，工具宣告結果長度上限，四份文件跟著改（情境以 `docs/tickets/E703.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：憲法有多長、SessionStart hook 注入什麼、subagent 樣板、擁有欄以外的檔案。 | 無 | 1 |  |
| e704 | E704 | feat/e704-conductor-precheck | ../agent-governance-mcp-lanes/e704 | `tools/conductor.ts`、`dist/tools/conductor.*`、`docs/config.md`、`docs/agent-map.md`、`test/fixtures/e466/harness.mjs`、`test/e704-*.test.mjs`、`specs/e704-*.md`、`.current/e704/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`CLAUDE.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`content/**`、compose golden、`templates/**` | 做：E704——`conductor.mjs precheck` 一次列出每個不成立的開工條件，不開視窗（情境以 `docs/tickets/E704.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：`--manifest` 的 precheck、SOP 的文字（E705）、擁有欄以外的檔案。 | 無 | 2 |  |
| e707 | E707 | feat/e707-stage-prompts-in-project-file | ../agent-governance-mcp-lanes/e707 | `templates/agent-adapters/claude.md`、`CLAUDE.md`、`test/e707-*.test.mjs`、`specs/e707-*.md`、`.current/e707/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`docs/agent-map.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、`content/**`、compose golden、`templates/agent-adapters/codex.md`、`templates/agent-adapters/antigravity.md` | 做：E707——`agc init` 寫進專案的區塊加三行，各點名一個階段的 prompt；本 repo 的 `CLAUDE.md` 同步（情境以 `docs/tickets/E707.md` 為準）。不做：另外兩個 adapter、`agc check` 的警告、擁有欄以外的檔案。 | 無 | 2 |  |
| e705 | E705 | feat/e705-role-check-and-start | ../agent-governance-mcp-lanes/e705 | `content/skill-spec-workshop.md`、`content/skill-ticket-reviewer.md`、`docs/agent-map.md`、`test/context-budget.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e559-premise-check.test.mjs`、`test/e622-ticket-reviewer-docs.test.mjs`、`docs/tickets/E481.md`、`docs/tickets/E559.md`、`docs/tickets/E622.md`、`test/e705-*.test.mjs`、`specs/e705-*.md`、`.current/e705/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔（票的允許路徑列出的 `docs/tickets/E481.md`、`docs/tickets/E559.md`、`docs/tickets/E622.md` 除外）、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、compose golden、所有伺服器與 `agc` 程式碼、`dist/**` | 做：E705——spec-workshop 與 ticket-reviewer 檢查鏈上的角色做不做得了每張票，spec-workshop 核准後交出開工方式（情境以 `docs/tickets/E705.md` 為準）。`docs/agent-map.md` 本波歸本 lane；三張 done 票只改點名測試標題的 `Verification:` 行。不做：用腳本檢查票做不做得了、不經人類就開調節器、擁有欄以外的檔案。 | e703, e704 | 3 |  |
| e706 | E706 | feat/e706-named-merge | ../agent-governance-mcp-lanes/e706 | `content/const-15-core-tail.md`、`content/skill-code-reviewer.md`、`docs/ticket-format.md`、`docs/lane-protocol.md`、`docs/agent-map.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e556-fields-schema.test.mjs`、`test/fixtures/e606/expected-core.md`、`test/e706-*.test.mjs`、`specs/e706-*.md`、`.current/e706/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`package.json`、`.github/**`、其他 `test/**`、其他 `content/**`、`docs/lane-protocol-addendum.md`、`docs/unattended-mode.md`、所有伺服器與 `agc` 程式碼、`dist/**` | 做：E706——核准的票可以點名一次 merge，由 sr-engineer 在 lane 裡跑；原樣帶進來的內容不算角色自己的改動（情境以 `docs/tickets/E706.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：`check-tickets` 檢查 `Merge:` 行、伺服器的 gate、整合者 merge 的 abort、擁有欄以外的檔案。 | e705 | 4 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：五張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- e705 另外擁有三張 done 票的票檔（E481、E559、E622），因為票的允許路徑列了它們：只改點名測試標題的 `Verification:` 行。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先替每個 `automated test` 情境寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。
- E705、E706 的試改文字沒有留在 repo：pm 把確切的文字寫進 spec，qa-engineer 照它移動測試釘與 snapshot，sr-engineer 照它改 `content/` 與文件。
- done 票點名的測試標題不改；例外只有 E705 票面點名的三個標題，三張 done 票的 `Verification:` 行在同一個改動裡跟著改。
- `docs/agent-map.md` 的引用行號：每張票改正自己移動的每一條，不只是指令抽查的那幾條。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e703-e707.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e703`）；每一跳都在信箱回報進度。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 最多 5 個檔案、300 行。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E703.md` 的 S1–S6（Q1、Q2） | e703 | ✓（第 1 波） |
| `docs/tickets/E704.md` 的 S1–S7（Q4 的指令） | e704 | ✓（第 2 波） |
| `docs/tickets/E707.md` 的 S1–S3（Q6） | e707 | ✓（第 2 波） |
| `docs/tickets/E705.md` 的 S1–S4（Q3、Q4 的交接、Q10） | e705 | ✓（第 3 波） |
| `docs/tickets/E706.md` 的 S1–S6（Q5、Q7–Q9） | e706 | ✓（第 4 波） |
| 每波合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓（每波） |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓（每波） |
| 每波寫 `## 接手步驟`；最後一波結案，狀態行以「已結案」開頭 | 整合者（6） | ✓（每波） |

Q11 是 E708，不屬於本清單。

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5），之後的 session 才拿得到新的文字。
- 沒有拆出的接線票。

## 合併順序

1. 每一波：`integ/e703-e707` 自當時的 `main` 開 ← `--no-ff` 該波各 lane，擁有共用生成物的先合（第 1 波 e703；第 2 波 e704、e707；第 3 波 e705；第 4 波 e706），每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e703-e707` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。
2. 第 2–4 波由調節器開的新整合者照 `接手` 執行，lane 自前一波合併後的 `main` 開。

## Dispatch pins

- e703、e704、e705、e706、e707：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 654562b
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e703-e707 @ d23fa00）
- lane-status：primary（main ← integ/e703-e707 @ d23fa00）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，clean
### 已結案
- 第 4 波：E706（lane merge `7d6536af`）經 `integ/e703-e707` 合進 `main`，`done`。第 1 波：E703（`03135e8f`）；第 2 波：E704（`41428b90`）、E707（`956d727e`）；第 3 波：E705（`8c8f2286`），都是 `done`。五張票全部完成，沒有停票，沒有新發現要開票。
- lane 紀錄在 `.current/history/2026-12/e703/`、`e704/`、`e705/`、`e706/`、`e707/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀各 lane 的 merge。
- 給 E708：憲法 §6（`content/const-15-core-tail.md`）在第 16、17 行多了兩行，之後的內容往下移兩行；`test/context-budget.test.mjs` 的四個上限（6681、10064、20761、8374）等於實測值、沒有餘裕，改憲法就要跟著移。依內容找位置，不照票面行號。
- E706 還沒有在真的票上跑過一次 merge；依據是新測試讀送出的憲法與 SOP，以及 scratch repository 的實測。
- E706 沒有涵蓋的一點（不開票）：沒有文字要 code-reviewer 核對 merge 進來的 commit 就是 `Merge:` 行點名的那個，也沒有要它核對 lane 沒有第二次 merge；票的情境沒有要求。
- code-reviewer 對 E706 的 optional 意見（不開票）：目錄裡的檔案被改名到好幾個地方時，`git merge-tree` 會 exit 1 但不列出衝突路徑；清單仍完整，`docs/ticket-format.md` 的文字已涵蓋。
- code-reviewer 對 E705 的 optional 意見（不開票）：spec-workshop 的 *Start of the run* 只寫了 `precheck` 的 exit 0 與 1；record 讀不到時是 exit 2，不在 git repository 裡時是 exit 1 加一行 `conductor: refused`。
- code-reviewer 對 E704 的 optional 意見（不開票）：record 放在 primary 裡巢狀的另一個 repository 時仍照路徑判斷；版本比對是逐字比對，會轉換換行字元的 checkout 會被報成另一個版本。
- 整合者的觀察（不開票）：查不到 CI 時，補充規則 §5 的 CI 檢查指令仍印 `CI-CHECK PASSED`、exit 0（放行，不是綠燈）；加 `--strict` 才會失敗。本清單第 2 波起的 CI 結論都以 `gh run list --commit <sha>` 讀到的 run 為準。
### 待人類決定
- 什麼時候發版：6.0.1 之後合進 `main` 的票都還沒發版，含 E703–E707。本清單沒有待人工驗收的票，不會擋發版。
- 要不要開下一波：本清單沒有下一波；E708 已核准（`docs/discussions/2026-12-24-agc-introduces-itself.md`），它相依的 E703、E706、E707 都已完成，還沒有 fan-out 清單。
- 要不要補短流程的缺口（E701 的清單帶過來）：走短流程的票沒有波次表，所以每次 fan-out 都要人類另外核准清單。要補就另外開票。
- 重啟還開著的 session 的 MCP server：重啟之後 `/clear` 過的對話才拿得到整份憲法與 §6 的新文字（補充規則 §5）。
- 這次執行沒有把任何 pull request 當成人類的回答。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-24 | 人類 | 核准票檔 E703–E707、波次表（4 波，在 E702 合併之後）、Q1–Q10 與 *Settled while cutting* 各點，含第二次審查的改動與 E707 改過的一行 | `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md`（`## Approval`，spec-workshop 核准），commit `84822254` |
| 2026-12-24 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（5 張票），核准的 3 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e702.md` | 本整合者 session |
| 2026-12-24 | 整合者 | 派工：清單經 PR #486 合進 `main`（merge `3c5866bb`），`base:` 改為該 sha；Stage 3 核對 1–3 通過（票的允許路徑、`docs/lane-protocol.md`、補充規則與派工 prompt 點名的腳本都在；完成定義每列有票；build 無差異；信箱 e703 建好、監看 baseline 0）；`lane-launch.mjs` 啟動第 1 波 | 本檔 |
| 2026-12-24 | 整合者 | cut 預審：e703（T-E703-01..06，S1–S6，lane commit `df657127`）`close`；`check --cut` 0 out of bounds，沒有追加情境；略過 architect；另外同意移除 `test/prompt-state-footer.test.mjs` 裡檢查 120 秒時間窗的一條測試（時間窗隨 Q1 消失） | e703 to-integrator#2 |
| 2026-12-24 | 整合者 | lane 驗證：e703 @ `aec33257`，CI run 51607239110 綠，`fanout check` 42 檔 0 out of bounds，T-E703-01..06 的 PASS 證據相符（第 1 輪通過，全套 5326/5326），票檔只動 `status:` 與 `Verification:` 行，S6 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現 | e703 to-integrator#5 |
| 2026-12-24 | 整合者 | 合併第 1 波：整合 branch 自 `main` @ `3c5866bb` 開，`--no-ff` 合併 e703 `03135e8f`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、S6 的指令 exit 0；整合層 CI run 51608244730 綠；`finish --shipped` 沒有配號、沒有新發現 | 本整合者 session |
| 2026-12-24 | 整合者 | 派工第 2 波：接手核對 `handoff --check` exit 0（3 項 MOVED，沒有 DIFF），找不到新的人類回答，`cap` 0／10；Stage 3 核對通過（`validate`、兩張票的 `check-tickets` 0 問題、`check:agent-map`、build 無差異、擁有欄的檔案都在或標明新建、信箱 e704 與 e707 建好、監看 baseline 0）；`lane-launch.mjs` 自 `main` @ `1098b2f1` 啟動 e704、e707 | 本整合者 session |
| 2026-12-24 | 整合者 | cut 預審：e704（T-E704-01..03，S1–S9，lane commit `bcd12ff5`）`close`；`check --cut` 0 out of bounds；追加情境 S8（不能做的檢查不遮住其他原因）、S9（record 在 primary checkout 之外）；略過 architect | e704 to-integrator#1 |
| 2026-12-24 | 整合者 | cut 預審：e707（T-E707-01、T-E707-02，S1–S3，lane commit `67484f62`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；略過 architect | e707 to-integrator#2 |
| 2026-12-24 | 整合者 | lane 驗證：e707 @ `ecd91b3f`，CI run 51618399656 綠，`fanout check` 14 檔 0 out of bounds，T-E707-01、T-E707-02 的 PASS 證據相符（第 1 輪通過，全套 5328/5328），票檔只動 `status:` 與 `Verification:` 行，S3 的指令、`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e707 to-integrator#5 |
| 2026-12-25 | 整合者 | lane 驗證：e704 @ `30eb04b5`，CI run 51621009971 綠，`fanout check` 21 檔 0 out of bounds，T-E704-01..03 的 PASS 證據相符（第 1 輪因 S9 漏了 primary 資料夾底下的 worktree 退回，第 2 輪通過，全套 5334/5334），票檔只動 `status:`、`Verification:` 行與 `## Added during build`，S6 的指令、`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e704 to-integrator#7 |
| 2026-12-25 | 整合者 | 合併第 2 波：整合 branch 自 `main` @ `1098b2f1` 開，`--no-ff` 依序合併 e704 `41428b90`、e707 `956d727e`，都沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、`check:bookkeeping`、E704 S6 與 E707 S3 的指令 exit 0；整合層 CI run 51621899036 綠；`finish --shipped` 兩條都沒有配號、沒有新發現 | 本整合者 session |
| 2026-12-25 | 整合者 | 派工第 3 波：接手核對 `handoff --check` exit 0（3 項 MOVED，沒有 DIFF），找不到新的人類回答，`cap` 0／10；Stage 3 核對通過（`validate`、E705 的 `check-tickets` 0 問題、`check:agent-map`、build 無差異、擁有欄的檔案都在或標明新建、S4 的指令仍是 exit 1、信箱 e705 建好、監看 baseline 0）；`lane-launch.mjs` 自 `main` @ `5b0133ed` 啟動 e705 | 本整合者 session |
| 2026-12-25 | 整合者 | cut 預審：e705（T-E705-01..05，S1–S4，lane commit `5d93fe63`）`close`；`check --cut` 0 out of bounds，沒有追加情境；spec 的文字套到目前檔案上，定位點各只出現一次，`docs/agent-map.md` 引用兩份 SOP 的行號都對得上；略過 architect | e705 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e705 @ `643b5a88`，CI run 51631077878 綠，`fanout check` 25 檔 0 out of bounds，T-E705-01..05 的 PASS 證據相符（第 1 輪通過，全套 5339/5339），兩份 SOP 與 `docs/agent-map.md` 和預審過的 spec 逐字相同，票檔只動 `status:` 與 `Verification:` 行（E481、E559、E622 各一行標題文字），S4 的指令、`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e705 to-integrator#4 |
| 2026-12-25 | 整合者 | 合併第 3 波：整合 branch 自 `main` @ `5b0133ed` 開，`--no-ff` 合併 e705 `8c8f2286`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、`check:bookkeeping`、E705 S4 的指令 exit 0；整合層 CI run 51632069383 綠；`finish --shipped` 沒有配號、沒有新發現 | 本整合者 session |
| 2026-12-25 | 整合者 | 派工第 4 波：接手核對 `handoff --check` exit 0（3 項 MOVED，沒有 DIFF），找不到新的人類回答，`cap` 0／10；Stage 3 核對通過（`validate`、E706 的 `check-tickets` 0 問題、`check:agent-map`、build 無差異、擁有欄的檔案都在或標明新建、S5 的指令仍是 exit 1、信箱 e706 建好、監看 baseline 0）；`lane-launch.mjs` 自 `main` @ `654562b3` 啟動 e706 | 本整合者 session |
| 2026-12-25 | 整合者 | cut 預審：e706（T-E706-01..05，S1–S6，lane commit `04d0f586`）`close`；`check --cut` 0 out of bounds，沒有追加情境；spec 的文字套到目前檔案上，定位點各只出現一次，`docs/agent-map.md` 引用四個改動檔的行號都對得上；憲法 §6 多 453 tok（票面估約 420）；略過 architect | e706 to-integrator#1 |
| 2026-12-25 | 整合者 | cut 第 2 輪預審：e706（T-E706-01..06，lane commit `ce26a49e`）`close`；第 1 輪審查退回的原因是 `docs/ticket-format.md` 給作者的指令在檔案改名時會漏路徑，pm 改正 spec 的文字並加 T-E706-06；`check --cut` 0 out of bounds；整合者在 scratch repository 實測，新指令沒有漏路徑 | e706 to-integrator#6 |
| 2026-12-25 | 整合者 | lane 驗證：e706 @ `978bff44`，CI run 51643077805 綠，`fanout check` 34 檔 0 out of bounds，T-E706-01..06 的 PASS 證據相符（第 1 輪因文件的列路徑指令漏了改名的檔案退回，第 2 輪通過，全套 5344/5344），憲法、SOP 與文件的文字和預審過的 spec 逐字相同，票檔只動 `status:` 與 `Verification:` 行，S5 的指令、`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e706 to-integrator#8 |
| 2026-12-25 | 整合者 | 合併第 4 波並結案：整合 branch 自 `main` @ `654562b3` 開，`--no-ff` 合併 e706 `7d6536af`，沒有衝突，merge-invariants PASS；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`agc check`、`check-tickets`、`check:bookkeeping`、E706 S5 的指令 exit 0；整合層 CI run 51643828263 綠；`finish --shipped` 沒有配號、沒有新發現；沒有後續波次，清單結案 | 本整合者 session |
