# 2026-12-16 — code-reviewer 與 reviewer-visual 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）與 `docs/discussions/2026-12-16-role-guide-qa-engineer.md`（R1–R6，E605）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。依 R40，code-reviewer 與 reviewer-visual 同一場切。

行號以 E601、E603 之後的檔案為準。E601 只把 `content/skill-code-reviewer.md:71,72,82` 的 `{{STACK:...}}` 改回 `8ea7111c` 的原文（`git diff 8ea7111c HEAD -- content/skill-code-reviewer.md`）；E603 只刪 `:29` 的括號（`docs/tickets/E603.md:50-51`）。兩者都不改行數。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| server 對審查報告的檢查 | 只檢查 `review_reports/review_<id>.md` 存在，或任一 `review_reports/*.md` 的 `covers:` 行列出該 id；不解析段落、等級、判定字詞 | `gates/code-review.ts:41-63`；`tools/evidence-file.ts:160,178,204` |
| server 對視覺報告的檢查 | 解析六個 H2、勾選列、`pass`／`accepted`、`baseline:`／`diff-metric:` 與佔位值、`pixel_gate_complete:`、Verdict 字詞 | `gates/visual.ts:226-691`；`tools/evidence-file.ts:252-388` |
| reviewer-visual 的登記 | 不在 `ROLE_SKILL_MAP`、`tw_switch_role` enum、PROMPT_REGISTRY；沒有 prompt 檔；以 `agent_id="code-reviewer"` 寫入 | `tools/role.ts:37-56`；`tools/registry.ts:1173`；`content/skill-reviewer-visual.md:6` |
| reviewer-visual 的載入 | code-reviewer step 6a 由 agent 讀 `.current/skill-reviewer-visual.md`，無則讀 `<agc install>/content/skill-reviewer-visual.md`；原檔不經組裝，`<agc install>`（`:28,69`）與 origin 標記不被處理 | `content/skill-code-reviewer.md:83`；`prompts/install-root.ts:21-26` |
| reviewer-visual 的 subagent 範本 | 本文只叫 agent 呼叫 `tw_switch_role("code-reviewer")`，由 step 6a 載入視覺規則 | `templates/claude-code-agents/reviewer-visual.md:9` |
| docs 對 reviewer-visual 覆蓋的說明 | 寫明 `.current/skill-reviewer-visual.md` 整檔覆蓋 | `docs/config.md:579,586` |
| reviewer-visual 依賴 qa core | actual 圖存放目錄、isolation capture（`/dev/kitchen-sink`）、diff 工具都寫在 qa 4g（E605 R2 留 core） | `content/skill-qa-engineer.md:44` |
| 只在單一檔引用的 gate code | code-reviewer 7 個、reviewer-visual 3 個；`e434` AC10、`error-code-contract`、`e453` AC25 比對 `content/*.md` 的引用位置，role guide 放 `.claude/skills/` 不受影響 | `gates/registry.ts:70-100`；`test/e434-reviewer-visual.test.mjs:681-734`；`test/error-code-contract.test.mjs:539-561`；`test/e453-served-text-v5.test.mjs:115-131` |
| Negative control 與 §6 | step 6 禁用 `git stash`，§6 把它列為允許操作 | `content/skill-code-reviewer.md:82`；`content/const-15-core-tail.md:12` |
| Performance 句尾 | 「micro-benchmarking is qa-engineer scope」指向 qa 檔中不存在的內容 | `content/skill-code-reviewer.md:30`；`content/skill-qa-engineer.md`（無 benchmark 字樣） |
| 本 repo 設定 | `.current/.config.json` 有 `host: "claude-code"`，沒有 `roleGuides`，沒有 `.current/skill-*.md` | `.current/.config.json:5` |

## 逐段歸屬（R1、R2 裁定）

`content/skill-code-reviewer.md`：

| # | 段落 | 行 | 歸屬 |
|---|---|---|---|
| C1 | frontmatter `recommended_model: opus` | `:1-3` | core |
| C2 | `## Persona` | `:6-7` | craft |
| C3–C4 | Output rule、Reply fidelity | `:9-11` | core |
| C5 | Clean context | `:14` | core |
| C6 | Recommended (not enforced) | `:15` | craft |
| C7 | Artifact | `:17-20` | core |
| C8–C19 | Review Report Schema（八段、各段說明、行格式、等級、範例） | `:22-65` | core |
| C20–C22 | steps 1、2、3 | `:69-71` | core |
| C23 | step 4 第 1–5 句 | `:72` | core |
| C24 | step 4 第 6 句 Coverage | `:72` | craft |
| C25 | step 4 第 7 句 re-baseline | `:72` | core |
| C26 | 4a Named tests | `:73` | core |
| C27 | step 5 | `:74-77` | core |
| C28–C31 | 5a、5b、5c、5d | `:78-81` | core |
| C32 | step 6 跑完整測試、checkpoint | `:82` 前半 | core |
| C33 | step 6 Negative control | `:82` 後半 | core |
| C34 | 6a Visual verdict | `:83` | core |
| C35–C39 | steps 7（含 rationale、Bugfix branch、server 句）、8 | `:84-89` | core |
| C40 | step 9 | `:90` | core |
| C41–C44 | Escalation Routes | `:92-105` | core |

`content/skill-reviewer-visual.md`：全部 core（`:1-136`，V1–V30）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-16 | code-reviewer 逐段歸屬 | 歸 craft：Persona（`:6-7`）、Recommended (not enforced)（`:15`）、step 4 的 Coverage 句（`:72` 第 6 句，`Coverage: ≥ 80% line coverage on new/modified files when tooling measures it; say so when it cannot.`）。其餘全部歸 core，含 Review Report Schema 各段說明（`:26-30`）與 step 6 Negative control（`:82` 後半） | — |
| R2 | 2026-12-16 | reviewer-visual 逐段歸屬 | 全部歸 core（`:1-136`），含 Actual-Capture（`:30-32`）、Per-widget isolation（`:75-77`）與 B1 的工具名稱（`:40`）；理由：這些讀的是 qa core 4g 的產出，移走後 qa 那段沒有 core 的讀取方 | — |
| R3 | 2026-12-16 | Q3 — 6a 的載入路徑 | step 6a 不再讀 `.current/skill-reviewer-visual.md`，一律讀 `<agc install>/content/skill-reviewer-visual.md`；視覺相關的 craft 寫在 code-reviewer 的 role guide。reviewer-visual 不登記進 `prompts/role-guide.ts`。`docs/config.md:579,586` 隨之更新 | — |
| R4 | 2026-12-16 | Q4 — role guide 檢查的位置與等級 | `:72` 的 Coverage 句原位改為 ``Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this.`` | — |
| R5 | 2026-12-16 | Q5 — registry 載入步驟 | code-reviewer 登記進 `prompts/role-guide.ts`，載入步驟 `4` | — |
| R6 | 2026-12-16 | Q6 — 維護者的 craft | R1 移走的三段原文依檔案順序搬到本 repo `.claude/skills/agc-code-reviewer/SKILL.md`，`.current/.config.json` 的 `roleGuides` 加 code-reviewer；比照 `2026-12-16-stack-pack-portability.md` R32、`2026-12-16-role-guide-qa-engineer.md` R6 | — |
| R7 | 2026-12-16 | Q7 — Performance 句尾的懸空引用 | 刪去 `:30` 句尾的「 — micro-benchmarking is qa-engineer scope」，句子在「This is review for *obvious* regressions only.」結束；比照 `2026-12-16-stack-pack-portability.md` R35 | — |
| R8 | 2026-12-16 | Q8 — 拆票與波次 | 一張票 E606（code-reviewer 切分、6a 改動、registry 登記、本 repo role guide、docs），依賴 E605，第 6 波；第 1–5 波照抄 E601–E605 | — |

## Review

- 2026-12-16 — ticket-reviewer, subagent mode, round 1: `close`, no blocking challenge, 5 advice items, all factual and fixed by spec-workshop: E606 test impact now keeps the E434-era 6a string for the `e434` AC2 historical blob check; the agent-map citation `:18` added; the `docs/config.md` lines located by text, since E601 to E605 edit the file first; the R4 cell's code span fixed; a Rulings index line for R3 added to `docs/agent-map.md`. None challenged a ruling.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E601 | — |
| 2 | E602 | E601 |
| 3 | E603 | E602 |
| 4 | E604 | E603 |
| 5 | E605 | E604 |
| 6 | E606 | E605 |

第 1–5 波是 `2026-12-16-stack-pack-portability.md` 與 `2026-12-16-role-guide-qa-engineer.md` 已核准的波次，原樣抄錄；本場只新增第 6 波。理由：E606 和 E605 會改到同樣的檔案（`prompts/role-guide.ts`、`.current/.config.json`、`docs/config.md`、`docs/agent-map.md`、`test/skill-manifest.test.mjs`、`test/e469-install-path.test.mjs`、`test/e478-switch-role-install.test.mjs`），並行一定衝突。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-16 | human | Rulings R1–R8 (confirmed as the human's own; all matched the recommendation except R1's Negative control, which the human kept as core), the wave table (waves 1–5 E601–E605 as approved; wave 6 E606 depends on E605), ticket file E606, backlog row E606, agent-map Rulings index line for R3 | this record; `docs/tickets/E606.md` |
