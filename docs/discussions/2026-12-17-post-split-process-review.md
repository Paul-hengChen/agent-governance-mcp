# 切分後的流程檢視（E610）

日期：2026-12-17。範圍依 `2026-12-16-role-guide-architect.md` R9、R10、R14 與 `2026-12-16-stack-pack-portability.md` R39、R40。

基準：main @ `6c59c6ff`（PR #401 合併後）加上 E601–E616 票面寫的改動。E601–E616 開場時都只切了票、尚未實作（`git log --oneline main | grep -E 'E6(0[1-9]|1[0-6])'` 只有切票 commit）。行號一律以 `6c59c6ff` 為準。已被 E601–E616 刪掉或改掉的段落不列入檢視；票新寫的字句列入。

紀錄起點（查證用）：`.current/_primary/dispatch.jsonl` 2026-09-24 起（只記 `tw_update_state` 寫入）、`telemetry.jsonl` 2026-07-10 至 2026-11-06、`metrics.jsonl` 2026-07-12 起。

## 各組檢視範圍

### Constitution（@ `6c59c6ff`）

- `content/const-01` … `const-15` 全檔逐行。略過（票已處理）：`const-01:18`（E612）、`const-04:2` 前半（E604）、`const-07:4`（E612）、`const-12:12`、`const-13:11-15`（E612、E613，新字句已檢視）、`const-15:12`、`:15` 的 release-engineer 部分、`:50`（E615、E604，新字句已檢視）。
- `content/constitution-rationale.md:1-261`。略過：`:49`、`:180`（E604）、`:70`、`:88-91`（E612）、`:237`（E615）。
- `prompts/constitution-manifest.ts:1-55`：無發現。
- 查證後無問題：`skill-coordinator` 5 處引用都對得到 coord-*.md 段落（`docs/config.md:587`）；§7 architect `Deferred Resources` 在 E609 後仍留在 core（`docs/tickets/E609.md:58-60`）；`task_size` 仍有讀者（`content/skill-pm.md:78`、`content/skill-sr-engineer.md:13`）。

### coordinator（@ `6c59c6ff`）

- `content/coord-01-core-head.md:1-87`。略過：`:17`（E613）、`:18`、`:74`、`:76`（E611 改寫，新字句已檢視）、`:44` 的 `pass_budget` 子句（E612）。
- `content/coord-02-host-dispatch.md:1-40`，含 E604 新增的 Role guide 行。
- `content/coord-03-core-fallback.md:1-104`。略過：`:11` release-engineer 括號、`:48`、`:61` release 半句（E615）、`:36`（E612）；`:26` E615 新字句已檢視。
- `content/coord-04` … `coord-07` 全檔；`prompts/skill-manifest.ts`、`prompts/coordinator.ts`：無發現。
- 已答、不列：release-engineer 場留給檢視 #2（doc-writer 場 R3）、#6（doc-writer 場 R1）。

### coordinator-lite（@ `6c59c6ff`）

- `content/skill-coordinator-lite.md:1-52` 全檔；無票觸及。`prompts/coordinator-lite.ts:1-11` 無發現。對照讀 `templates/claude-code-agents/lite.md:1-9`。

### pm（@ `6c59c6ff`）

- `content/skill-pm.md:1-119` 全檔。略過：`:6-8`、`:18`、`:19`、`:33`、`:37-72`（E607 搬到 role guide）、`:80`（E615）、`:108`（E612）、`:111` design-link 規則與 `:117` design-link 欄（E608）。以票的新字句檢視：`:17`、`:89`（E607）、`:111`、`:117`（E608）、`:32`、`:85`、`:91`、`:93`（E611）。
- 原 P7（coordinator `coord-01:20`）已由 R7 裁定，pm 側不改。

### architect（@ `6c59c6ff`）

- `content/skill-architect.md:1-90` 全檔。略過：`:6-8`、`:17-18`、`:21-26`、`:37`、`:40-68`（E609 搬到 role guide）、`:27`、`:75`、`:89`（E609 刪除）。以 E609 新字句檢視：`:13`、Matrix 項（取代 `:20`、`:28`、`:29`）、`:35`、`:38`、`:76`、新增的 `baseline unreachable` 列。

### qa-engineer（@ `6c59c6ff`）

- `content/skill-qa-engineer.md` 檢視 `:1-5`、`:8-15`、`:17`、`:19-38`、`:42`、`:44-50`、`:52-72`。略過：`:6-7`、`:18`、`:39-41`、`:43`（E605 刪）、`:16`（E615 刪）、`:51`（E605 改寫，新句已檢視）、`:33` 句尾 `{{STACK}}`（E601）。

### sr-engineer（@ `6c59c6ff`）

- `content/skill-sr-engineer.md` 檢視 `:1-5`、`:9-17`、`:28-32`、`:38-64`，含 E603 新的 step 5 行與 E611 改的 `:50`。略過：`:6-8`、`:33-37`（E603 刪）、`:18-27`（E603 搬到 role guide）、`:29` 句尾 `{{STACK}}`（E601）。

### code-reviewer 與 reviewer-visual（@ `6c59c6ff`）

- `content/skill-code-reviewer.md` 檢視 `:1-5`、`:8-14`、`:16-29`、`:31-82`、`:84-105`，含 E606 新寫的 step 4 與 6a。略過：`:6-7`、`:15`、`:30` 句尾、`:72`（E606）、`:71`、`:72`、`:82` 的 `{{STACK}}`（E601）。不重開：step 6 禁 `git stash`（code-reviewer 場 R1）。
- `content/skill-reviewer-visual.md` 檢視 `:1-97`、`:101-136`，含 E611 新寫的 Step A.0。略過：`:98-100`（E612 刪）、`:10`、`:67`、`:87` 的 design-auditor 字樣（E612 改寫）。

### integrator（@ `6c59c6ff`）

- `content/skill-integrator.md:1-290` 全檔。略過：`:30` 句尾、`:52`、`:66` 括號、`:222` 發版子句（E615）。§6 授權核對：所用 git／gh 操作都在 base list 或 integrator 授權內，例外見 I9。I11（開 PR 的授權，release-engineer 場留給檢視 #1）由 R2 決定保留，不另列。
- 另檢視 `docs/lane-protocol.md:48`、`:74`、`:164`（I12）。

### conductor（@ `6c59c6ff`）

- `content/skill-conductor.md:1-51` 全檔；無票觸及。不跑 git 寫入（`:47`）。

### spec-workshop（@ `6c59c6ff`）

- `content/skill-spec-workshop.md:1-44` 全檔。E6* 票中只有 E611 觸及本檔（`grep -ln skill-spec-workshop docs/tickets/E6*.md`），只新增：change 6 在 `:31` 之後加一個 Outputs bullet（`docs/tickets/E611.md:73-75`），新字句已檢視。
- 不重開：`:34` 的 `docs/*` PR 授權（W1，R2）；`:18` step 2 加「變舊的使用者文件列進 allowed paths」（K10，R6）。
- 對照讀：`docs/config.md:55-59`、`:462-480`、`:262-290`；`content/skill-integrator.md:89-98`、`:218`；`content/skill-ticket-reviewer.md:12`、`:22`。

### ticket-reviewer（@ `6c59c6ff`）

- `content/skill-ticket-reviewer.md:1-42` 全檔。E6* 票沒有改本檔的文字（`grep -n skill-ticket-reviewer docs/tickets/E6*.md` 只命中 E605 的 role-guide 測試情境）；E612、E613、E615、E616 只為角色清單與計數動 `test/e481-ticket-reviewer.test.mjs`。
- 對照讀：`templates/claude-code-agents/ticket-reviewer.md:1-9`；`content/const-15-core-tail.md:18-22`；`tools/hygiene-scan.ts:17-37`、`:517`；R43–R63。

## 發現（Constitution 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| C1 | `content/const-04-design-surgical.md:2` 後半 (b)(c) | 寫錯 | 改寫：judge 是 code-reviewer（經 reviewer-visual），「sr-engineer fixes, code-reviewer judges」 |
| C2 | `content/constitution-rationale.md:185` | 寫錯 | 改寫「QA still independently verifies」為 judge（code-reviewer，經 reviewer-visual） |
| C3 | `content/const-05-core-standards.md:14` | 寫錯 | 事前讀取清單補 `tw_void_task`（`tools/tasks.ts:104`） |
| C4 | `content/const-05-core-standards.md:8` | 角色錯置 | 拿掉 Test strategy 的「(qa-engineer)」標籤 |
| C5 | `content/const-05-core-standards.md:9` | — | 保留（coordinator 與 qa 的雙方約定） |
| C6 | `content/const-05-core-standards.md:19` | 寫錯 | 括號改為 `(handoff schema v7)` |
| C7 | `content/const-15-core-tail.md:11` | 寫錯 | 括號改為 `(a tracked file the workspace keeps for this; this rule names no path for it)`；規則保留 |
| C8 | `content/const-15-core-tail.md:16`；`content/const-08-chain-31-mid.md:1` 末句、`:2`、`:5` | 寫錯 | 三個路徑前加 `agc's` |
| C9 | `content/const-15-core-tail.md:15`（E615 新句） | 寫錯 | `docs/*` 命名空間改為 `git switch <target>` 與「workspace 的 PR host 對應的開 PR／auto-merge 指令（`agc pr-host`）」 |
| C10 | `content/const-15-core-tail.md:15` 其餘（PR 授權）；來源：release-engineer 場留給檢視 #1 | — | 保留（R2） |
| C11 | `bin/agent-governance-context.mjs:56-69`（`const-08:3` 經 hook 送出） | 寫錯 | hook 組好 constitution 後套用 `fillInstallRoot`；`compose-equivalence` 的 placeholder 檢查擴及 hook |
| C12 | `templates/agent-adapters/claude.md:13`、codex／antigravity 範本 `:12`、`CLAUDE.md` Execution Profile | 寫錯 | 浮水印改為指回 §1 的表（釘定模型才帶 tier） |
| C13 | `content/constitution-rationale.md:217-234` 等 | — | 保留（往事記錄，不送進 prompt） |
| C14 | `content/const-08-chain-31-mid.md:1` Cut-Approval Gate 的 same-context 括號 | 寫錯 | 拿掉 lite（R19） |

## 發現（coordinator 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| K1 | `content/coord-01-core-head.md:20`、`:32` | 寫錯 | `:20` 改派 `pm`（由 pm 決定是否走 architect，Constitution §4）；`:32` 改為「Requires a design decision the build depends on」（R7） |
| K2 | `content/coord-01-core-head.md:24`；來源：researcher 場留給檢視 #1 | 寫錯（遺漏） | research、investigate、compare、feasibility 併進「execute directly」列（R8） |
| K3 | `content/coord-03-core-fallback.md:11` 標籤、`:37` | 寫錯 | lease 段標籤改為 `**Feature lease**`，`:37` 改為「(see *Feature lease* above)」 |
| K4 | `content/coord-01-core-head.md:46`、`:48`、`:55`、`:60` | 不再使用 | `figma link`、`key visual widgets` 兩欄改為 `ticket file`（R9） |
| K5 | `content/coord-07-core-sop.md:6-7` 之間 | 寫錯（漏步驟） | 插入 4b：Design source and ticket file 的停止回覆結束本回合 |
| K6 | `content/coord-02-host-dispatch.md`（E604 新增的 Role guide 行） | 寫錯（票的新字句） | 加「(for `reviewer-visual`: `tw_switch_role("code-reviewer")`)」 |
| K7 | `content/coord-03-core-fallback.md:3` | 寫錯 | 括號拿掉 coordinator-lite |
| K8 | `content/coord-03-core-fallback.md:7` | 寫錯 | 改為等人類叫 agent 繼續或自己啟動該角色的 prompt |
| K9 | `content/coord-03-core-fallback.md:11` | 角色錯置 | 刪掉 Feature-close roll-up obligation（integrator Stage 6 已做）；lease 與錨定規則保留 |
| K10 | `content/skill-spec-workshop.md:18`；來源：doc-writer 場留給檢視 #1 | 不再使用 | coord-03:26 照 E615；spec-workshop step 2 加「把變舊的使用者文件列進 allowed paths」 |
| K11 | `content/coord-03-core-fallback.md:50` 之前 | 不再使用 | 插入步驟 0：沒有波次時 coordinator 先把完成的票在 backlog 標 done |
| K12 | `content/coord-06-host-token.md:7` | 寫錯 | hook 路徑加 `<agc install>/`，接線改指 `<agc install>/docs/install.md` |
| K13 | `content/coord-07-core-sop.md:13` | 寫錯 | 直接執行後不呼叫 `tw_update_state`（R10） |
| K14 | `driftBaselineIds`；來源：release-engineer 場留給檢視 #3 | — | 保留 |
| K15 | gate retro 觸發；來源：release-engineer 場留給檢視 #4 | — | 保留（E614 已搬到本 repo release skill step 17） |
| K16 | metrics `version`；來源：release-engineer 場留給檢視 #5 | — | 保留；`docs/gate-retro-procedure.md:35` 補語意說明 |
| K17 | `content/coord-03-core-fallback.md:59` | 寫錯 | PR 指令依 `prHost`／`prAutoMerge`（同 spec-workshop:34）；`git switch <target>`；`agc's docs/config.md`（承 R2、C9） |

## 發現（coordinator-lite 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| L1 | `content/skill-coordinator-lite.md:26` | 寫錯 | 升級門檻改為 ≥ 2 source files（R12） |
| L2 | `content/skill-coordinator-lite.md:32` | 寫錯（本 repo 路徑） | 例子改為「the config loader and the persisted state schema」 |
| L3 | `content/skill-coordinator-lite.md:21` | 寫錯、不再使用 | 需要切票就停下並建議 `/teamwork`；保留 `CUT_APPROVAL_REQUIRED` 不會觸發的事實（R13） |
| L4 | `content/skill-coordinator-lite.md:41-49` | 不再使用、寫錯 | 整段刪除（R14） |
| L5 | `content/skill-coordinator-lite.md:51` | 寫錯 | 以 lite subagent 釘定模型執行時帶 tier |

## 發現（pm 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| P1 | `content/skill-pm.md:10` | 寫錯 | 最終回覆改為 `Done. Spec in specs/<feature>.md, tasks in the lane ledger.`，並寫明 Gate Summary 自定最終回覆的列優先 |
| P2 | `content/skill-pm.md:25`、`:28`、`:31`、`:32`、`:110` | 寫錯 | 檔尾新增 `## Escalation Routes`（5 列，Blocked，`next_role` human，`agent_id="pm"`）；五處改為依表升級 |
| P3 | `content/skill-pm.md:34` 第二句 | 不再使用 | 刪除 |
| P4 | `content/skill-pm.md:35` 末句 | 寫錯（出處） | 括號改指 `<agc install>/docs/ticket-format.md` *Batch summary*，註記由 integrator 寫 |
| P5 | `content/skill-pm.md:85`；來源：researcher 場留給檢視 #2 | 寫錯 | 句首改為人類提供的研究資料（R17） |
| P6 | `content/skill-pm.md:91` 末句 | 寫錯 | 補 `hop_count`，並寫明超過上限接手後與人類重新界定範圍 |
| P8 | `content/skill-pm.md:91` 路由判準 | 不再使用（風險） | pm 不改；改 architect Matrix（R16） |
| P9 | `content/skill-pm.md:93` | 寫錯 | 刪「(AC1)」；「AC4 opt-back-in」改為「Opt back in」 |
| P10 | `content/skill-pm.md:103` 後半 | 不再使用 | 刪除 Deferred-surface gate 兩句 |
| P11 | `content/skill-pm.md:103` 前半、`:104`、`:106` | 寫錯 | 切分記在 task 順序與 `scope_decision_why`；`:106` 只留 `scope_decision: "single-feature"`，多 feature 時停下交人類；`.current/feature-split.md` 不由 pm 寫 |
| P12 | `content/skill-pm.md:105` | 角色錯置、寫錯 | 處理欄改寫（R18） |
| P13 | `content/skill-pm.md:111` | 寫錯 | same-context 括號拿掉 lite（Constitution 側見 R19） |
| P14 | `bin/agc-init.mjs:1006-1040`、`:1567`、`scripts/release.mjs:54`、`docs/lane-protocol.md:47`；來源：researcher 場留給檢視 #3、doc-writer 場留給檢視 #2 | — | 四處保留 |

## 發現（architect 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| A1 | `content/skill-architect.md:19`、`:74` | 寫錯 | Deferred Resources 與 step 4 改讀 handoff 的 `external_refs`（R21） |
| A2 | `content/skill-architect.md:72-73` | 寫錯（漏讀票檔） | step 2 讀票檔 `## Scenarios` 與 `## Added during build`；step 3 以 scenarios 判斷 |
| A3 | `content/skill-architect.md:35`（E609 新字句）、E609 新增的 `baseline unreachable` 列 | 角色錯置 | architect 自己設計到達機制；產品無法驅動時才升級，`next_role` 改 human（R20） |
| A4 | `content/skill-architect.md:36` | 角色錯置 | hook 列在 Affected Files／Interface Contracts；pm 切錯時依 `spec incomplete` 升級 |
| A5 | E609 後 Matrix 段首 | 不再使用（風險） | 依 R16 改寫 |

## 發現（qa-engineer 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| Q1 | `content/skill-qa-engineer.md:56`、`:42` | 寫錯 | `REPRO_MANIFEST_MISSING` 落在 sr 的第一筆寫入（bug 票另在 code-reviewer 的 claim）；qa 在 step 7 之前寫好其中一個檔 |
| Q2 | `content/skill-qa-engineer.md:23` | 寫錯（漏列） | Artifact 補 `## Visual Checks` |
| Q3 | `content/skill-qa-engineer.md:44`；`content/skill-reviewer-visual.md:40` | 寫錯 | 門檻取自 `## Visual Baselines` 的 `threshold` 欄，缺省 `0`（R24） |
| Q4 | `content/skill-qa-engineer.md:55` 括號 | 寫錯 | 改為「bug 票上你記了 no-new-test 時，sr-engineer 附加它的重現測試」（R25） |

## 發現（sr-engineer 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| S1 | `content/skill-sr-engineer.md:11-13` | 寫錯 | 加 step 1a claim（R27） |
| S2 | `content/skill-sr-engineer.md:40`、`:59`、`:64` | 寫錯 | 三處加 `agent_id="sr-engineer"` |
| S3 | `content/skill-sr-engineer.md:28` | 寫錯 | `REPRO_MANIFEST_MISSING` 擋的是 code-reviewer 的 claim；「AC6 escape」改「No reproduction possible」；「the step 7a format」改「the format qa-engineer uses」 |
| S4 | `content/skill-sr-engineer.md:17` | 寫錯 | 拿掉 `impl path` |
| S5 | `content/skill-sr-engineer.md:29` | 寫錯（漏讀） | 加讀 `## Added during build` |
| S6 | `content/skill-sr-engineer.md:39` | 不再使用、寫錯 | 刪除 7a（R25） |
| S7 | `content/skill-sr-engineer.md:58` | 角色錯置 | 只改程式，不寫進 review report（R28） |
| S8 | `content/skill-sr-engineer.md:49` | 寫錯 | note 加角色前綴 `sr-engineer: task oversized — <id>: recommend PM split` |

## 發現（code-reviewer 與 reviewer-visual 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| R1 | `content/skill-code-reviewer.md:70` | 寫錯（缺出口） | claim 被 `REPRO_MANIFEST_MISSING` 拒絕時停下、不寫 state，回報讓 sr 重派（R32） |
| R2 | `content/skill-code-reviewer.md:82` | 寫錯 | checkpoint 呼叫補 `status=In_Progress, agent_id="code-reviewer"` |
| R3 | `content/skill-code-reviewer.md:18` | 寫錯 | round 段只用在 review report；judge report 由 server 每次 PASS／FAIL 寫一段 |
| R4 | `content/skill-code-reviewer.md:14` | 寫錯 | Clean context 加 6a 適用時的 `design/<feature>.md` 與視覺檢查紀錄 |
| R5 | `content/skill-code-reviewer.md:80` | 寫錯 | 「pm 的偏離表」改為票的討論紀錄中的裁定 |
| R6 | `content/skill-reviewer-visual.md:61`；來源：design-auditor 場留給檢視 #1 | 寫錯 | 指紋改為 baseline 檔的內容雜湊或該列的 `source node` |
| R7 | `content/skill-reviewer-visual.md:77` | 寫錯 | 改為：超過門檻的 surface 先讀其上 widget 的 isolation capture 判形狀 |
| R8 | `content/skill-reviewer-visual.md:28` | 角色錯置、寫錯 | 多值屬性是 scenario defect，FAIL 給 pm，人類在設計檔加各情境 baseline |
| R9 | `content/skill-reviewer-visual.md:85` | 寫錯 | 刪除 |
| R10 | `content/skill-reviewer-visual.md:20`、`:22`、`:46`、`:94` | 寫錯 | `impl path` 改為 diff check 紀錄中的實際圖；刪 `:94` |
| R11 | `content/skill-reviewer-visual.md:38`、`:56` | 不再使用 | 刪除 B0 與矩陣列；server 例外保留（R34） |
| R12 | `content/skill-reviewer-visual.md:8` 末句 | 寫錯 | 尺寸不符的紅燈由錯誤表的 dimension 列處理 |
| R13 | `content/skill-reviewer-visual.md:28`、`:69` | 寫錯 | `<agc install>/content/skill-code-reviewer.md` 改為 `skill-code-reviewer` |
| R14 | `content/skill-reviewer-visual.md:92-95` | 寫錯 | 記進視覺報告，回 code-reviewer step 7，由 step 9 寫退回（R35） |
| R15 | `content/skill-reviewer-visual.md:6` | 寫錯（遺漏） | 每個 task id 一份，`covers:` 不算 |
| R16 | `content/skill-reviewer-visual.md:16`（E611 change 7 新字句） | 寫錯（輕微） | 「Figma URL」改媒介中立；刪「表不存在時 server 擋 PASS」前半句；改在 E611 票面 |

## 發現（integrator 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| I1a | `content/skill-integrator.md:87` | 不再使用 | 輸入改為 backlog 列、票檔與核准的波次表、spec（執行計畫與 Stage 0 cut 檔拿掉） |
| I1b | `content/skill-integrator.md:202` 末句 | 不再使用 | 佇列與里程碑改為「新列的 priority 與 depends-on，後續波次依賴時在最終回報說明」 |
| I1c | `content/skill-integrator.md:206`、`:214` | 不再使用 | 刪 5c-5；`:214` 改為「(in the bookkeeping commit)」 |
| I1d | `content/skill-integrator.md:212` | 不再使用 | 「queue them (5c-1)」改為「list them in the final report (step 7)」 |
| I1e | `content/skill-integrator.md:215` 括號 | 不再使用 | 改為「(backlog rows and done-marks)」 |
| I1f | `content/skill-integrator.md:247-248` | 不再使用 | 決策權表兩列改為 backlog 列的 priority／depends-on 與「是否進入本清單的某一波」 |
| I2 | `content/skill-integrator.md:204` | 寫錯 | 完成標記引用 lane 在 `integ/<feature>` 的 merge sha 與清單路徑，不引用 PR 編號與報告路徑 |
| I3 | `content/skill-integrator.md:192-195` | 寫錯 | brief 點名 code-reviewer core 的 Integrator merge review 列（R37） |
| I4 | `content/skill-integrator.md:197` | 寫錯 | brief 點名 qa-engineer core 的 Integrator regeneration 列（R37） |
| I5 | `content/skill-integrator.md:24`、`:41`、`:58`、`:66`、`:74-83`、`:87`、`:98`；`content/skill-pm.md:113` | 角色錯置、不再使用 | 刪除 Stage 0（R36） |
| I6 | `content/skill-integrator.md:94`、`:98` | 寫錯（漏寫） | 補 `## Dispatch pins`，Stage 2 呈給人類 |
| I7 | Stage 6 step 1 之下 | 寫錯（缺步驟） | 新增「人類放棄的 lane 或波次」子項（R38） |
| I8 | `content/skill-integrator.md:91`、`:111`、`:133` | 寫錯 | 加「agc's」／「agc's generic」 |
| I9 | `content/skill-integrator.md:238` | 不再使用、寫錯 | 改為 `branch -d integ/<feature>`（6-6）；Constitution 授權延後（R39） |
| I10 | `content/skill-integrator.md:202` 子句 | 寫錯 | 改為「code-reviewer's recommended / optional findings」 |
| I12 | `docs/lane-protocol.md:48`、`:74`、`:164` | 寫錯 | `:74`、`:164` 改「code-reviewer 的」；`:48` 改「在證據被刪除之前」 |

## 發現（conductor 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| D1 | `content/skill-conductor.md:10` | 寫錯（前後矛盾） | 刪「the addendum may give the repo's own call form」子句 |
| D2 | `content/skill-conductor.md:16` | 寫錯（不完整） | 補報告第一項與清單 `target:` 兩項檢查 |
| D3 | `content/skill-conductor.md:29` | 寫錯（漏寫） | 補「接手調節 <manifest>，第 <n> 波次已關閉」這一行的說明 |

## 發現（spec-workshop 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| W2 | `content/skill-spec-workshop.md:34`（`gh pr merge --auto --merge` 句）；`docs/config.md:59`、`:471` | 寫錯 | R58 |
| W3 | `content/skill-spec-workshop.md:34` 第一句；E611 change 6 bullet（`docs/tickets/E611.md:73-75`）；`docs/config.md:288` | 寫錯 | R59 |
| W4 | `content/skill-spec-workshop.md:21` 第一句 | 寫錯（E611 後缺一項） | R60 |
| W5 | `content/skill-spec-workshop.md:19` 第一句 | 查無問題 | R61（保留） |
| W6 | `content/skill-spec-workshop.md:21`（Figma 與 prototype 句） | 寫錯（綁定單一工具） | R57 |
| W7 | `content/skill-spec-workshop.md:21`（dispatch 句） | 寫錯（交接缺項） | R61 |
| W8 | `content/skill-spec-workshop.md:19`、`:21`；E611 change 1 的 design format（`docs/tickets/E611.md:28-46`）；`content/skill-reviewer-visual.md:61` | 寫錯（E611、E612 後缺項） | R43–R55（方向 R43；細節 R44–R55）。缺口：G1 連結切票後沒有載體（design-auditor 場 R8 刪 `## Source`、`docs/tickets/E611.md:41`、`content/skill-spec-workshop.md:31`、`content/const-15-core-tail.md:18-22`）；G2 core 沒有任何一步匯出 `baseline path` 的圖與素材（design-auditor 場 R6 把方法移到 craft；`content/skill-sr-engineer.md:17` 要讀這些圖）；G3 採用者沒有抓不到時的退路（原 `content/skill-design-auditor.md:70` 隨 E612 刪除）；G4 §7 外部參照稽核只在 pm（`content/skill-pm.md:107`），spec-workshop 完成條件不檢查。（`content/skill-reviewer-visual.md:61` 的指紋已由 code-reviewer 組 R6 裁定、經 R31 通過，不屬 W8） |
| W8a | `content/const-02-design-mvp.md:3`、`content/constitution-rationale.md:43-46` | 寫錯（回抓設計來源） | 範圍基準改為「the design file and its exported baseline images」（R56） |
| W8b | `content/const-02-design-mvp.md:4` | 寫錯（未定誰匯出） | 素材改為取用 design 檔 Asset manifest 所列、切票時匯出的檔（R45、R56） |
| W8c | `content/skill-pm.md:31` | 寫錯（回抓設計來源） | Widgets 表不存在時改為停給人類，寫法同 E611 change 3 的 VSA（R56） |
| W8d | `content/skill-qa-engineer.md:33` | 寫錯（漏列） | 「先讀」加 `design/<feature>.md` 與匯出的 baseline 圖（R56） |
| W8e | `content/skill-architect.md:23`（E609 搬到 qa role guide） | 寫錯（與 R24 不一致） | 門檻改讀 design 檔 `## Visual Baselines` 的 `threshold` 欄（R56） |
| W8f | `content/skill-reviewer-visual.md:46`；`content/const-11-design-chain-32.md:7`、`content/coord-05-core-visual-drift.md:6`、`content/constitution-rationale.md:145`；`content/skill-pm.md:90`、`:111`（`:111` 的 design-link 段先由 E608 刪除）；E611 change 7 與 S4 | 措辭 | 「user-supplied baseline」→切票時匯出的 baseline；「Figma node ids」→`source node` ids；pm「ticket cut」→task cut；E611 依 R16 改媒介中立（R56） |

## 發現（ticket-reviewer 組）

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| T1 | `content/skill-ticket-reviewer.md:12` 第一句、`:19` | 寫錯（E611 後缺 design 檔） | 讀取清單加票 `design` 欄位所指的 design 檔；check 2 改為裁定落到情境或 design 檔、每列 `## Visual Baselines` 追溯到裁定（R63） |
| T2 | `content/skill-ticket-reviewer.md:22` | 寫錯（輸入不可得） | 用 workshop 在 dispatch 中指名的 manifest 或 trial manifest；沒指名就要，絕不自己寫（R63） |
| T3 | `content/skill-ticket-reviewer.md:23` | 寫錯（比 §6 窄） | 改為 §6 資訊衛生列出的全部類別（R63） |
| T4 | `content/skill-ticket-reviewer.md:19` | 寫錯（R45 後漏檢） | check 2 句尾加：design 檔列出的每個 `baseline path` 與 Asset manifest 檔都存在（R63） |

## 發現（R43 跨組查證，N 系列）

R43 之後派 subagent 對照 R43 的流程查 Constitution、coordinator core 與 pm、architect、qa-engineer、sr-engineer、code-reviewer、reviewer-visual 的結果；R44–R55 引用的 N 號定義於此。

| 編號 | file:line | 類別 | 裁定 |
|---|---|---|---|
| N1 | `content/const-02-design-mvp.md:4`；`content/skill-design-auditor.md:69`、`:72`、`:73`、`:90`（E611 change 8 移到 craft） | 寫錯（未定誰、何時匯出） | R45；`const-02:4` 文字見 W8b |
| N2 | `content/const-02-design-mvp.md:3`；`content/constitution-rationale.md:43-46` | 寫錯（範圍基準是設計工具 node） | 併入 W8a（R56） |
| N3 | `content/skill-pm.md:31` | 寫錯（pm 回抓設計來源） | 併入 W8c（R56） |
| N4 | `content/skill-sr-engineer.md:22`、`:23`、`:26`（E603 原文搬到本 repo sr role guide） | 寫錯（回抓；指向已刪角色） | R49 |
| N5 | `content/skill-reviewer-visual.md:77` | 寫錯（比對對象是設計工具元件 node） | R53 |
| N6 | `content/const-15-core-tail.md:46`；`content/constitution-rationale.md:253-259`；`content/skill-pm.md:107`；`content/coord-03-core-fallback.md:35`；R21 | 寫錯（外部參照只由 pm 抓與記帳） | R48 |
| N7 | `content/skill-reviewer-visual.md:87`、`:96`、`:97`（及 `:28` 的 R8） | 角色錯置（設計缺陷交 pm） | R54 |
| N8 | `content/skill-code-reviewer.md:80`（發現 R5） | 寫錯（下游讀討論紀錄） | R44 |
| N9 | `content/skill-pm.md:85` | 角色錯置（pm 自補設計值） | R52 |
| N10 | `content/skill-qa-engineer.md:33` | 寫錯（漏列 design 檔與圖） | 併入 W8d（R56） |
| N11 | `content/skill-architect.md:23`（E609 搬到 qa role guide） | 寫錯（與 R24 不一致） | 併入 W8e（R56） |
| N12 | `content/coord-01-core-head.md:40`；`content/coord-07-core-sop.md:6` | 寫錯（Feature-Scope Gate 排在設計來源偵測前） | R50 |
| N13 | `content/constitution-rationale.md:217-219`；`CONTRIBUTING.md:107-117` | 未決（匯出的圖放哪、要不要 commit） | R46 |
| N14 | `content/skill-reviewer-visual.md:46`；`content/const-11-design-chain-32.md:7`；`content/coord-05-core-visual-drift.md:6`；`content/constitution-rationale.md:145`；`content/skill-pm.md:90`、`:111`；E611 change 7 與 S4 | 措辭 | 併入 W8f（R56） |
| N15 | R16；`content/skill-qa-engineer.md:15`、`:38`、`:44` | 風險（qa 無實作時的到達方式） | R51 |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-17 | Constitution 組 C1–C13 | 全部依建議（見上表「發現（Constitution 組）」） | — |
| R2 | 2026-12-17 | Q1 — 開 PR 的授權（C10，release-engineer 場留給檢視 #1） | 保留 integrator、coordinator、spec-workshop 在開發流程中開 PR 的授權；「怎麼開、要不要自動 merge」維持由 `prHost`、`prAutoMerge`、`waveDoneAt` 交給使用者；`docs/*` 命名空間依 C9 改為 workspace PR host 的對應指令。理由：這些 PR 是開發流程本身的落地步驟，不是 R7 所說「工作完成之後」 | — |
| R3 | 2026-12-17 | Q2 — 依賴稽核的記錄位置（C7） | 保留 build gate 依賴稽核；括號改為不指定路徑的「workspace 為此保留的追蹤檔」；不新增 config key | — |
| R4 | 2026-12-17 | Q3 — C11、C12 的票 | 切成一張獨立的票（只改 `bin/agent-governance-context.mjs`、`templates/agent-adapters/`、`CLAUDE.md` 及其測試），不與 constitution 的票同檔，可並行 | — |
| R5 | 2026-12-17 | Q4 — Constitution 的票 | C1、C3、C4、C6–C9 與 C2 放同一張票 E610，第 16 波，依賴 E616，一次重生 compose golden | — |
| R6 | 2026-12-17 | coordinator 組 K1–K17 | 全部依建議（見上表「發現（coordinator 組）」） | — |
| R7 | 2026-12-17 | Q5 — 設計類請求的路由（K1） | design、architecture 派給 pm，由 pm 決定是否走 architect；`coord-01:32` 改為 build 依賴的設計決策；不產生 build 的設計研究留在 4a(i) 由 coordinator 直接做 | — |
| R8 | 2026-12-17 | Q6 — 研究類請求（K2） | research、investigate、compare、feasibility 併進 `coord-01:24` 的「execute directly」列；不新增角色，不重開 researcher 場的刪除裁定 | — |
| R9 | 2026-12-17 | Q7 — 多 feature 拆分表（K4） | 只把兩個設計欄位換成 `ticket file`；整個多 feature 拆分是否交給 spec-workshop，延後到 6.0.0 之後 | — |
| R10 | 2026-12-17 | Q8 — coordinator 直接執行後寫不寫 state（K13） | 不寫：沒有觸發 Complexity Scope Gate、由 coordinator 直接做的工作，做完不呼叫 `tw_update_state` | — |
| R11 | 2026-12-17 | coordinator-lite 組 L1–L5 | 全部依建議（見上表「發現（coordinator-lite 組）」） | — |
| R12 | 2026-12-17 | Q9 — lite 升級門檻（L1） | 改為 ≥ 2 個原始檔，與 `/teamwork` 的 Complexity Scope Gate 一致 | — |
| R13 | 2026-12-17 | Q10 — lite 的切票段（L3） | 需要切票就停下並建議 `/teamwork`，不再 inline 呈現切票等待核准 | — |
| R14 | 2026-12-17 | Q11 — lite 的浮水印驗證段（L4） | 整段刪除；派出 lite subagent 時的檢查由 coordinator 的 coord-04 負責 | — |
| R15 | 2026-12-17 | pm 組 P1–P14 | 全部依建議（見上表「發現（pm 組）」） | — |
| R16 | 2026-12-17 | Q12 — Visual Baselines 的 Matrix 由誰保證（P8、A5） | pm 路由判準不變；architect 的 Matrix 改為「architect 有執行且設計檔有 `## Visual Baselines` 時必填」，並寫明沒有經過 architect 時由 qa-engineer 4g 自行把畫面驅動到各狀態 | — |
| R17 | 2026-12-17 | Q13 — pm step 2 的 research 措辭（P5） | 改為「research notes the human supplies (by convention under `research/`)」；保留慣例與路徑 | `2026-12-17-role-guide-researcher.md` R4（部分：`content/skill-pm.md:85` 的措辭改寫，慣例與路徑仍保留） |
| R18 | 2026-12-17 | Q14 — Parallel-Lane Cut（P12） | 保留列名；pm 只負責不相交的 `touches`、逐 AC 依 `proof:` 分派、建議 fan-out；lane、波次、seed／join 票由 integrator 規劃 | — |
| R19 | 2026-12-17 | Q15 — Constitution 連帶修改（P13） | E610 加一項 C14：`content/const-08-chain-31-mid.md:1` Cut-Approval Gate 的 same-context dispatch 括號拿掉 lite | R5（部分：E610 範圍加 C14） |
| R20 | 2026-12-17 | Q16 — 到達機制的分工（A3） | baseline 沒有到達機制時由 architect 設計；只有產品無法驅動該狀態時才升級 `baseline unreachable`，交 human（不設 `next_role`） | `2026-12-16-role-guide-architect.md` R6（部分：`baseline unreachable` 列的 `next_role` 由 pm 改為 human） |
| R21 | 2026-12-17 | Q17 — 外部參照的帳本（A1） | Deferred Resources 與 step 4 改讀 handoff 的 `external_refs`：`user-confirmed-ignorable` 列入 Deferred Resources；spec 或票檔有、帳本沒有的參照才升級 | — |
| R22 | 2026-12-17 | architect 組 A1–A5 | 全部依建議（見上表「發現（architect 組）」） | — |
| R23 | 2026-12-17 | qa-engineer 組 Q1–Q4 | 全部依建議（見上表「發現（qa-engineer 組）」） | — |
| R24 | 2026-12-17 | Q18 — 視覺門檻放哪（Q3） | design format 的 `## Visual Baselines` 加 `threshold` 欄，由人類在 spec-workshop 裁定，缺省 `0`；在 E611 的 design format 內一起改 | — |
| R25 | 2026-12-17 | Q19 — sr 7a 的去留（Q4、S6） | 刪除 sr step 7a；bug 票的重現測試由 3b 記錄；qa `:55` 括號只指 bug 票 | — |
| R26 | 2026-12-17 | Q20 — 與未實作切分票的順序 | qa、sr、code-reviewer 三組的修改併進 E605、E603、E606 的票面，一次實作；三張票的修訂在本紀錄註明 | — |
| R27 | 2026-12-17 | Q21 — sr 的 claim（S1） | sr 加 step 1a claim，動任何檔案前寫 `sr-engineer:In_Progress`；claim 被 `REPRO_MANIFEST_MISSING` 拒絕時停下、不改檔、不再寫 state，回報讓 qa 重派 | — |
| R28 | 2026-12-17 | Q22 — sr 回覆寫在哪（S7） | 不寫進 review report；必要說明放在 sr 自己寫入的 `pending_notes` | — |
| R29 | 2026-12-17 | Q23 — pm、architect、reviewer-visual 的修改也併進切分票 | pm 組併進 E607、architect 組併進 E609、reviewer-visual 併進 E606（E611、E612 已改到的段落併進那兩張）；只有沒有切分票覆蓋的檔案才開新票 | R26（部分：範圍擴及 pm、architect、reviewer-visual） |
| R30 | 2026-12-17 | sr-engineer 組 S1–S8 | 全部依建議（見上表「發現（sr-engineer 組）」） | — |
| R31 | 2026-12-17 | code-reviewer 與 reviewer-visual 組 R1–R16 | 全部依建議（見上表「發現（code-reviewer 與 reviewer-visual 組）」） | — |
| R32 | 2026-12-17 | Q24 — claim 被拒的寫法（R1） | SOP 寫出錯誤碼 `REPRO_MANIFEST_MISSING`；`gates/registry.ts:85` 對照註解、`error-code-contract`、`e462`、`e453` 一起改 | — |
| R33 | 2026-12-17 | Q25 — design format 的 `impl path` 欄（R10、S4） | 在 E611 的 design format 刪除 `impl path` 欄 | — |
| R34 | 2026-12-17 | Q26 — carry-forward（R11） | 刪 reviewer-visual 的 Step B0 與矩陣列；server 端 carry-forward 例外（`gates/visual.ts:491,573,627`）不動 | — |
| R35 | 2026-12-17 | Q27 — 視覺錯誤表的路由（R14） | widget 不符、實質偏差、檢查缺陷三列改為記進視覺報告、回 code-reviewer step 7，由 step 9 統一寫退回與路由 | — |
| R36 | 2026-12-17 | Q28 — Stage 0（I5） | 刪除 integrator Stage 0；範圍草稿與跨 repo 交接說明先交 spec-workshop，交接說明的四段格式搬到 spec-workshop 的輸入說明；刪 `content/skill-pm.md:113` 的 *Integrator Stage 0 cut* 列（併入 E607） | — |
| R37 | 2026-12-17 | Q29 — 合併審查與 golden 重生的派工模式（I3、I4） | code-reviewer core 加「Integrator merge review」列（併入 E606），qa-engineer core 加「Integrator regeneration」列（併入 E605），各自寫明不寫 state、輸出與範圍；integrator 的 brief 只點名用哪一列 | — |
| R38 | 2026-12-17 | Q30 — 放棄的 lane 或波次（I7） | 新增子項：人類裁定不做後由 integrator 跑 `agc feature finish --abandoned` 並調整狀態行；E610 的票順手把 `specs/fanout-e594-e596.md` 結案（狀態行 `狀態：已結案 <日期>`，補 `## 接手步驟`） | — |
| R39 | 2026-12-17 | Q31 — Constitution 的 integrator 授權（I9） | 本場只改 SOP `:238`；`content/const-15-core-tail.md:15` 的 `git worktree remove`、`git update-ref -d` 與 `gh run rerun --failed` 延後到 6.0.0 之後 | — |
| R40 | 2026-12-17 | integrator 組 I1a–I12 | 全部依建議（見上表「發現（integrator 組）」） | — |
| R41 | 2026-12-17 | conductor 組 D1–D3 | 全部依建議（見上表「發現（conductor 組）」） | — |
| R42 | 2026-12-17 | Q32 — 主機可攜性 | integrator 與 conductor 寫死 `Monitor`、`TaskStop` 與 iTerm2 的問題延後到 6.0.0 之後 | — |
| R43 | 2026-12-18 | （人類主動提出）設計稿外部連結的處理（W8） | 方向 A：來源帶設計稿連結時，spec-workshop 在切票時派 subagent 用 host 對應的設計工具抓取，與人類討論裁定後寫入票與 `design/<name>.md`；baseline 圖與素材在切票時匯出到 workspace；連結不寫進任何檔（紀錄、票、design 檔以類別加 node id 描述來源）。下游 pm（切任務）、qa-engineer（先寫測試）、sr-engineer（實作）、code-reviewer（審查）只讀票、design 檔與匯出的圖，不讀討論紀錄，也不回抓原始設計稿；設計變更由人類重開 spec-workshop（design-auditor 場 R4）。抓取方法仍是 craft（design-auditor 場 R6、R11 不變）。完成條件、抓不到時的退路、reviewer-visual 指紋另題裁定 | — |
| R44 | 2026-12-18 | Q38 — code-reviewer 5c 的依據（N8） | `content/skill-code-reviewer.md:80` 5c 判斷人類核准過的偏離時，引用承載裁定的票檔或 design 檔，不引用討論紀錄（ticket-reviewer check 2 保證裁定落到情境） | 發現（code-reviewer 與 reviewer-visual 組）R5，經 R31 通過（部分：「票的討論紀錄中的裁定」改為票檔或 design 檔） |
| R45 | 2026-12-18 | Q39 — 匯出的責任（N1、W8 G2） | spec-workshop core 寫明：切票時派 subagent 匯出 baseline 圖與素材（prototype mode 為各狀態截圖），填入 `baseline path` 與 Asset manifest；各設計工具的抓法仍是 craft | `2026-12-17-role-guide-design-auditor.md` R6（部分：匯出這一步的責任與時機進 spec-workshop core，方法仍是 craft） |
| R46 | 2026-12-18 | Q40 — 匯出圖的位置（N13） | 匯出的圖放在 design 檔旁的 `design/<name>/`，commit 與否依 `knowledge` 設定，agc 不另規定；本 repo 處理第三方設計時依 `CONTRIBUTING.md:107-113` 用 local 模式 | — |
| R47 | 2026-12-18 | Q41 — R43 的指紋子句 | 刪除 R43「reviewer-visual 指紋另題裁定」；指紋依發現（code-reviewer 與 reviewer-visual 組）R6（經 R31）：baseline 檔的內容雜湊或該列的 `source node` | R43（部分：指紋子句） |
| R48 | 2026-12-18 | Q42 — 外部參照稽核與 spec-workshop 的銜接（N6） | 票的 `design` 欄位指向的 design 檔視為切票時已抓取：pm 不回抓，在 `external_refs` 記 `{ref: "design/<name>.md", state: "fetched"}`；票或 design 檔裡以類別描述的來源不算外部參照。例外寫進 §7（`content/const-15-core-tail.md:46`）、`content/skill-pm.md:107`、`content/coord-03-core-fallback.md:35` 與 R21 的改寫 | R21（部分：加上 design 欄位的例外） |
| R49 | 2026-12-18 | Q43 — 本 repo 的 sr craft（N4） | E603 搬 sr `:22`、`:23`、`:26` 到本 repo sr role guide 時一併改：`:22`「the Figma `source node` image」→「the row's `baseline path` image」；`:23` 刪「query the Figma node directly (`get_figma_data` …) OR」，只留 STOP 升級；`:26`「the auditor's asset manifest」→「the design file's Asset manifest」 | `2026-12-16-stack-pack-portability.md` 中 E603 的原文搬移（部分：三處改寫） |
| R50 | 2026-12-18 | Q44 — Feature-Scope Gate 的順序（N12） | PRD 命中設計來源而票沒有 `design` 欄位時，跳過 Feature-Scope Gate，直接回覆先開 spec-workshop；改 `content/coord-01-core-head.md:40` 與 `content/coord-07-core-sop.md:6`；拆分本身仍依 R9 延後 | — |
| R51 | 2026-12-18 | Q45 — 沒有 architect 時 qa 的到達方式（N15） | qa 4g 驅動畫面到 canonical state 所需的到達方式（例如路由參數）視為 4c 的 open interface detail：qa 自行定義並列入 `## Open Interface Details`，sr 照測試實作 | R16（部分：補上到達方式） |
| R52 | 2026-12-18 | Q46 — pm 自行補值（N9） | `content/skill-pm.md:85` pm 只可補與設計無關的字串（錯誤訊息、log 文字）；design 檔缺的設計值（顏色、字級、畫面文案）一律 `status=Blocked`、不帶 `next_role`，停給人類重開 spec-workshop | — |
| R53 | 2026-12-18 | Q47 — widget isolation capture 的比對對象（N5） | `content/skill-reviewer-visual.md:77` 第一句「against its Figma component node」改為對照 design 檔 `## Visual Widgets` 該列的形狀與狀態清單；不另匯出元件圖 | 發現（code-reviewer 與 reviewer-visual 組）R7，經 R31（部分：補上第一句的比對對象） |
| R54 | 2026-12-18 | Q48 — 設計缺陷的退回對象（N7） | 原因在 design 檔或 baseline 圖本身（檔不在、匯出倍率錯、缺情境 baseline）時，`content/skill-reviewer-visual.md:87`、`:96`、`:97` 與 `:28` 一律 `status=Blocked`、不帶 `next_role`，停給人類重開 spec-workshop | 發現（code-reviewer 與 reviewer-visual 組）R8，經 R31（部分：FAIL 給 pm 改為停給人類） |
| R55 | 2026-12-18 | Q49 — 設計來源的完成條件與退路（W8 G3、G4） | spec-workshop 完成條件（`content/skill-spec-workshop.md:21`）加：每個設計參照都已抓取並匯出，或由人類裁定可忽略；抓不到（無對應工具或權限）時請人類匯出成圖片或 PDF，`## Mode` 為 `image` 或 `pdf` | — |
| R56 | 2026-12-18 | W8a–W8f | 全部依建議（見「發現（spec-workshop 組）」W8 列與 W8a–W8f） | — |
| R57 | 2026-12-18 | Q33 — W6 改法 | `content/skill-spec-workshop.md:21` 只把「a Figma file」改為「a design-tool file」，句子位置不動 | — |
| R58 | 2026-12-18 | Q34 — W2 `prAutoMerge` | spec-workshop 在 `prAutoMerge` 未設時照樣 arm，只有 `false` 才不 arm、改請人類合併；`docs/config.md:59` 讀者表加 spec-workshop，`:471` 標題一併修正 | — |
| R59 | 2026-12-18 | Q35 — W3 local 模式 | commit 紀錄、票檔、design 檔與匯出圖、backlog 行；`knowledge: local` 時只 commit 紀錄，並在紀錄寫一行說明票檔、design 檔、匯出的圖與 backlog 留在 primary checkout；E611 change 6 bullet 的 commit 子句改指向最後一個 Outputs bullet；`docs/config.md:288` 讀者加 spec-workshop | — |
| R60 | 2026-12-18 | Q36 — W4／T1 檢查位置 | spec-workshop 完成條件（`:21`）加「design 檔已寫，每列 `## Visual Baselines` 都追溯到裁定」，與 R55 兩項一起寫；ticket-reviewer check 2 也獨立檢查 | — |
| R61 | 2026-12-18 | spec-workshop 組 W2–W7 | 全部依建議（見上表「發現（spec-workshop 組）」）；W5 保留不改；W7 dispatch 句加交給 reviewer 的來源、紀錄、票檔、design 檔與 manifest 或 trial manifest | — |
| R62 | 2026-12-18 | Q37 — W7 與 T2 的票 | spec-workshop 組（W2–W8 中改 `content/skill-spec-workshop.md` 的部分）與 ticket-reviewer 組（T1–T4）併成一張票，放在 E611 之後的波次（T1、T4 依賴 E611 的 `design` 欄位） | — |
| R63 | 2026-12-18 | ticket-reviewer 組 T1–T4 | 全部依建議（見上表「發現（ticket-reviewer 組）」） | — |
| R64 | 2026-12-18 | Q52 — `knowledge: local` 下 baseline 圖與 CI（ticket-reviewer B3） | baseline 圖仍放 `design/<name>/`；qa capture check 在 baseline 檔不存在且 `knowledge: local` 時跳過並印出原因，`repo` 時照舊失敗（`content/skill-qa-engineer.md:44`）；視覺判定以 lane 內執行為準；漏匯出由 T4 在核准前擋下 | — |
| R65 | 2026-12-18 | Q53 — 各裁定的落點（ticket-reviewer B4） | R43–R63 依 R29 併入已動該檔的票：E603 ← R49（並修 E603 scenario `:77` 與 E611 change 4 括號）；E605 ← R51、W8d；E606 ← R44、R53、R54、W8f（reviewer-visual），並改 E606「reviewer-visual is not changed」；E607 ← R48（pm `:107`）、W8c、W8f（pm）；E609 ← R48（architect）、W8e；E610 ← R48（`content/const-15-core-tail.md:46`、`content/coord-03-core-fallback.md:35`、`content/constitution-rationale.md:253-259`）、R50、W8a、W8b、W8f（const、coord）；E611 ← R52（與 change 3 同句）、R46 與 R51 牽涉的 design format、change 1 `:30` 與 change 6 的 commit 子句（R59）、change 7 與 S4；E612 change 6 的 `:87` 只換字，路由由 E606 依 R54 改；新票（R62）← R45、R55、R57–R61 的 `content/skill-spec-workshop.md`、T1–T4、R58 與 R59 的 `docs/config.md`（`:59`、`:288`、`:471`、`:481-485`、`:492`），因 `test/e481-ticket-reviewer.test.mjs:423`、`test/e497-raw-text-tests.test.mjs:139` 排在 E616 之後的波次 | R62（部分：新票範圍加 `docs/config.md`；波次由「E611 之後」改為「E616 之後」） |
| R66 | 2026-12-18 | Q50 — 本 repo 的第三方設計（ticket-reviewer B2） | 本 repo 沒有 UI，不處理第三方設計來源；真的需要時另行裁定（本 repo 為 `"artifacts": "repo"`，`--knowledge=local` 需 local artifacts，`bin/agc-init.mjs:592-596`） | R46（部分：本 repo 用 local 模式的子句） |
| R67 | 2026-12-18 | Q51 — 素材匯出位置（ticket-reviewer B3） | 素材直接匯出到產品的素材目錄（依 repo 慣例，如 `src/assets/`），當產品碼照常 commit，Asset manifest 記此路徑；`design/<name>/` 只放 baseline 圖 | R46（部分：素材不放 `design/<name>/`） |
| R68 | 2026-12-18 | Q54 — R43「下游不讀紀錄」的範圍（ticket-reviewer A8） | 下游角色的設計值與裁定只從票和 design 檔取得；票的 Context 可引用紀錄作背景，但不作施工依據 | R43（部分：「不讀討論紀錄」限定為上述範圍） |
| R69 | 2026-12-18 | Q55 — pm 的 source 欄與 W8c 的條件（ticket-reviewer A6） | W8c 只在 design 檔存在且 `## Mode` ≠ `no-design` 時適用；`content/skill-pm.md:25`、`:28` 的 source「Figma node id」改為「design 檔的 `source node`」，`authored-here` 依 R52 限於與設計無關的字串或沒有設計來源的 feature（併入 E607） | R56（部分：W8c 加條件） |
| R70 | 2026-12-18 | Q56 — PRD 本身帶設計連結（ticket-reviewer A7） | 票有 `design` 欄位時，pm 只記 R48 的 `{ref: "design/<name>.md", state: "fetched"}`，不把連結寫進 `external_refs`；票沒有 `design` 欄位時停下，請人類先開 spec-workshop（併入 E607，與 E611 change 5 一致） | — |
| R71 | 2026-12-18 | Q57 — R64 在 CI 的判斷依據（ticket-reviewer 第 2 輪 B5） | capture check 以 design 檔 `design/<feature>.md` 本身不存在作為跳過條件，不讀 `knowledge` 設定（CI 的乾淨 checkout 沒有被 exclude 的 `.current/`，`bin/agc-init.mjs:1554`）；`repo` 模式下 design 檔已 commit，缺圖照舊失敗 | R64（部分：跳過條件） |
| R72 | 2026-12-18 | Q58 — 匯出素材由誰 commit（ticket-reviewer 第 2 輪 B6） | spec-workshop 在 docs PR 中 commit 匯出到產品素材目錄的檔，兩種 `knowledge` 模式相同；`knowledge: local` 時只 commit 紀錄與產品素材（lane 快照只複製 knowledge 目錄，`bin/agc-init.mjs:2178`） | R59（部分：兩種模式都 commit 產品素材；local 模式加產品素材） |
| R73 | 2026-12-18 | Q59 — R64、R67 的落點與 R65 筆誤（ticket-reviewer 第 2 輪 B7、advice 1） | R64、R71 併入 E605（`content/skill-qa-engineer.md:44`）；R67 分到 E611 change 1（Asset manifest 路徑說明）、新票（spec-workshop 匯出指示）、E610（W8b，`content/const-02-design-mvp.md:4`）、E603（R49 的 sr `:26`）；R72 併入新票；R65「E611 ← R46 與 R51 牽涉的 design format」更正為「R24、R33、R46、R55、R67 牽涉的 design format」 | R65（部分：E611 那一項的裁定編號） |
| R74 | 2026-12-18 | Q60 — 補完 R69、R70（ticket-reviewer 第 2 輪 advice 2、3） | `content/skill-pm.md:28`「a Figma fill/text style name」→「a design-tool style name」；`:31`「a Figma component id」→「the design file's `source node`」（併入 E607）；R70 的停止寫法為 `status=Blocked`、不帶 `next_role`，同 R52 | R69、R70（部分：補充） |
| R75 | 2026-12-18 | Q61 — 裁定可忽略的設計來源（第二次審查第 1 輪 B1） | 票的 `design` 欄位允許 `ignored`，表示人類已裁定該設計來源可忽略；coordinator（E611 change 5、R50）與 pm（R70）的停止條件改為「沒有 `design` 欄位也不是 `ignored`」；pm 依 §7 記為 `user-confirmed-ignorable`；`check-tickets` 接受此值（E611 change 2） | R50、R70（部分：停止條件） |
| R76 | 2026-12-18 | Q62 — 視覺測試在沒有 knowledge 檔時（第二次審查第 1 輪 B2） | agc 不規定使用者的 CI。qa 寫的 capture、diff、isolation 三種視覺測試，在 `design/<feature>.md` 不存在時跳過並印出原因（任何沒有 knowledge 檔的 checkout 皆同）；漏匯出由 T4 在核准前擋下；併入 E605（`content/skill-qa-engineer.md:44`） | R64、R71（部分：去掉 CI 的措辭，範圍擴及 diff 與 isolation） |
| R77 | 2026-12-18 | Q63 — reviewer-visual 併入 E606 後的定位（第二次審查第 1 輪 B3） | E611 Context（`docs/tickets/E611.md:23-26`）與 change 7、E612 `:19-21` 與 change 6 改為依文字定位；E612 change 6 對 `:87` 依 E606 改寫後的文字處理；E606 重做 test-impact 檢查（讀 reviewer-visual 的測試與 compose golden） | R65（部分：補 E606、E611、E612 的定位與測試影響） |
| R78 | 2026-12-18 | Q64 — 素材的路徑（第二次審查第 1 輪 advice 1、2） | 素材也匯出到 `design/<name>/assets/`，與 knowledge 檔同路；sr-engineer 在 lane 內把用到的素材複製進產品素材目錄，隨實作 commit；spec-workshop 的 docs PR 不含產品碼。R45、W8b、R49（sr `:26`）的措辭隨之調整 | R67、R72（部分：素材位置與 commit 者） |
| R79 | 2026-12-18 | Q65 — 設計缺陷停下後的恢復（第二次審查第 1 輪 A6） | spec-workshop 修改的 design 檔所屬的票已在 lane 時，Outputs 寫明帶入方式：`knowledge: local` 用 `agc feature reseed`（`docs/lane-protocol.md:47`），否則由 integrator 的 *Mid-wave base fix*（`content/skill-integrator.md:127-138`）；帶入後停下的角色從自己的 Blocked 恢復（如 `code-reviewer:Blocked → code-reviewer:In_Progress`，`tools/transitions.ts:251-254`）；併入新票 | — |
| R80 | 2026-12-18 | Q66 — code-reviewer 的 design defect 列（第二次審查第 1 輪 A7） | code-reviewer Escalation Routes 加「design defect」列（Blocked，`next_role` 為 human 即不帶）；R54 的 reviewer-visual 設計缺陷改走此列，由 step 9 統一寫（與 R35 一致）；`content/skill-code-reviewer.md:101` 的 scenario defect 區分：pm 漏抄 design 檔已有的值仍交 pm，design 檔本身缺值走 design defect；併入 E606 | R54（部分：寫入路徑改經 code-reviewer step 9） |
| R81 | 2026-12-18 | Q67 — T4 改由 check-tickets 檢查（第二次審查第 1 輪 A8） | `check-tickets` 對有 `design` 欄位的票，檢查 design 檔每個 `baseline path` 與 Asset manifest 檔存在；併入 E611 change 2；ticket-reviewer 的 T4 保留為人工第二道檢查 | — |
| R82 | 2026-12-18 | Q68 — ticket-reviewer 核對 design 檔的值（第二次審查第 1 輪 A9） | ticket-reviewer 抽查 design 檔的 Copy／Strings、Visual Tokens 與 baseline 列對原始設計來源；W7 的 dispatch 清單加「design source」；reviewer 抓不到來源時改比對匯出的 baseline 圖（各主機 subagent 能否用設計工具未查證）；併入新票 | R61（部分：W7 清單加 design source） |
| R83 | 2026-12-18 | X1–X6（第二次審查第 1 輪 A4、A5、A10、A11、A12、A15） | 全部依建議：X1 `content/skill-reviewer-visual.md:8` 與 sr `:22` 去掉 `impl path`（R49 補 sr `:22`）；X2 `content/skill-coordinator-lite.md:35` 改為有 design 檔建議 `/teamwork`、沒有則先開 spec-workshop；X3 沒有 subagent 的主機在本 session 抓取，抓不到走 R55；X4 匯出倍率對應 `viewport`，PDF 轉逐頁 PNG；X5 short form 遇設計來源一律走完整步驟；X6 `docs/agent-map.md` 新流程條目與 Rulings index 併入新票，E611 只處理行號位移 | R49、R55（部分：補充） |
| R84 | 2026-12-18 | Q69 — `ignored` 不是檔名（第二次審查第 2 輪 B4） | E611 change 3 的 pm step 8 句與 R81 的條件改為「`design` 欄位指向 design 檔時」；`design: ignored` 一律依沒有設計的 feature 處理 | R75、R81（部分：條件限定） |
| R85 | 2026-12-18 | Q70 — 素材目的路徑（第二次審查第 2 輪 B5） | spec-workshop 切票時把素材在產品中的目的路徑（依 repo 慣例，如 `src/assets/<name>/`）列進該票的 allowed paths（fan-out 範圍檢查，`tools/fanout-manifest.ts:2270`、`:2031-2039`）；併入新票 | R78（部分：補 allowed paths） |
| R86 | 2026-12-18 | Y1–Y5（第二次審查第 2 輪 advice 1–5） | 全部依建議：Y1 `ignored` 時 `external_refs` 的 `ref` 只寫類別描述（如 `design source (ruled ignorable, <ticket id>)`）；Y2 E611 change 1 的 Asset manifest `exported file path` 寫 `design/<name>/assets/…`；Y3 X2 併入 E610、X4 併入 E611 design format；Y4 R81 的路徑以 repo 根目錄為準，並列入 E611 fixture；Y5 repo 模式下 R81 加已追蹤檢查（`git ls-files --error-unmatch`） | R75、R78、R81、R83（部分：補充） |
| R87 | 2026-12-18 | Q71 — 已追蹤檢查的時點（第二次審查第 3 輪 B6） | `check-tickets` 只檢查檔案存在（R81）；已追蹤檢查改由 `agc feature start` 做：repo 模式下新 worktree 找不到票 `design` 欄位所指的檔就拒絕開 lane（`bin/agc-init.mjs`，併入新票）；理由：check-tickets 只在核准前跑（`content/skill-spec-workshop.md:21`、`content/skill-ticket-reviewer.md:22`），design 檔核准後才 commit（`:34`） | R86（部分：Y5） |
| R88 | 2026-12-18 | Q72 — 素材目的路徑的粒度（第二次審查第 3 輪 advice 2） | R85 列進 allowed paths 的素材目的路徑一律列到檔案層級（如 `src/assets/settings/logo.svg`），不列整個目錄 | R85（部分：粒度） |
| R89 | 2026-12-18 | Q73 — `agc feature start` 檢查哪些票（第二次審查第 4 輪 B7） | 在建 worktree 之前，對 base 檢查所有未完成、`design` 欄位指向 design 檔的票，該檔都存在（如 `git cat-file -e <base>:<path>`），不需 lane 與票的對應（`bin/agc-init.mjs:2395` 只由 slug 取一個票號；一個 lane 可有多張票，`tools/fanout-manifest.ts:1468-1473`）；`design: ignored` 跳過（R84）；`knowledge: local` 不做此檢查（`design/` 由 start 從 primary 複製，`bin/agc-init.mjs:2487`） | R87（部分：檢查範圍與時點） |
| R90 | 2026-12-18 | Q74 — pm 多 feature 停止的路由（切票場，E607 草稿） | E607 的 pm `## Escalation Routes` 加第 6 列 `multiple features`（Blocked，`next_role` human）；P11 的多 feature 停止走此列 | R15（部分：P2 的 5 列改為 6 列） |
| R91 | 2026-12-18 | Q75 — E611 change 8 搬移的 craft 與 R78 衝突（切票場） | 逐字搬移 `content/skill-design-auditor.md:90` 時只改兩處：存放位置改為 `design/<name>/assets/`，欄位 `Figma node-id` 改為 `source node`；其餘逐字 | `2026-12-17-role-guide-design-auditor.md` R6、R11（部分：`:90` 兩處改寫） |
| R92 | 2026-12-18 | Q76 — C11 的範圍（切票場，E617 草稿） | hook 對送出的整段文字（constitution 與 coordinator／lite skill）套用 `fillInstallRoot`，不只 constitution | R4（部分：C11 範圍擴及 hook 送出的 skill 文字） |
| R93 | 2026-12-18 | Q77 — 本 repo 的 adapter（切票場，E617 草稿） | `AGENTS.md:12`、`.antigravityrules:12` 的浮水印行併入 E617，與 `CLAUDE.md` 同改為指回 §1 的表 | R4（部分：E617 範圍加兩檔） |
| R94 | 2026-12-18 | Q78 — R89 的兩條未裁定 advice（切票場，E622） | `agc feature start` 的 design 檔檢查：拒絕訊息第一行點名票號與路徑（啟動器只顯示第一行，`tools/lane-launch.ts:806`）；base 上無法解析的票檔跳過並印一行警告，不擋 lane | — |
| R95 | 2026-12-18 | Q79 — integrator 與 lane-protocol 殘留舊字句（切票場，E620） | `content/skill-integrator.md` Work overview 第 6 列「Allocate and queue new tickets」改「Allocate new tickets」；Stage 6 step 2「finish and queue commits」改「finish commits」；Stage 1 step 4「goes back to PM or to the human」改「goes back to the human, who reopens spec-workshop」；`docs/lane-protocol.md:55` 刪「不要發版」；併入 E620（`:81` 隨 Stage 0 一起刪） | — |
| R96 | 2026-12-18 | Q80 — Constitution §1 的 pm 舊最終回覆例子（切票場，E610） | `content/const-01-core-head.md:27` 的例子改為 P1 的新句子，併入 E610；`gates/registry.ts:185` 的 hint 不改 | — |
| R97 | 2026-12-18 | Q81 — architect role guide 的 Example（切票場，E609） | E609 維持逐字搬移 `### Example`，不改其中過時字句 | — |
| R98 | 2026-12-18 | Q82 — integrator 其餘「PM 切票」字句（切票場，E620，ticket-reviewer 第 1 輪） | `content/skill-integrator.md:11`「PM cuts tickets」改「spec-workshop cuts tickets」；`:25`「send the cut back to PM」改「send the cut back to the human」；`:46`「PM decides what the tickets are」改「spec-workshop and the human decide what the tickets are」；併入 E620 | — |
| R99 | 2026-12-18 | Q83 — done-mark 引用與 coord-03 Evidence-Citation Convention 衝突（切票場，E618，ticket-reviewer 第 1 輪） | `content/coord-03-core-fallback.md:65` 原句不動，其後接一句：integrator 的 done-mark 在 PR 存在之前寫，改引用 lane 在 `integ/<feature>` 的 merge sha 與清單路徑；併入 E618 | I2（補充：coord-03 加例外） |
| R100 | 2026-12-18 | Q84 — ticket-reviewer 的輪數上限（`content/skill-ticket-reviewer.md:36`、`content/skill-spec-workshop.md:21`；本紀錄第二次審查兩輪截斷後，第 3–5 輪抓到 B6、B7） | 取消兩輪上限：ticket-reviewer 一直審到回 `close` 為止；spec-workshop 只在 `close` 之後請人類核准 | — |
| R101 | 2026-12-18 | Q85 — R100 是否設硬上限或定期詢問 | 不設硬上限，也不每 N 輪詢問人類；收斂靠「每個 blocking 都可由人類裁定關閉」與「人類維持的裁定無新證據不得再提」（`content/skill-ticket-reviewer.md:30-36`） | — |
| R102 | 2026-12-18 | Q86 — R100 的落點 | 併入 E622（allowed paths 已含兩份 SOP、`docs/agent-map.md` 與 e481、e559、e462 測試，`docs/tickets/E622.md:6`）；波次表不變 | — |
| R103 | 2026-12-18 | Q87 — R100 的範圍 | 只改現行文件：`content/skill-ticket-reviewer.md:36`、`content/skill-spec-workshop.md:21`、`docs/agent-map.md:210` 與釘住這些字句的測試；已完成的 `docs/tickets/E481.md`、`docs/backlog.md` E481 列不改 | — |
| R104 | 2026-12-18 | Q88 — E601 刪掉 e594、e595 測試後，`status: done` 的 E594、E595 仍列 15 條被刪的測試，`node scripts/check-scenario-tests.mjs`（只讀 `done` 票，`scripts/check-scenario-tests.mjs:154`、`docs/ticket-format.md:219`）exit 1；修正需動 E601 允許路徑外的兩份票檔（第 1 波 lane e601 code-reviewer 第 1 輪退回後提出） | `docs/tickets/E594.md`、`docs/tickets/E595.md` 加進 E601 的允許路徑；E601 lane 把兩票改為 `status: stopped — removed by E601`，其餘不動（同 `docs/tickets/E596.md:8` 的先例）；E601 Context 改寫「治理紀錄留作歷史」一句，兩份票檔除外；整合者把兩檔加進清單 e601 擁有欄並補 `人類` Decisions 列 | E601 Context「E594、E595 的治理紀錄（含票檔）留作歷史，不在本票」 |
| R105 | 2026-12-18 | Q89 — R104 的效果沒有落在 E601 任何情境（S1 的路徑不含 `docs/tickets/`，S2 的 `npm test` 不跑 `check-scenario-tests`，只有 CI 跑，`.github/workflows/ci.yml:38`；ticket-reviewer 指出） | E601 加 S3：兩票改為 stopped、其餘行與 `d21b35f6` 相同、`node scripts/check-scenario-tests.mjs --run` 通過 | — |
| R106 | 2026-12-18 | Q90 — E594、E595 的 stopped 原因字句（`docs/ticket-format.md:61` stopped 指未完成即停；兩票是完成後被移除） | 用 `status: stopped — done, then removed by E601` | R104 的狀態字句 `stopped — removed by E601` |

## 交給切票場的事項

ticket-reviewer 先前留給切票場處理的 advice（2026-12-18，第一次審查第 1 輪）：

- A1：新票（R62）不可與其他改 `test/e481-ticket-reviewer.test.mjs` 的票同波次；allowed paths 列 e481 與 `test/e497-raw-text-tests.test.mjs`（`:139` 讀 ticket-reviewer SOP）。
- A2：R49 要同時修 E603 的 scenario（`docs/tickets/E603.md:77` 斷言 role guide 與移除文字逐字相同）與 E611 change 4 的括號（`docs/tickets/E611.md:65-66`）。
- A3：R58 要一併改 `docs/config.md:481-485` 的值表（表頭寫 integrator，absent 列為 ask）與 `:492`「Who reads it」。
- A4：R59 也適用 E611 change 1 的「the file is committed with the ticket files」（`docs/tickets/E611.md:30`）。
- A9：commit 前在 `docs/agent-map.md` 的 Rulings index 加本紀錄的架構性裁定，並跑 `npm run check:agent-map`。
- R87、R89：新票的 allowed paths 要列入 `agc feature start` 現有的測試（切票時依 spec-workshop step 2 找出）；新票與 E610 都在 E616 之後，排波次表時檢查兩者的重疊。
- R89 的兩條 advice（第二次審查第 5 輪，未裁定）：拒絕開 lane 的訊息第一行點名票與路徑（啟動器只顯示第一行，`tools/lane-launch.ts:806`）；base 上無法解析的票檔跳過並印警告，不擋 lane。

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
| 12 | E613 | E612 |
| 13 | E614 | E613 |
| 14 | E615 | E614 |
| 15 | E616 | E615 |
| 16 | E610 | E616 |
| 16 | E621 | E616 |
| 17 | E617 | E616 |
| 17 | E620 | E616 |
| 18 | E622 | E616 |
| 19 | E618 | E610、E622 |
| 20 | E619 | E610、E618 |

Waves 1–15 are the chain E601→E616 approved in the earlier records, unchanged. E610 and E622 share `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs` and `test/e516-spec-workshop-git-grant.test.mjs`, so they are in different waves (16, 18). E617 shares two hook goldens with E610 and E620 shares `test/e447-served-text.test.mjs` and `test/e178a-integrator-role.test.mjs` with it, so both follow in wave 17. E622 and E620 share `docs/agent-map.md` and `test/e423-spec-workshop.test.mjs`; E618 shares coordinator files and tests with E610 and `docs/config.md`, `docs/agent-map.md` with E622; E619 shares `content/skill-coordinator-lite.md` with E610 and `test/context-budget.test.mjs` with E618. E622 is the only ticket after E616 that edits `test/e481-ticket-reviewer.test.mjs`, alone in wave 18 (A1).

## Review record

- 2026-12-18 — ticket-reviewer, subagent mode, two rounds, reviewing R43–R70 and the spec-workshop, ticket-reviewer and N-series findings (no ticket files yet). Round 1: 4 blocking — B1 (undefined N ids) fixed by spec-workshop; B2, B3, B4 ruled by the human (R66, R67 with R64, R65); 10 advice — A5, A10 fixed, A6–A8 ruled (R69, R68, R70), A1–A4 and A9 left to the ticket-cutting session. Round 2: B1–B4 closed; 3 new blocking — B5, B6, B7 ruled by the human (R71, R72, R73); advice 1–3 ruled (R73, R74). No challenge open; no `close` reply because both rounds were used, everything left was ruled by the human.

- 2026-12-18 — ticket-reviewer (fresh context), subagent mode, two rounds, reviewing R43–R83 for gaps, contradictions, feasibility and better solutions. Round 1: 3 blocking (B1–B3) ruled by the human (R75–R77); 2 fact errors fixed by spec-workshop; 15 advice — fixed (13, 14) or ruled (R78–R83). Round 2: B1–B3 closed; 2 new blocking (B4, B5) ruled by the human (R84, R85); 5 advice ruled (R86). No `close`: both rounds used. The human asked to keep running review rounds until `close`.

- 2026-12-18 — the same reviewer, rounds 3–5, run past the two-round limit at the human's request. Round 3: B4, B5 closed; B6 ruled by the human (R87); 1 citation fixed; 1 advice ruled (R88). Round 4: B6 closed; B7 ruled by the human (R89). Round 5: B7 closed, R89 confirmed feasible against code; 2 advice recorded for the ticket-cutting session. Reply: `close`.

- 2026-12-18 — ticket-reviewer, subagent mode, three rounds, reviewing the ticket cut (E603, E605–E613 revised; E610, E617–E622 new; trial manifest). Round 1: 6 factual errors fixed by spec-workshop (E622 missing e423; E609 test reads of a role-guide SKILL.md; E620 S8 command not runnable; E618 S7 and E622 S7 unverified clauses; four stale descriptions in E610, E617, E618); 1 challenge ruled by the human (R98, R99). Round 2: all closed; 1 new factual error (E618 change 16 breaks the e549 section-body pin) and 1 advice (E618 S7 grep spacing), both fixed. Round 3: both closed; 1 advice (E618 test-impact listed e549 as unchanged) fixed. Reply: `close`.

- 2026-12-18 — ticket-reviewer, subagent mode, one round, reviewing R100–R103 and E622 change 16, its test impact and S10. 0 blocking; 3 advice: the agent-map step shared by changes 15 and 16 and the unstated check for E481 in S10, both fixed by spec-workshop; `content/skill-ticket-reviewer.md:28` "count no round" left unchanged as the reviewer suggested. Reply: `close`.

- 2026-12-18 — ticket-reviewer, subagent mode, three rounds, reviewing the E601 amendment (R104–R106). Round 1: 1 blocking (R104 landed in no scenario) ruled by the human (R105); 2 advice — status wording ruled (R106), E594/E595 backlog rows left for the integrator's close-out. Round 2: S3's verification did not check that no other line changed — fixed by spec-workshop (git diff -I plus exact-status grep); one long line rewrapped. Round 3: closed. Reply: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-18 | human | Rulings R1–R99 (R90–R99 matched the recommendation; the human confirmed they are theirs); ticket files E603, E605–E613 revised and E610, E617–E622 new; the wave table (waves 1–15 the E601→E616 chain as approved, waves 16–20 E610, E621, E617, E620, E622, E618, E619); backlog rows E610 and E617–E622; agent-map Rulings index lines | this session |
| 2026-12-18 | human | Rulings R100–R103 (R101–R103 matched the recommendation; the human confirmed they are theirs); E622 amended (change 16, its test impact, S10); the wave table unchanged; backlog row E622; agent-map Rulings index line for R100 | this session |
| 2026-12-18 | human | Ruling R104 (matched the recommendation; the human confirmed it is theirs by asking for the change); E601 amended (allowed paths gain `docs/tickets/E594.md` and `docs/tickets/E595.md`; Context sentence on E594/E595 records); the wave table unchanged | this session |
| 2026-12-18 | human | Rulings R105–R106 (both matched the recommendation; the human answered yes to Q89–Q90); E601 amended (S3; status wording in Context) | this session |

## 延後到 6.0.0 之後

- 多 feature 拆分（`content/coord-01-core-head.md:38-60` 的 `.current/feature-split.md`）整個交給 spec-workshop：牽動 const-08 Scope Decision Gate 的 split 選項、`test/feature-scope-gate.test.mjs`、`test/feature-split-lifecycle.test.mjs`（R9）。
- Constitution §6 integrator 授權的清理：`content/const-15-core-tail.md:15` 拿掉沒有步驟使用的 `git worktree remove`、`git update-ref -d`，並決定 `gh run rerun --failed` 是否列入（R39）。
- 主機可攜性：`content/skill-integrator.md:105,212`、`content/skill-conductor.md:15` 寫死 Claude Code 的 `Monitor`、`TaskStop`；conductor 與 lane 啟動器只支援 iTerm2（`tools/conductor.ts:72`）；需先查證其他主機的對應工具（R42）。
