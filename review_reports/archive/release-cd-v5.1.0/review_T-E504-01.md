# Review — T-E504-01 (feature e504-hyphen-ticket-id)

## Round 1 — APPROVED — by code-reviewer

covers: T-E504-01, T-E504-02

## Summary
- T-E504-01 (qa-engineer): new `test/e504-hyphen-ticket-id.test.mjs`, one top-level test per scenario S1–S6 plus a near-miss / oversized-input boundary test.
- T-E504-02 (sr-engineer): `TICKET_ID_RE` in `tools/lane-paths.ts` gains a second alternative `[a-z]+-\d+`; `dist/tools/lane-paths.*` rebuilt; `docs/install.md` slug bullet gains the `ABC-123-…` example.
- Every touched path is in the ticket's allowed paths (plus lane bookkeeping: spec, qa_reports, .current/e504). No other file changed.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/lane-paths.ts:112 (second alternative); test S1 green.
- S2 — implemented — first alternative unchanged and tried first; 12 replicated RESOLVE_LANE_NAME_CASES + 4 ticket cases green.
- S3 — implemented — resolveCurrentLane reuses TICKET_ID_RE after the feat/ prefix (tools/lane-paths.ts:275); test S3 green.
- S4 — implemented — no bin/ change needed; real CLI start/finish test green.
- S5 — implemented — tasks-lane-migrate routes headings through resolveLaneName; test S5 green.
- S6 — implemented — docs/install.md:224; ticket grep -F command exit 0.

## Correctness
No required findings.
- Tests: each scenario's test fails on the base resolver. Negative control (a copy outside the worktree with base `dist/tools/lane-paths.js` and `docs/install.md`): exactly the 11 manifest entries red (S1 parent + 4, S2 parent + e-12, S3, S4, S5, S6), 16 others green. Assertions are exact equalities / exact stdout line / file-placement checks, none loose.
- S2 replication matches `test/lane-paths.test.mjs` RESOLVE_LANE_NAME_CASES value for value (12 cases).
- S4 drives `bin/agc-init.mjs` through the real CLI (start with default path, `lane: abc-123` last line, finish `ABC-123 --abandoned` exit 0 and worktree removed), as the integrator asked.
- Regex semantics checked by hand: `e163-2-fix` → first alternative `e163`; `abc-123x-fix` fails both (terminator); `ABC--123`, `ABC-123_x`, `../ABC-1` stay `_legacy`; capture is `[a-z0-9-]`, lower-cased, satisfies SAFE_LANE_RE.

## Quality
- recommended — `agc check — comments` reports tools/lane-paths.ts:104 long-block 8 lines (limit 7) and file high-ratio 39.8%. The ratio is pre-existing; the block grew 5 → 8 lines. Kept: the added lines state the alternative-ordering invariant (why existing ids resolve unchanged), which is the load-bearing WHY for S2; one line over the limit is not worth a round.
- Test file follows the repo's scratch-repo / after-hook conventions.

## Architecture
No architecture spec. The change stays in the single owner of the pattern; no consumer edited, as the spec's Out of Scope requires.

## Security
No findings. The capture can now contain `-` but never `/`, `.` or whitespace, and SAFE_LANE_RE already admits `-`; boundary test covers path-like and whitespace inputs. No secrets, no absolute local paths in tracked changes (grep of the diff for home paths: none).

## Performance
No regression. Anchored regex, each alternative has one quantifier per character class with a disjoint separator, so a failing match backtracks linearly. Boundary test (100k letters + 100k digits + `!`) and the existing AC6-PERF test in test/lane-paths.test.mjs both green in the full suite.

## Verdict
APPROVED — all six scenarios met with tests that fail on base and pass on HEAD, existing results unchanged, dist matches a fresh build, full suite 5201/5204 (0 fail, 3 skipped).
