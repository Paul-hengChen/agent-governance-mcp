# Fan-out: spec-workshop 查證規則與獨立審票（E480–E482，一個波次）
base: 26c07934    integration branch: integ/e480
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-01。三個波次都已合進 `integ/e480`，以本清單的 PR 合進 `main`：第 1 波 e480（E480、E481、E482，merge `c152485`）、第 2 波 e481（E481 兩個測試名，merge `43ef4d9`）、第 3 波 e484（E484 cross-spawn 升級，merge `5f986d8`）。不發版。** 每張票 code-reviewer PASS、review_round 0；每次合併後 merge-invariants PASS、`npm run build` 無多餘 `dist/` 差異；最後 `npm audit --audit-level=high` exit 0、`npm run check:bookkeeping` exit 0。

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-11-30-spec-workshop-ticket-review.md」，2026-11-30）。票面以討論紀錄的裁定 Q1–Q23 與票檔 `docs/tickets/E480.md`、`E481.md`、`E482.md` 為準，不重開；波次表在 spec-workshop 核准（討論紀錄 *Approval* 四列，PR #242 merge `26c07934`）。本清單一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-11-30）
- `main` = `origin/main` = `26c07934`（PR #242）。`git worktree list`：只有 primary；`git status` 乾淨。`specs/fanout-conductor-s9.md` 已結案（第 2、3 波已合併，PR #231、#234），符合裁定 Q10。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`，沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`step` = `integrator-open`、第 1 波。

### 讀者測試（測試影響以實跑為準）
- 實跑出處：討論紀錄 *Q17 重跑*（`origin/main` `b17da215`，完整 `npm test`）與 *審票* 第三列（審票者以完整 `npm test` 實跑三張票的代表性修改）。`b17da215..26c07934` 只改 `docs/backlog.md`、討論紀錄與三張票檔，不動程式與測試，實跑結果在派工 base 仍成立。
- 紅的測試全部在擁有欄內：E480 — `test/context-budget.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e445-spec-workshop-questioning.test.mjs`、`test/e462-stale-comments-wording.test.mjs`；E481 — 另加 `test/e178a-integrator-role.test.mjs`、`test/e392-subagent-templates.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/e466-prompt.test.mjs`、`test/skill-frontmatter.test.mjs`、`test/subagent-templates.test.mjs`；E482 — `test/e428-tracker-mirror.test.mjs`（integrator SOP 雜湊）。
- 整合者另查整段比對 integrator SOP 的測試：`test/fixtures/` 無含 `Skill: integrator` 的 golden；以 `createHash` 比對的只有 `test/e428-tracker-mirror.test.mjs`（`test/e425-stop-ticket-batch.test.mjs` 的雜湊是暫存目錄快照，不是 SOP）。compose goldens 不含 spec-workshop、integrator SOP。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e480 | E480、E481、E482 | feat/e480-ticket-review | ../agent-governance-mcp-lanes/e480 | `content/skill-spec-workshop.md`、`content/skill-ticket-reviewer.md`（新）、`content/skill-integrator.md`、`prompts/ticket-reviewer.ts`（新）、`tools/registry.ts`、`tools/role.ts`、`dist/prompts/ticket-reviewer.*`（新）、`dist/tools/registry.*`、`dist/tools/role.*`、`templates/claude-code-agents/ticket-reviewer.md`（新）、`CLAUDE.md`、`README.md`、`docs/architecture.md`、`docs/install.md`、`CONTRIBUTING.md`、`test/context-budget.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e445-spec-workshop-questioning.test.mjs`、`test/e462-stale-comments-wording.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e392-subagent-templates.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/skill-frontmatter.test.mjs`、`test/subagent-templates.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e443b-served-text.test.mjs`、`test/skill-manifest.test.mjs`、`test/e466-*.test.mjs`、`test/e478-*.test.mjs`、`test/e480-*.test.mjs`（新，qa 定名）、`test/e481-*.test.mjs`（新，qa 定名）、`test/e482-*.test.mjs`（新，qa 定名）、`specs/e480-*.md`、`.current/e480/**`、`qa_reports/`、`review_reports/` | `content/**` 除上列；其他 `.ts` 原始碼（`tools/**` 除上列、`gates/**`、`schema/**`、`guards/**`、`prompts/**` 除 `ticket-reviewer.ts`、`bin/**`、`lib/**`、`transport/**`、`index.ts`）；其他 `dist/**`；`templates/**` 除上列；`test/fixtures/compose-golden/**`；其他 `test/**`；`AGENTS.md`、`.antigravityrules`；`docs/**` 除上列與本 lane 自己的票檔；`scripts/**`；`package.json`、`package-lock.json`；`NEW-TICKETS.md` | 做：照三張票的情境與 Context——E480 改 spec-workshop SOP（Q4、Q5、Q21）；E481 加 ticket-reviewer（Q1–Q3、Q6–Q9、Q14–Q16、Q18–Q21），第 15 個 prompt、`tw_switch_role` 列舉加一；E482 改 integrator SOP Stage 1 step 1（Q22）。不做：重開裁定；ticket-reviewer 成為 `agent_id` 角色或加轉移；改 fan-out 檢查工具本身；E481 模型行為的自動情境（Q16） | 無 | 1 |  |
| e481 | E481 | feat/e481-test-names | ../agent-governance-mcp-lanes/e481 | `test/e481-ticket-reviewer.test.mjs`、`specs/e481-*.md`、`.current/e481/**`、`qa_reports/`、`review_reports/` | 其他所有檔案：`content/**`、所有 `.ts` 原始碼與 `dist/**`、`templates/**`、其他 `test/**`（含 `test/fixtures/**`）、`scripts/**`（含 `scripts/scenario-results-node.mjs`、`scripts/check-scenario-tests.mjs`）、`docs/**` 除本 lane 自己的票檔、`CLAUDE.md`、`README.md`、`CONTRIBUTING.md`、`AGENTS.md`、`.antigravityrules`、`package.json`、`package-lock.json`、`NEW-TICKETS.md` | 做：`test/e481-ticket-reviewer.test.mjs` 的 S2、S3 兩個測試名拿掉雙引號（例如 `tw_switch_role(ticket-reviewer)`），測試內容不變；`docs/tickets/E481.md` S2、S3 的 Verification 行同步成新名（隱含 bookkeeping）；收工前以 `node --test --test-reporter=junit --test-reporter-destination=<暫存檔> test/*.test.mjs` 產生結果，再跑 `node scripts/check-scenario-tests.mjs --results <暫存檔>` 要 exit 0。不做：修 `scripts/scenario-results-node.mjs`（E483）；改任何斷言或其他測試名 | 無 | 2 |  |
| e484 | E484 | feat/e484-cross-spawn | ../agent-governance-mcp-lanes/e484 | `package-lock.json`、`docs/dependency-advisories.md`、`specs/e484-*.md`、`.current/e484/**`、`qa_reports/`、`review_reports/` | 其他所有檔案：`package.json`、所有原始碼與 `dist/**`、`content/**`、`templates/**`、`test/**`、`scripts/**`、`docs/**` 除 `docs/dependency-advisories.md`、`CLAUDE.md`、`README.md`、`CONTRIBUTING.md`、`AGENTS.md`、`.antigravityrules`、`NEW-TICKETS.md` | 做：只動 lockfile 把 cross-spawn 升到修正版（`npm update cross-spawn --package-lock-only`，`@modelcontextprotocol/sdk` 宣告 `^7.0.5`，7.1.x 在範圍內），在 `docs/dependency-advisories.md` 照既有格式新增 GHSA-ghv9-86vm-4v8m 一節（相依路徑、決定 upgrade、重審觸發條件）；`npm audit --audit-level=high` exit 0；全套測試綠。不做：`npm audit fix`（會拉動 SDK 與 hono 等其他套件）、改 `package.json` 或 `overrides`、處理其他 moderate／low advisory | 無 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一條 lane、三張票**（裁定 Q11、Q23）：三張票都要 re-pin `test/e428-tracker-mirror.test.mjs`，E480、E481 都改 `content/skill-spec-workshop.md` 與 `test/context-budget.test.mjs`；同一波只能由一條 lane 擁有。票內相依（E481 依賴 E480、E482 依賴 E481）以 `票` 欄順序保留。
- **共用生成物**：`content/**`（只限擁有欄列出的三份 SOP）與 `test/context-budget.test.mjs` 本波只在 e480；compose goldens 不動（不含這兩份 SOP），列禁止。
- **擁有欄 = 三張票 allowed paths 的聯集**，加上 lane bookkeeping（`specs/e480-*.md`、`.current/e480/**`、`qa_reports/`、`review_reports/`）；lane 自己的三張票檔是隱含 bookkeeping。
- **常設規則：無主紅檔直接劃給該 lane（沿用人類 2026-11-25 在 `specs/fanout-pre-v5-w2.md` 採用的規則）**：只因本 lane 改動而紅、不在擁有欄也不在禁止欄的測試檔，整合者在 cut 預審時核對（base 上綠、本 lane 改動下紅）後劃給該 lane，記一列 Decisions。該檔不在票的 allowed paths 內時批次 lane 會停票——以寫法避開為先。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫每個情境的測試與 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作、不改 qa 的測試；code-reviewer 裁判、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e480.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- **一條 lane、多張票**：每張票是一個 feature、一次 cut（一份 spec 只引一張票），各寫一份 `specs/e480-*.md`，依 E480 → E481 → E482 的順序做，每次 cut 各自送預審；前一張票 PASS 後才開下一張的 cut。每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- **base 已含前一張票**：E481 的 budget 上限、e428 sha、e445／e462 凍結文字都以 E480 改完後的樹重設；E482 的 e428 sha 以 E481 改完後的樹重設。每次 re-pin 留一行歷史註解（E445、E428 前例）。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試，標明是上表讀者還是新發現的；禁止欄的檔紅了是寫法問題。
- 新的 SOP 文字寫進 cut 的 Copy / Strings。`content/**` 隨套件發給每個 adopter：不得引用只在本 repo 存在的路徑或裸票號。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e480`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6）；收工前 grep 證據檔有沒有絕對路徑。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| spec-workshop 題目事實附出處、改輸出要找整段比對的測試（含短式）、核准前跑下游檢查工具（E480 S1–S5） | e480（E480） | ✓（第 1 波） |
| ticket-reviewer 註冊為第 15 個 prompt、`tw_switch_role` 送出其 SOP、opus 範本、檢查清單與結案規則、spec-workshop 核准前派遣、文件數量（E481 S1–S7） | e480（E481） | ✓（第 1 波） |
| 整合者 Stage 1 找整段比對的測試並核對 allowed paths（E482 S1–S2） | e480（E482） | ✓（第 1 波） |
| 合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、全套 CI 綠 | 整合者（5b） | ✓ |
| 每張票 done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 本清單結案時寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 只有該 lane 擁有的輸出；改了 `.ts` 就重啟 primary 的 MCP server。
- 上線後第一次實際切票即為 E481 模型行為的驗收（裁定 Q16，討論紀錄 *觀察*），不屬本清單。

## 合併順序
1. 第 1 波：`integ/e480` 自當時的 `main` 開 ← `--no-ff` e480，之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → `finish`（`--shipped --base integ/e480`）→ `fanout.mjs handoff --closing`、結案 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/e480`。

## Dispatch pins
- e484：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-12-01）。
- e481：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-12-01）。
- e480：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（整合者提案，沿用前幾波人類的選擇）。

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-11-30 | 人類 | 波次表（第 1 波 E480；E481 依賴 E480；E482 依賴 E481；三張票同一條 lane）、票檔與裁定 Q1–Q23；審票結果 `close` | `docs/discussions/2026-11-30-spec-workshop-ticket-review.md`（*Approval* 四列），commit `26c07934` |
| 2026-11-30 | 整合者 | Stage 1：一條 lane e480（E480、E481、E482），第 1 波；擁有欄 = 三張票 allowed paths 聯集加 lane bookkeeping；共用生成物只在本 lane；測試影響以討論紀錄的實跑為準，整合者另查整段比對 integrator SOP 的測試只有 e428 | 本檔 |
| 2026-11-30 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 2 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `26c07934` 之上） | 本檔 |
| 2026-11-30 | 整合者 | *Mid-wave base fix*：派工 base `26c07934` 不含本清單，manifest tier 第 2 項不成立；五個條件都成立（`cd502576` 在 `origin/main`、`owners` exit 0、lane ack HEAD `b057fe7` 且工作樹乾淨、`merge-tree` exit 0），把 `origin/main` merge 進 lane，merge `4a10e56`；merge-invariants PASS、build 無差異、audit exit 0 | e480 信箱 to-lane#1、to-integrator#1、to-lane#2 |
| 2026-11-30 | 整合者 | e480 的 E481 cut 預審 `close`（to-lane#4）：`test/e480-spec-workshop-sourcing.test.mjs`（E480 寫、不在 E481 allowed paths）逐位元組釘住 `## Short form` 與 step 5 末三句，PM 把 S6 四句放在 step 5 Figma 句之前、短式段落不動，由派遣句寫明「完整與短式流程都一樣」涵蓋短式。整合者判定符合 S6（When 是 done condition 與 short form 一起讀；行為要求不變，只是位置），不改 E480 測試、不停票。`check --cut` exit 0（27 token、0 越界） | e480 信箱 to-integrator#6、to-lane#4 |
| 2026-11-30 | 整合者 | e480 收工回報（to-integrator#10）核對通過並 `close`：`feat/e480-ticket-review` @ `19e06b0`（16 commit），工作樹乾淨；`fanout check --base origin/main` 69 檔、0 越界；證據 `review_reports/review_T-E480-01.md`、`review_T-E481-01.md`、`review_T-E482-01.md` APPROVED（covers 全部 task）；無 pending-tickets。lane 層 CI run 46409415377：test (22) 的 Test 步驟（全套）綠，唯一紅是 Check ticket scenario tests——E481 把 `test/e466-prompt.test.mjs` 的 S1 測試改名，`docs/tickets/E466.md:34` 仍引用舊名。該行在 lane 禁止欄內，lane 依信箱規則拒絕越界（to-integrator#11）；整合者接受為機械性跨票記帳，於 `integ/e480` 記帳 commit 只改那一行的測試名，以整合層 CI 全綠為準 | e480 信箱 to-integrator#10、#11、to-lane#6、#7 |
| 2026-12-01 | 整合者 | 整合層 CI 紅：`integ/e480` @ `30d4196`，run 46410416257，只有 Check ticket scenario tests 紅（Test 步驟全套綠）——E481 S2、S3 測試找不到。原因：`scripts/scenario-results-node.mjs` 只解碼一次 XML 實體，Node 的 junit reporter 把測試名裡的雙引號寫成 `&amp;quot;`，名字含雙引號的測試永遠對不上；E466 那一行的修正已生效（不再列出）。lane e480 已拆除，送人類裁定 | 本檔、run 46410416257 |
| 2026-12-01 | 人類 | 裁定 C：本波開第 2 波 lane e481 把 E481 S2、S3 的測試名改成不含雙引號並同步 E481 票檔 Verification 行，讓 PR 能過；工具解碼 bug 另開 E483（P2），排在本波之後、票檔由 spec-workshop 切。核准執行方案：e481 基於 `integ/e480`、approval 留空走 manifest tier、pins 全 opus、以 lane 啟動器開；合回、整合層 CI 全綠後開 PR | 整合者 session |
| 2026-12-01 | 整合者 | e481 cut 預審 `close`（to-lane#1）：Lanes 列的完成指令寫成 Node 內建 junit reporter 是整合者寫錯（其 classname 為 `test`，`check-scenario-tests.mjs` 以檔名加標題比對，一律找不到）；接受 PM 改用 CI 的寫法（`.github/workflows/ci.yml:34`：`--test-reporter=./scripts/scenario-results-node.mjs`）跑、`check-scenario-tests.mjs` exit 0。整合者以該 reporter 實跑確認 S2 名字仍輸出 `&amp;quot;`，E483 的診斷不變。`check --cut` exit 0（1 path、0 越界） | e481 信箱 to-integrator#1、to-lane#1 |
| 2026-12-01 | 整合者 | e481 收工回報（to-integrator#2）核對通過並 `close`：`feat/e481-test-names` @ `f02274d`（8 commit），工作樹乾淨，`fanout check --base ca0cefeb` 11 檔 0 越界，`review_reports/review_T-E481-01.md` 第 2 輪 APPROVED，無新發現；lane 層 CI run 46579272971 綠（含 Check ticket scenario tests）。合進 `integ/e480`（merge `43ef4d9`），merge-invariants PASS、build 無差異；`npm audit --audit-level=high` exit 1：新公布的 CRITICAL GHSA-ghv9-86vm-4v8m（cross-spawn 7.0.6，經 `@modelcontextprotocol/sdk` 帶入；本波未改 package 檔），`docs/dependency-advisories.md` 無處置，照憲法 §6 停下送人類 | e481 信箱 to-integrator#2、to-lane#2 |
| 2026-12-01 | 人類 | 裁定：開第 3 波插入 lane e484（E484，P1），基於 `integ/e480` 只動 lockfile 升級 cross-spawn 並在 `docs/dependency-advisories.md` 寫處置紀錄，合回後與本波一起開 PR；approval 留空走 manifest tier、pins 全 opus | 整合者 session |
| 2026-12-01 | 整合者 | e484 收工回報（to-integrator#5）核對通過並 `close`：`feat/e484-cross-spawn` @ `c511196`（6 commit），工作樹乾淨，`fanout check --base c2e720a4` 12 檔 0 越界，`package.json` 未動、lockfile 只動 cross-spawn 一個 entry（7.0.6→7.1.2），`review_reports/review_T-E484-01.md` APPROVED（covers T-E484-01..03），無新發現；lane 層 CI run 46588210458 綠。合進 `integ/e480`（merge `5f986d8`），merge-invariants PASS、build 無差異、`npm audit --audit-level=high` exit 0 | e484 信箱 to-integrator#5、to-lane#2 |

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 1cfd062
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/e480 @ ae27096）
- lane-status：primary（main ← integ/e480 @ ae27096）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 三個波次的 lane e480、e481、e484 都已合進 `integ/e480` 並 finish，以本清單的 PR 合進 `main`；lane 紀錄在 `.current/history/2026-11/e480/`、`.current/history/2026-12/e481/`、`.current/history/2026-12/e484/`。三條 lane 都沒有新發現，沒有未配號的發現。本波另開 E483（P2，CI 情境檢查解不開測試名裡的雙引號）待做。
### 待人類決定
- 要不要發 v5.x：E465、E466、E468、E469、E471–E479 之外，本清單的 E480、E481、E482、E484 也已合併未發版。
- E483（CI 情境檢查的解碼 bug）何時做：已寫進 backlog，排在本清單之後；票檔由 spec-workshop 切。
- 裁判與 lane 列出、未開票的 optional 項，要不要開票：spec-workshop 的短式段落沒有指回 step 5 的派審票者句；`test/e481-ticket-reviewer.test.mjs` 有一行斷言自己的常數、永不失敗；`agc check` 註解 advisory（新測試檔頭註解超過 7 行等）。
- 整合者建議（需人類裁定）：lane 的 `npm test` 不跑 CI 的票檔情境檢查，改名別張票引用的測試時 lane 與裁判都看不到紅；可讓 lane 收工前用 CI 的 reporter 跑 `scripts/check-scenario-tests.mjs`，或切票時把被改名測試所屬票檔列入 allowed paths。
- 要不要再開新的 fan-out：由人類決定。
### 進行中的背景工作
無
