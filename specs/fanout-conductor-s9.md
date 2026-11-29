
# Fan-out: 調節器 S9 發現（E466–E477，三個波次）
base: 437661a    integration branch: integ/conductor-s9
mailbox: ../agent-governance-mcp-lanes/_mailbox

**狀態：已核准（2026-11-30），第 1 波待派工（以 lane launcher 立即開）。** 本次只開第 1 波；第 2、3 波等第 1 波的 PR 合進 `main`、本機 `main` pull 之後，用 `node scripts/lane-launch.mjs specs/fanout-conductor-s9.md` 開（已核准清單的較後 `波次`，不是下一波）。

範圍由人類指定（integrator prompt「fan-out docs/discussions/2026-11-30-conductor-s9-findings.md；只開第 1 波（E468＋E477 同一 lane、E469、E471、E475）；第 2、3 波等第 1 波合併後再用 lane launcher 開」，2026-11-30）。票面以討論紀錄的裁定 Q1–Q12 與票檔 `docs/tickets/E466.md`、`E468.md`、`E469.md`、`E471.md`、`E472.md`、`E473.md`、`E474.md`、`E475.md`、`E476.md`、`E477.md` 為準，不重開；波次表在 spec-workshop 核准（討論紀錄 *Approval* 兩列，PR #219、#220）。每個波次各以一個 PR 合進 `main`（`integ/conductor-s9` 每波合併、刪除後，下一波自當時的 `main` 重開同名分支）。本清單不發版。

## 派工前核對（整合者，2026-11-30，規劃時；派工時在派工 base 重做一次）
- `main` = `origin/main` = `ab2e994`（PR #220）。`git worktree list`：primary、`../agent-governance-mcp-lanes/e466`（`feat/e466-conductor` @ `9574b8c`，屬 `specs/fanout-conductor.md`，停在 S9 人工驗收）。primary 工作樹只有 `specs/fanout-conductor.md` 的停止監看交接（未 commit，照 SOP 保留）。`_mailbox/` 只有 `e466/`。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。`.current/.config.json`：`cutApprovalAutoTier` = `{ "manifest": true }`、`laneProtocolAddendum` = `docs/lane-protocol-addendum.md`，沒有 `knowledge`、`laneLaunchLimit`（預設 3）、`waveDoneAt`（預設 `merged`）。
- 第 1 波三條 lane 擁有欄兩兩不交；共用生成物（compose goldens、`test/context-budget.test.mjs`）第 1 波只在 e469。

### 讀者測試（整合者以 grep 核對；不是全套 probe，PM probe 仍要跑完整套件）
| 測試檔 | 釘什麼 | 歸屬／寫法 |
|---|---|---|
| `test/e443b-window.test.mjs`（第 246 行） | `launchCommand` 回傳字串逐字（`cd … && claude … -n <lane>`） | e468 擁有（Q14 起），但第 246 行仍照寫法避開：不改 `launchCommand` 的回傳值，S2 的「Claude 結束 shell 也結束」放在開視窗時實際用的指令上（例如另一個匯出函式），不可避開時停票 |
| `test/e465-window.test.mjs`、`test/e465-config.test.mjs` | E465 的 close-finished／`waveDoneAt` 行為 | e468 禁止；S4／S5 改變 close-finished 記錄時，以新增行為為主、不改既有斷言的輸出 |
| `test/e177a-check-cli.test.mjs`（第 99 行）、`test/e178b-fanout-unmatched.test.mjs`（第 167 行） | `check` 印出的 `implicit lane bookkeeping: …` 那一行逐字 | **e469 禁止**。寫法避開：E471 不改那一行，票檔的隱含 bookkeeping 另起一行 |
| `test/e343-render-pointer-guard.test.mjs` | 模板只含 `LANE_PROTOCOL_POINTER` 一次、`replaceLanePointer` 行為、設 key 時的兩層指向 | **e469 禁止**。寫法避開：保留常數與替換 seam，E469 只改替換後的內容 |
| `test/e443b-served-text.test.mjs`、`test/e425-stop-ticket-batch.test.mjs` 等讀 `docs/lane-protocol.md` 的測試（約 20 檔） | lane-protocol 的既有段落逐字（例如 `### 批次 lane` 整塊、`什麼是批次 lane` 項結尾） | e425 在 e469 擁有欄；其餘 e469 禁止。寫法避開：E471 的新句子另起，不改既有被釘段落 |
| 約 45 個讀 `bin/agc-init.mjs` 的測試 | init 的鷹架內容 | e475 禁止；E475 只讓 init 寫出 server 第一次讀取時會寫的同樣內容，不改其他鷹架 |

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e468 | E468、E477 | feat/e468-close-window | ../agent-governance-mcp-lanes/e468 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*`、`test/e468-*.test.mjs`（新，qa 定名）、`test/fixtures/e468/**`（新）、`test/e477-*.test.mjs`（新，qa 定名）、`test/fixtures/e443b/harness.mjs`、`test/e443b-window.test.mjs`、`specs/e468-*.md`、`.current/e468/**`、`qa_reports/`、`review_reports/` | `test/e465-*.test.mjs`、`test/e443b-*.test.mjs` 除 `test/e443b-window.test.mjs`、`test/fixtures/e443b/**` 除 `harness.mjs`；`docs/config.md`、`scripts/lane-launch.mjs`；`content/**`；`tools/**` 除上列、其他 `.ts` 原始碼（`gates/**`、`schema/**`、`guards/**`、`prompts/**`、`bin/**`、`lib/**`、`transport/**`、`index.ts`）；其他 `dist/**`；`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`；`CLAUDE.md`、`README.md`、`docs/**`（`docs/tickets/E468.md`、`docs/tickets/E477.md` 的 `status:`／`Verification:` 行除外，見所有權重劃）；`specs/fanout-*.md`；`templates/**`；`.github/**`；`AGENTS.md`、`.antigravityrules`、`CHANGELOG.md`、`package.json`、`package-lock.json` | 做：E468 S1–S6（Q2、Q9）——`tools/lane-launch.ts` 匯出共用關視窗 routine（送 `/exit`，見 Background-work 提示回 `1`；開 session 的指令讓 Claude 結束時 shell 也結束；有上限地等視窗消失才記 closed，逾時以 driver 的 close 強制關再確認，仍在就印出 lane 與視窗 id、不記 closed），`--close-finished` 改用它；driver 介面新增 close 動作。接著 E477 S1–S4（Q8）——匯出的啟動 routine 收 prompt 名，舊寫法遇 `Unknown command` 改送 `/agent-governance-mcp:<prompt>`，兩種都失敗仍照現有上限回報失敗。S6 是 `device-or-person`：票跑到 PASS 後停在 `stopped — awaiting manual verification`。寫法照上方讀者測試表：不改 `launchCommand` 回傳值。Q13、Q14：qa-engineer 可改 `test/fixtures/e443b/harness.mjs` 的假視窗（`/exit` 後視窗消失、加 close 動作、新寫法也能回 `Unknown command`）與 `test/e443b-window.test.mjs` 的 A2-17；`test/e465-*.test.mjs` 仍禁止，其斷言應照樣通過。不做：調節器本身用這兩個 routine（E466）；`agc feature finish` 前關視窗（E473）；`docs/config.md`（Q12） | 無 | 1 | — |
| e469 | E469、E471 | feat/e469-install-path | ../agent-governance-mcp-lanes/e469 | `prompts/build.ts`、`tools/fanout-manifest.ts`、`tools/fanout-waves.ts`、`dist/prompts/build.*`、`dist/tools/fanout-manifest.*`、`dist/tools/fanout-waves.*`、`docs/config.md`、`docs/lane-protocol.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/compose-equivalence.test.mjs`、`test/e177a-manifest.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e437-repo-only-paths.test.mjs`、`test/e445-spec-workshop-questioning.test.mjs`、`test/e289-*.test.mjs`、`test/e290-lane-protocol-generic.test.mjs`、`test/e443a-batch-render.test.mjs`、`test/e235b-relative-worktree.test.mjs`、`test/e469-*.test.mjs`（新，qa 定名）、`test/e471-*.test.mjs`（新，qa 定名）、`test/fixtures/e471/**`（新）、`specs/e469-*.md`、`.current/e469/**`、`qa_reports/`、`review_reports/` | `test/e343-render-pointer-guard.test.mjs`、`test/e177a-check-cli.test.mjs`、`test/e178b-fanout-unmatched.test.mjs`、`test/e443b-*.test.mjs`；`content/**`；`bin/**`（含 `bin/agent-governance-context.mjs`）；`tools/**` 除上列、其他 `.ts` 原始碼（`gates/**`、`schema/**`、`guards/**`、`prompts/**` 除上列、`lib/**`、`transport/**`、`index.ts`）；其他 `dist/**`；`scripts/**`；`CLAUDE.md`、`README.md`、`docs/**` 除上列（`docs/tickets/E469.md`、`docs/tickets/E471.md` 的 `status:`／`Verification:` 行除外）；`specs/fanout-*.md`；`templates/**`；`.github/**`；`AGENTS.md`、`.antigravityrules`、`CHANGELOG.md`、`package.json`、`package-lock.json` | 做：先 E469 S1–S5（Q5、Q11）——server 組 prompt 時把 `<agc install>` 換成 server 自己所在的目錄（lane worktree 跑就是 lane worktree）；`fanout.mjs render` 不論有沒有設 `laneProtocolAddendum`，都指向該目錄下的 `docs/lane-protocol.md`；goldens 與測試比對時把安裝路徑換成固定佔位，不得含絕對本機路徑；`docs/config.md` 的 `laneProtocolAddendum` 節照改。再 E471 S1–S6（Q3）——lane 自己的票檔（manifest 列的票，在 `ticketDir`，預設 `docs/tickets/`）列為隱含 bookkeeping，只限 `status:` 行、`Verification:` 行、`## Open question`、`## Added during build`，其他行仍算越界；`check` 與 `waves` 都照這個規則；`docs/lane-protocol.md` 寫明。寫法照上方讀者測試表：保留 `LANE_PROTOCOL_POINTER` 與替換 seam；不改 `check` 印出的 `implicit lane bookkeeping:` 那一行；lane-protocol 的新句子不改既有被釘段落；served 文字不得有裸票號或只在本 repo 存在的路徑。不做：SessionStart hook（`bin/agent-governance-context.mjs`）的組裝；任何 server 寫入、gate、錯誤碼變動 | 無 | 1 | — |
| e475 | E475 | feat/e475-init-clean | ../agent-governance-mcp-lanes/e475 | `bin/agc-init.mjs`、`test/e475-*.test.mjs`（新，qa 定名）、`specs/e475-*.md`、`.current/e475/**`、`qa_reports/`、`review_reports/` | 其他 `test/**`（含讀 `bin/agc-init.mjs` 的既有測試）；`content/**`；所有 `.ts` 原始碼與 `dist/**`；`bin/**` 除上列；`scripts/**`；`CLAUDE.md`、`README.md`、`docs/**`（`docs/tickets/E475.md` 的 `status:`／`Verification:` 行除外）；`specs/fanout-*.md`；`templates/**`；`.github/**`；`AGENTS.md`、`.antigravityrules`、`CHANGELOG.md`、`package.json`、`package-lock.json` | 做：E475 S1–S2——`agc init` 寫出 server 第一次 `tw_get_state` 期待的版面與檔案內容，讓剛 init 並 commit 的 repo 在第一次讀取後 `git status --porcelain` 為空；對已 init 過的 workspace 再跑一次 init，`tasks.md` 與 `.current/` 位元組不變。不做：改 server 讀取時寫什麼（票面 Out of scope） | 無 | 1 | — |
| e466 | E466 | feat/e466-conductor | ../agent-governance-mcp-lanes/e466 | `content/skill-conductor.md`、`prompts/conductor.ts`、`tools/registry.ts`、`tools/conductor.ts`、`scripts/conductor.mjs`、`dist/prompts/conductor.*`、`dist/tools/registry.*`、`dist/tools/conductor.*`、`content/skill-integrator.md`、`docs/lane-protocol.md`、`docs/config.md`、`CLAUDE.md`、`README.md`、`docs/install.md`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e428-tracker-mirror.test.mjs`、`test/skill-frontmatter.test.mjs`、`test/e443b-*.test.mjs`、`test/e466-*.test.mjs`、`test/fixtures/e466/**`、`specs/e466-*.md`、`.current/e466/**`、`qa_reports/`、`review_reports/` | 照 `specs/fanout-conductor.md` 的 e466 禁止欄；另加 `tools/lane-launch.ts`、`dist/tools/lane-launch.*`（只 import E468／E477 匯出的 routine，不改） | 做：E466 已到 PASS 的 S1–S9 不重做；Q9 的 *Mid-wave base fix* 把含 E468／E477 的 `main` 合進本 branch 之後，做 `## Added during build` 的 S10–S12（用共用關視窗 routine 關 integrator 視窗、關不掉就停止輪替、開 integrator 時 session 結束視窗隨之關閉），起 integrator 改用 E477 的啟動 routine；之後重跑 S9（Q1、Q2、Q7、Q9）。S9 是 `device-or-person`：PASS 後停在 `stopped — awaiting manual verification`，人類驗收後才合併。不做：改 `tools/lane-launch.ts`；S7 週上限叫醒（Q7，上線後觀察）；E472–E476 | e468 | 2 | — |
| e472 | E472、E473、E474、E476 | feat/e472-conductor-followups | ../agent-governance-mcp-lanes/e472 | `content/skill-integrator.md`、`content/skill-conductor.md`、`tools/conductor.ts`、`scripts/conductor.mjs`、`dist/tools/conductor.*`、`bin/agc-init.mjs`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e443a-integrator-sop.test.mjs`、`test/e466-*.test.mjs`、`test/e472-*.test.mjs`（新）、`test/e473-*.test.mjs`（新）、`test/e474-*.test.mjs`（新）、`test/fixtures/e474/**`（新）、`test/e476-*.test.mjs`（新）、`test/fixtures/e476/**`（新）、`specs/e472-*.md`、`.current/e472/**`、`qa_reports/`、`review_reports/` | 第 3 波開工前，整合者依當時的 `main` 重新核對後補齊（第 1 波合併時列入記帳 commit，第 3 波 launcher 重跑前完成） | 做：依序 E472（Q4）、E473、E474（Q6、Q10）、E476 的全部情境。四張票都改 compose goldens 與 `test/context-budget.test.mjs`（同一波只能一條 lane 擁有），E472／E473／E474 都改 `content/skill-integrator.md`，E474／E476 都改 `tools/conductor.ts`，所以同一條 lane。不做：E466 已做的調節器功能 | e466, e468 | 3 | — |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）
- **同 lane 多票（Q12 與本清單）**：e468 = E468 → E477（Q8、Q9：都改 `tools/lane-launch.ts`）；e469 = E469 → E471（Q12：都改 `tools/fanout-manifest.ts`）；e472 = E472 → E473 → E474 → E476（整合者：共用生成物與 `content/skill-integrator.md`、`tools/conductor.ts` 重疊，見 e472 範圍切線）。
- **E466 移入本清單**：e466 lane 沿用 `feat/e466-conductor` 與現有 worktree、信箱 `_mailbox/e466/`；`specs/fanout-conductor.md` 以「e466 移交 `specs/fanout-conductor-s9.md`」結案（第 1 波記帳 commit）。第 2 波開工前整合者先照 *Mid-wave base fix* 五個條件把 `origin/main` 合進 e466。e466 的票停在 `stopped — awaiting manual verification`，啟動器會把它當成已收工而不開始：第 2 波由整合者 render prompt 手動開。
- **跨波共有**：`docs/lane-protocol.md`、`docs/config.md`、compose goldens、`test/context-budget.test.mjs`、`test/e423-*`、`test/e428-*` 在 e469（第 1 波）與 e466（第 2 波）；`content/skill-integrator.md`、`tools/conductor.ts`、`scripts/conductor.mjs`、`content/skill-conductor.md`、compose goldens、`test/context-budget.test.mjs`、`test/e178a-*`、`test/e466-*` 在 e466（第 2 波）與 e472（第 3 波）；`bin/agc-init.mjs` 在 e475（第 1 波）與 e472（第 3 波）；`tools/lane-launch.ts` 在 e468（第 1 波）。不同 `波次`，時間上不重疊。
- **收窄**：`docs/config.md` 不在 e468（Q12）。
- **共用生成物**：compose goldens 與 `test/context-budget.test.mjs` 第 1 波只在 e469。
- **票檔行（E471 合併前的過渡）**：E471 合進 `main` 前，lane 改自己票檔的 `status:` 行、`Verification:` 行與批次停票要寫的 `## Open question`（qa 照 `docs/ticket-format.md` 填測試名、批次 lane 寫停票狀態）由整合者當機械性越界接受，比照 `specs/fanout-conductor.md` 2026-11-28 那列；其他行仍越界。
- **常設規則：無主紅檔直接劃給該 lane（沿用人類 2026-11-25 在 `specs/fanout-pre-v5-w2.md` 採用的規則）**：只因本 lane 改動而紅、不在任何擁有欄也不在禁止欄的測試檔，整合者在 cut 預審時核對（base 上綠、本 lane 改動下紅）後劃給該 lane，記一列 Decisions（裁決者 `整合者`）。該檔不在票的 allowed paths 內時批次 lane 會停票——以寫法避開為先。

### 交給 lane 的 PM（寫進 cut）
- **走法**：v5 鏈。qa-engineer 先寫每個情境的測試與 `qa_reports/expected-red_<feature>.txt`；sr-engineer 照測試實作、不改 qa 的測試；code-reviewer 裁判、寫 PASS、`tw_complete_task`。`tw_update_state` 沒有 `chain_path` 欄位，不要設。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-conductor-s9.md, Decisions <最新人類列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- **一條 lane、多張票**：一條 lane 是一個 feature、一次 cut，寫在 `specs/<lane>-*.md`；task 依票的順序排，前一張票的 task 在前。範圍與驗收照票檔情境與本清單範圍切線，不重開討論紀錄的裁定。每個 AC 都要有實作 task，不只 qa task；每個 task 在 `task_size` 內。
- PM probe 用完整套件試跑（`node scripts/test-lock.mjs -- npm test`），cut 逐檔列出紅的測試，標明是上表讀者還是新發現的；禁止欄的檔紅了是寫法問題。
- 新的 SOP、lane-protocol、config.md 文字寫進 cut 的 Copy / Strings。`content/**` 與 `docs/lane-protocol.md` 隨套件發給每個 adopter：不得引用只在本 repo 存在的路徑或裸票號。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e468`）；每一跳都在信箱回報進度。
- 禁止 `git commit --amend`（憲法 §6）；收工前 grep 證據檔有沒有絕對路徑。

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| 共用關視窗 routine、`--close-finished` 改用它、關不掉不記 closed（E468 S1–S5） | e468（E468） | ✓（第 1 波） |
| 真機關掉有 watch 的 lane 視窗（E468 S6，`device-or-person`） | e468 跑到 PASS；人類親眼驗收 | 第 1 波；停在 `awaiting manual verification`，人驗收後才合併 |
| 新寫法 slash 指令 fallback、啟動 routine 收 prompt 名（E477 S1–S4） | e468（E477） | ✓（第 1 波） |
| served prompt 與 render 指向 agc 實際安裝路徑、goldens 無本機路徑（E469 S1–S5，含 E470） | e469（E469） | ✓（第 1 波） |
| lane 自己的票檔四個部分為隱含 bookkeeping（E471 S1–S6） | e469（E471） | ✓（第 1 波） |
| 剛 init 的 repo 第一次讀取後保持乾淨（E475 S1–S2） | e475（E475） | ✓（第 1 波） |
| 調節器用共用 routine 關 integrator 視窗、關不掉停止輪替、S9 重跑通過（E466 S10–S12、S9；含 E467） | e466（E466） | 第 2 波 |
| PR 無法 auto-merge 的 repo、關視窗先於 finish、integrator 問題送達人類、從 `origin/main` 讀清單（E472、E473、E474、E476） | e472 | 第 3 波 |
| 每波合併後 `npm run build` 無多餘 `dist/` 差異、`npm audit --audit-level=high` exit 0、`agc check` exit 0、全套 CI 綠 | 整合者（5b） | ✓ |
| 每張票 done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| 本清單結案時寫 `## 接手步驟`，狀態行以「已結案」開頭 | 整合者（6） | 第 3 波 |

## 整合後（整合者自己的 commit／接線）
- 每波 merge 後 `node scripts/merge-invariants.mjs`；`npm run build` 確認 `dist/` 只有該 lane 擁有的輸出；改了 `.ts` 就重啟 primary 的 MCP server。
- 第 1 波記帳 commit：`specs/fanout-conductor.md` 以 e466 移交本清單結案；補齊 e472 的禁止欄。
- 第 1 波 PR 合併、本機 `main` pull 之後：*Mid-wave base fix* 把 `origin/main` 合進 e466，再手動開第 2 波（見所有權重劃）。第 2 波合併後重跑啟動器開第 3 波。
- 沒有接線票。不發版。

## 合併順序
1. 第 1 波：`integ/conductor-s9` 自當時的 `main` 開 ← `--no-ff` e469（共用生成物的 lane 先）→ e468 → e475，每次之後 merge-invariants → build、audit、`check:bookkeeping`、記帳 commit → 逐條 `finish`（`--shipped --base integ/conductor-s9`）→ push、CI、`gh pr create`、`gh pr merge --auto --merge` → merged 後 `git switch main`、`git -c pull.rebase=false pull --ff-only`、`git branch -d integ/conductor-s9`。e468 若停在 S6 人工驗收，照 5b-3 不合併、保留 worktree；e466（第 2 波）依賴它，第 2 波等它驗收合併後才開。
2. 第 2 波：e466 S9 驗收後，同上。
3. 第 3 波：e472，同上 → `fanout.mjs handoff --closing`、結案。

## Dispatch pins
- e468：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-11-30）。
- e469：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-11-30）。
- e475：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-11-30）。
- e466：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-11-30）。
- e472：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`（人類 2026-11-30）。

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-11-30 | 人類 | 波次表（第 1 波 E468、E477、E469、E471、E475；第 2 波 E466；第 3 波 E472、E473、E474、E476）、票檔與裁定 Q1–Q12（Q12：E469＋E471 同一 lane、E468 移除 `docs/config.md`） | `docs/discussions/2026-11-30-conductor-s9-findings.md`（*Approval* 兩列），commit `ab2e994` |
| 2026-11-30 | 整合者 | Stage 1：五條 lane、三個波次——第 1 波 e468（E468、E477）、e469（E469、E471）、e475（E475）；第 2 波 e466（移入本清單，沿用現有 branch／worktree）；第 3 波 e472 一條 lane 四張票（共用生成物與 `content/skill-integrator.md`、`tools/conductor.ts` 重疊）。grep 核對讀者測試：`test/e443b-window`、`test/e343`、`test/e177a-check-cli`、`test/e178b` 列禁止、寫法可避開 | 本檔 |
| 2026-11-30 | 人類 | 核准本清單：五條 lane、三個波次（第 1 波 e468（E468、E477）、e469（E469、E471）、e475（E475）；第 2 波 e466；第 3 波 e472（E472、E473、E474、E476））；e466 移入本清單、`specs/fanout-conductor.md` 以移交結案；第 3 波四張票同一條 lane；五條 lane `approval` 留空走 manifest tier；pins 全 opus；第 1 波立即以 lane launcher 開，撞到週上限是預期的——人類順便驗 E465 的週上限暫停與 `--wake-weekly` 叫醒（更正同日先前「等 weekly 重置後再開」的說法）。當時 `fanout.mjs waves` 因討論紀錄波次表 depends on 欄含備註判格式錯，由人類在本 session 核准 | 整合者 session |
| 2026-11-30 | 人類 | 波次表 depends on 欄改為只寫票號（同 lane 的說明移出該欄），裁定不變 | `docs/discussions/2026-11-30-conductor-s9-findings.md`，PR #221 merge `7add3d9` |
| 2026-11-30 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（10 張票），核准的 7 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`fanout.mjs waves` exit 0，在 `7add3d9` 之上） | 本檔 |
| 2026-11-30 | 整合者 | e475 cut 預審 `close`（to-lane#1）：spec @ `66a455f8`，`check --cut` exit 0（2 token、0 越界）。接受 S1 解讀：單是 `tw_get_state` 不會寫檔，票的 Context 點名的三個檔是第一次讀 task 帳本（`tw_detect_drift`／`tw_get_next_task`）時寫出的，所以 S1 測整套 Pre-Flight 讀取並同時斷言只跑 `tw_get_state` 的情形；票面情境行不改。S1、S2 都有 task（T-E475-01 qa、T-E475-02 sr） | e475 信箱 to-integrator#1、to-lane#1 |
| 2026-11-30 | 整合者 | e468 批次停票（cut 階段，無 spec／task）：回報 to-integrator#1 核對通過並 `close`（to-lane#1），`feat/e468-close-window` @ `f7693ad7`、工作樹乾淨。原因：E468 S3–S5 與 `test/e465-window.test.mjs` 用的 `test/fixtures/e443b/harness.mjs` 假視窗（`/exit` 後視窗不消失、沒有 close）衝突；E477 S1、S3 與 `test/e443b-window.test.mjs` A2-17 衝突；三檔都不在 allowed paths。整合者規劃時 grep 漏判。接受兩張票的 `## Open question` 為機械性越界（批次停票規則要求寫，過渡規則漏列） | e468 信箱 to-integrator#1、to-lane#1 |
| 2026-11-30 | 整合者 | e469 的 E469 批次停票（cut 已寫，T-E469-01..03）：回報 to-integrator#1 核對通過並 `close`（to-lane#1），`feat/e469-install-path` @ `efebb701`、工作樹乾淨。原因：S3 讓 `test/e235b-relative-worktree.test.mjs` 的 R3 AC2 golden 變紅，該檔不在 allowed paths。接受票的 `## Open question` 為機械性越界。E471 不依賴 E469，在同一 lane 以獨立 feature 繼續 | e469 信箱 to-integrator#1、to-lane#1 |
| 2026-11-30 | 整合者 | e475 收工回報（to-integrator#2）核對通過並 `close`（to-lane#2）：`feat/e475-init-clean` @ `8c2f8d0`（4 commit），工作樹乾淨；`fanout check --base main` 12 檔、唯一越界為 `docs/tickets/E475.md` 的 `status:` 行（過渡規則接受）；證據 `review_reports/review_T-E475-01.md` APPROVED（covers T-E475-01..02）；無 pending-tickets；lane 層 CI run 46290081408 綠。裁判 optional 三項（非 git 資料夾的 local 模式也寫三檔版面，發版時加 CHANGELOG 一行；測試檔兩處註解超長；receipt 雜湊沒有測試斷言）列在結案報告，不開票 | e475 信箱 to-integrator#2、to-lane#2 |
| 2026-11-30 | 人類 | 裁定 Q13–Q15：E468 allowed paths 加 `test/fixtures/e443b/harness.mjs`；E477 加 `test/e443b-window.test.mjs` 與同一個 harness；E469 加 `test/e235b-relative-worktree.test.mjs`。照此更新 e468、e469 擁有欄，把 `main` 合進兩條 lane，再叫醒停住的票 | `docs/discussions/2026-11-30-conductor-s9-findings.md`，PR #223 merge `bf33ee1`；整合者 session |
| 2026-11-30 | 整合者 | 依 Q13–Q15 改 e468、e469 擁有欄與禁止欄；過渡規則補列 `## Open question` | 本檔 |
