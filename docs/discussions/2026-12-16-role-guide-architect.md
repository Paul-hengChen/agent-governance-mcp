# 2026-12-16 — architect 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）、`docs/discussions/2026-12-16-role-guide-qa-engineer.md`（E605）、`docs/discussions/2026-12-16-role-guide-code-reviewer.md`（E606）、`docs/discussions/2026-12-16-role-guide-pm.md`（E607、E608）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。

行號以 `55b74dd6`（PR #395 合併後的 main）的 `content/skill-architect.md`（90 行）為準。architect 不在 `prompts/stack-manifest.ts:10`（`StackRole` 只有 sr-engineer、qa-engineer、code-reviewer）。E601–E608 中只有 E603 改這個檔：`:24` 一行原地改字（`docs/tickets/E603.md:46-49`），不改行數。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| architect 的登記 | `ROLE_SKILL_MAP` 有 `"architect": "skill-architect.md"`；`tw_switch_role` enum 有 architect；PROMPT_REGISTRY 有 architect；`prompts/architect.ts` 呼叫 `buildPromptForRole("skill-architect.md", …)` | `tools/role.ts:44`；`tools/registry.ts:641,1173,1286-1291`；`prompts/architect.ts:5-10` |
| subagent 範本 | 本文只有浮水印一行，以及「呼叫 `tw_get_state` 再呼叫 `tw_switch_role("architect")`，照回傳的 SOP 做」，沒有 craft；`model: opus` 須等於 core 的 `recommended_model` | `templates/claude-code-agents/architect.md:3,7,9`；`test/subagent-templates.test.mjs:164-184` |
| 架構地圖索引 | `ARCHITECTURE_MAP_SKILL_FILES` 不含 `skill-architect.md` | `prompts/build.ts:202-206` |
| server 讀架構文件 | `gates/`、`tools/` 沒有任何程式解析 `specs/*-architecture.md` 或其段名；`scripts/release.mjs:764` 只把它從 spec 清單濾掉 | subagent 調查；`scripts/release.mjs:761-764` |
| server 路由 | `pm:In_Progress → architect:In_Progress`；`architect:In_Progress → {architect:Blocked, pm:In_Progress, qa-engineer:In_Progress}`；`architect:Blocked → {pm, architect}:In_Progress`；build-entry gate（Cut-Approval、external refs、source credibility）在 pm→architect 觸發 | `tools/transitions.ts:197,214-222`；`tools/handoff-orchestrator.ts:265-271`；`gates/registry.ts:179,194,211` |
| 誰讀架構文件 | qa 依段名讀 `## Interface Contracts`；sr、code-reviewer 讀整份；integrator 與 lane protocol 讀 Open Questions；Constitution §7 指名 `Deferred Resources` | `content/skill-qa-engineer.md:33`；`content/skill-sr-engineer.md:29`；`content/skill-code-reviewer.md:14,28`；`content/skill-integrator.md:117`；`docs/lane-protocol.md:119`；`content/const-15-core-tail.md:46`；`content/constitution-rationale.md:258-259` |
| 視覺量測現在誰做 | qa 4g 對每個 baseline 畫面寫 capture check 與 diff check（用已安裝的工具，逐畫面記錄 metric、threshold、within／over）；reviewer-visual 讀 qa 的記錄，不讀架構文件的 harness；§3.2 規定不得用整張畫面指標 | `content/skill-qa-engineer.md:44`；`content/skill-reviewer-visual.md:8,40`；`content/const-11-design-chain-32.md:2` |
| 對 architect 的外部引用 | `content/skill-sr-engineer.md:25`「see `skill-architect` Visual Harness」——E603 刪除 sr `:18-28`，這個引用隨之消失 | `docs/tickets/E603.md:39` |
| 本 repo 設定 | `.current/.config.json` 有 `host: "claude-code"`，沒有 `roleGuides`（E603、E605–E607 才加）；沒有 `.claude/skills/` | `.current/.config.json:5`；`ls .claude/skills`（不存在） |

## 逐段歸屬表

「依賴」欄：誰讀這一段或它的產出（角色、gate、server、測試）。

| # | file:line | 內容（中文全譯） | 建議 | 理由 | 依賴 |
|---|---|---|---|---|---|
| A1 | `:1-3` | frontmatter：`recommended_model: opus` | core | 舊 R15 | `tools/role.ts:146,157-158`；`prompts/build.ts:645-646`；`test/subagent-templates.test.mjs:164-184` |
| A2 | `:4` | 「# Skill: architect」 | core | 檔案結構 | `test/skill-frontmatter.test.mjs:96-126` |
| A3 | `:6-7` | `## Persona`：「Staff 級軟體架構師。把 PM 的 spec 轉成對實作者零模糊的精確藍圖。」 | craft | 比照 sr R9、qa R1、code-reviewer R1、pm R1 | 無 |
| A4 | `:9-10` | Output rule：「最終回覆：`Done. Architecture in specs/<feature>-architecture.md.`」 | core | Constitution §1 只允許 skill 定一個固定最終回覆字串；交接訊號 | coordinator 讀回覆（無程式比對） |
| A5 | `:12-13` | 「## Artifact Schema（`specs/<feature>-architecture.md`）。每份架構產物都必須包含下列 H2 段落：」 | core | 下游依路徑與段名讀 | qa `:33`、sr `:29`、code-reviewer `:14,28`、integrator `:117`、`docs/lane-protocol.md:119`、`docs/agent-map.md:136` |
| A6 | `:14` | Affected Files：「要建立或修改的檔案清單。」 | core | A19 要求在此列出視覺測試檔；code-reviewer 對照架構 | `:27`；code-reviewer `:28` |
| A7 | `:15` | Data Structures：「新的型別、介面、schema（依語言）。」 | core | Interface Contracts 的簽章用到這些型別；qa 依 contracts 寫測試、sr 依它實作 | qa `:33`（經 contracts）；sr `:29` |
| A8 | `:16` | Interface Contracts：「函式／API 簽章，含輸入／輸出型別。」 | core | qa 依段名讀，視為已決定 | qa `:33`；step 7 `:78` |
| A9 | `:17` | Sequence Diagram：「mermaid `sequenceDiagram` 區塊（任何超過 2 個 actor 的流程必填）。」 | craft | 比照 pm R1（沒有角色或 server 以段名讀）；mermaid 是工具選擇 | 無（只有整份讀的 sr、code-reviewer） |
| A10 | `:18` | Decision Records：「表格 `Context \| Decision \| Consequences`，每個非瑣碎取捨一列（關閉了 ≥ 1 個替代方案的決定）。瑣碎選擇排除。空段寫 `_No non-trivial trade-offs in this artifact._`。」 | craft | 同 A9 | 無（只有整份讀者） |
| A11 | `:19` | Deferred Resources：「PM Resource Audit 標為 `ignore` 或 `defer` 的每個外部參照（URL、設計檔、票），逐名列出並附 PM／使用者記錄的理由。只有當 spec 的 *Dependencies / Prerequisites* 顯示零個這類參照時才允許空段；否則必須擋下。」 | core | Constitution §7 指名；step 4 讀 | `const-15-core-tail.md:46`；`constitution-rationale.md:258-259`；`test/e449-*:30-31` |
| A12 | `:20` | Visual Harness 段首：「**Visual Harness**（v3.14.0——`design/<feature>.md` 存在且有 `## Visual Baselines` H2 時必填；否則整段省略）——指定視覺回歸測試基礎設施：」 | core | step 4a 與 Matrix 依附此段 | `test/phase-0-5-sop.test.mjs:88-92` |
| A13 | `:21` | Test runner：「Playwright／Cypress／Chromatic／同等工具。」 | craft | 工具選擇；qa 4g 用已安裝工具自行量測 | `phase-0-5:94-109`（文字釘） |
| A14 | `:22` | Viewport list：「spec 必須驗證的具體 viewport（`1920x1080`、`375x667` 等）。」 | craft | viewport 已在 design-auditor 的 Visual Baselines 列，qa 4g 用列上的值 | 同上；`content/skill-design-auditor.md:28` |
| A15 | `:23` | Diff library + threshold：「例如 `pixelmatch` 加 `maxDiffPixelRatio: 0.02`（務實）或 `0.005`（嚴格）。PM 可在 spec 的 *Dependencies / Prerequisites* 逐功能宣告；architect 把值抄到這裡。」 | craft | 工具；門檻已在 Baselines 列、reviewer-visual B1 用列上宣告的門檻；pm SOP 沒有宣告門檻的文字（懸空） | 同上；reviewer-visual `:40` |
| A16 | `:24`（E603 後） | Per-region structural numbers：「（v3.31.0）harness 必須對 `## Visual Baselines` 宣告的每個 `compare region` 輸出**逐區域結構數字**——不是單一 pass/fail 布林，也不是整張畫面的像素比（稀疏畫布會稀釋局部錯誤；Constitution §3.2 禁止整張畫面指標）。每個 `compare region`（及每個 VSA 斷言列）輸出一列，讓局部結構失誤以自己的失敗數字浮現。**同一份共用 harness 輸出格式**必須同時給 sr-engineer 的渲染自查使用（若其 role guide 有此步）與 code-reviewer／reviewer-visual 的判定——sr 與判定者讀相同的量測，判定者把審查時間花在判定而非重新量測。此格式已與 server 的 `## Region Diff`／`## Structural Assertions` 報告表一致；不要另創平行格式。」 | craft | 規則本體已在 §3.2 與 qa 4g（逐畫面記錄）；reviewer-visual 讀 qa 的記錄，不讀架構文件 | `test/e438-*:119`（E603 已移動）；`const-11:2`；qa `:44` |
| A17 | `:25` | CI command：「執行視覺測試組的確切 npm／yarn／pnpm／cargo script（如 `npm run test:visual`）。」 | craft | 工具 | `phase-0-5:94-109` |
| A18 | `:26` | Font / rendering pinning：「打包字型檔路徑；headless 或 headed Chromium 的決定；任何反鋸齒正規化步驟。預設：測試環境打包真實字型（不用系統備援）；鎖定 headless 以保持 SkiaSL 一致。」 | craft | 工具 | `phase-0-5:94-109` |
| A19 | `:27` | Task ordering rule：「*Affected Files* 段必須把 `tests/visual/*.spec.ts`（或同等）列為交付物，且 spec 的 task 清單必須有獨立 task `[P0] Build visual-diff harness`，排在任何依賴它的 widget task 之前。architect 在此的職責是確認 PM 做了這件事——若 spec 的 task 清單漏了 harness task，退回 PM。」理由區塊：「補上的缺口是：`design/<feature>.md` 帶了 Visual Baselines，卻沒有角色負責建比對器。」 | core | step 4a gate 與 escalation 的依據；pm 的 Task Format `[P0]` | `phase-0-5:94-109`；`test/e439-*:37-39,148-149`；pm Task Format |
| A20 | `:29-30` | 「#### Baseline Reachability Matrix（必填——Visual Harness Gate 的前置條件）」；「對 `design/<feature>.md` `## Visual Baselines` 中的**每一個**凍結 baseline，架構產物都必須有 Baseline Reachability Matrix：一張表，把每個 baseline 對應到把 UI 驅動到該確切擷取狀態的*確定性*機制。此矩陣可紙上驗證——不需 build——它的存在是為了讓無法到達的 baseline 在架構階段被抓到，而不是在一整輪 QA playwright 往返之後。」 | core | step 4a 的前置條件；qa 4g 的 capture check 要把畫面驅動到 canonical state | `phase-0-5:125-132`；qa `:44` |
| A21 | `:31-32` | 理由區塊：「之前一次上線凍結了 4 個 baseline，藍圖卻只指定一個到達 hook（`?step=orientation`）；QA 只能把 4 個中的 1 個驅動到擷取狀態，另外 3 個以無法到達失敗，燒掉完整第二輪 sr→reviewer→qa（約 529k tokens）才發現缺口。這個缺陷在架構階段可紙上驗證，不需 build 就能抓到。」 | core | 隨 A20（派遣時已剝除） | 無 |
| A22 | `:33` | 「**欄位（必填、恰好）：**`baseline id \| canonical state description \| reach mechanism (URL param / store seed / prop + exact value) \| paper-verifiable (yes/no)`。」 | core | A24 的 gate 讀 `paper-verifiable` 欄 | `phase-0-5:134-142` |
| A23 | `:34` | 「**每個凍結 baseline 一列。**每列的 *reach mechanism* 必須寫出具體驅動方式及其確切值——如 `URL param ?step=review`、`store seed { wizardStep: 3 }`、`prop variant="error"`——絕不寫模糊的『導航到該畫面』。」 | core | qa 4g、sr 依此驅動畫面 | qa `:44` |
| A24 | `:35` | 「**Gate 前置條件：**每一列都是 `paper-verifiable: yes` 之前，**Visual Harness Gate 不得通過。**`no`（或缺值）代表該 baseline 沒有確定性的到達機制、藍圖不完整——退回 PM，不要交給 qa-engineer。」 | core | escalation | `phase-0-5:144-153` |
| A25 | `:36` | 「**Reach-hook 同 task 規則**——所有到達 hook（驅動 baseline 擷取狀態的 URL query param、store seed、prop）都必須列為與所建畫面**相同 task** 的交付物。它們不是 QA FAIL 之後才補的第二個 task。一個畫面 task 若渲染了 baseline 狀態卻沒附上該狀態的到達機制，依定義就是不完整。」 | core | 決定 sr 的 task 交付物（交接內容） | `phase-0-5:155-169` |
| A26 | `:37` | 「**Build 前到達性自查（便宜，在完整視覺 build 之前做）**——對矩陣每一列，在啟動完整視覺 build *之前*確認所指機制已存在於程式中（URL param 有被解析、store seed 有被採用、prop 有接線）。這把漏掉到達 hook 的發現成本，從昂貴的 QA playwright 階段移到便宜的 build 前階段。sr-engineer 把它當 build-gate 檢查執行（字串／grep 層級的確認，不需 headless renderer）；architect 確認矩陣讓它可執行。」 | craft | 規定的是 sr 的做法，sr SOP 沒有對應步驟（無讀取方）；sr 的自查屬其 role guide（stack-pack R3、R14） | `phase-0-5:171-187` |
| A27 | `:38` | Open Questions：「未解決的設計決定。非空時必須擋下（見 SOP step 5）。」 | core | integrator、lane protocol 讀；step 6 gate。註：「step 5」實為 step 6（`:77`） | integrator `:117`；`docs/lane-protocol.md:119` |
| A28 | `:40-42` | 「### 範例——最精簡的完整合格產物」；「本例正確省略了 Sequence Diagram 與 Visual Harness（≤ 2 個 actor；沒有 `design/<feature>.md`）。」 | craft | 比照 pm R1 P20 | 無 |
| A29 | `:44-67` | 範例本體 `cli-version-flag — architecture`：Affected Files「`src/cli.ts`——修改：在子命令分派前加 `--version` 分支。」「`test/cli.test.ts`——qa 負責的交付物：version flag 回歸測試。」；Data Structures「無——沒有新型別；讀現有的 `PackageJson.version: string`。」；Interface Contracts「`printVersion(pkg: PackageJson): string`——回傳 `mycli v{version}`；純函式，無 I/O。」；Decision Records 一列「Version 來源 \| 執行期讀 package.json，不在 build 時嵌入 \| 不改 build 步驟；代價是啟動時讀一次檔」；Deferred Resources「_無——spec 的 Dependencies / Prerequisites 顯示零個被忽略／延後的參照。_」；Open Questions「無。」 | craft | 同 A28 | 無 |
| A30 | `:69` | 「## SOP」 | core | 結構 | — |
| A31 | `:71` | step 1（partial `step1-preflight`）：「`tw_get_state` → `tw_detect_drift`。」 | core | 流程 | `test/context-budget.test.mjs:106-170` |
| A32 | `:72` | step 2：「讀 `specs/<feature>.md`。WHEN 不存在 → DO 依 *Escalation Routes: spec missing* 上報。STOP。ELSE 繼續。」 | core | 流程、escalation | `docs/agent-map.md:128,158` |
| A33 | `:73` | step 3：「**Ambiguity Gate**：WHEN spec 的驗收條件缺漏或互相矛盾 → DO 依 *Escalation Routes: spec incomplete* 上報。STOP。ELSE 繼續。」 | core | escalation | — |
| A34 | `:74` | step 4：「**External-reference Sanity Gate**：把 `Deferred Resources` 與 spec 的 *Dependencies / Prerequisites* 交叉比對。WHEN spec 中某參照不在 `Deferred Resources` 且未被抓取 → DO 依 *Escalation Routes: external reference unclassified* 上報。ELSE 繼續。」 | core | Constitution §7 | `docs/agent-map.md:132` |
| A35 | `:75` | step 4a：「**Visual Harness Gate**（v3.14.0）：WHEN `design/<feature>.md` 存在且含 `## Visual Baselines` H2，且 spec 的 task 清單缺少排在 widget task 之前的 `[P0] Build visual-diff harness` task → DO 依 *Escalation Routes: visual harness task missing* 上報（`next_role=pm`）。ELSE 繼續。理由：沒有負責的 harness，視覺 gate（R1）即使 QA 嘗試也過不了。」 | core | escalation | `phase-0-5:111-121`；`test/e438-*:67` |
| A36 | `:76` | step 5：「依 Artifact Schema 產出 `specs/<feature>-architecture.md`。」 | core | 流程 | — |
| A37 | `:77` | step 6：「**Open Questions Gate**：WHEN `Open Questions` 段非空 → DO 依 *Escalation Routes: open questions* 上報。STOP。不要帶著未解的設計問題交給 qa-engineer。ELSE 繼續。」 | core | escalation；integrator 預審 | integrator `:117` |
| A38 | `:78` | step 7：「否則：`tw_update_state(status=In_Progress, next_role="qa-engineer", pending_notes=["Architecture ready"])`——qa-engineer 在 sr-engineer build 之前依你的 *Interface Contracts* 寫 scenario 測試（`architect → sr-engineer` 不是一條邊）。」 | core | server 路由 | `tools/transitions.ts:214-218`；`test/e433-*:400-404`；`test/e438-*:147`；`docs/agent-map.md:136,158` |
| A39 | `:80-82` | 「## Escalation Routes」；「呼叫形式：Constitution §3 *Escalation call format*（`agent_id="architect"`；`next_role` 是一級欄位）。下列每條路由都在寫入後 STOP；architect 的所有上報都回到 PM。」 | core | Constitution §3 要求 skill 以此表列 escalation | `test/eval/scenarios.mjs:129-145` |
| A40 | `:84-90` | 表頭 `situation \| status \| pending note \| next_role`，五列：spec missing \| Blocked \| `Architect blocked: PM spec missing for <feature>` \| pm；spec incomplete \| Blocked \| `Architect blocked: spec incomplete — <detail>` \| pm；external reference unclassified \| Blocked \| `Architect blocked: external reference '<ref>' not classified by PM` \| pm；visual harness task missing \| Blocked \| `Architect blocked: visual harness task missing in spec tasks` \| pm；open questions \| Blocked \| `Architect: <N> open questions need PM/human input` \| pm | core | `architect:Blocked → pm` 路由 | `tools/transitions.ts:219-222`；`phase-0-5:111-121` |

建議歸 craft 的共 12 段：A3 Persona、A9 Sequence Diagram、A10 Decision Records、A13–A18 Visual Harness 的六個工具細項、A26 Build 前到達性自查、A28–A29 範例；其餘 28 段歸 core。

## 其他 content／templates 對擬歸 craft 段落的引用

| 段落 | 引用 | 依據 |
|---|---|---|
| A3 Persona | 無 | 只在 `content/skill-architect.md:7` |
| A9、A10 | 無角色以段名讀 | subagent 調查（`content/**`、`templates/**`、`docs/lane-protocol.md`、`docs/ticket-format.md`、`gates/`、`tools/`） |
| A13–A18 | 段內字詞（`maxDiffPixelRatio`、`test:visual`、`SkiaSL`、`Test runner`、`Font / rendering`）只出現在 architect；`content/skill-sr-engineer.md:25`「see `skill-architect` Visual Harness」指段名，E603 刪除該行 | `docs/tickets/E603.md:39` |
| A15 | 「PM 可在 *Dependencies / Prerequisites* 宣告門檻」在 `content/skill-pm.md` 沒有對應文字 | `content/skill-pm.md:34` |
| A26 | 「sr-engineer 把它當 build-gate 檢查執行」在 `content/skill-sr-engineer.md` 沒有對應步驟 | subagent 調查 |
| A28–A29 | 無 | 同上 |

## 測試盤點（subagent 調查，未執行）

現況：`content/skill-architect.md` 90 行、9851 bytes；`test/context-budget.test.mjs` 沒有 architect 上限（剝除後約 2245 ~tok）；沒有測試釘住 architect 的行數、行號或陣列索引（`test/e562-agent-map-index.test.mjs:336` 的 `BASE_LINE_COUNTS` 不含 architect）。

擬歸 craft 段落的文字釘：`test/phase-0-5-sop.test.mjs:94-109`（A13、A14、A15、A17、A18 的粗體標籤；A19 的 `Task ordering rule` 也在同一組）、`:171-187`（A26）。A16、A9、A10、A28、A29、A3 沒有測試釘。

擬留 core 而被釘住的（文字不動就不受影響）：`phase-0-5:88-92,111-169`、`e433:400-404`、`e438:67,147`、`e439:37-39,63-80,148-149`（A19 的規則句須原文留在派遣文字、`:27-29` 的空行與兩格縮排）、`e449:30-31`、`subagent-templates:164-184`、`skill-frontmatter:96-126`、`context-budget:106-170`；全檔禁字掃描 `skill-evolution-v3.11:112-143`、`e453:421-437`、`e440`、`e434`、`e385`、`e92`、`render-structure:239-311`。

登記進 registry 後會失敗的（以即時 `content/` 重算整段送出文字，需加 core 標題，同 E602、E606、E607）：`test/skill-manifest.test.mjs:407-418`、`test/e469-install-path.test.mjs:97-125`、`test/e478-switch-role-install.test.mjs:100-125`。`test/fixtures/compose-golden/*` 沒有 architect SOP 本文。

以 architect 當整檔覆蓋角色的測試：無（所有寫 `.current/skill-*.md` 的測試用 pm 或 coordinator）。`docs/config.md:567` 列出 `.current/skill-architect.md` 為覆蓋檔，登記後要更新。

`docs/agent-map.md` 引用 `content/skill-architect.md:72,74,78,12-27`（`:128,132,136,158`）；`scripts/check-agent-map.mjs:80-120` 只檢查行號沒超出檔尾，且在 `pretest` 執行，刪行後要手動更新。E603、E604–E607 新增的測試可能釘住 registry 角色清單或 `roleGuides` 物件，main 上尚不存在。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R2 | 2026-12-16 | Q2 — registry 載入步驟 | architect 登記進 `prompts/role-guide.ts`，載入步驟 `2`（step 2 讀 spec 即開始設計判斷，`content/skill-architect.md:72`）；比照 `2026-12-16-role-guide-pm.md` R2 | — |
| R3 | 2026-12-16 | Q3 — role guide 檢查的位置 | step 5（`:76`）原位改為 ``5. Produce `specs/<feature>-architecture.md` per the Artifact Schema, then run every check your role guide lists on it; if it lists none, skip this.``；不新增行，步驟號維持 1..7 加 4a | — |
| R4 | 2026-12-16 | Q4 — Artifact Schema 開頭 | `:13` 改為 ``Every architecture artifact MUST contain these H2 sections; sections your role guide adds may go before, between or after them:`` | — |
| R5 | 2026-12-16 | Q5 — Open Questions 的錯誤步驟號 | `:38` 的「(see SOP step 5)」改為「(see SOP step 6)」（Open Questions Gate 在 `:77`），併入切分票 | — |
| R1 | 2026-12-16 | Q1 — architect 逐段歸屬 | 照建議：歸 craft 的是 A3 Persona（`:6-7`）、A9 Sequence Diagram（`:17`）、A10 Decision Records（`:18`）、A13–A18 Visual Harness 的 Test runner、Viewport list、Diff library + threshold、Per-region structural numbers、CI command、Font / rendering pinning（`:21-26`）、A26 Build 前到達性自查（`:37`）、A28–A29 範例（`:40-67`）；其餘 A1、A2、A4–A8、A11、A12、A19–A25、A27、A30–A40 全部歸 core，含 Task ordering rule（`:27`）與 Baseline Reachability Matrix 其餘各條（`:29-36`） | — |
| R6 | 2026-12-17 | Q6（重問）— architect 去掉測試基礎設施 | 併入切分票：(1) 刪 Task ordering rule（`:27`，含理由區塊）、step 4a Visual Harness Gate（`:75`）、Escalation Routes 的 `visual harness task missing` 列（`:89`）；(2) `:20` 段首改為 `**Baseline Reachability Matrix**`（`design/<feature>.md` 有 `## Visual Baselines` 時必填，否則省略），不再寫「指定視覺回歸測試基礎設施」，Matrix 各條（`:29-36`）留 core，`:29`、`:35` 的「Visual Harness Gate」改為「the hand-off to qa-engineer」；(3) Escalation Routes 加一列 `baseline unreachable \| Blocked \| Architect blocked: baseline '<id>' has no deterministic reach mechanism \| pm`；(4) 刪除的 `:27`、`:75`、`:89` 不搬進維護者 role guide。理由：harness 由 qa 4g 負責（`content/skill-qa-engineer.md:44`），reviewer-visual 讀 qa 的記錄（`content/skill-reviewer-visual.md:8,40`）；step 4a 只在走 architect 時執行，pm 依複雜度決定是否走 architect、bugfix 一律跳過（`content/skill-pm.md:91,93`），不是可靠的防線；到達 hook 是介面設計，仍歸 architect。原 Q6（維持 `[P0]` 規則原文）與 Q7（改寫 `:20` 句尾）撤回 | R1（部分：A12 改寫、A19 與 A35 由 core 改為刪除） |
| R7 | 2026-12-17 | Q8 — 維護者的 craft | R1 移走的 12 段原文依檔案順序搬到本 repo `.claude/skills/agc-architect/SKILL.md`，`.current/.config.json` 的 `roleGuides` 加 architect；R6 刪除的 `:27`、`:75`、`:89` 不搬；比照 `2026-12-16-stack-pack-portability.md` R32、`2026-12-16-role-guide-pm.md` R5 | — |
| R8 | 2026-12-17 | Q9 — 拆票與波次 | 一張票 E609（R1–R7），依賴 E608，第 9 波；第 1–8 波照抄 E601–E608 | — |
| R9 | 2026-12-17 | Q10 — 檢視排在 6.0.0 之前 | `2026-12-16-stack-pack-portability.md` R40 的角色全部切完後，先做一場流程檢視（已不使用的流程、寫錯的流程、由不對的角色做的事），其裁定的刪改併入 6.0.0，之後才發版 | `2026-12-16-stack-pack-portability.md` R39（部分：6.0.0 另需等這場檢視的票完成） |
| R10 | 2026-12-17 | Q11 — 剩下幾場的處理方式 | 之後各角色切分場次發現的歷史遺留，只有影響 core／craft 歸屬時當場裁定（如 R6）；其餘寫進該場紀錄的「留給檢視」清單，不當場修。`docs/backlog.md` 加一列 E610「切分後的流程檢視」，尚無票檔，依賴最後一張角色切分票 | — |
| R11 | 2026-12-17 | Q12 — Matrix 的版面 | 刪 `:20`、`:28`（空行）與 `:29` 小標題，Artifact Schema 清單改放一個項目 ``- **Baseline Reachability Matrix** (MANDATORY when `design/<feature>.md` exists with a `## Visual Baselines` H2; OMIT entirely otherwise; precondition to the hand-off to qa-engineer) — for every frozen baseline, a table mapping it to the deterministic mechanism that drives the UI into its capture state:``，其下接原 `:30-36`（縮排不變）；Matrix 各條內容不變，`:35` 的「Visual Harness Gate」仍照 R6 改為「the hand-off to qa-engineer」 | R6（部分：第 (2) 點的 `:20` 段首與 `:29` 改字） |
| R12 | 2026-12-17 | Q13 — harness 工具細項搬去哪裡（ticket-reviewer 第 1 輪建議 A3） | A13–A18（`:21-26`）不搬進 `agc-architect` role guide，改原文附加到本 repo `.claude/skills/agc-qa-engineer/SKILL.md`（E605 建立）檔尾，前面空一行；其餘 R1 移走的段落照 R7 搬進 `agc-architect`。理由：R6 認定 harness 由 qa 4g 負責（`content/skill-qa-engineer.md:44`） | R7（部分：`:21-26` 的去處） |
| R13 | 2026-12-17 | Q14 — 新路由要有步驟指向它（ticket-reviewer 第 1 輪建議 A2） | `:35` 句尾「block back to PM rather than hand off to qa-engineer」改為「escalate per *Escalation Routes: baseline unreachable* rather than hand off to qa-engineer」，與 R6 的前半句改字同一行 | — |
| R14 | 2026-12-17 | Q15 — E610 的範圍 | E610 除了各角色的 core，也檢視不切的編排角色 SOP（`content/coord-*.md`、`content/skill-coordinator-lite.md`、`content/skill-integrator.md`、`content/skill-conductor.md`、`content/skill-spec-workshop.md`、`content/skill-ticket-reviewer.md`）與 Constitution（`content/const-*.md`）。已切完的 sr-engineer、qa-engineer、code-reviewer、pm 在 R10 之前切分，沒有累積清單，E610 從頭檢視。例：coordinator 的 intake 表把「design, architecture」派給 architect（`content/coord-01-core-head.md:20`），pm 只依複雜度決定是否走 architect（`content/skill-pm.md:91`） | R9（部分：檢視範圍） |

## 留給檢視（R10）

本場除 R6 外沒有其他已知、不影響切分的歷史遺留；查證時看到的下列兩點已在本場以 R1 的 craft 歸屬處理，不另列：`content/skill-architect.md:23` 說 PM 可在 spec 宣告 diff 門檻，`content/skill-pm.md` 沒有對應文字；`:37` 說 sr-engineer 執行到達性自查，`content/skill-sr-engineer.md` 沒有對應步驟。

## Review

- 2026-12-17 — ticket-reviewer, subagent mode, two rounds. Round 1: `close`, no blocking challenge, 5 advice items: A1 (the Matrix bullet repeats `:30`) and A5 (the verbatim layout of the moved blocks) left as ruled (R11, E607 precedent); A4 (test line numbers move after E603) fixed by spec-workshop; A3 (R7 put the harness tool details in architect's role guide, against R6) and A2 (no step pointed at the new route) went to the human as Q13 and Q14, ruled R12 and R13. Round 2: `close`, R12 and R13 confirmed applied, no wave or test conflict from E609 editing the qa-engineer role guide E605 creates; 2 advice items fixed by spec-workshop: E609 S3's Given names the qa-engineer role guide, and this line notes that E609 covers R1–R8 and R11–R13 (R8's "R1–R7" predates R11–R13).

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

第 1–8 波是 `2026-12-16-stack-pack-portability.md`、`2026-12-16-role-guide-qa-engineer.md`、`2026-12-16-role-guide-code-reviewer.md`、`2026-12-16-role-guide-pm.md` 已核准的波次，原樣抄錄；本場新增第 9 波。理由：E609 與 E607 都改 `prompts/role-guide.ts`、`.current/.config.json`、`docs/config.md`、`docs/agent-map.md`、`test/skill-manifest.test.mjs`、`test/e469-install-path.test.mjs`、`test/e478-switch-role-install.test.mjs`；E608 排在 E607 之後，E609 依賴 E608 讓波次成一直線。E610 尚無票檔，不進波次表。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-17 | human | Rulings R1–R13 (R1–R5, R7–R13 matched the recommendation; R6 came from the human's challenge to the first Q6, which was withdrawn), the wave table (waves 1–8 E601–E608 as approved; wave 9 E609 depends on E608), ticket file E609, backlog rows E609 and E610, agent-map Rulings index line for R6 | this record; `docs/tickets/E609.md` |
| 2026-12-17 | human | Ruling R14 (E610 also reviews the orchestration-role SOPs and the Constitution; matched the recommendation) and the widened backlog row E610 | this record; `docs/backlog.md` |
