# Review — E718, model, effort and deny rules of the opened windows

covers: T-E718-01, T-E718-02, T-E718-03, T-E718-04, T-E718-05, T-E718-06, T-E718-07, T-E718-08

## Summary
Adds the config key `launchOptions` (model and effort per kind of window) and Claude Code deny rules to every window that the lane launcher or the conductor opens, with the tests, the config guide, the architecture map and one verification line of E701; diff `6272c845...HEAD`.

## AC Completeness
S1 — implemented — `tools/lane-launch.ts:699-705`, `tools/lane-launch.ts:1215`, `tools/conductor.ts:320-324`
S2 — implemented — `tools/lane-launch.ts:702-703`
S3 — implemented — `tools/config.ts:148-169`, `tools/lane-launch.ts:1383`, `tools/conductor.ts:322`
S4 — implemented — `tools/lane-launch.ts:702-704`
S5 — implemented — `tools/lane-launch.ts:685-701`; the 19 rules are the ticket's, in its order, and none names `git merge`
S6 — implemented — `tools/conductor.ts:316-318`
S7 — implemented — `docs/config.md:58`, `docs/config.md:393-396`, `docs/config.md:402-430`, `docs/config.md:592`
S8 — implemented — `docs/agent-map.md:177`; the 31 citations into the three changed source files point at the lines they meant
S9 — implemented — `docs/tickets/E701.md:62`
S10 — implemented — the five re-baselined files expect the new command and no title in them changed; the other tests that call `launchCommand` are unedited

## Correctness
ok

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is met and each has a test or a command that checks it, and no finding blocks it.

Notes on the review:

- Copy: `launchOptionUnusable` in `tools/lane-launch.ts:98` is byte-identical to the spec's text. The spec has no visual tokens and no design file. The diff adds no code comment.
- Test sensitivity, tried in scratch copies: without the line that names an unusable kind, S3 fails; without the `git clean` rule, S5 fails; unedited, all six new tests pass.
- The git line of `docs/agent-map.md` cites `content/const-15-core-tail.md:12` and `:20` apart instead of `:12,20` together: accepted. Both lines are still cited, each beside the rule it carries, and that file is not changed here, so the pairing of citations is not affected.
- `docs/config.md` says that a window opened by hand gets no deny rules: accepted. It is true, because such a window does not go through `launchCommand`, and the spec's Decisions ask for the sentence.
- Line coverage was not measured: the suite runs without a coverage tool.
- Builder and reviewer ran on the same model tier, so shared blind spots are possible.
