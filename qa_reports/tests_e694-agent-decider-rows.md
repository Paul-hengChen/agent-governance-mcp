# Tests: e694-agent-decider-rows

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e694-agent-decider-rows.test.mjs` | E694-S1: a 代理 ruling with every part is a valid Decisions row, also when a part's free text holds ； or ：, and 代理人 is still an unknown decider |
| S2 | `test/e694-agent-decider-rows.test.mjs` | E694-S2: a 代理 ruling that lacks a part, leaves one empty, or holds only one of 改前 and 改後 is reported naming the row and that part |
| S3 | `test/e694-agent-decider-rows.test.mjs` | E694-S3: a 代理 simulated acceptance is valid with its output files and reported naming 輸出 without them |
| S4 | `test/e694-agent-decider-rows.test.mjs` | E694-S4: a 代理 row that begins with 驗收 or 追認 is reported with the two allowed beginnings; a 人類 row that begins so stays valid |
| S5 | `test/e299-check-bookkeeping.test.mjs` | DEC-DECIDER-EXECUTOR (AC10, E694-S5 re-pin): a decider other than 人類 / 代理 / 整合者 (an executor role) is a violation whose message names the three legal values; each of the three passes |
| S6 | `test/e694-agent-decider-rows.test.mjs` | E694-S6: check --cut on a manifest with a valid 代理 row and no 人類 row fails because the table has no 人類 row |
| S7 | `test/e694-agent-decider-rows.test.mjs` | E694-S7: loadConfig reads unattendedAfterMinutes when it is a positive integer and leaves it absent for 0, -5, 1.5, "30" and no key |
| S8 | `test/e694-agent-decider-rows.test.mjs` | E694-S8: a 代理 row whose parts are out of order or whose head lacks a topic, a decision, a scenario id or a result is reported naming the row and the part |

Test-file placement: the new file `test/e694-agent-decider-rows.test.mjs` was pre-authorized in the dispatch brief; S5 updates the existing test.

## Open Interface Details

- Row-shape errors start with `Decisions row <n> (line <m>)`, as the spec's Copy table says. The tests look for that prefix on stderr of `validate`.
- A labelled part is named by its label (`依據`, `改回`, `起因`, `檢查`, `改前`, `改後`, `輸出`). A message that only repeats the whole row shape does not count: it lists every part alike and names none.
- The parts of the head have no label. The tests accept the ticket's own placeholder words or a Chinese equivalent: `ticket id`, `topic`, `票號` or `主題`; `decision` or `決定`; `scenario` or `情境`; `result` or `結果`.
- For parts out of order, naming any of the parts that are in the wrong place is enough.
- A part that holds only a space counts as empty (S2, S8), as an empty table cell does today.
- A `人類` row keeps its free form (S4): the shape applies to `代理` rows only.
- An absent `unattendedAfterMinutes` means that the loaded config has no such key, as with `laneLaunchLimit`.

## Red Reasons

- S1: validate refuses 代理 as an unknown decider (T-E694-02).
- S2: the only message is the unknown decider; no message names the missing or empty part (T-E694-02).
- S3: validate refuses 代理 as an unknown decider (T-E694-02).
- S4: the message is the unknown decider, not the two allowed beginnings (T-E694-02).
- S5: the bookkeeping script does not know 代理, and its message names two values (T-E694-03).
- S6: check --cut stops at the unknown decider before it reaches the 人類 row check (T-E694-02; no change to check --cut itself).
- S7: loadConfig does not read unattendedAfterMinutes, so 30 reads as absent (T-E694-04).
- S8: the only message is the unknown decider; no message names the part out of order, missing or empty (T-E694-02).
