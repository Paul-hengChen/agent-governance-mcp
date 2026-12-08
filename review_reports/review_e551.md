# Review — e551

covers: e551

## Round 1 — APPROVED — by code-reviewer

## Summary
- `git()` helper in scripts/check-bookkeeping.mjs now passes `maxBuffer: 256 * 1024 * 1024` to `execFileSync`, so `git show <base>:docs/backlog.md` (1,396,882 bytes on origin/main) no longer throws and the id-order half of check (1) runs instead of being skipped.
- Two new tests in test/e299-check-bookkeeping.test.mjs (E551-S1, E551-S2) build a base backlog over 1 MiB and pin both the violation path and the accepted path, each asserting the skip note is absent.
- Scope: exactly the two allowed paths. Verdict: APPROVED.

## AC Completeness
AC Completeness: SKIP — no specs/e551.md (backlog-row-as-spec mini-chain)

Backlog row E551 outcome ("the base copy is read whole and the id order is checked") — implemented — scripts/check-bookkeeping.mjs:227; covered by E551-S1 (`--base` path) and E551-S2 (default lookup path).

## Correctness
No required findings.
- The fix addresses the cause (output limit of the git call), not the scenario input: it applies to every `git()` call (lines 273, 278, 285, 286, 310, 384), so no other read of the same helper can hit the same 1 MiB limit for files under 256 MiB.
- Tests: each scenario has one test on the public interface (the copied script spawned for real); each asserts the fixture base is > 1 MiB, so the precondition cannot drift silently. S1 asserts exit 1 with the exact violation text (line, id, max, 7-hex base sha); S2 asserts a clean exit AND absence of "id ordering not checked" on stdout+stderr, so the skip path cannot satisfy it. Assertions are tight.
- Negative control (scratch copy outside the worktree, HEAD version of the script): E551-S1 and E551-S2 fail; with the fix both pass.
- optional: the catch at scripts/check-bookkeeping.mjs:311 still maps any `git show` failure (including a future > 256 MiB backlog) to the misleading "no base commit found" note. Out of this ticket's scope; the ceiling is far above realistic sizes.

## Quality
- optional (§6 comment discipline): the new one-line WHY comment at scripts/check-bookkeeping.mjs:226 sits on the first line of the function body; §6 prefers a short warning at the head of the function. It is one line, says WHY, and is effectively at the head of a one-statement body, so it is kept. Moving it above `function git(args)` would be the strict reading.
- optional (§6): the 4-line block comment above the E551 tests (test/e299-check-bookkeeping.test.mjs:132-135) carries dated history ("about 1.4 MB on 2026-12-08") that also lives in the backlog row; the last sentence (padding holds no ticket rows) is the load-bearing part. Kept: module-level, WHAT/WHY only, matches the surrounding file's per-test WHY convention. `agc check` reported no comment warnings touching the diff.
- Naming (`E551_PAD`, `largeBacklog`) matches the file's helper style.

## Architecture
No architecture spec exists for this feature; layering unchanged (single helper option).

## Security
No findings. No new input crosses a trust boundary; `execFileSync` with an argument array (no shell) is unchanged; no secrets.

## Performance
No findings. `maxBuffer` is a ceiling, not a preallocation; the script now reads ~1.4 MB it previously discarded after an exception. Test fixtures write ~1.7 MB twice per test; e299 file runs in ~3 s total.

## Verdict
APPROVED — the fix removes the cause of the skipped id-order check, both scenarios are tightly tested and verified red without the fix, and only optional findings remain.
