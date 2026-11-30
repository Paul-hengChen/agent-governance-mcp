# 2026-11-30 conductor 啟動前提、launcher 降級、寫死 origin/main、allowed paths 漏列測試

- 來源：一個採用 agc 的 repo（以下稱「採用者 repo」）2026-11-30 第一次用 conductor 跑一個波次（兩條 lane）的實際紀錄，以及之後在 spec-workshop 的檢討。
- 採用者 repo 的特徵：remote 是 Azure DevOps（`gh` 不能用）；主幹是 `dev`，remote 上沒有 `main`；`.current/.config.json` 設 `artifacts: local`、`knowledge: local`；每張票各開一個 PR，用 squash merge。
- 狀態：**not ready to cut**。Q4 要開 bug 票（R2），但細節題等 E481（ticket-reviewer）實作完成後再問（R3）；其餘延後（R1）。本紀錄目前沒有票、沒有波次表、沒有核准表。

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

## 現況查證（agc `main` @ `cd502576`，第 3 波合併後重查）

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

## Open questions

每題的裁決要寫進哪一份紀錄，標在題目後面。Q4 在 E481 實作完成後先問（R3），其餘恢復處理時依序提問。

| # | 題目 | 建議 | 裁決寫在 |
|---|---|---|---|
| Q1 | conductor 開 integrator 前，是否先跑 launcher 的 config（`cutApprovalAutoTier.manifest`）和 host（`hostRefusals`）拒絕條件，不過就拒絕開並印出原因？ | 是 | 本紀錄 |
| Q2 | 在 conductor 底下，launcher 被拒時，integrator 是否改成停下來回報原因和修法，不推薦、也不自行改走手動？只有人類明說才走手動，並在 Decisions 記一列人類。不在 conductor 底下時，規則不變。 | 是（e480 lane 合併後再動 `content/skill-integrator.md`） | 本紀錄 |
| Q3 | 沒有 `gh` 的 repo，或 PR 的 checks 一直沒開始（#235）時，wave-done 是否改回報「PR 狀態無法查證」交給人類確認？每張票一個 PR 時，報告格式怎麼寫多個 PR？ | 是，只做「交給人類確認」的最小修法；確認的方式另外問；#235 併進同一張票。沒有 `gh` 的部分是否併進 Q4，在 Q4 的細節題裡問 | 本紀錄 |
| Q4 | 開一張 bug 票修 E476 已上線的行為，讓 conductor 改成：fetch 和讀取都用 repo 的主幹，不寫死 `main`；`knowledge: local` 或 `artifacts: local` 時，從 primary 的工作目錄讀（這些檔案不被 git 追蹤，integrator 切分支不會改到它們）；只有檔案確實會被 commit 時，才從 `origin/<主幹>` 讀。細節待問：主幹名稱從哪裡來、範圍是否包含沒有 `gh` 時交給人類（Q3 的一部分）、是否包含 launcher 第 2 波起點寫死 `main` | 開票（R2），細節題等 E481（R3）；範圍建議包含沒有 `gh` 的部分，否則採用者 repo 修完前兩層仍會卡在第三層 | 本紀錄 |
| Q5 | E480 S2 和 E482 S1 是否加一條：也要找出用 `readFile` 讀被改檔案原始文字、再用 regex 比對其中部分值的測試，一起列進 allowed paths？ | 是（E480、E482 已經實作的話，改成另開一張票）；#239 由 E482 涵蓋，E482 上線後關掉 | `2026-11-30-spec-workshop-ticket-review.md`（接在當時最後一題之後） |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-11-30 | 何時處理問題 1–6 | 延後到 E480、E481 實作結束之後再處理；這次只記錄，不開票 | |
| R2 | 2026-11-30 | E476 已上線、採用者 repo 第 1 波實際被擋之後，Q4 是否還要等 | Q4 提前處理，不等 E480–E482；其餘照 R1 延後 | R1（只限 Q4） |
| R3 | 2026-11-30 | Q4 的細節題何時問 | 等 E481（ticket-reviewer）實作完成後再問，切出的票交給審票者審；沒有獨立審票者時，spec-workshop 的細節題容易有缺漏 | R2（只限提問時間；開 bug 票的決定不變） |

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
