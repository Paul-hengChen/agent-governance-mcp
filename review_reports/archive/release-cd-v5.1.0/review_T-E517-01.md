# Review — T-E517-01

covers: T-E517-01, T-E517-02, T-E517-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- `content/coord-03-core-fallback.md` line 11: the Feature-Scope Gate parenthesis now names the batch-stop exception (coord.lease-batch-stop), byte-exact to the ticket's Copy / Strings; the rest of the line is unchanged (word diff shows only `held)` -> the new tail).
- Baselines moved: `skill-coordinator-monolith.txt` (one line, the same sentence) and the teamwork bundle cap in `test/context-budget.test.mjs` (title and assertion 20161 -> 20177, one E517 history line). No other golden or cap changed.
- New `test/e517-coord-batch-stop-lease.test.mjs` covers S1 and the S3 structure check; S2 is the existing t-golden-byte-identity test.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — content/coord-03-core-fallback.md:11; test/e517-coord-batch-stop-lease.test.mjs (E517 S1)
S2 — implemented — test/fixtures/compose-golden/skill-coordinator-monolith.txt (only golden changed); test/skill-manifest.test.mjs t-golden-byte-identity green
S3 — implemented — test/context-budget.test.mjs teamwork cap title and assertion 20177, one `// E517 re-baseline:` line; re-measured 20177 by the E517 S3 test; S3 command 149/149 pass

## Correctness
No findings.
- Tests: S1 asserts the served `teamwork` prompt holds the new parenthesis exactly once, the old parenthesis and the old tail nowhere, and that the one line carrying both `**Feature-Scope Gate**` and `` `FEATURE_LEASE_HELD` `` holds it; it fails on any non-byte-exact edit. S3 checks title cap = assertion cap = re-measured size and exactly one E517 history line. Named-test check (4a): the ticket's S1 and S2 Verification titles exist verbatim in the named files.
- Judge-run checks: `git diff 21999284...HEAD -- test/context-budget.test.mjs test/fixtures/compose-golden/` shows only the teamwork cap title, assertion and one history line, and only `skill-coordinator-monolith.txt` among goldens. The em dash in the content is U+2014 followed by one space (grep count of the exact Copy string = 1).
- Copy audit (5a): coord.lease-batch-stop present byte-exact once in the source; no unlisted user-facing string added.
- Coverage: no line-coverage tooling applies to a markdown content edit; not measured.

## Quality
No findings. The history comment line follows the existing format of the E499/E514/E516 lines. Comment check (5d): the new test file's header and WHY comments explain non-obvious constraints (T-E77-02 history ban, the coord-07 label collision); kept.

## Architecture
No architecture spec (no module or data model change). Paths changed are all owned: the ticket's allowed paths, specs/e517-*, .current/e517/**, qa_reports/, and the lane's own ticket Verification line (lane protocol §3).

## Security
No findings. `content/**` addition cites no repo-only path and no bare ticket id. No absolute home or temp path in the test, spec, ticket, qa reports or lane state; `node --test test/e234-hygiene-scan.test.mjs` 20/20 pass at HEAD.

## Performance
No findings. +16 ~tok to the teamwork bundle, within the ruled re-baseline; no code change.

## Verdict
APPROVED — the content edit is byte-exact to Copy / Strings, both baselines moved by the measured amount only, and the full suite is green (5342/5345, 3 skipped, 0 fail).
