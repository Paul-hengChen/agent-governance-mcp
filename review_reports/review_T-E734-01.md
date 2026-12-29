# Review — T-E734-01

covers: T-E734-01, T-E734-02, T-E734-03, T-E734-04, T-E734-05

## Summary
The ticket checker reports a test scenario that has a document read; the ticket format and step 5 of spec-workshop get the rule and the search for decided cases; four lines of the architecture map follow (scope: E734, S1 to S10).

## AC Completeness
S1 — implemented — tools/ticket-file.ts, `checkDocumentReads`; test/e734-ticket-checker.test.mjs
S2 — implemented — the same function; the fifteen rows of the second table are in the test
S3 — implemented — the same function; it needs a verification, a `When` line and a later `Then` line
S4 — implemented — the same function, its first line
S5 — implemented — the check is called from `runCheckTicketsCli` only; `parseTicketFile` returns what it returned before
S6 — implemented — docs/ticket-format.md:409-413
S7 — implemented — docs/ticket-format.md:144-161, docs/ticket-format.md:189
S8 — implemented — content/skill-spec-workshop.md:22
S9 — implemented — test/context-budget.test.mjs:314-321
S10 — implemented — docs/agent-map.md:116, docs/agent-map.md:117, docs/agent-map.md:156, docs/agent-map.md:193

## Correctness
optional — tools/ticket-file.ts, `documentPaths` — a path with a heading anchor (`docs/guide.md#top`), in bold type or alone in square brackets is not seen as a document. The ticket names backticks, a line number and a full stop and none of these forms, and no scenario line of today's tickets has one.

## Quality
recommended — scripts/check-no-comments.mjs:338 — the citation check of the map, run as the role guide gives it, exits 1: `content/skill-spec-workshop.md` is cited 27 times, 26 at the base. This is not a defect of the diff: the added citation is part of the text that the approved ticket gives for line 193 and that S10 requires, and the check cannot accept any added citation of a changed file. What the check guards was verified in another way: in a scratch copy without that one citation it exits 0, step 5 is still line 22 of a file in which one line changed in place, and the re-pointed `docs/ticket-format.md:297-299` holds the same three table rows as `:278-280` at the base.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — all ten scenarios hold, 43 of 44 broken variants (41 of the checker, 3 of step 5) turn a scenario test red and the last one behaves the same as the code, and no finding blocks it. (The judge report counts 40 and 42; the numbers here are the right ones.)
