# Review — T-E511D-03

## Round 1 — APPROVED — by code-reviewer

Base `501035a5`, reviewed tree HEAD `290df16a` (qa commit `36ae0198`). File: `test/e428-tracker-mirror.test.mjs`.
This task also carries the whole-ticket runs of S1 and S3 (T-E511D-01 and T-E511D-02 landed on the same tree).

## Summary
- e428: the `[IN_FILE]` entry of the whole-file hash table `BASE` and its re-pin history are deleted; `baseOf` now
  serves only the spec-workshop SOP, the coordinator and the ticket format, whose entries are untouched (R1).
- AC6: `baseOf(IN_FILE)` and the frozen `BASE_IN_OWN_COMMITS` whole-paragraph comparison are gone. Now asserted:
  `count(integ, C_IN1 + "\n\n## Git operations\n") === 1`, and the previous non-blank line before `## Tracker items`
  starts with `**Your own commits**` and holds ``never local `main` ``. `prevH2` and Sessions → Stage 5 checks kept. Renamed.
- AC12: for the integrator, scans the non-blank lines of `C_IN1` after asserting the file carries `C_IN1` once; the
  other three files keep the base diff; all banned-term checks and the `added.length > 0` / `scanned > 20` sanity checks hold.
- Whole ticket: no path outside the allowed list in `test/` or `docs/tickets/`; no `content/**` or `docs/lane-protocol.md` change.
- Verdict: APPROVED.

## AC Completeness
AC (ticket S1) — implemented — the ticket's S1 command, verbatim, on HEAD `290df16a`: exit 0, 27/27. Control on base `501035a5`: 7 fail (e428 AC6, e428 AC12, e430 AC2, e430 AC8, e495 S5, e496 S1, e497 S2), matching the spec
AC (ticket S2) — implemented — `## Reverse check` below (4 rows); the three task reports each carry the section
AC (ticket S3) — implemented — the ticket's S3 command, verbatim: exit 0, `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`; a separate plain `node --test test/*.test.mjs` run: 5177 tests, 5174 pass, 0 fail, 3 skipped
Pin inventory 428-a..f — implemented — test/e428-tracker-mirror.test.mjs:5-8,158-159,169-176,387-404,556-569

## Correctness
No findings.
- 428-d design note: for the integrator AC12 now scans the test's own `C_IN1` constant, tied to the file only by
  `count(read(IN_FILE), C_IN1) === 1`. A banned term added to the integrator outside C-IN1 is no longer caught by
  AC12. This is what the ticket table and inventory 428-d specify (R2 drops the hash base), so it is not a defect.
- Scope audit of `git diff --name-only 501035a5..HEAD`: `test/` = the five allowed files; `docs/tickets/` = E495, E496,
  E497 (one `Verification:` line each); the rest are lane bookkeeping (`specs/e511d-…`, `qa_reports/…`, `.current/e511d/`).
  No `content/**`, no `docs/lane-protocol.md`, no `dist/`.
- Non-served pins untouched (R1): e428 `BASE` SW/CO/TF entries and `BASE_SW_*`, `BASE_CO_NO_TICKET`, `BASE_TF_*`
  constants; e497 `SW_STEP2_BEFORE` / `TR_CHECK3_BEFORE`. Confirmed by the diff.

## Quality
No findings. Header, `BASE` comment and AC6 WHY reworded only where they referred to the integrator entry.

## Architecture
No architecture spec; test-only. No new helper file (R9).

## Security
No findings. Test-only.

## Performance
No findings. One fewer sha256 over the integrator file.

## Reverse check
Each row: assertion, the rule sentence deleted (or swapped) in a scratch copy of `content/skill-integrator.md` made
with `git archive HEAD` in `$TMPDIR`, and the test that then failed (run with `--test-name-pattern`). Harness:
`/private/tmp/claude-501/s/496411798063/scratchpad/rev/run.mjs` (outside the worktree).

| assertion | sentence deleted | failing test |
|---|---|---|
| AC6 previous paragraph holds ``never local `main` `` | ``never local `main` `` | AC6: integrator `## Tracker items` (C-IN1) sits after the Stage 6 *Your own commits* paragraph and before `## Git operations` |
| AC6 previous paragraph starts `**Your own commits**` | `**Your own commits**` | AC6: integrator `## Tracker items` (C-IN1) sits after the Stage 6 *Your own commits* paragraph and before `## Git operations` |
| AC6 `count(integ, C_IN1 + "\n\n## Git operations\n") === 1` | heading `## Git operations` renamed to `## Git ops` | AC6: integrator `## Tracker items` (C-IN1) sits after the Stage 6 *Your own commits* paragraph and before `## Git operations` |
| AC12 integrator carries `C_IN1` once (the scanned lines are the file's) | C-IN1 bullet ``- **`mirror` or `child` row** — update that item as the ticket moves: …`` | AC12: every added or changed line in the four files holds no URL, repo-only path, bare ticket id, version label, quoted error code or vendor name |

## Verdict
APPROVED — the integrator hash entry and frozen paragraph are gone, AC6/AC12 check the rule by its own text and go red when it is removed, and the whole ticket passes S1 and S3 on the committed tree.
