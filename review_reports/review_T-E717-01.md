# Review — T-E717-01

covers: T-E717-01, T-E717-02, T-E717-03, T-E717-04

## Summary
The install, HTTP, arming and config guides, the lane protocol, the agent map, one change-log line and one adapter template now describe the merged code; one new test; the folder with the applied patches is deleted. No code changes.

## AC Completeness
S1 — implemented — docs/install.md:5,25,34-35, CHANGELOG.md:9
S2 — implemented — docs/install.md:7,34-35,415
S3 — implemented — docs/install.md:123-138
S4 — implemented — docs/install.md:65-107
S5 — implemented — docs/install.md:150-151,202, docs/http-mode.md:68
S6 — implemented — docs/install.md:272,287,319
S7 — implemented — docs/install.md:207,220-230,522-524, docs/arming.md:15,61
S8 — implemented — docs/install.md:461-463
S9 — implemented — docs/install.md:471-483
S10 — implemented — docs/http-mode.md:12,32,35,39
S11 — implemented — docs/http-mode.md:3,54-61
S12 — implemented — templates/agent-adapters/claude.md:17, test/e717-adapter-guide-path.test.mjs
S13 — implemented — docs/config.md:37,608,610
S14 — implemented — docs/config.md:8,579-604
S15 — implemented — docs/config.md:392-393,562-575
S16 — implemented — docs/config.md:267
S17 — implemented — docs/config.md:40,44-60,422,560
S18 — implemented — docs/config.md:38-39
S19 — implemented — docs/config.md:184,555,680,706
S20 — implemented — docs/config.md:419
S21 — implemented — docs/lane-protocol.md:20, docs/agent-map.md:141
S22 — implemented — docs/agent-map.md
S23 — implemented — the folder is not in the index; the record beside it is

## Correctness
ok

## Quality
optional — docs/install.md:375 — "every rule that `--knowledge=local` added is kept" is followed by the full list, but with that flag the default placement also adds the `/CLAUDE.local.md` rule, which eject removes with the file. The same cell says so earlier, so a reader is not misled; "these rules that `--knowledge=local` added are kept" would be exact.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is met, the changed sentences agree with the code they describe, and no finding blocks it.
