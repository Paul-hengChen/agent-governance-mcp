# Fan-out: agent 地圖的發版流程、容量與必讀（E561、E562，兩個波次）
base: e1faa2cf    integration branch: integ/agent-map-release-and-reading
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-11。第 1 波（E561，lane 合併 `ee08c3ed`）經 PR #343 進 `main`；第 2 波（E562，lane 合併 `37371096`）合進 `integ/agent-map-release-and-reading`，經本波 PR 進 `main`。E561 S7、E562 S8 與 S10 由人類驗收通過。例外：無。不發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-11-agent-map-release-and-reading.md」，2026-12-11）。票面以 `docs/tickets/E561.md`、`docs/tickets/E562.md` 與討論紀錄的裁定 R1–R9 為準、不重開。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 列，PR #341 merge `4da1b4ae`）。每個波次各一個 PR 合進 `main`，不發版。調節器下每個波次由新的整合者接手本清單開下一波。

## 派工前核對（整合者，2026-12-11）

- `main` = `origin/main` = `4da1b4ae`（PR #341）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `e561`／`e562` 的 branch。
- primary handoff 停在 `release-cd-v5.1.0`；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試

- E561（整合者，2026-12-11，在 `4da1b4ae`，讀票面與 grep 測試，未跑測試）：`docs/agent-map.md` 沒有測試讀真檔（`test/e558-agent-map-generator.test.mjs:6` 寫明只用替身；`test/e558-check-agent-map.test.mjs` 用 `--map`／`--root` 替身）；`npm test` 的 `pretest` 對真檔跑 `check:agent-map`，地圖要在新 cap 內並通過檢查（S5）。`scripts/check-agent-map.mjs` 的原文沒有測試比對；`40960`／`40,960` 只出現在 `scripts/check-agent-map.mjs:12,20,207` 與 `test/e558-check-agent-map.test.mjs:23,134-146`，都在 allowed paths。`test/e558-wiring.test.mjs:24` 只釘 `check:agent-map` 的指令字串，不動。`specs/e558-*`、`specs/e560-*`、`docs/tickets/E558.md`、`docs/tickets/E560.md` 的 40,960 是已結案的歷史紀錄，不改。沒有要退回的釘、沒有 `需要更新基準：`。
- E562：第 2 波從第 1 波合併後的 `main` 開；第 2 波的整合者在 Stage 3 核對時，於合併後的 `main` 重做本節的讀者測試（票面 *Tests this ticket moves* 已列出要移的釘與 budget cap，都在 `test/**` 內；`docs/agent-map.md` 的 39 個引用在 E561 改完後要重數）。
- 共用生成物：`docs/agent-map.md` 第 1 波歸 e561、第 2 波歸 e562（e562 改生成來源 `tools/role.ts`，照補充規則 §2 跑 `npm run agent-map` 並 commit）；`content/**`、compose golden、`test/context-budget.test.mjs` 只有第 2 波的 e562 會動。`dist/**` 只歸 e562。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e561 | E561 | feat/e561-agent-map-release | ../agent-governance-mcp-lanes/e561 | `docs/agent-map.md`、`scripts/check-agent-map.mjs`、`test/e558-check-agent-map.test.mjs`、`specs/e561-*.md`、`.current/e561/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`CLAUDE.md`、`docs/release-cd.md`、`docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`content/**`、`dist/**`、`scripts/agent-map.mjs`、`test/e558-agent-map-generator.test.mjs`、`test/e558-wiring.test.mjs` | 做：E561——修正地圖三處錯誤（發版路徑、PASS 之後的鏈、build gate 不只是 prompt），Rule enforcement 加第三層（CI、npm lifecycle scripts、release script），補上十一個缺漏的流程，每項附來源、只放索引與關係、不抄 SOP；cap 從 40,960 改 102,400 bytes（`scripts/check-agent-map.mjs` 的常數、錯誤訊息、註解，`test/e558-check-agent-map.test.mjs` 的 `CAP` 與 S7 標題改 102,401／102,400）；rulings index 的 cap 行改引 2026-12-11 紀錄 R1；`npm run check:agent-map` exit 0；停在 awaiting manual verification，驗收問題 4–17 由人類在新 session 判（S1–S7，裁定 R1、R2、R5、R6）。100 KB 是上限不是目標。不做：`agc trial` 與 lane git guard、來源文件、`CLAUDE.md`、生成區塊（不手改）；不重開裁定 | 無 | 1 |  |
| e562 | E562 | feat/e562-agent-map-index | ../agent-governance-mcp-lanes/e562 | `tools/config.ts`、`prompts/build.ts`、`tools/role.ts`、`content/skill-spec-workshop.md`、`content/skill-ticket-reviewer.md`、`content/skill-pm.md`、`docs/config.md`、`.current/.config.json`、`docs/agent-map.md`、`dist/**`、`test/**`、`specs/e562-*.md`、`.current/e562/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`CLAUDE.md`、`AGENTS.md`、`.antigravityrules`、`content/const-*.md`、`content/coord-*.md`、其他 `content/skill-*.md`、`scripts/**` | 做：E562——`.current/.config.json` 的選用鍵 `architectureMap`（repo 內相對路徑；絕對、`~`、`..` 照 `waveDoneAt` 做單鍵拒絕，不設整檔 config error；鍵不存在時 `loadConfig` 不帶這個屬性）；設了鍵時 spec-workshop、ticket-reviewer、pm 三個 prompt 經 `renderDataBlock` 帶地圖的 `## ` 標題與行範圍索引，其他 prompt 不帶；pm、ticket-reviewer 走 `tw_switch_role` 時結果多一個欄位帶索引、`sop` 不變；拒絕或檔案不存在時改帶一行通知；三份 SOP 各加一句讀對應段落（措辭通用、不點名本 repo 路徑），spec-workshop 另加每句現況說法附 `file:line` 或執行過的指令、否則標 unverified；`docs/config.md` 記這個鍵；本 repo 設 `"architectureMap": "docs/agent-map.md"`；地圖中指向本票改動檔的引用都改到同一內容（R8）並跑 `npm run agent-map`；票面列的釘與 budget cap 由 qa 重設基準；停在 awaiting manual verification，S10 由人類判（S1–S10，裁定 R3、R4、R8、R9）。必須保持綠、不得改基準：`test/e423-spec-workshop.test.mjs:142`、`test/e178a-integrator-role.test.mjs:203`、`test/e466-prompt.test.mjs:143`、`test/e428-tracker-mirror.test.mjs:449`。不做：其他 prompt 與角色、注入整份地圖、檢查器偵測內容變了的引用；不重開裁定 | e561 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **跨波共有**（不同 `波次`，時間上不重疊）：`docs/agent-map.md`（e561 → e562）。
- **共用生成物**：`docs/agent-map.md` 每波只歸一條 lane；`content/**` 只在第 2 波歸 e562。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-agent-map-release-and-reading.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e561`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。
- **人類驗收的票**（E561 S7、E562 S10）：code-reviewer PASS 後停在 awaiting manual verification 並回報；人類判過後，**lane 視窗不要關**，由同一個 lane session 只改 status 行為 `done` 並 commit（啟動器 `--relaunch` 不會重開有 stopped 票的 lane）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 地圖三處錯誤修正、Rule enforcement 第三層、十一個缺漏流程都附來源（E561 S1–S3） | e561 | ✓（第 1 波） |
| cap 102,400 bytes、測試重釘、rulings index 引新紀錄 R1、地圖通過檢查（E561 S4–S6） | e561 | ✓（第 1 波） |
| 新 agent 答對驗收問題 4–17，人類判（E561 S7） | e561（人類驗收） | ✓（第 1 波） |
| `architectureMap` 鍵、三個 prompt 與 `tw_switch_role` 帶索引、其他 prompt 不帶、拒絕與缺檔通知（E562 S1–S5） | e562 | ✓（第 2 波） |
| 三份 SOP 的讀地圖句與 spec-workshop 的引用規則（E562 S6–S7） | e562 | ✓（第 2 波） |
| 本 repo 設好鍵、地圖引用仍指向同一內容、全套通過（E562 S8–S9） | e562 | ✓（第 2 波） |
| 新 spec-workshop session 先讀地圖再答發版問題，人類判（E562 S10） | e562（人類驗收） | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E562 改 `tools/role.ts`、`tools/config.ts`、`prompts/build.ts`（MCP server 本身）：第 2 波合併並建置後重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/agent-map-release-and-reading` 自當時的 `main` 開 ← `--no-ff` e561（共用生成物 `docs/agent-map.md`）→ merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e561 --shipped --base integ/agent-map-release-and-reading` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。e561 停在 awaiting manual verification 時，人類判完驗收、lane 改 `done` 才合併。
2. 第 2 波：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）；e562 同樣等人類驗收。

## Dispatch pins

- e561：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e562：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 6ea6eb7
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/agent-map-release-and-reading @ 64810b6）
- lane-status：primary（main ← integ/agent-map-release-and-reading @ 64810b6）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E561（lane 合併 `ee08c3ed`）經 PR #343 進 `main`（merge `6ea6eb7c`）；lane 紀錄在 `.current/history/2026-12/e561/`。
- 第 2 波：E562（lane 合併 `37371096`）合進 `integ/agent-map-release-and-reading`，自 `main` `6ea6eb7c` 開，經本波 PR 進 `main`；lane e562 已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e562/`，finish 刪掉 13 個報告。lane 層 CI：`e3bd5672` run 48738459413 綠、`0099a5a0` run 48740385100 綠。S8、S10 由人類驗收通過。沒有新發現、沒有未配號的發現；審查三則 optional 與 agc check 七則註解長度提示不開票。
- 本清單沒有剩下的波次，已結案。
### 待人類決定
- 是否發版（E558–E562 為 not yet released）。
- E562 S10 驗收時記下的兩點（人類裁定不開票）：新 session 只用 grep 查地圖且最後才查，沒照注入的索引讀發版段落，回答也沒引地圖；它回答前讀到討論紀錄裡的答案。索引是否真的改變讀法，要不要再追，由人類決定。
- 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`）的 drift，沿自前幾份清單，照規則只回報、不 sync。
- 啟動器 `--relaunch` 拒絕重開停在 awaiting manual verification 的 lane（兩波都靠 lane 視窗還開著改 `done`）；要不要開票由人類決定。
- primary 的 MCP server 需重啟，才會跑 E562 改過的 `tools/config.ts`、`prompts/build.ts`、`tools/role.ts`。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-11 | 人類 | 波次表（第 1 波 E561；第 2 波 E562 相依 E561）、裁定 R1–R9（R8 取代 R7）、票檔 E561、E562、`docs/backlog.md` 的 E561、E562 列 | `docs/discussions/2026-12-11-agent-map-release-and-reading.md`（*Approval* 列，spec-workshop 核准），commit `3ac01345`，PR #341 merge `4da1b4ae` |
| 2026-12-11 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停） | 本檔；`docs/discussions/2026-12-11-agent-map-release-and-reading.md` |
| 2026-12-11 | 整合者 | 派工：清單經 PR #342 合進 `main`（merge `e1faa2cf`），`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面與 lane 規則引用的檔都在 `e1faa2cf`（`docs/release-cd.md`、`.github/workflows/release.yml`、`scripts/check-scenario-tests.mjs`、`tools/join-precondition.ts`、`content/coord-03-core-fallback.md`、`bin/agc-init.mjs` 的 `--abandoned`、`tools/transitions.ts:266-271` 的四個後繼角色、`scripts/check-agent-map.mjs:20` 與 `test/e558-check-agent-map.test.mjs:23` 的 40960 等）；完成定義每列都對到票；信箱 `e561` 建立並 armed（baseline 0）。第 1 波 e561 由啟動器開（視窗 13397） | 本檔 |
| 2026-12-11 | 整合者 | cut 預審：e561 cut（`99ea0320`）`fanout check --cut` exit 0、S1–S7 每個都有實作 task、Gate Summary 無選項、無 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e561 to-integrator#1 |
| 2026-12-11 | 整合者 | lane 層核對：e561 `ecb1d751`（11 commits，0 越界、證據 APPROVED covers T-E561-01..05、工作目錄乾淨、無新發現檔、地圖 45,262 bytes），CI run 48730276656 綠；票停在 awaiting manual verification，等人類判 S7 才合併。審查的兩則 optional（`docs/agent-map.md:189` 寫 CI 跑每次 push 與 PR 而 `:199` 列出實際分支；同行引 `scripts/release.mjs:1462-1466` 只涵蓋 test、build 在 `:1452-1455`）不送回，列入波次報告 | 本檔；e561 to-integrator#3 |
| 2026-12-11 | 人類 | E561 S7 驗收通過：新 session 只讀 e561 worktree 的 `docs/agent-map.md` 與它指向的檔，回答票面問題 4–17，人類依預期答案判全部符合；審查的兩則 optional 措辭意見照現況收、不修 | e561 lane session；`docs/tickets/E561.md` status 行改 `done`，commit `a8691b04`（e561 to-integrator#4）；整合者核對該 commit 只改 status 一行、CI run 48732215240 綠 |
| 2026-12-11 | 整合者 | 合併：`integ/agent-map-release-and-reading` 自 `main` `e1faa2cf` 開，`--no-ff` e561（`ee08c3ed`），無衝突、merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 都 exit 0。無實質衝突解決，不需 merge 審查；E561 不改 MCP server 程式，不需重啟 | 本檔 |
| 2026-12-11 | 整合者 | 第 2 波接手與派工：`handoff --check` exit 0（0 differ、3 moved，第 1 波 PR #343 merge `6ea6eb7c`）；drift 仍是同 6 個舊 release task，只回報。Stage 3 核對 1–3 在 `6ea6eb7c` 通過：票面引用的 `tools/config.ts:502-513,565`、`tools/fanout-manifest.ts:1715`、`prompts/build.ts:400`、四個必須保持綠的斷言行、`test/context-budget.test.mjs` 的 5289／2352 都在原處；擁有檔都 tracked。讀者測試重做：允許路徑含 `test/**`，沒有落在外面的整份比對測試；`scripts/agent-map.mjs` 讀地圖但只執行不改；地圖指向本票改動檔的引用在 E561 後共 41 個（`content/skill-spec-workshop.md` 15、`content/skill-ticket-reviewer.md` 10，其餘同票面），票面寫 39，lane 照 R8 以實數為準。信箱 `e562` 建立並 armed（baseline 0）；e562 由啟動器開 | 本檔 |
| 2026-12-11 | 整合者 | cut 預審：e562 cut 第一版（`5f79e7ab`）送回兩點——T-E562-02 觸及 14 檔超過 `task_size`、map.label 文字重複；修正版（`6d788064`）把 T-E562-02 void 後拆成 T-E562-08..11（各 ≤ 5 檔）、label 改寫，`fanout check --cut` exit 0、S1–S10 每個都有實作 task、Gate Summary 無選項、無 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e562 to-integrator#2、#3 |
| 2026-12-11 | 整合者 | lane 層核對：e562 `e3bd5672`（13 commits，46 檔 0 越界、證據 APPROVED covers T-E562-01、03..11（02 void 後拆成 08..11）、工作目錄乾淨、無新發現檔、票檔只改 status 行），CI run 48738459413 綠。地圖 7 個程式碼引用（6 個目標，`tools/config.ts:556` 出現兩次）改行號後仍指向同一宣告，`docs/config.md:20` 與三份 SOP 的行數不變；對照表交人類判 S8。票停在 awaiting manual verification，等人類判 S8、S10 才合併 | 本檔；e562 to-integrator#7 |
| 2026-12-11 | 人類 | E562 S8、S10 驗收通過：S8 地圖改行號的引用前後指向同一宣告；S10 新 spec-workshop session（以 lane 的 `dist/index.js` 為 MCP server）引 `docs/release-cd.md` 的行回答發版問題、說明由人類觸發 Release workflow 時選 bump、無來源處標未驗證。驗收時記下兩點、不開票：回答前它 grep 到討論紀錄的 Background；它只用 grep 查地圖且最後才查，沒照索引讀發版段落，回答也沒引地圖 | e562 lane session；`docs/tickets/E562.md` status 行改 `done`，commit `0099a5a0`（e562 to-integrator#8）；整合者核對該 commit 只改 status 一行、CI run 48740385100 綠 |
| 2026-12-11 | 整合者 | 合併：`integ/agent-map-release-and-reading` 自 `main` `6ea6eb7c` 重開，`--no-ff` e562（`37371096`），無衝突、merge-invariants PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 都 exit 0。無實質衝突解決，不需 merge 審查。E562 改 `tools/config.ts`、`prompts/build.ts`、`tools/role.ts`：primary 的 MCP server 需由人類重啟（補充規則 §5），本 session 之後不再呼叫 `tw_*` | 本檔 |
