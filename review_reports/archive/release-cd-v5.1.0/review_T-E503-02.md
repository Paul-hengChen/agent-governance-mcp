# Review — T-E503-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds the exported `resolveTargetRef()` and `ResolvedTarget` in `tools/fanout-manifest.ts:2084-2121`. It is one resolver rule (spec constraint 1) used by both `checkLane` and `collectFacts`.
- `tools/fanout-handoff.ts`:
  - Every fact now names the bare branch.
  - Adds `ORIGIN_ONLY_FACT` / `LOCAL_CREATED_REASON` (Copy strings).
  - The origin relation compares the local `<b>` with `origin/<b>` when the commit came via origin.
  - lane-status counts against the resolved sha.
  - `movedReason` strips one `origin/` and handles R8.
- `dist/` was rebuilt for exactly the two modules. No file outside the allowed paths changed.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — tools/fanout-handoff.ts:285-290 (resolve), :323-325 (ORIGIN_ONLY_FACT), :365 (baseRef = resolved sha)
AC S2 — implemented — tools/fanout-manifest.ts:2152-2155 (base := resolved.ref)
AC S3 — implemented — tools/fanout-manifest.ts:2111-2116 (origin/ prefix → bare name); tools/fanout-handoff.ts:289
AC S4 — implemented — tools/fanout-manifest.ts:2117-2118 (direct resolve wins); tools/fanout-handoff.ts:323 (localSha = targetSha when not via origin)
AC S5 — implemented — tools/fanout-handoff.ts:560-563 (R8 reason, 561-562), :554 (bare compare on closing annotation)
AC S6 — implemented — tools/fanout-handoff.ts:546, :554, :568 (`bareBranch`); the legacy `origin/origin/` value is not covered, so it stays DIFF
AC S7 — implemented — the messages are unchanged: `targetNotFoundMessage(writtenTarget, …)` and `baseNotFoundMessage(ref, …)` still get the target as written
AC S8 — implemented — tools/fanout-handoff.ts:323 (`localBranch(target)` vs originSha)

## Correctness
No required findings.
- Spec Design constraint 2 vs the ticket (point raised upstream): constraint 2 says `目標分支對 origin` "compares the target commit with `refs/remotes/origin/<name>` as today". Read literally for S8, that compares origin with itself and prints `一致`. The ticket wins here:
  - The ticket's Copy / Strings section says "computed for the bare name `<b>`: the local `<b>` against `origin/<b>`".
  - Ruling R11 says the same.
  - S8 says `本機落後 1`.
  - The spec's own Copy table row `fact.origin-relation` repeats the ticket wording, and constraint 2 itself cites R11.

  So the spec is internally inconsistent, and the implementation follows the contract. Impact: the spec is a build artifact, and no adopter reads it as normative. Tier: recommended (doc-only). Fix constraint 2's wording to "the local `<name>` (or the target commit when not resolved through origin) against `refs/remotes/origin/<name>`" if the spec is kept. This is not a contract defect, because nothing the code does contradicts an approved artifact.
- `checkLane` keeps the REF_INVALID check before resolving, so `-x` / whitespace bases still never reach git. `collectFacts` keeps its guard expression unchanged.
- optional: `resolveTargetRef("origin/<b>")` reads `refs/remotes/origin/<b>` directly. Before, `rev-parse origin/<b>` could also have matched a local branch literally named `origin/<b>` (refs/heads takes precedence in DWIM). That is a pathological naming, and it is consistent with R2.
- optional: `--target origin/trunk~1` gives name `trunk~1`. That is no worse than before, and it is out of scope.
- Spot-checked the paths that should not change:
  - A sha or tag target is not via origin, so `localSha = targetSha` and `origin/<sha> 不存在` as today.
  - A local target gives today's relation.
  - The R8 branch fires only when the recorded value is exactly `ORIGIN_ONLY_FACT(c.target)` and `refs/heads/<target>` now resolves.

## Quality
No findings. `commitOf` repeats the private `refOk` / handoff `resolveCommit` pattern (three similar 5-line helpers). Constraint 5 explicitly allows this, so `check` does not load the handoff module. The new comments are one line each and say why (5d: no comment to trim).

## Architecture
No architecture spec. Constraint 5 is respected: the resolver lives in `fanout-manifest.ts`, and `fanout-handoff.ts` imports it, not the other way round. Constraint 6 is respected: `lane-status.ts`, `scripts/fanout.mjs`, the launcher and the conductor are untouched (verified with `git diff --stat`).

## Security
No findings. Refs reach git only through argument arrays (`gitOut` / `git`). The existing `-`-prefix and whitespace guards run before any resolve. No new input crosses a trust boundary.

## Performance
No findings. At most two more `rev-parse` calls per invocation (the origin fallback and the local-branch lookup), with no loop.

## Verdict
APPROVED — the implementation meets S1–S8 and the ticket's Copy strings, and it stays within the allowed paths. The one spec-wording inconsistency (constraint 2 vs R11) is recommended, doc-only.
