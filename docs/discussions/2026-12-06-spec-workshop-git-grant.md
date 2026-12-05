# 2026-12-06 — spec-workshop 自己開分支、開 PR、設自動合併

狀態：已核准（2026-12-06）。

## 問題

spec-workshop 的 SOP 要它在核准列寫入後，依 repo 規則 commit 紀錄與票檔，`main` 受保護時開分支走 PR（`content/skill-spec-workshop.md:34`）。憲法 §6 只把 `git switch -c`、`gh pr create` 等授權給整合者與兩個命名空間——`release-engineer` 限 `release/*`、coordinator 限 `docs/*`（`content/const-15-core-tail.md:15`）；spec-workshop 只能用基本清單。2026-12-06 討論 E515 時，spec-workshop 因此停在核准後，等人類另外授權才開分支與 PR #272。

先例：紀錄的分支都在 `docs/*` 下，例如 `docs/2026-12-05-merged-waves`（PR #268）。

會動到的既有測試與生成物：`test/e178a-integrator-role.test.mjs:257`（整句比對）、`test/e492-stage6-any-host.test.mjs:191`（該句與改動前逐字相同）、`test/e297-main-protected-sop.test.mjs:105-106`（子字串）、11 份 `test/fixtures/compose-golden/*`、`test/context-budget.test.mjs`；SOP 那一行另被 `test/e428-tracker-mirror.test.mjs:144`、`test/e445-spec-workshop-questioning.test.mjs:63`、`test/e462-stale-comments-wording.test.mjs:185` 讀取。goldens 與 `test/context-budget.test.mjs` 在 `specs/fanout-merged-waves.md` 第 3 波由 E499 擁有（`specs/fanout-merged-waves.md:38`）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-06 | Q1 命名空間 | spec-workshop 與 coordinator 共用 `docs/*`，可用指令與現有兩個命名空間相同：`git switch -c`、`git switch main`、`git branch -d`（只刪自己已合併的分支）、`gh pr create`、`gh pr merge --auto --merge`，只在 SOP 說要用時才用 | — |
| R2 | 2026-12-06 | Q2 合併時機 | 核准列寫入後，spec-workshop 不再另問人類，直接開分支、commit、push、`gh pr create`、`gh pr merge --auto --merge`，再切回 `main`；人類在本 session 的核准就是同意。`git branch -d` 留到下一次執行時刪已合併的分支 | — |
| R3 | 2026-12-06 | Q3 Azure 主機 | 只開放 `gh`，不比照整合者加 `az repos pr create` 與自動完成；非 GitHub 主機由 spec-workshop commit、push 後請人類開 PR | — |
| R4 | 2026-12-06 | Q4 排程 | 票號 E516、P2；現在就以 `/teamwork` 在 `main` 上單獨跑，可與第 2 波並行，排在第 3 波 E499 之前合併 | — |
| R5 | 2026-12-06 | Q5 排程（重開） | E516 先做完並合進 `main`，第 2 波等它合併後才開；票號 E516、P2 不變。重開原因：E505 擁有 `test/e428-tracker-mirror.test.mjs` 與 `test/e492-stage6-any-host.test.mjs`（`specs/fanout-merged-waves.md:36`），E516 也要重釘這兩個檔，並行會衝突 | R4 |
| R6 | 2026-12-06 | 審票第 1 輪挑戰 1：R2 的前提 | spec-workshop 只從以 `git -c pull.rebase=false pull --ff-only` 更新過的 `main` 開分支，在其他分支上就問人類；人類裁定這是 R2 的前提，不改 R2 | — |

## 審票

| date | mode | challenges | how closed |
|---|---|---|---|
| 2026-12-06 | ticket-reviewer 子代理，第 1 輪 | 2 阻擋、6 建議 | 挑戰 1（新分支起點未定）：人類裁定為 R2 的前提（R6），改 Copy；挑戰 2（S5 上限算法與實測不符）：改為重新量測、零空間；建議 A1–A6 照改 |
| 2026-12-06 | ticket-reviewer 子代理，第 2 輪 | 0 阻擋、2 建議 | 回覆 close；A7（「之後再 pull」措辭）照改，A8 即本紀錄 |

## 票

- `docs/tickets/E516.md` — spec-workshop 在核准後自己開 `docs/*` 分支、開 PR、設自動合併（S1–S5 自動測試）。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E516 | — |

R1–R5 人類全數照建議作答，R6 同意建議寫法；人類於 2026-12-06 確認這些裁定是自己的決定。

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-06 | human | 票 E516（S1–S5）、裁定 R1–R6、波次表（E516 一列） | 本紀錄；`docs/tickets/E516.md` |
