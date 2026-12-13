# Review — T-E575-01

covers: T-E575-01, T-E575-02

## Round 1 — APPROVED — by code-reviewer

## Summary
`--relaunch <lane>` gains an acceptance branch for a lane whose every stopped ticket is `stopped — awaiting manual verification` with a `人類` `驗收 <id>` Decisions row (tools/lane-launch.ts, dist, script header), plus the integrator SOP paragraph and the lane-protocol 待人工驗收 bullet (T-E575-02); diff `66d6216c...HEAD`.

## AC Completeness
AC (S1) — implemented — tools/lane-launch.ts:828-838 (acceptance branch: close old window, render at rec.baseSha, acceptParagraph, `accepted` record marker), :593-594 (marker counts as relaunched in probeFinished, so only a new lane report finishes the lane), :725-731 (resume re-renders with re-read rows)
AC (S2) — implemented — tools/lane-launch.ts:751-763 (`acceptanceRows`: `人類` decider, prefix `驗收 <id>` followed by `：` or U+0020, last matching row)
AC (S3) — implemented — tools/lane-launch.ts:839 (no row → falls through to `refRelaunchStopped`, reworded per e575.ref-stopped at :116-117)
AC (S4) — implemented — tools/lane-launch.ts:829-830 (every stopped ticket must equal the exact awaiting-verification status, else no acceptance branch)
AC (S5) — implemented — content/skill-integrator.md:169 (e575.sop-accept verbatim, after the resume paragraph, inside 5a)
AC (S6) — implemented — docs/lane-protocol.md:69 (e575.lp-accept appended on the same line; byte-compared to the frozen literal; S6 command exit 0)

## Correctness
ok
recommended — test/e575-relaunch-accepted.test.mjs — no positive test of a multi-ticket accepted lane (e.g. one `done` + one accepted, or two accepted); by reading, `probeFinished`'s multi-ticket path finishes only on a report above the floor and `observe` never starts a next-ticket session (no unsettled ticket remains), so behaviour is sound, but it is untested.
optional — tools/lane-launch.ts:725-731 — if a `resume()` of an accepted record finds the acceptance rows gone (row edited away), it falls back to the bare rendered prompt, which would rebuild the tickets; same fallback shape `rulingRow` already has, so not new risk.

## Quality
ok
Comment check: the added JSDoc on `acceptParagraph`, `accepted?`, `acceptanceRows` and the extended `relaunch()` / `probeFinished` docs state contract, not history; kept.

## Architecture
ok
recommended — content/skill-integrator.md:190, tools/lane-launch.ts — the two-line insertion at :169 (where the spec places it) moves the C-IN2 line from :188 to :190 byte-unchanged, and lane-launch.ts line numbers shift; `docs/agent-map.md` citations such as `content/skill-integrator.md:188` and `tools/lane-launch.ts:446-452` now point two-to-sixteen lines off. `check:agent-map` exits 0 and the fan-out assigns citation re-pointing to E578 (wave 3), so this is expected, not a lane defect — listed so E578 picks it up.

## Security
ok

## Performance
ok

## Verdict
APPROVED — all six scenarios hold, tests are tight (byte-equal prompt, whole-token id, old-report-does-not-finish, every non-accepted stopped lane refused with no window/state write), constraints and floors hold, and the full suite is clean.
