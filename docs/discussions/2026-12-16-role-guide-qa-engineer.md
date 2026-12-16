# 2026-12-16 — qa-engineer 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。sr-engineer 的切法（R3、R6–R9，E603）作為參考。

行號以 E601 之後的 `content/skill-qa-engineer.md` 為準。E601 只把 `:33`、`:51` 的 `{{STACK:...}}` 改回 `8ea7111c` 的原文，行號不變（`git diff 8ea7111c HEAD -- content/skill-qa-engineer.md`）。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| qa-engineer 的 stack slot | `references`（step 3 句尾）、`test-runner`（CI Runnability）；E601 會改回原文 | `prompts/stack-manifest.ts:15`；`content/skill-qa-engineer.md:33,51`；`docs/tickets/E601.md:6,14-24` |
| E602 的 registry | 只登記 sr-engineer，載入步驟為 `4`；不在 registry 的角色照舊整檔覆蓋 | `docs/tickets/E602.md` change 1 |
| E602 S7 拿 qa-engineer 當「沒登記的角色」 | 測試假設 qa-engineer 由 `.current/skill-qa-engineer.md` 整檔送出；登記 qa-engineer 後這個測試會失敗 | `docs/tickets/E602.md:126-131` |
| reviewer-visual 依賴 qa 的 4g | 讀 qa 寫的 capture check、diff check、isolation capture 的紀錄 | `content/skill-reviewer-visual.md:8,40,77,95` |
| code-reviewer 依賴 qa 的測試報告 | 讀 `qa_reports/tests_<feature>.md` 的 open interface details；檢查一個 scenario 一個測試、走公開介面、`## Added during build` | `content/skill-code-reviewer.md:72` |
| sr-engineer 依賴 qa 的測試報告 | 讀 `qa_reports/tests_<feature>.md` | `content/skill-sr-engineer.md:29` |
| coordinator brief 依賴 qa | `Test-file placement`、`Red-test manifest` 兩行 | `content/coord-02-host-dispatch.md:11`；`content/skill-qa-engineer.md:36` |
| Constitution 的 qa 規則 | §2 *Test strategy*、*Conditional test writing*、*Test ownership* 都點名 qa-engineer，在 constitution，不在 SOP | `content/const-05-core-standards.md:5,8,9` |
| 其他 content 引用 qa 擬歸 craft 的段落 | Persona、Tests verify intent、Security smoke、Resident-test hygiene、CI Runnability：`content/`、`templates/` 中沒有其他檔案引用（含本檔以外提到 `skill-qa-engineer` 檔名的行） | `grep -rnE "skill-qa-engineer\|Security smoke\|Resident-test\|CI Runnability\|Tests verify intent\|..." content/ templates/` |
| subagent 範本 | `templates/claude-code-agents/qa-engineer.md` 本文只叫 agent 呼叫 `tw_switch_role("qa-engineer")`，沒有 craft | `templates/claude-code-agents/qa-engineer.md:9` |
| 本 repo 設定 | `.current/.config.json` 有 `host: "claude-code"`，沒有 `.current/skill-*.md` 覆蓋 | `.current/.config.json:5` |

## 逐段歸屬（R1、R2 裁定）

| 段落 | 行 | 建議 | 理由 |
|---|---|---|---|
| frontmatter `recommended_model: opus` | `:1-3` | core | R15 |
| `## Persona` | `:6-7` | craft | 比照 R9；角色定位已寫在 Hard rules `:13` |
| Output rule | `:9-10` | core | 流程：細節寫進檔案 |
| Test author, never judge | `:13` | core | Constitution §3 |
| Scenarios are the contract | `:14` | core | code-reviewer `:72` 依此判定 |
| Do not read the ticket's implementation | `:15` | core | 獨立性 |
| No release bookkeeping | `:16` | core | 交接邊界 |
| No simulating other roles | `:17` | core | 交接邊界 |
| Tests verify intent | `:18` | craft | 做法 |
| HARD — long runs end in-turn | `:19` | core | sr-engineer 同一條（E601 後 `content/skill-sr-engineer.md:32`，4b）在 E603 留 core；狀態時機 |
| Artifact | `:21-25` | core | sr、code-reviewer、server 都讀這些檔 |
| SOP 1 pre-flight | `:29` | core | |
| SOP 2 Claim | `:31` | core | |
| SOP 3 Read first | `:33` | core | 「讀專案測試慣例」不綁技術，慣例內容由 craft／專案決定 |
| 4a Test File Discovery | `:36` | core | Constitution §2、brief 的 `Test-file placement` |
| 4b One test per scenario | `:37` | core | |
| 4c Open interface details | `:38` | core | code-reviewer `:72` |
| 4d Security smoke cases | `:39-41` | craft | 比照 R7 |
| 4e Bug ticket | `:42` | core | server 的 bug-fix gate |
| 4f Resident-test hygiene | `:43` | craft | 做法；例子是本 repo 的經驗 |
| 4g Visual checks | `:44` | core | reviewer-visual 讀其紀錄（`content/skill-reviewer-visual.md:8,40,77`），且沒有退路 |
| 4h A case no scenario covers | `:45` | core | code-reviewer `:72` |
| 5 Crash checkpoint、Build gate、Run the full suite | `:48-50` | core | |
| 5 CI Runnability | `:51` | craft | 比照 R9 step 5 |
| 6 Record | `:53-57` | core | server 的 `REPRO_MANIFEST_MISSING` |
| 7 Hand off | `:59` | core | |
| 8 Return loops | `:61-63` | core | |
| Escalation Routes | `:65-72` | core | |

## 測試盤點（subagent 調查，未執行）

比對原文、會因切分而失敗的測試：

| 測試 | 釘住的內容 | qa 行 |
|---|---|---|
| `test/e20-e21-crash-resilience.test.mjs:27-46`（QA-E20-1、QA-E20-2） | long runs end in-turn 整行含 origin 標記 | `:19` |
| `test/e329-integrator-sop-followups.test.mjs:45,111-116`（AC-E327-1） | Resident-test hygiene 整行，出現一次 | `:43` |
| `test/e433-test-first-rules.test.mjs:264-299`（AC3） | 「the project's test conventions」等 step 3 字串 | `:33`（只有在 step 3 被刪字時才失敗） |
| `test/e426-ticket-scenarios-fixed.test.mjs:133-160`（AC4） | step 4 倒數第二行以 `   g. **Visual checks**` 開頭；`h.` 行是 step 4 最後一行；`:62` 含 `step 4h` | `:44,45,62`（刪 4g 或重排字母時失敗） |
| `test/e434-reviewer-visual.test.mjs:489-533`（AC4） | 4g 全文的關鍵詞，位於 step 4 與 step 5 之間 | `:44`（刪 4g 時失敗） |
| `test/e407-restatement-citations.test.mjs:62-71`（AC6） | Hard rules 第一條是 Test author, never judge | `:13`（core 不動就不受影響） |
| `test/pixel-perfect-visual-compare.test.mjs:129-144`、`test/qa-visual-skill-split.test.mjs:80-92` | 最上層步驟編號必須剛好是 1..8 | `:29-63` |
| `test/e453-served-text-v5.test.mjs:111-129` | 檔內反引號包住的 gate code 集合固定 | 新增行不得加入新的 code |

不受影響或會自動跟著更新的：`test/skill-manifest.test.mjs:406-419`、`test/e469-install-path.test.mjs:83-123`、`test/e478-switch-role-install.test.mjs:88-131` 都是用即時的 `content/` 重新計算預期值。不過 E602 之後，登記過的角色要加上 core 標題，這幾個測試要跟著改（同 E602 的 Test impact）。`test/fixtures/compose-golden/*` 裡沒有 qa 的文字。`test/e594-*` 與 `test/fixtures/e594/baseline-qa-engineer.txt` 會被 E601 刪除。`test/context-budget.test.mjs` 沒有 qa 的上限；qa 唯一的上限是 ≤ 18500 bytes（`e329:118`、`e380:45`、`e391:87`、`qa-visual-skill-split:104`），切分後檔案只會變小。沒有測試在計算 qa 檔裡 origin 標記的數量。`test/render-structure.test.mjs:269-323` 掃描送出的文字，新增行不得把標記黏在一起。

`docs/agent-map.md:125,129,139,141,159` 引用 `content/skill-qa-engineer.md:31,33,44,55,59`。刪行後這些行號會錯位，但 `check:agent-map` 只檢查行號是否超出檔尾（`scripts/check-agent-map.mjs:8-9`），所以不會報錯，要手動更新。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-16 | qa-engineer 逐段歸屬 | 歸 craft：Persona（`:6-7`）、Tests verify intent（`:18`）、4d Security smoke cases（`:39-41`）、4f Resident-test hygiene（`:43`）、step 5 CI Runnability（`:51`）。其餘全部歸 core，含 long runs end in-turn（`:19`）與 step 3 讀測試慣例（`:33`）。Constitution §2 *Test strategy*（`content/const-05-core-standards.md:8`）本場不動 | — |
| R2 | 2026-12-16 | 4g Visual checks 是否保留 | 維持 core。查證：本 repo 沒有 `design/`，從未啟動；server 不檢查 qa 的 capture／diff check（`gates/registry.ts:342-453`）；reviewer-visual 的量測以其紀錄為輸入，且無退路（`content/skill-reviewer-visual.md:8,40,77`） | — |
| R3 | 2026-12-16 | Q3 — role guide 檢查的位置 | step 5 的 CI Runnability（`:51`）原位改為 bullet `- **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this bullet.`；最上層步驟號維持 1..8 | — |
| R4 | 2026-12-16 | Q4 — registry 載入步驟 | qa-engineer 登記進 `prompts/role-guide.ts`，載入步驟 `4` | — |
| R5 | 2026-12-16 | Q5 — step 4 字母 | 移走 4d、4f 後不重排，保留 a、b、c、e、g、h；`:62` 的「step 4h」不改 | — |
| R6 | 2026-12-16 | Q6 — 維護者的 craft | R1 移走的五段原文搬到本 repo `.claude/skills/agc-qa-engineer/SKILL.md`，`.current/.config.json` 的 `roleGuides` 加 qa-engineer；比照 `2026-12-16-stack-pack-portability.md` R32 | — |

## Review

- 2026-12-16 — ticket-reviewer, subagent mode, round 1: 1 blocking challenge (E605 allowed paths lacked `test/e603-*`、`test/e604-*`, which may pin the role list and the `roleGuides` object) and 4 advice items (`CLAUDE.md` registry wording; agent-map "CI Runnability" in the tests report section list; sr line number post-E601 `:32`; agent-map citations located by target, not map line). All five were factual and fixed by spec-workshop; none challenged a ruling. Round 2: `close`, all five confirmed fixed.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E601 | — |
| 2 | E602 | E601 |
| 3 | E603 | E602 |
| 4 | E604 | E603 |
| 5 | E605 | E604 |

第 1–4 波是 `2026-12-16-stack-pack-portability.md` 已核准的波次，原樣抄錄；本場只新增第 5 波。理由：E605 和 E603、E604 會改到同樣的檔案（`.current/.config.json`、`docs/agent-map.md`、`docs/config.md`、`test/skill-manifest.test.mjs`），並行一定衝突；E605 也要在 E604 寫好的 docs 角色清單裡加上 qa-engineer。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-16 | human | Rulings R1–R6 (confirmed as the human's own, though each matched the recommendation), the wave table (waves 1–4 E601–E604 as approved; wave 5 E605 depends on E604), ticket file E605, backlog row E605 | this record; `docs/tickets/E605.md` |
