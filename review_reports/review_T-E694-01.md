# Review — T-E694-01

covers: T-E694-01, T-E694-02, T-E694-03, T-E694-04

## Summary
Adds the decider `代理` to both decider lists, a shape check of its rows in `parseDecisions`, and the config key `unattendedAfterMinutes`; scope is S1–S8 of `docs/tickets/E694.md` (3 source files, their `dist/`, 2 test files).

## AC Completeness
S1 — implemented — tools/fanout-manifest.ts:32, tools/fanout-manifest.ts:823
S2 — implemented — tools/fanout-manifest.ts:848-858
S3 — implemented — tools/fanout-manifest.ts:35, tools/fanout-manifest.ts:856
S4 — implemented — tools/fanout-manifest.ts:825
S5 — implemented — scripts/check-bookkeeping.mjs:13, scripts/check-bookkeeping.mjs:319
S6 — implemented — tools/fanout-manifest.ts:2406 (unchanged code)
S7 — implemented — tools/config.ts:319-322
S8 — implemented — tools/fanout-manifest.ts:835-846, tools/fanout-manifest.ts:860-863

## Correctness
required — — — test defect: no scenario or test covers three behaviours that decide whether a `代理` row is accepted: (a) a part label inside a closed quotation is plain text and does not stand in for a missing part, (b) a repeated label is reported, (c) a label with a half-width `:` or `;`, or with a space beside it, is reported. In a scratch copy, removing each of the three from the compiled check left every test of `test/e694-agent-decider-rows.test.mjs` green, while removing the order, empty, missing or whole-row check turned tests red. They extend the shape the ticket fixes (every part, in order, none empty), so they need scenarios under `## Added during build`, each with its `Added:` line, its verification line and a test.
required — tools/fanout-manifest.ts:831 — implementation defect: a quotation is blanked with spaces, and the label pattern on the next line allows white space on both sides of a label, so a quotation between `；` and a label word, or between a label word and `：`, creates a label that is not in the text. Three valid rows are refused: free text ``；`git revert`檢查：…``, `；「重試」依據：…` and `；檢查「S1」：…`. The messages also mislead, for example `"；            檢查：" must be written "；檢查："`. This contradicts the ticket's recorded decision that quoted text is plain text. The replacement must be a character that is neither white space nor part of a label. The added scenario for (a) needs these rows as accepted cases.
recommended — tools/fanout-manifest.ts:39 — `"` and a backtick open and close with the same mark, so two unrelated ones in different parts (`螢幕 5" 為準；依據：規格 6" 不符`) hide the label between them, and the row is refused with `"依據：" is missing` although it is there. It fails safe and follows the recorded decision; the message could mention the quotation marks.

## Quality
ok

## Architecture
optional — tools/fanout-manifest.ts:823 — the function returns only problems, not the parts it found. E699 has to print each part, so it would need its own copy of the label and quotation rules; returning the parts as well would keep one reading.

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — three behaviours of the row check have no scenario or test, and the handling of quotations refuses valid rows.

## Round 2 — APPROVED — by code-reviewer

covers: T-E694-01, T-E694-02, T-E694-03, T-E694-04

### Summary
Adds scenarios S9–S11 with their tests, replaces a quotation by a filler that cannot touch a label, and exports the row reader as `readAgentDecision`, which `parseDecisions` now uses. Both required findings of round 1 are closed.

### AC Completeness
S1 — implemented — tools/fanout-manifest.ts:32, tools/fanout-manifest.ts:838
S2 — implemented — tools/fanout-manifest.ts:882, tools/fanout-manifest.ts:888
S3 — implemented — tools/fanout-manifest.ts:51, tools/fanout-manifest.ts:888
S4 — implemented — tools/fanout-manifest.ts:841
S5 — implemented — scripts/check-bookkeeping.mjs:13, scripts/check-bookkeeping.mjs:319
S6 — implemented — tools/fanout-manifest.ts:2452 (unchanged code)
S7 — implemented — tools/config.ts:319-322
S8 — implemented — tools/fanout-manifest.ts:859-870, tools/fanout-manifest.ts:894
S9 — implemented — tools/fanout-manifest.ts:849
S10 — implemented — tools/fanout-manifest.ts:878
S11 — implemented — tools/fanout-manifest.ts:850, tools/fanout-manifest.ts:876

### Correctness
recommended — tools/fanout-manifest.ts:53 — still open from round 1: `"` and a backtick open and close with the same mark, so two unrelated ones in different parts hide the label between them, and the row is refused with `"改回：" is missing` although it is there. It fails safe and follows the recorded decision; the message could mention the quotation marks.
optional — tools/fanout-manifest.ts:845 — a `；` at the end of the row stays in the last part: `檢查：無；` is valid and reads as `無；`. The contract excludes only a separating `；`, so this is no violation, but a caller that compares `檢查` with `無` must allow for it.
optional — tools/fanout-manifest.ts:854 — a topic that holds a quoted `：` is split inside the quotation (`裁決 「a：b」：…` gives the subject `「a`). The spec says that a topic runs to the first `：`, so the code is right and no scenario is needed.

Scenario ids made only of `；` are now reported. The recorded decision that such a part counts as empty and S8 (no scenario id) already decide this case, so no scenario is needed.

### Quality
optional — specs/e694-agent-decider-rows.md:13 — the Acceptance Criteria line lists S1–S8 and not S9–S11; the ticket file holds all eleven.

### Architecture
ok

The export stays inside the ticket's allowed paths, adds no behaviour to `validate`, and gives E699 one reading of the labels, as the ticket's recorded decision says. It meets the contract in `qa_reports/tests_e694-agent-decider-rows.md`: keys absent rather than empty, texts whole with their quotation marks, `problems` equal to what `validate` prints.

### Security
ok

### Performance
ok

### Verdict
APPROVED — S1–S11 are implemented and tested, both required findings of round 1 are closed, and no finding blocks.
