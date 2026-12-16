# Fan-out: E594、E595、E596（stack pack）
base: 8ea7111c    integration branch: integ/e594-e596
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：第 1 波（E594）經 PR #386、第 2 波（E595）經 PR #387 進 `main`；第 3 波（E596）人類裁定延後（2026-12-16），開工前提 R21 的 `docs/drafts/stack-apple-source.md` 尚未進 `main`；下一個要開的仍是第 3 波（E596）。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-15-stack-pack.md」，2026-12-15）。票面以 `docs/tickets/E594.md`、`docs/tickets/E595.md`、`docs/tickets/E596.md` 與討論紀錄的裁定 R1–R23 為準、不重開。三個波次，每波一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-15）

- `main` = `origin/main` = `61807415`（PR #384，E594 修正已合進）；`git status` 乾淨。`target` 取自 `agc-conductor.json` 的 `main`。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有本地或 remote 的 `feat/*`、`integ/*` branch。
- primary handoff 停在 `release-cd-v5.3.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。
- 已結案清單：`specs/fanout-*.md` 中狀態行以 `狀態：已結案` 開頭的只有 `specs/fanout-e591-e593.md`，與本清單同一 commit 刪除。

### 讀者測試

- 整合者，2026-12-15，在 `61807415`，以 grep 核對（程式改動，未 trial）。
  - E594：讀三份 SOP 的 `test/` 檔中，比對要搬進槽的原文（`npx tsc`、`mypy`、`cargo check`、注入類例子、`SCSS`、`getBoundingClientRect`、`playwright`、`pytest`、`npm test`、覆蓋率句、`headless`、`kitchen-sink`、各讀檔步驟標題）的共 16 個檔；在允許路徑外的 7 個（`ac-execution`、`e123b9-lane-flip`、`e394-release-sop`、`e405-release-runner`、`eval-assertions`、`phase-0-5-sop`、`verify-release`）命中的都是註解、release-engineer SOP、architect SOP，或 `phase-0-5-sop:80` 的 `4. Read the relevant`（票面要求 token 不放行首，維持綠）。整段比對 served SOP 的 `skill-manifest`、`e469`、`e478` 都在允許路徑內；compose golden 只比 constitution。
  - 會掃 `content/*.md` 每個檔的測試（`e385`、`e434:729`、`e438`、`e440`、`e453`、`e92`）：新的 `content/stack-default.md`、`content/stack-apple.md` 是平放檔（R16，不開子目錄）；它們套的是禁止規則，搬過去的原文本來就在 `content/skill-*.md` 通過同樣的掃描。`e434:729` 比對反引號 gate code 的出現位置：pack 不得以反引號寫 gate code，寫進 e594、e596 的範圍切線。
  - E595：讀 `TICKET_FIELDS`／`templates/ticket.md`／`docs/ticket-format.md` 的 18 個測試檔中，整段比對的只有票面列的 `e422-ticket-file`、`e422-ticket-format-doc`（都在允許路徑內）；其他命中的是 spec-workshop SOP 引用兩檔路徑的句子，E595 不改。
  - SOP 的組裝路徑只有 `prompts/build.ts:540` 與 `tools/role.ts:108` 兩處 `expandPartials`；`bin/agent-governance-context.mjs` 只組 coordinator／lite，`scripts/capture-constitution-golden.mjs` 只取 constitution。
- 共用生成物（補充規則 §2）：`content/**`、`test/context-budget.test.mjs`、`docs/agent-map.md` 第 1 波只歸 e594；`docs/agent-map.md` 第 2 波歸 e595（擁有生成來源 `tools/role.ts`）；`content/stack-apple.md` 第 3 波歸 e596。`docs/config.md`、`prompts/build.ts`、`tools/role.ts`、`prompts/stack-manifest.ts` 由 e594、e595 分別擁有，不同波，不衝突。
- `dist/**`：e594、e595 改 `dist/prompts/*`、`dist/tools/*`；e596 不改 `dist/`。
- 人工驗證：E594、E595 是 `needs device or person: no`；E596 是 `yes`（R15：有人在裝好完整 Xcode 的 Mac 上以 apple pack 跑一次 sr-engineer → code-reviewer），lane 會停在 `awaiting manual verification`，由人類在整合者 session 驗收（5a）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e594 | E594 | feat/e594-stack-pack-slots | ../agent-governance-mcp-lanes/e594 | `prompts/build.ts`、`prompts/stack-manifest.ts`、`tools/role.ts`、`tools/config.ts`、`content/stack-default.md`、`content/skill-sr-engineer.md`、`content/skill-qa-engineer.md`、`content/skill-code-reviewer.md`、`docs/config.md`、`docs/agent-map.md`、`CLAUDE.md`、`scripts/measure-context-cost.mjs`、`dist/prompts/*`、`dist/tools/*`、`test/e594-*.test.mjs`、`test/fixtures/e594/*`、`test/skill-manifest.test.mjs`、`test/e469-install-path.test.mjs`、`test/e478-switch-role-install.test.mjs`、`test/context-budget.test.mjs`、`test/e499-batch-rebaseline.test.mjs`、`test/e438-origin-fenced-labels.test.mjs`、`test/e20-e21-crash-resilience.test.mjs`、`test/e426-ticket-scenarios-fixed.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e118-reviewer-ac-completeness.test.mjs`、`test/e557-short-review-report.test.mjs`、`test/e556-fields-schema.test.mjs`、`test/e380-qa-suite-result-sop.test.mjs`、`test/e391-prompt-audit-stale-facts.test.mjs`、`specs/e594-*.md`、`.current/e594/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、其他 `content/**`、`test/fixtures/compose-golden/**`、`tools/ticket-file.ts`、`templates/**`、`bin/**`、其他 `scripts/**`、其他 `test/**` | 做：E594——三份 SOP 十個具名槽 `{{STACK:<slot>}}`（sr-engineer `references`、`geometry-read`、`render-self-check`、`build-check`、`security-checks`；qa-engineer `references`、`test-runner`；code-reviewer `references`、`coverage`、`suite-run`），`content/stack-default.md` 放現行文字、不選 stack 時兩條路徑組出的 SOP 逐字不變；workspace `.current/stack-<name>.md` 覆蓋或新增；缺槽中性句（`references` 留空）；找不到 pack 或名稱不合規則時中性句加一行警告、不讀檔；`defaultStack` 設定鍵與 `docs/config.md` 列與說明；兩條路徑都展開、served text 無 `{{STACK:`；地圖用 `npm run agent-map` 重產（S1–S10，裁定 R1–R4、R6、R8–R13、R16、R17、R19、R22、R23）。`references` token 放行尾、不放行首（`test/phase-0-5-sop.test.mjs:80` 維持綠）；pack 不以反引號寫 gate code。不做：票檔 `stack:` 欄（E595）；apple pack（E596）；architect、release-engineer 的槽（E597） | 無 | 1 |  |
| e595 | E595 | feat/e595-ticket-stack-field | ../agent-governance-mcp-lanes/e595 | `bin/agc-init.mjs`、`tools/ticket-file.ts`、`scripts/check-tickets.mjs`、`templates/ticket.md`、`docs/ticket-format.md`、`docs/config.md`、`prompts/stack-manifest.ts`、`prompts/build.ts`、`tools/role.ts`、`docs/agent-map.md`、`dist/prompts/*`、`dist/tools/*`、`test/e595-*.test.mjs`、`test/e422-ticket-file.test.mjs`、`test/e422-ticket-format-doc.test.mjs`、`specs/e595-*.md`、`.current/e595/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、其他 `scripts/**`、其他 `test/**` | 做：E595——票檔選填欄 `stack:` 進 `TICKET_FIELDS`、範本、格式文件；票檔檢查器對找不到 pack 或名稱不合規則的 stack 報錯；組裝時票檔 `stack:` 優先於 `defaultStack`；`agc feature start` 在複製 `.current/.config.json` 的同一條件下也複製 primary 的 `.current/stack-*.md`（裁定 R3、R13、R17、R19、R20）。地圖若引用行號移動，用 `npm run agent-map` 重產。不做：pack 內容；E594 的槽與展開規則 | e594 | 2 |  |
| e596 | E596 | feat/e596-apple-stack-pack | ../agent-governance-mcp-lanes/e596 | `content/stack-apple.md`、`test/e596-*.test.mjs`、`docs/config.md`、`specs/e596-*.md`、`.current/e596/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`CHANGELOG.md`、`docs/backlog.md`、其他 `content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`docs/agent-map.md`、`dist/**`、`prompts/**`、`tools/**`、`bin/**`、`scripts/**`、其他 `test/**` | 做：E596——內建 `content/stack-apple.md` 填滿十個槽（`references` 依底稿，底稿未列則留空），涵蓋 R14 各項，以 `docs/drafts/stack-apple-source.md` 為底稿（裁定 R14、R15、R21）。開工前提：人類已 commit 去除專案名與內部細節的 `docs/drafts/stack-apple-source.md`；不存在就不開工，第 3 波派工前由整合者以 `git ls-files` 核對。pack 不以反引號寫 gate code。device-or-person 驗證停在 `awaiting manual verification`，人類驗收後照 5a 記 `驗收 E596` 列。不做：aws pack（E598）；改其他 SOP | e595 | 3 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：三張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- **`content/**`、`test/context-budget.test.mjs`**：第 1 波歸 e594；第 3 波 e596 只擁有新檔 `content/stack-apple.md`。
- **`docs/agent-map.md`**：第 1 波歸 e594、第 2 波歸 e595（兩者都擁有生成來源 `tools/role.ts`），分在不同波次（補充規則 §2）。
- `docs/config.md`：三條 lane 都改，各在不同波。
- lane bookkeeping：`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e594-e596.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內（E594 檔案多，PM 要拆成多個 task）。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題，停下來回報。
- 要試改再丟棄，用 `agc trial`（`node bin/agc-init.mjs trial`）；不用 `git checkout --`（憲法 §6 禁止）。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e594`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 不選 stack 時三份 SOP 兩條路徑逐字不變（E594 S1） | e594 | ✓（第 1 波） |
| pack 替換十個槽、缺槽中性句、`references` 缺槽留空（E594 S2、S3、S10） | e594 | ✓（第 1 波） |
| 找不到 pack 或名稱不合規則：中性句加一行警告、不讀檔（E594 S4、S7） | e594 | ✓（第 1 波） |
| workspace pack 覆蓋內建、內建 pack 填滿每個槽、served text 無 `{{STACK:`（E594 S5、S6、S8） | e594 | ✓（第 1 波） |
| `check:md-tables`、`check:agent-map` exit 0（E594 S9；E595、E596 改 `docs/config.md` 時同） | e594、e595、e596 | ✓（各自波次） |
| 票檔 `stack:` 欄、檢查器報錯、票檔優先於 `defaultStack`、`feature start` 複製 `.current/stack-*.md`（E595 全部情境） | e595 | ✓（第 2 波） |
| 內建 apple pack 填滿十槽、涵蓋 R14、人類在 Mac 上驗收（E596 全部情境） | e596 | ✓（第 3 波） |
| 合併後 `npm audit --audit-level=high`、`agc check`、`check:md-tables`、`check:agent-map` exit 0、CI 綠 | 整合者（5b，每波） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c，每波） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 3 波結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。backlog E597、E598 依裁定 R18 只記列、不在本清單。

## 合併順序

1. 第 1 波：`integ/e594-e596` 自當時的 `main` 開 ← `--no-ff` e594，merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e594 --shipped --base integ/e594-e596` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：由調節器開的新整合者照 `接手` 執行；e595 自第 1 波合併後的 `main` 開，同樣步驟。
3. 第 3 波：同上；派工前核對 `git ls-files docs/drafts/stack-apple-source.md` 有輸出（R21），沒有就不開工、交人類。

## Dispatch pins

- e594、e595、e596：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 05d2e55
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（docs/2026-12-16-e596-defer）
- lane-status：primary（docs/2026-12-16-e596-defer）release-cd-v5.3.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E594 經 PR #386 進 `main`（紀錄 `.current/history/2026-12/e594/`）。
- 第 2 波：E595 經 PR #387 進 `main`（merge `05d2e55b`，紀錄 `.current/history/2026-12/e595/`）；lane 層 CI run 49552267606、整合層 CI run 49553511476 皆綠。
- 第 3 波（E596）未開：接手核對 `handoff --check` exit 0（0 DIFF、3 MOVED），但 `git ls-files docs/drafts/stack-apple-source.md` 無輸出，任何 ref 都沒有此檔；人類裁定延後。未建 lane、未建信箱、未跑啟動器、無新發現。
- 查證：唯一相符的 adopter（同一 repo 有 Python 伺服器與 SwiftUI 客戶端）其 SwiftUI 票尚未開工（缺完整 Xcode），R15 所說「實際用過的 Apple 指引」目前不存在；整理底稿時須去除專案名、Xcode 專案與 scheme 名、個人硬體與系統版本、內部架構與票號。
### 待人類決定
- 第 3 波開工前提（裁定 R21）：adopter 實際跑過 Apple 指引後，人類 commit 去除專案名與內部細節的 `docs/drafts/stack-apple-source.md` 並經 PR 合進 `main`，再由調節器開新整合者照 `接手` 開第 3 波；或另行裁定把 E596 移出本清單、結案。
- 是否發版：E594、E595 合進 `main` 後未發版。
- 合併後要重啟 primary 的 MCP server（補充規則 §5），`{{STACK:}}` 展開與票檔 `stack:` 查找才會生效。
- 審查 recommended／optional 要不要開票（整合者不開）：第 1 波 `docs/config.md` 未說明 `render-self-check` 槽停在 SOP 收尾的括號內、`scripts/measure-context-cost.mjs` 重複 `loadPack`；第 2 波 `test/e595-ticket-stack-field.test.mjs` 開頭註解過長、`bin/agc-init.mjs` 壞 symlink 時整批 pack 不複製、`tools/ticket-file.ts` 常數位置。
- 舊 drift：primary 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），交人類手動或下次 release 加進 `driftBaselineIds`。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-15 | 人類 | 波次表（第 1 波 E594、第 2 波 E595 依賴 E594、第 3 波 E596 依賴 E595）、裁定 R1–R23、票檔 E594、E595、E596；E594 修正（playwright 方法搬入 `render-self-check`、S2 加檢查 `playwright`、整檔覆蓋不吃 pack 的說明） | `docs/discussions/2026-12-15-stack-pack.md`（*核可* 兩列，spec-workshop 核准），PR #383 merge `9917028a`、PR #384 merge `61807415` |
| 2026-12-15 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 2 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）。三張票各一條 lane，無併 lane、無拆票 | 本檔；`docs/discussions/2026-12-15-stack-pack.md` |
| 2026-12-15 | 整合者 | 派工：清單經 PR #385 合進 `main`（merge `8ea7111c`），同一 commit 刪掉狀態行為 `狀態：已結案` 的 `specs/fanout-e591-e593.md`；`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過（第 1 波）：e594 擁有欄的既有檔在 `8ea7111c` 都在（`prompts/stack-manifest.ts`、`content/stack-default.md`、`test/e594-*`、`test/fixtures/e594/*`、`specs/e594-*` 為新檔），票面行號（`content/skill-sr-engineer.md:19-38`、`content/skill-qa-engineer.md:33,51`、`content/skill-code-reviewer.md:71-82`、`prompts/build.ts:540`、`tools/role.ts:108`）與現況一致，`check:agent-map` exit 0；完成定義每列都對到票；信箱 `e594` 建立並 armed（baseline 0）；第 1 波由啟動器開 | 本檔 |
| 2026-12-15 | 整合者 | cut 預審：e594 E594 cut（`730e32a4`，T-E594-01..08）`fanout check --cut` exit 0、0 越界；S1–S10 每條都有實作 task、每個 task 在 `task_size` 內、無 schema 變更、非 design-armed、Gate Summary 無選項或 needs human ruling 項，回 `close`。接受 PM 註記：e118、e557 的 code-reviewer 原始檔位元組上限重訂為實測大小（served text 依 S1 逐字不變，e557 S6 的「小於 E557 前」仍成立）；step 6 的「verify all three」字樣留在範圍外 | e594 to-integrator#2、to-lane#1 |
| 2026-12-15 | 整合者 | 5a：e594 回報核對通過——`feat/e594-stack-pack-slots` @ `f2975219`、`fanout check` 58 檔 0 越界、證據 APPROVED（T-E594-01..08）、worktree 乾淨、無新發現；sr_return 0、review_round 0；CI run 49536193103 綠；回 `close`。recommended（`docs/config.md:180` 未說明 `render-self-check` 槽停在 SOP 收尾的括號內）與 optional（`scripts/measure-context-cost.mjs` 重複 `loadPack`）只列入波次報告、不開票 | e594 to-integrator#6、to-lane#2 |
| 2026-12-15 | 整合者 | 5b：`integ/e594-e596` 自 `main` `8ea7111c` 開，`--no-ff` 合 e594（`91c0932e`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 皆 exit 0（`agc check` 有 8 則註解長度建議，advisory）。roll-up：e594 8 task、hop 4／14、review_round 0／4、sr_return 0。backlog：E594 標 done | 本檔 |
| 2026-12-15 | 整合者 | 接手第 2 波：`fanout.mjs handoff --check` exit 0（0 DIFF、3 MOVED，皆為 PR #386 合併）。Stage 3 核對 1–3 通過：e595 擁有欄的既有檔在 `main` `87b24766` 都在，票面行號只有 `resolveTicketDir` 由 `tools/config.ts:580` 移到 `:589`（E594 所致，不影響票意）；整段比對的測試只有允許路徑內的 `e422-ticket-file`、`e422-ticket-format-doc`；`check:agent-map` exit 0；信箱 `e595` 建立並 armed（baseline 0）；由啟動器自 `main` `87b24766` 開 | 本檔 |
| 2026-12-15 | 整合者 | cut 預審：e595 E595 cut（`48dd84a6`，T-E595-01..03、-05、-06；-04 void）`fanout check --cut` exit 0、0 越界；S1–S7 每條都有實作 task、每個 task 在 `task_size` 內、無 schema 變更、非 design-armed、Gate Summary 無選項或 needs human ruling 項，回 `close`。接受 PM 的放置決定：`resolveTicketStack` 放 `prompts/build.ts`（放 `tools/ticket-file.ts` 會讓禁止欄的兩個測試變紅，PM 試跑查證） | e595 to-integrator#1、to-lane#1 |
| 2026-12-15 | 整合者 | 5a：e595 回報核對通過——`feat/e595-ticket-stack-field` @ `da7c3a43`、`fanout check` 33 檔 0 越界、證據 APPROVED（T-E595-01、-02、-03、-05、-06）、worktree 乾淨、無新發現、共享生成物未動；sr_return 0、review_round 0；CI run 49552267606 綠；回 `close`。recommended（`test/e595-ticket-stack-field.test.mjs` 開頭註解過長）與 optional（`bin/agc-init.mjs` 壞 symlink 時整批 pack 不複製；`tools/ticket-file.ts` 常數位置）只列入波次報告、不開票 | e595 to-integrator#3、to-lane#2 |
| 2026-12-15 | 整合者 | 5b：`integ/e594-e596` 自 `main` `87b24766` 重開，`--no-ff` 合 e595（`b1c41b4`），merge-invariants PASS、無衝突、無需 code-reviewer 審的解衝突；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 皆 exit 0。roll-up：e595 5 task（1 void）、hop 4／14、review_round 0／4、sr_return 0。backlog：E595 標 done，E594 改記 PR #386 | 本檔 |
| 2026-12-16 | 人類 | 第 3 波（E596）延後：開工前提 R21 的 `docs/drafts/stack-apple-source.md` 不在 `main` `05d2e55b`；不開 lane、不改已核准波次，清單維持下一波為第 3 波。接手核對 `handoff --check` exit 0（0 DIFF、3 MOVED） | 整合者 session（接手第 3 波），調節器信箱 to-lane#86 |
