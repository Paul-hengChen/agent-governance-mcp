# Judge report — T-E504-01 (feature e504-hyphen-ticket-id)

## Round 1 — APPROVED — by code-reviewer

covers: T-E504-01, T-E504-02

## Expected-Red Diff
Manifest: qa_reports/expected-red_e504-hyphen-ticket-id.txt (11 entries). Full suite on HEAD f765874b: 0 red.
- every one of the 11 manifest entries (S1 parent + 4 subtests, S2 parent + e-12 subtest, S3, S4, S5, S6) — scenario test, now green — built
- no actual red off the manifest
- negative control: the same file against the base resolver and base docs/install.md gives exactly those 11 reds and nothing else

## AC Execution Log
- S1 — test test/e504-hyphen-ticket-id.test.mjs — S1: the hyphenated shape resolves — ok — pass
- S2 — test test/e504-hyphen-ticket-id.test.mjs — S2: existing results do not change — ok — pass
- S3 — test test/e504-hyphen-ticket-id.test.mjs — S3: a branch resolves to the hyphenated lane — ok — pass
- S4 — test test/e504-hyphen-ticket-id.test.mjs — S4: agc feature start and finish accept the id — ok — pass
- S5 — test test/e504-hyphen-ticket-id.test.mjs — S5: a task section heading follows the same rule — ok — pass
- S6 — grep -F '`ABC-123-…` → lane `abc-123`' docs/install.md — exit 0 — pass
