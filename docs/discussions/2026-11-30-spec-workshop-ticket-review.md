# 討論紀錄：spec-workshop 的查證規則與獨立審票

- 開始：2026-11-30，spec-workshop
- 來源：人類在本 session 提出的問題（spec-workshop 的 SOP 夠不夠嚴謹、要不要有人檢查切出來的票），以及 E478 lane 在第 2 波中途停票、要人類裁定的實例

## 現況（2026-11-30 查證）

- `content/skill-spec-workshop.md:18` 第 2 步只要求「第一個問題之前」查現況，並寫「這次查證保持簡短」；`:19` 第 3 步規定能查到的事實不問人。SOP 沒有要求題目裡的事實附出處，也沒有獨立審票這一步。
- 票的檢查現在有三道：`scripts/check-tickets.mjs`（只查格式）、`scripts/fanout.mjs waves`（波次表、相依、allowed paths 與 owned set）、動工後 qa-engineer / code-reviewer 的 scenario defect 回退。沒有一道在核准前、由寫票者以外的人檢查票的內容。
- E478 停票原因：`docs/discussions/2026-11-30-e478-e479.md:37` 寫 E478「不動 served 文字」，但 E478 的目的就是改 `tw_switch_role` 回傳的 SOP 文字。切票時只找了內容含 `<agc install>` 的測試，漏掉兩個逐位元組比對的測試：`test/skill-manifest.test.mjs:404-413`（t-e51）、`test/e392-subagent-templates.test.mjs:92`（AC3 parity）。兩者都是用原始管線重算預期值再比對 `switchRole` 輸出，檔案裡沒有那個字串。`test/` 下有 28 個檔案呼叫 `switchRole` 或 `tw_switch_role`。
- 整合者的清單 `specs/fanout-conductor-s9.md:25`（`origin/main`）也列出了呼叫 `switchRole(` 的 7 個測試檔，含 `skill-manifest` 與 `e392-subagent-templates`，但只核對「沒有斷言 SOP 含 `<agc install>`」就判定「預期不變紅」。切票與整合者兩層用的是同一種字串查法，所以同時漏掉。
- 依同一份清單（`:35-37`），第 2 波 e466 與第 3 波 e472 擁有 `tools/registry.ts`、`CLAUDE.md`、`README.md`、`docs/install.md`、`test/e178a-*`、`test/e423-*`、`test/context-budget.test.mjs` 與 compose goldens 之中的多項；本議題的票會動到這些檔案，排程不能和第 2、3 波重疊。
- 「測試影響以實跑為準；沒有 diff 時 grep 字面與 regex 兩種寫法」這條規則 2026-11-18 已議定，但只存在單機的 agent memory，沒有寫進 `content/skill-spec-workshop.md`。
- 改 `content/skill-spec-workshop.md` 會動到的釘子：
  - `test/e423-spec-workshop.test.mjs:174` 斷言 `## Steps` 底下剛好六個編號步驟；`:183` 釘住「This role is never dispatched as a subagent」一句；`:188-203` 釘住第 1 步與 Outputs 的多個字句。
  - `test/context-budget.test.mjs:505-520` 上限 1663 ~tok，註解記載 E428 實測 1663、零餘裕；任何增加的文字都要在同一張票裡重設上限（E445、E428 前例）。
  - `test/fixtures/` 底下沒有含 `Skill: spec-workshop` 的 golden。
- 第 2 波 E466 會新增 `conductor` 為第 14 個 prompt 與 `content/skill-conductor.md`（`docs/tickets/E466.md:16`；`origin/feat/e466-conductor` 的 `tools/registry.ts:1212`、`CLAUDE.md:7`、`:33` 已寫 14 / Fourteen，`test/e466-prompt.test.mjs:111`、`:124` 斷言 14 個 prompt）；同一分支的 `tw_switch_role` 列舉（`:586`、`:1056`）與 12 個範本不變。E481 排在第 2、3 波之後，所以 ticket-reviewer 會是第 15 個 prompt。本節其他數量（13 個 prompt、13 個 skill 檔）都是 2026-11-30 `main` 的數字。第 3 波各票新增的測試目前還沒有分支可查。
- 註冊新 prompt（以 2026-11-30 `main` 計）會動到：`test/e178a-integrator-role.test.mjs:164`、`test/e423-spec-workshop.test.mjs:57`（`PROMPT_REGISTRY.length` 為 13），以及 `test/e178a-integrator-role.test.mjs:209-210`（CLAUDE.md 兩句「13 / Thirteen」）。
- 再註冊一個 prompt 還會動到：`test/e178a-integrator-role.test.mjs:172`（斷言最後一個 prompt 是 `spec-workshop`）；文件裡的數量與清單：`CLAUDE.md:7`、`CLAUDE.md:33`、`CONTRIBUTING.md:138`、`docs/architecture.md:18`、`docs/install.md:349` 與 `:363` 附近的清單、`README.md:103` 附近的角色表。
- 現有 subagent 範本都靠 `tw_switch_role("<role>")` 取得 SOP（例：`templates/claude-code-agents/code-reviewer.md`、`reviewer-visual.md`）。`tw_switch_role` 的角色列舉在 `tools/registry.ts:586`，`test/e392-subagent-templates.test.mjs:117` 斷言列舉剛好 10 個值。依 `specs/fanout-conductor-s9.md`，第 2 波 e466 擁有 `tools/registry.ts`，E478 擁有 `tools/role.ts`。
- 測試影響實跑（2026-11-30，在 repo 的暫存複本上加入代表性修改後跑完整測試；修改前 5040 通過、0 失敗；另有 3 個負載逾時，單獨跑都通過，不列入）：
  - E480（step 2、step 4、short form 各加一句）會讓以下測試變紅：`test/context-budget.test.mjs:519`；`test/e428-tracker-mirror.test.mjs:183`（凍結檔案 sha，`:169`）；`test/e445-spec-workshop-questioning.test.mjs:172`、`:269`（改 short form 時）、`:222`（新句放在 step 4 最後一句之後時）；`test/e462-stale-comments-wording.test.mjs:708`（凍結 SOP，`:145`）。compose goldens 不含這份 SOP。
  - E481（新角色的 SOP、prompt、新增一個 prompt 註冊、兩份列舉、`ROLE_SKILL_MAP`、範本、step 5 加一句）加上文件數量修改，會讓以下測試變紅：`test/e178a-integrator-role.test.mjs:164`、`:172`、`:210-214`；`test/e423-spec-workshop.test.mjs:57`；`test/e392-subagent-templates.test.mjs:117-118`；`test/e453-served-text-v5.test.mjs:530`（列舉在 `:186`）；`test/skill-frontmatter.test.mjs:106`（13 個 skill 檔）；`test/subagent-templates.test.mjs:91`（`EXPECTED_ROLES`）；`test/e434-reviewer-visual.test.mjs:414`（12 個範本）；`test/e443b-served-text.test.mjs:113`、`:119`（CLAUDE.md 剛好 250 行與 prompts 列逐字）；另外和 E480 相同的 budget、e428、e462，以及 `test/e445-spec-workshop-questioning.test.mjs:249`（新句放在 step 5 最後一句之後時）。
  - 必須遵守的規則：`test/e436-stale-handoff-paths.test.mjs:21` 釘住 CLAUDE.md 行號；`test/e423-spec-workshop.test.mjs:138` 不准 `tools/role.ts` 出現 `spec-workshop`；`test/e178a-integrator-role.test.mjs:218` 要求 AGENTS.md 不寫數量。
- `templates/claude-code-agents/` 目前有 12 個 subagent 範本。更正（2026-11-30）：本行原寫「grep `test/` 沒找到釘住範本數量的測試」，是錯的；實跑查出 `test/subagent-templates.test.mjs:91` 與 `test/e434-reviewer-visual.test.mjs:414` 都釘住 12 個範本（grep 只找了數字寫法，沒找 `EXPECTED_ROLES` 清單與 `files.length`）。`test/e423-spec-workshop.test.mjs:146` 只斷言沒有 `spec-workshop.md` 範本。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-11-30 | 核准前是否加一道獨立審票 | 加。寫核准列之前，派一個乾淨 context 的審票者審票檔與討論紀錄，只交回問題清單、不核准；核准仍由人類。 | — |
| Q4 | 2026-11-30 | 題目裡的事實是否要附出處 | 要。每批問題送出前，題目、建議、範例裡的每個現況事實附 `檔案:行號` 或跑過的指令；沒出處的事實先查完才能寫進題目；裁定擴大範圍時，下一批之前針對新範圍重查。 | — |
| Q5 | 2026-11-30 | 測試影響的查法寫進 SOP | 寫進第 2 步。票會改到某個函式的輸出時，找出該函式在測試目錄裡的所有呼叫者，標出整段比對的（`equal` / `deepEqual` / golden / parity），全部列入 allowed paths；只 grep 被改的字串不算完成。有現成 diff 時實跑測試，以失敗清單為準。 | — |
| Q2 | 2026-11-30 | 審票者的形式 | 兩種都做：`templates/claude-code-agents/ticket-reviewer.md` subagent 範本（固定 opus），由 spec-workshop 在同一 session 自動派遣；另外註冊成 MCP prompt，讓人類之後可以自己呼叫。（人類修改了建議：建議原本只做範本、不註冊 prompt。） | — |
| Q3 | 2026-11-30 | 短式流程是否也審票 | 是。短式流程也做 Q5 的測試影響查證，也派審票者。 | — |
| Q6 | 2026-11-30 | 審票者的固定檢查清單 | 審票者只讀來源、討論紀錄、票檔與程式碼，不讀對話。固定檢查六項：(1) 紀錄裡每個現況事實的出處對得上；(2) 每條裁定落到某個情境，每個情境追得回來源或裁定；(3) 自己重做 Q5 測試影響查證並比對 allowed paths；(4) 同波次票的 allowed paths 重疊與相依遺漏；(5) `check-tickets.mjs` 通過；(6) 沒有內部網址或代號。交回的問題清單中，事實錯誤由 spec-workshop 直接改並告知人類；會改到裁定的，一律成為下一批問題。 | — |
| Q7 | 2026-11-30 | prompt 模式的隔離 | 以 prompt 呼叫審票者時，若該 session 已討論或寫過這批票，審票者停下並請人類另開新 session。 | — |
| Q8 | 2026-11-30 | 沒有 subagent 的 host | spec-workshop 請人類另開 session 呼叫審票 prompt；審票者不寫任何檔案，只印出問題清單，由人類貼回 workshop session。不論哪種方式，核准列之前在紀錄記一行「審票：日期、方式、幾項、怎麼處理」。 | — |
| Q9 | 2026-11-30 | 範本如何取得 SOP | 把 `ticket-reviewer` 加進 `tw_switch_role` 的角色列舉（`tools/registry.ts:586`），範本呼叫 `tw_switch_role("ticket-reviewer")` 取得 SOP，與其他範本相同。 | — |
| Q10 | 2026-11-30 | 排程 | 等 `specs/fanout-conductor-s9.md` 的第 2、3 波都完成後才做。 | — |
| Q11 | 2026-11-30 | 切票 | 兩張票、同一條 lane：E480 只做查證規則（Q4、Q5，寫進第 2、4 步與短式流程）；E481 做審票者（Q1–Q3、Q6–Q9），依賴 E480。 | — |
| Q12 | 2026-11-30 | 整合者的讀者測試表 | 這次不改、不開票；只在紀錄記一筆觀察（見 *觀察*）。 | — |
| Q13 | 2026-11-30 | 優先序 | E480、E481 都是 P2。 | — |
| Q14 | 2026-11-30 | 質疑到結案才過關 | 審票者以懷疑角度審，每張票都問「為什麼這樣開」（切法、路徑、驗證方式）。每項質疑由審票者本人確認以下列一種結案：改正（spec-workshop 改票或紀錄，審票者重查同意）；反駁（spec-workshop 附 `檔案:行號` 或指令輸出，審票者自己重查同意，論述不算）；人類裁定（質疑對象是人類的裁定時，spec-workshop 不辯護，轉成下一批問題；人類維持即結案，之後沒有新證據不得再提）。最多兩輪，比照憲法 §5 的 `fix_try` cap；兩輪後未結案的全部交人類裁定。審票者回 `close` 之後，spec-workshop 才請人類核准。 | Q6（交回清單後的處理方式） |
| Q15 | 2026-11-30 | 哪些質疑擋核准 | 只有三種擋：會讓 lane 中途停票、會讓 lane 做錯東西、會讓某個情境無法驗證。措辭、格式等列為建議，不擋核准、不占輪數。 | — |
| Q16 | 2026-11-30 | E481 是否設人工驗收情境 | 不設。E481 的情境全部以自動測試驗證（SOP 文字、註冊、列舉、文件數量）；「workshop 真的派審票者、審票者真的質疑」這類模型行為，以上線後第一次實際切票為驗收（見 *觀察*）。 | — |
| Q17 | 2026-11-30 | 票是對著尚未存在的樹切的 | 第 2、3 波合併後、E480 的 lane 開工前，spec-workshop 在當時的 `main` 上照 Q5 對 E480、E481 重跑測試影響。與 allowed paths 一致就直接開工；有差異就改票、派審票者再審一輪，人類核准修改並在核准表多一列。 | — |
| Q18 | 2026-11-30 | E481 S7 改寫絕對數字 | 是。S7 與 Context 改寫成 prompt 數 15（等於 `PROMPT_REGISTRY.length`）、範本數 13、skill 檔數 15，並點名 `CONTRIBUTING.md:92`、`:97`、`:138`、`CLAUDE.md:132`、`README.md:93`；不寫「比基底樹多一」。 | — |
| Q19 | 2026-11-30 | `CLAUDE.md:42` 的寫法 | 是。ticket-reviewer 不加進「prompt-only — not `tw_switch_role` roles」那句；另寫一句它經 `tw_switch_role` 載入、不是 `agent_id` 角色；`CLAUDE.md` 維持 250 行。 | — |
| Q20 | 2026-11-30 | 範本數再補兩行 | 是。`docs/architecture.md:232`、`README.md:136` 的範本數也改 13，加進 E481 S7（審票者第 1 輪建議 2）。 | Q18（範本數的行清單） |
| Q21 | 2026-11-30 | 產出要過下游工具 | 是。請人類核准之前，spec-workshop 跑過下游會跑的每個檢查工具並以結果為準：票檔跑 `check-tickets.mjs`，波次表跑 `fanout.mjs waves`（沒有清單時先寫試用清單）；加進 E480。審票者第 5 項擴大為兩個工具都通過；加進 E481。起因：波次表兩次被 `waves` 判格式錯（PR #221、#241），核准前都沒跑過。 | Q6（第 5 項） |
| Q22 | 2026-11-30 | 重開 Q12：整合者的讀者測試表 | 是。整合者 Stage 1 也照 Q5 的查法找出整段比對的測試並核對 allowed paths；另開一張票（E482），排在 E481 之後。起因：Q12 的條件「同類失誤再出現」已成立——2026-11-30 E474、E476 漏 `e466` 的 conductor SOP fixture（`0975e136`），E472–E474 漏 `e428` sha（`ff728afb`）。 | Q12 |
| Q23 | 2026-11-30 | E482 的 lane | 是。E482 與 E480、E481 同一條 lane，排在 E481 之後：三張票都要 re-pin `test/e428-tracker-mirror.test.mjs`，同一波只能由一條 lane 擁有。 | Q11（同一條 lane 的票組） |

## 觀察

- E481 的模型行為（workshop 派審票者、審票者質疑到結案）沒有自動測試；依 Q16，上線後第一次實際切票即為驗收，發現問題照 Q14 處理。
- 整合者的讀者測試表（`specs/fanout-conductor-s9.md:25`）與切票犯了同一類錯：只用字串查測試，沒找整段比對。Q12 原定這次不處理；同類失誤已再出現（E474、E476、E472–E474 停票），Q22 取代 Q12，另開 E482。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E480 | — |
| 1 | E481 | E480 |
| 1 | E482 | E481 |

- E480：依 Q10 等 `specs/fanout-conductor-s9.md` 第 2、3 波（E466、E472、E473、E474、E476、E478、E479）全部完成，已於 2026-11-30 合併（PR #234），所以本表不列；票檔的 `depends on` 照舊記錄這些票。
- E481：依 Q11 與 E480 同一條 lane，E480 先做。
- E482：依 Q22 排在 E481 之後；三張票都要 re-pin `test/e428-tracker-mirror.test.mjs`，同一波只能由一條 lane 擁有，所以同一條 lane（Q23）。

開工前：依 Q17，在第 2、3 波合併後的 `main` 上重跑測試影響，再交給整合者。

## Q17 重跑（2026-11-30，`origin/main` `b17da215`）

- 做法：`git archive origin/main` 的暫存複本，依序加入代表性修改，各跑一次完整 `npm test`（`pretest` 會 build）。
- 結果：baseline 5069 通過、0 失敗、11 略過；加 E480 後 7 項失敗（`context-budget:505`、`e428:253`、`:557`、`e445:167`、`:216`、`:256`、`e462:700`）；再加 E481 後 16 項失敗（另加 `e178a:163`、`:210`、`e392:113`、`e423:55`、`e434:389`、`e453:514`、`e466-prompt:107`、`skill-frontmatter:97`、`subagent-templates:89`）；再改 `CLAUDE.md:132`、`CONTRIBUTING.md:92`、`:97` 後失敗清單不變。全部失敗檔都在兩張票的 allowed paths 內，測試影響一致。
- 審票者另行實跑：改 `CLAUDE.md:120` 的 prompts 列會讓 `test/e443b-served-text.test.mjs:121`（A2-25）變紅，該檔已在 E481 allowed paths。
- 內容差異（不在測試影響內）：`CONTRIBUTING.md:138` 在 `main` 寫 13 prompts（實際 14，`test/e466-prompt.test.mjs:111`），E481 S7「多一」寫法會寫錯；範本數（`CLAUDE.md:132`、`CONTRIBUTING.md:97`；Q20 另補 `docs/architecture.md:232`、`README.md:136`）與 skill 檔數（`README.md:93`、`CONTRIBUTING.md:92`）沒有任何測試釘住，也不在 S7；`CLAUDE.md:42` 的 prompt-only 句。依 Q18、Q19 改票；E481 S7 驗證方式由 `command npm test` 改為自動測試（依 Q16；現有測試抓不到這些數字）；E480 Context 刪掉 e445 re-pin 的不成立條件（`e445:256` 在改 short form 時必紅）。

## 審票

- 審票：2026-11-30，subagent（乾淨 context，opus），兩輪。第 1 輪 1 項擋核准、0 項質疑裁定、4 項建議：擋核准的是 E481 照今天的 `main` 數 prompt，但第 2 波 E466 會先加入 `conductor`，已改正（改成相對寫法，allowed paths 加 `test/e466-*`、`test/e478-*`），並由人類新增裁定 Q17；4 項建議全部改正（引用行號、補 E466 事實、S4 加「絕不核准」、backlog 索引列）。第 2 輪 5 項全部由審票者確認結案，另 1 項建議（紀錄裡兩處「第 14 個」）已改正；結果 `close`。
- 審票（Q17 改票）：2026-11-30，subagent（乾淨 context，opus），兩輪。第 1 輪 0 項擋核准、5 項建議（審票者另以完整 `npm test` 實跑，與本紀錄 *Q17 重跑* 的 16 項一致，並實跑 `e443b:121`）：E481 Context「多一」殘句、`e443b` 行號、S7 補行號三項已改正；範本數另兩行（`docs/architecture.md:232`、`README.md:136`）轉成問題 Q20，人類裁定是；核准列與審票行留待本輪後。第 2 輪 5 項全部由審票者確認結案，另 1 項建議（*Q17 重跑* 補註 Q20）已改正；結果 `close`。
- 審票（Q21–Q23、E482）：2026-11-30，subagent（乾淨 context，opus），兩輪。第 1 輪 0 項擋核准、5 項建議（審票者以完整 `npm test` 實跑三張票的代表性修改並分離環境性失敗，測試影響與 allowed paths 一致；`check-tickets` 與以試用清單跑的 `fanout.mjs waves` 都 exit 0）：E480 Context「同一紀錄兩次」改為兩份紀錄各一次、E480 Out of scope 與 *觀察* 改引 Q22／E482、backlog 兩列補 Q21、E481 S4 波次表檢查限「有波次表時」、E480 S5 補「試用清單不 commit」，全部改正。第 2 輪 6 項全部由審票者確認結案；結果 `close`。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-11-30 | human | 核准 Q1–Q17 裁定、票檔 `docs/tickets/E480.md`、`docs/tickets/E481.md`、波次表（E480 依賴 conductor-s9 第 2、3 波；E481 依賴 E480，同一條 lane）、開工前依 Q17 重跑測試影響、backlog 兩列索引；審票結果 `close`（見 *審票*） | 本 session 對話 |
| 2026-11-30 | human | 核准 Q17 重跑結果（測試影響與 allowed paths 一致）與因此改票：裁定 Q18–Q20（人類確認為自己的裁定）；E481 Context（第 15 個 prompt、Q18、Q19 兩條限制）與 S7（prompt 15、範本 13、skill 檔 15，點名各行；驗證改為自動測試，依 Q16）；E480 Context 刪去 e445 re-pin 的不成立條件；審票結果 `close`（見 *審票*） | 本 session 對話 |
| 2026-11-30 | human | 波次表 depends on 欄改為只寫本表票號（E480 `—`、E481 `E480`），備註與已合併的 conductor-s9 相依移到表下，裁定不變；修正後 `fanout.mjs waves specs/fanout-e480.md <本紀錄>` exit 0 | 本 session 對話 |
| 2026-11-30 | human | 核准裁定 Q21–Q23（人類確認為自己的裁定；Q22 取代 Q12）；E480 新增 S5 與 Context／Out of scope 修改；E481 S4 第 5 項；新票 `docs/tickets/E482.md`；波次表加 E482（依賴 E481，與 E480、E481 同一條 lane）；backlog E480、E481 補 Q21、新增 E482 列；審票結果 `close`（見 *審票*） | 本 session 對話 |
