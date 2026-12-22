# 2026-12-16 — pm 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）、`docs/discussions/2026-12-16-role-guide-qa-engineer.md`（R1–R6，E605）、`docs/discussions/2026-12-16-role-guide-code-reviewer.md`（R1–R8，E606）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。

行號以 `3a7264e1`（PR #394 合併後的 main）的 `content/skill-pm.md` 為準。pm 不在 `prompts/stack-manifest.ts:13-17`，E601–E606 都不改這個檔（`docs/tickets/E601.md` 至 `E606.md` 的 allowed paths 都沒有 `content/skill-pm.md`）。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| pm 的登記 | `ROLE_SKILL_MAP` 有 `"pm": "skill-pm.md"`；`tw_switch_role` enum 有 pm；PROMPT_REGISTRY 有 pm；`prompts/pm.ts` 呼叫 `buildPromptForRole("skill-pm.md", …)` | `tools/role.ts:38`；`tools/registry.ts:641,1173,1262-1267`；`prompts/pm.ts:5-10` |
| pm 的 subagent 範本 | 本文只有浮水印一行，以及「呼叫 `tw_get_state` 再呼叫 `tw_switch_role("pm")`，照回傳的 SOP 做」，沒有 craft | `templates/claude-code-agents/pm.md:7,9` |
| 架構地圖索引 | `ARCHITECTURE_MAP_SKILL_FILES` 以檔名 `skill-pm.md` 送出地圖索引 | `prompts/build.ts:205` |
| Constitution 指向 Gate Summary | §3.1 Cut-Approval Gate：「Role actions live in `skill-pm` Gate Summary … MUST NOT restate this mechanism」；Manifest tier 條件 (4)：「the PM's Gate Summary attests no option choice and no needs-human-ruling item」 | `content/const-08-chain-31-mid.md:1,3` |
| Constitution 指向 Resource Audit Gate | §7：「PM owns the initial audit (skill-pm §Resource Audit Gate)」；`test/context-budget.test.mjs:570` 把這串字列為 KEEP | `content/const-15-core-tail.md:46` |
| server 讀 spec 的地方 | `proof:` 行（行首）啟動 AC Execution Log gate；行首 `Ticket:` 加相對 `.md` 路徑；`## Cut` 段落須恰有一張表，表頭等於 `id, desc, depends_on, est. files, touches, design-link`，只解析 `id` 與 `touches` 的內容 | `gates/ac-execution.ts:37-46,78-90`；`tools/fanout-manifest.ts:52-53,2746-2890` |
| server 讀 pm 寫入的地方 | `cut_approved === true`；`.current/feature-split.md` 存在或 `scope_decision === "single-feature"`（檔案內容不解析）；`external_refs` 有 `unresolved` 即擋；`dispatch_mode` enum | `gates/cut-approval.ts:10-12`；`gates/scope-decision.ts:13-17`；`gates/external-refs.ts:11-24`；`tools/registry.ts:484` |
| feature-split.md 的其他讀者 | join 前置檢查讀它的 feature-id 欄；drift 讀它當訊號 | `tools/join-precondition.ts:84-171`；`tools/drift.ts:77,91` |
| Visual Structural Assertions 的 server 檢查 | 讀的是 `design/<feature>.md`，不是 spec | `gates/visual.ts:416-424` |
| 本 repo 設定 | `.current/.config.json` 有 `host: "claude-code"`，沒有 `roleGuides`；沒有 `.claude/skills/` | `.current/.config.json:5`；`ls .claude/skills`（不存在） |

## 逐段歸屬表（R1 裁定：照建議）

「依賴」欄：誰讀這一段或它的產出。「退路」：該段移走後，讀者是否還有其他來源。

| # | file:line | 內容（中文全譯） | 建議 | 理由 | 依賴 |
|---|---|---|---|---|---|
| P1 | `:1-3` | frontmatter：`recommended_model: sonnet` | core | 舊 R15：預設值放 core 檔 frontmatter | `prompts/build.ts:645-646`、`tools/role.ts` 的模型提示 |
| P2 | `:4` | 標題：「# Skill: pm」 | core | 檔案結構 | — |
| P3 | `:6-7` | `## Persona`：「Staff 級技術產品經理。遇到模糊就停下，從不猜測意圖。」 | craft | 比照 sr R9、qa R1、code-reviewer R1；「遇模糊就停」已由 Ambiguity Gate（P39）以流程規定 | 無（`content/`、`templates/` 沒有引用） |
| P4 | `:9-10` | Output rule：「最終回覆：`Done. Tasks in tasks.md.`」 | core | Constitution §1 只允許 skill 定一個固定的最終回覆字串；交接訊號 | coordinator 讀 pm 的回覆 |
| P5 | `:12-14` | Artifacts：「Spec → `specs/<feature>.md`（每個 feature 一檔，格式見下方 schema）。Tasks → 用 `tw_add_task` 寫進 lane 的帳本 `.current/<lane>/tasks.md`（檔案不存在時由工具建立）；根目錄的 `tasks.md` 是歷史索引，PM 從不寫它。」 | core | 下游讀檔位置 | architect、qa、sr、code-reviewer、doc-writer 讀 `specs/<feature>.md`（`content/skill-code-reviewer.md:14`、`skill-sr-engineer.md:29`）；`scripts/release.mjs:434` 刪除它 |
| P6 | `:16-17` | Spec Schema 開頭：「## Spec Schema（`specs/<feature>.md`）。每份 spec 必須依序包含下列 H2 段落：」 | core | 下游依段名讀 spec | 同 P5 |
| P7 | `:18` | Problem Statement：「一段文字。」 | craft | 寫 spec 的做法；沒有任何角色或 server 讀這一段 | 無 |
| P8 | `:19` | User Stories：「`As a <user>, I want <goal>, so that <value>.`」 | craft | 同 P7 | 無 |
| P9 | `:20` 第一部分（到「…leave it to qa-engineer.」） | Acceptance Criteria，有票檔時：「**有票檔**（票檔目錄，`.current/.config.json` 的 `ticketDir`）：寫一行 `Ticket: <票檔的 repo 相對路徑>`，接著列出它的 scenario id，含 `## Added during build` 的；不抄任何 Given、When、Then 行，票檔就是合約。每個 scenario 都有自己的驗證行，所以下面的『where feasible』不適用。**票檔 scenario 漏掉的情況**：若它延伸的是票檔或現有程式已決定的行為 → 以 scenario 加驗證行附加到票檔的 `## Added during build`，並寫 `Added: the planner, <YYYY-MM-DD>, <理由>`（格式：`<agc install>/docs/ticket-format.md`，`<agc install>` = agc 的安裝目錄）；若它決定了新行為 → 走 Question Batch Gate，絕不附加 scenario；若它是介面細節（名稱、參數、exit code、輸出格式）→ 留給 qa-engineer。絕不修改或刪除 scenario；只有你（切票時）與 qa-engineer（寫測試時）可以附加。」 | core | server 解析 `Ticket:`；附加規則是 `docs/ticket-format.md:140-165` 的 planner 一方 | `gates/ac-execution.ts:78-90`；qa `content/skill-qa-engineer.md:33,45`；code-reviewer `:71,89` |
| P10 | `:20` 第二部分 | 無票檔時：「**沒有票檔**：BDD：`Given / When / Then`。每條 AC 都必須可測。」 | core | 沒票檔時 AC 就是 scenario | qa `:33`、code-reviewer `:25,71`（無退路） |
| P11 | `:20` 第三部分 | `proof:` 註記：「**`proof:` 註記**（v3.77.0，E3）：在可行時——也就是單一 AC 可由一個指令、一個測試（名稱）或一個像素比對區域證明時——該 AC 下方帶一行縮排的 `proof:`（自成一行、第一個非空白 token，緊接在 AC 下面），寫出那個確切的指令／測試 id／區域；審查者（chain 的判定者 code-reviewer）在審查時原樣執行。這是逐條 AC 的判斷，不是全面要求：真正主觀的 AC（沒有單一指令可判真偽的 UX 判斷）可以省略 `proof:`——不要把假自動化硬套在誠實上無法承載它的條件上。範例：」 | core | server 以行首 `proof:` 啟動 gate；code-reviewer 原樣執行 | `gates/ac-execution.ts:37-46`；code-reviewer `:89`；Parallel-Lane Cut（P35）的 per-AC proof 分派 |
| P12 | `:21-24` | `proof:` 範例：「- **AC1** — 已安裝 CLI 時，執行 `mycli --version`，印出 package.json 的版本並以 0 結束。／proof: `mycli --version; echo "exit=$?"` 印出 package.json 版本，後接 `exit=0`。」 | core | 格式範例，比照 code-reviewer 的報告範例留 core（code-reviewer C8–C19） | 同 P11 |
| P13 | `:25-27` | Copy / Strings：「功能新增或修改的每一個使用者可見字串，列成 3 欄表 `string id \| exact text（原文照引）\| source`。*Source* 必須是以下之一：(a) PRD 段落編號，(b) Figma node id，(c) CSV／票檔參照，或 (d) 字面 token `authored-here` 加一行理由。若某字串沒有權威來源、而你也不是有意自行撰寫，就停——呼叫 `tw_update_state(status=Blocked, pending_notes=["PM blocked: copy missing source for <string id>"])`。」理由區塊：「實作否則會從需求文字改寫，悄悄偏離設計（之前一次上線出貨了 `"Select your language"`，因為沒有人在這段釘住 Figma 標題 `"Language"`）。」 | core | code-reviewer 5a 逐條比對；未列字串判為 scenario 缺陷（pm 的） | code-reviewer `:78`；design-auditor `:15,25`（欄位定義只在此處）；`const-13-design-chain-s4.md:13-14` |
| P14 | `:28-30` | Visual Tokens：「功能新增或修改的每一個值為字面值的具體視覺屬性（hex 色、sp 字級、dp 尺寸、字重、圓角、線寬、不透明度），列成 4 欄表 `token id \| property \| value（原文照引）\| source`。*Source* 必須是 Figma node id（如 `figma 290:6616 fill_ZCVMA0`）、Figma fill／text style 名稱、設計系統 token 名稱，或 `authored-here` 加一行理由。至少涵蓋：程式中實際引用的顏色、字體排印（每個具名樣式的 family／size／weight／line-height）、間距常數、圓角、線寬，以及任何明確的不透明度。版面比例（`weight(1f)`、flex）、執行期計算的值、平台預設值（`MaterialTheme.colorScheme.surface`）排除——只放字面值。若某字面屬性沒有權威來源，停（同 Copy / Strings 的做法）。」理由區塊：「樣式型 AC（『font 32 sp / 700 / `#FFFFFF`』）只抓得到 spec 已列舉的東西；一個沒有來源的 hex 溜進 `Theme.kt`，正是吃掉之前一次視覺上線的那種悄悄偏移。」 | core | code-reviewer 5b 逐條比對；未列字面值判為 scenario 缺陷 | code-reviewer `:79`；design-auditor `:25` |
| P15 | `:31` | Visual Widgets：「（v3.14.0）功能所渲染的每一個非 HTML 原生控制項，列成 3 欄表 `widget id \| description \| source-node`。*Source-node* 必須是 Figma component id、設計系統元件名稱，或 `authored-here` 加一行理由。列出任何否則會退回原生元件的控制項（滾輪式日期選擇器 vs `<input type="date">`；螢幕虛擬鍵盤 vs 依賴實體鍵盤；自訂分段控制 vs `<select>`；自訂捲軸 vs 瀏覽器捲軸；動畫步進器 vs 靜態 `<progress>`；手風琴卡片 vs `<details>`；旋鈕／滾輪 vs `<input type="range">`）。沒有這類 widget 的功能，寫字面列 `N/A \| — \| feature has no non-primitive widgets`，明示其不存在（不是省略這段）。**對應 Constitution §1**：widget 列在這裡時，sr-engineer 改用 HTML 原生元件即屬越權，不算 MVP。」理由（行內）：「這段補上的缺口是：滾輪 widget 從未被列舉 → 出貨了原生 `<input type="date">` → 沒有任何角色有駁回的依據。」接著：「若 `design/<feature>.md` 存在且有 `## Visual Widgets` 段，原樣複製其列；否則讀設計來源或 PRD 線框來列舉。若需要非原生 widget 卻沒有權威來源，停（同 Copy / Strings 的做法）。」 | core | Constitution 的 widget 例外依賴 spec 有這段；reviewer-visual Step A.5 讀其列並跳過 `N/A` | `content/const-02-design-mvp.md:2`；reviewer-visual `:20,77`；`constitution-rationale.md:48-50` |
| P16 | `:32` | Visual Structural Assertions：「（v3.26.0；`design/<feature>.md` 的 mode ≠ no-design 時必填）原樣複製 design-auditor 的 `## Visual Structural Assertions` 表（`assertion id \| surface \| required element/state \| source node/token`）。這些是 reviewer-visual Step C 標記 pass/fail、server 在 PASS 時強制的機器可檢查結構。設計文件有這段就複製；若設計有視覺畫面卻沒有斷言表，停（`tw_update_state(status=Blocked, next_role="design-auditor", pending_notes=["PM blocked: design lacks Visual Structural Assertions"])`）——不要在沒有結構合約的情況下出貨視覺工作。」 | core | reviewer-visual Step C 讀 spec 的列；pm→design-auditor 的 Blocked 路由 | reviewer-visual `:67`（design 文件有同一份，部分退路）；`tools/transitions.ts:207` |
| P17 | `:33` | Out of Scope：「明確的排除項目。」 | craft | 寫 spec 的做法；沒有任何角色或 server 讀這一段 | 無 |
| P18 | `:34` | Dependencies / Prerequisites：「阻擋性的 task 或條件。若 `design/<feature>.md` 有 `## Layout / Canvas` 段，必須把其中固定或響應式的決定與根畫布尺寸原樣抄到這裡。」 | core | Question Batch 的答案、deferred surface、Layout 決定都寫在這裡 | architect `:19,23,74`；P33、P38 寫入此段 |
| P19 | `:35` | Cut：「在 fan-out lane 中必填（分支 `feat/<lane>-…`，且分支上的 `specs/fanout-<id>.md` 有本 lane 的列），其他情況選填：Cut-Approval 的行內切票表原樣（確切表頭在 Gate Summary 下方），每張票一列。每個 `touches` 格列出以反引號包住的 repo 路徑，斷詞方式同 manifest 的 `擁有` 格（一段文字含 `/` 或以副檔名結尾即為路徑；兩者都沒有時，若 repo 追蹤一個同名的根目錄檔案也算路徑）；只有與 lane 列 `擁有` 格中某個 token 完全相同時才用 glob；只寫治理帳務的票填 `—`。若切票點名一個只需要重設基準的測試（票檔格式的 batch 規則：lane 範圍格中的 `需要更新基準` 註記，或你發現的紅燈測試），先在 `## Added during build` 加一個用反引號寫出其完整路徑的 scenario，再跑 `check --cut`。」 | core | `fanout.mjs check --cut` 解析這段；Manifest tier 條件 (3) | `tools/fanout-manifest.ts:2746-2890`；`content/const-08-chain-31-mid.md:3`；`docs/ticket-format.md:255-262` |
| P20 | `:37-71` | 範例：「### 範例——最精簡的完整合格 spec（簡單的非設計功能）」，內容是 `cli-version-flag` 的完整 spec：Problem Statement「使用者不讀 package.json 就無法查已安裝的 CLI 版本。」；User Stories「身為 CLI 使用者，我想要 `--version` 印出版本，好讓我能針對正確的 build 回報 bug。」；AC1「已安裝 CLI 時，執行 `mycli --version`，印出 package.json 的版本並以 0 結束。」；Copy / Strings 一列 `version.output \| mycli v{version} \| authored-here — 沒有權威來源；格式為方便 grep 而選`；Visual Tokens 一列 `N/A \| — \| — \| 功能沒有視覺字面值`；Visual Widgets 一列 `N/A \| — \| 功能沒有非原生 widget`；Out of Scope「版本字串中的 build metadata（commit hash）。」；Dependencies / Prerequisites「無。（省略 Visual Structural Assertions：沒有 `design/<feature>.md`，mode = no-design。）」 | craft | 示範維護者的 spec 寫法（含 P7、P8、P17）；N/A 列的規則已寫在 P14、P15 本身 | 無直接引用（P16 的「omitted」慣例只在此出現） |
| P21 | `:73-77` | Task Format：「```- [ ] T01 [P0] <description> \| depends_on: none／- [ ] T02 [P1] <description> \| depends_on: T01```」 | core | task 列格式由工具解析 | `tools/tasks-file.ts`；architect `:27,75` 要求 `[P0]` 任務 |
| P22 | `:78` | 「`P0` = 關鍵／阻擋 · `P1` = 高 · `P2` = 一般。一個 task = 一次 sr-engineer session（`task_size` 預算）。先切 qa-engineer 的測試 task，再切依其建置的 sr-engineer task。」 | core | 優先級是格式的一部分；task 大小與先後是 chain 規則 | `content/const-01-core-head.md:19`；sr `:49` |
| P23 | `:80` | Release-bookkeeping 歸屬規則：「（v3.58.0，C10）任何描述發版帳務的切票項目——版本號、CHANGELOG 條目、`docs/backlog.md` 標記完成——都必須指派給 release-engineer（PASS 之後），預設絕不切到 qa-engineer 或 sr-engineer 的 task 上。把發版雜務切給剛好握有 PASS 脈絡的角色會模糊角色歸屬（A10）。」 | core | 交接邊界，比照 qa「No release bookkeeping」（qa R1 留 core） | qa `:16` 有對稱規則 |
| P24 | `:84` | SOP step 1：「`tw_get_state` → `tw_detect_drift`。」（partial `step1-preflight`） | core | 流程 | — |
| P25 | `:85` | step 2：「審閱使用者需求，以及任何 `research/<topic>.md` 與 `design/<feature>.md` 產物。**若 `design/<feature>.md` 存在**（coordinator 經由 design-auditor 轉來），把它的 *Copy / Strings*、*Visual Tokens*、*Visual Widgets*、*Visual Structural Assertions* 表原樣抄進 spec——不要改寫。只有 auditor 沒列到的字串／token 才另外加，並標為 `authored-here`。接著依序處理 **Gate Summary** 的四個切分／範圍列：Visual State-Count Split → Geometric-Density Split Gate → Parallel-Lane Cut → Scope Decision Gate。當 prompt 或 `tw_switch_role` 的結果帶有架構地圖索引時，在說明專案如何運作之前，先讀與問題相符的段落。」 | core | design-auditor 的產出靠這一步進 spec | `const-13-design-chain-s4.md:13-14`；`coord-01-core-head.md:65,74`；design-auditor `:25-27`；`prompts/build.ts:205` |
| P26 | `:86` | step 3：「**Resource Audit Gate**（constitution §7 *External-reference policy*）——依 Gate Summary 執行。」 | core | Constitution §7 | `const-15-core-tail.md:46` |
| P27 | `:87` | step 4：「**Question Batch Gate**——依 Gate Summary 執行。」 | core | 流程 | — |
| P28 | `:88` | step 5：「**Ambiguity Gate**——依 Gate Summary 執行。不要猜。」 | core | escalation | — |
| P29 | `:89` | step 6：「依 Spec Schema 寫 `specs/<feature>.md`。」 | core | 流程 | — |
| P30 | `:90` | step 7：「以 `tw_add_task`（每個 task 一次呼叫）附加 task 到 `.current/<lane>/tasks.md`。接著通過 **Cut-Approval Gate**（Gate Summary）：在對話中行內呈現切票，並在 step 8 之前停下等人類核准。」 | core | Constitution §3.1 | `const-08-chain-31-mid.md:1` |
| P31 | `:91` | step 8：「`tw_update_state(active_feature=<name>, status=In_Progress, next_role="architect" 或 "qa-engineer", pending_notes=[...])`——`next_role` 是一級路由欄位（schema v7），由 server 驗證 enum；`pending_notes` 是給下一位讀者的自由文字。只有依 Cut-Approval Gate 的派遣分支（Gate Summary；完整機制與信任規則：Constitution §3.1）才帶 `cut_approved: true`。依複雜度決定 architect 或 qa-engineer（≥ 3 個模組、新資料模型或跨領域 API → architect）。迴圈計數：`review_round`（code-reviewer 駁回）與 `sr_return`（sr-engineer 退回 qa-engineer）；任一超過上限後只有 pm 能接手該 feature。」 | core | 路由寫入；架構門檻被 Bugfix mode 引用 | server 路由；P32 |
| P32 | `:93` | Bugfix mode：「（v3.73.0，E2）（小型修 bug 票）：當工作是修 bug 而非新功能時，在 step 8 的 `tw_update_state` 寫入設 `dispatch_mode: "bugfix"` 並路由 `next_role: "qa-engineer"`——預設的 bugfix chain 是 pm → qa-engineer → sr-engineer → code-reviewer，跳過 architect 與 design-auditor（AC1）。Bugfix mode 讓先重現的紀律成為承重：qa-engineer 的紅燈 scenario 測試就是重現（qa-engineer 未記錄新測試時，sr-engineer 在修之前寫重現測試——server 強制），code-reviewer 的 PASS 要求宣告的紅燈集合轉綠且沒有無法解釋的紅燈。**AC4 退回**：若『bug』其實是跨領域的（≥3 模組、資料模型變更或跨領域 API——與路由到 architect 相同的門檻），設 `dispatch_mode: "feature"` 和／或改路由到 architect——bugfix mode 只改變*預設* chain，從不阻擋正當的設計工作。以 feature 為範圍：mode 在同一 `active_feature` 的 chain 中延續，你重新進入時不會重設；只能以明確寫入改變。切票範例：`- [ ] T-BUG-01 [P0] qa-engineer: 把 <症狀> 的 scenario 寫成紅燈重現測試（列在 qa_reports/expected-red_<feature>.txt）\| depends_on: none` 與 `- [ ] T-BUG-02 [P0] sr-engineer: 修 <症狀> 直到重現測試通過 \| depends_on: T-BUG-01`。」 | core | `dispatch_mode` 由 server 驗證並驅動 repro gate；qa、sr、code-reviewer 讀它 | `tools/registry.ts:484`；`tools/handoff-orchestrator.ts:251,555`；qa `:42`、sr `:28`、code-reviewer `:74,87` |
| P33 | `:95` | Amend-Resume 宣告：「（只限 chain 中途修 spec）修 spec 通常經一般入口交回 qa-engineer（`next_role="qa-engineer"`；build 入口的 gate 與切票核准會重新啟動，所以要重新呈現切票）。只有當你的 `pm:In_Progress` 寫入是修一個只涉及 spec 的問題、並恢復一個被擱置的判定者時，才把一級欄位 `resume_of` 設為 `"code-reviewer"`（同時 `next_role` 指向同一角色）作為恢復宣告——server 只在該欄位指名確切的目標角色時接受恢復邊；`pending_notes` 裡舊式的 `resume_of:` 行無效。完整機制：Constitution §3.1。」 | core | server 路由欄位 | `const-08-chain-31-mid.md:9`；`coord-03-core-fallback.md:38` |
| P34 | `:97-99` | Gate Summary 開頭：「## Gate Summary。所有 PM gate 的唯一來源。觸發條件成立時就處理該列。清除動作格中重述的每個 `tw_update_state(...)` 都遵守 Constitution §3 *Escalation call format*。」 | core | Constitution §3.1 指名此處 | `const-08-chain-31-mid.md:1,3` |
| P35 | `:103` | Visual State-Count Split：觸發「設計的 *Visual Baselines* 為單一功能列出超過約 8–10 個標準視覺狀態（每個畫面 × 其 selected／focused／drawer／modal 變體）。」清除動作「切成畫面狀態的 task——共用外殼與共用 widget 先，再切各畫面狀態——並在路由前把切分記錄在 `.current/feature-split.md`（或 task 順序）。**Deferred-surface gate**：若 auditor 的 *Source manifest* 有 `status: deferred` 的列，必須把每一列（pointer 加理由）列在 spec 的 *Dependencies / Prerequisites*——團隊必須知道哪些畫面在沒有覆蓋的情況下出貨。向下相容：沒有 manifest status 欄的舊 `design/<feature>.md` 不需處理。」 | core | 寫 `feature-split.md`（清除 scope gate、join 讀它）；deferred surface 是 design-auditor manifest 的讀取方 | `gates/scope-decision.ts:13-17`；`tools/join-precondition.ts:84-171`；design-auditor manifest |
| P36 | `:104` | Geometric-Density Split Gate：觸發「單一畫面有 ≥ 3 層各自受約束的幾何（多層堆疊的容器約束、不對稱 padding、各有獨立填滿／尺寸規則的巢狀元件）。幾何密度不同於狀態數——一個畫面可以狀態少但密度高。非設計功能不受此 gate 約束。」清除動作「建議切子 task（共用外殼／容器先，再切巢狀元件），並在路由前記錄在 `.current/feature-split.md`（或 task 順序）——與狀態數切分同一個產物。附加性質：不改變上面約 8–10 的狀態數門檻。」理由區塊：「分層的幾何缺陷會互相遮蔽（外層位移掩蓋內層失誤），所以每一層否則都要花自己一輪跨脈絡的視覺審查（分層幾何的根因）。」 | core | design-auditor 把密度觀察交給 pm 並寫明「PM owns the split decision」，沒有退路（比照 qa R2） | design-auditor `:92`（`test/e391` 釘住這個指標） |
| P37 | `:105` | Parallel-Lane Cut：觸發「工作可分成 ≥ 2 組互不觸碰的路徑集合，或人類要求平行 lane。」清除動作「用固定模板，絕不用一般 DAG：**S0 seed**（序列、最先；只凍結共用型別／合約，沒有行為）→ **L1..Ln fan-out**（平行；`touches` 兩兩不相交，各在自己的 worktree／分支／`.current/`）→ **J join**（序列；接線與整合，一個分支、一個 PR）。**逐條 AC 的 `proof:` 稽核**（明確步驟）：把每條 AC 分派給 `touches` 包含其 `proof:` 所斷言檔案的 lane——不是依其主題看起來屬於的 lane；跨兩個 lane 的 `proof:` 歸 J。在 `.current/feature-split.md` 記錄各 lane 及其 `touches`。絕不為平行而平行：若兩個 lane 會共用檔案，或 S0 需要行為，宣告 `serial — shared layer` 並序列切票。」理由區塊：「平行來自以早期凍結的型別為合約的純單元，不是來自 `depends_on` 的順序；依主題分派會讓 lane 重新耦合。」 | core | 寫 `feature-split.md`；lane 模板與 integrator／fan-out 工具的 lane 模型一致 | `tools/join-precondition.ts`；`content/skill-integrator.md` |
| P38 | `:106` | Scope Decision Gate：觸發「`design/<feature>.md` 已啟動（`## Mode` ≠ `no-design`）且沒有記錄範圍決定——server 以 `CUT_APPROVAL_REQUIRED` 擋下你 step 8 進入 build（architect／qa-engineer）的交接。非設計功能（沒有設計檔或 `## Mode` = `no-design`）不受約束——不需處理。」清除動作「在同一次路由寫入解決——擇一：(a) 若你依上面各列切分，你已建立 `.current/feature-split.md`，即清除此 gate；或 (b) 若功能適合作為單一功能，在 step 8 的 `tw_update_state` 設 `scope_decision: "single-feature"`（可加 `scope_decision_why`）。」 | core | server gate | `gates/scope-decision.ts`；`const-08-chain-31-mid.md:1` |
| P39 | `:107` | Resource Audit Gate：觸發「一律——掃描每份提供的需求文件中的外部參照：至少 grep `http(s)://`、`figma`、`sketch`、`mockup`、`設計圖`、`URL`、`link`、`see <ticket>`、`Azure DevOps`、`JIRA`。」清除動作「每個命中都推定為承重——分類為 `fetch / index / ignore`，並在你的 `tw_update_state` 寫入記為一筆 `external_refs`（state 為 `fetched`／`indexed`／`user-confirmed-ignorable`）；傳這個欄位會整個取代陣列。留為 `unresolved` 的條目會擋下你 step 8 進入 build 的路由寫入（`EXTERNAL_REFS_UNRESOLVED`）；完全漏掉已知承重的參照等於讓 gate 失效——兩者都不要做。零命中 → 省略此欄位（不存在 = 不阻擋）。不要讓 architect、qa-engineer 或 sr-engineer 悄悄延後任何一個。」 | core | Constitution §7 指名此處；server gate | `const-15-core-tail.md:46`；`gates/external-refs.ts`；architect `:19`；`coord-03-core-fallback.md:35` |
| P40 | `:108` | Source-Credibility Gate：觸發「（E4）只需知道——你不撰寫這個證明；design-auditor 在每個 `audited` 的 `## Source` 列記錄 `credibility: full-page-composite`（它的 step 2b）。對抓取型的 `design/<feature>.md`（`## Mode` ∈ `figma`/`sketch`/`xd`/`penpot`），缺少或錯誤的證明會以 `SOURCE_CREDIBILITY_UNVERIFIED` 擋下你 step 8 進入 build 的交接。」清除動作「不要手改設計檔——路由回 `design-auditor` 重跑 step 2b 並記錄證明，再重試 build 交接。」 | core | server gate 的處置路由 | `tools/handoff-orchestrator.ts:495-529`；`coord-03-core-fallback.md:36` |
| P41 | `:109` | Question Batch Gate：觸發「任何你本來會在流程中途問的澄清：step 3 的 Resource Audit fetch／index／ignore 決定，加上任何會觸發 step 5 的模糊點。若沒有累積任何澄清 → 不做事（安靜跳過）。」清除動作「預先、行內、編號、≤ 4 題（超過就分 2 批）一次問，每題附建議答案；結束這一輪（作為 subagent：經由 coordinator）。答案寫進 **Dependencies / Prerequisites**。」理由區塊：「每一次中途 `Blocked` 往返都要人類切換一次脈絡；預先批次把 N 次往返變成 1 次，讓自動路由從 PM 起不中斷地跑。」 | core | 與人類互動的流程與交接；P9 指向它 | P9；P18 |
| P42 | `:110` | Ambiguity Gate：觸發「Question Batch 盡力解決後，承重需求仍不完整或互相衝突。」清除動作「停。呼叫 `tw_update_state(status=Blocked, pending_notes=["PM blocked: ambiguous — <detail>"])`。不要猜。」 | core | escalation | coordinator 依 Blocked 路由 |
| P43 | `:111` | Cut-Approval Gate：觸發「在切分／範圍決定之後、路由到 build 角色之前（step 8 → architect／qa-engineer）。完整機制與信任規則：Constitution §3.1。」清除動作「在對話中以一般 markdown 表**行內**呈現切票並停下等人類核准——不要用 `AskUserQuestion`；等人類在對話中核准。每張票一列，表頭確切如本表下方所引。**`design-link` 規則**：視覺分支啟動時——`design/<feature>.md` 存在且 `## Mode` ≠ `no-design`（與 server PASS gate 使用的 `hasDesignModeRequiringVisual()` 訊號相同）——每張觸及視覺畫面的票必須在 `design-link` 欄帶 Figma **node id 加標準 URL**，重用 design-auditor 在 `## Source` manifest（`pointer` 格）凍結的**同一個 node-id token**：Figma `node-id`（如 `12:345`）加標準 URL `https://www.figma.com/design/<fileKey>/<name>?node-id=<node-id>`——讓票 → baseline 列 → capture 都指向同一識別碼。不觸及視覺畫面的票填 `—`；分支未啟動時（沒有設計檔，或 `## Mode` = `no-design`），每列都填 `—`。**派遣分支（誰設旗標）**：同脈絡派遣（lite、完整非 subagent，或 tw_switch_role 備援）：若你親眼見到核准，在你自己的 step 8 寫入設 cut_approved: true。Subagent 派遣：若你在呈現草稿後結束這一輪，不要設 cut_approved——以草稿作為最終回覆結束這一輪；coordinator 在路由到 build 前設定它。在 Constitution §3.1 的 manifest tier 下，寫入者可以不停下就設旗標；你仍要呈現切票並仍要停下。」 | core | Constitution §3.1 規定角色動作在此、不得重述 | `const-08-chain-31-mid.md:1`；`coord-03-core-fallback.md:34,42`；`coord-02-host-dispatch.md:9` |
| P44 | `:112` | Manifest-Tier Self-Attestation：觸發「工作區是 fan-out lane（Spec Schema **Cut**）。」清除動作「寫 `## Cut` 段，執行 `node <agc install>/scripts/fanout.mjs check --cut specs/fanout-<id>.md <lane> specs/<feature>.md`（`<agc install>` = agc 的安裝目錄；repo 的 addendum 可提供自己的呼叫形式），在最終回覆中引用其 exit code，並讓浮水印前的最後一行恰為下列之一：`manifest-tier: no option choice, no needs-human-ruling item`（切票沒有要人類選的選項，也沒有 `needs human ruling` 項目）或 `manifest-tier: not eligible — <理由>`。絕不以此為依據設 `cut_approved`——Cut-Approval Gate 的派遣分支不變。」 | core | Constitution manifest tier 條件 (4)；coordinator 比對這兩個字面字串 | `const-08-chain-31-mid.md:3`；`coord-03-core-fallback.md:44`；`docs/lane-protocol.md:117-119` |
| P45 | `:113` | Integrator Stage 0 cut：觸發「integrator 的 brief 為它的 Stage 0 派遣你。」清除動作「只寫 brief 指名的切票檔：在下方的 Cut-Approval 表頭下每張票一列（`id` = backlog id，否則 `NEW-<n>`），接著把每個未決問題寫成 `needs human ruling` 項目。不寫 spec、不寫 `tasks.md`、不做寫入型 `tw_*`（讀取照常）。不要停下等核准——人類會連同 integrator 的 manifest 一起核准這個檔。最終回覆：檔案路徑。」 | core | integrator Stage 0 依賴，沒有退路 | `content/skill-integrator.md:24,41,58,78,81` |
| P46 | `:115-117` | 「Cut-Approval 行內切票表表頭（確切，每張票一列）：`id \| desc \| depends_on \| est. files \| touches \| design-link`」 | core | `check --cut` 逐字比對表頭 | `tools/fanout-manifest.ts:52-53`；coordinator-lite `:21` |
| P47 | `:119` | 「`touches` = 該票實際寫入的 repo 路徑／glob，不含治理帳務（`tasks.md`、`.current/**`、`qa_reports/**`、`review_reports/**`）；lane 票的集合必須互不相交。」 | core | `check --cut` 解析 `touches` | `tools/fanout-manifest.ts:2849-2885`；`test/e164-e167-content.test.mjs:123-138` |

建議歸 craft 的共 6 段：P3 Persona、P7 Problem Statement、P8 User Stories、P17 Out of Scope、P20 範例 spec，其餘 41 段歸 core。

## 其他 content／templates 對擬歸 craft 段落的引用

| 段落 | 引用 | 依據 |
|---|---|---|
| P3 Persona | 無 | `grep -rn "Halts on ambiguity\|Staff-level Technical Product" content/ templates/` 只命中 `content/skill-pm.md:7` |
| P7、P8、P17 | 無（沒有角色以段名讀 Problem Statement、User Stories、Out of Scope） | subagent 調查（`content/**`、`templates/**`、`docs/lane-protocol.md`、`docs/ticket-format.md`） |
| P20 範例 | P16 的「omitted」說法只在範例內出現；無外部引用 | 同上 |

## 測試盤點（subagent 調查，未執行）

現況：`content/skill-pm.md` 119 行、23322 bytes（`wc -c -l`）；`test/context-budget.test.mjs:489` 的 pm 上限 ≤ 5330 ~tok，目前量得 5330，剛好等於上限，只會因切分而變小。

刪任何一行就會失敗的（行數或行號釘住）：

| 測試 | 釘住的內容 |
|---|---|
| `test/e426-ticket-scenarios-fixed.test.mjs:120`（AC3） | 檔案剛好 119 行 |
| `test/e499-batch-rebaseline.test.mjs:66,96`（S4） | `PM_LINES_BEFORE = 120`（`split("\n")` 長度） |
| `test/e562-agent-map-index.test.mjs:333,336,352`（S6） | `BASE_LINE_COUNTS["skill-pm.md"]=119`；第 85 行結尾是 `Parallel-Lane Cut → Scope Decision Gate. ` 加地圖索引句 |
| `test/e413-pm-question-batch-inline.test.mjs:13-40` | 以陣列索引讀 `lines[108]`（Question Batch 列）與 `lines[110]`（Cut-Approval 列） |

擬歸 craft 的段落自身的文字釘：P3、P7、P8、P17、P20 都沒有測試釘住（Persona、Output rule、範例 spec 只受上面的行數影響；`test/widget-shape-spec.test.mjs` 的 `N/A` 列正規式由 `:31` 本身滿足）。`test/context-budget.test.mjs:64-82` 釘住 `MUST contain these H2`（`:17`），P6 必須保留。

擬留 core 的段落被釘住的（core 文字不動就不受影響，列出供票檔 allowed paths 參考）：`context-budget:64-82,379,445,468`、`ac-execution:424`、`e426` AC1／AC2（`:20-24` 逐字）、`e499` S4（`:35`）、`e288`、`e296`、`e350`、`cut-approval-gate:615`、`e164:136`、`e543:112`、`e391:47`、`e437:33`、`e438:61-68,138-157`、`e439:34-36,93`、`e440:83-104`、`e433:387`、`repro-first-gate:571`、`widget-shape-spec`、`pixel-perfect-design-coverage:65,78`、`e410:62`、`e453:128,419`（pm 的 gate code 集合恰為 `CUT_APPROVAL_REQUIRED`、`EXTERNAL_REFS_UNRESOLVED`、`SOURCE_CREDIBILITY_UNVERIFIED`）、`error-code-contract:539`、`e462:308`（`gates/registry.ts:77-79` 把 skill-pm.md 列為這三個 code 的引用處）。

以 pm 當整檔覆蓋角色的測試（ticket-reviewer 第 1 輪補）：`test/skill-frontmatter.test.mjs:148-166`、`test/e478-switch-role-install.test.mjs:137-146`、`test/skill-manifest.test.mjs:474-487` 寫 `.current/skill-pm.md` 並要求整檔送出；pm 登記後 registry 角色不讀該檔（`docs/tickets/E602.md` change 3），三者改用 `ticket-reviewer`，比照 `docs/tickets/E605.md:47-49`。

比對整段送出文字的：`test/fixtures/compose-golden/*` 沒有 pm SOP 本文（只有 constitution 對 pm 的引用）。`test/skill-manifest.test.mjs:245`（`composeSkill("skill-pm.md")` 等於原檔）與 `:407`、`test/e469-install-path.test.mjs:83,97`、`test/e478-switch-role-install.test.mjs:88,100,127-135` 用即時 `content/` 重算預期值；pm 登記進 registry 後要加 core 標題（同 E602、E606 的 Test impact）。`e478` 要求 pm 原檔至少留一個 `<agc install>`（`:20`、`:112`，都在 core）。`test/eval/scenarios.mjs:64-80` 的 pm 案例只依賴 Ambiguity Gate 行為與 frontmatter 的 `sonnet`。

`docs/agent-map.md` 引用 `content/skill-pm.md:13,14,16-35,20,34,85,91,97`（`:127,129,134,137,141,155`）；`scripts/check-agent-map.mjs:80-120` 只檢查行號沒超出檔尾，刪行後要手動更新。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-16 | pm 逐段歸屬 | 照建議：歸 craft 的是 P3 Persona（`:6-7`）、P7 Problem Statement（`:18`）、P8 User Stories（`:19`）、P17 Out of Scope（`:33`）、P20 範例 spec（`:37-71`）；其餘 P1、P2、P4–P6、P9–P16、P18、P19、P21–P47 全部歸 core，含兩個切分 gate（`:103-104`）、Resource Audit 的 grep 字詞清單（`:107`）與 `proof:` 範例（`:21-24`） | — |
| R2 | 2026-12-16 | Q2 — registry 載入步驟 | pm 登記進 `prompts/role-guide.ts`，載入步驟 `2`（step 2 審閱需求、step 4 Question Batch 已會用到 craft，`content/skill-pm.md:85,87`） | — |
| R3 | 2026-12-16 | Q3 — role guide 檢查的位置 | step 6（`:89`）原位改為 ``6. Write `specs/<feature>.md` using the Spec Schema, then run every check your role guide lists on the spec; if it lists none, skip this.``；不新增行，最上層步驟號維持 1..8 | — |
| R4 | 2026-12-16 | Q4 — Spec Schema 開頭 | `:17` 改為 ``Every spec MUST contain these H2 sections, in order; sections your role guide adds may go before, between or after them:`` | — |
| R5 | 2026-12-16 | Q5 — 維護者的 craft | R1 移走的五項原文依檔案順序搬到本 repo `.claude/skills/agc-pm/SKILL.md`，`.current/.config.json` 的 `roleGuides` 加 pm；比照 `2026-12-16-stack-pack-portability.md` R32、`2026-12-16-role-guide-qa-engineer.md` R6、`2026-12-16-role-guide-code-reviewer.md` R6 | — |
| R6 | 2026-12-16 | Q6 — `design-link` 與 §6 的衝突 | 另開一張票處理（不併入 pm 切分票）。衝突：`content/skill-pm.md:111` 的 `design-link` 規則要求 `https://www.figma.com/design/<fileKey>/…` 的完整 URL，Constitution §6 *Information hygiene* 禁止持久輸出含 design-tool file key（`content/const-15-core-tail.md:21`）；修法方向另題裁定 | — |
| R7 | 2026-12-16 | Q7 — pm 切分的拆票與波次 | 一張票 E607（R1–R5 的切分、registry 登記、本 repo role guide、docs 角色清單、行數與行號測試、`docs/agent-map.md` 的 pm 行號、`context-budget` 的 pm 上限改為切後量得的值），依賴 E606，第 7 波；第 1–6 波照抄 E601–E606 | — |
| R8 | 2026-12-16 | Q8 — 修法方向（R6 的方向題） | 刪掉 pm 切票表的 `design-link` 欄：`content/skill-pm.md:111` 刪去 `design-link` 規則整段，`:117` 表頭改為 `id \| desc \| depends_on \| est. files \| touches`，`tools/fanout-manifest.ts:53` 的 `CUT_HEADER` 去掉最後一欄，`check --cut` 只接受新表頭（舊表頭回 `CUT_HEADER_DIFFERS`），隨 6.0.0 發布。理由：切票表的讀者是人類、coordinator、`check --cut`、integrator、coordinator-lite（`content/coord-03-core-fallback.md:34,42,44`；`tools/fanout-manifest.ts:2849-2885`；`content/skill-integrator.md:78-81,115-117`；`content/skill-coordinator-lite.md:21`），只有人類讀 `design-link`，而人類不讀它 | 前一批未裁定的「只留 node id」建議 |
| R9 | 2026-12-16 | Q9 — backlog 票表的 `design-link` 欄 | 不動（`docs/backlog.md:78`；`scripts/check-md-tables.mjs:120`；`scripts/check-bookkeeping.mjs:33`；`tools/lane-ticket-allocation.ts:53`） | — |
| R10 | 2026-12-16 | Q10 — E608 波次 | E608 排第 8 波，依賴 E607；兩張都改 `content/skill-pm.md`（`test/e413-*` 只檢查 `:111` 含兩段字串，E608 不需改它） | — |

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

第 1–6 波是 `2026-12-16-stack-pack-portability.md`、`2026-12-16-role-guide-qa-engineer.md`、`2026-12-16-role-guide-code-reviewer.md` 已核准的波次，原樣抄錄；本場新增第 7、8 波。理由：E607 和 E606 會改到同樣的檔案（`prompts/role-guide.ts`、`.current/.config.json`、`docs/config.md`、`docs/agent-map.md`、`test/skill-manifest.test.mjs`、`test/e469-install-path.test.mjs`、`test/e478-switch-role-install.test.mjs`）；E608 和 E607 都改 `content/skill-pm.md`（R10）。

## Review

- 2026-12-16 — ticket-reviewer, subagent mode, round 1: 1 blocking challenge (E607 lacked `test/skill-frontmatter.test.mjs`, which writes a `.current/skill-pm.md` whole-file override that a registered role no longer reads) and 4 advice items (two more override tests, `e478:137-146` and `skill-manifest:474-487`, named; the agent-map sub-bullet on Problem Statement, User Stories and Out of Scope reworded; `skill-manifest:245` expected to stay green; E608's context-budget cap re-measured to zero headroom). All five were factual and fixed by spec-workshop; the override tests move to `ticket-reviewer` as E605 did for E602 S7. None challenged a ruling. Round 2: `close`, all five confirmed fixed.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-16 | human | Rulings R1–R10 (R1–R5, R7, R9, R10 matched the recommendation; R6 opened a ticket against the recommendation; R8 is the human's own direction, replacing the node-id-only recommendation), the wave table (waves 1–6 E601–E606 as approved; wave 7 E607 depends on E606; wave 8 E608 depends on E607), ticket files E607 and E608, backlog rows E607 and E608, agent-map Rulings index line for R8 | this record; `docs/tickets/E607.md`, `docs/tickets/E608.md` |
