# Fan-out: e471 ticket-bookkeeping fixture
base: abc1234    integration branch: integ/e471-fixture
mailbox: ../lanes/_mailbox

Synthetic wave manifest for test/e471-ticket-bookkeeping.test.mjs. No 擁有 cell lists a ticket file: a lane's
own ticket file is implicit bookkeeping (ruling Q3), limited to four parts.

## Lanes
| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 |
|---|---|---|---|---|---|---|---|---|
| la | TL | feat/la-fixture | ../lanes/la | `src/a.ts`、`test/a-*.test.mjs` | `src/b.ts` | 做：a　不做：b | 無 | 1 |
| lb | TO | feat/lb-fixture | ../lanes/lb | `src/b.ts` | `src/a.ts` | 做：b　不做：a | 無 | 1 |

## Dispatch pins
- la、lb：無 pin。

## Decisions
| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-11-30 | 人類 | fixture approval | test fixture |
