# Review — T-E564-01

covers: T-E564-01, T-E564-02, T-E564-03, T-E564-04, T-E564-05, T-E564-06

## Round 1 — APPROVED — by code-reviewer

## Summary
`agc feature finish --shipped` deletes, on `--base`, the first-level specs the lane's own first-parent non-merge commits added after the recorded `base-sha` (never `specs/fanout-*.md`), in the same commit as the E547 report removal; drops the `specs/archive/<t>/` harvest; knowledge mode skips unseeded first-level specs; usage text, comments and three docs updated (bin/agc-init.mjs, docs/install.md, docs/lane-protocol.md, docs/config.md, 7 test files).

## AC Completeness
AC S1 — implemented — bin/agc-init.mjs:3440 planShippedSpecRemoval; joined at :4741-4747, :4252-4264, :3505-3524
AC S2 — implemented — bin/agc-init.mjs:2564 isLaneAddedSpecRel (fanout excluded), :3448 `--diff-filter=A` (changed specs never in the set)
AC S3 — implemented — no file-name rule; set comes only from git log; printReportRemoval prints the spec line only for a non-empty set (:3466)
AC S3a — implemented — bin/agc-init.mjs:3448 `--first-parent --no-merges`
AC S4 — implemented — bin/agc-init.mjs:3446-3452 (unknown or failing log -> empty set), line at :4775-4780
AC S5 — implemented — SHIPPED_EVIDENCE_DIRS and the --shipped planEvidenceHarvestOutsideKnowledge/applyIgnoredEvidenceHarvest call removed; isFinishOwnPath archive clause removed (:2759)
AC S6 — implemented — bin/agc-init.mjs:2604 (--shipped only, unseeded, first level, not fanout)
AC S7 — implemented — usage text :1496-1526; docs/install.md step 5 + knowledge bullet, docs/config.md:261, docs/lane-protocol.md:44,46,47

## Correctness
ok — tests: each of S1–S7 has a test on the CLI whose assertion fails on a wrong outcome (S1/S3a assert the removing commit and its contents, S2/S3/S4 assert no specs/ deletion in any commit of the run, S6 asserts bytes); the e213/e447/e547/e351 re-baselines match S5/S6. S7 docs half checked by command (see AC Execution Log): positive sentence present in all three docs, no un-negated `specs/archive` sentence; the same command exits 1 on the base docs (negative control).
ok — manual probes in scratch repos: the no-tracked-close path makes one own commit `chore(lanes): remove reports and specs of lane e12 (shipped)` deleting both; a re-run after a refused worktree remove finds the spec already gone and removes nothing; a dirty lane spec in primary is refused by assertPrimaryWritable with nothing applied.
optional — bin/agc-init.mjs:4776-4779 — when the record exists but `git log <sha>..` fails, the line still says "(no .current/<t>/base-sha record)"; the spec sanctions this exact line for both cases, so kept.
optional — bin/agc-init.mjs:3448 — a lane that rebased onto, or fast-forwarded, the target branch would count the target's spec-adding commits as its own; outside the protocol (base-fix merges are `merge --no-ff`), noted only.

## Quality
optional — bin/agc-init.mjs:2568 — agc check comments: long-block 11 lines; pre-existing 9-line block, E564 adds 2 lines describing the new skip; kept (describes WHAT the plan does).
optional — test/e564-finish-deletes-specs.test.mjs:1, test/e564-shipped-specs-not-copied.test.mjs:1 — agc check comments: long-block 10/9 lines; test-file headers in the repo's established style (ticket, scenarios, why); kept. bin/agc-init.mjs:1041, :4327 and the e447-mode-off/e547 header warnings are pre-existing blocks the diff shortened or reworded, not grew.
optional — bin/agc-init.mjs:3486 — `gitRmReports` / `restoreReportRemoval` / `commitReportRemoval` names now also carry specs; renaming is churn, left.

## Architecture
ok — spec set rides every path the E547 report set uses (precondition, lane-close commit, own commit, rollback); read-only planning before first mutation; --abandoned untouched (shared harvest helpers kept for it).

## Security
ok — git called via execFile arg arrays, `--literal-pathspecs` on commit, `-z` parsing; paths come from git, filtered to `specs/<name>`.

## Performance
ok — one `git log` and at most one `ls-tree` per finish.

## Verdict
APPROVED — all eight scenarios are implemented and pass, the full suite is clean, and no finding blocks.
