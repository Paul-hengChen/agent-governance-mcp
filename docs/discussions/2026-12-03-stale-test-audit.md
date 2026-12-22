# 過時測試盤點（2026-12-03）

來源：操作者在本 session 提出（無 tracker 項目）。問題原文：「SOP、憲法還有很多都有改，以前的測試是不是有些已經沒用了？」

狀態：**未切票（not ready to cut）**。操作者裁定先寫成報告；等 `specs/fanout-conductor-precheck.md` 第 2 波，以及 E499、E500、E501 三張票都做完後再重查一次，到那時才問第 8 節的細節題（裁定 1）。重查條件已成立（E499–E501 已在 v5.1.0 發布，`docs/backlog.md:624-626`；第 2 波清單已結案），**重查已於 2026-12-21 在 `main` @ `110342d0` 完成，結果見第 10 節**；第 8 節已依重查結果改寫，提問已結束（裁定 2–16），票已切（E635–E642，見文末 `## Tickets`）。

> 第 1–7 節保留 2026-12-03 的原文，數字與行號以 `23419c38` 為準；目前狀態以第 10 節為準。

本紀錄就是 `docs/discussions/2026-12-02-pin-rebaseline-no-stop.md` 開頭提到、「之後另開」的**方向 B（減少釘死的測試）**。方向 A（E499、E500：只更新比對基準時不停票）處理的是症狀；本紀錄處理的是成因。

基準：agc `main` @ `23419c38`。下文所有 `file:line` 都以這個 commit 為準，第 2 波與 E499–E501 合併後行號會位移，重查時要重新定位（第 9 節）。

---

## 1. 結論摘要

- **沒有整個檔案作廢。** 343 個測試檔中 261 個沒有任何發現，82 個檔案各有一到數處問題。
- **逐列計數約 200 處**（單一測試或單一斷言；前次口頭估「約 170」偏低，以本表為準），占 5,144 個測試約 4%。其中約 25 處只是名稱、註解或 fixture 用詞過時，不影響正確性。
- **直接因 v5 規則改動而失效的不多**：E435 已把大多數舊流程測試重新對齊。主要成因是**以票為單位寫的「鎖定測試」累積**：每張票留下「其他行不准變」「行數保持 N」「gate 有 33 個」「跟 base commit 一樣」之類的檢查，票結案後它們不再保護任何規則，只偵測「有沒有變」，並逼後續每張票重新對齊（re-pin）。
- **最需要先處理的是「根本沒在測」的約 60 處**（第 5.1–5.5 節）：它們讓人以為有保護，實際上伺服器程式怎麼改都會綠。其中一個斷言**是錯的**（第 5.1 節）。

| 類別 | 節 | 約略處數 | 嚴重度 |
|---|---|---|---|
| 斷言內容與現行規則相反 | 5.1 | 1 | 高 |
| 測的是測試自己寫的副本／算式／常數 | 5.2 | 31 | 高 |
| 每次都被跳過 | 5.3 | 2 | 高 |
| 比對兩個固定的舊 commit，永遠不會失敗 | 5.4 | 6 | 高 |
| 檢查已刪除段落「不存在」（永遠成立） | 5.5 | 20 | 中 |
| 測的程式走不到或沒有呼叫者 | 5.6 | 34 | 中（需裁定） |
| 同一個數字在多處重複寫死 | 5.7 | 33 | 中（維護成本） |
| 已結案票的凍結檢查、凍結歷史檔、舊 CHANGELOG 段落 | 5.8 | 30 | 中（維護成本） |
| 與另一個測試完全重複 | 5.9 | 24 | 低 |
| 名稱、註解、fixture 用詞過時 | 5.10 | 25 + 43 檔註解 | 低 |

---

## 2. 為什麼現在不切票

1. **第 2 波還在改測試。** `specs/fanout-conductor-precheck.md` 第 2 波的 lane 會動到本表列出的部分檔案（例如 integrator SOP 行數釘、conductor SOP 行數釘、`lane-paths` 名單），現在切票會與它們的 allowed paths 重疊。
2. **E499、E500 改變「釘死測試」的代價。** E499 讓 lane 在只需更新比對基準時不再停下找人，E500 讓 `fanout.mjs check` 不把這類改動算成越界。兩張做完後，第 5.7、5.8 節的痛點（停票）會減輕，但測試本身仍在；重查時要重新評估第 8 節 Q4 的優先度。
3. **E501** 與測試無直接關係，但同屬這一輪；等它合併後一起重查，避免分兩次跑全套。

---

## 3. 方法

### 3.1 分片

`test/*.test.mjs` 依字母序切成 5 片，各交給一個 general-purpose subagent（唯讀：不改檔、不寫 git、不呼叫 `tw_*`）。

| 分片 | 範圍（含） | 檔數 | 行數 |
|---|---|---|---|
| shard-0 | `ac-execution.test.mjs` .. `e181-pending-notes-roundtrip.test.mjs` | 69 | 29,211 |
| shard-1 | `e183-summarize-metrics-lane.test.mjs` .. `e331-git-diff-failure.test.mjs` | 69 | 18,087 |
| shard-2 | `e332-absolute-path-boundaries.test.mjs` .. `e431-test-first-server-path.test.mjs` | 69 | 15,129 |
| shard-3 | `e432-judge-report-checks.test.mjs` .. `e498-pr-auto-merge.test.mjs` | 69 | 19,382 |
| shard-4 | `e5-intake-tiering.test.mjs` .. `writestate-options-object.test.mjs` | 67 | 31,182 |

重查時用 `ls test/*.test.mjs` 重新切片即可；檔數變了不必維持同樣的邊界。

### 3.2 分類定義

| 分類 | 定義 |
|---|---|
| KEEP | 測現行行為、仍受支援的舊格式遷移路徑，或「已移除的東西不會回來」且真有可能回來的守門檢查 |
| VACUOUS（空轉） | 不論程式怎麼改都會通過：檔案或段落不存在時提早 return 或 skip；對已不存在或已改寫的段落做否定比對；迴圈的陣列已空；比對測試自己的常數；比對兩個固定 commit |
| SUPERSEDED（被取代） | 與較新的測試斷言同一件事，或鎖住某張舊票的過渡期字句，只是碰巧還成立 |
| DEAD-SUBJECT（受測對象已死） | 被測的程式、腳本或匯出在 `tools/ gates/ prompts/ schema/ bin/ scripts/ index.ts lib/ transport/ guards/` 與 `package.json` 的 `bin` 都沒有非測試呼叫者，或執行路徑已走不到 |
| MISLEADING（誤導） | 測試名稱、註解或訊息描述的已不是現行規則，斷言仍因別的原因成立 |

### 3.3 查證規則

每一列非 KEEP 的發現，subagent 都必須打開該測試並以指令查證（`ls` 路徑、grep 呼叫者、單檔執行、對 `dist/` 傾印 `ALLOWED_TRANSITIONS`、或寫一次性的 scratch 探針），不得憑猜測列入。主 session 另外親自複查了三點：第 5.1 節 `e43:82` 的斷言與 `content/const-05*.md` 的現行字句、`docs/schema-versions.md:78` 的反向遷移說明、`docs/backlog.md:543` 的 E420 範圍。

### 3.4 未做的事

- 沒有改任何檔案；每一列的「建議動作」都只是建議。
- 沒有做覆蓋率量測（例如 `c8`）。第 5.6 節的「走不到」是靠讀程式與 `ALLOWED_TRANSITIONS` 判定，不是靠覆蓋率報告。
- `test/eval/` 的行為評估不在範圍內。

---

## 4. 基準數字（@ `23419c38`）

**完整套件**（`npm test`，約 10 分鐘）：

| tests | pass | fail | skipped | todo |
|---|---|---|---|---|
| 5,144 | 5,142 | 0 | 2 | 0 |

兩個 skipped 就是第 5.3 節的 `e130` 兩個測試。

**各分片結果**：

| 分片 | KEEP 檔 | 有發現的檔 | 分片單獨執行 |
|---|---|---|---|
| shard-0 | 52 | 17 | 1,223 tests，1,221 pass，2 skip |
| shard-1 | 58 | 11 | （未回報數字） |
| shard-2 | 52 | 17 | 703 pass，0 skip（better-sqlite3 已安裝，SQLite 測試全數執行；e417 的 git 版本 skip 未觸發，git 2.50） |
| shard-3 | 47 | 22 | 680 pass，0 skip |
| shard-4 | 52 | 15 | （未回報數字） |
| **合計** | **261** | **82** | |

---

## 5. 發現

欄位：`file:line`（皆在 `test/` 下）｜測試或斷言｜分類｜證據｜建議動作。

### 5.1 斷言內容與現行規則相反（1）

| file:line | 測試／斷言 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e43-test-file-ask-at-dispatch.test.mjs:82` | `assert.match(c, /qa_review/, "the catch-all must require disclosure in qa_review")` | MISLEADING（斷言錯） | 現行 `content/const-05*.md` 的「Conditional test writing」規定揭露在 `pending_notes` 與 `qa_reports/tests_<feature>.md`，「never in `qa_review` (the judge's field)」。這個 regex 能通過，是因為禁止的那句話裡含有 `qa_review` | 改為比對 `tests_<feature>.md` 與 `never in \`qa_review\`` |

### 5.2 測的是測試自己寫的副本、算式或常數（31）

**(a) 發版邏輯的副本（18）**

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `release-staging.test.mjs:1352, 1366, 1373, 1384, 1395, 1409, 1425, 1439, 1487, 1513, 1520, 1551, 1601, 1628, 1646, 1664, 1679, 1705` | 「E49/E50 step 7a …」（code 推導、guard flags、union、moves） | VACUOUS | 呼叫的是同檔 1189–1322 行自己定義的 `codeFromFilename`、`deriveCodesFromWorkingTree`、`deriveGuardFlags`、`deriveCodesUnion`、`resolveMoves`，從未呼叫 `scripts/release.mjs`。真正的匯出（`codeFromBasename`、`deriveCodes`、`classifyArchiveTree`、`planArchiveMoves`，`scripts/release.mjs:419-439`）已在 `e394-release-script.test.mjs:1065-1120` 測過 | 把 1487 的 14 列檔名矩陣與 1520 的 guard 矩陣改指向 `REL.*` 匯出；其餘刪除 |

**(b) 遷移鏈的副本（5）**

測試先呼叫 `_clearRegistryForTests()` 清空真正的遷移登記，再自己重新登記 17 個 lambda，所以「不會植入某欄位」「欄位保留」之類的主張在構造上必然成立。`e114` 第 67 行是使用真實登記的正確寫法，可以照抄。

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `cut-approval-gate.test.mjs:423` | M1 (E435): v4→v5 stamp-only，鏈走到 17 | VACUOUS | 428–446 行為自寫 lambda | 改用真實登記 |
| `cut-approval-gate.test.mjs:458` | M2 (E435): v4→v5 保留所有欄位 | VACUOUS | 463–480 行為自寫 lambda | 改用真實登記 |
| `dispatch-pins.test.mjs:174` | M3 (E435): v7→v10 各步驟純粹 | VACUOUS | 註解說「pins schema/migrations-handoff.ts」，但 178 行清空登記、179–195 行重登 lambda | 改用真實登記 |
| `e23-evidence-schema.test.mjs:260` | AC2-1 (E435): v12 fixture 遷移不植入 evidence_schema | VACUOUS | 266 行清空登記後登記 17 個自寫 `up()`；真實鏈已在 `handoff-migration.test.mjs:550` 測過 | 刪除 |
| `e23-evidence-schema.test.mjs:306` | AC2-2 (E435): 「real v12 handoff file (via parseHandoff, real registry)」 | MISLEADING | 它在 AC2-1 之後執行，而 AC2-1 清空的登記沒有還原（`schema/versions.ts:105`）。scratch 探針（先登記 stub，再對 v12 檔呼叫 `parseHandoff`）得到 stub 的 `evidence_schema: 99`，所以「real registry」在依序執行時是假的 | 刪除，或在它之前重新 import 遷移以還原登記 |

> 同一模式（`_clearRegistryForTests()` 後不還原）也出現在 `dispatch-pins`、`schema-versions`、`success-metrics`、`cut-approval-gate`；這次只確認了 e23 有洩漏，其他四檔重查時要用同樣的探針檢查。

**(c) 只比對本地算式（5）**

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `qa-flow.test.mjs:579` | AC-11: qa_round 第 4 輪跨越判斷從 prev<3 觸發 | VACUOUS + MISLEADING | 只比較兩個本地布林式，沒呼叫伺服器；`qa_round` 已於 E435 移除 | 刪除 |
| `qa-flow.test.mjs:591` | AC-11: 超過上限時不觸發 | VACUOUS + MISLEADING | 同上 | 刪除 |
| `qa-flow.test.mjs:606` | AC-12: review_round 從 prev<3 觸發（外部遞增） | VACUOUS | 本地恆真式；真正的判斷（`>= 4 && < 4`，`tools/handoff-orchestrator.ts:1388`）沒被呼叫 | 刪除，或改成驅動 `handleUpdateState` |
| `visual-gate-e2e.test.mjs:127` | AC-6: 第 6 輪哨兵，prev<5 | VACUOUS | 只算 `next >= 6 && prev < 6` | 刪除 |
| `visual-gate-e2e.test.mjs:142` | AC-6: 超過上限 | VACUOUS | 同上 | 刪除 |

**(d) 比對測試自己的常數（3）**

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e340-task-list-exception.test.mjs:24-26` | AC-E340-1：條款不提 docs/ specs/ test/… | VACUOUS | 迴圈檢查的是測試自己的 `CLAUSE` 字串，不是檔案 | 刪除迴圈（:22 的逐字檢查保留） |
| `e355-integrator-generic-wording.test.mjs:71` | AC-E355-4：`W9_LOAD.includes("E238 …")` | VACUOUS | 檢查自己的常數；附錄文字已在 :63 釘住 | 刪除該斷言 |
| `e443b-served-text.test.mjs:66` | A2-19：launcher 重跑時機 | VACUOUS | `COPY.launcher.includes(...) && !COPY.launcher.includes(...)` 檢查的是測試自己的常數 | 刪除該斷言 |

### 5.3 每次都被跳過（2）

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e130-lane-default.test.mjs:143` | AC4：content/** 以外零程式碼改動 | VACUOUS | `git rev-parse --verify '121ddc8^{commit}'` 在完整 clone 中失敗（2026-09-28 的歷史重置後已不存在）；執行輸出 `# SKIP HISTORY-DEPENDENT AC SKIPPED` | 刪除 |
| `e130-lane-default.test.mjs:277` | AC14：每條改動路徑都在 owned-files 內 | VACUOUS | 同一段 `121ddc8..5896bdd` 不可達 | 刪除 |

### 5.4 比對兩個固定的舊 commit（6）

兩邊都從固定 commit 讀（`textAt(BASE_SHA/END_SHA)`、`git archive`、`ls-tree LANE_END_SHA`），而那些 commit 永遠不會變，所以以後怎麼改都不會變紅；唯一會變的是在淺層 clone 中被跳過。

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e433-test-first-rules.test.mjs:517-540` | AC9 區段尾：BASE_SHA 與 END_SHA 的 registry | VACUOUS | 149–154 行兩邊都讀固定 commit（皆可達） | 刪除區段那一半；528–530 的即時提示斷言保留 |
| `e433-test-first-rules.test.mjs:585-602` | AC12 尾：未動檔／dist diff | VACUOUS | `changedBetween(BASE_SHA, END_SHA)` | 刪除尾段 |
| `e433-test-first-rules.test.mjs:623-635` | AC13 尾：lane-protocol 行差 | VACUOUS | `BASE_LP`／`END_LP` 都來自固定 commit 的 `git archive` | 刪除尾段 |
| `e434-reviewer-visual.test.mjs:455-461` | AC2 尾：code-reviewer SOP 去掉 step 6a 等於 base | VACUOUS | `textAtEnd` 讀固定的 `LANE_END_SHA`（137 行） | 刪除尾段 |
| `e434-reviewer-visual.test.mjs:759-762` | AC10 尾：registry digest 等於 base | VACUOUS | `registryFrom(textAtEnd("dist/gates/registry.js"))` | 刪除尾段 |
| `e434-reviewer-visual.test.mjs:801-806` | AC13 尾：凍結路徑／dist blob 等於 base | VACUOUS | `blobs()` 對 `LANE_END_SHA` 跑 `ls-tree`（163–170 行） | 刪除尾段 |

### 5.5 檢查已刪除段落「不存在」（20）

這些否定比對所針對的字句或段落已被後來的票整段刪除，不可能意外回來，所以永遠成立。

| file:line | 測試／斷言 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e20-e21-crash-resilience.test.mjs:76, 112, 145`（斷言在 83、119、150） | QA-E21-2／SR-E21-2／CROSS-1「…passes no bookkeeping argument」 | VACUOUS | E419 已移除 `bookkeeping_write`；content/ tools/ gates/ prompts/ index.ts 0 筆；`e419-retired-write-mechanisms.test.mjs:63` 已守 schema | 刪除 `!includes("bookkeeping_write")` 子句，標題拿掉「no bookkeeping argument」 |
| `e20-e21-crash-resilience.test.mjs:94, 132`（斷言在 101、139） | `!/administrative\|untouched\|file-mode only/` | VACUOUS | 描述的是已移除的 bookkeeping write，兩份 SOP 皆 0 筆 | 刪除否定子句 |
| `context-budget.test.mjs:216` | AC3：lite 不含 chain-only（fence 那一半） | VACUOUS | `<!-- chain-only:start -->` 只在 `content/const-06-chain-31-head.md`，該片段標 `chain`（`prompts/constitution-manifest.ts:24`），lite 根本不可能含它 | 刪除這一個斷言 |
| `e178a-integrator-role.test.mjs:424` | AC16：過渡期的 `.claude/commands/integrator.md` 已撤 | VACUOUS（一半） | 檢查一個早已刪除的檔案仍不存在；`git ls-files .claude` 那一半才是真的守門 | 只保留 ls-files 那一半 |
| `qa-flow.test.mjs:622`（在 613 的測試內） | doesNotMatch「⛔ Round 4 … no further QA allowed」 | VACUOUS（單行） | tools gates prompts content 皆 0 筆 | 刪除這行，保留正向那一半 |
| `pixel-perfect-visual-compare.test.mjs:48` | AC-2：QA SOP 沒有 Phase 1.5 視覺步驟 | VACUOUS | E433 已改寫 `skill-qa-engineer.md`；`Phase 1.5`、`skill-qa-visual` 在 content 0 筆 | 刪除 |
| `pixel-perfect-visual-compare.test.mjs:118` | AC-6：qa SOP 沒有視覺分支 | VACUOUS（2 行 doesNotMatch） | 同上；只有 126–127 行的 `existsSync` 有作用 | 保留兩個 exists 斷言，其餘刪除 |
| `qa-visual-skill-split.test.mjs:53` | AC-2：v3.8.2 inline Phase 1.5 區塊已移除 | VACUOUS | SOP 已整份改寫（E433） | 刪除 |
| `qa-visual-skill-split.test.mjs:69` | AC-3：qa SOP 不再有 lazy-load hook | VACUOUS（3 個中的 2 個） | 同上；只有 `VISUAL_EVIDENCE_MISSING` 那個有作用 | 刪除 2 行 doesNotMatch |
| `reviewer-completed-tasks-gate.test.mjs:90`（在 72 的 FM1 內）、`:254`（在 226 的測試內） | doesNotMatch `REMOVED_LEDGER_CODES` | VACUOUS（單行） | 兩個代碼在 tools/gates/prompts/schema/bin/scripts/lib/index.ts/content/dist 皆 0 筆；登記表不含它們已由 `error-code-contract.test.mjs:127` 釘住 | 刪除這 2 行 |
| `phase-0-5-sop.test.mjs:68-69`（在 62 的測試內） | doesNotMatch `visual_split` | VACUOUS（單行） | content tools 0 筆；正向逐字釘住已撐起整個測試 | 刪除這 2 行 |
| `e440-current-rule-wording.test.mjs:24` | site 1：qa SOP 不含 Phase 1.5 延後說明／「is REMOVED」 | VACUOUS | content/ 0 筆；「is REMOVED」也在 e440:63 全域檢查 | 刪除 |
| `e438-origin-fenced-labels.test.mjs:95` | site 35：qa SOP 不含 v3.14.0／Phase 1.5 | VACUOUS | E433 已刪除的段落（93 行註解有說明） | 刪除 |
| `e438-origin-fenced-labels.test.mjs:102` | site 36：不含「Visual Widgets shape checklist」 | VACUOUS | 已刪段落的舊句 | 刪除 |
| `e438-origin-fenced-labels.test.mjs:108` | site 45：不含「(pre-E3)」 | VACUOUS | 它清理的 Phase 3.5 那行已不存在 | 刪除 |

### 5.6 測的程式走不到或沒有呼叫者（34）

**(a) 視覺輪數計數器（10）**——E435 之後沒有任何轉移能走到 `qa-engineer:FAIL` 或 `qa-engineer:PASS` 的後繼（對 `dist/` 傾印 `ALLOWED_TRANSITIONS` 確認），`tools/transitions.ts:659-662` 也註明「these branches are dormant (E420 owns the visual family)」。`VISUAL_ROUND_EXCEEDED` 的上限測試對舊版遷移來的 handoff 仍然有效，**不在此列**。

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `visual-gate-e2e.test.mjs:110` | AC-6 (E435)：prev=5 跨上限時第 6 輪哨兵觸發 | DEAD-SUBJECT | 輸入是 qa-engineer FAIL | 隨 E420 刪除 |
| `visual-round-transitions.test.mjs:23, 38, 51, 61, 180, 195` | AC-8／AC-11：`(qa-engineer, FAIL)` + `visual_fail:` → 遞增／保持／重設／token 偵測 | DEAD-SUBJECT | 同一條走不到的分支（`tools/transitions.ts:663-668`） | 隨 E420 刪除 |
| `success-metrics.test.mjs:302` | E8-C3：`visual_rounds_total` 只在 `visual_fail:` 時增加 | DEAD-SUBJECT | 同上（`tools/transitions.ts:692-695`） | 隨 E420 刪除 |
| `visual-round-transitions.test.mjs:130, 144` | AC-9：visual_round 3/4/5 時 sr→pm 分流升級 | MISLEADING（恆真） | `validateTransition` 在 visual_round 0 時 sr-engineer→pm 就回 null，輪數不起作用；分流規則已於 E434 撤除，`visual_split` 在 content tools 0 筆 | 刪除 |

**(b) 反向遷移（21）**——`migratePrimaryReverse`、`migrateFeatReverse`、`migrateLaneToFlat` 在 tools/ gates/ prompts/ schema/ bin/ scripts/ index.ts lib/ 都沒有呼叫者。`docs/schema-versions.md:78` 自己寫明「`migrateLaneToFlat` exists in `tools/lane-migrate.ts` (it backs the reversibility tests) but no tool or CLI calls it」；`:120` 描述了 `migratePrimaryReverse` 用 receipt 防止覆蓋已修改內容的設計。**刪測試之外，是否連程式一起刪是待裁問題（第 8 節 Q2）。**

| file:line | 測試 | 分類 | 建議動作 |
|---|---|---|---|
| `e125a-lane-local-ledgers.test.mjs:389, 407, 422, 435` | AC7a／AC7b：經 reverse 的往返 | DEAD-SUBJECT | 依 Q2 |
| `e125a-lane-local-ledgers.test.mjs:461, 476, 492, 506, 529, 542` | AC8：reverse 拒絕… | DEAD-SUBJECT | 依 Q2 |
| `e125c-index-compaction.test.mjs:99, 124, 144, 170, 201, 224, 249, 335, 413` | AC1–AC5、AC6 double、AC10、F2（reverse） | DEAD-SUBJECT。AC10 說讀「repo's committed」檔，實際讀的是凍結 fixture（`readCommitted`，:78） | 依 Q2；同檔只走正向的 AC6（:286、:299）與 AC11（:366）為 KEEP |
| `e123b9-lane-flip.test.mjs:330`（以及 :414 的 reverse 段） | AC8 Round 1/2：`migrateLaneToFlat` 往返 | DEAD-SUBJECT（一半） | 刪除 reverse 段／Round 1；Round 2 的正向放置斷言（:403-410）保留 |

**(c) 沒有呼叫者的匯出（3）**

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e259-comment-scan-brace.test.mjs:27` | AC1：`isScannablePath` 接受所有 D2 副檔名… | DEAD-SUBJECT（僅匯出） | `isScannablePath`（`tools/comment-scan.ts:181`）只有測試呼叫；掃描器直接呼叫 `langForPath`（:279）。規則本身仍經該包裝生效 | 改為呼叫 `langForPath(...) !== null` |
| `e422-ticket-file.test.mjs:230` | (AC4) `deepEqual(TICKET_STATUSES, [...])` | DEAD-SUBJECT | `TICKET_STATUSES` 只有 `tools/ticket-file.ts:38` 的宣告；解析器在 :86 寫死字串 | 刪除該斷言，或讓解析器改用此常數 |
| `e422-ticket-format-doc.test.mjs:75` | (AC8) `TICKET_STATUSES.length === 3` | DEAD-SUBJECT | 同一個沒用到的匯出，所以這行其實沒檢查文件與解析器一致 | 刪除該斷言（或同上，讓解析器用常數） |

### 5.7 同一個數字在多處重複寫死（33）

每多一個 gate、每次 schema 升版、每次 SOP 加一行，都要改所有這些檔案，覆蓋率卻沒有增加。建議每個事實只留一個標準測試（第 8 節 Q4）。

| 事實 | 標準測試（建議保留） | 重複處（建議刪除該斷言或測試） |
|---|---|---|
| `GATE_REGISTRY.length === 33` | `error-code-contract.test.mjs:121` | `e419-retired-write-mechanisms.test.mjs:75`、`e424-per-scenario-acceptance.test.mjs:410-411`、`e432-judge-report-checks.test.mjs:672-674`、`e434-reviewer-visual.test.mjs:796-797`、`e448-judge-evidence-checks.test.mjs:232-233`（保留 SQLite 那一半）、`e462-stale-comments-wording.test.mjs:644`、`e431-test-first-server-path.test.mjs:783`、`e26`:79、`e308`:96 等。廣義 grep 共 12 個檔案 |
| pipeline 17 步（名稱與順序） | `e35-pipeline-order.test.mjs:57, 63` | `e431-test-first-server-path.test.mjs:803-812`、`e419:75`、`e424:410-411`、`e432:684-685`、`e434:796-797`；`e35-pipeline-order.test.mjs:119-122` 那個迴圈因 :75、:110 已逐步釘死而不可能單獨失敗 |
| `CURRENT_VERSIONS.handoff === 17`／`config === 2`／sqlite 2 | `schema-versions.test.mjs:24, 31, 34` | `e22-stale-notify.test.mjs:485`、`e291-start-link-locations.test.mjs:466`、`stale-dispatch-detection.test.mjs:745`、`skill-evolution-v3.11.test.mjs:74`（對原始碼跑 regex）、`e432:684-685`、`e435-remove-old-path.test.mjs:186`；repo 內共 13 個檔案 |
| v18 handoff 拒讀（refuses-loud） | `handoff-versioning.test.mjs:261, 287` | `success-metrics.test.mjs:185`、`stale-dispatch-detection.test.mjs:480`（註解還寫「CURRENT is now 16 (E431)」）、`handoff-migration.test.mjs:466`、`dispatch-pins.test.mjs:139` |
| qa SOP ≤ 18,500 bytes（現況 12,764） | `qa-visual-skill-split.test.mjs:104` | `e380-qa-suite-result-sop.test.mjs:46`、`e391-prompt-audit-stale-facts.test.mjs:97`、`e329-integrator-sop-followups.test.mjs:143-146`（其中 :146 是在檢查**另一個測試檔**的原始碼含「18500」） |
| CLAUDE.md 251 行 | 無需保留（`e436` 已釘個別行號） | `e432:687-689`、`e443b-served-text.test.mjs:116`、`e481-ticket-reviewer.test.mjs:530` |
| `skill-integrator.md` 269 行 | `e410-task-alias-content-tail.test.mjs:70`（唯一真的依賴行位置的測試） | `e466-integrator-sop.test.mjs:54`、`e472`:122、`e473`:84、`e474`:85、`e482`:103（共 7 個檔案釘此數） |
| `skill-conductor.md` 41 行 | 無需保留（第 10 行內容檢查已足夠） | `e474`:201、`e476-origin-main-reads.test.mjs:185`、`e488-sop-reads.test.mjs:32` |
| `package.json` 與 `index.ts` 版本一致、semver | `scripts/check-version.mjs`（每次 `npm test` 經 prebuild 執行）與 `check-version.test.mjs` | `baseline-manifest-gate.test.mjs:620, 644`、`subagent-templates.test.mjs:455` |
| e295 AC11 的三行 registry 檢查 | `e308-single-source-tier-enum.test.mjs:72`（E303-AC11a） | `e295-hop-cap-and-sop-halves.test.mjs:136`（保留 coord-02 檢查，刪掉重複的三行） |

### 5.8 已結案票的凍結檢查、凍結歷史檔、舊 CHANGELOG 段落（30）

這類檢查原本用來確認「這張票沒動到範圍外的東西」，票結案後就成了變更偵測器；許多檢查的註解裡已記錄被後續票重新對齊多次。

| file:line | 測試 | 分類 | 證據 | 建議動作 |
|---|---|---|---|---|
| `e164-e167-content.test.mjs:52-190`（11 個測試） | AC1–AC4 [E394 re-pin] 的歷史那一半 | SUPERSEDED | `STEP_8B`／`STEP_8C`／`STEP_9A`／`HISTORY` 讀的是 `specs/release-sop-history.md`，該檔只在 610bc696 寫過一次，之後從未修改；同測試中 SOP 與腳本那一半是真的 | 刪除歷史那一半 |
| `e166-template-defers-staging.test.mjs:56`（尾） | T-E166-01c：歷史保留錨點 | SUPERSEDED | 同一份凍結歷史檔 | 刪除尾段 |
| `e130-lane-default.test.mjs:261`（尾） | AC11：歷史保留 post-E125a 說明 | SUPERSEDED | 同上 | 刪除歷史那一半 |
| `e18-write-provenance.test.mjs:333`（尾） | CONTENT-3：歷史保留 E18 那行 | SUPERSEDED | 還要求凍結歷史檔含已移除的 `STAMP_PROVENANCE_SUSPECT` | 刪除歷史那一半 |
| `baseline-manifest-gate.test.mjs:670, 680, 692, 704` | AC-10：CHANGELOG `[3.40.0]` 標題／提及 | SUPERSEDED | 釘 3.40.0 的發行說明；三個「mentions」斷言搜的是整份檔，不是 `[3.40.0]` 段落 | 刪除 |
| `e118-reviewer-ac-completeness.test.mjs:141` | AC5：舊條目與 BASE 11fcd6b 的 sha256 相同 | SUPERSEDED | 舊票「不准動其他條目」的範圍檢查，現在只是凍結 7 行 SOP | 刪除 |
| `e118-reviewer-ac-completeness.test.mjs:188` | AC6：範例等於 BASE 加 3 行 | SUPERSEDED（一半） | 與 BASE 範例的位元組相等也是範圍凍結；標題順序那一半是現行規則 | 只保留標題／列的斷言 |
| `e445-spec-workshop-questioning.test.mjs:257` | AC10：未動段落與 base 逐位元組相同 | SUPERSEDED | 同一份 SOP 的第二個凍結（`BASE_SOP`），已為 E428／E480／E462 重新對齊（25、54、110、127 行） | 刪除（或兩個凍結只留一個） |
| `e445-spec-workshop-questioning.test.mjs:168`（部分） | AC1：短式與 base 逐位元組相同 | SUPERSEDED | 已被 e445:257 的剩餘檢查涵蓋 | 保留標題／步驟數檢查，刪除位元組比對 |
| `e462-stale-comments-wording.test.mjs:702` | AC6：spec-workshop SOP 其他行都不變 | SUPERSEDED | 整份快照（`FROZEN_SW_SOP`），已為 E428／E480／E481 重新對齊（129–131 行），與 e445:257 重複 | 刪除 |
| `e462-stale-comments-wording.test.mjs:354` | AC1 保留字：HOP_CAP 註解、mapping 註解逐位元組相同 | SUPERSEDED | 它自己的說明指出其他測試讀這些行：`e431:822`（HOP_CAP）與 `error-code-contract:516`（mapping） | 刪除 |
| `e462-stale-comments-wording.test.mjs:376` | AC1：不新增提到 chain_path 的行 | SUPERSEDED | `e435-remove-old-path.test.mjs:230` 已禁止 tools/gates/schema/content 出現 chain_path；只有 `docs/migration-v5.md` 那幾行是獨有的 | 只保留 migration guide 那幾行 |
| `e453-served-text-v5.test.mjs:478` | AC25：每個 content 檔引用的 gate code 與 base 相同 | SUPERSEDED | `error-code-contract:516` 已檢查現行的 mapping 與引用點一致；這個逐檔凍結多一處要重新對齊 | 刪除 |
| `e453-served-text-v5.test.mjs:515` | AC27：TOOL_REGISTRY 形狀等於 base | SUPERSEDED | 結案票範圍（「只改 description」）的凍結，已為 E481 重新對齊（186 行） | 刪除 |
| `e428`（整份 `skill-integrator.md` 與 `skill-spec-workshop.md` 去掉 E428 文字後的 sha256） | — | SUPERSEDED | 註解記錄已被後續票重新對齊 9 次；現在只偵測檔案有沒有變 | 刪除，或改成檢查 E428 的具體規則字句 |
| `compose-equivalence.test.mjs:137` | 15 個片段串接 === 已退役的 monolith | SUPERSEDED | `constitution-monolith.txt` 由同一批片段重新擷取（`scripts/capture-constitution-golden.mjs:154`，已重擷 25 次），等於原始片段快照，與 :81 的 `-fd` golden 重疊 | 刪除，或改名為「raw fragment snapshot」 |
| `e178a-integrator-role.test.mjs:438`（尾） | AC17：skill 檔數更新為 15 | SUPERSEDED | 用 regex 讀 `test/skill-frontmatter.test.mjs` 的原始碼找 `files.length, 15`，等於在測另一個測試 | 刪除尾段 |
| 其他行號／整檔雜湊釘 | `e413-pm-question-batch-inline` 釘 `skill-pm.md` 109、111 行；`e392`、`e408` 釘 template 第 9 行 | SUPERSEDED（待重查時逐一判斷） | 改到這些檔案的票都要重新對齊 | 重查時判斷是否改為內容檢查 |

### 5.9 與另一個測試完全重複（24）

| file:line | 測試 | 重複對象 | 建議動作 |
|---|---|---|---|
| `e32-e33-gate-hardening.test.mjs:268` | P6b (E435)：completed_tasks=[A] + review_task_ids=[B]，以 qa-engineer 簽 | 現在在第一步就是 TRANSITION_REJECTED，與 C2（e32:173）相同；原本要探測的「judge 寫入帶未有證據的 review_task_ids」已不再被執行 | 改寫為 code-reviewer 自迴圈、review_task_ids=[B]、無 review_reports；或刪除 |
| `e258b-comment-scan.test.mjs:244` | AC8：`isScannablePath` 大小寫敏感 | `e259-comment-scan-brace.test.mjs:27` 涵蓋所有情況 | 刪除 |
| `e433-test-first-rules.test.mjs:502-513` | AC9：mapping 註解與引用點一致 | `error-code-contract.test.mjs:516` | 刪除區塊 |
| `e434-reviewer-visual.test.mjs:729-734` | AC10：mapping 列與引用點一致 | 同上 | 刪除區塊 |
| `e441-tool-description-contracts.test.mjs:80` | AC6：六個描述都不含 specs/、MANDATORY… | 同檔 AC3（:53）已斷言六個描述完全相等，AC3 通過時 AC6 不可能失敗 | 刪除 |
| `e449-verify-before-asserting.test.mjs:88` | AC5：C-E449 出現一次、§7 在 8 種模式與 hook 中不變 | `compose-equivalence.test.mjs:81` 的 golden 涵蓋同樣模式；11/11 份憲法 golden 都含該行 | 刪除（或只留位置檢查） |
| `e457-doc-numbers.test.mjs:60`（部分） | AC13：「17-step」「33 gate」字面行 | 同檔 AC15（:99）以即時數字檢查所有數量敘述 | 只保留「不寫測試數」那個檢查 |
| `e476-origin-main-reads.test.mjs:182` | S3：SOP 說讀取「from origin/main」 | 已重新對齊為 E488 文字（:40），與 `e488-sop-reads.test.mjs:29` 相同；SOP 現在寫的是 `origin/<target>`（同時 MISLEADING） | 刪除 |
| `e443b-window.test.mjs:290`（部分） | A2-17：Unknown command，1 個舊式 + 3 個新式重送 | 已為 E477 重新對齊（:292），與 `e477-slash-fallback:88` 相同；釋放 slot 與 10 秒間隔的檢查是獨有的 | 刪除 slash 序列那一半 |
| `e380-qa-suite-result-sop.test.mjs:30` | PASS 行列出每個 feature task… | e380:26 的逐位元組相等已涵蓋 | 刪除 |
| `e380-qa-suite-result-sop.test.mjs:36`（PASS 行那部分） | 填 qa_suite_result… | 同上 | 只保留拒絕列的檢查 |
| `e391-prompt-audit-stale-facts.test.mjs:114` | AC-G2-03：Testing changes 不含通過數 | `suite-result:` 出現一次已在 `e395:84`；`/1633\|at v3\.94\.0/` 已被 e391:154 的一般禁令涵蓋 | 刪除 |
| `e393-builder-judge-core.test.mjs:101` | AC-B11：adapter 那行等於 CLAUDE.md 那行 | `e395:96`（AC-E395-7）斷言同兩行相等並逐字釘住「§3 builder != judge」 | 刪除，或只留 `!§3.2` 檢查 |
| `e393-builder-judge-core.test.mjs:134` | (AC-C) `` !qe.includes("`qa_round` cap") `` | 被下一行 :135 的 `!/qa_round\|QA_ROUND_EXCEEDED/` 蘊含 | 刪除該斷言 |
| `e409-lite-write-tool-facts.test.mjs:55` | lite 那行說明 gated 與 SOP-forbidden 的區分 | `e391:73`（AC-G2-11）斷言同一字串只出現一次 | 兩者擇一刪除 |
| `e413-pm-question-batch-inline.test.mjs:27` | 第 109 行沒有 AskUserQuestion | :19 已逐位元組釘住動作文字，:35 釘住觸發與理由欄 | 刪除 |
| `constitution-deliverable-guard.test.mjs:161` | A4：沒有「authored under the qa chain」 | :140 的測試已斷言執行條款不提 qa 角色；此字句已被改寫兩次 | 刪除 |
| `feature-split-lifecycle.test.mjs:65` | AC6：gate 段落在 ~550 預算內 | `feature-scope-gate.test.mjs:72`（AC5）同段落同上限 | 刪除 |
| `pixel-perfect-visual-compare.test.mjs:138` | 回歸：QA SOP 步驟編號 1..8 | 與 `qa-visual-skill-split.test.mjs:80` 逐位元組相同 | 刪除其一 |
| `pixel-perfect-visual-compare.test.mjs:57, 87` | AC-3 六類／AC-4 路由 | 與 `qa-visual-skill-split.test.mjs:20`（AC-1）同檔同釘 | 合併後刪除 |
| `qa-visual-skill-split.test.mjs:111` | AC-6：合併 qa+visual 文字後視覺契約可達 | 同檔 AC-1（:20）；加上 QA_PATH 文字已無貢獻 | 刪除 |
| `p0-onboarding-lite-default.test.mjs:143` | REGRESSION (E34)：不會植入沒有邊的 handoff | AC3（:132）斷言沒有 handoff 時，`if (existsSync)` 分支無法執行；else 分支只檢查 `null:null` 是邊 | 刪除，或併入 AC3 |
| `agc-adapters.test.mjs:823`（claude.md 那一半） | E101：judge-dispatch 義務同時點名 code-reviewer 與 qa-engineer | 把 qa-engineer 當成 judge（同時 MISLEADING）；它的 claude.md regex 比 :847 的整句檢查弱 | 改名；刪除 claude.md 那一半，保留 codex／antigravity 那一半 |
| `e329-integrator-sop-followups.test.mjs:144-146` | AC-E327-2：qa SOP 在位元組上限內 | 見 5.7 | 刪除 143–146 行（保留 §3 檢查） |

### 5.10 名稱、註解、fixture 用詞過時（約 25 處，另有 43 檔的共用註解）

不影響正確性，但讀者會被誤導。

| 位置 | 問題 | 建議動作 |
|---|---|---|
| `e23-evidence-schema.test.mjs:85, 443`、`e28-shrink-warning.test.mjs:43`、`e32-e33-gate-hardening.test.mjs:44`、`e38-next-role-lookahead.test.mjs:49-51`、`ac-execution.test.mjs:235` | 註解說 `forceSeedStamp` 用來避開 `STAMP_PROVENANCE_SUSPECT`；該檢查已於 E419 移除（`e419:100` 斷言手寫 stamp 不再阻擋寫入） | 改註解：stamp 只為了可重現 |
| 共 43–44 個檔案 import `test/e148-seed-stamp.mjs` | helper 開頭已更新，各呼叫端註解仍寫舊理由（shard-4 另有 8 檔） | 重查時一次改完 |
| `compose-equivalence.test.mjs:81, 125, 130`（10 個測試） | 名稱寫「byte-identical to pre-refactor golden」，但 golden 每次改內容都重擷（例：090115b4、f958a71d），其實是目前輸出的快照 | 只改名 |
| `context-budget.test.mjs:771, 1144` | 註解「S2 (qa_round loop)」；:775 的哨兵現在是 `sr_return` 那句（E433）。另有「Span-A/B fence」等舊 strip 模型用語 | 只改註解 |
| `cut-approval-gate.test.mjs:292` | R5：fixture 寫 `lastAgent: "qa-engineer", status: "FAIL"`，是 v5 不允許的狀態；被測的重設行為仍有效 | 改名為 judge FAIL，fixture 改為 code-reviewer |
| `constitution-deliverable-guard.test.mjs:125` | 訊息引用 `tools/evidence-file.ts:342`，陣列實際在 `gates/visual.ts:303` | 修正訊息 |
| `e297-main-protected-sop.test.mjs:128` | 標題說「fable is a valid tier and the integrator SOP recommends it」，:131 斷言的是 `"opus"` | 只改名 |
| `e360-qa-visual-review-task-ids.test.mjs`（檔名） | 內容讀 `content/skill-reviewer-visual.md`；開頭註明「file name kept, D20」 | 改檔名 |
| `e412-qa-visual-template.test.mjs`（檔名） | 測的是 `templates/claude-code-agents/reviewer-visual.md`；qa-visual template 已不存在 | 改檔名 |
| `e380-qa-suite-result-sop.test.mjs:3-5` | 開頭說「The PASS line of the qa SOP is the only place qa is told」，內容讀 `skill-code-reviewer.md`，:42 還斷言 qa 不寫 PASS | 改開頭註解 |
| `qa-visual-skill-split.test.mjs:154` | 標題說 `skill-qa-visual.md` Step A.0（檔案已刪），實際讀 `skill-reviewer-visual.md`；且「AC-2」與 :53 的 id 重複 | 只改名 |
| `e434-reviewer-visual.test.mjs:375, 641` | AC6–AC9 fixture 帶 `chainPath: "test-first"`，tools/ gates/ schema/ 沒有 `chainPath`，選項被靜默忽略；標題寫「test-first feature」 | 刪除 `chainPath`，改名 |
| `e432-judge-report-checks.test.mjs:365` | AC9「unmarked lanes (qa PASS sections) … identically to base」：chain_path 標記已不存在，每個 lane 都是「unmarked」，實際測的是 v5 前的 qa-engineer PASS 報告（`tools/lane-status.ts:269`） | 只改名 |
| `e284`:129、172、332，`e292-external-deps`:63，`e137-rag-render`:37，`e178b-cut-prereview`:79 | fixture 用 qa-engineer PASS 或 `qa_round: 0` 當資料；對渲染無害但讀起來混亂 | 改為 code-reviewer／拿掉 `qa_round` |

---

## 6. 查過並保留（重查時不必再查）

- **舊格式 fixture 的遷移**：帶 `qa_round`、`chain_path`，或 `schema_version` 為 13、15、16 的 handoff（e23 AC1-*、`e31`:43、`e312`:27／95、e431 的 v15 遷移），仍受懶遷移支援。
- **舊路線與舊代碼被拒絕或剝除**：`e32` C2、`e295` AC2、`e230` AC2、e431、`e394-release-script`:1271、`e405-release-runner`:288、`e394-release-sop`:378。
- **舊遙測資料**：`e26` U2、DE5 餵入含已移除代碼與 `qa_rounds` 的歷史遙測與 metrics，確認統計不崩潰。
- **`qa-engineer:PASS`／`:FAIL` 離開鍵**：`tools/transitions.ts:293`、`:297` 仍存在（已停在那兩個狀態的舊 handoff 還能離開），所以 `e431:466` 的 legacy exit 檢查有效。
- **`composeSkill("skill-coordinator.md")`**：用於 shard-2 的 7 個檔案；它是 `prompts/skill-manifest.ts:27` 登記的邏輯名稱，不是不存在的檔案。
- **`e236` AC-E236-7** 以「qa-engineer」簽名，但開頭註明簽名者在此只是資料。
- **所有被 import 的腳本**（fanout、check-bookkeeping、verify-release、lane-status、merge-invariants、mailbox-watch、test-lock、summarize-metrics、agc-init 等）都還有正式呼叫者（package.json、GitHub workflows 或 content SOP）。
- **`VISUAL_ROUND_EXCEEDED` 上限測試**：對舊版遷移來的 handoff 仍有效。

---

## 7. 模式與根因

1. **以票為單位的鎖定檢查會累積。** 每張票的 qa 習慣寫「範圍外不准變」（對 base 的位元組或雜湊比對、行數、gate 數），用來證明這張票沒越界。這在票的 lane 裡有意義；票合併後，它就永遠留在套件裡，下一張碰到同一檔案的票就得重新對齊。e428 已被重新對齊 9 次，e445、e462 各有多次記錄。
2. **重新對齊時保留舊標題。** E435 的重新對齊常常只改斷言、不改標題與註解，或斷言因較早的 gate 而提早失敗（e32 P6b）。重查時，標 `(E435)` 且斷言 `TRANSITION_REJECTED` 的測試值得逐一看是否還在測原本的東西。
3. **用副本代替真實程式。** 發版邏輯（release-staging）、遷移鏈（`_clearRegistryForTests` 後自寫 lambda）、輪數判斷（本地算式）都出現「把要測的邏輯抄進測試」的寫法，被測的正式程式怎麼改都不影響結果。
4. **共用 helper 的理由過期。** `forceSeedStamp` 是 E148 為了避開 E419 已移除的檢查而加的；功能仍在（讓 stamp 可重現），理由卻散落在 40 多個檔案的註解裡。
5. **測試寫入的狀態不受 v5 規則約束。** fixture 可以寫出 v5 不允許的狀態（qa-engineer PASS／FAIL、`chainPath`），伺服器不會拒絕直接 seed 的檔案，所以這些 fixture 不會自己暴露出來。

這些成因與 `docs/discussions/2026-12-02-pin-rebaseline-no-stop.md` 記錄的現象一致（當時量到 20 個檔案釘行數、16 個比對 golden／expected 檔），也與 E478 lane 停票的教訓一致（漏抓比對整份輸出的測試）。

---

## 8. 待裁問題（2026-12-21 依第 10 節改寫）

2026-12-03 擬的問題已依重查結果改寫（原稿見 git 歷史）。每題附建議與實例，回答「是」即採用建議。批次依相依性排定：同一批的題目互不相依。

**撤掉的題目**
- 原 Q3（視覺輪數的 10 個測試併入 E420）：E591（`e60b2418`）已拿掉視覺輪數計數器與 `VISUAL_ROUND_EXCEEDED`，5.6(a) 的測試已改寫成「計數器不存在」的檢查（第 10.6 節）。剩下的 AC-9 兩個恆真測試（`visual-round-transitions.test.mjs:93, 107`）與 `visual-gate-e2e.test.mjs:129, 144` 的本地算式不需要等 E420，直接併入 A 類清理。
- 原「可能新增」的 `forceSeedStamp` 改名題：併入新 Q7（5.10 的範圍）。

**第 1 批**（互不相依）
- Q1 — 反向遷移：測試與程式一起刪？
- Q2 — 比對原始碼註解的測試：交給全 repo 註解清理那一場？
- Q3 — 寫死的數字：每個事實只留一個標準測試？
- Q4 — 沒有呼叫者的兩個匯出：連同測試一起刪？

**第 2 批**（依第 1 批）
- Q5 — 在 ticket-format 加「票結案後不留範圍凍結」的規則？（依 Q3）
- Q6 — 自寫遷移鏈的 4 檔：改用真實登記，不改 helper？
- Q7 — 5.10 用詞過時：只改列出的位置，不改 helper 名稱？

**第 3 批**（依前兩批）
- Q8 — 切票方式與波次（含與 E633 的檔案重疊）。

題目全文與裁定在問的當下寫進 Rulings 表。實際提問時依操作者的原則（裁定 6）把 Q5–Q7 改寫、重開 Q2，再追加 Q9–Q13；編號以 Rulings 表為準。

---

## 9. 重查程序（第 2 波與 E499–E501 合併後）

1. **基準**：在當時的 `main` 跑 `npm test`，記下 tests／pass／fail／skipped（本次：5,144／5,142／0／2）。skipped 若仍是 2，就是 e130 那兩個。
2. **重新定位**：對本紀錄每一列，以測試標題（不是行號）在新版本中找到對應位置；找不到代表已被別的票刪除或改寫，標「已消失」。
3. **找新增的同類問題**（第 2 波與 E499–E501 會新增測試），用以下 grep 起手，再逐一打開確認：
   - 重複數字：`grep -lE 'GATE_REGISTRY\.length|registry.*33' test/*.test.mjs`、`grep -lE 'CURRENT_VERSIONS\.handoff' test/*.test.mjs`
   - 行數釘：`grep -lE 'split\("\\n"\)\.length|lines\.length, [0-9]{2,}' test/*.test.mjs`
   - 固定 commit 比對：`grep -lE 'BASE_SHA|END_SHA|LANE_END_SHA|textAt\(' test/*.test.mjs`
   - 自寫遷移鏈：`grep -ln '_clearRegistryForTests' test/*.test.mjs`
   - 已移除名稱：`grep -lE 'qa_round|chain_path|chainPath|bookkeeping_write|STAMP_PROVENANCE_SUSPECT|REVIEWER_COMPLETED_TASKS_REJECTED|NON_QA_COMPLETED_TASKS_REJECTED|QA_ROUND_EXCEEDED' test/*.test.mjs`
   - 否定比對：`grep -c -E 'doesNotMatch|ok\(!.*includes\(' test/*.test.mjs`（本次合計 1,076 處，大多數有效，只作為趨勢指標）
4. **對照 E499、E500**：確認兩張票合併後，5.7、5.8 的檢查是否已被新的「re-baseline」機制涵蓋，或是否因新的 `## Added during build` 規則而多出新的鎖定測試。
5. **改寫第 8 節**：依新結果更新處數與問題，然後依 spec-workshop 流程逐批提問、記錄裁定、切票、送 ticket-reviewer。

---

## 10. 重查結果（2026-12-21 @ `110342d0`）

方法：照第 9 節。完整套件由主 session 執行；第 5 節依小節分給 4 個唯讀 subagent 逐列重驗（以測試標題重新定位），第 5 個 subagent 掃 97 個新增測試檔、列出比對原始碼註解的測試、抽查第 6 節。每列判定都附現在的 `file:line` 或實際跑過的指令；「已消失」附處理掉它的 commit。下文 `file:line` 皆以 `110342d0` 為準，路徑皆在 `test/` 下，除非另寫。

### 10.1 基準數字

| | 23419c38 | 110342d0 |
|---|---|---|
| 測試檔 | 343 | 430（新增 97、刪除 10，`git diff --name-status 23419c38 HEAD -- 'test/*.test.mjs'`） |
| tests／pass／fail／skipped／todo | 5,144／5,142／0／2／0 | 5,272／5,270／0／2／0（`npm test`） |
| skipped 的兩個 | e130 AC4、AC14 | 仍是 e130 AC4（`e130-lane-default.test.mjs:143`）、AC14（`:270`），訊息 `commit 121ddc8 is not resolvable` |
| 否定比對（趨勢指標） | 1,076 | 1,435（`grep -c -E 'doesNotMatch\|ok\(!.*includes\(' test/*.test.mjs`） |
| `GATE_REGISTRY.length` | 33 | 27（`dist/gates/registry.js`） |
| pipeline 步數 | 17 | 15 |
| handoff schema | 17 | 18（`schema/versions.ts:8`） |

### 10.2 總表

| 節 | 原處數 | 仍成立 | 已改變 | 已消失 | 主要處理者 |
|---|---|---|---|---|---|
| 5.1 斷言與規則相反 | 1 | 1 | 0 | 0 | — |
| 5.2 測自己的副本 | 31 | 11 | 2 | 18 | E548 `945ed564` |
| 5.3 每次跳過 | 2 | 2 | 0 | 0 | — |
| 5.4 比對兩個固定 commit | 6 | 5 | 0 | 1 | E531 `bcdce2e1` |
| 5.5 已刪段落「不存在」 | 15 列 | 12 | 3 | 0 | — |
| 5.6 走不到／沒有呼叫者 | 4+4+3 列 | 6 | 5 | 0 | E591 `e60b2418` 等 |
| 5.7 重複寫死的數字 | 10 個事實 | 見 10.7 | | 3 個事實的釘已全清 | E511a–d、E513、E523 |
| 5.8 凍結檢查 | 20 列 | 9 | 6 | 5 | E529 `df20ca73`、E612 `147c22a7` |
| 5.9 完全重複 | 24 | 19 | 3 | 2 | E523 `ec49db9f` |
| 5.10 用詞過時 | 14 列 | 12 | 2 | 0 | — |

另有：新增測試檔裡的同類問題約 40 處（10.11）；比對原始碼註解的斷言 22 檔 48 處（10.12）；第 6 節有一條已不成立（10.13）。

### 10.3 第 5.1 節

| 原列 | 判定 | 現在 | 證據 |
|---|---|---|---|
| e43:82 `/qa_review/` | 仍成立 | `e43-test-file-ask-at-dispatch.test.mjs:82` | 斷言未改；`content/const-05-core-standards.md:9` 仍寫「never in `qa_review` (the judge's field)」 |

### 10.4 第 5.2 節

| 原列 | 判定 | 現在 | 證據 |
|---|---|---|---|
| (a) release-staging 18 個「E49/E50 step 7a」 | 已消失 | — | E548 `945ed564` 刪除自寫副本；`release-staging.test.mjs:961` 改斷言副本不存在；`:6` 檔頭註解仍寫「step 7a … mocked as strings」（5.10 類）。正式腳本已移到 `.claude/skills/agc-release-engineer/scripts/release.mjs`（E614 `c5d3d7ec`） |
| (b) cut-approval-gate M1 | 已改變，仍空轉 | `cut-approval-gate.test.mjs:423`（標題改為 E591），清空在 `:428` | 改成自寫 18 個 lambda（`:429-446`） |
| (b) cut-approval-gate M2 | 仍成立 | `:460`，清空 `:465` | 自寫 lambda `:466-483` |
| (b) dispatch-pins M3 | 仍成立 | `dispatch-pins.test.mjs:174`，清空 `:178` | 註解仍寫「current version (16)」 |
| (b) e23 AC2-1 | 仍成立 | `e23-evidence-schema.test.mjs:260`，清空 `:267` | `:261` 註解仍寫「CURRENT version is 16」 |
| (b) **漏列**：success-metrics E8-M1 | 同類，原稿未列 | `success-metrics.test.mjs:100`，清空 `:109` | 自寫 0→18 鏈；它就是 10.5 中 success-metrics 洩漏的來源 |
| (b) e23 AC2-2「real registry」 | 仍成立（MISLEADING） | `:310`，`parseHandoff` 在 `:334` | 探針見 10.5 |
| (c) qa-flow AC-11 ×2、AC-12 | 仍成立 | `qa-flow.test.mjs:599, 611, 626` | 本地布林式；真正判斷在 `tools/handoff-orchestrator.ts:1415`，未被呼叫 |
| (c) visual-gate-e2e AC-6 ×2 | 仍成立，且更空 | `visual-gate-e2e.test.mjs:129, 144` | 受測的第 6 輪哨兵已由 E591 移除（`tools/handoff-orchestrator.ts` 內 `visual_round` 0 筆），算式測的是不存在的判斷 |
| (d) e340 迴圈 | 仍成立 | `e340-task-list-exception.test.mjs:23-25` | 迴圈仍跑在測試常數 `CLAUSE` 上 |
| (d) e355 `W9_LOAD` | 已改變，更空 | `e355-integrator-generic-wording.test.mjs:55` | E527 `e97a80f9` 拿掉與檔案的逐字比對，整個 AC-E355-4 只剩檢查自己的常數 |
| (d) e443b A2-19 | 仍成立 | `e443b-served-text.test.mjs:67` | 斷言相同 |

### 10.5 `_clearRegistryForTests()` 洩漏探針

探針：清空登記後登記一個會植入 `evidence_schema: 99` 的 12→13 stub，再對 v12 檔呼叫 `parseHandoff`。真實登記得 `undefined`，stub 得 `99`，證實 `parseHandoff` 讀共用登記。各檔在程序結束時的登記狀態（`node --import <探針> test/<f>`）：

| 檔 | 結束時 | 判定 | 受影響的後續測試 |
|---|---|---|---|
| dispatch-pins | 自寫鏈 | 洩漏 | `:230` M4／AC-8 與 P1–P5、W1–W2 |
| success-metrics | 自寫鏈 | 洩漏 | `:160` E8-M2「migrates all the way… via parseHandoff」，以及 E8-M3、M4、H1–H3 |
| cut-approval-gate | 自寫鏈 | 洩漏 | `:526` M3、`:553` M4，以及 X*／XR* |
| e23-evidence-schema | 自寫鏈 | 洩漏 | `:310` AC2-2、AC5-1 至 5-3 |
| schema-versions | 空 | 清空未還原，但無影響 | 檔內不 import 真實遷移 |

每檔各自一個程序，洩漏不跨檔。

### 10.6 第 5.3–5.6 節

| 原列 | 判定 | 現在 | 證據 |
|---|---|---|---|
| 5.3 e130 AC4、AC14 | 仍成立 | `e130-lane-default.test.mjs:143, 270` | 單檔執行 pass 14、skip 2 |
| 5.4 e433 AC9 尾段 | 仍成立 | `e433-test-first-rules.test.mjs:516-542` | `BASE_SHA`／`END_SHA` 在 `:115-116`，兩者都可達 |
| 5.4 e433 AC12 尾段 | 仍成立 | `:553-567` | `changedBetween(BASE_SHA, END_SHA)` |
| 5.4 e433 AC13 尾段 | 已消失 | — | E531 `bcdce2e1`（`git log -S'BASE_LP'`） |
| 5.4 e434 AC2／AC10／AC13 尾段 | 仍成立 | `e434-reviewer-visual.test.mjs:460-466, 776-779, 802-807` | `LANE_END_SHA` 在 `:142` |
| 5.5 e20-e21 `bookkeeping_write` ×3、否定 regex ×2 | 仍成立 | `e20-e21-crash-resilience.test.mjs:83, 119, 151, 101, 140` | content/tools/gates/prompts/schema/bin/scripts/lib 0 筆 |
| 5.5 context-budget AC3 fence | 仍成立 | `context-budget.test.mjs:224` | `chain-only:start` 只在 chain 片段 |
| 5.5 e178a AC16 | 已改變 | `e178a-integrator-role.test.mjs:389` | ls-files 期望值改成一份清單；existsSync 那一半仍空轉；標題「only path tracked is the E603 sr-engineer role guide」已不正確 |
| 5.5 qa-flow Round 4 | 仍成立 | `qa-flow.test.mjs:642` | 0 筆 |
| 5.5 pixel-perfect AC-2、AC-6；qa-visual-skill-split AC-2、AC-3 | 仍成立 | `pixel-perfect-visual-compare.test.mjs:43-44, 109-110`；`qa-visual-skill-split.test.mjs:64-66, 74-75` | 0 筆 |
| 5.5 reviewer-completed-tasks-gate ×2 | 已改變，仍空轉 | `reviewer-completed-tasks-gate.test.mjs:90, 257` | `tools/gate-stats.ts:263` 的改名對照表有 1 筆（E591），伺服器不會發出 |
| 5.5 phase-0-5-sop `visual_split` | 已改變，更空 | `phase-0-5-sop.test.mjs:80-81` | 改讀凍結 fixture `test/fixtures/e603/role-guide-body.txt`（E603 `9e7cdbd6`） |
| 5.5 e440 site 1；e438 site 35／36／45 | 仍成立 | `e440-current-rule-wording.test.mjs:26-27`；`e438-origin-fenced-labels.test.mjs:95-96, 111-112, 117` | 0 筆 |
| 5.6(a) visual-gate-e2e AC-6 哨兵、visual-round-transitions ×6、success-metrics E8-C3 | 已改變 | `visual-gate-e2e.test.mjs:114`；`visual-round-transitions.test.mjs:34, 47, 65, 70, 122, 134`；`success-metrics.test.mjs:311` | E591 已移除計數器，這些改寫成「計數器不存在」的檢查（新近移除、可能回來，屬 KEEP）。`ALLOWED_TRANSITIONS` 共 20 個 key，進入 `qa-engineer:FAIL／PASS` 的邊 0 條 |
| 5.6(a) visual-round-transitions AC-9 ×2 | 仍成立，更恆真 | `:93, 107` | `prev_visual_round` 在 `tools/transitions.ts:547` 被 `void` 掉 |
| 5.6(b) 反向遷移 21 個 | 仍成立 | e125a、e125c、e123b9 行號未變 | 非測試呼叫者 0 筆，只有定義（`tools/lane-migrate.ts:388, 450, 461`；`tools/tasks-lane-migrate.ts:577, 618, 620`）；文件在 `docs/schema-versions.md:131-132, 201-206` |
| 5.6(c) e259 `isScannablePath` | 仍成立 | `e259-comment-scan-brace.test.mjs:27`；定義 `tools/comment-scan.ts:181` | 另漏列 `e258b-comment-scan.test.mjs:244`（同測此匯出） |
| 5.6(c) e422 `TICKET_STATUSES` | 仍成立 | `e422-ticket-file.test.mjs:231`；宣告 `tools/ticket-file.ts:39` | 解析器在 `:88-90` 用字串與 `STOPPED_RE`；另漏列 `e424-per-scenario-acceptance.test.mjs:416`（釘匯出清單，本身是範圍凍結） |
| 5.6(c) e422-ticket-format-doc | 已改變 | `e422-ticket-format-doc.test.mjs:44-46` | E528 拿掉讀文件的部分，只剩「解析器匯出三種」 |

### 10.7 第 5.7 節：重複寫死的數字（重新量測）

| 事實 | 現值 | 標準測試 | 現在重複的檔 | 檔數 前→後 |
|---|---|---|---|---|
| `GATE_REGISTRY.length` | 27 | `error-code-contract.test.mjs:125-127` | e26:86、e308:96、e419:81、e424:410、e431:820、e432:676、e433:487/550、e434:772/798、e448:232、e462:635、e509:197、e591:88、e592:259 | 12→14 |
| pipeline 步數與順序 | 15 | `e35-pipeline-order.test.mjs:60-63, 79` | e419:82、e424:411、e431:842、e432:678、e433:551、e434:773/799、e448:233-235、e592:261、e612:263 | 6→10 |
| `CURRENT_VERSIONS` | handoff 18 | `schema-versions.test.mjs:32-35` | 22 檔直接比對（寬口徑含寫死 `schema_version: 18` 共 29） | 13→22 |
| v19 拒讀 | — | `handoff-versioning.test.mjs:261, 287` | success-metrics:192、stale-dispatch-detection:482、handoff-migration:466、dispatch-pins:139 | 5→5 |
| qa SOP ≤ 18,500 bytes | 13,266 | `qa-visual-skill-split.test.mjs:104` | e380:46、e391:80、e329:106（`:108` 讀另一測試檔原始碼找「18500」） | 4→4 |
| CLAUDE.md 行數 | 267 | — | 無 | 3→0（E513 `3681cb2d`、E523 `ec49db9f`） |
| `skill-integrator.md` 行數 | 275 | — | 無 | 7→0（E511a–d） |
| `skill-conductor.md` 行數 | 51 | — | 無 | 3→0（`ce1392ff`、`103cd0f1`） |
| package.json／index.ts 版本 | — | `check-version.test.mjs` | subagent-templates:414 | 2→1 |
| e295 AC11 registry 三行 | — | `e308-single-source-tier-enum.test.mjs:72` | e295:104 | 1→1 |
| **新**：`skill-pm.md` 行數 | 86 | 不留 | e426:125（標題寫 88）、e499:103、e562:347、e608:61；e413:20, 47 釘位置 | 新增 4 檔 |
| **新**：`PROMPT_REGISTRY.length` | 11 | 建議 e466 | e178a:165、e423:62、e466:118、e481:333、e612:109、e613:89、e615:104、e616:87 | 新增 8 檔 |
| **新**：spec-workshop／ticket-reviewer 行數 | 48／42 | 不留 | e562:347 `BASE_LINE_COUNTS` | 新增 1 |

### 10.8 第 5.8 節：凍結檢查

| 原列 | 判定 | 現在 | 證據 |
|---|---|---|---|
| e164-e167、e166、e130 AC11、e18 的歷史那一半 | 已消失 | — | E529 `df20ca73`；`specs/release-sop-history.md` 由 E586 `0785f187` 刪除。`e130:242` 留下指向該檔的註解 |
| baseline-manifest-gate AC-10 | 已消失 | — | 整檔由 E612 `147c22a7` 刪除 |
| e118 AC5、AC6 | 已改變，仍是凍結 | `e118-reviewer-ac-completeness.test.mjs:149, 226`；另 `:271` `BASE_SIZE = 9525` | E557 `b435fdfd` 重新對齊 |
| e445 AC10、AC1 | 仍成立 | `e445-spec-workshop-questioning.test.mjs:269, 286, 180` | re-pin 註解 5→13 處（E516、E611、E622） |
| e462 AC6 `FROZEN_SW_SOP` | 仍成立 | `e462-stale-comments-wording.test.mjs:691`（常數 `:149`） | re-pin 註解 4→22 處 |
| e462 AC1 保留字 | 已改變 | `:324` | 改為允許 E591、E592、E612、E615 刪列，仍凍結 registry 註解（也屬 10.12） |
| e462 AC1 chain_path | 仍成立 | `:362` | — |
| e453 AC25、AC27 | 仍成立 | `e453-served-text-v5.test.mjs:437, 485` | E612、E615、E616 重新對齊 |
| e428 整檔 sha256 | 已改變 | `e428-tracker-mirror.test.mjs:159-174, 181` | integrator 那份由 E511d 移除；現在凍結 spec-workshop 與 coord-01，又重新對齊 8 次 |
| compose-equivalence 串接 === monolith | 仍成立 | `compose-equivalence.test.mjs:144` | golden 又重擷 13 次 |
| e178a AC17 讀另一測試原始碼 | 已改變 | `e178a-integrator-role.test.mjs:456-457` | 15→11，重新對齊 4 次 |
| e413 行號釘 | 已改變 | `e413-pm-question-batch-inline.test.mjs:20, 47`（`lines[63]`、`[65]`） | E612、E615 重新對齊 |
| e392、e408 template 第 9 行 | 仍成立 | `e392:180-185`、`e408:75-81` | — |

### 10.9 第 5.9 節：完全重複

仍成立 19 列，行號多半未變或小幅位移：e32 P6b（`:271`）、e258b AC8（`:244`）、e433 AC9 mapping（`:502-513`）、e434 AC10 mapping（`:728-756`，其中 `:736-748` 的列數與個別列是獨有的）、e441 AC6（`:88`）、e449 AC5（`:89`）、e443b A2-17 slash 那一半（`:290`）、e380（`:28`、`:36`）、e393（`:133`）、e409（`:55`，對象改為 `e391:56`）、e413（`:33`）、constitution-deliverable-guard A4（`:161`）、feature-split-lifecycle（`:65`）、pixel-perfect 步驟 1..8（`:116`）、pixel-perfect AC-3／AC-4（`:47, 78`，部分重疊）、qa-visual-skill-split AC-6（`:111`）、p0-onboarding（`:143`）、agc-adapters（`:823`）。

| 原列 | 判定 | 證據 |
|---|---|---|
| e457 AC13 | 已消失 | E523 `ec49db9f` |
| e391 AC-G2-03 | 已消失 | E523 `ec49db9f`（對象 e395:84 也已刪） |
| e476 S3 | 已改變 | `e476-origin-main-reads.test.mjs:182`：重複部分仍在，新增 anchor 順序與組合後 prompt 的獨有檢查（`:198-202`）；標題仍寫「from origin/main」 |
| e393 AC-B11 | 已改變，不再重複 | `e393-builder-judge-core.test.mjs:103`：對象 e395:96 已由 E523 刪除，現在是唯一守門，KEEP |
| e329 AC-E327-2 | 已改變，整支變重複 | `e329-integrator-sop-followups.test.mjs:104-109`：§3 檢查已移除，只剩 byte cap |

### 10.10 第 5.10 節：用詞過時

全部仍在，只是行號位移（e23:85/448、e28:44-45、e32:44-45、e38:50、ac-execution:234-235、compose-equivalence 10 個標題、context-budget:827/1215、cut-approval-gate R5 `:292/308`、constitution-deliverable-guard `:120/123/129`、e297 `:113`、e360 與 e412 檔名、e380:3-5、qa-visual-skill-split `:143`、e434 `:379/653`、e432 `:365`、e284/e292/e137/e178b fixture）。兩處改變：

- import `test/e148-seed-stamp.mjs` 的檔從 43 增為 56；呼叫端舊理由註解約 15 處：提 `STAMP_PROVENANCE_SUSPECT` 的 8 處（e23:85/448、e28:45、e38:50、ac-execution:235、qa-flow:1487/1796、success-metrics:86），另 7 處用「hand-authored／made-up」舊理由（e32:45、gates-expected-red:178、hop-count-transitions:49/59、e128-orchestrator-blocked-repair:49、e18-write-provenance:148、qa-review-scoped-append:62）。
- 新增過時註解：`dispatch-pins.test.mjs:841`、`stale-dispatch-detection.test.mjs:484`、`e23:261` 仍寫 schema 16；`visual-gate-e2e.test.mjs:8` 仍寫「E420 owns them」；`release-staging.test.mjs:6`；`e466` S1 標題仍寫「fifteen」；`e426:125` 標題寫 88 行。

### 10.11 新增測試檔裡的同類問題

`BASE_SHA` 類與 `_clearRegistryForTests` 在新檔 0 筆。非 KEEP 的發現（每列已打開確認）：

| file:line | 問題 | 分類 |
|---|---|---|
| e509:197、e591:88、e592:259、e591:123/279、e592:261、e612:263、e612:109、e613:89、e615:104、e616:87 | gate 數、schema 版本、pipeline 步數、prompt 數重複寫死 | 5.7 |
| e499:103、e499:124、e608:61、e562:363 | `skill-pm.md`、const-08、三份 SOP 的行數凍結 | 5.7／5.8 |
| e499:77-82（整個 S2）、e497:108/128、e492:207、e516:116-117 | 只比對測試自己的 `*_BEFORE` 常數 | 5.2(d) |
| e492:203、e516:100、e557:211/237、e517:34-35、e497:61/76 | 結案票的逐位元組凍結，各已重新對齊 2–3 次 | 5.8 |
| e611:125/132/143/144、e607:264、e543:83/100、e516:113、e618:114 | 「不提已移除角色」，已被 e612 S4（`:267-283`）、e613 S3（`:163-170`）、e615 S6（`:300-310`）的全面掃描涵蓋 | 5.9 |
| pixel-perfect-design-coverage:22、pixel-perfect-visual-compare:32、widget-shape-spec:74、skill-evolution-v3.11:35-36、e453:443-445 | 已移除角色檔 `!existsSync`，與 e612:149、e613:126、e615:142、e616:114 重複 | 5.9 |

E499／E500 對照（第 9 節第 4 步）：E499 的 Out of scope 明列「reducing the number of pinned tests」；E500 讓 `## Added during build` 指名的檔算 re-baseline 而非越界（`tools/fanout-manifest.ts:2526-2530`）。兩張票都沒有減少釘，只讓重新對齊不停票，所以釘持續累積（e445、e462、e428 的 re-pin 次數見 10.8）；129 張票檔中 32 張有 `## Added during build` 情境，e178a 被指名 20 次；E499 自己的 S4、S6 寫出了 e499:103、:124 兩個新行數釘。

### 10.12 比對原始碼註解文字的測試（交給全 repo 註解清理那一場）

試跑：複製 repo，把 `tools gates prompts schema lib scripts bin guards transport index.ts` 共 127 檔、7,205 段註解換成空白（程式碼位元組不動），對讀這些原始碼的 158 個測試檔各跑一次；原樣全綠，處理後 23 檔 31 個測試變紅，再以靜態掃描補出被第一個失敗遮住的斷言。**合計 22 檔、48 處斷言比對的是註解文字**，另有 1 處整檔凍結：

| 測試 | 讀的註解 |
|---|---|
| agc-feature-lifecycle:1090-1093 | `bin/agc-init.mjs:7, 530` |
| e115-join-precondition:422 | `tools/join-precondition.ts:253` |
| e178a-integrator-role:366, 384, 385 | `tools/fanout-manifest.ts:92, 95` |
| e178b-lane-watch:544 | `tools/lane-status.ts:1214`（拿註解當錨點） |
| e285:106-107、e296:294、e322:250 | `scripts/fanout.mjs:9-12` |
| e295:112-113、e308:73/77/84、e431:838 | `gates/registry.ts:73, 95` |
| e308:58 | `tools/registry.ts:269` |
| e316:118-119、e337:52、e433:445-447 | `tools/fanout-manifest.ts:92, 95, 1129, 2754-2755` |
| e431:856-859、e462:320/332/334-335、visual-gate-e2e:411 | `tools/transitions.ts:78, 100, 107, 318-320`（**E633 已排定處理**）；e462:316-322 那支同時比對 `tools/registry.ts:413` 的註解，E633 只拿掉 transitions 那半（`docs/tickets/E633.md:32`），registry 那半歸 E642（切票時更正） |
| e433:506、e434:732/767、e462:357、error-code-contract:545/583 | `gates/registry.ts:61, 68-97, 569` |
| e462:368 | `schema/migrations-handoff.ts:199-200` |
| e465-config:132-134 | `scripts/lane-launch.mjs:5-7` |
| e466-prompt:156、e481-ticket-reviewer:369 | `prompts/conductor.ts:2`、`prompts/ticket-reviewer.ts:2` |
| feature-rollup:74 | `tools/feature-rollup.ts:58` |
| writestate-options-object:146-148, 156 | `tools/handoff.ts:17-20`、`tools/storage.ts:46` |
| e432:645（另列） | `schema/migrations-sqlite.ts` 與 BASE 整檔逐位元組相同（含註解） |

注意：

- `gates/registry.ts:68` 起的「errorCode → doc-file mapping」註解是一份契約，被 7 個測試檔解析（error-code-contract、e295、e308、e431、e433、e434、e462），直接刪會讓整組契約失效。
- 未涵蓋：讀 `dist/` 文字的測試；對註解做否定比對的測試，刪註解後會變恆真（例：`e462:338`、`error-code-contract:586`）。
- 與第 5 節重疊：e433:502-513、e434:728-756 同時是 5.9 的重複；e462:324 同時是 5.8 的凍結。

### 10.13 第 6 節抽查

| 項目 | 判定 | 證據 |
|---|---|---|
| `qa-engineer:PASS／FAIL` 離開鍵 | 仍成立 | `tools/transitions.ts:247, 251`；`e431:486` |
| `composeSkill("skill-coordinator.md")` | 仍成立 | `prompts/skill-manifest.ts:27`；使用的測試 7→13 檔 |
| 被 import 的腳本都有呼叫者 | 大致成立 | release 相關腳本已移到 `.claude/skills/agc-release-engineer/scripts/`，由 `.github/workflows/release.yml:105-133` 呼叫；其餘照舊（例 `package.json:16`、`content/skill-integrator.md:90`） |
| `VISUAL_ROUND_EXCEEDED` 上限測試 | **已不成立** | E591 已移除代碼與上限（tools/gates/schema 0 筆），測試改寫成「不再觸發」（`visual-round-transitions.test.mjs:78`）；第 6 節這條作廢 |

### 10.14 重查後的重點

1. 「根本沒在測」的部分（5.1–5.5）大多仍在：除 release-staging 的 18 個與 e433 AC13 外，其餘都還在，且 e355、visual-gate-e2e、phase-0-5-sop 三處變得更空。
2. 5.7、5.8 的釘在持續累積：E499、E500 讓重新對齊不再停票，但沒有減少釘；新票又新增了 prompt 數、`skill-pm.md` 行數兩組重複，以及約 20 處新的凍結或已移除角色的重複否定。
3. 比對註解文字的 48 處斷言與 E633、全 repo 註解清理那一場重疊，需要先劃清誰處理（第 8 節 Q2）。
4. 與 E633 的檔案重疊：e431、e462、visual-gate-e2e 在 E633 的 allowed paths 內（`git show eeb122af:docs/tickets/E633.md`），本紀錄切出的票若動這三檔，要排在 E633 之後。

---

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| 1 | 2026-12-03 | 盤點結果先怎麼處理？ | 先寫成報告；等 `specs/fanout-conductor-precheck.md` 第 2 波與 E499、E500、E501 完成後重查一次，再問細節題。本次不切票 | — |
| 2 | 2026-12-21 | Q1 — 反向遷移：刪除 5.6(b) 的 21 個測試，連同 `migrateLaneToFlat`、`migratePrimaryReverse`、`migrateFeatReverse`（`tools/lane-migrate.ts:388, 450, 461`、`tools/tasks-lane-migrate.ts:577, 618, 620`），並更新 `docs/schema-versions.md:131-132, 201-206`？ | 是。e125c AC6 只保留正向那一半 | — |
| 3 | 2026-12-21 | Q2 — 比對原始碼註解文字的 48 處（10.12）本盤點不動，清單交給全 repo 註解清理那一場（`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` R8）；例外：e433:502-513、e434:728-756（5.9 重複）與 e462:324（5.8 凍結）由本盤點刪除，e462 排在 E633 之後？ | 是 | — |
| 4 | 2026-12-21 | Q3 — 寫死的數字每個事實只留一個標準測試：gate 數 `error-code-contract.test.mjs:125`、pipeline `e35-pipeline-order`、schema 版本 `schema-versions`、v19 拒讀 `handoff-versioning`、qa SOP 位元組 `qa-visual-skill-split.test.mjs:104`、prompt 數 `e466:118`；`skill-pm.md`、spec-workshop、ticket-reviewer 行數一個都不留；其餘重複斷言刪除？ | 是 | — |
| 5 | 2026-12-21 | Q4 — 刪除沒有呼叫者的匯出 `isScannablePath`（`tools/comment-scan.ts:181`）與 `TICKET_STATUSES`（`tools/ticket-file.ts:39`）連同測試：e259:27 改呼叫 `langForPath`、刪 e258b:244、e422:231、`e422-ticket-format-doc.test.mjs:44-46`，更新 `e424:416` 匯出清單？ | 是 | — |
| 6 | 2026-12-21 | 原則（操作者在第 2 批提問後主動提出） | 只要是過時的、根本沒用到的，或與功能無關的測試，都刪除，不保留。第 2 批的 Q5–Q7 依此原則改寫；裁定 3 依此原則重開 | — |
| 7 | 2026-12-21 | Q2（重開）— 比對註解文字的斷言（10.12）由本盤點直接刪除，連同其他檔中解析同一份 mapping 對照表的斷言（e295、e308、e431:838、e433、e434、e462:357）；例外：E633 排定的 6 處（e431:856-859、e462:320/332/334-335、visual-gate-e2e:411）留給 E633，`error-code-contract.test.mjs:545, 583`（mapping 註解與 content 引用的一致性檢查）留給全 repo 註解清理那一場決定 mapping 是否搬進程式碼？ | 是 | 3 |
| 8 | 2026-12-21 | Q6 — 自寫遷移鏈的 6 個測試直接刪除（cut-approval-gate M1 `:423`、M2 `:460`，dispatch-pins M3 `:174`，success-metrics E8-M1 `:100`，e23 AC2-1 `:260`、AC2-2 `:310`），真實鏈由 `handoff-migration.test.mjs:576, 699` 與 e591 S2 涵蓋；切出的票必須跑過這 4 檔？ | 是 | — |
| 9 | 2026-12-21 | Q7 — 5.10：測試保留；舊理由註解直接刪除不改寫；標題改正；v5 不允許狀態的 fixture 改成合法狀態；e360、e412 改檔名；`forceSeedStamp` 不改名？ | 是 | — |
| 10 | 2026-12-21 | Q8 — 「已移除的東西不存在」的檢查：只保留 e612–e616 的 S1 與各自的 content／templates 全面掃描（e612 S4、e613 S3、e615 S6、e616 S3）；程式層的不存在檢查（E591 改寫的計數器不存在、`release-staging.test.mjs:961`、10.11 的重複否定與 `!existsSync`）全刪；「舊 handoff 還能離開」等行為測試照留？ | 是 | — |
| 11 | 2026-12-21 | Q5 — 在 `docs/ticket-format.md` 加規則：情境只描述這次改動做了什麼，不要求其他文字保持原樣（行數、與舊版逐位元組相同、雜湊）；範圍由 `fanout.mjs check --cut` 與 code-reviewer 看 diff 把關；另開一張小票？ | 是 | — |
| 12 | 2026-12-21 | Q9 — 第 5、10 節其餘各列依裁定 6 刪除：5.1 `e43:82` 改比對 `tests_<feature>.md` 與「never in `qa_review`」（唯一改寫）；5.2(c)(d)、5.3、5.4、5.5、10.11 照列刪除；5.8 範圍凍結全刪，行號釘只刪位置、留內容；5.9 刪重複的一邊，e476 S3 只刪重複部分，e329 AC-E327-2 整支刪，e393 AC-B11 保留？ | 是 | — |
| 13 | 2026-12-21 | Q10 — 按檔案歸屬切票：反向遷移、死匯出各一張（第 1 波）；其餘測試檔依字母序切 3–4 張不重疊的純測試清理票（第 1 波）；e431、e462、visual-gate-e2e 一張，等 E633（第 2 波）；ticket-format 規則一張（第 1 波）？ | 是 | — |
| 14 | 2026-12-21 | Q11 — `e424-per-scenario-acceptance.test.mjs:416` 的 AC11（含 `:410-411` 的 gate／pipeline 數與匯出清單凍結）整支刪除？ | 是 | 5（只取代其中「更新 e424:416 匯出清單」一項） |
| 15 | 2026-12-21 | Q12 — 裁定 10 也套用到未逐列點名的程式層不存在檢查：e462:309-314/375/730-753、e591 S1、e592 S6、skill-evolution-v3.11:25-31/51-52/58-59/72、e543:82/99、e443b-served-text:75-77/98-100、qa-flow:619-624、success-metrics 的「no visual key」子斷言、e419 AC1／AC2／AC8；e419 的 AC3、AC7、boundary 行為測試保留？ | 是 | — |
| 16 | 2026-12-21 | Q13 — `release-staging.test.mjs` 與 e130 AC11（`:245, 256`）保留：所測腳本仍由 `.github/workflows/release.yml:105, 115` 執行？ | 是 | — |
| 17 | 2026-12-21 | Q14 — 修改裁定 13 的波次：E637 相依 E633、放第 2 波；`test/context-budget.test.mjs` 從 E638 移到 E642（PR #447 合併後，`docs/agent-map.md` 與 E631、E633 重疊，context-budget 與 E631 重疊；E633 相依 E631、E632，等 E633 就涵蓋三張）？ | 是 | 13（只取代 ticket-format 規則票的波次與 E642 的檔案範圍） |
| 18 | 2026-12-21 | Q1（E638 lane 停票後）— 刪 AC8（`compose-equivalence.test.mjs:142-149`）會讓 `constitution-monolith.txt` 沒有 `readGolden` 讀者，`e90-golden-capture-completeness.test.mjs:102` 的類別守衛失敗（5252/5253），e90 不在 E638 允許路徑內。E638 保留 AC8、只改標題為「raw fragment snapshot」；整個 fixture（AC8、`scripts/capture-constitution-golden.mjs:165-172` 的擷取、`e604-core-sop-wins.test.mjs:53, 62` 的清單項目、e90 `:81, 86` 的數量與 `:53, 62` 的註解、`CONTRIBUTING.md:153`）另開票刪除？ | 是。E638 憑本裁定恢復，不必重新核准；另開 backlog 票 E693（未切）。更正：E638 票原寫 e90 使用這個 fixture，實際上 e90 只比對清單不讀內容；e604 的讀取與它自己 `:202-206` 對片段串接的檢查重複 | 12（只取代 5.8 的 `compose-equivalence.test.mjs:137` 這一列） |
| 19 | 2026-12-21 | Q1（E639、E640 lane 停票後）— 已完成票的 `Verification: test` 行逐字寫測試標題，`scripts/check-scenario-tests.mjs:144, 153` 照標題比對，code-reviewer 要它 exit 0 才能 PASS（`docs/lane-protocol-addendum.md:24`）；E638–E641 會撞到 29 行（e638 8、e639 2、e640 19、e641 0）。各 lane 在同一個 change 裡更新它改名或刪掉的測試對應的已完成票 Verification 行，這些票檔逐行列進各票的允許路徑？ | 是。切票時漏了這個讀者（第 2 步只找讀原始碼文字的測試）；E638–E641 票檔加 `### 已完成票的 Verification 行（R19–R21）` 一節 | — |
| 20 | 2026-12-21 | Q2 — 被刪掉的測試，已完成票的 Verification 行改成：有保留的標準測試涵蓋同一件事就指向它，否則改成 `Verification: command <原測試做的檢查>`（例：E591 S1 改成一條 grep）？ | 是。command 形式不被 `check-scenario-tests` 讀（`:163` 只收 `test`），不在測試集裡多一個要維護的檢查 | — |
| 21 | 2026-12-21 | Q3 — 第 1 波兩條 lane 都要改的已完成票檔（`docs/tickets/E607.md`：E638、E640；`docs/tickets/E615.md`：E639、E640）由兩條 lane 共同擁有，每條只改票裡指名給它的行；清單以新的 `人類` Decisions 列記下這個例外，各改各的行，integrator 合併時 git 自動合起來？ | 是。integrator 同時把 R19 加進允許路徑的已完成票檔加進 e638、e639、e640 的擁有欄（`specs/fanout-e631-e692.md:93`：擁有欄 = 票的允許路徑加 lane bookkeeping），e641 不加 | — |

## Tickets

依裁定 13 按檔案歸屬切票；每個測試檔只歸一張票，逐檔動作寫在各票的 Context。

| 票 | 範圍 | 裁定 |
|---|---|---|
| `docs/tickets/E635.md` | 刪三個反向遷移函式與 37 個測試（含盤點漏列的 `test/lane-migrate.test.mjs` 16 個），兩份文件與執行時訊息不再提反向遷移；receipt 保留 | 2 |
| `docs/tickets/E636.md` | 刪 `isScannablePath`、`TICKET_STATUSES` 與釘它們的測試；e424 AC11 整支刪 | 5、14 |
| `docs/tickets/E637.md` | `docs/ticket-format.md` 加「Scenarios state the change only」，agent map 的引用對回 | 11 |
| `docs/tickets/E638.md`–`E641.md` | 純測試清理 T1–T4（29／31／29／29 檔） | 4、6–10、12、15、16（E638 另加 18；E638–E641 另加 19–21） |
| `docs/tickets/E642.md` | 與 E631、E633 共用的四個測試檔（context-budget、e431、e462、visual-gate-e2e） | 4、6、7、9、10、12、15 |

切票時補的事實（除裁定 17 外不改任何裁定）：

- `test/lane-migrate.test.mjs` 有 16 個反向遷移測試，盤點漏列；依裁定 2 歸 E635。試做：刪三個函式後 tsc 0 錯，改完的測試 271 個全綠。
- `test/e422-ticket-dir-config.test.mjs:84` 也寫死 config 版本，盤點漏列；依裁定 4 歸 E639。
- `test/e26-gate-stats.test.mjs` 有 7 處寫死的 `27`（`zero_fire` 合計），依裁定 4 改用 `GATE_REGISTRY.length`。
- 裁定 4 指定的 e295 AC11 標準 `e308:72` 依裁定 7 刪除；那幾列 mapping 由保留的 `error-code-contract.test.mjs:545` 整表核對。
- 未列入：`e517` S3 的 bundle 上限（context 預算，不是範圍凍結）、`e431:774` 的行為輸出否定；兩者都不在任何裁定的範圍內，保留。
- 與 PR #447 切的票重疊：`docs/agent-map.md`（E631、E633）與 `test/context-budget.test.mjs`（E631）。依裁定 17，E637 相依 E633，context-budget 移到 E642，兩張都放第 2 波；E633 相依 E631、E632，等 E633 就涵蓋三張。

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E635 | — |
| 1 | E636 | — |
| 1 | E638 | — |
| 1 | E639 | — |
| 1 | E640 | — |
| 1 | E641 | — |
| 2 | E637 | — |
| 2 | E642 | — |

2026-12-21, later: superseded for fan-out by the 60-ticket wave table of `docs/discussions/2026-12-21-repo-comment-cleanup.md` (R19), which keeps every dependency here and adds E631's wait for E643; one conductor run takes all three records.


第 2 波的兩張票都相依 E633（票檔的 `depends on`）。E633 在另一份波次表（`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md`），`fanout.mjs waves` 只接受同一張表裡的相依，所以這裡寫成文字：第 2 波要等 E633 合進 `main` 才開。第 1 波六張票的允許路徑兩兩不相交（試算：`fanout.mjs waves` 對試做清單 exit 0）。

## Review

2026-12-21，ticket-reviewer 以 subagent 執行，2 輪。第 1 輪 11 項（4 blocking、7 advice）：E635 S1 會掃到凍結 fixture（改排除 `test/fixtures`）；E640 漏 `e448:339`；E641 S6 會命中 `qa-flow:591`（依裁定 10 列入刪除）；`e462:316-322` 的 `tools/registry.ts:413` 註解比對沒有票處理（歸 E642，10.12 更正）；裁定 13 的波次偏離（問人類，裁定 17）；E636 S2、E640 S3、E641 S5 的指令改成真的驗得到；success-metrics 的不存在子斷言補行號；E635、E639 補註解位置；E637 補 commit `08d4107b`。第 2 輪：`close`，另 3 項 advice 已處理（`tools/lane-migrate.ts:2-6` 檔頭只留正向；success-metrics 的 `qa_round(s_total)` 不存在子斷言依裁定 10 一併刪；第 2 波等 E633 只能寫在文字與票的 `depends on`，由開第 2 波的人核對）。


2026-12-21，R18 修訂（E638 AC8），ticket-reviewer 以 subagent 執行，1 輪：`close`，0 blocking、6 advice。已處理：E638 AC8 行號改 142–150；E693 補 `CONTRIBUTING.md:153` 與 e90 的 `:81, 86`、`:53, 62`，規模 ~6；`## Tickets` 表 E638 加 18。未處理：`compose-equivalence.test.mjs:5` 舊註解留給 E691；E693 相依欄留「—」依 E691 前例；測試數 5252/5253 取自 lane。

2026-12-21，R19–R21 修訂（已完成票的 Verification 行），ticket-reviewer 以 subagent 執行，2 輪。第 1 輪：2 blocking、3 advice — E640 誤列 `E615.md:256` S12（e438 的標題由模板組成，測試沒刪，移除，e640 改 19 行、共 29 行）；R21 補上 integrator 要把已完成票檔加進 e638–e640 的擁有欄；`check-scenario-tests.mjs` 行號改 `:144, 153, 163`；E499 S2 的 command 改查情境的 Then；三張票加「改過的已完成票要過 `check-tickets`、command 不含 `rm`／`rmdir`」。第 2 輪：`close`。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-21 | human | Rulings 2–17 (the human confirmed every ruling is their own), ticket files E635–E642, backlog lines E635–E642, and the wave table (wave 1 E635, E636, E638, E639, E640, E641; wave 2 E637, E642 after E633 is merged) | this spec-workshop session ("核准，裁定都是我的") |
| 2026-12-21 | human | Ruling 18 (the human confirmed it is their own): E638 keeps compose-equivalence AC8 renamed "raw fragment snapshot"; ticket file E638 amended; backlog line E693 (not cut) | this spec-workshop session ("核准，裁定都是我的") |
| 2026-12-21 | human | Rulings 19–21 (the human confirmed they are their own): lanes update the done tickets' Verification lines for tests they rename or delete; deleted tests point to a canonical test or a command; E607.md and E615.md co-owned. Ticket files E638–E641 amended (29 done-ticket lines listed) | this spec-workshop session ("核准，裁定都是我的") |
