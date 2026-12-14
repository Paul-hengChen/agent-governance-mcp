# Review — T-E593-01

covers: T-E593-01, T-E593-02, T-E593-03

## Round 1 — APPROVED — by code-reviewer

## Summary
coord-02's Dispatch Brief Template gains a `Red-test manifest:` line after `Test-file placement:` plus a qa-engineer-only sentence after the fence; new e593 S1/S2 tests, regenerated monolith golden, teamwork cap re-baselined 20134 -> 20213 (all paths inside the lane's allowed set).

## AC Completeness
S1 — implemented — content/coord-02-host-dispatch.md:11 (line inside the fence, directly after `Test-file placement:`, names both qa_reports files and delete-only tickets)
S2 — implemented — content/coord-02-host-dispatch.md:18 (sentence ends "The `Red-test manifest` line is likewise included ONLY when the dispatch target is `qa-engineer`.")
S3 — implemented — test/context-budget.test.mjs:638,680-681 (title = assertion = 20213, one `// E593 re-baseline:` line, `// E517 re-baseline:` line untouched; E517 S3 and E516 S5 re-measure and pass)
S4 — implemented — test/fixtures/compose-golden/skill-coordinator-monolith.txt (byte-identical to the composed coordinator; e453 backticked code set unchanged)

## Correctness
ok

## Quality
optional — content/coord-02-host-dispatch.md:18 — the spec's Copy row suggests "likewise target-conditional — included ONLY when"; the shipped sentence drops "target-conditional". Wording is the builder's per the ticket, and S2's contract (`ONLY when` + `qa-engineer`) holds.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — all four scenarios hold, tests are on the served prompt surface with tight assertions, scope stays inside the allowed paths, and the full suite is clean.
