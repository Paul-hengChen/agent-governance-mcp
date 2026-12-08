# Review — T-E511A-02 (e511a-conductor-sop-pins)

## Round 1 — APPROVED — by code-reviewer

Scope of this report: `test/e488-sop-reads.test.mjs`, `test/e490-wave-done-host.test.mjs`, and the
`Verification: test` lines of `docs/tickets/E488.md` and `docs/tickets/E490.md`. Base: `git diff origin/main...HEAD`
(merge-base `501035a5`).

## Summary
- e488 S9: line count, `lines[9]` and the frozen `LINE_10_HEAD` are gone; the test finds the one line holding `**Where it reads**:` and asserts the text from the mark on starts with sop.where-it-reads. The once-only, no-origin/main-wording and no-ticket-id asserts stay.
- e490 S8: line count, `lines[13]`, `lines[16]`, `LINE14_BEFORE`, `LINE17_BEFORE` are gone; a new `h2Section` helper scopes lookups to `## Loop`, where the Start step must hold sop.no-remote and the fact-unmet bullet must hold its opening sentence, one space, then sop.unverifiable. docs/config.md asserts unchanged.
- Both tests renamed (titles named "line 10/14/17", "41 lines", "unchanged"); each done ticket changes only its matching `Verification: test` line (E488.md:124, E490.md:129), and each new title matches the test byte-for-byte (S3 named-test check passes).
- Verdict: APPROVED.

## AC Completeness
- AC S1 — implemented — S1 command exit 0 on HEAD; on the merge-base the same trial turns e488 S9 and e490 S8 red.
- AC S2 — implemented — `## Reverse check` below.
- AC S3 — implemented — `check-scenario-tests.mjs` finds both renamed titles and they pass (judge report `qa_reports/review_T-E511A-01.md`, covers all four ids).

## Correctness
No required findings.
- test/e488-sop-reads.test.mjs:25-28 — `startsWith(SOP_WHERE_IT_READS)` from the mark replaces the old to-end-of-line equality. This deliberately allows later text after the rule on the same line (R3: check the rule sentences are present, not the layout). The rule text itself is still checked in full.
- test/e490-wave-done-host.test.mjs:60-66 — `h2Section` ends at the next `## ` heading or the end of file; `###` headings would not end it (none in this SOP). Correct for this file.
- **recommended** — test/e490-wave-done-host.test.mjs:58, :552 — `FACT_UNMET_HEAD` is the full first sentence of the fact-unmet bullet (the old `LINE17_BEFORE` text), used both as the lookup key and in the adjacency assert `FACT_UNMET_HEAD + " " + SOP_UNVERIFIABLE`. That sentence is itself a rule of the SOP (what happens on an unmet fact), and E490 S8 is about sop.unverifiable living in that bullet, so it is within R3; but a later edit that rewords only that first sentence would turn E490 S8 red. A shorter head (e.g. `   - A fact unmet:`) would be sturdier. Not blocking: it is a rule sentence, not a line count, index or frozen copy of unrelated text, and S1 passes.

## Quality
- **optional** — test/e490-wave-done-host.test.mjs:60 adds `h2Section`, while test/e493-launcher-precheck.test.mjs:220-223 inlines the same section slice. Duplication across two test files is acceptable (no shared test-helper exists for this and the ticket's allowed paths forbid adding one, R9 spirit).

## Architecture
No architecture spec; test-only change.

## Security
No findings. Test files and two ticket verification lines only.

## Performance
No findings.

## Verdict
APPROVED — every pin listed for e488/e490 is gone, the renames and verification lines match, and each rewritten assertion still fails when its rule is removed or moved out of its section.

## Reverse check

Fresh scratch copy (`git archive HEAD` under `$TMPDIR`) per row; only the named test run.

| assertion (file:line) | deleted sentence (content/skill-conductor.md) | failing test | first failing assertion |
|---|---|---|---|
| e488 :25 one line holds the mark | `**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`.` | `E488 S9: content/skill-conductor.md reads sop.where-it-reads from **Where it reads**: on, once, and no longer says origin/main` | one SOP line holds **Where it reads**: |
| e488 :28 from the mark on, the line reads sop.where-it-reads | `` `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there.`` | same E488 S9 | from **Where it reads**: on, the line reads sop.where-it-reads |
| e490 :549 Start step holds sop.no-remote | `` `open` refuses a workspace with no origin remote; tell the human what it printed and stop.`` | `E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable, and docs/config.md holds docs.conductor and docs.later-wave` | the Start step holds sop.no-remote |
| e490 :549 (relocation) | sop.no-remote moved from the Start step to the `## Limits` section (still once in the file) | same E490 S8 | the Start step holds sop.no-remote |
| e490 :552 fact-unmet bullet holds sop.unverifiable | `When the script prints that a pull request's state cannot be verified, it sends no reply: tell the human which pull request to check, and run `conductor.mjs wave-done --pr-confirmed` only after the human confirms it in this session.` | same E490 S8 | the fact-unmet bullet holds sop.unverifiable, after its opening sentence and one space |
| e490 :552 (relocation) | sop.unverifiable moved to the `## Limits` section | same E490 S8 | the fact-unmet bullet holds sop.unverifiable, after its opening sentence and one space |
