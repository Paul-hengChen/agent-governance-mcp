# 2026-12-15 — stack pack：角色位置固定、技術內容依 lane 替換

來源：開場草稿 `docs/drafts/2026-12-15-stack-pack.md`（未追蹤；其中的「建議」是起草者意見，不是裁定）。起因是一個 adopter 專案在同一個 repo 裡同時有 Python 伺服器與 SwiftUI 客戶端，而 sr-engineer／qa-engineer／code-reviewer 的 SOP 只寫了 Web／TypeScript 的工具。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| sr-engineer 的技術假設 | step 5 寫 `npx tsc --noEmit` / `mypy .` / `cargo check`；step 6 列 SQL、XSS；step 3a 的 Tier A 讀 CSS／SCSS／Tailwind literal | `content/skill-sr-engineer.md:19,34,35` |
| 文件優先序 | workspace `CLAUDE.md` 優先於 Constitution，Constitution 優先於 Skill | `content/const-15-core-tail.md:50` |
| 組 prompt 時的 lane 身分 | lane 名由 git HEAD 分支 `feat/<id>-*` 推出（`_primary` 為退回值）；`buildPromptForRole` 讀 state 時走同一套 lane 路徑 | `tools/lane-paths.ts:267-280`；`prompts/build.ts:485` |
| 組 prompt 時讀不讀 manifest | 不讀 | 在 `prompts/build.ts` grep `manifest`／`fanout-`：0 筆 |
| SOP 有兩條組裝路徑 | prompt 路徑走 `buildPromptForRole`；`tw_switch_role` 是第二條路徑，不經過 `buildPromptForRole`，自己做 partial 展開與文字轉換；Claude Code 子代理範本走 `tw_switch_role` | `tools/role.ts:97-115`；`templates/claude-code-agents/sr-engineer.md:9` |
| 既有的整檔覆蓋 | workspace `.current/` 下的 skill 檔可整檔覆蓋 server 的 `content/` 預設 | `tools/role.ts:95-107` |
| 票號與 feature | lane 名取自 `active_feature` 開頭的票號；票檔為 `docs/tickets/<ID>.md`，欄位區沒有 stack 欄 | `tools/lane-paths.ts:120-124`；`templates/ticket.md:1-10` |
| qa-engineer／code-reviewer 的技術假設 | qa-engineer 的 CI 可跑性只列 `npm test` / `pytest` / `cargo test`；code-reviewer「headlessly」跑全套 | `content/skill-qa-engineer.md:51`；`content/skill-code-reviewer.md:82` |
| 其他角色的技術假設 | architect 的 Visual Harness 寫 Playwright、viewport、headless；release-engineer 用 `npm run`／`npm test`／`npm audit`；reviewer-visual 0 筆；pm、design-auditor 命中的只是範例句 | `content/skill-architect.md:21-37`；`content/skill-release-engineer.md:43-45,99,103`；`content/skill-pm.md:22`；`content/skill-design-auditor.md:83`；grep 實測 |
| 綁技術的段落位置 | sr-engineer：Tier A 讀 CSS literal `:19`、選用 `getBoundingClientRect()` `:20`、Scoped Render Self-Check（playwright、kitchen-sink、headless、screenshot）`:23`、type/lint `:34`、安全清單 `:35-38`；qa-engineer CI 可跑性 `:51`；code-reviewer 覆蓋率 `:72`、headless 跑全套 `:82` | `content/skill-sr-engineer.md`；`content/skill-qa-engineer.md`；`content/skill-code-reviewer.md` |
| 票檔欄位檢查 | 票檔檢查器拒絕不在 `TICKET_FIELDS` 的欄位，新增 `stack:` 須同步改欄位表、格式文件與範本；票目錄由 `ticketDir` 設定 | `tools/ticket-file.ts:21-27,106`；`docs/config.md:54` |
| skill 整檔覆蓋的位置 | `.current/<skill 檔名>`，存在就取代 `content/` 的同名檔 | `tools/role.ts:76-80` |
| 票目錄的 server 端讀法 | `resolveTicketDir` 回傳設定的 `ticketDir` 或預設 `docs/tickets` 的絕對路徑；`knowledge: local` 時 `agc feature start` 把票目錄以快照複製進 lane，之後的修改靠 `agc feature reseed` | `tools/config.ts:579-581`；`bin/agc-init.mjs:2144,2246-2303`；`docs/lane-protocol.md:47`；`test/e447-lane-seed-finish.test.mjs:236-245` |
| 既有的展開機制 | 兩條路徑都以 `expandPartials` 展開 `{{PARTIAL:<token>}}`；`{{STACK:…}}` 不會被它展開 | `prompts/partials-manifest.ts:22-27`；`prompts/build.ts:540`；`tools/role.ts:108` |
| 比對要換掉的原文的測試 | `test/e499-batch-rebaseline.test.mjs:62-63,98-106` 整行比對 code-reviewer 第 72 行（含 Coverage 句）；`test/context-budget.test.mjs:84-97` 比對 `6. **Security Checklist**`、`Scoped Render Self-Check`；`test/e438-origin-fenced-labels.test.mjs:132`；`test/e20-e21-crash-resilience.test.mjs:123-130`（`5. Run type/lint`）；`test/e434-reviewer-visual.test.mjs:421-424`、`test/e433-test-first-rules.test.mjs:345`（`**Run the full suite**`） | 子代理調查；e499 本 session 抽查 |
| 比對整段輸出的測試 | `test/skill-manifest.test.mjs:405-416` 對 9 個角色重算 `switchRole` 輸出，重算流程沒有 stack 展開，會失敗；compose goldens 只比 constitution 部分；`test/context-budget.test.mjs` 有 token 上限與 `{{PARTIAL:` 不外漏檢查（:133-170、:535-551、:1034-1055）；三份 SOP 有位元組上限（`e118:278`、`e557:281-285`、`e556:308`、`e380:45`、`e391:87`） | 子代理調查；skill-manifest 本 session 抽查 |
| 票檔欄位測試 | `test/e422-ticket-file.test.mjs:103-108` 要求欄位清單恰為 8 個、選填只有 `source`，會失敗；範本測試（`test/e422-ticket-format-doc.test.mjs:26-39`）空的選填欄可通過 | 子代理調查；e422 本 session 抽查 |
| 重算 skill 文字的測試（審票補） | `test/e469-install-path.test.mjs:80-87,115-117`（`rawComposed`，每個 prompt）與 `test/e478-switch-role-install.test.mjs:86-89,115-119`（`rawSop`，每個 switch-role 角色）以 `composeSkill`＋`expandPartials` 重算，無 stack 展開 | ticket-reviewer 第 1 輪；本 session 抽查 |
| lane 拿得到的 `.current/` 檔 | `agc feature start` 只在 `.current/` 被 git 忽略時複製 `.current/.config.json` 進 lane；`.current/stack-*.md`、`.current/skill-*.md` 都不複製 | `bin/agc-init.mjs:2060-2091` |
| 設定鍵測試 | 沒有測試比對 `docs/config.md` 鍵表或完整鍵清單；鍵表列須通過 `scripts/check-md-tables.mjs` | 子代理調查 |
| `content/` 下開子目錄 | `test/e385-worktree-evidence.test.mjs:81-82`、`test/e434-reviewer-visual.test.mjs:462,662-663` 未過濾就讀 `content/` 每個項目，遇到子目錄會 EISDIR；`release-staging:1077-1094`、`e592-fold-lease-scope-codes:245` 會遞迴掃到子目錄 | 子代理調查；e385 本 session 抽查 |
| Constitution 片段的 Web 假設 | 無 | 在 `content/const-*.md` grep `getBoundingClientRect\|playwright\|Chromium\|tsc\|CSS`：0 筆 |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-15 | Q1 — 做 stack pack 機制，還是只靠 adopter 的 `CLAUDE.md` 覆蓋 | 做 stack pack 機制：SOP 中綁技術的段落改為具名槽，組 prompt 時依 stack 替換 | — |
| R2 | 2026-12-15 | Q2 — 第一版涵蓋哪些角色 | 第一版只接 sr-engineer、qa-engineer、code-reviewer；architect、reviewer-visual、release-engineer 記入 backlog | — |
| R3 | 2026-12-15 | Q3 — stack 的粒度與來源 | 一張票一個 stack：票檔欄位區新增選填欄 `stack:`，沒寫時退回 `.current/.config.json` 的專案預設；一張票不混兩種 stack，混合就拆票；兩條組裝路徑（`buildPromptForRole`、`tw_switch_role`）都依此取得 stack | — |
| R4 | 2026-12-15 | Q4 — 預設 pack | 沒指定 stack 時用 `default` pack，內容即現行文字；兩條組裝路徑組出的 SOP 與改動前逐字相同，以 snapshot 測試釘住 | — |
| R5 | 2026-12-15 | Q5 — 拆票 | 票 A：機制（具名槽、`default` 逐字相同、一個測試用假 pack 證明可替換），自動測試驗證；票 B：apple pack 內容，驗證標 device-or-person；aws pack 記入 backlog | — |
| R6 | 2026-12-15 | Q6 — pack 少填一個槽 | 指定的 pack 沒填某槽時退回一句不綁技術的中性句，不退回 `default` 的內容；內建 pack 必須填滿每個槽，由測試強制 | — |
| R7 | 2026-12-15 | Q7 — pack 的形狀 | 每個 stack 一個檔（如 `content/stack/apple.md`），檔內依角色分段（`## sr-engineer`、`## qa-engineer`、`## code-reviewer`） | — |
| R8 | 2026-12-15 | Q8 — sr-engineer step 3a 怎麼切 | Geometry Assertion、Flag don't assume、Declared token must render、Source assets 等流程規則留在 core；讀幾何與渲染自查的方法（Tier A 讀 CSS literal、選用的 `getBoundingClientRect()`）搬進槽 | — |
| R9 | 2026-12-15 | Q9 — watermark | 維持 `— @<role> (<tier>)`，不加 stack 後綴，不改 Constitution §1 | — |
| R10 | 2026-12-15 | Q10 — 槽的清單 | 票 A 固定 7 個槽：sr-engineer `geometry-read`、`render-self-check`、`build-check`、`security-checks`（只取代注入類例子並讓 pack 加項，前兩條留 core）；qa-engineer `test-runner`；code-reviewer `coverage`、`suite-run`；之後加槽另開票 | — |
| R11 | 2026-12-15 | Q11 — 專案自帶 pack | adopter 可放 `.current/stack/<name>.md`：同名覆蓋內建、異名新增；信任等級同專案 `CLAUDE.md` | — |
| R12 | 2026-12-15 | Q12 — 專案預設 stack 的設定鍵 | `.current/.config.json` 字串鍵 `defaultStack`，缺鍵即 `default`；登記於 `docs/config.md` 鍵表；票檔 `stack:` 優先 | — |
| R13 | 2026-12-15 | Q13 — 找不到 pack | 票檔 `stack:` 的值在內建（`content/stack/`）與專案（`.current/stack/`）都找不到時，票檔檢查器報錯；組 prompt 時遇到，7 個槽全填中性句，SOP 開頭加一行警告寫明找不到的 stack 名 | — |
| R14 | 2026-12-15 | Q14 — apple pack 第一版至少涵蓋 | `xcodebuild build\|test` 與 iOS Simulator／macOS destination；只有 Command Line Tools 時回 `Blocked`；不手改 `project.pbxproj`、有產生器就用、不強制 XcodeGen；XCTest／Swift Testing；`-enableCodeCoverage YES` 加 `xcrun xccov view --report`；Keychain、ATS 例外與 `NSAllowsLocalNetworking`、Info.plist 權限字串、entitlements；SwiftUI `.frame` 常數、`#Preview`、snapshot test、`xcrun simctl io booted screenshot` | — |
| R15 | 2026-12-15 | Q15 — 票 B 的內容來源與時程 | 票 B 依賴票 A、排第 2 波；以 adopter 在其 SwiftUI 客戶端 lane 實際用過的暫時指引為底稿（可先放 `.current/stack/apple.md`），再收進 `content/stack/apple.md`；device-or-person 驗證＝有人在裝好完整 Xcode 的 Mac 上以 apple pack 跑一次該 lane 的 sr-engineer → code-reviewer | — |
| R16 | 2026-12-15 | Q16 — pack 檔的位置 | 內建 pack 平放為 `content/stack-<name>.md`（如 `content/stack-apple.md`、`content/stack-default.md`）；專案自帶 pack 為 `.current/stack-<name>.md`，與 skill 整檔覆蓋同規則 | R7、R11、R13（部分：只改路徑） |
| R17 | 2026-12-15 | Q17 — 票 A 拆兩張 | A1 組裝：7 個槽、`content/stack-default.md`、兩條路徑展開、測試用假 pack、專案自帶 pack、缺槽中性句、找不到 pack 的警告、`defaultStack`；A2 票檔欄位：`stack:` 進 `TICKET_FIELDS`、範本、格式文件、檢查器報找不到的 stack、組裝時票檔優先於 `defaultStack`；A2 依賴 A1，票 B 依賴 A2，三波 | R5（部分：票 A 拆成 A1、A2） |
| R18 | 2026-12-15 | Q18 — backlog | 延後項目只在 `docs/backlog.md` 記列、不寫票檔：architect 與 release-engineer 的 pack 化（reviewer-visual 不列）；aws pack；兩列 P3、皆依賴 A2 | R2（部分：reviewer-visual 不列入 backlog） |
| R19 | 2026-12-15 | Q19 — stack 名稱的限制 | stack 名稱只能是小寫字母、數字與 `-`，首字為字母或數字；不合規則視同找不到（7 槽中性句加一行警告）且不讀任何檔；票檔檢查器同樣報錯 | — |
| R20 | 2026-12-15 | Q20 — 專案自帶 pack 怎麼進 lane | `agc feature start` 在複製 `.current/.config.json` 的同一條件下（`.current/` 被 git 忽略），也把 primary 的 `.current/stack-*.md` 複製進 lane；放進 E595 | — |
| R21 | 2026-12-15 | Q21 — E596 的底稿怎麼送進來 | 第 3 波開工前，人類把 adopter 實際用過的 Apple 指引去除專案名與內部細節後 commit 為 `docs/drafts/stack-apple-source.md`；E596 寫明此路徑，檔案不存在不開工 | R15（部分：底稿交付方式） |
| R22 | 2026-12-15 | 重開 R10 — 實作前必讀的領域文件放哪 | 加 sr-engineer 的 `references` 槽，位於 step 4 的讀檔清單（`content/skill-sr-engineer.md:30`），由 pack 列出該 stack 實作前必讀的文件；其他角色是否加、預設與缺槽時的內容另題 | R10（部分：新增一槽） |
| R23 | 2026-12-15 | Q22 — `references` 的範圍與空值 | qa-engineer 與 code-reviewer 也各加 `references` 槽（共 10 槽）：qa-engineer 在 step 3 *Read first*（`content/skill-qa-engineer.md:33`），code-reviewer 在 step 3 *Read inputs*（`content/skill-code-reviewer.md:71`）；`default` pack 的 `references` 為空，pack 缺此槽時也為空、不放中性句（R6 對此槽例外） | R6（部分：`references` 例外）、R22（部分：補其他角色與空值） |

## 波次

| wave | ticket | depends on |
|---|---|---|
| 1 | E594 | — |
| 2 | E595 | E594 |
| 3 | E596 | E595 |

## 審票

- 2026-12-15，ticket-reviewer 子代理，兩輪：第 1 輪 4 項 blocking（2 項事實錯誤由 spec-workshop 修正：E594 補 e469、e478 兩測試，S2 改為按角色檢查；2 項交人類裁定為 R20、R21）與 8 項建議（已處理）；第 2 輪 1 項 blocking（E594 S7 測試資料 `../x` 不會跳出目錄、驗不到 R19，屬事實錯誤，spec-workshop 改為 `a/../../x`，E595 S5 一併改）與 4 項建議（已處理或不需改）。無留待人類的質疑。
- 2026-12-15，審票後人類重開 R10，新增 R22、R23（10 個槽，`references` 預設與缺槽皆為空）；E594 隨之更新（change 1、5，S2、S4、S6，新增 S10，allowed paths 加 `test/e426-ticket-scenarios-fixed.test.mjs`），E596 改為十槽。此變更交 ticket-reviewer 第 3 輪複核。
- 2026-12-15，ticket-reviewer 第 3 輪（僅複核差異）：close，0 項 blocking；3 項建議由 spec-workshop 寫入票面（E594 寫明 `references` token 的放法並補記 phase-0-5、e433 測試；E596 寫明 `references` 依底稿，底稿未列則留空）。
- 2026-12-15，核可後另一個 session 審閱，6 點：第 1 點（E594 S2 未檢查 `playwright`，E596 S2 卻檢查且改不到 sr-engineer SOP）成立，修正 E594 change 1 與 S2；第 5 點（整檔覆蓋 skill 時 pack 不生效）於 E594 change 4 補 `docs/config.md` 說明；第 2–4 點為時程與操作提醒、第 6 點（Python pack）不需改，未改票。

## 核可

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-15 | human | 核可裁定 R1–R23、票檔 E594、E595、E596 與波次表（第 1 波 E594、第 2 波 E595、第 3 波 E596）；backlog 新增 E594–E598 | 本 session（spec-workshop） |
| 2026-12-15 | human | 核可 E594 修正：change 1 寫明 `:23` 的 playwright 方法搬入 `render-self-check`、規則留 core；S2 加檢查 `playwright`；change 4 補整檔覆蓋不吃 pack 的說明 | 本 session（spec-workshop） |
