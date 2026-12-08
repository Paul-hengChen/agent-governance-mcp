# Review — T-E543-01

covers: T-E543-01, T-E543-02, T-E543-03, T-E543-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Two one-line content edits: the coord-03 Feature-Scope Gate parenthesis now names the release-engineer closing write as a lease release; the skill-pm Cut bullet adds the extensionless tracked-root-file case to the `touches` path rule.
- Tests: new `test/e543-coord-lease-pm-path-rule.test.mjs` (S1, S2, S3, on the prompts the server builds); re-baselines of `NEW_PAREN` (e517), `PM_CUT_BEFORE` (e499), one compose golden line, and two caps (teamwork 20223, skill-pm 5289) at zero headroom with one E543 history line each.
- Scope: `git diff --stat 8936553e...HEAD` has 14 files; `node scripts/fanout.mjs check specs/fanout-doc-audit.md e543 --base 8936553e` reports 0 out of bounds (exit 0). The ticket edit touches only its Verification: lines.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — content/coord-03-core-fallback.md:11 (coord.lease-release-close after the batch-stop exception; PASS, batch stop, FEATURE_LEASE_HELD, 30-min TTL, separate git worktree kept)
- S2 — implemented — the clause occurs once in content/coord-03-core-fallback.md and once in the served teamwork prompt (test S2)
- S3 — implemented — content/skill-pm.md:35 (pm.cut-path-paren present once)

## Correctness
No findings.
- The clause matches `isReleaseClosingWrite` in gates/feature-lease.ts:32-45 condition for condition: `last_agent === "release-engineer"`, `status === "In_Progress"`, and `next_role === "pm"` or `/^Released v/` on `pending_notes[0]`. `isFeatureLeaseHeld` returns false on it (:56-58), so "frees the lease" is accurate.
- Copy audit: coord.lease-paren and pm.cut-path-paren each grep exactly once in their content file, byte-identical to the spec Copy / Strings table.
- Tests: S1 checks the served lease paragraph holds the clause byte for byte, in position (`BATCH_STOP + COORD_CLAUSE + ")"`), plus the five kept markers; S2 counts the clause once in the whole prompt and once in the paragraph; S3 checks the old rule, the new clause, and that the two share one parenthesis. Each fails on the pre-edit content (expected-red manifest, confirmed by the qa red run). The no-path / no-ticket-id checks run against the spec constant, which the byte-for-byte include then ties to the served text, so they cover the served clause.
- Named tests (4a): the three Verification: titles match the test titles in the file exactly.
- Re-baselines keep their assertion kind: `NEW_PAREN` is still a count-in-served-prompt constant, `PM_CUT_BEFORE` is still a whole-bullet equality pin, and the caps are still `<=` with title = assertion = measured value (E517 S3 and E516 S5 confirm zero headroom). Only skill-coordinator-monolith.txt changed among the goldens, by one line.

## Quality
- optional — test/e499-batch-rebaseline.test.mjs:59 and test/e517-coord-batch-stop-lease.test.mjs:34-35 add a re-baseline provenance comment beside the pinned constant, in the style of the existing comments. Kept: one line, states why the constant moved.
- No other findings. The new test follows the E517 `served()` helper pattern and cleans up its temp workspaces in `after`.

## Architecture
No architecture spec for this feature (content-only change). No layering change; the gate is read only.

## Security
No findings. Neither added sentence holds a repository path or ticket id (content/** ships to adopters). No code paths changed. No absolute home or temp paths in the evidence, spec or test files (grep).

## Performance
No findings. The context cost is +46 ~tok on the teamwork bundle and +24 ~tok on skill-pm, measured and capped. No runtime code changed.

## Verdict
APPROVED. Both sentences are byte-exact to the spec and faithful to the gate, every scenario has a real test on the served prompt, the re-baselines are measured with zero headroom, and the full suite is green (5238/5241, 0 fail, 3 skipped).
