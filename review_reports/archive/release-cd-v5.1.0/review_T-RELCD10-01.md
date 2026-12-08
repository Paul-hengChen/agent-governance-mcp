# Review — T-RELCD10-01 (release-cd-v5.1.0)

covers: T-RELCD10-01, T-RELCD10-02, T-RELCD10-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Evidence-only release gate for v5.1.0 (5.0.0 -> 5.1.0, MINOR, 99 tickets) at `main` @ `dbe527a2`; no code, test, content or doc change by any task.
- The only working-tree content change under review is the coordinator's `## [Unreleased]` entry in `CHANGELOG.md` (lines 19-69), plus qa-engineer's scenario list and no-new-test record.
- Every AC proof AC1-AC8 was run by the judge (log: `qa_reports/review_T-RELCD10-01.md`); all hold. Full suite 5259/5262 pass, 0 fail, 3 skipped.
- Verdict: APPROVED.

## AC Completeness
AC1 — implemented — `docs/backlog.md`: 101 `not yet released` rows, 99 after excluding E71/E299; byte-equal to the spec *Ticket list*
AC2 — implemented — `checkPreMarks` -> `[]`, `applyDoneMarks` (5.1.0) -> `ok`
AC3 — implemented — 962eb94, f976224, v5.0.0 ancestors of HEAD; per-row loop 99/99 merge shas are ancestors
AC4 — implemented — check-version `OK (5.0.0)`; no `release/v5.1.0` local or on origin; `schema/versions.ts` diff 0 lines; two prompts added, no tool removed
AC5 — implemented — `npm test` `# fail 0`; CI run 47813500036 (workflow CI) success on `dbe527a2`
AC6 — implemented — `npm audit --audit-level=high` exit 0 (1 low, 6 moderate)
AC7 — implemented — pre-PASS dry run stops `PRECONDITION_NOT_PASS`; post-PASS half under *Post-PASS checks*
AC8 — implemented — `unreleasedEntry` -> `present`; id coverage equals the AC1 list exactly (see Correctness)
AC9 — implemented — read-back under *Post-PASS checks*

## Correctness
No required findings.
- AC8 id audit: expanding the entry's named ids and ranges (E424-E428, E430, E446, E447, E449, E443a, E443b, E463-E466, E468-E519, E520-E546; E511 covers E511a-f) gives exactly the AC1 list: no named id outside it, no list id uncovered. The entry correctly avoids the spec draft's ranges that would claim E429 (shipped v4.21.0) and E467 (merged into E466), and says so for E467 (`CHANGELOG.md:52`).
- Spot-checked bullet text against backlog row titles for E424-E428, E430, E443a/b, E446, E447, E449, E480, E481, E520, E521, E532-E546: each bullet matches its row.
- recommended: AC8 asks the entry to state there are no upgrade-blocking changes; the entry states it in substance (`CHANGELOG.md:20-22`: `schema_version`, state file formats and `tw_*` tool set unchanged) but not in those words. A literal "No upgrade-blocking changes." sentence would make it explicit (the 5.0.0 entry, which had such changes, names them under its own "Upgrade notes" heading). Not blocking.
- optional: the conductor bullet (`CHANGELOG.md:45`) names no ticket id; the id is covered by the E468-E519 range heading, so coverage is unaffected.

Tests: no test was written (evidence-only cut); `qa_reports/tests_release-cd-v5.1.0.md` maps AC1-AC9 to command scenarios with verbatim proofs and R1-R7 runnability notes, all accurate when executed. No scenario missing. Coverage measurement: not applicable (no new or modified source file).

## Quality
No findings. The entry follows the grouped-heading style of the `[5.0.0]` entry.

## Architecture
No architecture spec for this feature; no code or layering change.

## Security
No findings. No code change; `npm audit` shows no HIGH/CRITICAL advisory.

## Performance
No findings. No code change.

## Verdict
APPROVED — every AC proof AC1-AC8 holds when executed, and the CHANGELOG entry's ticket coverage equals the 99-id release list exactly.

## Post-PASS checks

Run after the PASS write (2026-12-08T02:41:52.856Z).

- AC9 — `tw_get_state` read-back — `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.1.0`, `review_verdict APPROVED`, `completed_tasks [T-RELCD10-01, T-RELCD10-02, T-RELCD10-03]` — pass. `tw_complete_task` marked all three ids `[x]`.
- AC7 (post-PASS half), attempt 1 — detached-HEAD worktree of `dbe527a2` (outside the repo) with the working-tree `handoff.md` and `CHANGELOG.md` copied in, `node_modules` symlinked: `release.mjs start --bump minor --tickets <99> --work-dir <empty scratch dir> --dry-run` ended `RELEASE_STOP WRONG_BRANCH: on HEAD at dbe527a2…, expected main`, exit 10. `start` requires branch `main` (`requireBranch`, `scripts/release.mjs:330-335`), so a detached worktree cannot reach the PASS check. Worktree cleaned (copied files restored with `git checkout`, symlink removed via Node `fs.unlinkSync`) and removed with `git worktree remove` (no `--force`).
- AC7 (post-PASS half), attempt 2 — scratch clone of this repo on branch `main`, `origin` re-pointed to the GitHub remote and fetched, `main` tracking `origin/main`, both at `dbe527a2`; same two files copied in, `node_modules` symlinked; same command with a fresh empty `--work-dir` — ended `release: start DRY-RUN OK (v5.1.0) — nothing changed`, exit 0 (passed through pre-checks, s1 PASS precondition, s7 version writes incl. CHANGELOG, s8-s10, s11). Clone removed via Node `fs.rmSync`. — pass
- recommended (spec, not this diff): AC7's proof wording "in a detached HEAD worktree" cannot work as written because `start` rejects a detached HEAD; the human's real post-merge dry run on `main` is unaffected. Worth correcting in the next release-gate spec template.
