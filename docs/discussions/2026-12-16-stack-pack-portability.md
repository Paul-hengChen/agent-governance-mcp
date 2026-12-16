# 2026-12-16 — stack pack 的可攜性：自帶 skill 與 slot 的切法

來源：延續 `docs/discussions/2026-12-15-stack-pack.md`（R1–R23，E594、E595 已合併）。起因：內建的 sr-engineer SOP 是維護者長期使用的格式，slot 是從這份 SOP 的句子裡挖出來的；對其他使用者來說，sr-engineer 只是一份 skill，裡面看不出有這些 slot。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| slot 的來源 | 從現行 SOP 綁技術的句子挖空成 slot，名稱與邊界跟著 SOP 的步驟走 | `docs/discussions/2026-12-15-stack-pack.md:43,45,57`（R8、R10、R22） |
| sr-engineer 的 slot | `references`、`geometry-read`、`render-self-check`、`build-check`、`security-checks` | `prompts/stack-manifest.ts:14` |
| 整檔覆蓋與 pack | `.current/skill-<role>.md` 整檔覆蓋若不含 slot token，不套 pack，也不出警告 | `docs/config.md:184`；`tools/role.ts:87-93`（覆蓋讀檔）、`:120-139`（組裝） |
| slot 文字要配合句型 | `render-self-check` 要開一個由 SOP 收尾的括號 | `content/skill-sr-engineer.md:22`；backlog E599 |
| 寫了標題卻留空的 slot | 填入空字串，不補中性句 | `docs/config.md:180`；`prompts/stack-manifest.ts:138` |
| Claude Code subagent 與 skill（官方文件，經摘要抓取） | subagent frontmatter 有 `skills` 欄，列出的 skill 於啟動時整份注入；同名 subagent：managed > `--agents` > 專案 `.claude/agents/` > 使用者 `~/.claude/agents/` > plugin；同名 skill：enterprise > 個人 > 專案；subagent 本文與 skill 衝突時誰優先，文件未定義。R21 理由中「`~/.claude/agents/` 整台機器共用」不成立（專案層級存在且優先），另一理由「同一套 craft 維護兩份」仍成立 | code.claude.com/docs/en/sub-agents.md；code.claude.com/docs/en/skills.md |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-16 | Q1 — 問題範圍 | 兩個都是要處理的問題：(1) 自帶 sr-engineer skill（整檔覆蓋、沒有 slot token）的使用者拿不到 pack；(2) slot 是照維護者 SOP 的句子切的，不是照技術棧的概念切，pack 作者看不出該寫什麼。內建 SOP 本身是否太個人化不在本場範圍 | — |
| R2 | 2026-12-16 | 方向 — 照維護者模板挖槽 | 照內建 SOP（pm、sr-engineer、qa-engineer、code-reviewer 都是維護者個人的 skill）挖 slot 的做法不對，要重做：pack 必須能套到使用者自帶的 skill，不能依賴 skill 文字裡的 token 或句型。新做法另題裁定 | `2026-12-15-stack-pack.md` R1（部分：「SOP 中綁技術的段落改為具名槽」不再是做法） |
| R3 | 2026-12-16 | sr-engineer step 3a 的 core／craft 歸屬 | 歸 core：存在 `design/<active_feature>.md` 時改檔前的三項讀取（讀完整設計文件、讀相關 `## Visual Widgets` 列、讀相關 `## Visual Baselines` 的 `baseline path`／`impl path`，`content/skill-sr-engineer.md:15-17`）。其餘全歸 craft：Geometry Assertion 與其不一致處置、降級、Scoped Render Self-Check、Flag don't assume、Declared token must render、Whole-surface self-converge loop、Source assets don't redraw、不得以 primitive 取代 widget（`:18-27`） | `2026-12-15-stack-pack.md` R8（流程規則不再留 core） |
| R4 | 2026-12-16 | 新做法的整體方向 | 刪除 stack pack 路徑（`.current/stack-<name>.md` 與內建 pack）。`.current/skill-<role>.md` 整檔覆蓋與 Claude Code 子代理範本（`~/.claude/agents/<role>.md`）都改成：使用者的 skill 全面替換 craft，core SOP 一律由 agc 送出。目的：使用者能完全使用自己的 skill，同時遵守 agc core SOP，讓自動化開發流程走得下去。內建 skill 依同一條線拆成 agc core 與 agc 預設 craft | `2026-12-15-stack-pack.md` R1、R4、R6、R7、R10、R11、R16、R22、R23（stack pack 機制整體不再採用；其餘選 stack 的裁定是否一併撤除另題） |
| R5 | 2026-12-16 | 各角色的切法原則與順序 | pm、qa-engineer、code-reviewer 等角色，各使用者會有各自的 skill：agc 只抽出 core，角色內容（craft）交給使用者定義。逐角色整理，先做 sr-engineer | — |
| R6 | 2026-12-16 | Q1 — sr-engineer Clarification Gate | step 2（需求模糊或衝突時只問一題、以 `awaiting clarification` 停下、不寫程式，`content/skill-sr-engineer.md:12`）歸 core | — |
| R7 | 2026-12-16 | Q2 — sr-engineer 安全清單 | step 6 整條（含「不寫死密鑰」「系統邊界驗證外部輸入」，`:34-37`）歸 craft；Constitution §6 不受影響 | `2026-12-15-stack-pack.md` R10（部分：前兩條不再留 core） |
| R8 | 2026-12-16 | Q3 — `visual structure unspecified` 路由 | Escalation Routes 的這一列（`:50`，`Blocked` → design-auditor）留在 core；何時走由 craft 決定 | — |
| R9 | 2026-12-16 | Q4 — Persona、step 5、step 7 | Persona（`:7`）與 step 5 型別檢查／lint（`:33`）歸 craft；step 7 全專案 build 零錯誤（`:38`）歸 core | — |
| R10 | 2026-12-16 | Q5 — 衝突優先序 | craft 與 core 衝突時以 core 為準；Document Priority 改為 `CLAUDE.md` > Constitution > core SOP > craft（現行 `content/const-15-core-tail.md:50`） | — |
| R11 | 2026-12-16 | Q6 — 使用者 craft 的位置 | 沿用 `.current/skill-<role>.md`，意義改為只放 craft；agc 在 prompt 與 `tw_switch_role` 兩條組裝路徑都一律加上 core。使用者在此檔預期採 Agent Skills（`SKILL.md`）格式，agc 須能把它與 core 組裝。Agent Skills 資料夾形式另題 | — |
| R12 | 2026-12-16 | Q7 — 選 stack 的配套 | 一併移除：票檔 `stack:` 欄、`defaultStack`、stack 名稱檢查、lane 複製 `stack-*.md`；backlog E596–E600 標為不做 | `2026-12-15-stack-pack.md` R3、R12、R13、R19、R20 |
| R13 | 2026-12-16 | Q8 — 組裝順序與標示 | 先 core 後 craft，各有固定標題；core 標題寫明與下方 role guide 衝突時以 core 為準 | — |
| R14 | 2026-12-16 | Q9 — core 接上 craft 的方式 | core 在原 step 5、6 與視覺檢查的位置放一條固定步驟：交接前執行 role guide 列出的每一項檢查，role guide 沒列就跳過；不依賴 craft 的任何結構 | — |
| R15 | 2026-12-16 | Q10 — `recommended_model` 預設值 | 放在每個角色的 agc core 檔 frontmatter，值沿用現行 `content/skill-*.md`（如 sr-engineer `opus`）；它仍只是提示（`prompts/build.ts:645-646`、`tools/role.ts:146-158`） | — |
| R16 | 2026-12-16 | Q11 — 使用者覆蓋 `recommended_model` | craft 以 `metadata.recommended_model` 覆蓋預設值，值的檢查同現行（opus/sonnet/haiku/fable，`tools/skill-frontmatter.ts:48-56`）；craft 的頂層 `recommended_model` 不讀 | — |
| R17 | 2026-12-16 | Q12 — core 怎麼送進 subagent | coordinator 的 Dispatch Brief Template（`content/coord-02-host-dispatch.md:5-12`）加一行固定指示：接著呼叫 `tw_switch_role(<role>)`，照回傳的 core 段落做；subagent 範本本文全交使用者，範本裡的 `tw_switch_role` 句變為可有可無 | — |
| R18 | 2026-12-16 | Q14 — 破壞性變更 | `.current/skill-<role>.md` 由整檔原樣送出（`docs/config.md:588`）改為只放 craft、前面一律加 core，屬破壞性變更：在下一個 major（6.0.0）發布，CHANGELOG 附遷移說明（把覆蓋檔刪到只剩 craft） | — |
| R19 | 2026-12-16 | Q15 — 舊格式偵測 | craft 檔含 `tw_update_state(` 時，在組好的 SOP 最上面加一行警告，提示刪到只剩 craft；照常組裝 | — |
| R20 | 2026-12-16 | Q13（撤回）後改題 — craft 的來源與預設 | 不改變 Claude Code 的預設行為。subagent：Claude Code 找得到該角色的 subagent 時讀其範本本文；找不到時讀 `.current/skill-<role>.md`；再找不到就沒有 craft，只走 core。以 `/` 呼叫角色 prompt 時讀 `.current/skill-<role>.md`，沒有就只走 core。agc 不發預設 craft：沒定義 skill 的使用者只拿 core 也能走自動化流程 | R4（部分：「內建 skill 依同一條線拆成 agc core 與 agc 預設 craft」改為只有 core） |
| R21 | 2026-12-16 | 有 subagent 範本時怎麼送 craft | `tw_switch_role` 一律回傳 core，加上 `.current/skill-<role>.md`（有則附）；不加「只拿 core」參數，coordinator 不判斷有無範本，brief 一律照 R17。core 的固定標題（R13）加一句：subagent 定義本身帶有 role guide 時以它為準，優先於下方 `.current` 的 role guide。範本優先為文字約束，server 不檢查。理由：`~/.claude/agents/` 是整台機器共用、craft 隨專案；嚴格優先序會讓同一套 craft 要維護兩份 | — |
| R22 | 2026-12-16 | Q16 — craft 可為標準 `SKILL.md` | `.current/.config.json` 新增鍵（暫名 `roleGuides`），對應「角色 → `SKILL.md` 路徑」，路徑可在 repo 任何位置；agc 自行讀該檔當 craft，不依賴 host 的 skill 發現機制；未設定的角色照 R11 讀 `.current/skill-<role>.md` | R11（部分：craft 來源可由設定指向 `SKILL.md`） |
| R23 | 2026-12-16 | Q17 — `.current/` 不再放 craft | 已做 core／craft 切分的角色，craft 只由 `roleGuides` 指定的 `SKILL.md` 提供，不再讀 `.current/skill-<role>.md`；未設定就只走 core。路徑由使用者決定，不寫死 `.claude/skills/`。R19 的舊格式偵測改套在 `roleGuides` 指定的檔案。尚未切分的角色暫保留現行整檔覆蓋。docs 須寫明：craft skill 的 `description` 要寫清適用範圍；Claude Code 同名 skill 個人優先於專案，可能與 agc 依路徑讀到的不一致 | R11（craft 位置）、R20 與 R21（其中 `.current/skill-<role>.md` 改為 `roleGuides` 指定的檔案）、R22（部分：刪除 `.current` 備援） |
| R24 | 2026-12-16 | Q18 — `SKILL.md` 資料夾的附屬檔 | agc 只組入 `SKILL.md` 本文；`references/`、`scripts/`、`assets/` 不內嵌；craft 標題下加一行寫明該 skill 資料夾路徑（相對工作區），供 agent 按需讀取 | — |
| R25 | 2026-12-16 | Q19 — 規格欄位檢查 | agc 不檢查 `name`、`description` 是否合 Agent Skills 規格（交給 `skills-ref validate`）；frontmatter 只讀 `metadata.recommended_model`（R16），其餘欄位忽略、不進組好的 SOP | — |
| R26 | 2026-12-16 | Q20 — `roleGuides` 路徑讀不到 | 在組好的 SOP 最上面加一行警告寫出該路徑，只走 core，不擋流程 | — |
| R27 | 2026-12-16 | Q21 — `skills:` 重複注入 | agc 不偵測（server 看不到 subagent frontmatter）；docs 寫明 `roleGuides` 指定的 skill 不必再列進 subagent 的 `skills:` | — |
| R28 | 2026-12-16 | Q22 — 顯示 `compatibility` | 不論 craft 貼本文或由 host 載入，frontmatter 有 `compatibility` 時，agc 把原文放在 craft 標題下一行（Claude Code 接受但不使用此欄） | R25（部分：`compatibility` 不再忽略） |
| R29 | 2026-12-16 | Q23（重問）— 交給 host 載入 | `host` 為 `"claude-code"` 且 `roleGuides` 指向 `.claude/skills/<名稱>/SKILL.md` 時，agc 不貼本文，改在 craft 標題下寫固定指示：core step 4 之前以 Skill 工具呼叫 skill `<名稱>` 並照做，官方欄位交由 Claude Code 處理；其他情況照 R22、R24 貼本文。docs 寫明三項代價：agent 須確實呼叫（server 不檢查）；agent 自行呼叫時 `allowed-tools` 是否生效文件未明；個人 `~/.claude/skills/` 同名 skill 會被載入而非 `roleGuides` 所指 | R22、R24（部分：Claude Code 且位於 `.claude/skills/` 時改由 host 載入） |
| R30 | 2026-12-16 | Q24 — host 執行的欄位不警告 | craft 帶 `allowed-tools`、`hooks`、`model` 等由 host 執行的欄位時，agc 不加警告；docs 說明各送法下哪些欄位生效 | — |
| R31 | 2026-12-16 | Q25 — core 檔名 | sr-engineer 的 core 沿用 `content/skill-sr-engineer.md`，只留 core，frontmatter `recommended_model: opus` 原地保留；`ROLE_SKILL_MAP`（本日 HEAD 的 `tools/role.ts:37-57`，E601 後為 `:30-50`）不改 | — |
| R32 | 2026-12-16 | Q26 — 維護者的 craft | 從 sr-engineer 移除的 craft（Persona、3a 的 4–9、step 5、step 6）原文搬到本 repo 的 `.claude/skills/agc-sr-engineer/SKILL.md`，本 repo 的 `.current/.config.json`（已進 git）加 `roleGuides` 指向它；放在 E603 | — |
| R33 | 2026-12-16 | Q27 — 拆票 | 四張：E601 移除 stack pack；E602 組裝機制（依賴 E601）；E603 sr-engineer 只留 core 加 R32 搬遷（依賴 E602）；E604 brief 一行、Constitution 優先序、使用者 docs 與遷移說明（依賴 E602）；CHANGELOG 由 release-engineer 發布時寫 | — |
| R34 | 2026-12-16 | Q28 — architect 對 sr craft 的引用 | `content/skill-architect.md:24` 改為「給 sr-engineer 的渲染自查使用（若其 role guide 有此步）與 code-reviewer/reviewer-visual 的判定」，不再點名 sr-engineer 的步驟；放在 E603 | — |
| R35 | 2026-12-16 | Q29 — code-reviewer 對 sr 安全清單的引用 | `content/skill-code-reviewer.md:29` 刪去括號「mirrors the sr-engineer security checklist; you are the second pair of eyes」，保留「Security — injection vectors, hardcoded secrets, unvalidated boundaries」；放在 E603 | — |
| R36 | 2026-12-16 | 波次調整 | E604 改依賴 E603，四波依序：E601 → E602 → E603 → E604。理由：E603 與 E604 都改 `docs/agent-map.md`、`test/context-budget.test.mjs`、`test/e516-*`、`test/e517-*`、`test/e269-*`，並行必衝突 | R33（部分：E604 不再與 E603 並行） |
| R37 | 2026-12-16 | Q30 — Constitution 引用被移走的步驟 | 在 E604 把 `content/const-04-design-surgical.md:2` 的「(the whole-surface Scoped Render Self-Check — see skill-sr-engineer)」改為「, when its role guide has one」；`content/constitution-rationale.md:49,180` 一併改為不點名 sr-engineer 檔案 | — |
| R38 | 2026-12-16 | Q31 — host 載入時的資料夾行 | craft 由 Claude Code 載入（R29）時，craft 標題下仍保留 R24 的資料夾路徑行 | — |
| R39 | 2026-12-16 | 6.0.0 發布時機 | 所有要切 core／craft 的角色都切完，才發 6.0.0；sr-engineer 這批（E601–E604）合併後不單獨發版 | R18（部分：「下一個 major」改為全部角色切完後的 major） |
| R40 | 2026-12-16 | Q32 — 切分範圍 | 要切 core／craft 的角色：sr-engineer（E603）與 pm、researcher、design-auditor、architect、qa-engineer、code-reviewer（連同 reviewer-visual）、release-engineer、doc-writer，每個角色另開討論；編排角色 coordinator、coordinator-lite、integrator、conductor、spec-workshop、ticket-reviewer 不切，保留整檔覆蓋 | R5（部分：範圍明定） |

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E601 | — |
| 2 | E602 | E601 |
| 3 | E603 | E602 |
| 4 | E604 | E603 |

## Review

- 2026-12-16 — ticket-reviewer, subagent mode, two rounds. Round 1: 1 blocking challenge (Constitution const-04 and the rationale still point at sr-engineer's Scoped Render Self-Check) closed by human ruling R37; 11 advice items: 2 closed by human rulings (R36, R38), 8 factual fixes made by spec-workshop, 1 left as is (template line optional per R17). Round 2: `close`, with 2 new advice items fixed by spec-workshop (E604 names `hook-lite.txt`; E602 resolves symlinks on both the path and the workspace root).

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-16 | human | Rulings R1–R38, the wave table (wave 1 E601; wave 2 E602 depends on E601; wave 3 E603 depends on E602; wave 4 E604 depends on E603), ticket files E601, E602, E603, E604; backlog rows E596–E600 closed and E601–E604 added; E596 marked abandoned; agent-map Rulings index lines | this record; `docs/tickets/E601.md`, `docs/tickets/E602.md`, `docs/tickets/E603.md`, `docs/tickets/E604.md` |
| 2026-12-16 | human | Rulings R39 (6.0.0 only after every role in R40 is split) and R40 (roles to split; orchestration roles keep whole-file overrides) | this record |
