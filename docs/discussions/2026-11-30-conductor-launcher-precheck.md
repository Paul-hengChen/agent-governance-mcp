# 2026-11-30 conductor 啟動前提、launcher 降級、寫死 origin/main、allowed paths 漏列測試

- 來源：一個採用 agc 的 repo（以下稱「採用者 repo」）2026-11-30 第一次用 conductor 跑一個波次（兩條 lane）的實際紀錄，以及之後在 spec-workshop 的檢討。
- 採用者 repo 的特徵：remote 是 Azure DevOps（`gh` 不能用）；主幹是 `dev`，remote 上沒有 `main`；`.current/.config.json` 設 `artifacts: local`、`knowledge: local`；每張票各開一個 PR，用 squash merge。
- 狀態：**已核准**（2026-12-02）。12 張新票 E487–E498，修改 E485（R5，派工前再依 R32 補一條 allowed path）；Q3b（R17）不開票；沒有 remote 的完整支援延後（R8）。採用者 repo 的預設分支是否為 `dev` 尚未確認（不影響規則，只影響 E490、E492 實測的設定）。

## 事件經過

| 時間 | 事件 |
|---|---|
| 07:35 | conductor 用 `fan-out <討論紀錄>` 開了 integrator。採用者 repo 的 `.current/.config.json` 這時還沒有 `cutApprovalAutoTier`。 |
| 07:38 | integrator 問人類「Lane 模式」，把「手動開 session」放在第一個並標成推薦，理由是「不用改設定」。題目寫「缺 key 時 batch 模式的 cut 一定會停票」，實際上缺 key 時 launcher 會整個拒絕。 |
| 07:40 | 另一個 spec-workshop session 也建議手動，理由是「Azure DevOps／沒有 `gh`，條件比較多」。這個理由沒有查證。人類選了手動。 |
| 之後 | integrator 把兩條 lane 的 `approval` 欄填成 `human`，用 `fanout.mjs render` 產出 prompt 要人類轉貼。conductor 用來省掉人工轉貼的設計，在這裡沒有發揮作用。 |
| 人類追問 | 人類問「不是應該跑腳本開 terminal 嗎」，integrator 這時才說 launcher 會拒絕，原因有兩個：缺 `cutApprovalAutoTier.manifest`，而且 approval 欄是 `human`。人類授權加上設定後，改用 launcher。 |
| lane 執行中 | 下拉選單標題那張票在 PM cut 停票。採用者 repo 有一支既有測試，用 `readFileSync` 從磁碟讀樣式表的原始文字，鎖住票要改的字級和 padding。這支測試不在票的 allowed paths 裡，lane 只能停下來，請人類把它加進去。 |
| 18:47 | 第 1 波結束（採用者 repo 用的 agc 已含 PR #234）。integrator 回報 wave-done，`conductor.mjs wave-done` 在 `git fetch origin main` 這一步就拒絕（remote 上沒有 `main`），integrator 視窗沒關，conductor 請人類裁定。conductor 自己查到的事實其實都成立：兩個 PR 都已合併進主幹、`fanout.mjs handoff --check` exit 0、manifest 只有 1 波。 |

## 現況查證（2026-12-01 重查，agc `main` @ `4f1e7e77`）

下表是 2026-12-01 在 `4f1e7e77` 上重跑的結果。和 `cd502576` 那次相比，`tools/conductor.ts` 的行號沒變；`startRefFor` 移到 `tools/lane-launch.ts:381-384`；E480、E481、E482 已完成；新增 E485、E486 兩張未開工的票。

| 項目 | 查證結果 | 依據 |
|---|---|---|
| launcher 缺 tier 就整個拒絕 | 不變 | `tools/lane-launch.ts:266` |
| launcher 的 host 拒絕條件 | 不變 | `tools/lane-launch.ts:800`（`hostRefusals`），`:634` 呼叫 |
| conductor 不檢查這些條件 | 不變 | `grep -c cutApprovalAutoTier tools/conductor.ts content/skill-conductor.md` 兩個都是 0 |
| integrator SOP 允許直接降級 | 不變，句子仍在段尾 | `content/skill-integrator.md:107`「A wave it refuses stays hand-started」 |
| 寫死 `origin/main` | 不變：`MAIN_REF`、fetch、open 時檢查 manifest、報告的 manifest、config | `tools/conductor.ts:173`、`:177-178`、`:302-312`、`:385-389`、`:193-194`、`:401-405` |
| wave-done 的 handoff 檢查讀工作目錄 | `handoff --check` 讀的是 primary 工作目錄裡的 manifest，不是 `origin/main` 上的 | `tools/conductor.ts:423`、`:430` |
| wave-done 依賴 `gh` | 不變：`gh pr view` 失敗時記成 `unknown`，回覆 integrator 叫它修 | `tools/conductor.ts:563`、`:429` |
| 沒有讓人類確認事實的指令 | `conductor.mjs` 只有 `state`、`open`、`close`、`wake`、`wave-done`、`check` | `scripts/conductor.mjs:4` |
| 報告只能寫一個 PR | 不變 | `tools/conductor.ts:211`（`FIRST_ITEM_RE`）、`:215`；`content/skill-integrator.md:107` |
| launcher 第 2 波起點寫死 `main` | 最低波次用 manifest 的 `base:`，之後一律 `main` | `tools/lane-launch.ts:381-384` |
| launcher 從 primary 工作目錄讀 finish record | 不看 `origin/main` | `tools/lane-launch.ts:320-325`（`hasFinishRecord`） |
| `docs/config.md` 和程式碼不一致 | 文件說 conductor 從 primary checkout 讀 `waveDoneAt`；程式碼從 `origin/main` 讀 | `docs/config.md:292`；`tools/conductor.ts:193-194` |
| integrator SOP 處處假設有 remote | lane 驗證要 push lane 分支再看 CI；整合分支要 push 再看 CI；Stage 6 開 PR、等合併、pull；Mid-wave base fix 用 `origin/<target>`；CI fallback 只在「`gh` 不能用或 Actions 掛了」時觸發 | `content/skill-integrator.md:131-135`、`:159`、`:165`、`:190`、`:210-213` |
| 憲法 §6：受保護的預設分支只能經 PR 合併 | 「A protected default branch moves only by pull request merge — no role pushes it.」integrator 的授權清單沒有「在本機把整合分支合進目標分支」 | `content/const-15-core-tail.md:14`；`content/skill-integrator.md:231` |
| 有 remote、但不是 GitHub 時的 lane 驗證 | CI fallback 的觸發條件是「`gh` 不能用或 Actions 掛了」，所以在 Azure DevOps repo 會自動改跑本機 full suite，每條 lane 記一列 Decisions；流程走得下去 | `content/skill-integrator.md:165` |
| `az` 的 PR 指令 | `az repos pr create` 有 `--auto-complete`、`--source-branch`、`--target-branch`、`--squash`、`--delete-source-branch`；`az repos pr list --status` 的值是 `abandoned`、`active`、`all`、`completed` | `az repos pr create --help`、`az repos pr list --help`（`azure-devops` 擴充 1.0.3） |
| integrator 的 `gh` 授權在憲法裡 | §6 的 Integrator-only grant 列 `gh pr create`、`gh pr merge --auto --merge`；R12 要加的 `az` 指令得改憲法，`test/context-budget.test.mjs` 有多個沒有餘裕的上限（例如 `:206`、`:612`、`:977`）會跟著動 | `content/const-15-core-tail.md:15`；`test/context-budget.test.mjs:201-206`、`:610-648`、`:977-988` |
| `agc init` 不互動 | 只認 `--artifacts`、`--adapter`、`--knowledge` 三個旗標 | `bin/agc-init.mjs:396-400` |
| agc 不判斷平台 | 沒有任何地方讀 remote URL | `grep -rn -e "remote get-url" -e "github\.com" -e "dev\.azure" tools bin scripts`（沒有結果） |
| launcher 不碰 remote | 不呼叫 `gh`、不 fetch、不讀 `origin/` | `grep -n '"gh"\|origin/\|"fetch"' tools/lane-launch.ts`（沒有結果） |
| 新增 config key 的先例 | 可省略的 key 不升 config `schema_version` | `docs/config.md:286`；`tools/config.ts:368`、`:375`、`:387` |
| manifest 解析器忽略不認得的 header 行 | header 只認 title、`base:`、mailbox，其他行不報錯 | `tools/fanout-manifest.ts:633-656` |
| 從 primary 工作目錄讀 config 的先例 | `knowledge` 這個 key 由 `agc init`、`agc feature *`、`check --cut` 從 primary checkout 的 config 直接讀 | `docs/config.md:231` |
| agc 沒有主幹名稱設定 | `docs/config.md`、`tools/config.ts` 都沒有 trunk 類的 key；`fanout.mjs check`、`handoff` 用 manifest 的 `目標分支`，沒有時用 `main`；`lane-status` 預設 `main` | `grep -n "trunk\|mainBranch\|defaultBranch\|主幹" docs/config.md tools/config.ts`（沒有結果）；`tools/fanout-manifest.ts:2039`、`:2870-2871`、`:2071`；`tools/fanout-handoff.ts:247`；`tools/lane-status.ts:537` |
| integrator SOP Stage 6 也寫死 `main` 和 `gh` | `pull --ff-only` 在 `main`、`gh pr create --base main`、`gh pr merge --auto`、等合併用 `gh pr view`；§6 的授權清單也列 `gh` | `content/skill-integrator.md:181`、`:211-213`、`:231` |
| E472 的等待沒有上限 | 「wait until the pull request's checks have started」沒有時間上限，沒有任何 check 的 repo 等不到 | `content/skill-integrator.md:211` |
| E476 | `status: done`，隨 PR #234 合併，未發版 | `docs/tickets/E476.md:8` |
| E480、E481、E482 | 都是 `status: done`，隨 PR #246 合併，未發版 | `docs/tickets/E480.md:8`、`E481.md:8`、`E482.md:8` |
| #235 | OPEN，沒有票 | `gh issue view 235` |
| #239 | CLOSED，由 E482 修好 | `gh issue view 239`；`content/skill-integrator.md:89` |
| E485 和 Q4 重疊 | E485（not started，PR #247）在 wave-done 後新增兩處從 `origin/main` 讀取：manifest 的結案狀態、lane 的 finish record。S4 寫「Only origin/main counts」。allowed paths 含 `test/e476-origin-main-reads.test.mjs`。它的 finish record 讀法和 launcher 不同（launcher 讀工作目錄） | `docs/tickets/E485.md` Context、S4、frontmatter |
| E486 和 Q2 同檔 | E486（not started，PR #248）只改 `content/skill-integrator.md`（Mid-wave base fix 第一行、Stage 6 step 1），並重新釘住 `test/e428-tracker-mirror.test.mjs` 的整檔 sha256 | `docs/tickets/E486.md` |

### 問題 6 是否已被涵蓋（恢復時先做 2）

沒有。三份 SOP 實作後的文字都只標出「比對整個輸出」的測試：

- spec-workshop：只在「改了函式的回傳或 serve 的輸出」時觸發，標出 equality、deep equality、golden、parity。改樣式表這類檔案不會觸發。（`content/skill-spec-workshop.md:18`）
- integrator：會找「讀這個檔，或呼叫輸出它的函式」的測試，但只標出 equality、deep equality、golden、parity、frozen hash，也只檢查被標出的測試有沒有在 allowed paths 裡。用 regex 比對部分值的測試不會被標出。（`content/skill-integrator.md:89`）
- ticket-reviewer：重跑 spec-workshop 的檢查，範圍相同。（`content/skill-ticket-reviewer.md:20`）

採用者 repo 那支測試（讀樣式表原始文字、用 regex 鎖住字級和 padding）在三份 SOP 下都不會被列進 allowed paths。E480、E482 已經實作，所以 Q5 照原建議改成另開一張票，不撤掉。

## 現況查證（agc `main` @ `cd502576`，第 3 波合併後重查；2026-12-01 已被上表取代，保留作歷史）

| 項目 | 查證結果 | 依據 |
|---|---|---|
| launcher 缺 tier 就整個拒絕 | `cutApprovalAutoTier.manifest !== true` 時列為拒絕原因，一條 lane 都不開 | `tools/lane-launch.ts:266` |
| launcher 的 host 拒絕條件 | 檢查 iTerm2、trust 設定、`autoContinueAtUsageLimit`、`fallbackModel` | `tools/lane-launch.ts:800`（`hostRefusals`） |
| conductor 開 integrator 前不檢查這些條件 | `tools/conductor.ts` 沒有出現 `cutApprovalAutoTier`；`content/skill-conductor.md` 也沒提到 | `grep cutApprovalAutoTier tools/conductor.ts content/skill-conductor.md`（沒有結果） |
| open 的時候還沒有 manifest | 第一波 conductor 只拿到討論紀錄，manifest 由 integrator 在 Stage 1 才寫出來，所以只能先檢查 config 和 host 兩類條件 | `content/skill-conductor.md` Start 段；採用者 repo 的 `agc-conductor.json` 當時 `manifest: null` |
| `agc init` 不會設 tier | 這是刻意的 opt-in 設計 | `docs/config.md:5`、`docs/arming.md:49` |
| integrator SOP 允許直接降級 | 「A wave it refuses stays hand-started: render and hand out the prompts as above.」沒有區分可修的設定缺漏和結構性的限制，也沒有區分是不是在 conductor 底下 | `content/skill-integrator.md:107` 段尾 |
| wave-done 依賴 `gh` | `prState` 跑 `gh pr view`；失敗時狀態記成 `unknown`，算成「事實未滿足」並回覆 integrator，integrator 會一直開著 | `tools/conductor.ts:563`、`tools/conductor.ts:429` |
| wave-done 報告只能寫一個 PR | 報告第一項的格式是 `pull request #<number>`，跟「每張票一個 PR」對不上 | `content/skill-integrator.md:107`、`tools/conductor.ts:64`、`tools/conductor.ts:215`（`parseWaveDoneFirstItem`） |
| PR 沒有 checks 時 wave 永遠在等 | 第 3 波 integrator 提出的同類問題：`waveDoneAt: merged` 下，PR 的 checks 一直沒開始，沒有時間上限，也沒有交給人類的出口 | GitHub issue #235（來源：`specs/fanout-conductor-s9.md` 的待人類決定清單，PR #234） |
| E472 不涵蓋沒有 `gh` 的 repo | E472 只處理 GitHub 上 `gh pr merge --auto` 的 clean-status 拒絕，以及 `pr-open` 時改由人類合併 | `docs/tickets/E472.md` |
| E476 讓這類採用者 repo 的 conductor 不能用 | 已上線的程式碼：(a) `open`（帶 manifest，第 2 波起）和**每一次** `wave-done` 都先跑 `git fetch -q origin main`，失敗就拒絕。remote 上沒有 `main` 的 repo，連第 1 波的 wave-done 都過不了。(b) manifest 不在 `origin/main` 上時，`open` 拒絕；wave-done 報告裡的 manifest 也會被當成不存在。(c) config 不在 `origin/main` 上時，`waveDoneAt` 一律回到預設值 `merged`，忽略本機 config。採用者 repo 的 manifest 不 commit（`knowledge: local`），`.current/` 也不 commit（`artifacts: local`），remote 上也沒有 `main` | `tools/conductor.ts:173`（`MAIN_REF = "origin/main"`）、`:177-178`（fetch）、`:302-312`（open）、`:385-389`（報告的 manifest）、`:193`（config）、`:401-405`（wave-done）；`content/skill-conductor.md:10`；採用者 repo 的 `git ls-files .current specs` 為空，`git ls-remote --heads origin main` 沒有結果 |
| (a) 已實際發生 | 採用者 repo 第 1 波的 wave-done 停在 fetch。就算 fetch 過了，接著 (b) 會讓報告的 manifest 被判成不存在，`gh` 不能用也會讓 PR 狀態記成 `unknown`：三層都要修，conductor 在這類 repo 才能用 | 事件經過 18:47 列；`tools/conductor.ts:401-405`、`:385-389`、`:563`、`:429` |
| 沒有票涵蓋這個問題 | 未完成的票裡，只有 E465 提到 `knowledge local`，但它講的是 launcher 的依賴規則，不是 conductor 讀檔；E480–E482 不碰 conductor；GitHub issue #235–#239 也不涵蓋 | `grep -lE "origin/main\|主幹\|trunk\|Azure\|knowledge.*local" docs/tickets/*.md`，再排除 `status: done` |
| agc 沒有「主幹名稱」設定 | 既有作法是：manifest 在 `### 核對 primary` 記 `目標分支`，`fanout-manifest.ts` 和 `fanout-handoff.ts` 拿它當預設值，沒有時用 `main`；launcher 第 2 波以後的起點也寫死 `main` | `tools/fanout-manifest.ts:2021-2045`、`tools/fanout-handoff.ts:247-267`、`tools/lane-launch.ts:380-383` |
| E476 當初沒問過人類 | 「不另提問、直接寫情境的票：E473、E475、E476」 | `docs/discussions/2026-11-30-conductor-s9-findings.md:39` |
| E476 已合併進 `main` | 第 3 波 PR #234（E472、E473、E474、E476、E479）2026-11-30 09:03（UTC）合併；票檔 `status: done`，backlog 標 DONE、尚未發版（會隨 v5.x 發出） | `gh pr view 234`；`docs/tickets/E476.md:8`；`docs/backlog.md:601` |
| #239 與 E482 | 第 3 波兩次停票都是因為 integrator Stage 1 漏抓整檔比對的測試（SOP 的 hash、fixture），integrator 開了 #239。之後切出的 E482 讓 integrator Stage 1 找出「讀這個檔，或呼叫輸出它的函式」的測試，標出整檔比對的那些。E482 和 E480、E481 同一條 lane（e480），還沒開工 | GitHub issue #239；`docs/tickets/E482.md` S1；`specs/fanout-e480.md:22` |
| E480 S2 只涵蓋函式輸出 | 觸發條件是「改了函式的回傳或 serve 的輸出」；改樣式表不會觸發，用 `readFileSync` 讀原始文字的測試不在範圍內 | `docs/tickets/E480.md` S2 |
| E481 的審票者沿用 E480 的定義 | 審票者重跑的是「spec-workshop SOP 定義的測試影響檢查」，E480 沒涵蓋的類型它也不會查；它會不會真的質疑，要等上線後第一次實際切票才知道 | `docs/tickets/E481.md` S4、Context（Q16） |
| E480 的 lane 不受 E476 影響 | agc repo 的 remote 有 `main`，`specs/fanout-e480.md` 和 `.current/.config.json`（`artifacts: repo`）都已 commit，`fanout-e480` 只有一個波次 | `git ls-remote --heads origin main`；`git ls-files .current/.config.json specs/fanout-e480.md` |

## 測試影響初查（2026-12-01，切票前會依裁定再核一次）

用呼叫者、原始檔讀取和整檔比對三條路找，不只 grep 字串。

| 改動 | 會紅的測試 | 種類 |
|---|---|---|
| conductor 拒絕訊息改字（fetch、not on origin/main） | `test/e476-origin-main-reads.test.mjs:37-38` 定義的字串，`:134`、`:144`、`:160`、`:171` deepEqual 整個 stderr 陣列；`:167` 用字面 argv 跑 `git fetch -q origin main` 產生預期值 | 整段比對 |
| conductor 回覆字串（`factPr`、`replyUnmet`） | 測試 harness 自己複製一份字串（`test/fixtures/e466/harness.mjs:35-49`）；`test/e466-wave-done.test.mjs:57-58`、`:68`、`:133`，`e476:220`、`:227` 用相等比對 | 整段比對 |
| `prState` 失敗的新路徑 | 目前沒有測試讓 `prState` 回 `ok:false` | 無覆蓋 |
| `startRefFor` 預設仍為 `main` | `test/e443b-scheduling.test.mjs:138`、`:140`、`:179`、`:201`、`:203`；`test/e465-dependency.test.mjs:65`、`:80`、`:93`、`:117`、`:131`、`:140`、`:175` 斷言字面 `"main"`，預設不變就不會紅 | 部分值 |
| `loadConfig` 若替新 key 注入預設值 | `test/config-cache.test.mjs:141`、`:147`；`test/config-versioning.test.mjs:84`、`:96` deepEqual `{}` | 整段比對（不注入預設值就不受影響） |
| `content/skill-conductor.md:10` | `test/e466-prompt.test.mjs:160` 整檔等於 `test/fixtures/e466/skill-conductor.expected.md`；`e476:184` 第 10 行逐字（`:40-43`）、`:185`、`:197-198`；行數 41（`e476:45`、`:183`，`e474:58`、`:201`） | 整檔、逐行 |
| `docs/config.md` 新增 key 段落 | 插入位置受 `e443b-config-ancestry:122-135`、`e465-config:148-166`、`e292-config-sister-repos:113-124`、`e447-served-text:132-142` 限制；安全位置是 waveDoneAt 段結尾的 `---`（`docs/config.md:288`）之後 | 部分值（位置） |
| Q5：`content/skill-spec-workshop.md` step 2 | `test/e462-stale-comments-wording.test.mjs:702-712` 逐行比對 `FROZEN_SW_SOP`（step 2 在 `:168`）；`test/e428-tracker-mirror.test.mjs:171`、`:190-194` 整檔 sha256；`test/context-budget.test.mjs:505-521` 上限 2122，沒有餘裕；`test/e480-spec-workshop-sourcing.test.mjs:130` 要求 step 2 以 S2 的三句結尾 | 整檔、逐行、預算 |
| Q5：`content/skill-integrator.md:89` | `test/e482-integrator-test-impact.test.mjs:104`、`:112` 逐字比對 `STEP1_LINE`（`:35-47`）；`e428:184` 整檔 sha256；行數 269 多處釘住 | 整檔、逐行 |
| Q5：`content/skill-ticket-reviewer.md` step 3 | `test/e481-ticket-reviewer.test.mjs:416` 整檔等於 `SOP_COPY`（step 3 在 `:94`）；`:425` deepEqual `S4.checks`（`:141`） | 整檔 |
| 掃描全部 `content/**` 的文字檢查 | `e453-served-text-v5:49`、`:478`，`e385:79`，`render-structure:250`，`e178a:450-469`，`e476:186-187`，`e481:432`：新文字不可含裸票號、只存在本 repo 的路徑、`Task` 字樣或反引號包住的 gate code | 部分值 |

### 第 2 輪（2026-12-01，切票用）

| 票 | 會紅的測試 | 種類 |
|---|---|---|
| manifest `target:`（E487） | 不會：沒有測試 deepEqual 整個解析結果，fixture 都沒有 `target:` 行。`fanout.mjs check` 預設 base 的訊息若改字，`test/e390-check-recorded-base.test.mjs:44`、`:163`、`:172` 整段比對 stderr；`handoff` 的預設若移進 `collectFacts`，`test/e386-handoff-recorded-target.test.mjs:213-222`（generate 不讀 recorded target）會紅 | 整段比對（改字才紅） |
| 同波相依（E495） | `test/fixtures/e443a/manifest-compare.md:13`（lb 相依 la，同在第 1 波）讓 `test/e443a-wave-compare.test.mjs` 多數測試紅；`test/fixtures/e443a/manifest-waves.md:15`（ld 相依 lc，同在第 2 波）讓 `test/e443a-wave-columns.test.mjs:123-127`、`:141`、`:160-163`、`:196-199` 紅；`test/e443b-scheduling.test.mjs:357-372`（A2-22）斷言同波相依是合法格式 | 整段比對、依裁定改 |
| `prHost`（E489） | 只要 `loadConfig` 不替它補預設值、`agc init` 沒帶旗標時不寫它，就不紅（`e31-config-nonfatal`、`config-versioning`、`config-cache`、`token-budget-config`、`e5-intake-tiering`、`e465-config` 都 deepEqual `{}`）；`test/e447-init-knowledge.test.mjs:252` 逐字比對 usage 的 `init [...]` 那一行（含換行），加 `--pr-host` 要改 | 整段比對 |
| `content/skill-integrator.md` 任何修改 | `test/e428-tracker-mirror.test.mjs:183`、`:193` 整檔 sha256；行數 269（`e472:37`、`e466-integrator-sop:32`、`e482:53`、`e473:51`、`e474:57`、`e430:155`、`e410:87`）；`e410:61-69` 行號 | 整檔 |
| `:94` | `test/e443a-integrator-sop.test.mjs:21-22`、`:61`、`:63`、`:78`；`test/e292-integrator-sop.test.mjs:98-99` | 部分值，比對的正是要改的字 |
| `:107` 段尾 | `test/e443b-served-text.test.mjs:29`、`:63-64`；`test/e466-integrator-sop.test.mjs:30`、`:53`；`test/fixtures/e466/integrator-relaunch.expected.md`（`e466-integrator-sop:48-68`） | 部分值、fixture 整段 |
| Stage 6（`:181`、`:211-213`、`:231`） | `test/e472-integrator-merge.test.mjs:35`、`:74`、`:94`、`:118-120` 整行比對 step 3；`e297:35-37`、`:135`；`e295:103`；`e296:173-179`、`e226:96-103` 用「5. `git switch main`」切段；`e336:38`（`pull --ff-only` 恰好 4 處）、`:71`；`e416:46-48`；`e286:105-110`；`e428:407` 釘住 Stage 6 標題 | 整行、部分值 |
| 憲法 `content/const-15-core-tail.md:15` | `test/e178a-integrator-role.test.mjs:243-271` 逐字比對授權句；`test/fixtures/compose-golden/` 的 11 個 golden 整檔比對（`test/compose-equivalence.test.mjs:91`、`:127`、`:132`、`:142`）；`test/context-budget.test.mjs:207`、`:614`、`:653`、`:990` 四個上限都沒有餘裕 | 整檔、預算 |
| `content/skill-conductor.md` | 除了已知的 `e466-prompt:160` 整檔 fixture、行數 41、`e476:184` 第 10 行，還有 `e474:203`（Loop step 2 結尾）、`e466-prompt:174`（Start step 1）、`:176`（Loop step 3 開下一波那句） | 整檔、部分值 |

Q5 和 E486 都會重新釘住 `test/e428-tracker-mirror.test.mjs` 對 `content/skill-integrator.md` 的整檔 sha256；Q2 也會。三張票不能同一波平行跑。

## 問題

1. **conductor 不檢查 launcher 前提。** 新的採用者 repo 第一次用 conductor，因為 `agc init` 預設不設 tier，一定會走到 launcher 被拒絕，而且要到派工時才會發現。
2. **integrator 在 conductor 底下會自行降級成手動。** SOP 把「被拒絕就手動」寫成正常的退路，integrator 因此推薦手動，人類收到一份要自己轉貼的 prompt。
3. **推薦沒有先查證。** integrator 和 spec-workshop 都在沒查 launcher 條件的情況下推薦手動，違反憲法 §7「Verify before asserting」。這屬於模型行為，問題 1、2 修好之後，同樣的錯誤推薦就不會再出現。
4. **wave-done 在沒有 `gh` 的 repo 會一直來回。** 每張票一個 PR 的作法，也和報告格式對不上。#235（PR 沒有 checks）是同一類問題：等不到的事實沒有交給人類的出口。
5. **E476 已上線（PR #234），conductor 在 `knowledge: local`／`artifacts: local`、主幹不是 `main` 的 repo 不能用。** remote 上沒有 `main` 時，連只有一個波次的 fan-out 也會卡在 wave-done，採用者 repo 的第 1 波已經實際碰到（事件經過 18:47 列）。
6. **allowed paths 漏列讀原始檔文字的測試。** E480 改善了 spec-workshop 這一側「函式輸出被整段比對」的情況，但沒涵蓋讀原始檔文字的測試。E482（integrator 這一側）會找「讀這個檔」的測試，但只標出整檔比對的那些。採用者 repo 那支測試是用 regex 比對其中幾個值，不算整檔比對。同一個教訓過去只記在 agc repo 自己的 memory 裡，在其他 repo 開的 session 看不到。

## 和 E480–E482 的重疊

| 問題 | E480 | E481 | E482 | 重疊程度 |
|---|---|---|---|---|
| 1. conductor 不檢查 launcher 前提 | — | — | — | 無 |
| 2. integrator 在 conductor 底下自行降級 | — | — | — | 無；但 E481、E482 也改 `content/skill-integrator.md`，Q2 的修法要等 e480 lane 合併後再動，避免兩邊搶同一個檔 |
| 3. 推薦沒有先查證 | S1：spec-workshop 問題裡的每個事實都要附 `file:line` 或指令 | S4：審票者核對紀錄裡的事實和出處 | — | 部分：只管 spec-workshop；07:40 那句沒查證的理由會被 S1 擋下，07:38 integrator 的推薦不在範圍內 |
| 4. 沒有 `gh` 時 wave-done 一直來回 | — | — | — | 無 |
| 5. E476 寫死 `origin/main` | — | — | — | 無。E481 的審票者檢查「每個情境都對得上出處或裁定」，而 E476 的情境都對得上 E466 的實際紀錄，缺的是一個沒人想到的 repo 前提，所以就算 E481 先上線，也不一定擋得下來 |
| 6. allowed paths 漏列讀原始檔文字的測試 | S2：找出整段比對函式輸出的測試 | S4：重跑 S2 的檢查 | S1：找出讀這個檔的測試，標出整檔比對的那些 | 部分：比對部分值（regex）的測試仍不會被標出。兩張票都寫了「有 diff 時實際跑一次測試」，但切票時通常還沒有 diff |

## 票

| 票 | 標題 | 裁定 |
|---|---|---|
| E487 | manifest 的 `target:` 行；launcher、`check`、`handoff` 從它開始 | R4、R22 |
| E488 | conductor 的目標分支與讀取位置 | R4、R5、R22 |
| E489 | `prHost`、`agc init --pr-host`、`agc pr-host` | R6、R11、R14 |
| E490 | conductor 依 host 讀 PR、`--pr-confirmed`、沒有 remote 時拒絕；`docs/config.md:292` | R6、R9、R10、R11 |
| E491 | integrator SOP 寫 `target:`、合進目標分支；憲法 §6 的 pull | R4、R22、R23 |
| E492 | integrator Stage 6 不綁平台：先跑 `agc pr-host`、各平台指令列在同一處；只在 `merged` 且 `prAutoMerge` 為 `true` 時自動合併，沒有 key 時問人類；憲法 §6 的 `az` 授權 | R12、R14、R24–R30 |
| E493 | conductor 開 integrator 前跑 launcher 的 config 與 host 檢查 | R15 |
| E494 | conductor 底下 launcher 被拒時 integrator 停下問人類 | R19 |
| E495 | 同波相依：SOP 與 `validate` 都不允許 | R18 |
| E496 | 等 checks 開始最多 10 分鐘（#235） | R16 |
| E497 | 測試影響檢查加上「讀原始檔、比對部分值」 | R20 |
| E498 | `prAutoMerge` key、`agc init --pr-auto-merge` | R25、R28、R30 |
| E485（修改） | 依賴 E488，兩處讀取走共用 helper；S4 改寫、加 S6；Copy 拿掉「on origin/main」 | R5 |

切票時補上的細節（未另行提問，交審票者檢查）：
- E488 把 `docs/config.md:292` 的修正移到 E490，因為 E489 也改 `docs/config.md`，兩者同在第 1 波會搶同一個檔。
- E496（R16）在 R21 的順序之外補進 integrator SOP lane，排在 E491 之後、E497 之前。
- E493 的檢查讀 primary checkout 的 config，和 launcher 一致；conductor 多一個檢查的 seam，共用 harness 讓它通過。
- E490 對查不到狀態的 PR 不回覆 integrator（R6「integrator 保持開著」），只印出原因。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E487 | — |
| 1 | E488 | E487 |
| 1 | E485 | E488 |
| 1 | E493 | — |
| 1 | E489 | — |
| 1 | E498 | E489 |
| 2 | E490 | E488, E489 |
| 2 | E486 | — |
| 2 | E494 | — |
| 2 | E495 | E487 |
| 2 | E491 | E487 |
| 2 | E496 | — |
| 2 | E497 | — |
| 2 | E492 | E489, E491, E496, E498 |

建議的 lane 分組（由 integrator 在 Stage 1 定）：第 1 波 conductor lane（E487 → E488 → E485 → E493）、平台 lane（E489 → E498）；第 2 波 wave-done lane（E490）、integrator SOP lane（E486 → E494 → E495 → E491 → E496 → E497 → E492）。E495 依賴 E487 只是因為兩者都改 `tools/fanout-manifest.ts`。

檢查（2026-12-01，`adb56fe2` 之上）：`node scripts/check-tickets.mjs` 12 個票檔 0 problem；以上述分組寫的試算 manifest（scratch，不 commit）`fanout.mjs validate` exit 0、`fanout.mjs waves` exit 0（13 張票、9 條相依都保留、每條 lane 的擁有檔都在票的 allowed paths 內）。

## 審票

### 第 1 輪（2026-12-01，ticket-reviewer subagent，票檔 commit `e069a0aa`）

9 個阻擋、9 個建議。審票者在 scratch 複本上試改了 E489、E491、E492、E494–E497 並跑完整測試；conductor 的票（E485、E487、E488、E490、E493）只讀過。

| # | 票 | 質疑 | 處理 |
|---|---|---|---|
| B1 | E489 | `CLAUDE.md` 多一列 Layout 後，e432 AC14、e481 S7、e443b A2-25 的 250 行釘死會紅，這三個檔不在 allowed paths；e443b 還要求 lane-launch 那列緊接 `tools/config.ts` | 事實錯誤，已修：三個檔加進 allowed paths；新列放在 `tools/conductor.ts` 那列之後；寫明 250 → 251 |
| B2 | E490 | harness 的 origin 是本機 bare repo，依主機表判成 `unknown`，e476、e466-rotation 的 wave-done 會全變成「無法查證」；也沒寫 `resolvePrHost` 讀哪份 config | 已修：conductor 的 deps 加 `prHost` seam，共用 harness 固定回 `github`；config 依 E488 的位置規則（R5）讀 |
| B3 | E488、E485 | `readConductorFile` 只回檔案文字，finish record 是目錄，要列出 bucket | 已修：E488 另加 `listConductorDir`（primary 用目錄列表，`origin/<target>` 用 `git ls-tree --name-only`），加 S12；E485 改成兩個 helper 都用 |
| B4 | E491 | `:182` 從 `main` 切整合分支、`:156` `--base main`、`:155`、`:168`、`:262` 的 `main..<branch>` 沒列進去；`:168` 被 e178a:360 釘住 | 事實遺漏，已修（R4、R22 已涵蓋「合進目標分支」）：清單補上這些行和 `:30`、`:64`、`:204`、`:212`；e178a 加進 allowed paths；`## Stage 6` 標題和 `6. Bookkeeping, main, teardown` 被 e425、e297、e178a 當成定位用的名字，保留不改；加 S3 |
| B5 | E492 | `waveDoneAt: pr-open` 時 `sop.ado` 仍設 auto-complete | 挑戰裁定（R12 沒談 `pr-open`）→ Q9、Q9b、Q12、Q13 → R24、R25、R28、R30；E492 改寫，新開 E498 |
| B6 | E492 | Azure DevOps 上「同樣等 checks 開始」沒有觸發點也沒有指令 | 挑戰裁定（R16 的 Azure 部分）→ Q10 → R26；E492 的 host 清單寫明 clean-status 等待只限 `github` |
| B7 | E497 | `sop.sw` 插在 `Keep this survey short` 之後，和 R20「插在三句之前」不符，S1 自相矛盾 | 事實錯誤，已修：改插在 `Keep this survey short` 之前，拿掉 "also" |
| B8 | E487 | S5 說沒有 `target:` 時 generate 讀 `目標分支`，實際上 generate 只用 `main`（e386 AC-E386-6） | 事實錯誤，已修：S5 分開寫 `--check` 和 generate |
| B9 | E493 | R15 要印「原因和修法」，`out.refused-launcher` 只印原因 | 已修：五項原因裡三項的 launcher 原文已有修法；tier 和 iTerm2 兩項由 conductor 補 `; fix: …`，S1、S2 驗修法 |
| A1 | E488 | `ls-remote` 成功但沒有 HEAD 行 | 已修：印 `origin names no HEAD` |
| A2 | E488 | 沒有 state 時 `open --manifest --wave n` 的目標分支 | 已補：讀 manifest 的 `target:`（沒有就是 `main`），印 `target <分支> (manifest)`；有 state 時用 state 的；加 S11 |
| A3 | — | `docs/config.md:281`「later wave 從 `main`」在 E487 後過時，沒有票負責 | 已補進 E490（第 2 波，已改 `docs/config.md`），`docs.later-wave` |
| A4 | E489 | 本機路徑或 `file://` 的 origin、`init.*` 印到哪、已有 key 時不帶旗標印什麼 | 已補：判成 `unknown`（origin host 印 `local path`）；stdout；已有 key 時不印 `init.*`、不改 key |
| A5 | E490 | 無法查證又有其他事實未滿足時要不要回覆；`open` 裡三項檢查的順序 | 已補：只回覆其他未滿足的事實；順序為沒有 remote → launcher 前置檢查 → 目標分支 fetch |
| A6 | E491 | `const.pull` 寫 "a fan-out's"，R23 寫 "the fan-out's"；`:30`、`:64`、`:204` 仍寫 `main` | 已修（見 B4） |
| A7 | E492 | Azure DevOps 上 BEHIND 的處理（`:212`）和 `pr-open` 的等待（`:107`）仍只用 `gh` | 牽涉 R12 範圍 → Q11 → R27；E492 的 `sop.hosts`、`sop.watch-host` |
| A8 | E485 | Context 第一句仍寫 `origin/main` | 已修 |
| A9 | E492 | 「先跑 `agc pr-host`」放在 `gh pr create` 那句之後 | 已修：E492 的 step 3 以 `sop.host-first` 開頭 |

補完後 `node scripts/check-tickets.mjs` 13 個檔、80 個情境、0 problem。

Q9–Q13 裁定（R24–R30）後：E492 改寫成不綁平台的 Stage 6，新開 E498（`prAutoMerge`），E498 排在平台 lane 的 E489 之後。重跑檢查（2026-12-02）：`check-tickets` 14 個檔、87 個情境、0 problem；試算 manifest `fanout.mjs validate` exit 0、`fanout.mjs waves` exit 0（14 張票、11 條相依都保留）；`check:bookkeeping` OK。

### 第 2 輪（2026-12-02，ticket-reviewer subagent，票檔 commit `26bb475c`）

第 1 輪的 B1–B4、B7–B9、A1–A9 確認已解決；B5、B6、A7 由 R24–R30 裁定。審票者在 scratch 複本上試套了 E491（擴大後）、E496、E496+E492、E489 近似版、E489+E498，跑相關測試。3 個阻擋、6 個建議。

| # | 票 | 質疑 | 處理 |
|---|---|---|---|
| R2-B1 | E490 | 第 1 輪 A3 補的 `docs.later-wave` 改到 `waveDoneAt` 那一節，`test/e465-config.test.mjs` S7 逐字比對整節，不在 allowed paths | 事實錯誤，已修：加進 allowed paths 和 S9 |
| R2-B2 | E492 | `sop.watch-host` 改 `:107` 的 launcher 段落，`test/e443b-served-text.test.mjs` A2-19 和 `test/e466-integrator-sop.test.mjs`（讀 `test/fixtures/e466/integrator-relaunch.expected.md`）逐字比對，不在 allowed paths | 事實錯誤，已修：三個檔加進 allowed paths 和 S5（同屬 s1 lane，無跨 lane 重疊） |
| R2-B3 | E492 | R30「開完 PR 才問」和 R12 的 `az` 授權衝突：人類答「自動合併」時，Azure DevOps 要事後設 auto-complete 得用 `az repos pr update`，不在授權內 | 挑戰裁定 → Q14 → R31；E492 的 host 清單、`sop.grant`、`const.grant` 加 `az repos pr update`，加 S7 |
| A1 | E492 | 「沒有 key 就問」沒限定 `merged`，可能在 `pr-open` 也問 | 已修：改成 "Under `merged` with no `prAutoMerge` key" |
| A2 | E492 | step 4「auto-merge is already armed」和 `:30` 的 auto-merge 在 `prAutoMerge: false` 時不成立 | 已修：`sop.armed-trigger`、`sop.overview` |
| A3 | E496 | Context 寫「E492 對 Azure DevOps 用同樣上限」，和 R26 矛盾 | 已修 |
| A4 | E496 | 插入後讀成「run no merge command, then run the same … once more」 | 已修：改成括號，括號後接原句 |
| A5 | E492 | host 清單沒有 `none` | 已修：`unknown` 或 `none` 都停下問人類 |
| A6 | E488 | `git ls-tree --name-only` 印出含目錄的路徑，S12 期待單純名稱 | 已修：寫明 helper 去掉 `<dir>/` |

### 收尾確認（2026-12-02，ticket-reviewer subagent，票檔 commit `5dc40cfd`）

只讀、不跑測試：第 2 輪的修正逐項確認已解決，R31 在 E492 的 host 清單、`sop.grant`、`const.grant`、S7 一致，e178a／e297／e407 的比對範圍確認，R29 中立。結果 `close`。三個建議已照改（E492 `sop.merged-armed` 加 "or the human's yes below"、`az repos pr update` 子句限定、S2 和 S7 的措辭）。

**審票紀錄**：2026-12-02，ticket-reviewer subagent，共兩輪加一次收尾確認。第 1 輪 9 個阻擋、9 個建議（B1–B4、B7–B9 共 7 個事實錯誤自修；B5、B6 和建議 A7 由人類裁定為 R24–R30；其餘建議自修）；第 2 輪 3 個阻擋、6 個建議（2 個事實錯誤自修；R2-B3 由人類裁定為 R31；建議全部自修）；收尾確認 `close`，0 個阻擋。

**R32 修改審票**：2026-12-02，ticket-reviewer subagent，在 scratch 複本試套 E485 的 import 與名單一行並跑完整測試（5092 pass、0 fail），只有 CALLERS2 會紅、加一行後轉綠；0 個阻擋、4 個建議：A1（e487 擁有欄要加 `test/lane-paths.test.mjs`，`:18` 的註記改指 R32）交給 integrator 改 manifest；A2（R32 的問題編號）已改成 Q15；A3（R32 的核准列）於人類核准後補；A4（請 qa 在名單那行附註出處）不改票，交 lane 自行決定。結果 `close`。

## Open questions

每題的裁決要寫進哪一份紀錄，標在題目後面。Q4 在 E481 實作完成後先問（R3），其餘恢復處理時依序提問。2026-12-01：#239 已關（E482），從 Q5 移除；#235 仍 OPEN、沒有票，留在 Q3。

| # | 題目 | 建議 | 裁決寫在 |
|---|---|---|---|
| Q1 | conductor 開 integrator 前，是否先跑 launcher 的 config（`cutApprovalAutoTier.manifest`）和 host（`hostRefusals`）拒絕條件，不過就拒絕開並印出原因？ | 是 | 本紀錄 |
| Q2 | 在 conductor 底下，launcher 被拒時，integrator 是否改成停下來回報原因和修法，不推薦、也不自行改走手動？只有人類明說才走手動，並在 Decisions 記一列人類。不在 conductor 底下時，規則不變。 | 是（e480 lane 合併後再動 `content/skill-integrator.md`） | 本紀錄 |
| Q3 | 沒有 `gh` 的 repo，或 PR 的 checks 一直沒開始（#235）時，wave-done 是否改回報「PR 狀態無法查證」交給人類確認？每張票一個 PR 時，報告格式怎麼寫多個 PR？ | 是，只做「交給人類確認」的最小修法；確認的方式另外問；#235 併進同一張票。沒有 `gh` 的部分是否併進 Q4，在 Q4 的細節題裡問 | 本紀錄 |
| Q4 | 開一張 bug 票修 E476 已上線的行為，讓 conductor 改成：fetch 和讀取都用 repo 的主幹，不寫死 `main`；`knowledge: local` 或 `artifacts: local` 時，從 primary 的工作目錄讀（這些檔案不被 git 追蹤，integrator 切分支不會改到它們）；只有檔案確實會被 commit 時，才從 `origin/<主幹>` 讀。細節待問：主幹名稱從哪裡來、範圍是否包含沒有 `gh` 時交給人類（Q3 的一部分）、是否包含 launcher 第 2 波起點寫死 `main` | 開票（R2），細節題等 E481（R3）；範圍建議包含沒有 `gh` 的部分，否則採用者 repo 修完前兩層仍會卡在第三層 | 本紀錄 |
| Q4d | Q4 的票怎麼切、範圍邊界 | 已裁定（R13） | 本紀錄 |
| Q4k | integrator 怎麼知道平台 | 已裁定（R14） | 本紀錄 |
| Q4e | `prHost: none` 時 conductor 怎麼做 | R7，之後由 R8 延後 | 本紀錄 |
| Q4e' | 延後期間 conductor 遇到 `prHost: none` 怎麼做 | 已裁定（R9） | 本紀錄 |
| Q4c' | 重開 R6 的 Azure DevOps 部分：conductor 是否用 `az` 自動查 PR 狀態 | 已裁定（R10） | 本紀錄 |
| Q4i | integrator 在 Azure DevOps 上怎麼開 PR、怎麼自動完成 | 已裁定（R12） | 本紀錄 |
| Q4j | 沒有 `prHost` key 時，是否在執行當下看 remote URL 判斷平台 | 已裁定（R11） | 本紀錄 |
| Q5（已裁定 R20） | spec-workshop、integrator Stage 1、ticket-reviewer 的測試影響檢查是否加一條：也要找出用 `readFile` 讀被改檔案原始文字、再用 regex 比對其中部分值的測試，一起列進 allowed paths？ | 是；E480、E482 已實作，另開一張票（2026-12-01 查證，見「問題 6 是否已被涵蓋」） | 本紀錄（2026-12-01 起；原定寫在 `2026-11-30-spec-workshop-ticket-review.md`） |
| Q9 | `waveDoneAt: pr-open` 時，Azure DevOps 的 PR 是否不設 auto-complete（和 GitHub 不跑 `gh pr merge --auto` 一致）？ | 已裁定（R24） | 本紀錄 |
| Q9b | `waveDoneAt: merged` 時，Azure DevOps 是否照 R12 保留 `--auto-complete`，同事審查交給目標分支的 required reviewers policy（auto-complete 會等所有 policy 通過）？ | 已裁定（R25，未採建議） | 本紀錄 |
| Q12 | 自動合併的決定記成 repo 層級 key `prAutoMerge`（`true`／`false`），GitHub 和 Azure DevOps 共用，只在 `waveDoneAt: merged` 時有作用；沒有 key 時連 GitHub 也問？ | 已裁定（R28） | 本紀錄 |
| Q13 | 沒有 key 時由 integrator 在 Stage 6 step 3 停下來問人類兩件事（這次要不要自動合併、以後是否都這樣），Decisions 記一列 `human`；要沿用時印出 `agc init --pr-auto-merge=<值>` 讓人類執行，integrator 不寫 config？ | 已裁定（R30） | 本紀錄 |
| Q14 | 人類答「自動合併」時，在已開好的 PR 上事後啟用自動合併：憲法 §6 integrator 授權加 `az repos pr update --id <n> --auto-complete true`（對應 GitHub 的 `gh pr merge --auto`），R30「開完 PR 才問」的順序在每個平台都不變？ | 已裁定（R31） | 本紀錄 |
| Q10 | Azure DevOps 上不設「等 checks 開始」的 10 分鐘等待（`--auto-complete` 在建立時就設好，不會遇到 GitHub 的 clean status 拒絕）；R16 只適用 GitHub？ | 已裁定（R26） | 本紀錄 |
| Q11 | Azure DevOps 上 `:212` 的 BEHIND 處理改看 `mergeStatus` 是否為 `conflicts`，`:107` 的 `pr-open` 等待改用 `az repos pr show`？ | 已裁定（R27） | 本紀錄 |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-11-30 | 何時處理問題 1–6 | 延後到 E480、E481 實作結束之後再處理；這次只記錄，不開票 | |
| R2 | 2026-11-30 | E476 已上線、採用者 repo 第 1 波實際被擋之後，Q4 是否還要等 | Q4 提前處理，不等 E480–E482；其餘照 R1 延後 | R1（只限 Q4） |
| R3 | 2026-11-30 | Q4 的細節題何時問 | 等 E481（ticket-reviewer）實作完成後再問，切出的票交給審票者審；沒有獨立審票者時，spec-workshop 的細節題容易有缺漏 | R2（只限提問時間；開 bug 票的決定不變） |
| R4 | 2026-12-01 | Q4a 目標分支從哪裡來 | 每次 fan-out 記一次，不加 repo 層級的 key（人類否決了 repo 層級的 `trunkBranch` 建議：從特定分支切出、再合回該分支的 fan-out，會被 repo 層級的值帶到錯的分支）。(1) manifest 加一行 `target: <branch>`，沒有這行就是 `main`；integrator Stage 1 寫 manifest 時填入。(2) conductor 第 1 波 `open --record <record> --target <branch>`，存進 `agc-conductor.json`；開視窗前先 `git fetch origin <branch>`，失敗就拒絕；之後的 fetch 和讀取都用這個值；wave-done 時 manifest 的 `target:` 和它不同，列為未滿足的事實。(3) launcher 第 2 波以後從 manifest 的 `target:` 開 | |
| R5 | 2026-12-01 | Q4b 讀取位置、和 E485 的先後 | Q4 票在 `tools/conductor.ts` 加一個共用讀取 helper：manifest 在 `knowledge: local` 時、`.current/**`（config、finish record）在 `artifacts: local` 時，從 primary 工作目錄讀；其他情況從 `origin/<目標分支>` 讀。E485 改成依賴 Q4 票，兩處讀取走這個 helper，S4 改成「repo 模式只認 `origin/<目標分支>`」並加一個 local 模式的情境；兩張票同一條 lane，Q4 先做 | `2026-12-01-conductor-skip-done-waves.md` 的 Q1 裡「都讀 `origin/main`」這一部分 |
| R6 | 2026-12-01 | Q4c 沒有 `gh` 的部分 | 新增 repo 層級的 config key `prHost`：`github`、`azure-devops`、`none`（不推上任何平台）。`agc init --pr-host=<值>` 寫入；沒帶旗標時讀 `git remote get-url origin`，印出偵測結果和要執行的指令，不寫入（重跑帶旗標的指令就是確認）；偵測：`github.com` → `github`，`dev.azure.com`、`ssh.dev.azure.com`、`*.visualstudio.com` → `azure-devops`，沒有 remote → `none`，其他 host 只印「無法判斷，請用旗標指定」。wave-done：`github` 照舊用 `gh pr view`，查詢失敗才停下交給人類；`azure-devops` 不呼叫 `gh`，直接請人類確認 PR #n；確認後 conductor 跑 `wave-done --pr-confirmed`，只跳過 PR 這一項，`handoff --check` 照查。沒有這個 key 時當成 `github`。`none` 的行為另題（Q4e）。#235 和多個 PR 的報告格式仍在 Q3 | |
| R7 | 2026-12-01 | Q4e `prHost: none` 時 conductor 怎麼做 | 完整支援，不在 `open` 時拒絕（人類否決了「先拒絕、等實際案例再做」的建議；理由：初衷是減少人類介入，要讓流程能走完，並透過修 SOP 讓自動化順利）。範圍：conductor 不 fetch、讀本機目標分支、用祖先關係判斷合併、報告不寫 PR 號碼；integrator SOP 加上沒有 remote 時的流程。細節另題（Q4f 起） | |
| R8 | 2026-12-01 | 討論範圍 | 先限縮在「有 remote URL」的 repo，確保這條流程正常；沒有 remote（`prHost: none`）的完整支援延後到另一次討論。Q4f、Q4g、Q4h（沒有 remote 時的合併、驗證、wave-done）一併延後；延後期間 conductor 遇到 `none` 怎麼做，另題（Q4e'） | R7（完整支援的時程；R7 的方向保留給之後的討論） |
| R9 | 2026-12-01 | Q4e' 延後期間 conductor 遇到 `prHost: none` | (a)：`open` 時拒絕，並把人類引導到不經 conductor 的流程：開新 session 載入 integrator prompt、輸入 `fan-out <討論紀錄>`，integrator 用 lane launcher 自動開 lane、跑完每個波次（launcher 不碰 remote），只有波次結束的整合和合併由人類處理。之後討論沒有 remote 的情況時再拿掉這個拒絕。不採 (b)「conductor 開好 integrator 就把 state 標成 `done` 退場」 | |
| R10 | 2026-12-01 | Q4c' Azure DevOps 的 PR 狀態 | `prHost: azure-devops` 時，conductor 用 `az repos pr show --id <n> --detect true --query status` 自動查（`completed` → MERGED、`active` → OPEN、`abandoned` → CLOSED），完全不呼叫 `gh`；`az` 沒裝、沒登入或查詢失敗時，才走 R6 的人類確認（`--pr-confirmed`）。平台由 `prHost` 決定，不是 `gh` 失敗後改試 `az`；`github` 查不到時交給人類，不改試 `az`。驗收要在採用者 repo 實跑（`needs device or person: yes`） | R6（只限 `azure-devops` 的 PR 狀態查法） |
| R11 | 2026-12-01 | Q4j 沒有 `prHost` key 時怎麼判斷平台 | conductor 和 integrator 在執行當下讀 `git remote get-url origin`，用和 `agc init` 相同的規則判斷：`github.com` → `github`；`dev.azure.com`、`ssh.dev.azure.com`、`*.visualstudio.com` → `azure-devops`；沒有 remote → `none`（照 R9 拒絕）；其他 host → 交給人類確認。每次印一行提示（`prHost not set — detected <值> from origin (<host>); run agc init --pr-host=<值> to record it`），不停下來。有 key 時一律以 key 為準 | R6 裡「沒有這個 key 時當成 `github`」這一部分 |
| R12 | 2026-12-01 | Q4i integrator 在 Azure DevOps 上的 Stage 6 | 平台為 `azure-devops`（有 key，或照 R11 從 remote 判斷）時：step 3 用 `az repos pr create --source-branch integ/<feature> --target-branch <目標分支> --auto-complete true …`，不加 `--squash`；step 4 輪詢 `az repos pr show --id <n> --query status` 到 `completed`，`abandoned` 就停下回報；§6 授權清單加這兩條 `az` 指令；`az` 不能用時停下請人類處理。驗收要在採用者 repo 實跑（`needs device or person: yes`）。每張票一個 PR、squash 的取捨留在 Q3 | |
| R13 | 2026-12-01 | Q4d Q4 怎麼切票 | 切成 6 張（票號暫定）：E487 manifest `target:`（解析器、launcher 後續波次、`check`／`handoff` 預設目標）；E488 conductor 目標分支與讀取位置（依賴 E487）；E489 平台判斷（`prHost`、共用判斷函式、`agc init --pr-host`、R14 的指令）；E490 conductor 依平台判斷 wave-done、`--pr-confirmed`、`none` 拒絕（依賴 E488、E489）；E491 integrator SOP 目標分支（依賴 E487）；E492 integrator 的 Azure DevOps 流程和憲法 §6 `az` 授權（依賴 E489、E491，`needs device or person: yes`）。E485 改成依賴 E488。lane 初步：conductor lane E487 → E488 → E485 → E490；E489 平行；integrator SOP lane E491 → E492，和 E486、Q2、Q5 的先後在 Q2 決定 | |
| R14 | 2026-12-01 | Q4k integrator 怎麼知道平台 | 新增唯讀指令 `agc pr-host`，印出判斷結果和來源（例如 `azure-devops (detected from origin dev.azure.com; prHost not set)`），和 conductor 用同一個判斷函式；integrator SOP Stage 6 先跑它再決定用 `gh` 或 `az`；放在 E489 | |
| R15 | 2026-12-01 | Q1 conductor 開 integrator 前檢查 launcher 前提 | 是：開視窗前先跑 config 類（`cutApprovalAutoTier.manifest`）和 host 類（`hostRefusals`）檢查，任一項不過就不開，印出每一項原因和修法；conductor 只檢查、不改設定 | |
| R16 | 2026-12-01 | Q3a 等 PR checks 開始沒有上限（#235） | 是：最多等 10 分鐘，checks 還沒開始就停下來告訴人類；GitHub（`content/skill-integrator.md:211`）和 R12 的 Azure DevOps 輪詢用同一條規則 | |
| R17 | 2026-12-01 | Q3b 每張票一個 PR、squash 的 repo 習慣 | 不支援：integrator 一律每波開一個整合 PR、只用 merge，報告維持一個 PR 號碼；採用者 repo 2026-11-30 的每票一個 PR 是 Stage 6 走不下去時的臨時做法，R12 後不再需要 | |
| R18 | 2026-12-01 | Q2b 同一波內的相依 | 從源頭禁止：`content/skill-integrator.md:94` 的 `相依` 改成只能寫較早波次的 lane（同一 lane 內票的相依照舊在 `票` 欄排序）；`fanout.mjs validate` 新增錯誤碼（暫名 `DEPS_SAME_WAVE`）拒絕同波相依。launcher 的拒絕（`tools/lane-launch.ts:268`）不改，留作最後防線。起因：SOP 和 validate 允許、launcher 拒絕，三處矛盾（人類指出相依的 lane 本來就不該同波） | `specs/fanout-post-v5-w8.md:96` G1 (b) 裡「`validate` 照舊允許同波相依、只由啟動器拒絕」這一部分（G1 (b) 本身就要整合者在 Stage 1 移到較後的波，R18 把這條規則提前到 SOP 和 `validate`；`test/e443b-scheduling.test.mjs:370` 斷言同波相依是合法格式，要隨 R18 改） |
| R19 | 2026-12-01 | Q2 conductor 底下 launcher 被拒 | integrator 一律停下，用 `type: question` 回報原因和修法（conductor 轉給人類），不推薦、也不自行改成手動；只有人類明說才走手動，Decisions 記一列 `human`。不自行修改人類在 Stage 2 核准過的波次。不在 conductor 底下時規則不變 | |
| R20 | 2026-12-01 | Q5 測試影響檢查補上「讀原始檔文字、比對其中一部分」 | 是：spec-workshop step 2（插在 E480 S2 三句之前，觸發條件擴大到「改了任何檔案」）、integrator Stage 1 step 1（`content/skill-integrator.md:89` 原行內）、ticket-reviewer step 3 各加一句：對票要改的每個檔案，找出讀它原始文字、再比對其中一部分（regex、子字串、某一行）的測試，比對的部分正是這張票要改的，就列進 allowed paths；只列這種，不列所有讀這個檔的測試。另開一張票（E480、E482 已實作） | |
| R21 | 2026-12-01 | Q6 改 `content/skill-integrator.md` 的票怎麼排 | 全部同一條 lane，依序：E486 → Q2 的票（R19）→ Q2b 的票（R18）→ E491 → Q5 的票（R20）→ E492（需要人實測，排最後）。這條 lane 排第 2 波，等 conductor lane 的 E487 合併（Q2b 和 E487 都改 `tools/fanout-manifest.ts`）。E485、E486 也列進本紀錄的波次表 | |
| R22 | 2026-12-01 | Q7 目標分支的值從哪裡來 | 依序：(1) 人類指定（conductor 底下是 `open --target`，不經 conductor 時是人類在 integrator session 裡說的分支）；(2) 沒有指定時，用 `git ls-remote --symref origin HEAD` 回傳的 remote 預設分支（問伺服器，不用本機快取）；conductor 在 `open --record` 解析一次存進 state，integrator 在 conductor 底下從 state 讀，不經 conductor 時自己跑同一條指令；(3) 查不到時用 `main`。不採用目前所在的 branch。conductor 開窗時印出 `target <分支> (<來源>)`，Stage 2 呈給人類的 manifest 也寫出這個值。採用者 repo 在 Azure DevOps 的預設分支是不是 `dev` 尚未確認 | R4 (1)「沒有這行就是 `main`」的來源部分（manifest 沒有 `target:` 行時仍讀成 `main`，不變） |
| R23 | 2026-12-01 | Q8 憲法 §6 的 `pull --ff-only` 範圍 | `content/const-15-core-tail.md:14` 的「`git -c pull.rebase=false pull --ff-only` on `main`」改成「on `main` or the fan-out's target branch」，放進 E491 | |
| R24 | 2026-12-02 | Q9 `pr-open` 時 Azure DevOps 的 PR 要不要設 auto-complete | 不設：`waveDoneAt: pr-open` 時 `az repos pr create` 不加 `--auto-complete`，PR 留給人類合併，和 GitHub 不跑 `gh pr merge --auto` 一致。人類的理由：同事還是會想看 PR。這個理由是否也適用 `merged`，另題（Q9b） | R12 裡「一律 `--auto-complete true`」的 `pr-open` 部分 |
| R25 | 2026-12-02 | Q9b `merged` 時要不要自動合併 | 不綁死某個值：要不要自動合併（GitHub auto-merge、Azure DevOps auto-complete）是每個 repo 由人類決定，第一次開 PR 時問人類，並確認以後是否都照這個決定。人類的理由：有的 repo 可以自動合併，有的 repo 有同事要看 PR、最後的合併要交給人類（人類自己的例子是私人 GitHub repo 和公司 Azure DevOps repo，只是例子）；平台本身不決定這件事。記在哪裡、誰問、誰寫入、和 GitHub 現行行為的關係，另題（Q12、Q13） | R12 裡「一律 `--auto-complete true`」的 `merged` 部分；不採 Q9b 的建議（保留 auto-complete、靠 reviewer policy） |
| R26 | 2026-12-02 | Q10 Azure DevOps 開自動合併時的「等 checks 開始」 | 不設：`--auto-complete true` 在建 PR 時就設好，不會因 checks 還沒開始而被拒，integrator 直接進 step 4 輪詢 `az repos pr show` 到 `completed`。R16 的 10 分鐘上限只用在 GitHub 被 *clean status* 拒絕後的等待（`content/skill-integrator.md:211`） | R16 裡「R12 的 Azure DevOps 輪詢用同一條規則」這一部分 |
| R27 | 2026-12-02 | Q11 Azure DevOps 上的 BEHIND 處理和 `pr-open` 等待 | `:212` 在 Azure DevOps 改看 `az repos pr show --query mergeStatus`，`conflicts` 時照同樣做法把 `<target>` 合進 `integ/<feature>` 再推；`:107` 的 `pr-open` 等待改用 `az repos pr show --query status`，`completed` 算已合併。只用 R12 已授權的 `az repos pr show` | |
| R28 | 2026-12-02 | Q12 自動合併的決定記在哪裡 | 新增 repo 層級 key `prAutoMerge`（`true`／`false`），在 `.current/.config.json`，GitHub 和 Azure DevOps 共用。`true`：GitHub `gh pr merge --auto --merge`、Azure DevOps `--auto-complete true`；`false`：只開 PR、不設自動合併，告訴人類 PR 由他們合併，輪詢到合併後才回報 wave-done。只在 `waveDoneAt: merged` 時有作用（`pr-open` 依 R24 一律不自動合併）。沒有 key 時連 GitHub 也問（agc 自己和現有 GitHub 使用者會多停一次） | |
| R29 | 2026-12-02 | 討論原則：平台中立 | 規則和 SOP 一律通用，不綁定特定平台或特定使用方式；人類提到的 GitHub、Azure DevOps 是他自己的例子，不代表每個採用者都這樣。平台差異只出現在「同一件事在各平台用哪條指令」；行為（要不要自動合併、誰合併、何時停下）由 repo 的設定或人類決定，不由平台推定。本次和之後的討論都適用 | |
| R30 | 2026-12-02 | Q13 沒有 `prAutoMerge` 時誰問、誰寫入 | integrator 在 Stage 6 開完 PR、設定自動合併之前停下來問人類：這次要不要自動合併、以後是否都這樣（conductor 底下用 `type: question`，由 conductor 轉給人類）；Decisions 記一列 `human`。「以後都這樣」→ integrator 印出 `agc init --pr-auto-merge=<true\|false>` 由人類執行（config 被追蹤時由人類 commit），integrator 不改 config；「只有這次」→ 不記錄，下次 fan-out 再問。`agc init` 新增旗標 `--pr-auto-merge=true\|false` | |
| R31 | 2026-12-02 | Q14 PR 開好後才決定自動合併，非 `gh` 平台怎麼啟用 | 憲法 §6 integrator 授權加 `az repos pr update --id <n> --auto-complete true`（對應 `gh pr merge --auto`）；R30「開 PR → 問 → 設定」的順序在每個平台相同，不改成開 PR 前先問 | R12 的 `az` 授權清單（加一條） |
| R32 | 2026-12-02 | Q15 E485 的 import 讓 `test/lane-paths.test.mjs` 的 importer 名單（CALLERS2，整份 `deepEqual`）變紅，該檔不在 allowed paths | E485 的 allowed paths 加 `test/lane-paths.test.mjs`，lane 的 qa 在名單加一行 `tools/conductor.ts`、其他項不變；Context 加一句、加 S7。不改成 conductor 自寫 lane 名稱 regex（同一規則出現兩處），也不把 E485 移出本批。來源：第 1 波 integrator 在 `67655cc4` 上重跑測試影響時發現（conductor 的票審票時只讀過、沒試套） | |
| R33 | 2026-12-02 | Q16 E498 的用法那行與 S5 讓 `test/e489-pr-host.test.mjs` 兩個斷言變紅（lane 執行中停票，提問見 E498 `## Open question`） | E498 的 allowed paths 加 `test/e489-pr-host.test.mjs`，只限那兩個斷言：init 用法那行改成 E498 的版本；`prHost` 一節後的標題改成 `prAutoMerge`。票檔修改直接 commit 在 lane branch（`a8c34879`），隨 lane 合併進 main | |
| R34 | 2026-12-03 | Q17 E495 S1 寫 `fanout.mjs validate`「exits 1」，與 `validate` 的既有規則矛盾：任何清單或列錯誤都走同一條失敗路徑、結束碼 2（`tools/fanout-manifest.ts:2754-2756`、`scripts/fanout.mjs:5` 檔頭；`test/e443a-wave-columns.test.mjs:198` 對 `DEPS_LATER_WAVE` 等已釘 2），新的 `DEPS_SAME_WAVE` 照 Copy / Strings 接在同一列的相依檢查之後，也只會回 2，照票面 S1 的測試永遠是紅的（lane 執行中停票，提問見 E495 `## Open question`，lane branch commit `e2cf84fa`） | 選 (a)：E495 S1 的 Then 改成「Then it exits 2 and reports `DEPS_SAME_WAVE` with `message` for lane `b`」，沿用 `validate` 對任何清單錯誤回 2 的規則；不另開結束碼路徑、不動 `scripts/fanout.mjs`。票檔只改 S1 的 Then 一行，其他情境與 allowed paths 不變；status 行和 `## Open question` 由 lane 恢復時自己改，lane spec 裡同樣寫「exits 1」的句子也由 lane 改。票檔修改直接 commit 在 lane branch（`616f88e5`），隨 lane 合併進 main。裁定由人類在整合者 session 做出 | |
| R35 | 2026-12-03 | Q18 E491 的 `sop.target-rule` 與 S4 把 `content/skill-integrator.md:107` 的「local `main` is pulled」改成「local `<target>` is pulled」，但同一 lane 先做的 E494 在 `test/e494-launcher-refusal.test.mjs:38` 把整行到 E494 那句之前凍結成 `BEFORE_PREFIX`、`:92` 逐字比對，該檔不在 E491 的 allowed paths，S7（整套 exit 0）不可能成立（lane 執行中停票，提問見 E491 `## Open question`，lane branch commit `5fc2ae7e`） | 選 (a)：E491 的 allowed paths 加 `test/e494-launcher-refusal.test.mjs`，只限把 `BEFORE_PREFIX` 裡的「local `main` is pulled」重釘成「local `<target>` is pulled」並留一行歷史註解，不改任何斷言；Context 加一段說明（同 R33 的寫法）。lane 擁有欄已含 `test/e494-*.test.mjs`，manifest 不改。不採 (b)「`:107` 照舊寫 `main`」：要改 S4 既有的 Then，且合進非 `main` 目標分支的整合者會被指示在拉 `main` 之後開下一波。status 行和 `## Open question` 由 lane 恢復時自己改。票檔修改直接 commit 在 lane branch（`46fa86c9`），隨 lane 合併進 main | |
| R36 | 2026-12-03 | Q19 E491 第二次停票：`sop.target-line` 插在 `content/skill-integrator.md` Stage 1 step 6 的命名規則那句之後，但同一 lane 先做的 E495 在 `test/e495-same-wave-deps.test.mjs` 把改動前的整行凍結成 `BEFORE_STEP6`，該檔不在 E491 的 allowed paths（lane 執行中停票，提問見 E491 `## Open question`，lane branch commit `3fa7776a`；lane PM 在 scratch 複本重釘後全套 0 失敗） | 選 (a)：E491 的 allowed paths 加 `test/e495-same-wave-deps.test.mjs`，只限重釘 `BEFORE_STEP6`（在命名規則那句之後插入 `sop.target-line`），一行歷史註解，不改斷言；同 R35 的寫法。不採 (b) 把 `sop.target-line` 移到別處（要改 S1、S6 既有情境，並讓行數釘子變紅）。lane 擁有欄已含 `test/e495-*.test.mjs`，manifest 不改。由 R37 一併寫進票檔 | |
| R37 | 2026-12-03 | Q20 lane e486 的票各自寫的測試會把 `content/skill-integrator.md` 的整行凍結成「改動前」常數（`test/e486-insertion-lane.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`test/e495-same-wave-deps.test.mjs` 都有），同一 lane 後面的票改到同一行就停票；E492 的 `sop.watch-host` 插在 `:107` 第 2725 字，落在 e494 `BEFORE_PREFIX`（`:38`）凍結的範圍內（E494 那句從第 2949 字起），不處理必定第三次停票。lane 自己提出通用裁定 | 是：E491、E496、E497、E492 的 allowed paths 各加這條 lane 其他票的測試檔（`test/e486-*`、`test/e494-*`、`test/e495-*`、`test/e491-*`、`test/e496-*`、`test/e497-*`、`test/e492-*` 的 `.test.mjs`，去掉自己那個），只限重釘凍結的「改動前」常數，重釘的差異只能等於這張票自己 Copy 的改動，一行歷史註解；不改斷言、不改其他值、不新增測試。code-reviewer 逐一核對重釘差異等於本票 Copy。每張票的 Context 加一段說明。lane 擁有欄已含全部七個樣式，manifest 不改。涵蓋 R36；E491 先前依 R35 加的 `test/e494-launcher-refusal.test.mjs` 併入同一條規則。票檔修改直接 commit 在 lane branch（sha 於 lane commit 後補入本列），隨 lane 合併進 main | |

## 延後的風險（已成真）

E476 已隨第 3 波 PR #234 合進 `main`，問題 5 已經是上線的行為。採用者 repo 一旦用上含 PR #234 的 agc（發版，或直接跑 agc `main` 的 checkout），就會出現以下情況：

| 情況 | 結果 | 依據 |
|---|---|---|
| remote 上沒有 `main` | 第 1 波可以開（那時讀的是討論紀錄，不 fetch），但它的 wave-done 會被 `git fetch origin main failed` 拒絕，integrator 一直開著。第 2 波以後連 `open` 都被拒絕。只有一個波次的 fan-out 也會卡住（已發生，事件經過 18:47 列） | `tools/conductor.ts:401-405`、`:302-306` |
| remote 上有 `main`，但 manifest 不 commit | 第 2 波以後的 `open` 被拒絕：`<manifest> is not on origin/main` | `tools/conductor.ts:307-311` |
| config 不 commit | `waveDoneAt` 一律當成 `merged`，本機設的 `pr-open` 不會生效 | `tools/conductor.ts:193` |

R2 決定用一張 bug 票修，不回頭改 E476 的票檔；R3 讓這張票等 E481 實作完成後才切。在那之前，採用者 repo 遇到 wave-done 被拒時，由人類對照 conductor 列出的事實裁定波次完成並自己關 integrator 視窗；要跑多個波次的話，不要經過 conductor，直接開 integrator（`fan-out <討論紀錄>`），每個波次結束時手動重跑 launcher。

## 恢復時先做

1. 在當時的 `main` 上重跑上面的現況查證，行號和票的狀態可能已經改變。
2. 確認 E480、E481、E482 實作後的 SOP 文字：問題 6 如果已經被涵蓋，Q5 就撤掉。
3. 查 GitHub issue #235、#239 的狀態：已經開票或關掉的，從 Q3、Q5 移除。
4. 讓 E481 的審票者審本紀錄切出來的票（用來驗證 E481 上線後的第一次實際切票），Q4 的票也包含在內（R3）。

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-02 | human | 核准 R1–R31、票 E487–E498 與 E485 的修改、本紀錄的波次表（第 1 波 E487、E488、E485、E493、E489、E498；第 2 波 E490、E486、E494、E495、E491、E496、E497、E492） | 本 session，人類回覆「核准」；審票紀錄見「審票」一節 |
| 2026-12-02 | human | 核准 R32 與 E485 的修改（allowed paths 加 `test/lane-paths.test.mjs`、Context 一句、S7） | 本 session，人類回覆「核准」；審票紀錄見「審票」一節 *R32 修改審票* |
| 2026-12-02 | human | 核准 R33 與 E498 的修改（allowed paths 加 `test/e489-pr-host.test.mjs`，限兩個斷言） | 本 session，人類回覆「Q-E498 准許」；lane 已讀測試核對兩處，未另派審票（理由：lane 的 Open question 已逐行點名，修改只加一條路徑） |
| 2026-12-03 | human | 核准 R34 與 E495 的修改（S1 的 Then 從結束碼 1 改成 2，只改這一行） | 整合者 session，人類裁定選 (a)（記在 `specs/fanout-conductor-precheck.md` *Decisions* 2026-12-03 人類一列）；本 session 人類轉述該裁定並指示照 R33 前例改票檔。未另派審票（理由：lane 的 Open question 已列出兩個選項與依據，修改只改一個數字；本 session 重查 `tools/fanout-manifest.ts:2754-2756` 確認 `validate` 的失敗路徑回 2） |
| 2026-12-03 | human | 核准 R35 與 E491 的修改（allowed paths 加 `test/e494-launcher-refusal.test.mjs`，限重釘 `BEFORE_PREFIX`；Context 一段） | 本 session，人類對 Q18 回覆「是」。未另派審票（理由：lane 的 Open question 已在 scratch 複本跑完整測試、逐一列出 18 個紅燈，修改只加一條路徑，擁有欄已涵蓋；本 session 重查 `test/e494-launcher-refusal.test.mjs:38`、`:92` 與 spec 的 e486 擁有欄） |
| 2026-12-03 | human | 核准 R36、R37 與 E491、E496、E497、E492 的修改（allowed paths 加這條 lane 其他票的測試檔，限重釘改動前常數；各加 Context 一段） | 本 session，人類對 Q19、Q20 回覆「是」（整合者 session 亦建議兩題都同意）。未另派審票（理由：lane 的 Open question 已在 scratch 複本跑完整測試；本 session 重查三個 lane 測試檔的凍結常數、四張票的 allowed paths、E492 `sop.watch-host` 在 `:107` 的位置） |
