# Review — T-E750-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-30T14:15:55.714Z — FAIL — by code-reviewer

suite-result: 5613/5613 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs, after npm run pretest)

CHANGES_REQUESTED. Two required findings. (1) Implementation: under "knowledge": "local" the list of Markdown files passes the 1 MiB default output limit of the git runner (tools/conductor.ts:1760 and 1903); with 20,000 files the command answers "not ready — exit 1" although one approved record holds the ticket, and a larger limit alone makes it exit 0. (2) Tests: no test has a listing that git ends with an error; with the error check at tools/conductor.ts:1764 taken out or weakened every test stays green. Recommended: a status the ticket format does not know is answered with "has no status"; accepted, since the ticket format calls no other value valid and the parser drops it, but no scenario holds it. Optional: a symbolic link to a record counts as a second record under local knowledge files; the later .md filter repeats the pathspec. The six command scenarios, the lane check, the table check and the audit are clean. 43 breaks of the built command were tried in scratch copies: 39 turned a test red, 2 of the other 4 changed no behaviour, 2 are finding 2.

## Expected-Red Diff

- manifest entries: 24
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e750-record-of.test.mjs S1 — green; red with the order or the no-file status broken — pass
- S2 — test/e750-record-of.test.mjs S2 — green; red without the fetch — pass
- S3 — test/e750-record-of.test.mjs S3 — green; red with an event written — pass
- S4 — test/e750-record-of.test.mjs S4 — green — pass
- S5 — test/e750-record-of.test.mjs S5 — green — pass
- S6 — test/e750-record-of.test.mjs S6 — green — pass
- S7 — test/e750-record-of.test.mjs S7 — green — pass
- S8 — test/e750-record-of.test.mjs S8 — green — pass
- S9 — test/e750-record-of.test.mjs S9 — green — pass
- S10 — test/e750-record-of.test.mjs S10, and the script in a scratch repository with 20,000 Markdown files under local knowledge files — test green; script exit 1, not ready — exit 1, although one approved record holds the ticket — fail
- S11 — test/e750-record-of.test.mjs S11 — green — pass
- S12 — test/e750-record-of.test.mjs S12 — green — pass
- S13 — test/e750-record-of.test.mjs S13 — green — pass
- S14 — the command of the ticket — exit 0 — pass
- S15 — the command of the ticket — exit 0 — pass
- S16 — the command of the ticket — exit 0 — pass
- S17 — the command of the ticket — exit 0 — pass
- S18 — the command of the ticket — exit 0 — pass
- S19 — test/e750-record-of.test.mjs S19 — green; red when a run under way or the launcher's conditions refuse — pass
- S20 — the command of the ticket — exit 0 — pass
- S21 — test/e750-record-of.test.mjs S21 — green — pass
- S22 — test/e750-record-of.test.mjs S22 — green — pass
- S23 — test/e750-record-of.test.mjs S23 — green — pass

## 2026-12-30T14:55:21.334Z — PASS — by code-reviewer

suite-result: 5615/5615 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs, after npm run pretest)

APPROVED. Both required findings of the first review are closed: the listing of the records has no output limit (S25 turns red when the 1 MiB limit comes back), and a listing that git ends with an error is one not-ready line (S24 turns red when the check is taken out or weakened). 24 breaks of the built command were tried in a scratch copy: 23 turned a test red; the other one touches only a record kept under .current/ (optional). Recommended: a record whose object is missing from git's own store is passed over, so the command can answer that no approved record holds the ticket, or name one of two; it needs a damaged store, and the readers of start do the same. Still open from the first review: the wording for an unknown status (recommended), a symbolic link counted as a second record and the repeated .md filter (optional). Test authoring: the author read the look-up code and says so; the two tests do not lean on it. The six command scenarios, the lane check, the table check, the map citations and the audit at level high exit 0.

## Expected-Red Diff

- manifest entries: 25
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e750-record-of.test.mjs S1 — green — pass
- S2 — test/e750-record-of.test.mjs S2 — green; red when the checkout is fast-forwarded — pass
- S3 — test/e750-record-of.test.mjs S3 — green; red when a state file is written — pass
- S4 — test/e750-record-of.test.mjs S4 — green — pass
- S5 — test/e750-record-of.test.mjs S5 — green; red without the status check — pass
- S6 — test/e750-record-of.test.mjs S6 — green; red without the approval, whole-cell or path check — pass
- S7 — test/e750-record-of.test.mjs S7 — green; red without the order or with several taken as found — pass
- S8 — test/e750-record-of.test.mjs S8 — green; red without the id check or with extra arguments let through — pass
- S9 — test/e750-record-of.test.mjs S9 — green; red when a failed fetch is passed over — pass
- S10 — test/e750-record-of.test.mjs S10 — green; red without the untracked files or with the ignored ones — pass
- S11 — test/e750-record-of.test.mjs S11 — green — pass
- S12 — test/e750-record-of.test.mjs S12 — green; red with line breaks kept or paths unmarked — pass
- S13 — test/e750-record-of.test.mjs S13 — green; red when the exception leaves the command — pass
- S14 — the command of the ticket — exit 0 — pass
- S15 — the command of the ticket — exit 0 — pass
- S16 — the command of the ticket — exit 0 — pass
- S17 — the command of the ticket — exit 0 — pass
- S18 — the command of the ticket — exit 0 — pass
- S19 — test/e750-record-of.test.mjs S19 — green; red when a state file is written — pass
- S20 — the command of the ticket — exit 0 — pass
- S21 — test/e750-record-of.test.mjs S21 — green; red when the exception leaves the command — pass
- S22 — test/e750-record-of.test.mjs S22 — green; red without the colour switch — pass
- S23 — test/e750-record-of.test.mjs S23 — green — pass
- S24 — test/e750-record-of.test.mjs S24 — green; red with the error check out or weakened in four ways — pass
- S25 — test/e750-record-of.test.mjs S25 — green; red with the 1 MiB limit back — pass

