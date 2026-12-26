# Review — T-RELCD16-01

covers: T-RELCD16-01, T-RELCD16-02, T-RELCD16-03

## Summary
v6.2.0 MINOR release gate for 5 tickets (E718–E722): no code, test or content change; the diff against `main` is the 122-line entry under `## [Unreleased]` in `CHANGELOG.md`, the gate spec and governance bookkeeping.

## AC Completeness
AC1 — implemented — the pipeline prints `E718,E719,E720,E721,E722`; 5 ids; 7 rows
AC2 — implemented — `5`, `[]`, `ok`
AC3 — implemented — only `checked=5`; `exit=0`
AC4 — implemented — `check:version — OK (6.1.0)` and no other line; the same version object twice, `same`
AC5 — implemented — the suite is green with no failure; the newest CI run on main is `success` at `9d611d82`, which is HEAD and `origin/main`
AC6 — implemented — `exit=0`
AC7 — implemented — ends `RELEASE_STOP PRECONDITION_NOT_PASS` with the handoff at (code-reviewer, In_Progress); the half after the merge is manual and is run by the coordinator
AC8 — implemented — `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`
AC9 — implemented — by the PASS write that follows this report; read back in the same hop

The 9 proof lines in `qa_reports/tests_release-cd-v6.2.0.md` are byte-identical to those in the spec. The proof commands were extracted from the spec by script and run as written, with one change: in AC7 `mktemp -d` got a template inside the scratch directory.

## Correctness
recommended — CHANGELOG.md:78, CHANGELOG.md:131 — "prints a lane in three cases only" and "only the three cases above and one line for each lane when it expires" leave out the start of the watch: `tools/lane-status.ts` still prints an `armed:` line and one line for each lane there (`baseline:`, `changed since last watch:` or `gone`), as in v6.1.0, and the re-arm lines at expiry. The served text says "While it runs it prints a lane in three cases only" (`content/skill-integrator.md`). It matters only to a reader whose script parses the output.
optional — CHANGELOG.md:124 — "Where git tracks `.current/.config.json`, the conductor reads the key from the target branch": the code decides by `artifacts`, not by whether git tracks the file (`conductorReadSide` in `tools/conductor.ts`). With an untracked file and without `"artifacts": "local"` the conductor finds no key. The bullet under *Added* in the same entry states the rule correctly.
optional — CHANGELOG.md:23 — "Two things change without any setting" is short of the entry's own list: the new read after a compaction, the ticket reviewer's reading rule and the hook's model line also change without a setting.

What was compared with `v6.1.0..HEAD` and holds: the three window kinds and their fields, the four settings keys and the handling of unusable values (`tools/config.ts`); the refused git operations for each window kind (printed from the built launch command); the three watch cases and the lines at expiry; the held acknowledgements (`scripts/mailbox-watch.mjs`); the size of the `tw_update_state` definition (16,717 to 13,431 characters, 19.7 % smaller, the schema equal once descriptions are removed); no tool, prompt or gate removed; the hook's old and new line; the usage report's output (run once: tokens only, no absolute path); the character caps; the adapter templates and `agc init`; the list of changed served texts. What Claude Code itself does with the settings and the refusal rules was compared with `docs/config.md` only, not tried in a window.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every proof of AC1 to AC8 gives the expected output, and no finding on the changelog text blocks the release.
