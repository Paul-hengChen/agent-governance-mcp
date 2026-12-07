# Fan-out: 文件過時檢查的修正（E541–E546，一個波次）
base: 8936553e    integration branch: integ/doc-audit
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已結案 2026-12-07。第 1 波（E541–E546）合進 `integ/doc-audit`，經本波 PR 合進 `main`。沒有後續波次。未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-07-doc-audit.md」，2026-12-07）。票面以 `docs/tickets/E541.md`–`docs/tickets/E546.md` 與討論紀錄的裁定 R1–R12 為準、不重開；波次表與裁定在 spec-workshop 核准（討論紀錄 *核准* 一列，commit `dc56522d`，PR #307 merge `2a418cad`）。本波一個 PR 合進 `main`，不發版。

## 派工前核對（整合者，2026-12-07）
- `main` = `origin/main` = `2a418cad`（PR #307）；`git worktree list`：只有 primary；`git status` 乾淨。本清單經 PR #308 合進 `main`（merge `8936553e`），lane 由該 merge sha 開，`base:` 已改為該 sha（記帳 commit 時一起 commit）。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`；沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 調節器：`agc-conductor.json` 的 `record` 為本討論紀錄、`manifest` 為 null、`step` = `integrator-open`、第 1 波、`target` = `main`。

### 讀者測試
- E541：`test/e296-manifest-tier.test.mjs:398,466` 把 `Dockerfile` 當壞路徑，但它的 spec 寫在 git repo 之外的暫存目錄，依 R11 預期不變；它與 `test/e381-owned-clause-tokens.test.mjs` 已在 allowed paths。另有約 45 個測試呼叫 `scripts/fanout.mjs` 或 `tools/fanout-manifest.ts`，PM probe 以完整套件找出紅的測試，禁止欄的檔紅了是寫法問題。
- E542：提到 `lane-protocol` 的 30 個測試跑 `node scripts/check-doc-reads.mjs` exit 0（票面）。
- E543：Feature-Scope Gate 段落由 `test/e517-coord-batch-stop-lease.test.mjs`（逐字 `NEW_PAREN`）、compose golden `skill-coordinator-monolith.txt`、`test/context-budget.test.mjs` 的 teamwork 上限比對全文，三者都在 allowed paths；`test/feature-lease.test.mjs`、`test/e130-lane-default.test.mjs`、`test/e438-origin-fenced-labels.test.mjs` 只比對段落中不變的字串（標題、`FEATURE_LEASE_HELD`、`30-min TTL`、`separate git worktree`、`(E1)`）。`content/skill-pm.md:35` 的句子由 `test/e499-batch-rebaseline.test.mjs:59-60` 逐字釘住，skill-pm 上限在 `test/context-budget.test.mjs`；沒有 compose golden 收它。
- E544：沒有測試傳 `--port` 或 `--db`；讀 `index.ts` 原文的測試只比對註冊與 import，不碰引數解析。
- E545：讀 `.current/feature-split.md` 的 6 個測試各在暫存目錄建自己的 workspace（票面在 `84895e58` 的刪檔試跑 444/444 綠）。
- E546：兩檔的 16 個讀者測試 `check-doc-reads` exit 0（票面）。
- 六票 allowed paths 兩兩不交集；共用生成物（`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`）只歸 e543。`dist/`：e541 只 commit `dist/tools/fanout-*`、e544 只 commit `dist/index.*`。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e543 | E543 | feat/e543-coord-lease-pm-path-rule | ../agent-governance-mcp-lanes/e543 | `content/coord-03-core-fallback.md`、`content/skill-pm.md`、`test/e499-batch-rebaseline.test.mjs`、`test/fixtures/compose-golden/skill-coordinator-monolith.txt`、`test/context-budget.test.mjs`、`test/e517-coord-batch-stop-lease.test.mjs`、`test/e543-*.test.mjs`、`specs/e543-*.md`、`.current/e543/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`gates/feature-lease.ts`、`content/skill-release-engineer.md`、`CHANGELOG.md` | 做：E543——coord-03 Feature-Scope Gate 段落的括號補 release-engineer 收尾寫入釋放 lease（只寫 handoff 欄位條件，不引 repo 路徑或票號）；`content/skill-pm.md` Cut 條補「無 `/`、無副檔名的 span 在 repo 根目錄有同名追蹤檔時也算路徑」（R12）；re-baseline `NEW_PAREN`、`PM_CUT_BEFORE`、compose golden、兩個上限（零餘裕、各一行歷史註解）。本波唯一的共用生成物 lane。不做：gate 行為、fan-out 工具（E541）、其他 coordinator 片段、憲法；不重開裁定 | 無 | 1 |  |
| e542 | E542 | feat/e542-lane-protocol-four-points | ../agent-governance-mcp-lanes/e542 | `docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`specs/e542-*.md`、`.current/e542/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`content/skill-integrator.md`、`CHANGELOG.md` | 做：E542——addendum 頂層 `.current/` 例外補 `.current/.config.json`（R5，只補這一個）；addendum 工具清單補 `node scripts/conductor.mjs`；`docs/lane-protocol.md` 批次 lane 定義的「啟動器拒絕的波次照舊由人類開」改為指向整合者 SOP（R3）；lane 名改說是票號小寫。四處最小改動、不重寫文件；四個情境都是指令驗證。不做：兩份文件的其他句子、整合者 SOP、工具；不重開裁定 | 無 | 1 |  |
| e544 | E544 | feat/e544-port-db-missing-value | ../agent-governance-mcp-lanes/e544 | `index.ts`、`dist/index.js`、`dist/index.js.map`、`dist/index.d.ts`、`dist/index.d.ts.map`、`test/e544-*.test.mjs`、`specs/e544-*.md`、`.current/e544/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`docs/http-mode.md`、`transport/http.ts`、`CHANGELOG.md` | 做：E544——`--port` 或 `--db` 的值缺少、或下一個參數以 `--` 開頭時，一律報錯停下（stderr 點名缺值的旗標），不論有沒有 `--port`（R4、R10）；有值的 `--db` 沒有 `--port` 照舊忽略；合法值照舊進 HTTP、都不給照舊 stdio（S3、S4，缺 `better-sqlite3` 時記錄而非失敗）。不做：`docs/http-mode.md`、`transport/http.ts`；不重開裁定 | 無 | 1 |  |
| e545 | E545 | feat/e545-untrack-v4-current-files | ../agent-governance-mcp-lanes/e545 | `.current/feature-split.md`、`.current/multi-agent-pipeline.md`、`specs/e545-*.md`、`.current/e545/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`.gitignore`、`gates/scope-decision.ts`、`tools/drift.ts`、`.current/.config.json`、`.current/tasks-index-receipt.json`、`CHANGELOG.md` | 做：E545——從 git 移除兩個 v4 遺留檔（R6，內容留在 `48fb9fe8` 的歷史）；S1 指令驗證、S2 完整套件。不做：scope-decision 檢查與 drift 提示本身、`.gitignore`、`.current/history/`；不重開裁定 | 無 | 1 |  |
| e546 | E546 | feat/e546-md-tables-main | ../agent-governance-mcp-lanes/e546 | `docs/ticket-format.md`、`specs/e532-docs-install-arming-http.md`、`specs/e546-*.md`、`.current/e546/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`scripts/check-md-tables.mjs`、`CHANGELOG.md` | 做：E546——`docs/ticket-format.md:341-342` 只移動換行、指令文字不變；`specs/e532-docs-install-arming-http.md:35` K10 列反引號內的 `\|` 跳脫，意思不變（R7，不違反 R1）；兩個情境都是指令驗證。不做：兩檔的其他行；不重開裁定 | 無 | 1 |  |
| e541 | E541 | feat/e541-extensionless-root-path | ../agent-governance-mcp-lanes/e541 | `tools/fanout-*.ts`、`dist/tools/fanout-*`、`scripts/fanout.mjs`、`test/e296-manifest-tier.test.mjs`、`test/e381-owned-clause-tokens.test.mjs`、`test/e541-*.test.mjs`、`specs/e541-*.md`、`.current/e541/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他 lane 的票檔、`specs/fanout-*.md`、`NEW-TICKETS.md`、`package.json`、`package-lock.json`、`tools/conductor.ts`、`tools/lane-launch.ts`、`content/skill-pm.md`、`docs/ticket-format.md`、`CHANGELOG.md` | 做：E541——無 `/`、無副檔名的反引號 span 只在 repo 根目錄有同名追蹤檔時算路徑（R8）；`check` 用它比對 diff 的 repo、`waves` 用它解析出的 primary、`check --cut` 用 spec 所在 working tree 並可跑一次唯讀 `git ls-files`（R11）；`parseManifest` 新增的輸入一律可選，不帶時行為照舊（`tools/conductor.ts`、`tools/lane-launch.ts` 不動）；`.`、`..`、非 ASCII 照舊是壞路徑；擁有欄與禁止欄同一規則（S1–S6）。`content/skill-pm.md` 的說明由 e543 改（R12）。本波最後合併（R9）。不做：含 `/` 或副檔名的 span、glob 規則、目錄、非根目錄檔案、manifest 格式文件；不重開裁定 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **一票一 lane**：lane 名 = 票號小寫。擁有欄 = 該票 allowed paths，加上 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。沒有重劃、沒有拆票。
- **共用生成物**：`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs` 本波只歸 e543。
- **`dist/`**：每條改原始碼的 lane 在自己的 worktree 跑 `npm run build`，只 commit 自己擁有的 `dist/` 檔（e541：`dist/tools/fanout-*`；e544：`dist/index.*`）；其他 lane 建置後 `dist/` 應無差異。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫或改測試，寫 `qa_reports/expected-red_<feature>.txt`（沒有預期紅也寫明）；sr-engineer 實作，不改 qa 的測試；code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-doc-audit.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- 每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。指令驗證的情境（E542、E545、E546）由 code-reviewer 執行指令；qa 記錄沒有新測試的理由。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試；禁止欄的檔紅了是寫法問題。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e543`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6），只做後續 commit；收工前 grep 證據檔有沒有絕對路徑（家目錄、系統暫存目錄）。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 列出每個已完成的 task id。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| addendum 頂層 `.current/` 例外含 `.current/.config.json`、工具清單含 `conductor.mjs`（E542 S1、S2） | e542 | ✓（第 1 波） |
| lane-protocol 的拒絕波次指向整合者 SOP、lane 名為票號小寫（E542 S3、S4） | e542 | ✓（第 1 波） |
| coordinator SOP 寫明 release 收尾寫入釋放 lease，出現一次（E543 S1、S2） | e543 | ✓（第 1 波） |
| PM SOP 寫明根目錄無副檔名追蹤檔算路徑（E543 S3，R12） | e543 | ✓（第 1 波） |
| `--port`／`--db` 缺值或被旗標佔位時報錯停下；合法值與 stdio 照舊（E544 S1–S6） | e544 | ✓（第 1 波） |
| 兩個 v4 遺留檔不再被追蹤、完整套件綠（E545 S1、S2） | e545 | ✓（第 1 波） |
| `npm run check:md-tables` exit 0、指令文字不變（E546 S1、S2） | e546 | ✓（第 1 波） |
| fan-out 工具把根目錄同名追蹤檔當路徑，其他 bare span 照舊（E541 S1–S6） | e541 | ✓（第 1 波） |
| 合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、`check:md-tables` exit 0、CI 綠 | 整合者（5b） | ✓ |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 收尾寫 `## 接手步驟`；結案時狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）
- 每次 merge 後 `node scripts/merge-invariants.mjs`；全部合併後 `npm run build` 確認 `dist/` 無差異、重啟 primary 的 MCP server（e541、e544 改原始碼）。
- 本清單無拆出的接線票。

## 合併順序
1. `integ/doc-audit` 自當時的 `main` 開 ← `--no-ff` e543（共用生成物）→ e542 → e544 → e545 → e546 → e541（R9，最後），每次之後 merge-invariants → build、audit、`check:md-tables`、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/doc-audit`）→ `fanout.mjs handoff --closing` 寫交接 → push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/doc-audit` → 回報調節器 wave-done 1。

## Dispatch pins
- e541：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e542：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e543：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e544：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e545：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
- e546：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`
（整合者提案，沿用前幾波人類的選擇。）

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-07 | 人類 | 波次表（第 1 波 E542、E543、E544、E545、E546、E541，無相依，E541 最後合併）、裁定 R1–R12、票檔 E541–E546、`docs/backlog.md` 的 E542–E546 列與 E541 列更新 | `docs/discussions/2026-12-07-doc-audit.md`（*核准* 一列，spec-workshop 核准），commit `dc56522d`，PR #307 merge `2a418cad` |
| 2026-12-07 | 整合者 | Stage 1：六條 lane、一個波次，一票一 lane；擁有欄 = 各票 allowed paths 加 lane bookkeeping；共用生成物只歸 e543；無重劃、無拆票；合併順序 e543 先（共用生成物）、e541 最後（R9）；`approval` 全部留空 | 本檔 |
| 2026-12-07 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（6 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `2a418cad` 之上） | 本檔 |
| 2026-12-07 | 整合者 | 派工：清單經 PR #308 合進 `main`（merge `8936553e`），`base:` 改為該 sha；六條 lane 由啟動器開（上限 3，依序 e543、e542、e544、e545、e546、e541） | 本檔 |
| 2026-12-07 | 整合者 | cut 預審：六條都以 `close` 收（e542 `40c20ce5`、e544 `8a6712e8`、e543 `099f49f7`、e545 `34be05ec`、e546 `d7b5217e`、e541 `acca890e`），`check --cut` 皆 0 越界、每個情境都有實作 task，皆照 manifest tier 自動核准。附帶條件：e543 允許 `test/e516-spec-workshop-git-grant.test.mjs` S5 中途紅（上限移動後自綠），e546 允許 PM 不跑完整套件試跑，e541 的 `check --cut` 只在 spec 所在樹是 git repo 且有 bare span 時跑 `git ls-files`；三者都由 code-reviewer 在最終完整套件確認綠 | 本檔；各 lane to-integrator |
| 2026-12-07 | 整合者 | lane 層核對（皆 0 越界、證據 APPROVED、工作目錄乾淨、無新發現）：e542 `14dbb617` CI run 47804792967；e544 `9fb4d8f9` run 47807500286；e543 `73a79eff` run 47807967954；e545 `ac4f1534` run 47808311379；e546 `20fb6446` run 47809068282；e541 `5af14f71` run 47810994433 | 本檔 |
| 2026-12-07 | 整合者 | 合併：`integ/doc-audit` 自 `main` `8936553e` 開，`--no-ff` e543（`55a83019`）→ e542（`40cc0a23`）→ e544（`b9b71a63`）→ e545（`94f0669f`）→ e546（`989b4eb1`）→ e541（`1091c7ae`，R9 最後）；全部無衝突、merge-invariants PASS；`npm run build` 無 `dist/` 差異、`npm audit --audit-level=high` exit 0、`check:md-tables` exit 0、`agc check` OK（5.0.0）。無實質衝突解決，不需 merge 審查。e541、e544 改原始碼：primary 的 MCP server 需重啟 | 本檔 |
| 2026-12-07 | 整合者 | roll-up（`lane-status.mjs --lanes e541..e546`）：e541 2 task、e542 2、e543 4、e544 3、e545 1、e546 2；每條 hop 4、review_round 0，皆在上限內，evidence 與 completed_tasks 一致。done-mark：`docs/backlog.md` E541–E546。審查建議（不開票，列在本波報告）：`test/lane-paths.test.mjs:375,673` 兩則斷言訊息仍提已移除的 `.current/feature-split.md`；e541 S4 的 `check` 子測試沒有追蹤中的 `scripts/` 目錄；`docs/ticket-format.md:342` 行長 127 字；數個測試檔頭註解超過 7 行（`agc check` 提示） | 本檔 |

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 8936553
- 目標分支對 origin：一致
- git status：乾淨
- worktree：primary（main ← integ/doc-audit @ dfb2222）
- lane-status：primary（main ← integ/doc-audit @ dfb2222）release-cd-v5.0.0-r2／In_Progress／release-engineer，hop 5，commits 0，clean
### 已結案
- 第 1 波：E543（`55a83019`）、E542（`40cc0a23`）、E544（`b9b71a63`）、E545（`94f0669f`）、E546（`989b4eb1`）、E541（`1091c7ae`，最後）合進 `integ/doc-audit`，六條 lane 都已 `agc feature finish --shipped`；lane 紀錄在 `.current/history/2026-12/e541/` 至 `.current/history/2026-12/e546/`。沒有新發現、沒有未配號的發現。
### 待人類決定
- 是否發版（v5.0.0 之後累積的票，含本波 E541–E546 與上一波 E539、E540）。
- 審查建議是否開票：`test/lane-paths.test.mjs:375,673` 兩則斷言訊息仍提已移除的 `.current/feature-split.md`；整合者建議不開票（只是訊息措辭）。
- 本波 PR 合併後，primary 的 MCP server 需重啟（E541、E544 改了原始碼）。
### 進行中的背景工作
無
