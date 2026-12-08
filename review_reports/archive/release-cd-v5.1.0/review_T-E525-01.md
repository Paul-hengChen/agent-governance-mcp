# Review — T-E525-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Deletion-only, test-only change (commit 84410118): 11 tests removed from the seven owned files. Ten read `docs/install.md`, `docs/config.md` or `docs/lane-protocol.md` (R11/R12). Two (e234 AC16, e258b AC14) ran `agc check` over a `git archive HEAD` copy of the whole tree (R20). The 11 split as: lifecycle AC27/AC28; e234 AC16/AC17; e258b AC14/AC15; e259 AC27; e444 AC15; e447 AC12/AC20; e504 S6.
- `git diff main...HEAD` touches only the seven owned test files plus lane bookkeeping (`.current/e525/*`, `specs/e525-doc-reads-install-scans.md`, `qa_reports/{tests,expected-red}_e525-*`). No source, `content/**`, `templates/**` or `dist/` change.
- In `test/`, the diff adds nine lines, all of them in file header comments; nothing else is added. Every surviving test body and title is byte-unchanged.
- S1 exit 0, S2 exit 0 (135/135). A negative control (main's e504 file) makes S1's checker exit 1. Full `npm test`: exit 0, tests 5358, pass 5355, fail 0, skipped 3.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` over the seven files exits 0. As a negative control, `git show main:test/e504-hyphen-ticket-id.test.mjs` run through the same script exits 1 and names `docs/install.md`.
- S2 — implemented — `node --test` over the seven files: tests 135, pass 135, fail 0 (146 − 11, matching the spec's expected count). Second half confirmed from the diff (see Correctness).

## Correctness
No findings.
- Deleted set equals the ticket's list exactly: lifecycle AC27, AC28; e234 AC16, AC17; e258b AC14 (both `AC14b` tests kept); e259 AC27; e444 AC15; e447 AC12, AC20; e504 S6. No other `test(` block is removed or altered.
- Sole-use removals are correct. e259 drops `installPara`, `configRow` and the `scannedExtensions` import (0 remaining uses); `read` stays (used by AC28). e447 drops `sectionLines`, `DOC_LP_1..3`, `DOC_INST_5`, `DOC_CFG_CLOSING`, `KNOWLEDGE_FINISH_HEAD` and `KNOWLEDGE_FINISH_OTHER`; `read`, `count` and `os` stay (used by AC11 at lines 45 and on). In e234 and e258b every helper the deleted tests used (`execFileSync`, `git`, `commitAll`, `mkTmp`, `baseEnv`, `hits`, `hygieneLines`, `SHAPE_CATEGORIES`, `PREFIX`, `PROJECT_ROOT`) is still used elsewhere and is correctly kept. e504 keeps `PROJECT_ROOT` (used by `AGC_INIT`).
- Surviving test titles name no document the test no longer reads. The titles that mention `CLAUDE.md`, `CLAUDE.local.md`, `pending-tickets.md` or `docs/backlog.md` (lifecycle, e444) are unchanged from base and name fixture files in scratch repos, not reads of this repo's documents.
- e258b `AC14b: this test file obeys the same limits` still passes after the deletions.

## Quality
- optional — Header comment edits (e234 line 5, e259 lines 2–4, e444 lines 3–4, e447 lines 2–7). They only remove references to the deleted ACs and to the document reads. The spec allows this ("Section-divider and header comments that describe only a deleted test may go with it; no surviving test changes"). They are comments, not assertions, so S2's "every assertion unchanged" holds. They are within scope.
- optional — Range labels left in headers: lifecycle "AC1-AC29", e234 "AC1-AC18", e258b "AC1-AC16", e504 "S1-S6". These name the spec's or ticket's AC range, not the tests in the file, so they are still accurate as spec references. e444's "One test per AC id (AC1..AC14, AC2b)" describes the file's own tests, so updating it to AC14 was correct. The policy is a little uneven, but nothing is wrong. No change needed.
- Comment check (5d): the nine added comment lines are shortened forms of existing header text and add no new prose.

## Architecture
No architecture spec for this feature. No layering change: test files only.

## Security
No findings. No source change; deleted tests only. Nothing new crosses a trust boundary.

## Performance
No findings. Removing the two whole-tree `git archive` + `agc check` runs (e234 AC16, e258b AC14) cuts suite time; nothing is added.

## Verdict
APPROVED — the diff deletes exactly the 11 tests the ticket lists, with only their sole-use code. Every other assertion is byte-unchanged. S1 and S2 pass verbatim.
