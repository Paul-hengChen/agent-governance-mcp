# 2026-12-17 — researcher 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）與 `docs/discussions/2026-12-17-role-guide-design-auditor.md`（R1–R14；E611、E612）。已切完的場次：qa（E605）、code-reviewer（E606）、pm（E607、E608）、architect（E609；其 R6、R10、R12、R14 本場適用）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。

行號以 `fcd10f93`（PR #398 合併前的 main；本檔 E601–E612 都不改）的 `content/skill-researcher.md`（44 行、3821 bytes）為準。researcher 不在 `prompts/stack-manifest.ts:10`（`StackRole` 只有 sr-engineer、qa-engineer、code-reviewer）。E601–E612 都不改這個檔：`grep -n "researcher\|research/" docs/tickets/E60?.md` 無結果，E611 無結果，E612 只在 `:30`（`tools/transitions.ts` 的 `researcher:In_Progress` 鍵拿掉通往 design-auditor 的邊）與 `:55`（`const-12:12` 改為 `researcher (optional) → pm → …`）提到。

## 查證（列表之前，design-auditor 場的教訓）

| 項目 | 現況 | 依據 |
|---|---|---|
| coordinator 路由 | 路由表把 research、investigate、compare、feasibility 列為 researcher 候選；但 intake 4a 在路由前先跑，把 investigation、forensics、diagnosis、design-decision studies 歸 (i) coordinator-direct；有票檔的工作一律進 pm | `content/coord-01-core-head.md:17`；`content/coord-07-core-sop.md:7-9` |
| coordinator-lite | 不切角色 | `content/skill-coordinator-lite.md:6` |
| lane（spec-workshop／integrator／conductor 開的） | 一律送 `teamwork` prompt、帶票檔跑到 code-reviewer PASS；沒有規則派 researcher | `tools/lane-launch.ts:1304`；`tools/fanout-manifest.ts:101-116`；`docs/lane-protocol.md:41,61`；`content/skill-integrator.md:62` |
| 其他入口 | 人類直接呼叫 `/researcher` prompt、`tw_switch_role("researcher")`、subagent 範本；full chain（§4「researcher (optional)」）未規定何時派 | `tools/registry.ts:1257-1260`；`templates/claude-code-agents/researcher.md:9`；`content/const-12-chain-r10-s4.md:12` |
| 深度宣告 | `:13` 規定 coordinator 或 PM 必須在 `pending_notes` 宣告 `researcher_depth`；沒有任何 SOP 宣告 | `grep -rn researcher_depth` 只命中 `content/skill-researcher.md:13,16`、`test/researcher-deep-research.test.mjs`、CHANGELOG |
| 使用紀錄 | `.current/` 下 321 個 dispatch／telemetry／metrics jsonl 中 researcher 0 筆（2026-09-28 history reset 之前不可查） | subagent 調查 |
| 產出讀者 | 只有 pm step 2「Review … any `research/<topic>.md`」，沒有就略過；doc-writer 排除 `research/` | `content/skill-pm.md:85`；`content/skill-doc-writer.md:22` |
| 誰檢查 Findings Schema／Credibility Tier／Recency Gate | 沒有 gate、tool、script 檢查；只有測試釘 SOP 原文 | `grep -rnE "Alternatives Considered\|\[T1\]\|\(stale\)" gates tools scripts bin` 無結果；`test/skill-evolution-v3.11.test.mjs:101-104`；`test/researcher-deep-research.test.mjs` |
| `research/` 目錄 | 本 repo 已於 `0785f187`（2026-12-14，E586）刪除；`agc check` 對 `research/` 下已追蹤的二進位檔出警告；`--knowledge=local` 把 `research/` 加進 git exclude | `bin/agc-init.mjs:1006-1040,1567`；`scripts/release.mjs:54`；`docs/lane-protocol.md:47` |
| `/deep-research` | 不是 agc 附帶的，是 host 提供的 skill | `ls .claude/skills`（不存在）；`content/skill-researcher.md:41` |
| server 轉移 | 進入 researcher：`null:null`、`pm:In_Progress`、`code-reviewer:PASS`、`qa-engineer:PASS`、`release-engineer:PASS`、`researcher:Blocked`；離開：`researcher:In_Progress → {pm:In_Progress, pm:Blocked, researcher:Blocked, design-auditor:In_Progress}`、`researcher:Blocked → {researcher, pm}:In_Progress` | `tools/transitions.ts:170-184,198,258,284,323` |
| 登記 | `ROLE_SKILL_MAP`；role enum、`next_role` enum、`dispatch_pins`；PROMPT_REGISTRY；`prompts/researcher.ts`；`ARCHITECTURE_MAP_SKILL_FILES` 不含；範本本文無 craft，`model: opus` 等於 core 的 `recommended_model` | `tools/role.ts:39`；`tools/registry.ts:439,468,641,909,936,1173,1257-1260`；`prompts/build.ts:202-206`；`templates/claude-code-agents/researcher.md:3`；`test/subagent-templates.test.mjs:164-184` |

## 測試盤點（subagent 調查，未執行）

- 釘原文：`test/researcher-deep-research.test.mjs` AC-1–AC-5（`:16`、`:41`；AC-5 走 `dist/prompts/researcher.js` 組好的 prompt）；`test/skill-evolution-v3.11.test.mjs:101-104`（`Depth`、`Source Credibility Tier`、`Recency Gate`）。
- 比對整段輸出：golden 與 `test/fixtures/e594/*` 不含 researcher SOP 本文；`test/skill-manifest.test.mjs:46-56,407-418`、`test/e478-switch-role-install.test.mjs:41-54,104-125`、`test/e469-install-path.test.mjs:104-128` 迴圈含 researcher。
- 上限：沒有 researcher 的 context 或 byte 上限；`test/context-budget.test.mjs:110,157` 列 researcher 用 step 1 partial；`scripts/measure-context-cost.mjs:86`。
- 行數、索引：無（`test/e562-agent-map-index.test.mjs:336` 不含 researcher）。
- 角色迴圈：`test/e453-served-text-v5.test.mjs:112`、`test/e594-*:44-47`、`test/render-structure.test.mjs:269-294`、`test/skill-frontmatter.test.mjs:97-126`、`test/subagent-templates.test.mjs:164-184`、`test/e481-ticket-reviewer.test.mjs:494-500`（`content/skill-*.md` 恰好 15 個）。
- 轉移表：`test/qa-flow.test.mjs:2515-2660`、`test/e431-*:909-940`、`test/check-version.test.mjs:220-230`。
- 鏈文字：`test/e433-test-first-rules.test.mjs:40`。
- eval：`test/eval/lib/bundle.mjs:34`；`test/eval/scenarios.mjs:114-126`。
- 文件：`docs/agent-map.md:31,155,156,203`（`:156` 引用 `content/skill-researcher.md:43`）；`docs/config.md:578,594`；`docs/architecture.md:19,131,141`；`README.md:63,158`；`CLAUDE.md:9`；`bin/agent-governance-context.mjs:223`；`templates/agent-adapters/claude.md:12`。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-17 | Q1 — 方向 | 刪除 researcher 角色，不做 core／craft 切分（比照 `2026-12-17-role-guide-design-auditor.md` R2）。理由：流程中沒有規則會派到它（intake 4a 先把研究類工作歸 coordinator-direct，lane 一律進 pm），有紀錄以來使用 0 次，產出只有 pm step 2 一句「有就讀」 | `2026-12-16-stack-pack-portability.md` R40（部分：名單去掉 researcher） |
| R2 | 2026-12-17 | Q2 — 原文的去處 | Persona（`:6-7`）、Depth（`:13-16`）、Findings Schema（`:18-24`）、Source Credibility Tier（`:26-32`）、Recency Gate（`:34-36`）、step 2（`:41`）、step 3（`:42`）原文存到本 repo `.claude/skills/agc-research/SKILL.md`，當個人 craft 保存；不加進 `roleGuides`，由 host 自行載入；frontmatter、Output rule、step 1、step 4 不搬（比照 design-auditor 場 R11） | — |
| R3 | 2026-12-17 | Q3 — 舊 handoff 的出口 | 不保留：`tools/transitions.ts` 的 `researcher:In_Progress`、`researcher:Blocked` 兩個鍵與所有通往 researcher 的邊（`:170-171,175-184,198,258,284,323`）全部拿掉；role enum、`next_role`、`dispatch_pins`、`tw_switch_role` 不再接受 researcher；不寫遷移。理由（人類）：目前只有人類自己用 researcher，沒有其他採用者的 handoff 會停在 researcher | 推翻建議（比照 design-auditor 場 R9 保留出口） |
| R4 | 2026-12-17 | Q4 — `research/` 目錄慣例 | 保留：pm step 2 的 `research/<topic>.md`（`content/skill-pm.md:85`）、doc-writer 排除（`content/skill-doc-writer.md:22`）、`agc check` 二進位警告與 `--knowledge=local` exclude（`bin/agc-init.mjs:1006-1040,1567`）、`scripts/release.mjs:54` 都不改 | — |
| R5 | 2026-12-17 | Q5 — coordinator 路由表那一列 | 整列刪除 `content/coord-01-core-head.md:17`，不改成 execute directly | 推翻建議（改列） |
| R6 | 2026-12-17 | Q6 — 升級說明 | 6.0.0 CHANGELOG 與 `docs/install.md`「Upgrade / pin a version」寫明：researcher 已刪、研究工作由 coordinator 直接做；請刪 `~/.claude/agents/researcher.md`；handoff 停在 researcher 的會被拒，由人類手改 handoff；不加自動清理指令（比照 design-auditor 場 R10） | — |
| R7 | 2026-12-17 | Q7 — 釘原文的測試 | 整檔刪除 `test/researcher-deep-research.test.mjs`；`test/skill-evolution-v3.11.test.mjs:101-104` 的 researcher 斷言刪除（讀不到 SOP 檔時刪整個 researcher 區塊） | — |
| R8 | 2026-12-17 | Q8 — 拆票與波次 | 一張票 E613（R1–R7），依賴 E612，第 12 波；第 1–11 波照抄 E601–E609、E611、E612；`docs/backlog.md` 的 E610 改為只等 release-engineer、doc-writer。理由：與 E612 改同一批檔（`tools/transitions.ts`、`tools/registry.ts`、`const-12`、`CLAUDE.md`、`docs/agent-map.md`、`test/e481` 檔案數），不能並行 | — |

## 留給檢視（architect 場 R10，交給 E610）

1. `content/coord-01-core-head.md:13-24`：R5 刪掉研究類那一列後，「research、investigate、compare、feasibility」對不到任何候選角色，只靠 intake 4a（`content/coord-07-core-sop.md:8`）把它歸 coordinator-direct；路由表是否要寫明這類請求由 coordinator 自己做。
2. `content/skill-pm.md:85` 的「any `research/<topic>.md`」：刪除 researcher 後沒有角色寫這個目錄，只剩人類自己放（R4 保留）；措辭是否改成「人類提供的研究資料」。
3. `research/` 目錄的其餘慣例（`content/skill-doc-writer.md:22`、`bin/agc-init.mjs:1006-1040,1567`、`scripts/release.mjs:54`、`docs/lane-protocol.md:47`）在沒有產出角色之後是否仍需要。

## Review

- 2026-12-17 — ticket-reviewer, subagent mode, two rounds, 1 blocking challenge and 4 advice items, no challenge to a ruling. Round 1: B1 `test/e151-resume-of-rejection-hint.test.mjs:64` counts the edges of the `pm:In_Progress` row and names no role, so the grep survey missed it — added to E613's allowed paths and test impact, and, as a factual fix told to the human, to E612's (it fails there first when the design-auditor edge goes). Advice A1 (`:197` → `:198` in this record), A2 (change 2 moves `:13-16`, matching R2), A3 (S2 covers a handoff left at researcher, backing the R6 upgrade notice), A4 (S4 no longer checks `roleGuides`) all taken. Round 2: `close`. Checkers: `check-tickets` on E612 and E613, 2 files, 10 scenarios, 0 problems; `fanout waves` ok on a trial manifest (scratch, not committed); `check:agent-map` exit 0.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E601 | — |
| 2 | E602 | E601 |
| 3 | E603 | E602 |
| 4 | E604 | E603 |
| 5 | E605 | E604 |
| 6 | E606 | E605 |
| 7 | E607 | E606 |
| 8 | E608 | E607 |
| 9 | E609 | E608 |
| 10 | E611 | E609 |
| 11 | E612 | E611 |
| 12 | E613 | E612 |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-17 | human | Rulings R1–R8 (R3 and R5 overrode the recommendation; the rest matched it), the wave table (waves 1–11 E601–E609, E611, E612 as approved; wave 12 E613 depends on E612), ticket file E613, the factual fix to E612 (`test/e151-resume-of-rejection-hint.test.mjs` added to its allowed paths and test impact), backlog row E613 and the edited E610 row, agent-map Rulings index lines for R1 and R3, the review list for E610 | this record; `docs/tickets/E613.md`; `docs/tickets/E612.md` |
