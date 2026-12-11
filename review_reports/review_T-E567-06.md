# Review — T-E567-06

## Summary
`scripts/release.mjs` step7a now reads the index's staged removals over both report trees and the release spec (one `git diff --cached --diff-filter=D` call) and counts the root report ones in `ctx.removedReports`, so a prepare re-run after a post-7a stop no longer hands `qa_reports/` to step 8a-1's `git add --update` (commit 8a6087a8, 1 file, +15/-13).

## AC Completeness
S10 — implemented — scripts/release.mjs:446-450 (staged root reports join `tracked` -> `ctx.removedReports`; step8aStage:649-653 keeps them out of the plan)
S11 — implemented — same path; the plain re-run reaches the SPEC_REQUIRE stop instead of MUTATION_FAILED
S12 — implemented — same path; the re-run after the committed spec change exits 0
S1–S9, S13 — unchanged by this diff; green in the full suite
Ticket constraint "no test or expected value changes" — held: `git diff 875089a1 HEAD` touches no `test/` file and leaves `qa_reports/expected-red_e566-e567-release-spec.txt` unchanged.

## Correctness
ok — `stagedRemovals` returns any staged deletion under the pathspecs, but only `isRootReport` paths and the literal spec are taken (archive/ subfolder removals are ignored); staged paths are never in `toStage`, so nothing is staged twice; `git diff` does not error on an unmatched pathspec, so the new read cannot raise the bug it fixes; dry-run is consistent (the read runs, staged-removed files are already off disk so no `r.remove` stand-in, and step8aStage's `removed` set excludes them from the plan). `test/release-staging.test.mjs` step7a source constraints (no ls-tree / HEAD~1 / show / process.env / shell) pass. Independent verification: my own PATH git shim in $TMPDIR (exits 128 with newer git's message when an `add --update` pathspec matches no `git ls-files` entry). Pre-fix release.mjs (8a6087a8~1) in a copy outside the worktree: S10, S11, S12 fail with the exact CI text `MUTATION_FAILED: git add --update exited 128 — pathspec 'qa_reports/' did not match`, 3 mismatches logged. Fix: all 11 release test files (311 tests) pass under the shim, 0 mismatches logged.

## Quality
ok — the Step 7a doc comment now sits above step7a; the two added comments are one-line purpose and one 3-line why, both within comment discipline.

## Architecture
ok — change confined to step7a in the cut's allowed path `scripts/release.mjs`; step 8a-1 consumes `ctx.removedReports` as before.

## Security
ok — pathspecs are fixed tree names plus the `:(literal)` spec built from a `safeSegment` feature name; no shell.

## Performance
ok — one extra `git diff --cached` per prepare run; it replaces the previous spec-only call.

## Verdict
APPROVED — the fix removes the cause (staged root report removals missing from `ctx.removedReports`), the CI failure reproduces before it and is gone after it under an independent newer-git emulation, and no test changed.
