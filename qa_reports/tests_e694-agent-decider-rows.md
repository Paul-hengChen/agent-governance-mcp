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
| S9 | `test/e694-agent-decider-rows.test.mjs` | E694-S9: a part label inside a closed quotation is plain text: it never stands in for a missing part, and a quotation beside a label word does not make a label |
| S10 | `test/e694-agent-decider-rows.test.mjs` | E694-S10: a 代理 row that gives a part label twice is reported naming the row and that part |
| S11 | `test/e694-agent-decider-rows.test.mjs` | E694-S11: a part label with a half-width : or ;, or with a space beside it, is reported naming the row and that part |

Test-file placement: the new file `test/e694-agent-decider-rows.test.mjs` was pre-authorized in the dispatch brief; S5 updates the existing test. Round 2 (after `review_reports/review_T-E694-01.md`) adds S9–S11 to the same file.

## Open Interface Details

- Row-shape errors start with `Decisions row <n> (line <m>)`, as the spec's Copy table says. The tests look for that prefix on stderr of `validate`.
- A labelled part is named by its label (`依據`, `改回`, `起因`, `檢查`, `改前`, `改後`, `輸出`). A message that only repeats the whole row shape does not count: it lists every part alike and names none.
- The parts of the head have no label. The tests accept the ticket's own placeholder words or a Chinese equivalent: `ticket id`, `topic`, `票號` or `主題`; `decision` or `決定`; `scenario` or `情境`; `result` or `結果`.
- For parts out of order, naming any of the parts that are in the wrong place is enough.
- A part that holds only a space counts as empty (S2, S8), as an empty table cell does today.
- A `人類` row keeps its free form (S4): the shape applies to `代理` rows only.
- An absent `unattendedAfterMinutes` means that the loaded config has no such key, as with `laneLaunchLimit`.
- S9–S11 fix no message text: a message counts when it names the row and singles out the part. A label counts as misspelled only with the half-width marks and the ordinary space the ticket records; other spacing is not tested.
- An opening quotation mark that is never closed hides no label (S9), because the recorded decision speaks of a closed quotation.

### The exported row reader (S9, for E699)

`tools/fanout-manifest.ts` exports `readAgentDecision`, and `parseDecisions` takes its problems from it, so there is one reading of the labels and quotations:

```ts
export type AgentDecisionPart = "依據" | "改回" | "起因" | "檢查" | "改前" | "改後" | "輸出";

export interface AgentDecision {
  kind?: "裁決" | "模擬驗收";
  subject?: string;
  scenarioIds?: string;
  outcome?: string;
  parts: Partial<Record<AgentDecisionPart, string>>;
  problems: string[];
}

export function readAgentDecision(content: string): AgentDecision;
```

- `content` is the `內容` cell of the row.
- `subject` is the ticket id, or the topic of a ruling. `outcome` is the decision of a ruling or the result of a simulated acceptance.
- `scenarioIds` is the text as written (`S3、S4`), not a list, because the ticket does not check the format of the ids. A ruling has no such key.
- Every text is trimmed at both ends, has no label and no separating `；`, and is otherwise as written, quotation marks included.
- What the row does not have is an absent key, not `undefined` or `""`; `parts` and `problems` are always there.
- `problems` holds, in order, the text that `validate` prints after `Decisions row <n> (line <m>): `, and is empty for a valid row. The function does not know the row number.
- When `problems` is not empty, the other fields are whatever could be read. No test fixes them, and a caller must not rely on them.

## Red Reasons

Round 2, at the commit that adds S9–S11:

- S9: `validate` refuses valid rows that have a quotation right beside a label word, and `readAgentDecision` is not exported yet (T-E694-02).

Green already, because the behaviour is built: S1–S8, S10 and S11.

## Removal Trials

Run with `agc trial` on a scratch copy whose quotation handling was corrected and which had a trial version of `readAgentDecision`. That copy passed every test of the file. Each change below turned only the named test red.

| change to the compiled check | red test |
|---|---|
| quoted labels count as labels; any one of the five quotation styles dropped | S9 |
| the reader returns the text with its quotations blanked | S9 |
| no check for a repeated label | S10 |
| half-width `:`, half-width `;`, the space before or the space after a label not recognised (each alone, and all together) | S11 |
| misspelled labels accepted as correct | S11 |

With only the quotation handling corrected, S9 stays red until the reader is exported.

The compiled row check was read after the tests were written, only to make these changes.
