# Fan-out: E751（js-yaml 4.3.3，關閉 high 公告 GHSA-2xrw-5p2q-h55j）
base: 90dd3b90    integration branch: integ/e751
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2027-01-01。第 1 波（E751）經 `integ/e751` 合進 `main`，票是 `done`，尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2027-01-01-js-yaml-advisory.md」，2027-01-01）。票面以 `docs/tickets/E751.md` 與該討論紀錄的 B1–B3、Q1、*Settled while cutting* 1–6 為準、不重開。一波一個 PR 合進 `main`。發版（v6.6.0）與 PR #554（E738–E748）不在本清單。

## 派工前核對（整合者，2027-01-01）

- `main` = `origin/main` = `d1a5f7ff`（PR #561）。`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不 commit）；`git worktree list` 只有 primary；開著的 PR 只有草稿 #554。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.5.0`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task，和前一份清單記的相同，與本票無關，不 sync。無人值守模式的四個條件都成立（`unattendedAfterMinutes` = `30`、`prAutoMerge` = `true`、`waveDoneAt` 是預設的 `merged`、由調節器執行）。
- 已結案清單 `specs/fanout-e750.md` 與本清單同一 commit 刪除；`conductor.mjs list` 顯示它沒有未答的問題，只有不擋流程的待決事項，內容仍在 git 歷史裡。
- 票檔：`status` 是 `not started`、`needs device or person` 是 `no`、`source` 空白（不寫 tracker）、沒有 `design`；`check-tickets` 4 個情境 0 問題。三個允許路徑都是既有檔案。
- `d1a5f7ff` 上 build 無差異，`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check:dist` 都 exit 0。`npm audit --audit-level=high` exit 1，high 只有 js-yaml 一項；`docs/dependency-advisories.md` 的 js-yaml 條目已有 Q1 的暫時決定。
- 票的四個指令情境在 `d1a5f7ff` 上各跑一次都不過（還沒做）：S1、S2、S4 exit 1，S3 的行程因記憶體用盡而中止。

### 讀者測試

- 依據是討論紀錄的 *Trial*：裝上 4.3.3 跑過全套，0 失敗，`dist/` 沒有差異。整合者沒有重跑全套。
- 整合者另外搜尋讀這三個檔的測試：讀 `package.json` 的測試沒有一個比對 js-yaml 的版本（`test/dependency-overrides.test.mjs` 只看 `overrides`）；沒有測試讀本 repo 的 `package-lock.json` 或 `docs/dependency-advisories.md` 的內容，提到這兩個檔名的測試用的是自己造的 fixture。
- `docs/agent-map.md` 用行號引用 `package.json` 第 13–26 行；本票原地改第 44 行，不會移動引用。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e751 | E751 | feat/e751-js-yaml-4-3-3 | ../agent-governance-mcp-lanes/e751 | `package.json`、`package-lock.json`、`docs/dependency-advisories.md`、`specs/e751-*.md`、`.current/e751/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`CONTRIBUTING.md`、`content/**`、`tools/**`、`prompts/**`、`dist/**`、`scripts/**`、`bin/**`、`.github/**`、`.claude/**`、`test/**`、`templates/**` | 做：js-yaml 的下限與鎖定版本升到 4.3.3；公告紀錄的 js-yaml 條目與版本表照票面改，移除暫時決定。不做：js-yaml 5.x、其他套件的 moderate 與 low 公告、任何程式或測試的改動。 | 無 | 1 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有動到補充規則 §2 的共享生成物，本波沒有別條 lane。
- lane 自己的票檔是隱含 bookkeeping。

### 交給 lane 的 PM（只寫這張票特有的事）

- **沒有新測試，沒有預期紅燈**（*Settled while cutting* 3）：四個情境都是指令。qa-engineer 記錄不寫新測試的理由。
- **升級之前的 build gate**：`npm audit --audit-level=high` 會紅，只有 js-yaml 一項。這一項由 `docs/dependency-advisories.md` 的 *Temporary decision* 接受（Q1），引用它就繼續，不要停票。升級進來之後，同一個指令要 exit 0；出現別的 high 或 critical 就照憲法 §6 停下。
- **先移除連結再安裝**：lane 的 `node_modules` 是指向 primary 的 symlink。先 `rm node_modules`（只刪連結），再 `npm ci`；順序反了會動到 primary 的安裝。
- **S1 看的是 commit 過的檔案**：sr-engineer 先 commit 再驗 S1。S1、S2 需要網路。
- **approval 留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 核准，`pending_notes` 行是 `cut-approved: manifest-tier (specs/fanout-e751.md, Decisions 2027-01-01)`。cut 的信件 `type: proposal`，`re:` 含 `cut` 與票號（例如 `re: cut E751`）。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| B1：`package.json` 的下限與用 npm 10 寫的鎖定檔（S1）、audit 不再報 js-yaml（S2）、公告的文件不再讓行程結束（S3） | e751 | ✓ |
| B2：公告紀錄的條目、觸發條件與版本表（S4） | e751 | ✓ |
| Q1：暫時決定進 `main` | 已成立（PR #561） | ✓ |
| Q1：升級合併時移除暫時決定（S4） | e751 | ✓ |
| B3：由 v6.6.0 發出 | 不是本票的完成條件；發版 gate 開始前由人確認 E751 已合併 | — |
| 合併後 build 無差異、audit exit 0、各項 `check:*`、票的指令情境 exit 0、CI 綠 | 整合者（5b） | ✓ |
| 合併後 primary 跑 `npm ci` | 整合者（6） | ✓ |
| 合併後重啟 primary 的 MCP server | 人類（列在接手步驟） | — |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓ |
| `## 接手步驟`；結案的狀態行以「已結案」開頭 | 整合者（6） | ✓ |

## 整合後（整合者自己的 commit／接線）

- merge 後 `node scripts/merge-invariants.mjs`，在 primary 跑 `npm ci`，再 build 確認無差異，然後驗四個情境。
- 沒有拆出的接線票。

## 合併順序

1. `integ/e751` 自當時的 `main` 開 ← `--no-ff` e751 → 檢查、記帳 commit → `finish --shipped --base integ/e751` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。

## Dispatch pins

- e751：`pm=sonnet`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 90dd3b9
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e751 @ b1d2a30）
- lane-status：primary（main ← integ/e751 @ b1d2a30）release-cd-v6.5.0／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E751 由一條 lane 做完，經 `integ/e751` 合併，沒有新發現要開票。lane merge `e3d3472e`；lane CI run 53019451185 綠，整合層的 CI 是這個 branch 的 HEAD 與它的 pull request 的必要檢查。
- lane 紀錄在 `.current/history/2026-12/e751/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。
- 審查第 1 輪通過，沒有 recommended 或 optional 意見。code-reviewer 自述看到了 sr-engineer 的 `pending_notes`（它的 SOP 要求不讀），檢查都由它自己重跑。
- `docs/dependency-advisories.md` 的暫時決定（Q1）已隨本票移除，`npm audit --audit-level=high` exit 0。
- primary 已跑過 `npm ci`，裝的是 js-yaml 4.3.3。
### 待人類決定
- 重啟 primary 的 MCP server：執行中的 server 載入的還是 js-yaml 4.3.2，要重啟才會用 4.3.3。
- 什麼時候發 v6.6.0：E735、E736、E737、E749、E750、E751 都是 `done`、還沒發版，沒有待人工驗收的票。發版 gate 開始前由人確認 E751 已合進 `main`（發版腳本只比對公告 id）。
- 用聊天程式試一次由票號開始執行（E750 討論紀錄的 Q8）：由人類試。
- PR #554（E738–E748）先放著；再談它時要先更新。整合者的建議：談定後由 spec-workshop 處理。
- 要不要在真的 tmux 視窗上試一次 `reply`：要另外開票。先前討論紀錄的建議是，把聊天程式那一側搬到 tmux 之前先試。
- 前面的清單留下的題目還在：`docs/config.md` 的 `launchOptions` 表沒寫 `reply` 開的調節器；`list` 可能漏列一題未答的問題；發版 dry run 要不要改用只能讀的 token。整合者的建議：前兩則由下一張改到這些檔的票順手帶上。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2027-01-01 | 人類 | 核准票檔 E751、波次表（一波一張）、裁決 B1–B3 與 Q1，以及 `docs/dependency-advisories.md` 的暫時決定 | `docs/discussions/2027-01-01-js-yaml-advisory.md`（`## Approval`，spec-workshop 核准），commit `01b7eeed` |
| 2027-01-01 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 沿用前一份清單，`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e750.md` | 本整合者 session |
| 2027-01-01 | 整合者 | 派工第 1 波：清單經 PR #562 合進 `main`（merge `90dd3b90`），`base:` 改為該 sha；前一個 `main`（`d1a5f7ff`）的 CI run 53014860561 綠；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在，完成定義每列有票，信箱建好、監看 baseline 0）；用 `lane-launch.mjs` 啟動，一條 lane 一張票 | 本整合者 session |
| 2027-01-01 | 整合者 | cut 預審：E751（T-E751-01，S1–S4，lane commit `fa9ac41a`）第一次就 `close`；`check --cut` 0 out of bounds；沒有追加情境，不需要更新基準；不走 architect | e751 to-integrator#1 |
| 2027-01-01 | 整合者 | lane 驗證：e751 @ `a7db6bbc`，CI run 53019451185 綠，`fanout check` 13 檔 0 out of bounds，1 個 task 的 PASS 證據相符（第 1 輪通過，全套 5615 全過），票檔只改了 `status`；沒有新發現，沒有 recommended 或 optional 意見。code-reviewer 自述看到了 sr-engineer 的 `pending_notes`（它的 SOP 要求不讀），檢查都由它自己重跑 | e751 to-integrator#2 |
| 2027-01-01 | 整合者 | 合併第 1 波：e751 `e3d3472e`，沒有衝突，merge-invariants PASS；在 primary 跑過 `npm ci`（js-yaml 4.3.3）；合併後 build 無差異，`npm audit --audit-level=high`、`check:dist`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check:md-tables`、`check-tickets`、`agc check` exit 0，四個指令情境 exit 0；合併前沒有新的人類回答，`cap` 0／10 | 本整合者 session |
| 2027-01-01 | 整合者 | 收尾第 1 波並結案：e751 `finish --shipped`，視窗、worktree、branch、信箱都已移除，沒有配號；roll-up：1 task，hop 4，審查退回 0 次，都在上限內；沒有代理裁決，沒有把任何 pull request 當成人類的回答，`cap` 0／10 | 本整合者 session |
