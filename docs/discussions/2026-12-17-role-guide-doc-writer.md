# 2026-12-17 — doc-writer 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）、`docs/discussions/2026-12-17-role-guide-researcher.md`（R1–R8；E613）、`docs/discussions/2026-12-17-role-guide-release-engineer.md`（R1–R29；E614、E615，特別是 R7：agc 只管開發流程）。已切完的場次：qa（E605）、code-reviewer（E606）、pm（E607、E608）、architect（E609；其 R6、R10、R12、R14 本場適用）；刪除：design-auditor（E611、E612）、researcher（E613）；拿掉：release-engineer（E614、E615）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。doc-writer 是 R40 名單的最後一個角色。

行號以 `083ad9aa`（PR #400 合併後的 main）的 `content/skill-doc-writer.md`（36 行）為準。doc-writer 不在 `prompts/stack-manifest.ts`（`grep doc prompts/stack-manifest.ts` 無結果）。E601–E615 只有 E615 改這個檔：`:32` 改為「`CHANGELOG.md`: confirm the entry covers every AC. …」、`:33` 改為「`README.md`: correct any prose that drifted from code.」（`docs/tickets/E615.md` change 8；逐行替換，仍 36 行）；E613 只引用 `:22`（`docs/tickets/E613.md:22`），不改。

## 查證（列表之前）

| 項目 | 現況 | 依據 |
|---|---|---|
| server 轉移 | 不在 `AgentName`、`ALLOWED_TRANSITIONS` | `grep doc-writer tools/transitions.ts` 無結果；`tools/role.ts:45-50` 註解 |
| coordinator 與其他 SOP | 沒有任何 `content/coord-*.md` 或其他 skill 提到 doc-writer；`content/` 與 `templates/` 只有它自己的 SOP 與範本 | `grep -rn doc-writer content/ templates/` |
| PASS 之後 | coordinator 停在 PASS 交給人類，不派任何角色 | `content/coord-03-core-fallback.md:26` |
| 入口 | 只有人類手動：`/doc-writer` prompt、`tw_switch_role("doc-writer")`、subagent 範本 | `tools/registry.ts:641,1173,1305-1308`；`tools/role.ts:51`；`templates/claude-code-agents/doc-writer.md:9` |
| 狀態寫入 | 不寫 state，結果只在 commit 與最後回覆 | `content/skill-doc-writer.md:15,36` |
| 使用紀錄 | `.current/` 全部 dispatch／telemetry／metrics jsonl 中 `agent_id:"doc-writer"` 0 筆（dispatch 自 2026-09-24、telemetry 自 2026-07-10、metrics 自 2026-07-12）；dispatch 只記 `tw_update_state` 寫入，doc-writer 本來不寫，故 0 筆不能單獨證明沒跑；`.current/history/2026-11/e446/dispatch.jsonl` 的 10 筆命中是 feature 名 `e446-doc-writer-close` | `grep -c doc-writer` 所有 jsonl；`tools/handoff-orchestrator.ts:1595`（`appendDispatchRecord` 只在 `tw_update_state` 寫入路徑呼叫） |
| 任務列 | 所有 lane `tasks.md` 以 `doc-writer` 開頭的列只有 2 筆，都在發版脈絡：`T-REL4-02`（完成）、`T-RELCD8-10`（作廢） | `grep -rhE '^- \[.\] [^ ]+ (\[P[0-9]\] )?doc-writer' .current --include=tasks.md` |
| README | E520 已刪 README 的 doc-writer 介紹與角色表列 | `da3e5a6e`（2026-12-07） |
| 產出讀者 | 沒有 gate、tool、script 檢查 doc-writer 的產出；唯一讀 CHANGELOG 的是 `scripts/check-version.mjs:113-121`（版號標題與 `package.json` 一致，發版檢查） | `grep -rln "CHANGELOG\|README" gates tools scripts bin` |
| 鏈內的文件修改 | ticket 的 allowed paths 把文件列進去，由 sr-engineer 在鏈內修改、code-reviewer 審 | 例：`docs/tickets/E615.md:6` 含 `CHANGELOG.md`、`docs/install.md` |
| 只存在本 repo 的路徑 | `:13` 點名 `content/skill-*.md`、`content/const-*.md`、`content/coord-*.md`、`index.ts`、`tools/`、`prompts/`、`schema/`、`guards/`；`:35` 的 `dist/` 內嵌文件字串 | `content/skill-doc-writer.md:13,35` |
| 屬於哪個流程 | PASS 之後補文件、CHANGELOG 條目與 install pin，接近使用者自己的收尾流程（release-engineer 場 R7） | `content/skill-doc-writer.md:28,32-33` |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-17 | Q1 — 方向 | 從 agc 整個拿掉 doc-writer，不做 core／craft 切分（比照 researcher 場 R1、release-engineer 場 R7）。理由：沒有任何規則派它（不在轉移表、coordinator 在 PASS 停下交給人類），產出沒有任何 gate 或腳本檢查，鏈內的文件修改已由 ticket 的 allowed paths 交給 sr-engineer；PASS 之後的收尾屬於使用者自己的流程 | `2026-12-16-stack-pack-portability.md` R40（部分：名單去掉 doc-writer，R40 名單至此全部處理完） |
| R2 | 2026-12-17 | Q2 — 原文的去處 | 不保存：`content/skill-doc-writer.md` 整檔刪除，不搬到 `.claude/skills/`，不加進 `roleGuides`。理由：可留的只有 `:14`（出處）、`:30`（grep 過時引用）、`:22-24`（可寫範圍），其餘是交接（`:15,28,36`）或本 repo 專屬的禁改清單（`:13`）；人類直接要求「把 README 和程式碼對齊」效果相同 | — （與 researcher 場 R2 不同：那邊存成個人 skill） |
| R3 | 2026-12-17 | Q3 — open-tasks 的免檢前綴 | `POST_PASS_ROW_RE`（`gates/open-tasks.ts:15-17`）與其唯一使用處 `:58` 整個刪掉，以 `doc-writer` 開頭的未完成列照常算未完成；`gates/registry.ts:557-558` 註解的「post-PASS role rows are exempt」與 `:573-574` 提示的「Rows whose description starts with … are exempt.」一句刪除。回答 release-engineer 場「留給檢視」第 2 項 | release-engineer 場 R11（部分：open-tasks 保留 doc-writer 前綴） |
| R4 | 2026-12-17 | Q4 — 升級說明 | 6.0.0 CHANGELOG `[Unreleased]` 與 `docs/install.md`「Upgrade / pin a version」寫明：`/doc-writer` prompt 與 `tw_switch_role("doc-writer")` 已移除，文件修改請列進 ticket 的 allowed paths、在鏈內完成；請刪 `~/.claude/agents/doc-writer.md`；`.current/skill-doc-writer.md` 不再讀取；ledger 中以 `doc-writer` 開頭的未完成列不再豁免；handoff 不受影響（doc-writer 從不寫 state）；不加自動清理指令 | — |
| R5 | 2026-12-17 | Q5 — 測試 | 整檔刪除 `test/e446-doc-writer-close.test.mjs`（AC6 的轉移部分由 E615 在 `qa-flow` 等改釘，doc-writer 拿掉後只是不認得的字串）；刪除釘原文的斷言：`e433:424-430`、`e437:37`（site 9）、`e391:54-60`（G2-08）、`skill-evolution-v3.11:25-58,87-92,129` 中的 doc-writer、`subagent-templates:367` `HAIKU_ROLES` 的 doc-writer、`e408:94-110` 的 doc-writer 註解與字串；改釘新行為：`e247:117-148`、`e510:154-168` 改為以 `doc-writer` 開頭的未完成列擋下 PASS，提示原文 `e510:31-32`、`e448:79-80` 依 R3 改；計數與清單跟著改（E615 之後 → 之後：prompt 12 → 11、`tw_switch_role` 角色 8 → 7、範本 10 → 9、skill 檔 12 → 11）：`e481`、`e178a`、`e466`、`e423`、`e392:120`、`e434:412`、`skill-frontmatter:108`、`e453:103-112,169`、`render-structure:269-315`、`skill-manifest:47-56`、`e478:41-54`、`subagent-templates:33-70`、`e594:44-47`、`test/eval/lib/bundle.mjs:41`（比照 release-engineer 場 R12） | — |
| R6 | 2026-12-17 | Q6 — 其他檔案的引用 | 刪除，不改寫成別的說法：`CLAUDE.md:8-11`、`docs/architecture.md:18-21,143-145,248`（`:248` 改為只有 `lite` 用 haiku）、`docs/install.md:439,450`、`docs/config.md:573`、`README.md:93` 與 `CONTRIBUTING.md:133`（只改數字）、`docs/agent-map.md:39`（`npm run agent-map` 重新產生）與 `:129,138,153,162,203`（手動刪 doc-writer）；`prompts/doc-writer.ts`（無人 import）連同 `dist/prompts/doc-writer.*` 刪除。保留為歷史：`docs/backlog.md:876,891`、`docs/prompt-audit-2026-11-02.md`、已發版的 CHANGELOG 段落、`index.ts:3`（比照 release-engineer 場 R18、R19） | — |
| R7 | 2026-12-17 | Q7 — 拆票與波次 | 一張票 E616（R1–R6），依賴 E615，第 15 波；第 1–14 波照抄 E601–E609、E611–E615；`docs/backlog.md` 的 E610 列改為 R40 名單上的角色都已處理完、可以開工。理由：E616 與 E615 改同一批檔（`tools/registry.ts`、`tools/role.ts`、`gates/open-tasks.ts`、計數測試），不能並行 | — |

## 留給檢視（architect 場 R10，交給 E610）

1. PASS 之後的文件收尾：R1 拿掉 doc-writer 後，沒有任何角色或規則提醒 PASS 之後補文件；是否在 coordinator 的 PASS 列（`content/coord-03-core-fallback.md:26`）提一句由使用者自己處理，或要求 pm 切票時把文件列進 allowed paths。
2. researcher 場「留給檢視」第 3 項的 `research/` 慣例少一處：`content/skill-doc-writer.md:22` 的排除隨檔刪除（R1）；其餘各處照舊待檢視。
3. release-engineer 場「留給檢視」第 2 項（open-tasks 的 doc-writer 前綴）已由 R3 回答，第 6 項（doc-writer 的 CHANGELOG 檢查）已由 R1 回答；兩項不再交給 E610。

## Review

- 2026-12-17 — ticket-reviewer, subagent mode, one round, `close`, 0 blocking challenges and 4 advice items, no challenge to a ruling, all taken: A1 `test/e462` holds no copy of `EDGE_RE` — the sentence and the `test/e462-*.test.mjs` allowed path were removed from E616; A2 E615's S5 test (open `doc-writer:` row stays exempt) is named in E616's test impact as reversed; A3 `docs/agent-map.md:137` cites `gates/open-tasks.ts:29,48`, which move after change 3 — added to E616 change 4; A4 this record's dispatch-log cite moved from the import (`:72`) to the call site (`:1595`). Checkers: `check-tickets` on E616, 1 file, 4 scenarios, 0 problems; `fanout waves` ok on a trial manifest (scratch, not committed), 15 tickets, 14 dependencies kept; `check:agent-map` exit 0.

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
| 13 | E614 | E613 |
| 14 | E615 | E614 |
| 15 | E616 | E615 |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-17 | human | Rulings R1–R7 (all matched the recommendation; the human confirmed they are theirs), the wave table (waves 1–14 E601–E609, E611–E615 as approved; wave 15 E616 depends on E615), ticket file E616, backlog row E616 and the edited E610 row (ready to start), agent-map Rulings index lines for R1 and R3, the review list for E610 | this record; `docs/tickets/E616.md` |
