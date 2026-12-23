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
