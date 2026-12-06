# Fan-out: S9 scratch trial (E9901, E9902; two waves)
base: d0783409    integration branch: integ/s9-scratch
target: s9-scratch
mailbox: ../agc-s9-lanes/_mailbox

**狀態：第 1 波派工中（e9901）；第 2 波（e9902）等第 1 波的 PR 合進 `s9-scratch` 後由下一個整合者開。**

範圍：討論紀錄 `docs/discussions/2026-12-06-s9-scratch.md`（裁定 R1–R3、波次表、*Approval* 一列，commit `6b07a10b`）與票檔 `docs/tickets/E9901.md`、`docs/tickets/E9902.md`。目標分支 `s9-scratch`，永不合進 `main`。本清單不發版。

## 派工前核對（整合者，2026-12-06）
- `s9-scratch` = `origin/s9-scratch` = `6b07a10b`；`git worktree list` 只有 primary；工作樹乾淨。conductor 狀態：`record` = 本討論紀錄、`target` = `s9-scratch`、第 1 波、`step` = `integrator-open`。
- primary handoff 停在 `release-cd-v5.0.0-r2`（v5.0.0 已發版）；drift 無偏差（舊 feature 的 evidence-backed 標記，照訊息不 sync）。
- `scratch-s9/` 與 `test/e990*` 在 base 上都不存在（新建）。
- 讀者測試：`test/release-staging.test.mjs` 的 Partition 測試以 `git ls-files` 列出每個 tracked 頂層目錄，斷言每個都分類在 `FEATURE_DIRS`／`NON_SOURCE_DIRS`；E9901 新增的 `scratch-s9/` 會讓它紅。修法只是清單多一筆（重定基準），e9901 範圍切線已寫明。第 2 波時 `scratch-s9/` 已分類，e9902 不受影響。

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 |
|---|---|---|---|---|---|---|---|---|
| e9901 | E9901 | feat/e9901-scratch-wave1 | ../agc-s9-lanes/e9901 | `scratch-s9/e9901.md`、`test/e9901-scratch.test.mjs` | `dist/**`、`content/**`、`tools/**`、`bin/**`、`scripts/**`、`package.json`、`docs/backlog.md`、`specs/fanout-*.md`、e9902 的檔案 | 做：E9901 S1。需要更新基準：`test/release-staging.test.mjs`（`scratch-s9/` 加進 `NON_SOURCE_DIRS` 一筆，Partition 測試才不紅）。不做：E9902、允許路徑與上列需要更新基準以外的任何檔案 | 無 | 1 |
| e9902 | E9902 | feat/e9902-scratch-wave2 | ../agc-s9-lanes/e9902 | `scratch-s9/e9902.md`、`test/e9902-scratch.test.mjs` | `dist/**`、`content/**`、`tools/**`、`bin/**`、`scripts/**`、`package.json`、`docs/backlog.md`、`specs/fanout-*.md`、e9901 的檔案 | 做：E9902 S1。不做：E9901、允許路徑外的任何檔案 | e9901 | 2 |

## 完成定義 → 票
| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `scratch-s9/e9901.md` 只有 `E9901 wave 1` 一行加換行，有測試 | E9901 | ✓ 第 1 波 |
| `scratch-s9/e9902.md` 只有 `E9902 wave 2` 一行加換行，有測試 | E9902 | ✓ 第 2 波 |

沒有空格。

## 合併順序
第 1 波 e9901 → `integ/s9-scratch` → PR 進 `s9-scratch`；合併後第 2 波 e9902 自當時的 `s9-scratch` 重開 `integ/s9-scratch` → PR 進 `s9-scratch`。

## Dispatch pins
- e9901、e9902：無 pin（各角色用預設模型）

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-06 | 人類 | 波次表（第 1 波 E9901；第 2 波 E9902，相依 E9901）、票檔 E9901、E9902 與裁定 R1–R3（目標分支 `s9-scratch`） | `docs/discussions/2026-12-06-s9-scratch.md`（*Wave table*、*Approval*），commit `6b07a10b` |
| 2026-12-06 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（2 張票），核准的 1 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內 | `node scripts/fanout.mjs waves specs/fanout-s9-scratch.md docs/discussions/2026-12-06-s9-scratch.md` exit 0 |
| 2026-12-06 | 整合者 | Stage 1：`test/release-staging.test.mjs` 的 Partition 測試會因新的 tracked 頂層目錄 `scratch-s9/` 變紅；修法只是清單多一筆（重定基準），不送回票作者、不進 e9901 擁有欄，寫進 e9901 範圍切線的「需要更新基準」 | 本檔 |
| 2026-12-06 | 整合者 | 清單 commit 在 `integ/s9-scratch`（自 `s9-scratch` `6b07a10b` 開），派工 base 為該 commit，讓 lane branch 帶著清單（manifest tier 條件 2）；`s9-scratch` 只經 PR 移動 | 本檔 |
