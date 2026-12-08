# 停下的批次票經人類裁決後接著做（E552）

來源：wave 2 of `specs/fanout-delete-evidence-reports.md` 期間，操作者在整合者 session 遇到的情況——批次 lane 的一張票停在 `stopped — …` 等人類裁定；人類當場裁決後，agc 沒有讓那張票接著做的管道，只能親手在 lane 的視窗打字叫醒它。

## 現況

- 停票：`docs/lane-protocol.md:66` — 票改 `stopped — <理由>`，問題寫進 `## Open question`，寄停票回報後結束 session，不等。
- 啟動器只為「不是 `done`、也不是 `stopped — …`」的票開下一個 session（`docs/lane-protocol.md:65`）；停下的票只印 `kept`（`tools/lane-launch.ts:108`、`:717-718`）。
- 啟動器在沒有 `running` 的 lane 時就結束（`tools/lane-launch.ts:745-752`）。
- 整合者對停下的 lane 不 merge、不派工（`docs/lane-protocol.md:68`、`content/skill-integrator.md:184`）；批次摘要是人類對批次唯一的介入點（`docs/lane-protocol.md:68`、`content/skill-integrator.md:216`）。
- 人類的決定一律要人類親手打字；整合者經信箱給的文字只是建議，不是核准（`docs/lane-protocol.md:41`）。
- 相鄰票：E550（收工回報後被退回的 lane 重新拿到 session）。條件是每張票都 `done`、lane 記成 `finished`，不涵蓋批次中途停下的票。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-08 | 「停下的票經人類裁決後接著做」另開一張票，而不是併進 E550？ | 是，另開 E552。 | |
| Q2 | 2026-12-08 | 裁決記在哪裡？ | 人類在整合者 session 裁決；整合者寫成 fan-out 清單 Decisions 表的一列 `人類` 裁決，並寄 `type: reply` 給 lane 點名那一列。重開的 lane 以那一列為依據，信件本身不算核准（`docs/lane-protocol.md:41` 不變）。 | |
| Q3 | 2026-12-08 | 誰讓它重開？ | 整合者重跑啟動器，加一個點名 lane 與票的選項，在同一個 worktree、用記錄的 base 開新 session。 | |
| Q4 | 2026-12-08 | 同 lane 裡 `stopped — waiting on <id>` 的票跟著恢復嗎？ | 是，同一次 resume 一起恢復；啟動器在被裁決的票 `done` 之後照 *一張票一個 session* 依序開下一張。 | |
| Q5 | 2026-12-08 | resume 點名的票在 Decisions 表沒有 `人類` 裁決列時，啟動器拒絕重開？ | 是：印出原因，不開視窗。 | |
| Q6 | 2026-12-08 | E552 相依 E550，排在後一個波次？ | 是。E552 沿用 E550 選出的重開機制，延伸到點名票；E550 的內容不變。 | |
| Q7 | 2026-12-08 | 別條 lane 裡被標成 `stopped — waiting on <id>` 的票不在 E552 範圍內？ | 是，記為不做；那些票照整合者現行做法派工。 | |
| Q8 | 2026-12-08 | 只涵蓋「問題型」停票？ | 是：E552 只恢復停在 `## Open question` 政策或範圍問題、裁決後不需重新核准 cut、lease override 或 hop 接續的票；其餘停票照現行做法（批次摘要或重切）。 | Q2（縮小其適用範圍） |
| Q9 | 2026-12-08 | 啟動器怎麼認出點名 A 的裁決列？ | 裁決列的「內容」開頭必須是 `裁決 <票號>：`，票號整個字比對；啟動器只承認這種列。 | |
| Q10 | 2026-12-08 | 由誰把停下的票改回來？ | 重開的 session 第一步把 A 與 `stopped — waiting on A` 的票改回 `not started` 並 commit；啟動器照舊不寫 lane worktree。 | |
| Q11 | 2026-12-08 | 重開的 lane 怎麼看到裁決？ | 啟動器從 primary 的清單讀出那一列，把全文放進重開 session 的 prompt；lane 以 prompt 中的全文為準。 | |

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E550 | — |
| 2 | E552 | E550 |

E550 is listed only as E552's dependency; its content is not reopened here. Checked 2026-12-08 with `fanout.mjs waves` against a scratch trial manifest (not committed): ok, 2 tickets in 2 lanes, 1 dependency kept.

## Review

- 2026-12-08 — mode: full steps, `ticket-reviewer` subagent, 2 rounds. Round 1: 9 challenges — 6 factual errors fixed in the ticket (ruling-row recognition, un-stopping, busy lock, old window, lane cannot see the row, integrator :120 rule) with Q9–Q11 ruled by the human for the mechanisms; 1 challenge to Q2 ruled by the human as Q8; 2 advice items applied (reply-only case, S1 split). Round 2: `close`, 3 advice items applied (record citation :216, S3a lock scope and rule in S4, S3 later-wave case).

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-08 | human | 波次表（第 1 波 E550、第 2 波 E552 相依 E550）、裁定 Q1–Q11、票檔 E552、`docs/backlog.md` 的 E552 列；人類確認裁定是自己的 | spec-workshop session 2026-12-08 |
