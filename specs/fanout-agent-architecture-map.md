# Fan-out: agent 架構地圖（E558、E559、E560，兩個波次）
base: a418a0d7    integration branch: integ/agent-architecture-map
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-11。第 1 波（E558、E559）經 PR #339 進 `main`；第 2 波（E560）合進 `integ/agent-architecture-map`（lane 合併 `0d2fc2a2`、status 修正合併 `b67fc158`），經本波 PR 進 `main`。S6 由人類驗收通過。例外：E560 的 `done` 由 lane 在驗收後補 commit，二次合併。不發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-10-agent-architecture-map.md」，2026-12-10）。票面以 `docs/tickets/E558.md`、`docs/tickets/E559.md`、`docs/tickets/E560.md` 與討論紀錄的裁定 R1–R14 為準、不重開。波次表與裁定在 spec-workshop 核准（討論紀錄 *Approval* 最後一列，commit `31001147`，PR #336 merge `1dc22696`）。E560 另相依 E557：E557 已經 PR #337（merge `11a65fd3`）進 `main`，不在本清單。每個波次各一個 PR 合進 `main`，不發版。調節器下每個波次由新的整合者接手本清單開下一波。

## 派工前核對（整合者，2026-12-10）

- `main` = `origin/main` = `11a65fd3`（PR #337，含 E557）；`target` 取自 `agc-conductor.json` 的 `main`。`git status` 乾淨。
- `git worktree list`：只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `e558`／`e559`／`e560` 的 branch。`docs/agent-map.md`、`scripts/agent-map.mjs`、`scripts/check-agent-map.mjs`、`test/fixtures/e558/` 都還不存在（E558 新建）。
- primary handoff 停在 `release-cd-v5.1.0`（v5.1.0 已發版）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），沿自前幾份清單《待人類決定》，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試

- E558（整合者，2026-12-10，在 `11a65fd3`，讀票面與 grep 測試，未跑測試）：讀 `package.json` 的測試只釘 `scripts.test`（`test/e427-ci-wiring.test.mjs`，在 allowed paths）、版本與 overrides，沒有測試釘 `pretest` 或整個 `scripts` 物件；讀 `.github/workflows/ci.yml` 的測試：`test/e427-ci-wiring.test.mjs`（allowed paths，票面寫明要移）、`test/e298-finish-remote-delete.test.mjs` 只釘 `on.push`／`on.pull_request` 的 branches 與 jobs 存在、`test/e405-release-workflow.test.mjs` 只釘 ci.yml 的 `name`，加一步不動它們；讀 `tools/role.ts`／`dist/tools/role.js` 的測試（`e408`、`e446` 的註解區塊、`e178a`、`e423`、`e466` 的角色名、`e478` 的 import 形狀、`skill-manifest`、`render-structure`、`context-budget`、`skill-frontmatter` 呼叫 `switchRole`）在只加 `export` 時都不變，票面已寫明保持綠；讀 `docs/lane-protocol-addendum.md` 的測試（`e289`、`e290`、`e349`、`e469`）只用它的路徑或假 addendum，不比對內容。沒有要退回的釘、沒有 `需要更新基準：`。
- E559（同上）：讀 `content/skill-ticket-reviewer.md` 原文的測試：`test/e481-ticket-reviewer.test.mjs`（allowed paths，票面寫明要移）、`test/e497-raw-text-tests.test.mjs` 只釘 check 3（票面寫明不動）；`test/skill-frontmatter.test.mjs`、`test/e178a-integrator-role.test.mjs` 只數 skill 檔數，`test/subagent-templates.test.mjs`、`test/e478-switch-role-install.test.mjs` 只用檔名；compose golden（`test/fixtures/compose-golden/**`）不含 ticket-reviewer，`test/context-budget.test.mjs` 沒有它的 cap。`content/**` 不編進 `dist/`。沒有要退回的釘、沒有 `需要更新基準：`。
- E560：第 2 波從第 1 波合併後的 `main` 開；第 2 波的整合者在 Stage 3 核對時，於合併後的 `main` 重做本節的讀者測試（E560 只改 `docs/agent-map.md`、`CLAUDE.md`；`npm test` 的 `pretest` 會跑 `check:agent-map`）。
- 共用生成物：`content/**` 第 1 波只歸 e559；`docs/agent-map.md`（R13、R14，由 E558 加進補充規則 §2）第 1 波歸 e558（唯一擁有生成來源 `tools/role.ts` 的 lane），第 2 波歸 e560；compose golden、`test/context-budget.test.mjs` 兩波都沒有 lane 改。`dist/**` 只歸 e558。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e558 | E558 | feat/e558-agent-map-skeleton | ../agent-governance-mcp-lanes/e558 | `scripts/agent-map.mjs`、`scripts/check-agent-map.mjs`、`docs/agent-map.md`、`package.json`、`.github/workflows/ci.yml`、`tools/role.ts`、`dist/**`、`docs/lane-protocol-addendum.md`、`test/e558-*.test.mjs`、`test/fixtures/e558/**`、`test/e427-ci-wiring.test.mjs`、`specs/e558-*.md`、`.current/e558/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package-lock.json`、`CHANGELOG.md`、`Dockerfile`、`content/**`、`test/e539-dockerfile-sources.test.mjs`、`test/e408-core-task-alias-tail.test.mjs`、`test/e446-doc-writer-close.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e466-prompt.test.mjs` | 做：E558——`npm run agent-map`（`scripts/agent-map.mjs`）從 `dist/` 的 registry 寫五個生成區塊（tools、prompts、gates、pipeline、composition），只改標記之間、不含行號、檔案不存在時建立（含 E560 要填的五個空標題）；`npm run check:agent-map`（`scripts/check-agent-map.mjs`）在區塊過期、引用壞掉、rulings index 行不對、超過 40,960 bytes 時 exit 1；`pretest` 改成 `npm run build && npm run check:agent-map`，CI 最後一步 `Check agent map`（`if: ${{ !cancelled() }}`）；`tools/role.ts` 只在 `ROLE_SKILL_MAP` 前加 `export`；補充規則 §2 加地圖與分派規則；跑 `npm run agent-map` 並 commit 產出（S1–S10，裁定 R4–R6、R8、R9、R11–R14）。命令列照票面固定（`--map`、`--root`）。保持不動：`postbuild`、`Dockerfile`、`tools/role.ts` 的其他內容。不做：手寫段落（E560）、`docs/architecture.md`、ticket-reviewer SOP（E559）；測試不讀文件（`--map`／`--root` 用替身）；不重開裁定 | 無 | 1 |  |
| e559 | E559 | feat/e559-premise-check | ../agent-governance-mcp-lanes/e559 | `content/skill-ticket-reviewer.md`、`test/e481-ticket-reviewer.test.mjs`、`test/e559-*.test.mjs`、`docs/tickets/E481.md`、`specs/e559-*.md`、`.current/e559/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`dist/**`、`docs/agent-map.md`、`content/const-*.md`、`test/e497-raw-text-tests.test.mjs`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` | 做：E559——ticket-reviewer SOP *Checks* 加第七項（對 ticket 或紀錄關於 artifact 內容、誰讀、流程能不能做的說法，打開真實的實例或執行它的程式碼確認，不只對引用的規則行；相依的說法被實例推翻或無從確認就是 blocking challenge），開頭句六改七；措辭通用，不點名本 repo 的路徑、artifact 或文件；`test/e481-ticket-reviewer.test.mjs` 的全檔釘與清單釘隨之移動，S4 測試標題改名時同步 `docs/tickets/E481.md` 的驗證行（S1–S4，裁定 R3）。保持不動：其他六項、blocking 與 close 規則、check 3（`test/e497-raw-text-tests.test.mjs` 不動）。不做：spec-workshop SOP；不重開裁定 | 無 | 1 |  |
| e560 | E560 | feat/e560-agent-map-content | ../agent-governance-mcp-lanes/e560 | `docs/agent-map.md`、`CLAUDE.md`、`specs/e560-*.md`、`.current/e560/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`CHANGELOG.md`、`content/**`、`docs/architecture.md`、`docs/lane-protocol.md`、`AGENTS.md`、`.antigravityrules`、`dist/**`、`scripts/**`、`test/**` | 做：E560——`docs/agent-map.md` 的手寫段落（artifact 家譜、角色責任、規則執行、流程狀態機與不變量、rulings index），只放索引與關係、不抄 SOP；`CLAUDE.md` 在本 repo 自己的段落加兩行（讀地圖；spec-workshop 加 rulings index 行並跑 `npm run check:agent-map`）；`npm run check:agent-map` exit 0；停在 awaiting manual verification，三個驗收問題由人類在新 session 判（S1–S7，裁定 R1、R5–R8、R10）。E557 已在 `main`（`11a65fd3`）。超過 40,960 bytes 就停票、R8 重開，不默默刪內容。不做：生成區塊（不手改）、`content/**`；不重開裁定 | e558 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **第 1 波 `test/**` 不重疊**：e558 只擁有 `test/e558-*`、`test/fixtures/e558/**`、`test/e427-ci-wiring.test.mjs`；e559 只擁有 `test/e481-ticket-reviewer.test.mjs`、`test/e559-*`（票面已切，ticket review B1）。
- **跨波共有**（不同 `波次`，時間上不重疊）：`docs/agent-map.md`（e558 → e560）。
- **共用生成物**：`content/**` 第 1 波只歸 e559；`docs/agent-map.md` 每波只歸一條 lane（R14）。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-agent-architecture-map.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e558`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。
- e558：`docs/agent-map.md` 由 `npm run agent-map` 產生後 commit，與 `dist/` 一起；地圖檢查紅了就停下回報（R14），不手改生成區塊。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 生成器從 registry 填五個區塊、不動手寫文字、區塊不含行號（E558 S1–S3） | e558 | ✓（第 1 波） |
| 檢查器對過期區塊、壞引用、壞 rulings index 行、超過 40 KB 都 exit 1（E558 S4–S7） | e558 | ✓（第 1 波） |
| 檢查在 `pretest` 與 CI 最後一步跑、不在 build；真的地圖通過；補充規則列出地圖與分派規則（E558 S8–S10） | e558 | ✓（第 1 波） |
| ticket-reviewer 第七項：對實例確認前提、無法確認即 blocking、措辭通用、其他六項不變（E559 S1–S4） | e559 | ✓（第 1 波） |
| 地圖手寫段落：家譜、角色、流程與不變量、rulings index（E560 S1–S3、S7） | e560 | ✓（第 2 波） |
| 地圖通過檢查；`CLAUDE.md` 指向地圖（E560 S4–S5） | e560 | ✓（第 2 波） |
| 新 agent 答對三個驗收問題，人類判（E560 S6） | e560（人類驗收） | ✓（第 2 波） |
| 每波合併後 `npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、`check:agent-map` exit 0、CI 綠 | 該波整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 該波整合者（5c） | ✓ |
| 每波收尾寫 `## 接手步驟`；第 2 波結案時狀態行以「已結案」開頭 | 該波整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；合併後 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0。E558 改 `tools/role.ts`（MCP server 本身）：第 1 波合併並建置後重啟 primary 的 MCP server（補充規則 §5）。
- 本清單無拆出的接線票。

## 合併順序

1. 第 1 波：`integ/agent-architecture-map` 自當時的 `main` 開 ← `--no-ff` e558（共用生成物 `docs/agent-map.md`、`dist/**`）→ merge-invariants → `--no-ff` e559 → merge-invariants → build、audit、`check:md-tables`、`check:agent-map`、`check:bookkeeping`、記帳 commit → `finish e558`、`finish e559 --shipped --base integ/agent-architecture-map` → `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d` → 回報調節器 wave-done 1。
2. 第 2 波：調節器開新的整合者接手本清單，同樣的流程（integration branch 重開）；e560 停在 awaiting manual verification 時，人類判完驗收才合併。

## Dispatch pins

- e558：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e559：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e560：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

（整合者提案，沿用前幾波人類的選擇。）

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 883227a
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/agent-architecture-map @ 2e8f2d9）
- lane-status：primary（main ← integ/agent-architecture-map @ 2e8f2d9）release-cd-v5.1.0／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E558、E559 經 PR #339 進 `main`（`883227a2`）；lane 紀錄在 `.current/history/2026-12/e558/`、`.current/history/2026-12/e559/`。
- 第 2 波：E560（lane 合併 `0d2fc2a2`，status 修正合併 `b67fc158`）合進 `integ/agent-architecture-map`，自 `main` `883227a2` 開，經本波 PR 進 `main`；lane e560 已 `agc feature finish --shipped`，lane 紀錄在 `.current/history/2026-12/e560/`，finish 刪掉 8 個報告。lane 層 CI：`6cd6d3e9` run 48546829990 綠、`408f8bc4` run 48718413566 綠。S6 由人類驗收通過。沒有新發現、沒有未配號的發現。
- 本清單兩個波次都已完成，已結案。
### 待人類決定
- 是否發版（E558、E559、E560 為 not yet released）。
- 任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`）的 drift，沿自前幾份清單，照規則只回報、不 sync。
- 啟動器 `--relaunch` 拒絕重開停在 awaiting manual verification 的 lane，驗收後改 `done` 沒有工具內的路徑（本波靠 lane 視窗剛好還開著）；要不要為此開票由人類決定。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-10 | 人類 | 波次表（第 1 波 E558、E559；第 2 波 E560 相依 E558，E557 進 `main` 後才開）、裁定 R1–R14、票檔 E558、E559、E560、`docs/backlog.md` 的 E558–E560 列 | `docs/discussions/2026-12-10-agent-architecture-map.md`（*Approval* 最後一列，spec-workshop 核准），commit `31001147`，PR #336 merge `1dc22696` |
| 2026-12-10 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（3 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停） | 本檔；`docs/discussions/2026-12-10-agent-architecture-map.md` |
| 2026-12-10 | 整合者 | 派工：清單經 PR #338 合進 `main`（merge `a418a0d7`），`base:` 改為該 sha（記帳 commit 時一起 commit）。Stage 3 核對 1–3 通過：票面與 lane 規則引用的檔都在 `a418a0d7`（`scripts/check-transitions-sync.mjs`、`tools/role.ts`、`.github/workflows/ci.yml` 的「Check ticket scenario tests」、`content/skill-ticket-reviewer.md` 的「check six things」、`docs/tickets/E481.md` 的 S4 驗證行等），新檔標為新建；完成定義每列都對到票；信箱 `e558`、`e559` 建立並 armed（baseline 0）。第 1 波 e558、e559 由啟動器開 | 本檔 |
| 2026-12-10 | 整合者 | cut 預審：e558 cut（`540294ca`）與 e559 cut（`3aea194b`）`fanout check --cut` 都 exit 0、每個情境都有實作 task，回 `close`；兩條 lane 照 manifest tier 自行核准。e558 PM probe 起初誤報 7180 個測試（取自別條 lane 的 log），lane 已更正為 5311（`86eb2b76`，只改 probe 行，cut 不變） | e558 to-integrator#1、#2；e559 to-integrator#2 |
| 2026-12-10 | 整合者 | lane 層核對：e559 `b7f0f217`（5 commits，0 越界、證據 APPROVED covers T-E559-01..03、工作目錄乾淨、無新發現檔），CI run 48538232154 綠 | 本檔；e559 to-integrator#4 |
| 2026-12-10 | 整合者 | lane 層核對：e558 `ae750f81`（6 commits，0 越界、證據 APPROVED covers T-E558-01..07、工作目錄乾淨且重建 `dist/` 無差異、無新發現檔），CI run 48539578885 綠 | 本檔；e558 to-integrator#4 |
| 2026-12-10 | 整合者 | 合併：`integ/agent-architecture-map` 自 `main` `a418a0d7` 開，`--no-ff` e558（`bd25a1ea`）、e559（`11e36492`），無衝突、merge-invariants 兩次 PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check` 都 exit 0 | 本檔 |
| 2026-12-10 | 整合者 | 第 2 波接手與派工：`fanout handoff --check` exit 0（3 個 MOVED，第 1 波 PR #339 已合進 `main` `883227a2`）。Stage 3 核對 1–3 通過：在 `883227a2` 重做 E560 讀者測試——讀 `docs/agent-map.md` 的測試（`e558-*`、`e427`、`e559`）都用替身、不讀真檔；讀 `CLAUDE.md` 的測試都用暫存 workspace，`test/e433-test-first-rules.test.mjs` AC12 只比對封閉的歷史範圍；真的地圖目前 `check:agent-map` exit 0（8,883 bytes，五個手寫標題都在）。沒有要退回的釘、沒有 `需要更新基準：`。完成定義每列都對到票；信箱 `e560` 建立並 armed（baseline 0）。第 2 波 e560 由啟動器自 `main` `883227a2` 開 | 本檔 |
| 2026-12-10 | 整合者 | cut 預審：e560 cut（`6dc9abe9`）`fanout check --cut` exit 0、S1–S7 每個都有實作 task（qa 不新增測試檔：`test/**` 在禁止欄、測試不讀文件），Gate Summary 無選項、無 needs human ruling，回 `close`；lane 照 manifest tier 自行核准 | e560 to-integrator#1 |
| 2026-12-10 | 整合者 | lane 層核對：e560 `6cd6d3e9`（6 commits，0 越界、證據 APPROVED（第 2 輪）covers T-E560-01..05、工作目錄乾淨、無新發現檔、地圖 38,055 bytes），CI run 48546829990 綠；票停在 awaiting manual verification，等人類判 S6 才合併 | 本檔；e560 to-integrator#4 |
| 2026-12-11 | 人類 | E560 S6 驗收通過：新 session 只讀 e560 worktree 的 `docs/agent-map.md` 與它指向的程式碼，回答票面三個驗收問題；人類依預期答案判三題都通過（整合者對照：第 2、3 題符合；第 1 題答案省略了部分逐列來源與 PM probe／Mechanism，但地圖第 133–138 行都有，屬回答濃縮、不是地圖缺漏）。e560 lane 改 E560 為 `done`，整合者照合併順序 merge | 本 session（整合者視窗，人類貼上驗收 session 截圖），在 e560 worktree `6cd6d3e9` |
| 2026-12-11 | 人類 | E560 改 `done` 由誰做：啟動器拒絕 `--relaunch e560`（lane 有 stopped 的票就不重開），人類裁定由整合者在整合分支改。實際上 lane 視窗還開著，已照 to-lane#3 在 `408f8bc4` 只改 status 行為 `done`（to-integrator#5），早於撤回信 to-lane#4；整合者核對該 commit 只改 status 一行、0 越界，第二次 `--no-ff` 併進整合分支（`b67fc158`，merge-invariants PASS），整合者沒有自己改票 | 本 session；e560 to-integrator#5 |
| 2026-12-11 | 整合者 | 合併：`integ/agent-architecture-map` 自 `main` `883227a2` 開，`--no-ff` e560（`0d2fc2a2`），再 `--no-ff` status 修正（`b67fc158`），都無衝突、merge-invariants 兩次 PASS；建置後 `dist/` 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:md-tables`、`agc check`、`check:bookkeeping` 都 exit 0。無實質衝突解決，不需 merge 審查；E560 只改文件，不需重啟 MCP server。`agc feature finish e560 --shipped` 完成，無新發現 | 本檔 |
