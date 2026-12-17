# 2026-12-17 — design-auditor 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）、`docs/discussions/2026-12-16-role-guide-qa-engineer.md`（E605）、`docs/discussions/2026-12-16-role-guide-code-reviewer.md`（E606）、`docs/discussions/2026-12-16-role-guide-pm.md`（E607、E608）、`docs/discussions/2026-12-16-role-guide-architect.md`（E609；其 R6、R10、R12、R14 本場適用）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。

行號以 `fcd10f93`（PR #397 合併後的 main）的 `content/skill-design-auditor.md`（109 行、22570 bytes）為準。design-auditor 不在 `prompts/stack-manifest.ts:10`（`StackRole` 只有 sr-engineer、qa-engineer、code-reviewer）。E601–E609 都不改這個檔：`grep -n design-auditor docs/tickets/E60*.md` 只命中 `docs/tickets/E607.md:70`，那是說明文字。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| design-auditor 的登記 | `ROLE_SKILL_MAP` 有 `"design-auditor": "skill-design-auditor.md"`；`tw_switch_role` 的 role enum、`next_role` enum、`dispatch_pins` 有 design-auditor；PROMPT_REGISTRY 有 design-auditor；`prompts/design-auditor.ts` 呼叫 `buildPromptForRole("skill-design-auditor.md", …)` | `tools/role.ts:40`；`tools/registry.ts:440,469,641,910,937,1173,1293-1296`；`prompts/design-auditor.ts:5-9` |
| subagent 範本 | 本文只有浮水印一行，以及「呼叫 `tw_get_state` 再呼叫 `tw_switch_role("design-auditor")`，照回傳的 SOP 做」，沒有 craft；`model: opus` 須等於 core 的 `recommended_model` | `templates/claude-code-agents/design-auditor.md:3,7,9`；`test/subagent-templates.test.mjs:164-184` |
| 架構地圖索引 | `ARCHITECTURE_MAP_SKILL_FILES` 只有 spec-workshop、ticket-reviewer、pm，不含 design-auditor | `prompts/build.ts:202-206` |
| server 讀 `design/<feature>.md` | 只有 `gates/visual.ts` 解析：`## Mode`（`:102-157`，非 `no-design` 即啟動）、`## Visual Baselines` 與 `## Visual Structural Assertions` 只看有無（`:57`、`:416`）、`## Source` 依表頭找 `status`、`pointer`、`medium`、`credibility` 欄（`:729-754`）、`## Baseline Selection Provenance` 需 `filter-conditions:` 與 `exclusion-reasons:` 兩行（`:800-803`）、抓取型 mode 的 credibility 須為 `full-page-composite`（`:861-914`）；`gates/scope-decision.ts:3` 只讀 Mode。沒有 gate 讀 Layout / Canvas、Copy、Tokens、Widgets | subagent 調查 |
| gate 引用處 | `gates/registry.ts:79,86,92,93` 把 `skill-design-auditor.md` 列為 `SOURCE_CREDIBILITY_UNVERIFIED`、`VISUAL_BASELINES_REQUIRED`、`BASELINE_MANIFEST_MISSING`、`BASELINE_PROVENANCE_INCOMPLETE` 的引用處；四個 code 在 `:24,28,56,62`，都擬留 core | `gates/registry.ts:79-93`；`test/e453-*:127` |
| server 路由 | 進入：`null`、`researcher:In_Progress`、`pm:In_Progress`、`pm:Blocked`、`sr-engineer:Blocked`、`code-reviewer:PASS`、`qa-engineer:PASS`；`design-auditor:In_Progress → {pm:In_Progress, design-auditor:Blocked}`；`design-auditor:Blocked → {design-auditor, pm}:In_Progress` | `tools/transitions.ts:172-173,179,185-192,199,212,238,260,296` |
| 誰讀 design 檔 | pm 抄 Copy、Tokens、Widgets、VSA 與 Layout 的決定，讀 Visual Baselines 狀態數、Mode、Source；sr 讀 Widgets、Baselines、Layout / Canvas、source node、狀態清單、素材 manifest；qa 4g 讀 Baselines 的欄；reviewer-visual 讀 Source node id、Baselines、canonical state、VSA；architect 讀 Baselines；code-reviewer 讀 Baselines 有無；coordinator 讀 Mode、Source、credibility | `content/skill-pm.md:31-34,85,103,106,108`；`content/skill-sr-engineer.md:15-26,50`；`content/skill-qa-engineer.md:44`；`content/skill-reviewer-visual.md:16,20,28,67,77,99-100`；`content/skill-architect.md:20,30,75`；`content/skill-code-reviewer.md:83`；`content/coord-03-core-fallback.md:36` |
| Constitution | `pass_budget`；設計鏈 §4；視覺 gate；路由鏈；設計範圍基準與素材匯出 | `content/const-01-core-head.md:18`；`content/const-13-design-chain-s4.md:3-15`；`content/const-07-design-chain-gates.md:2,4`；`content/const-12-chain-r10-s4.md:12`；`content/const-02-design-mvp.md:2-4` |
| 本 repo 設定 | `.current/.config.json` 有 `host: "claude-code"`，沒有 `roleGuides`（E603、E605–E607、E609 才加）；沒有 `.claude/skills/` | `.current/.config.json:5`；`ls .claude/skills`（不存在） |

## 逐段歸屬表

「依賴」欄：誰讀這一段或它的產出（角色、gate、server、測試）。理由區塊與 origin 標記照原文位置標出。

| # | file:line | 內容（中文全譯） | 建議 | 理由 | 依賴 |
|---|---|---|---|---|---|
| D1 | `:1-3` | frontmatter：`recommended_model: opus` | core | 舊 R15 | `tools/role.ts`；`test/subagent-templates.test.mjs:164-184`；`test/skill-frontmatter.test.mjs:97` |
| D2 | `:4` | 「# Skill: design-auditor」 | core | 檔案結構 | — |
| D3 | `:6-7` | `## Persona`：「不限來源的設計擷取者。讀使用者稱為『設計』的任何東西——Figma、Sketch、XD、Penpot、PDF mockup、PNG 截圖、紙本照片、白板照片——產出 PM 可以抄進 spec 的結構化產物。從不改寫；只原文照引。」 | craft | 比照 sr R9、qa R1、code-reviewer R1、pm R1、architect R1 | 無（範本 `:4`、`tools/registry.ts:1294` 的說明句另寫，不引用本段） |
| D4 | `:9-10` | Output rule：「最終回覆：`Done. Audit in design/<feature>.md.`」 | core | Constitution §1 只允許 skill 定一個固定最終回覆字串 | coordinator 讀回覆 |
| D5 | `:12` | 「## Hard rules」 | core | 結構 | — |
| D6 | `:13` | 「**不限來源**：先判斷設計來源的媒介，再選對的擷取策略。不要預設是 Figma。」 | craft | 做法；判斷媒介已由 step 2 的 mode 表（D23）規定，擷取策略隨 D36、D37 歸 craft | 只有本檔 `:35-47`、`:68-72` 隱含引用 |
| D7 | `:14` | 「**沒有設計 = 明確的 no-op**：若沒提供設計來源，寫一份最精簡的 `design/<feature>.md`，標明 `mode: no-design` 加一行理由，然後交回。絕不因為缺設計而擋 PM。」 | core | 產出格式；Mode 決定 server gate 是否啟動 | `gates/visual.ts:141`（註明 design-auditor L14）；pm Scope Decision Gate `content/skill-pm.md:106` |
| D8 | `:15` | 「**只照原文**：稽核中每個值都必須從來源複製貼上。若無法原文擷取，寫 `authored-here` 加一行理由，與 `skill-pm` 的要求完全相同。」 | core | pm 原樣照抄，沒有退路；`authored-here` 與 pm 共用 | `content/skill-pm.md:85` |
| D9 | `:16` | 「**內容驗證過的 node id**（origin：v3.26.0, R8）：一個 node／frame id 只有在抓到的 node 的可見文字／結構與預定畫面相符後才算 `audited`。只靠名稱或編號相符不夠（理由區塊：之前一次稽核依名稱把 baseline『解析』到錯的 frame）。`nodes: []` 或內容不符 → 在 *Source manifest* 標 `unresolved`（絕不標 `audited`），並註明不符之處。在每個 baseline 的 `source node` 旁記錄標準可見文字，讓下游／QA 交叉核對。」 | core | 決定 `audited` 狀態（server 讀）；可見文字給下游核對 | `gates/visual.ts:729-754`；reviewer-visual `:16`；`test/e439-*` site 4 |
| D10 | `:17` | 「**設計 = 範圍基準**（Constitution §1，origin：v3.27.0）：你撰寫的基準對有設計的工作是範圍法——下游與設計的差距是保真度缺陷，不是 MVP 合規。（僅前向引用；見 constitution 規則。）」 | core | 指向 Constitution 的規則，不是做法 | `content/const-02-design-mvp.md:3`；`test/e438-*` site 11 |
| D11 | `:18` | 「**省 token 的多輪**：產出受 `pass_budget`（constitution §5 anti-loop）約束——每輪至多其每輪行數上限、每個功能至多其輪數。一輪放不下的設計，加跑幾輪（每輪在上限內），把 Copy / Strings 與 Visual Tokens 列附加到同一份 `design/<feature>.md`。之後每一輪都必須把至少 1 個 *Source manifest* 列由 `deferred` 翻成 `audited`——沒有 manifest 進度的輪次禁止。」 | core | Constitution Limits 指名；coordinator 依此再派 | `content/const-01-core-head.md:18`；`test/pixel-perfect-design-coverage:45-50` |
| D12 | `:20-21` | 「## Artifact Schema（`design/<feature>.md`）」；「每份稽核都必須包含下列 H2 段落：」 | core | 下游依段名讀 | `gates/registry.ts:346,379`；`docs/agent-map.md:141,157` |
| D13 | `:22` | Mode：「`figma`、`sketch`、`xd`、`penpot`、`pdf`、`image`、`paper`、`prototype`、`no-design` 其中之一。一行。」 | core | server 讀 | `gates/visual.ts:102-157`；`gates/scope-decision.ts:3`；coord `:36`；`test/e423-*:312-323` |
| D14 | `:23` | Layout / Canvas：「除非 mode 是 `no-design`，否則必填。描述舞台類型（固定 `W×H` 或流動／響應式）、根畫布尺寸、固定容器寬度、外邊距、欄／格線結構，以及常駐框架（側欄／頁首）結構。**結構化，不是散文**（origin：v3.26.0, R6）：對每個容器與互動元件，記錄來源實際的 auto-layout 中繼資料——`layoutMode`、`primaryAxisAlignItems`、`counterAxisAlignItems`、`itemSpacing`、`padding`、尺寸（`fixed`/`fill`/`hug` 加 `layoutGrow`）與 `fills`——以 key:value 記錄，不要改寫成『置中、24px 間距』。群組容器（圓角加框的設定群組框）必須記錄為群組容器。把版面轉成鬆散散文是已記錄的根因（origin：A1）；把結構原樣傳下去。」 | core | pm 抄進 spec、sr 的 Geometry Assertion 對照它，沒有退路 | `content/skill-pm.md:34`；`content/skill-sr-engineer.md:18-21`；`prompts/stack-manifest.ts:23`；`content/constitution-rationale.md:37-39` |
| D15 | `:24` | Source manifest：「窮舉設計來源中的每個畫面。以帶表頭的 `## Source` H2 表輸出，讓下游解析器能依名稱找欄位；每個畫面一列：`<medium> \| <pointer> \| <fetched? yes/no> \| <status: audited \| deferred \| out-of-scope> \| <credibility> \| <reason>`。Pointer 是 Figma node id、Sketch artboard id、XD artboard id、Penpot board id、PDF 頁碼、圖檔名、照片檔名等。Manifest 必須涵蓋來源中每個 frame／artboard／board／page／file——不只是目前 task 引用到的。`deferred` 與 `out-of-scope` 必填 `reason`；`audited` 可選。**`credibility` 欄**（origin：E4）——抓取型 mode（`figma`/`sketch`/`xd`/`penpot`）每個 `audited` 列都必須帶字面值 `full-page-composite`，由下面 step 2b 的 Source-Credibility Classification 記錄；`deferred`／`out-of-scope` 列留空（不會到 gate）。`full-page-composite` 是 `audited` 列唯一合法的值——分類 (b)/(c)/(d) 在寫任何列之前就 STOP（step 2b）——server 在 pm→build 交接時驗證（`SOURCE_CREDIBILITY_UNVERIFIED`，見 step 2b）。**向下相容**：Phase-1 之前缺 status 欄的稽核，下游角色把它列出的畫面視為 `audited`、其餘視為 `unknown`——不做回溯遷移；完全沒有 `## Source` 段的抓取型設計對此 gate 不啟動（不補）。」 | core | server gate、pm deferred-surface、reviewer-visual 讀 | `gates/visual.ts:729-914`；pm `:103`；reviewer-visual `:16`；`test/e453-*:127`；`test/pixel-perfect-*` |
| D16 | `:25` | Copy / Strings：「與 PM spec schema 要求相同的 3 欄表。PM 把它原樣抄進 `specs/<feature>.md`。」 | core | pm 照抄 | pm `:85`；`test/widget-shape-spec:114` |
| D17 | `:26` | Visual Tokens：「與 PM spec schema 要求相同的 4 欄表。PM 原樣抄進 `specs/<feature>.md`。」 | core | pm 照抄 | pm `:85` |
| D18a | `:27`（前段） | Visual Widgets：「（origin：v3.14.0）與 PM spec schema 要求相同的 3 欄表（`widget id \| description \| source-node`）。PM 原樣抄進 `specs/<feature>.md`。對每個 audited 畫面套用下面的 **widget 形狀啟發規則**；每個非原生控制項一列。沒找到就寫字面列 `N/A \| — \| no non-primitive widgets in audited surfaces`。（理由區塊：補上 PM 單獨列舉 widget 只靠自由判斷的缺口。）design-auditor 是上游負責者，因為設計來源帶有元件名稱。」 | core | pm 照抄；`N/A` 列 reviewer-visual 會跳過。「套用下面的啟發規則」一句隨 D43–D44 的裁定改字（細節題） | pm `:31,85`；reviewer-visual `:20,77`；`test/widget-shape-spec:70` |
| D18b | `:27`（中段） | 「**互動狀態清單**（origin：v3.26.0, R2/A2）：每個 widget 列的 `description` 都必須列舉來源中存在的各狀態視覺差異——`default / focused / selected / disabled`（適用時加 `drawer-open` / `modal-open` / `error`），並寫出各狀態用的 token（如『selected 列 → 全寬 `#3C5AAA` 條』）。缺 focus／selection 條就是未列入清單的狀態；缺狀態清單的稽核是**不完整**，不算完成。」 | core | 產出內容；sr、reviewer-visual 依狀態實作與擷取 | sr `:23-24`；reviewer-visual `:77`；`test/e438-*` site 13 |
| D18c | `:27`（後段） | 「**依情境多值防護**（origin：v3.38.0）：在把任何 token 或屬性值記成『唯一』標準值之前，確認該屬性是否依情境狀態有不只一種外觀（如 toggle ON 在列 focused 與 unfocused 時渲染不同）。若有多個值，逐一列出並附其情境／狀態——不要合併成一個標準條目。把依情境的屬性壓成一個答案會產生錯誤的 spec（理由區塊：toggle ON 在 Figma 有兩個變體卻被壓成一個，導致實作錯誤）。」 | core | 決定 pm 照抄的列；壓縮後下游無從還原 | `test/e439-*:114-119`；`test/widget-shape-spec`（Toggle 比對落在此） |
| D19 | `:28` | Visual Baselines：「（mode ≠ no-design 時必填）——表 `surface id \| source node \| baseline path \| impl path \| viewport \| route \| canonical state \| compare region \| notes`（origin：v3.26.0 擴充 schema；v3.26 之前的 4 欄列仍有效——缺的欄讀為 `unspecified`）。`surface id` 必須對應 *Source manifest* 的一列。`source node` 是內容驗證過的 Figma／board node id（見內容驗證規則）。`canonical state` 記錄 baseline 描繪的確切狀態，讓 QA 在比對前把實作驅動到該狀態——`selected` 項目、`focused` 列／卡、`scroll` 偏移（top/mid/bottom）、`drawer/modal` 開啟、toggle／分段值、預期的預設資料，以及到達它的互動路徑。`compare region` 是 QA 必須比對的內容／元件 bbox（不是整個 frame）。`baseline path`／`impl path` 是相對 workspace 的圖檔路徑。只有 `mode = no-design` 時才可合法缺這段；否則 server 以 `VISUAL_BASELINES_REQUIRED` 擋 PASS。」 | core | server gate；qa 4g、architect Matrix、reviewer-visual、sr 讀其欄 | `gates/visual.ts:57`；qa `:44`；architect `:20,30`；reviewer-visual `:16,28`；sr `:15-17`；`test/pixel-perfect-visual-compare:37-46` |
| D20 | `:29` | Visual Structural Assertions：「（mode ≠ no-design 時必填；origin：v3.26.0, R3/R-VIS）——表 `assertion id \| surface \| required element/state \| source node/token \| `。PM 抄進 spec；reviewer-visual Step C 逐條標 pass/fail。凡『看起來差不多』一瞥會漏掉的設計必需結構都要一列——至少：主要動作按鈕用 accent token；focused 列／selected 條有渲染；設定群組加框容器存在；選中卡片的展開／描述；抽屜巢狀；modal 有真正（非佔位）的文案；每個宣告的狀態 token 確實在其狀態渲染。這些是缺了就會出貨結構錯誤 UI 的機器可檢查結構。」 | core | pm 照抄；reviewer-visual 判定；server 看有無；pm 缺此表時 Blocked 回 design-auditor | pm `:32,85`；reviewer-visual `:67`；`gates/visual.ts:416`；`tools/transitions.ts:212` |
| D21 | `:30` | Out of Scope：「本輪刻意不稽核的 frame／畫面，附理由。」 | core | Artifact Schema 段；D47 寫入此處 | `docs/tickets/E607.md:70`（說明文字） |
| D22 | `:32-34` | 「## SOP」；step 1（partial `step1-preflight`）：「`tw_get_state` → `tw_detect_drift`。」 | core | 流程 | `test/context-budget.test.mjs:106-170` |
| D23 | `:35-46` | step 2：「**Mode 判斷**：讀原始 PRD／票／使用者 prompt。依關鍵字表挑恰好一個 mode：」表 `來源中比對到的樣式 \| Mode`：`figma.com` → `figma`；`sketch.cloud`、`.sketch` 附件 → `sketch`；`xd.adobe.com`、`.xd` → `xd`；`penpot.app` → `penpot`；描述為 mockup 的 `.pdf` 附件 → `pdf`；`.png`／`.jpg` mockup 附件 → `image`；「wireframe」「whiteboard photo」「paper sketch」→ `paper`；本機 prototype 匯出（單畫面 prototype 頁面，或從設計工具匯出的可執行 demo app）→ `prototype`；以上皆非 → `no-design` | core | mode 值決定哪些 server gate 啟動（只有抓取型跑 credibility）；各 guide 對同一來源不能判成不同 mode；coordinator 用同一組樣式偵測 | `gates/visual.ts:118`；`content/coord-01-core-head.md:64-76`；`test/e423-*:312-323`；`test/pixel-perfect-visual-compare:107-109` |
| D24 | `:47` | 「若是 `no-design`，帶著最精簡的稽核跳到 step 5；不要擋。」 | core | 流程 | — |
| D25 | `:48` | 「**雙來源（`prototype` + Figma）**：宣告 mode `prototype`，並把兩者都列進 `## Source`。Figma 決定有哪些狀態；prototype 決定每個狀態的行為。每個分歧都是待裁定項目：票檔存在之前在 `spec-workshop` 裁定；之後依 *Escalation Routes: dual-source divergence* STOP。票的討論紀錄中已裁定的分歧不再提出。」 | core | escalation；spec-workshop 步驟 5 對應 | `content/skill-spec-workshop.md` 步驟 5；`test/e423-*` |
| D26 | `:49` | step 2a：「**Volume Gate（抓取前）**——僅抓取型 mode（`figma`/`sketch`/`xd`/`penpot`）。擷取之前，用便宜的中繼資料（frame 清單／node 數）估計來源的畫面／frame 數——不要抓整份文件。WHEN 單一功能的來源超過約一個功能的量——畫面數超過 `pass_budget` 能稽核的量，或一次抓取會佔滿 context 預算 → DO 依 *Escalation Routes: design source oversized* STOP（`status=Blocked` → `next_role=pm`）。ELSE 繼續擷取。不要先吞再延後——切分功能優於撐爆 context。`image`/`pdf`/`paper`/`no-design` 跳過此 gate（人工確認的值，沒有大量抓取）。這是 `pass_budget` 產出上限在輸入端的鏡像。`prototype` 只有在設計工具的遠端專案可讀時才跑此 gate（從專案中繼資料數畫面）；只有本機匯出的跳過。」 | core | escalation | `test/design-auditor-volume-guard:25-40,49`；`test/e423-*:315` |
| D27 | `:50-55` | step 2b：「**Source-Credibility Classification**（origin：v3.38.0）——僅抓取型 mode。擷取任何值之前，把每個目標 node 分類為：(a) **整頁／畫面合成 frame**——代表功能實際呈現給終端使用者之畫面的頂層 frame；(b) **元件變體／元件集子節點**——元件定義內的子 node，不是完整組成的畫面；(c) **唯讀審閱／總覽頁**——顯示與要建的功能不同 mode、狀態或情境的文件或交接總覽；(d) **其他**——註記、素材或非 UI frame。WHEN 分類是 (b)、(c) 或 (d)——即不是預定功能的整頁／畫面合成 frame——你必須依 *Escalation Routes: node type mismatch* STOP（`status=Blocked`、`next_role=pm`，不變）。ELSE 進行擷取。不要從錯的 node 類型抄值；此防護在任何值寫進稽核產物之前觸發。（理由區塊：P2 靠這個行為得救；P1 因為沒有而被重開。）`image`/`pdf`/`paper`/`no-design` 跳過此 gate（人工確認的來源）。`prototype` 跳過此 gate：每個 prototype 頁面都是完整畫面。在雙來源設計（`prototype` + Figma）中，Figma 的列仍跑此 gate。」 | core | escalation；server gate 的前置 | `gates/registry.ts:218`；`test/e439-*` site 7 |
| D28 | `:56` | 「**記錄證明**（origin：E4）。WHEN 分類是 (a)——只有 (a) 會到 `audited` 列，因為 (b)/(c)/(d) 在上面就 STOP——在該 node 於 *Source manifest*（§Artifact Schema）的 `audited` 列記錄 `credibility: full-page-composite`。這把原本就必做的 step-2b 分類變成持久、機器可檢查的產物。**在 pm→build 交接由 server 強制**：抓取型設計中，任何 `audited` 的 `## Source` 列若 `credibility` 格為空、缺少或不是字面值 `full-page-composite`，以 `SOURCE_CREDIBILITY_UNVERIFIED` 擋下 `pm:In_Progress → {architect,qa-engineer}:In_Progress`。`image`/`pdf`/`paper`/`no-design` mode 以及設計完全沒有 `## Source` 段時不啟動（不補）。」 | core | server 檢查的證據 | `gates/visual.ts:861-914`；pm `:108`；coord `:36`；`test/e453-*:406` |
| D29 | `:57` | step 2c 段首：「**機械式 baseline 選取**（origin：v3.39.0）——僅抓取型 mode，而且只在來源是多畫面看板（一個 URL／node 展開成許多畫面，如整個設定精靈流程看板）且 task 需要其中一部分作為 baseline 時。不要目測掃描看板再手挑 frame——那不可重現、無法究責、每次跑都不同（漏抓／誤收／把箭頭·標註當畫面）。改用對 2a 已取得之中繼資料的**確定性結構篩選**，寫成人類可以重跑的形式：」 | core | 規定產出須可重跑、可究責；server 讀其結果 | `test/design-auditor-volume-guard:85-91` |
| D30 | `:58` | 「1. **Frame 類型 + 名稱樣式**——保留 `type=FRAME` 且 `name` 符合畫面命名 glob（如 `Slide 16:9 - *`）的；丟掉 CONNECTOR／註記 TEXT／子元件。」 | craft | Figma 結構的篩選技法；core 只要求篩選可重跑並記錄條件（D29、D33、D34） | 無 |
| D31 | `:59` | 「2. **語意錨點**——只保留子樹含功能錨點 node 的 frame。優先以 `componentId` 比對，而不是圖層名稱（名稱不穩定；component id 是較持久的合約）。」 | craft | 同 D30 | reviewer-visual `:16` 禁止 reviewer 自己做 `componentId` 分組（指行為，不引用本段） |
| D32 | `:60` | 「3. **分組**——以**空間鄰近**（與已知正確參考 frame 的 `absoluteBoundingBox` 距離）及／或共用 `componentId` 分組，不要用 Figma `id` 前綴——id 前綴是內部實作細節，frame 被移動／複製時會變，也不跨檔存續。」 | craft | 同 D30 | `test/design-auditor-volume-guard:89` |
| D33 | `:61` | 「把得到的 node-id 清單——加上確切篩選條件與每個排除理由——記進 *Source manifest* 作為凍結選取。下游（reviewer-visual）原樣複製這些 node id；不得從 URL 重新推導集合。step 4 的空殼防護仍適用於每個選中的 node。」 | core | 下游原樣讀、沒有退路 | reviewer-visual `:16`；`test/e439-*` site 8 |
| D34 | `:62-67` | 「**在 PASS 由 server 強制**（origin：v3.40.0 baseline manifest gate，Constitution §3.1）。這一步的產物不再只是散文——現在會被機器檢查。*Source manifest* 必須是 `## Source` H2 表，選中的列帶 `status: audited` 與非空的 node-id `pointer`；零個 audited 列的 manifest（或設計已在 manifest 合約下卻沒有 `## Source` 段）以 `BASELINE_MANIFEST_MISSING` 擋 PASS。**多畫面**選取（≥2 個 audited 列）的篩選條件與排除理由必須記在專門的 **`## Baseline Selection Provenance`** H2 段，含 `filter-conditions:` 行與 `exclusion-reasons:` 行；缺任一個以 `BASELINE_PROVENANCE_INCOMPLETE` 擋 PASS。單畫面選取（恰好 1 個 audited 列）免 provenance 段。段落／標籤格式：」程式區塊：`## Baseline Selection Provenance`／`- filter-conditions: type=FRAME && name~"Slide 16:9 - *" && subtree contains anchor componentId X`／`- exclusion-reasons: dropped CONNECTOR/annotation nodes; dropped deferred surfaces (over the pass_budget per-pass cap)` | core | server 檢查的證據 | `gates/visual.ts:729,800-803`；`gates/registry.ts:430,441`；reviewer-visual `:99-100`；`test/e439-*` site 8；`test/design-auditor-volume-guard`（`:65` 的 `componentId`） |
| D35 | `:68` | 「3. **擷取**：依 mode 挑策略。」 | core | 步驟本身 | `test/design-auditor-volume-guard:29-32`（步驟順序） |
| D36 | `:69` | 「`figma`：有 `figma` MCP 工具時優先用（`get_figma_data` + `download_figma_images`）。退而用使用者貼上的 JSON／截圖。」 | craft | 工具 | 無（`const-02:4`、sr `:23`、reviewer-visual `:61` 各自提到這些工具名，不引用本段） |
| D37 | `:70` | 「`sketch` / `xd` / `penpot`：有對應的 MCP 就用；否則請使用者手動匯出 Copy／Visual 值。」 | craft | 工具 | 無 |
| D38 | `:71` | 「`pdf` / `image` / `paper`：OCR 不可靠。記錄前請使用者確認每個值——這些值成為 `authored-here`，以來源檔名作為理由。」 | core | 規定這些 mode 的值怎麼標示（pm 照抄）；2a、2b 跳過這些 mode 的前提是「人工確認」 | `:49`、`:55` |
| D39 | `:72` | 「`prototype`：開啟匯出的頁面或在本機執行 demo app；把每個狀態擷取成截圖作為 *Visual Baselines*；從 prototype 自身邏輯記錄每個狀態的行為（轉場、輸入）。」 | core | 規定 prototype mode 的產出（baseline 截圖、行為記錄）；雙來源分工（D25）依賴它 | `test/e423-*:312-323` |
| D40 | `:73` | 「**限定 node 的抓取**：每次抓取都限定在本輪要稽核的特定 node／frame id——把 node id 傳給 `get_figma_data`（`download_figma_images` 也逐 node），有 frame 範圍的 id 可用時絕不抓整份文件。與 Volume Gate 一起限制抓取量。」 | craft | 工具用法 | `test/design-auditor-volume-guard:44-45` |
| D41 | `:74` | 「硬上限：每個畫面連續擷取嘗試受 `fix_try` cap 限制，每個畫面的檔案讀取受 `read` cap 限制（Constitution Limits／§5 Anti-Loop——值在那裡，不在這裡）。到上限就停，交出目前已有的內容。」 | core | Constitution 指名的上限 | `test/e391-*:31-34` |
| D42 | `:75` | step 4：「**稽核**：填 Copy / Strings + Visual Tokens + Visual Widgets 表。原文照引。必須改寫的值（翻譯、OCR）記 `authored-here` 並說明原因。抓取回傳空 node（如 `nodes: []`）時，在 manifest 把該畫面標為 `empty`／`unresolved`，絕不標 `audited`。若設計超過本輪 `pass_budget` 的每輪行數上限，把未涵蓋的畫面在 *Source manifest* 標為 `deferred` 附一行理由並交回——coordinator 可再派你跑一輪把 `deferred` 翻成 `audited`。`no-design` mode 完全跳過多輪與 manifest（空 manifest、單輪）。」 | core | 流程；manifest 狀態 | `test/design-auditor-volume-guard:59`；`test/pixel-perfect-design-coverage:45-50,61-63` |
| D43 | `:77` | 「**Widget 形狀啟發規則**（origin：v3.14.0）——為 *Visual Widgets* 表，只要圖層／元件／frame 符合下列任一條就產生一列：」 | craft | 找 widget 的做法；core 只要求每個非原生控制項一列（D18a） | 本檔 `:27` |
| D44 | `:78-87` | 表 `比對樣式（元件名或圖層名，不分大小寫）\| 可能的 widget 形狀 \| 不得替代成的原生元件`：`Picker`、`Wheel`、`ColumnScroller`、`DateTimePicker`、`TimeWheel` → 欄位滾輪選擇器 → `<input type="date">`、`<input type="time">`、`<select>`；`Keyboard`、`Virtual Keyboard`、`OnScreen Keyboard`、`OSK` → 螢幕虛擬鍵盤 → 依賴實體鍵盤、一般 `<input>`；`Segmented`、`SegmentedControl`、`TabSwitch` → 自訂分段控制 → `<select>`、預設樣式的 `<input type="radio">` 群組；`Scrollbar`、`CustomScroll`、`ScrollIndicator` → 自訂捲軸 → 瀏覽器預設捲軸；`Stepper`、`WizardStepper`、`Progress`（動畫）→ 動畫步進器 → `<progress>`、靜態圓點；`Accordion`、`Collapsible`、`ExpansionPanel` → 手風琴卡片 → `<details>`；`Slider`（自訂軌道）、`RangeBar`、`RotaryDial` → 自訂滑桿／旋鈕 → `<input type="range">`；`Toggle`（自訂形狀）、`SwitchPill` → 自訂開關 → `<input type="checkbox">` | craft | 命名啟發與網頁原生元件對照，屬做法；pm 的 spec schema 另有自己的例子（`content/skill-pm.md:31`，E607 留 core） | `test/widget-shape-spec:78-89` |
| D45 | `:88` | 「不確定的比對，仍列出 widget 並在 description 標 `verify with PM`——讓 PM 決定是否保留。不在範圍內：只是改了 CSS 的原生元件（帶品牌色的 `<button>` 不是 widget——它是 Visual Token）。」 | core | widget 與 token 的分界決定一列進哪張表（pm 照抄）；不確定時交給 PM 的標記。放在哪裡是細節題 | `test/widget-shape-spec:97,105`；pm SOP 沒有讀 `verify with PM` 的步驟（列入留給檢視） |
| D46 | `:90` | 「**素材匯出 + manifest**（origin：v3.28.0）——抓取型 mode 在擷取時必須以匯出 MCP 呼叫（Figma：`download_figma_images`，逐素材 node id）匯出設計的點陣／向量素材（icon、logo、插圖），把每個檔存進 workspace 素材目錄（`src/assets/` 或 repo 慣例）。在 `design/<feature>.md` 記錄**素材 manifest** 表，對應 `Figma node-id \| exported file path \| usage/widget`——每個素材一列可紙上驗證的列。`image`/`pdf`/`paper`：記錄人類提供的檔案路徑；`no-design`：無 manifest。這是『取用來源、不重畫』的上游半段（Constitution §1 *Design-sourced assets*）；sr-engineer 從這份 manifest import，而不是手寫 SVG。」 | core | sr 讀 manifest、沒有退路；Constitution 指名 | sr `:26`；`content/const-02-design-mvp.md:4`；`test/e438-*:116` |
| D47 | `:92` | 「**幾何密度旗標**（origin：v3.31.0，僅提醒）——稽核畫面的 `## Layout / Canvas` 結構時，數它**各自受約束的幾何層**（堆疊的容器約束、不對稱 padding、各有獨立填滿／尺寸規則的巢狀元件）——不同於標準狀態數。單一畫面有 **≥ 3 層各自受約束的幾何**時，在該畫面的 *Source manifest* `reason`（或 *Out of Scope* 註）註明並標旗，讓 PM 套用權威的 **Geometric-Density Split Gate**（`skill-pm` Gate Summary）。design-auditor 只**標旗**；PM 擁有切分決定並寫 `.current/feature-split.md`。這不改變 8–10 的狀態數門檻。」 | core | pm P36 依賴，沒有退路（比照 qa R2） | pm `:104`；`test/e391-*:48-50` |
| D48 | `:93` | step 5：「依 Artifact Schema **寫** `design/<feature>.md`。」 | core | 流程；R14 接 role guide 檢查的候選位置（細節題） | — |
| D49 | `:94` | step 6：「依 *Escalation Routes: audit complete* 交接（寫入時帶 `active_feature=<name>`）。」 | core | server 路由 | `tools/transitions.ts:185-188` |
| D50 | `:96-98` | 「## Escalation Routes」；「呼叫形式：Constitution §3 *Escalation call format*（`agent_id="design-auditor"`）。」 | core | Constitution §3 要求 | — |
| D51 | `:100-105` | 表頭 `situation \| status \| pending note \| next_role`，四列：design source oversized（Volume Gate 2a）\| Blocked \| `design-auditor: design source oversized — recommend splitting feature further (<N> frames > threshold)` \| pm；node type mismatch（Source-Credibility 2b）\| Blocked \| `design-auditor: node type mismatch — <node-id> is <actual classification>, expected full-page composite frame for <feature>; resolve source reference before extraction` \| pm；dual-source divergence（mode `prototype` 加 Figma）\| Blocked \| `design-auditor: dual-source divergence — <n> item(s) between Figma and the prototype need a human ruling` \| pm；audit complete（step 6 收尾交接）\| In_Progress \| `Audit: design/<feature>.md` \| pm | core | `design-auditor:{In_Progress,Blocked} → pm` 路由 | `tools/transitions.ts:185-192`；`test/design-auditor-volume-guard:37-40`；`test/e423-*` |
| D52 | `:107-109` | 「## When skipped entirely」；「coordinator 只在偵測到進來的工作帶有設計參照（主機樣式、副檔名或關鍵字——見 `skill-coordinator`）時才路由到 `design-auditor`。沒有設計參照的 task 直接走 `… → pm → architect …`；design-auditor 每次 prompt 的成本維持為零。」 | core | 流程說明，不是做法（內容是否該留在這個角色列入留給檢視） | `content/coord-01-core-head.md:64-76`；`content/const-13-design-chain-s4.md:11-15` |

建議歸 craft 的共 10 段：D3 Persona（`:6-7`）、D6 不限來源（`:13`）、D30–D32 step 2c 的三個篩選子步驟（`:58-60`）、D36–D37 figma 與 sketch／xd／penpot 的擷取工具（`:69-70`）、D40 限定 node 的抓取（`:73`）、D43–D44 Widget 形狀啟發規則的標題與表（`:77-87`）；其餘歸 core，含 D45（`:88`）。

## 其他 content／templates 對擬歸 craft 段落的引用

subagent 調查，搜尋範圍 `content/**`、`templates/**`、`docs/lane-protocol.md`、`docs/ticket-format.md`、`docs/agent-map.md`、`gates/**`、`tools/**`、`prompts/**`，包含 `content/skill-design-auditor.md` 本身。

| 段落 | 引用 | 依據 |
|---|---|---|
| D3、D6 | 無。範本 `:4` 與 `tools/registry.ts:1294` 的說明句另寫，不引用 | — |
| D30–D32 | `content/skill-reviewer-visual.md:16` 禁止 reviewer 自己「重抓看板、重挑 frame、name-glob、空間／`componentId` 分組」，依賴的是 D33 的凍結清單，不是篩選子步驟本身；本檔 `:65` 的範例重複 `componentId` | — |
| D36、D37 | `content/const-02-design-mvp.md:4` 以 `download_figma_images` 為例；`content/skill-reviewer-visual.md:61`、`content/skill-sr-engineer.md:23` 各自使用這些工具名；都不引用本段。本檔 `:73`、`:90` 重複工具名 | — |
| D40 | 無；`content/coord-01-core-head.md:60`「每列用限定 frame 的 Figma 連結」是另一件事 | — |
| D43–D44 | 無。相關的下游檢查（reviewer-visual Widget Shape Checklist `:18-23`、`VISUAL_WIDGETS_UNVERIFIED`）讀 spec 的 Visual Widgets，不讀啟發表；本檔 `:27`「Run the widget-shape heuristics below」指向它 | `tools/handoff-orchestrator.ts:965`；`gates/visual.ts:206-304` |
| 登記 | `tools/role.ts:40`；`tools/registry.ts:1293-1296`；`prompts/design-auditor.ts:5-9`；`ARCHITECTURE_MAP_SKILL_FILES` 不含；範本本文無 craft | 見查證表 |

## 測試盤點（subagent 調查；只執行了 `node --test test/design-auditor-volume-guard.test.mjs`，9/9 通過）

擬歸 craft 段落的文字釘（搬走即失敗）：
- `test/design-auditor-volume-guard.test.mjs`：`:44` `/Node-scoped fetch/i`、`:45` `/never pull the whole document/i`（D40）；`:89` `/NOT by Figma \`id\` prefix/`（D32）。
- `test/widget-shape-spec.test.mjs`：`:78-89` 八個樣式中七個落在 D44（`Picker…column-scroller`、`Keyboard…virtual`、`Segmented`、`Scrollbar`、`Stepper`、`Accordion`、`Slider`；`Toggle` 落在 `:27` 仍在）；`:97` `/verify with PM/i`、`:105` `/Out-of-scope.*restyled CSS/i`（D45，擬留 core，看放置位置）。
- D3、D6、D30、D31、D36、D37 沒有測試釘。

擬留 core 而被釘住的（文字不動就不受影響）：`design-auditor-volume-guard:25-40,49,59,85-91`（步驟順序 Mode → Volume Gate → Extract 以 `:35`、`:49`、`:68` 定位）、`widget-shape-spec:70,114`、`pixel-perfect-design-coverage:26-35,45-50,61-63,87-88`、`pixel-perfect-visual-compare:37-46,107-109`、`e391:31-34,48-50`（計數）、`e423:251,312-323`（以行首前綴定位）、`e437:55-56`（只查不存在）、`e438` sites 11–16 與 `:88,116`、`e439` sites 4–8 與 `:84-119,143-147`（含跨 `:61-62` 的 `node.\n   - **Server-enforced at PASS`）、`e453:127`（恰好 4 個 gate code，在 `:24,28,56,62`）、`e453:406`、`e462:92-107`（`gates/registry.ts` 的註解）。

比對整段輸出：`test/fixtures/compose-golden/*`、`test/fixtures/e594/*` 不含 design-auditor SOP 本文。登記進 registry 後會失敗的（以即時 `content/` 重算整段送出文字，需加 core 標題，同 E602、E606、E607、E609）：`test/skill-manifest.test.mjs:409-422`（`ALL_SWITCHROLE_ROLES` `:46-56`）、`test/e478-switch-role-install.test.mjs:101-130`（`ROLES` `:44`）、`test/e469-install-path.test.mjs:99-129`。`test/render-structure.test.mjs:270-311` 以本 repo 設定呼叫 `switchRole`，設了 design-auditor 的 role guide 後會看到它，期待 0 個 glue finding。

上限：沒有 design-auditor 的 context 或 byte 上限；`context-budget` 只查 step 1 partial（`:106-170`）；`design-auditor-volume-guard:68-76` 的約 550 token 上限量的是 coordinator 的 gate 段，不是本檔。`test/e481-ticket-reviewer.test.mjs:493-500` 要求 `content/skill-*.md` 恰好 15 個，role guide 須放在 `content/` 之外。

行數、行號、索引：沒有釘 design-auditor 的（`e562` `BASE_LINE_COUNTS` `:336` 沒有 design-auditor）。

server gate 的 design 檔格式測試（`baseline-manifest-gate`、`source-credibility-gate`、`visual-evidence-gate`、`visual-gate-e2e`、`e384`、`e236`、`e35`、`e448`、`e431`、`error-code-contract`、`qa-flow`）只用 fixture，不讀 SOP。

整檔覆蓋角色：沒有測試寫 `.current/skill-design-auditor.md`。跑全部角色迴圈的：`skill-manifest`、`e478`、`e469`、`render-structure:272`、`context-budget:156`、`e594` `SWITCH_ROLES:45`。全檔掃描（`skill-evolution-v3.11:113-143`、`e410`、`skill-frontmatter:97`、`subagent-templates:164-184`、`render-structure:239-262`、`e438`／`e439` fence 掃描）對留下的 core 不受影響；搬走的段落連同其 origin fence 一起走（D43）。

E602–E609 新增、會釘住 registry 角色清單或 `roleGuides` 物件的測試（main 上尚不存在，依票檔）：E603 S2、E604 S3、E602 讀 registry 清單或文件中已登記角色的測試、E605 S3／E609 S3（`.current/.config.json` 的 `roleGuides`）、E605／E606／E607／E609 各自的 S2。E602 S7 的未登記角色已改用 `ticket-reviewer`，不受影響。

文件：`docs/agent-map.md:141` 引用 `content/skill-design-auditor.md:20-30`、`:25-26`，`:157` 引用 `:20`；`:37` 是產生的區塊。`scripts/check-agent-map.mjs` 只在行號超出檔尾或檔案不存在時失敗，刪行後要手動更新。`docs/config.md:572` 列出 `.current/skill-design-auditor.md` 為覆蓋檔，登記後要移除。

## 留給檢視（architect 場 R10）

R2 刪除本角色後，原草稿 8 條（全部指 `content/skill-design-auditor.md` 的段落）的處置：

- 隨檔刪除、不再檢視：原 1（`:17`、`:74` 重述 Constitution）、2（`:109` 指向不存在的 `skill-coordinator`）、4（`:57` 夾中文）、5（`:88` `verify with PM` 無讀者）、6（`:24`、`:28` 向下相容規則）、8（`:62` 節號）。
- 寫 `docs/design-format.md` 時順手處理（R5）：原 3（`:29` VSA 表頭多一個空欄）、原 7（`:23` auto-layout 鍵與 `:90` 素材 manifest 欄名 `Figma node-id` 是 Figma 專有，格式文件改用與媒介無關的欄名）。

交給 E610 的清單：

1. `content/skill-reviewer-visual.md:60` 的 `baseline:` 指紋寫死 Figma 工具名 `mcp__figma__download_figma_images`，此段適用所有媒介。

## 刪除角色後的讀者查證（R2、R3 之後；subagent 調查，未改檔）

- 讀者全部消失的節：`## Source` 表全部欄位（server 只有 `parseBaselineManifestRows` gates/visual.ts:727-791 在讀，呼叫者是兩個要刪的 gate）、`## Baseline Selection Provenance`（visual.ts:798-805）、`## Out of Scope`（content/ 沒有讀者）。
- `## Mode`：server 只分 `no-design` 和其他值（visual.ts:94），用在視覺 gate、Cut-Approval 範圍決定（tools/handoff-orchestrator.ts:412-413）、constitution design-only 組裝（prompts/build.ts:544-546）。`figma`/`sketch`/`xd`/`penpot` 只有 `checkSourceCredibility`（visual.ts:871,901）在用。
- 保留的 gate 只檢查 `## Visual Baselines`、`## Visual Structural Assertions` 標題存在（visual.ts:59-74、419-448），或讀 `qa_reports/visual_<id>.md`。reviewer-visual Step A.0 從 `## Source` 抄 node id（content/skill-reviewer-visual.md:16），Visual Baselines 各列已有 `source node` 欄（skill-design-auditor.md:28）。
- 舊 handoff：`next_role`、`dispatch_pins` 讀取時丟掉未知值（tools/handoff-parse.ts:280-289,348-359）。`last_agent: design-auditor` 若從 `ALLOWED` 拿掉 `design-auditor:*`，下一次寫入一律 `TRANSITION_REJECTED`（tools/transitions.ts:372-374）。沒有移除角色名稱的先例；E435 只縮過 `resume_of`，未遷移。
- 模板：`agc init` 不複製 agent 模板（bin/agc-init.mjs:34-38），採用者手動複製（README.md:144）；沒有指令會刪掉舊的 `~/.claude/agents/design-auditor.md`；`agc eject` 只列出與現有模板同名的檔（bin/agc-init.mjs:4748-4765）。

- R4 補漏：content/skill-pm.md:32（design 檔缺 VSA 時 pm Blocked、`next_role="design-auditor"`）也是轉回 design-auditor 的路徑，同樣照 R4 改停給人類。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-17 | （人類主動提出）本場範圍 | 本場由單純的 core／craft 切分改為重新設計 design-auditor（含 SOP），切分在重新設計後的 core 上做。理由（人類）：看完逐段表後認為此角色設計得太複雜；例：D7 的 no-design 檔，前面已判斷有設計來源才進這個角色。逐段表與 Q1（歸屬）暫停，待重新設計後重出 | `2026-12-16-role-guide-architect.md` R10（部分：本角色的歷史遺留在本場裁定，不只限於影響歸屬的） |
| R2 | 2026-12-17 | （人類回答 Q6 與方向題）有沒有採用者在用設計鏈；設計來源交接斷掉後怎麼辦 | 有採用者在用。走方向 A：刪除 design-auditor 角色，由 spec-workshop 在切票時寫 `design/<feature>.md`，與票檔一起 commit。baseline 與視覺 gate 是否保留，另題裁定 | R1（範圍由重新設計角色改為刪除角色） |
| R3 | 2026-12-17 | Q7 視覺 gate 留哪些 | 刪掉第一組：SOURCE_CREDIBILITY_UNVERIFIED、BASELINE_MANIFEST_MISSING、BASELINE_PROVENANCE_INCOMPLETE；baseline 挑哪些畫面改由人類在 spec-workshop 裁定，寫進討論紀錄。留下第二組：VISUAL_BASELINES_REQUIRED、VISUAL_EVIDENCE_MISSING、VISUAL_WIDGETS_UNVERIFIED、VISUAL_ASSERTIONS_REQUIRED、VISUAL_REPORT_INCOMPLETE、VISUAL_PROVENANCE_MISSING、PIXEL_GATE_ATTESTATION_MISSING；spec-workshop 寫 `## Visual Baselines` 與 `## Visual Structural Assertions`，reviewer-visual 照常比對 | — |
| R4 | 2026-12-17 | Q8 中途發現設計有問題 | 原本轉 design-auditor 的路徑（skill-sr-engineer.md:50、skill-reviewer-visual.md:99-100、coord-01:18,74,76、tools/transitions.ts:172-212）一律改成 `status=Blocked`、不帶 `next_role`，停給人類；人類另開 spec-workshop 改 design 檔與票檔並 commit，pm 再進場。coordinator 收到設計來源但沒有票檔，照 coord-01:76 回覆先開 spec-workshop | — |
| R5 | 2026-12-17 | Q9 design 檔格式放哪 | 格式定義（skill-design-auditor.md:20-30）搬到 agc 安裝目錄的 `docs/design-format.md`；spec-workshop Outputs 加一條照此格式寫 design 檔，比照 skill-spec-workshop.md:31 引用票檔格式 | — |
| R6 | 2026-12-17 | Q10 抽取方法 | 各工具抓法（:69-72）、node-scoped fetch（:73）、widget 形狀判斷（:77-88）、素材匯出（:90）、幾何密度旗標（:92）不進 agc，歸個人 craft（`.claude/skills/` 的 SKILL.md）；產出欄位定義留在 `docs/design-format.md`。`test/widget-shape-spec.test.mjs`、`test/design-auditor-volume-guard.test.mjs` 釘原文的部分刪除或改寫 | — |
| R7 | 2026-12-17 | Q11 `pass_budget` | 刪除 const-01-core-head.md:18 的 `pass_budget` 列；coord-01:44 拿掉 `pass_budget` 條件；設計量大時怎麼拆票由 spec-workshop 與人類切票時決定 | — |
| R8 | 2026-12-17 | Q12 design 檔沒人讀的節 | `docs/design-format.md` 不含 `## Source` 表、`## Baseline Selection Provenance`、`## Out of Scope`，server 對應解析（gates/visual.ts:727-805）刪除；reviewer-visual Step A.0 改從 `## Visual Baselines` 的 `source node` 欄取 node id（skill-reviewer-visual.md:16）。`## Mode` 與 server 判斷（visual.ts:94,118,135-138）不改，design 檔照實寫媒介 | — |
| R9 | 2026-12-17 | Q13 舊 handoff 的 `last_agent: design-auditor` | tools/transitions.ts 保留 `design-auditor:In_Progress`、`design-auditor:Blocked` 兩個鍵，各只允許到 `pm:In_Progress`，註明是舊 handoff 的出口；其餘通往 design-auditor 的轉移、agent_id、`next_role`、`dispatch_pins`、`tw_switch_role` 都不再接受此角色；不寫 v19 遷移 | — |
| R10 | 2026-12-17 | Q14 升級說明 | 6.0.0 CHANGELOG 寫明 design-auditor 已刪、設計來源改由 spec-workshop 寫 design 檔、請採用者刪 `~/.claude/agents/design-auditor.md`；docs/install.md「Upgrade / pin a version」加同樣一條；不加自動清理指令 | — |
| R11 | 2026-12-17 | Q15 抽取方法原文 | R6 搬出的原文存到本 repo `.claude/skills/agc-design-extract/SKILL.md`，當個人 craft 保存；不加進 roleGuides（不屬任何角色），由 host 自行載入 | — |
| R12 | 2026-12-17 | Q16 切分範圍 | design-auditor 從 R40 要切 core／craft 的名單拿掉：不登記 `prompts/role-guide.ts`、不選載入步驟；E610 只等 researcher、release-engineer、doc-writer | `2026-12-16-stack-pack-portability.md` R40（部分：名單去掉 design-auditor） |
| R13 | 2026-12-17 | Q17 切票 | 兩張票：E611（第 10 波，依賴 E609）只新增與改寫：`docs/design-format.md`、spec-workshop Outputs、reviewer-visual Step A.0、R4 各路徑改停給人類、`.claude/skills/agc-design-extract/SKILL.md`；E612（第 11 波，依賴 E611）刪除角色 SOP／prompt／模板、enum 值與 `PIN_ROLES`、轉移（留 R9 兩個出口）、三個 gate 與解析、`pass_budget` 與 coord-01 相關段、const-07／const-13 文字、升級說明、CLAUDE.md／agent-map／architecture／README 角色清單與測試。本場用 E611、E612，後續場次從 E613 起編 | 本場原定單張 E611（使用者開場要求） |
| R14 | 2026-12-17 | Q18 design 檔名對上 `active_feature` | 票檔格式加選填欄位 `design`（design 檔路徑，如 `design/e700-settings-wizard.md`）；`check-tickets` 檢查該檔存在；pm step 8 遇到此欄位時 `active_feature` 必須等於該檔名去掉 `.md`；spec-workshop 寫 design 檔時同時填此欄位。放進 E611（`docs/ticket-format.md`、`templates/ticket.md`、`tools/ticket-file.ts`、`content/skill-pm.md` 與其測試）。理由：gate 只認 `design/<active_feature>.md`（gates/visual.ts:63-66），`active_feature` 由 pm 自取（skill-pm.md:91），票檔不收未知欄位（tools/ticket-file.ts:115） | — |

## Review

- 2026-12-17 — ticket-reviewer, subagent mode, three rounds, 7 blocking challenges and 6 advice items, no challenge to a ruling. Round 1: B1–B6 blocking, all factual and fixed by spec-workshop — B1 the new reviewer-visual Step A.0 sentence no longer quotes a gate code; B2 `source node` excludes design-tool file keys (§6); B3 e428 added to E612; B4 e413 and e499 added to E612 for the pm line shift; B5 the replacement text for the remaining design-auditor mentions in pm `:32`, Bugfix mode, const-07 `:2` and reviewer-visual `:16` given, `repro-first-gate` added to E611; B6 the hints of the two kept gates no longer name the deleted SOP. Advice A1, A3–A6 taken (CONTRIBUTING.md, `ALL_AGENT_NAMES`, eval bundle map, two code comments, E611 S3 wording). Round 2: B7 — taking A2 (sr `:26` wording) collided with E603, which moves that text unchanged to this repository's sr role guide; the edit was dropped. Round 3: `close`. Checkers: `check-tickets` 2 files, 11 scenarios, 0 problems; `fanout waves` ok on a trial manifest (scratch, not committed).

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

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-17 | human | Rulings R1–R14 (R1 raised by the human; R2–R14 matched the recommendation and the human confirmed them as their own), the wave table (waves 1–9 E601–E609 as approved; wave 10 E611 depends on E609; wave 11 E612 depends on E611), ticket files E611 and E612, backlog rows E611 and E612, agent-map Rulings index lines for R2 and R3 | this record; `docs/tickets/E611.md`; `docs/tickets/E612.md` |
