# Fan-out: E727–E728（執行的視窗除了 iTerm2，也能開在 tmux，macOS 與 Linux 都可以）
base: d59b2b77    integration branch: integ/e727-e728
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-28。兩個波次（E727、E728）都經 `integ/e727-e728` 合進 `main`，兩張票都 `done`，E728 的 S16 由人類驗收；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-27-tmux-window-driver.md」，2026-12-28）。票面以 `docs/tickets/E727.md`、`docs/tickets/E728.md` 與該討論紀錄的 B1–B2、Q2–Q9、*Settled while cutting* 1–27 為準、不重開。一波一個 PR 合進 `main`。發版不在本清單。

## 派工前核對（整合者，2026-12-28）

- `main` = `origin/main` = `a4c91b16`（PR #530），該 sha 的 CI run 52138390639 綠；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有開著的 PR。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.3.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，人類已裁決忽略，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行），E728 的 S16 要靠這個模式才能先合併再驗收（*Settled while cutting* 25）。
- 已結案清單 `specs/fanout-e730.md` 與本清單同一 commit 刪除；它的待人類決定項目帶進本清單的收尾回報，其中「E727、E728 什麼時候開跑」已由人類用調節器開跑這份紀錄回答。
- 票檔：兩張的 `status` 都是 `not started`；`needs device or person` E727 是 `no`、E728 是 `yes`（S16）；`check-tickets` 2 檔 37 個情境 0 問題。允許路徑對不到已追蹤檔案的，只有 E727 要新建的 `tools/window-tmux.ts`（與它的 `dist/` 輸出）、`test/e727-*.test.mjs`、`test/fixtures/e727/**`，以及 E728 的 `test/e728-*.test.mjs`。
- 票的行號以 `0fc05166` 為準；到 `a4c91b16` 沒有動到 `tools/`、`dist/`、`content/`、`.github/`、`README.md`、`docs/config.md`、`docs/bridge-contract.md`、`docs/architecture.md`、`CONTRIBUTING.md`；`docs/agent-map.md` 只多 6 行裁決索引。
- 這台機器裝了 tmux 3.8a，本機的測試開得起來；推 branch 的 token 有 `workflow` 權限，E727 改 workflow 檔推得上去。
- `a4c91b16` 上 build 無差異，`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables` 都 exit 0。

### 讀者測試

- 依據是討論紀錄 *Trial* 的「What the change moves in the suite」：整個改動的原型套在 `main` 的複本上跑過全套，因改動而紅的測試檔都在兩張票的允許路徑內。整合者沒有重跑全套。
- 整合者在 `a4c91b16` 上另外搜尋：提到 iTerm2 或視窗 driver、但不在 E728 允許路徑內的測試檔有 `test/e468-close-window.test.mjs`、`test/e507-iterm-timeout.test.mjs`、`test/e515-handover.test.mjs`、`test/e723-conductor-events.test.mjs`、`test/e726-conductor-start.test.mjs`，原型那次都沒有紅。`content/server-introduction.md` 只有 `prompts/build.ts` 送出，compose golden 與 `test/context-budget.test.mjs` 沒有它。
- 票的指令情境在 `a4c91b16` 上各跑一次：E727 S14–S16、E728 S11、S13–S15 都是 exit 1（還沒做）；E728 S17 是 exit 0（改動前後都要成立）。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e727 | E727 | feat/e727-tmux-driver | ../agent-governance-mcp-lanes/e727 | `tools/window-tmux.ts`、`dist/tools/window-tmux.*`、`test/e727-*.test.mjs`、`test/fixtures/e727/**`、`test/e427-ci-wiring.test.mjs`、`test/e405-release-workflow.test.mjs`、`.github/workflows/ci.yml`、`.github/workflows/release.yml`、`docs/architecture.md`、`CONTRIBUTING.md`、`specs/e727-*.md`、`.current/e727/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、`bin/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E727——在新檔 `tools/window-tmux.ts` 用 tmux 實作 `WindowDriver` 的五個動作，測試開真的 tmux session，兩個 workflow 安裝 tmux（情境以 `docs/tickets/E727.md` 為準）。不做：`tools/lane-launch.ts`、`tools/conductor.ts`、選用哪一種視窗（E728）、真的 Linux 執行。 | 無 | 1 |  |
| e728 | E728 | feat/e728-window-choice | ../agent-governance-mcp-lanes/e728 | `tools/lane-launch.ts`、`tools/conductor.ts`、`tools/window-tmux.ts`、`dist/tools/lane-launch.*`、`dist/tools/conductor.*`、`dist/tools/window-tmux.*`、`content/server-introduction.md`、`README.md`、`docs/config.md`、`docs/bridge-contract.md`、`docs/agent-map.md`、`docs/tickets/E714.md`、`test/e728-*.test.mjs`、`test/fixtures/e443b/harness.mjs`、`test/fixtures/e466/harness.mjs`、`test/e443b-window.test.mjs`、`test/e443b-scheduling.test.mjs`、`test/e466-rotation.test.mjs`、`test/e493-launcher-precheck.test.mjs`、`test/e550-relaunch-after-sendback.test.mjs`、`test/e552-resume-ruled-ticket.test.mjs`、`test/e577-launcher-request-queue.test.mjs`、`test/e704-conductor-precheck.test.mjs`、`test/e714-served-rules.test.mjs`、`specs/e728-*.md`、`.current/e728/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`CLAUDE.md`、`CONTRIBUTING.md`、其他 `content/**`、其他 `tools/**`、`scripts/**`、其他 `dist/**`、`bin/**`、`.claude/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E728——lane 啟動器與調節器依機器或 clone 的 `agc.windowDriver` 選 iTerm2 或 tmux，拒絕的理由與修法、Linux 的設定檔路徑、文件（情境以 `docs/tickets/E728.md` 為準）。`docs/agent-map.md` 與 `content/server-introduction.md` 第 2 波歸本 lane。S16 由人類在合併之後驗收，不用模擬代替。不做：iTerm2 driver 的程式、真的 Linux 執行、雲端機器的設定。 | e727 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：兩張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping；lane 自己的票檔是隱含 bookkeeping。
- `tools/window-tmux.ts` 與它的 `dist/` 輸出由 e727 與 e728 先後擁有，兩條在不同的波次。
- 補充規則 §2 的共享生成物：第 1 波沒有 lane 動到；第 2 波只有 e728 動 `content/server-introduction.md` 與 `docs/agent-map.md`。兩條 lane 都沒有動到架構地圖的生成來源，`npm run agent-map` 不得改出差異。
- `docs/tickets/E714.md` 是別的票的票檔，由 E728 的允許路徑點名：e728 只改 S17 的 `Verification:` 那一行。

### 交給 lane 的 PM（只寫這批票特有的事）

- **e727**：`tools/window-tmux.ts` 從 `tools/lane-launch.ts` 只能用型別 `WindowDriver`（`import type`），執行時兩個檔不得互相需要。S17、S18 的兩份固定清單在 workflow 還沒加步驟之前是紅的，列進預期紅燈。測試的 socket 路徑要短，tmux 的程式一律走測試自己的 socket，不碰 `agc` 這個 socket。driver 還沒有測試過 tmux 3.8a 以外的版本，第一次就是整合者推 branch 之後的 CI（Ubuntu）：測試不要依賴 3.8a 才有的行為。
- **e728**：票的 *Existing tests* 最後一段是 cut 的骨架：測試的替身先同時留新舊成員，build 完成之後再由 qa-engineer 的 task 拿掉舊成員；那一次退回算進 `sr_return` 上限。`docs/agent-map.md` 的引用行號放在最後一個 build task，S17 在 commit 之後跑。
- **e728 可用的介面（E727 已合併）**：`tools/window-tmux.ts` 匯出 `createTmuxDriver(options?: { socketName?, socketPath?, env?, run? }): WindowDriver`、`runTmux: TmuxRunner = (args, { env, timeout }) => string`、`TMUX_TIMEOUT_MS`、`TMUX_SOCKET_NAME`（`agc`）；目前沒有呼叫點。那個檔只用 `import type` 拿 `tools/lane-launch.ts` 的型別，E727 的 S30 測試守著這一點。
- **e728 的 S16**：照常跑到 PASS，票停在 `stopped — awaiting manual verification`。這個檢查依裁決 Q8 是人類的，不提模擬。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e727-e728.md, Decisions 2026-12-27)`。cut 的信件 `type: proposal`，`re:` 含 `cut`（例如 `re: cut e727`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E727.md` 的 S1–S20（Q6、Q7、Q9） | e727 | ✓（第 1 波） |
| CI 與發版 workflow 裝了 tmux，全套在 Ubuntu 上是綠的（Q7） | e727 | ✓（第 1 波） |
| `docs/tickets/E728.md` 的 S1–S15、S17（Q5、Q6、Q9） | e728 | ✓（第 2 波） |
| `docs/tickets/E728.md` 的 S16：真的用 tmux 跑完一次（Q8） | e728；人類在第 2 波合併之後驗收 | ✓（人類 2026-12-28 驗收） |
| 合併後 build 無差異、audit、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | 每一波 |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | 每一波 |
| `## 接手步驟`；S16 驗收過之後才結案，狀態行以「已結案」開頭 | 整合者（6） | 每一波 |

B1、B2、Q2、Q4 不需要情境（範圍、第二個 repo、留給之後的討論、紀錄的順序）；Q3 已在討論時做完。

## 整合後（整合者自己的 commit／接線）

- 每次 merge 後 `node scripts/merge-invariants.mjs`；全部合併後 build 與 `npm run agent-map` 確認無差異。
- 沒有拆出的接線票。E728 合併之後、人類驗收 S16 之前，清單不結案。

## 合併順序

1. 第 1 波：`integ/e727-e728` 自當時的 `main` 開 ← `--no-ff` e727 → 檢查、記帳 commit → `finish e727 --shipped --base integ/e727-e728` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。
2. 第 2 波（e728）由調節器開的新整合者照 `接手` 執行，lane 自第 1 波合併後的 `main` 開，收尾步驟相同；E728 停在等人工驗收時一樣合併，清單留著不結案。

## Dispatch pins

- e727、e728：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ d028b68
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e727-e728 @ 8847146）
- lane-status：primary（main ← integ/e727-e728 @ 8847146）release-cd-v6.3.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 2 波：E728 一條 lane 經 `integ/e727-e728` 合併，票停在 `stopped — awaiting manual verification`，只剩 S16；沒有新發現要開票。lane merge `2078c506`；lane CI run 52159043522、整合層 CI run 52159798255 都綠。
- lane 紀錄在 `.current/history/2026-12/e728/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查：第 1 輪就通過，全套 5517/5517，hop 6，`sr_return` 用 1 次（計畫內，移除測試替身的舊成員）。追加情境 2 個（S18、S19，pm）。
- 做的角色自己決定的 4 件事在票檔 *Decisions made during the work*：啟動器依清單所在的 clone 選 driver；選定之後同一次執行不再換，拒絕不記住；調節器一律讀 primary checkout 的開關；`tmux -V` 的時限是 30 秒，逾時算沒裝。
- code-reviewer 的 optional 意見（不開票）：開關值含換行或控制字元時，拒絕訊息會變成多行；`itermInstalled` 的 `home` 參數已經沒有人傳；沒有測試區分調節器在 primary 或在目前目錄讀開關，只有 git 的 per-worktree config 才有差別。
- `docs/tickets/E714.md` 的 S17 只改了 `Verification:` 那一行（E728 限定），它的 Given／When／Then 仍寫舊的句子。
- issue #509 的數字（pm 用 `sonnet`，票沒有現成 patch）：cut 第一次預審就 `close`；pm 用 1.3 百萬 cache-read token，佔 lane 20.0 百萬的 7%。
- 第 1 波：E727 的結果在 Decisions 表與 `.current/history/2026-12/e727/`（lane merge `ae78a264`，PR #532）。在 tmux 3.2a（Ubuntu 22.04 的版本）上，沒有人附掛的視窗開成 80 乘 23，E727 的 S1、S29 測試在那上面會紅；CI 用 `ubuntu-latest`，不受影響。它的 recommended／optional 意見四則，不開票。
### 待人類決定
- E728 的 S16（裁決 Q8）：在第二個用 agc 的 repo 的 clone 跑 `git config agc.windowDriver tmux`，再用 `agc conductor start --record <record>` 把一份核准的紀錄跑到底，用 `tmux -L agc ls` 看視窗。通過就在調節器視窗說 E728 驗收通過；有問題就說哪裡不對。驗收之前清單不結案。
- 什麼時候發版：E727、E728、E729、E730 還沒發版；整合者建議等 S16 通過之後再一起發。
- 前幾份清單帶過來、還沒有答案的：E730 討論紀錄 *Seen on the way* 的九點與 E729 的六點要不要開票（九點之一是 agc 要不要授權 `git rm`）；issue #511 的第一格要不要勾掉；要不要在本 repo 打開 `conductorEvents`；要不要先人工試一次 `conductor.mjs start`（S16 會用到它）；issue #509 要不要結案或調整 pm 的模型。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-27 | 人類 | 核准票檔 E727、E728、波次表（第 1 波 E727，沒有相依；第 2 波 E728，相依 E727）、裁決 Q2–Q9 與 *Settled while cutting* 的 27 點 | `docs/discussions/2026-12-27-tmux-window-driver.md`（`## Approval`，spec-workshop 核准），commit `22845ba0` |
| 2026-12-28 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；核准時說的「開跑等人類」由人類用調節器開跑這份紀錄解除；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e730.md` | 本整合者 session |
| 2026-12-28 | 整合者 | 派工第 1 波：清單經 PR #531 合進 `main`（merge `d59b2b77`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane | 本整合者 session |
| 2026-12-28 | 整合者 | cut 預審：e727（T-E727-01..06，S1–S25，lane commit `9d696782`）第一次就 `close`；`check --cut` 0 out of bounds；追加情境五個 S21–S25（每次呼叫的 socket、旗標、時限與十個變數；沒有 `SHELL` 時的 shell；其他失敗一律是錯誤；`contents` 只含可見畫面；每個新 server 都有 Ctrl+Z 綁定），都是票的 Context 已定、原情境沒有驗的行為；不需要更新基準；略過 architect | e727 to-integrator#1 |
| 2026-12-28 | 整合者 | e727 的 `Install tmux` 步驟讓 `docs/agent-map.md` 三處引用 `.github/workflows/ci.yml` 的行號往後移 3 行；地圖不在 E727 的允許路徑內，內容也不變，所以由整合者 merge e727 之後在 `integ/e727-e728` 上改這三個行號，同一個 PR 進 `main`；票不停、範圍不變 | e727 to-integrator#2 |
| 2026-12-28 | 整合者 | lane 驗證：e727 @ `1a78105e`，CI run 52149064229 綠（Ubuntu 上真的 tmux；先推的 `2e9c67f6` run 52144305743 也綠），`fanout check` 28 檔 0 out of bounds，T-E727-01..06 的 PASS 證據相符（第 1 輪因兩個已定的行為沒有測試退回，driver 沒有缺陷；第 2 輪通過，全套 5505/5505），票檔只動 lane 可以改的部分、追加 S21–S34，S14–S16 的指令、`check:no-comments`、`check:md-tables` exit 0，沒有新發現；兩則 recommended、兩則 optional 意見不開票，列在接手步驟 | e727 to-integrator#3 |
| 2026-12-28 | 整合者 | 合併第 1 波：e727 `ae78a264`，沒有衝突，merge-invariants PASS；架構地圖三處行號與 backlog 完成標記在 `0c71437b`；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`--cites` exit 0，S14–S16 的指令 exit 0；整合層 CI run 52149885393 綠；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-28 | 整合者 | 收尾第 1 波：e727 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：6 task／hop 7／退回 1 次，在上限內；移除已結案的 `specs/fanout-e730.md` 時用了憲法 §6 沒有列的 `git rm --cached`，結果與刪檔再 `git add` 相同，之後不再用；第 2 波（e728）由調節器開的新整合者接手，清單不結案 | 本整合者 session |
| 2026-12-28 | 整合者 | 派工第 2 波：`接手` 核對 exit 0（0 DIFF、3 MOVED），沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，指令情境 S11、S13–S15 改動前 exit 1、S17 exit 0，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動 e728，自 `main` @ `d028b68c` 開 | 本整合者 session |
| 2026-12-28 | 整合者 | cut 預審：e728（T-E728-01..10，S1–S19，lane commit `aa065193`）第一次就 `close`；`check --cut` 0 out of bounds；追加情境兩個 S18、S19（`tmux -V` 不是 exit 0 算沒裝；global 值有效、clone 自己的值優先、前後空白去掉），都是票的 Context 已定、原情境沒有驗的行為；不需要更新基準；略過 architect；T-E728-10 由 sr-engineer 退回一次給 qa-engineer，算進 `sr_return` | e728 to-integrator#1 |
| 2026-12-28 | 整合者 | lane 驗證：e728 @ `7b04c2d4`，CI run 52159043522 綠，`fanout check` 48 檔 0 out of bounds，T-E728-01..10 的 PASS 證據相符（第 1 輪就通過，全套 5517/5517），票檔只動 lane 可以改的部分，S11、S13–S15、S17 的指令 exit 0，沒有新發現；三則 optional 意見不開票，列在接手步驟；票停在 `stopped — awaiting manual verification`（S16，裁決 Q8 是人類的檢查，不模擬） | e728 to-integrator#2 |
| 2026-12-28 | 整合者 | 合併第 2 波：e728 `2078c506`，沒有衝突，merge-invariants PASS；只剩人類檢查的 lane 照無人值守模式先合併，票的狀態不變；合併後 build 與 `npm run agent-map` 無差異，audit、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:tickets`、`check:md-tables`、`--cites` exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2026-12-28 | 整合者 | 收尾第 2 波：整合層 CI run 52159798255 綠；e728 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：10 task／hop 6／退回 0 次，在上限內；沒有後續波次，清單留著等人類驗收 S16，不結案 | 本整合者 session |
| 2026-12-28 | 人類 | 驗收 E728：E728 驗收通過 | reply #1 |
| 2026-12-28 | 整合者 | 結案：接手核對 exit 0（0 DIFF、3 MOVED）；依 reply #1 把 E728 改成 `done`、backlog 改完成標記、清單結案；真實執行的證據只有人類的回覆，整合者沒有另外核對那次執行；沒有開 lane，沒有改程式；`cap` 0／10 | 本整合者 session |
