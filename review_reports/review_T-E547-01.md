# Review — T-E547-01

covers: T-E547-01, T-E547-02, T-E547-03, T-E547-04, T-E547-05

## Round 1 — APPROVED — by code-reviewer

## Summary
- `finish --shipped` now harvests only `specs/` (`SHIPPED_EVIDENCE_DIRS = ["specs"]`, bin/agc-init.mjs:1633). With tracked reports, it `git rm`s the first-level `qa_reports/` and `review_reports/` files on `--base` whose name holds the ticket id as a token. The removal goes into the lane-close commit, or into a commit of its own when the run makes no lane-close commit (an alreadyClosed re-run, or nothing of the close is tracked).
- Text changes: coord-03:17, both `agc check` warning tails, the usage `--shipped` paragraph, docs/lane-protocol.md:44/47/48, docs/install.md steps 2/4/5. Golden and teamwork cap re-baselined downward (20223 -> 20198).
- Tests: a new test/e547-finish-deletes-reports.test.mjs (S1, S2, S2 untracked-ledger, S3, S3a, S4) and re-pinned e213/e351/e385/e130 assertions.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — bin/agc-init.mjs:1633 (SHIPPED_EVIDENCE_DIRS); test S1, e213 AC6/AC8/AC10/AC12/AC17a
- S2 — implemented — bin/agc-init.mjs:3405-3420 (planShippedReportRemoval), :4164-4180 (removal in the lane-close commit's pathspec), :3449-3462 (own commit)
- S3 — implemented — bin/agc-init.mjs:3450 (an empty set is a no-op); :4194 prints only when the set is non-empty
- S3a — implemented — bin/agc-init.mjs:4689-4712 (assertPrimaryWritable runs when the set is non-empty; commitReportRemoval on the alreadyClosed branch)
- S4 — implemented — content/coord-03-core-fallback.md:17, bin/agc-init.mjs:1125/1129
- S5 — implemented — the coord-03 paragraph is shorter; cap 20198, measured equal; context-budget 55/55
- S6 — implemented — full suite exit 0 (see the judge report)

## Correctness
No required findings.
- Tests (step 4/4a): every automatable scenario has a test whose full title matches its ticket `Verification:` line. Each test drives the real CLI in a temp repo, and its assertions would fail on a wrong outcome: S2 checks that exactly one commit removes the three files, that it is the lane-close commit (it carries `tasks.md`), that the E120 and `review_merge-abc1234` survivors stay tracked, the removed-line, and a clean tree afterwards. S3a forces the alreadyClosed state with a real first run and then asserts the own-commit subject. The extra "S2 (untracked ledger)" case covers behaviour the spec fixes at the cut ("rels is empty"), not new behaviour, and it is listed in the tests report. The e213 re-pins keep the specs/ harvest, refusal and symlink coverage (AC9 and AC17b moved under `specs/`), so the specs/ path did not lose coverage.
- Expected-red manifest: all 19 entries are green after the build, and nothing outside the manifest is red.
- Ordering: the removal plan (`ls-tree <base>^{commit}`, read-only) is computed before the first mutation and before assertPrimaryWritable. assertPrimaryWritable proves the paths are clean in the primary checkout, so `git rm` cannot hit a dirty-file refusal, and `git checkout HEAD -- <removal>` is a lossless rollback.
- Rollback: a failed `git rm` restores before `fail()` (gitRmReports). A failed commit restores through `reportsRemoved` in rollback. In the own-commit path a failed commit restores, then throws.
- `--abandoned` is unchanged. `ticketTokenRe` (bin/agc-init.mjs:2848) returns the same non-global, case-insensitive regex that planAbandonEvidence built inline, so `.test()` keeps no lastIndex state. e180/abandoned suites are green.
- `review_merge-*` is never selected: the token must be bounded by `_ . -` or the name edge, so a merge review with no ticket id cannot match. S2 asserts this.
- Disclosed decision `--literal-pathspecs` on the lane-close commit: accepted. The `rels` are literal repo paths (`tasks.md`, `.current/<lane>`, `.current/history/...`), and literal pathspecs still match directory prefixes, so the existing pathspec behaves the same. It also stops a ticket id with glob characters from widening the removal. The tracked lane-close tests (e213, agc-feature-finish-history) are green.

## Quality
- recommended: docs/lane-protocol.md:47 was edited although the spec's Copy / Strings table does not list it. Accepted: the ticket Context says "The text that says `finish` keeps the evidence changes to match", and :47 ("由上面的 finish 收割帶進 primary") would otherwise state behaviour that no longer exists. The edit narrows it to `specs/` and keeps the no-symlink rule. It is not a new user-facing string. A future cut should list every line it expects changed.
- Comment check (5d): the comments added at bin/agc-init.mjs:1627-1632, :2845-2847 and :3401-3448 are short and give the reason. Two `agc check — comments` long-block warnings touch the diff, and both are kept:
  - bin/agc-init.mjs:1041 (10 lines): the block was already 10 lines on base. The diff only reworded its first sentence (same line count), so this is not a new warning. optional: the rewrap left a short line at :1043 ("the lane runs. So an absent dir, a real").
  - bin/agc-init.mjs:2838 (10 lines): new. The old 7-line planAbandonEvidence header now runs straight into the new 3-line ticketTokenRe comment because no blank line separates them. Each comment is within the limit on its own, so this does not justify another round. recommended: put a blank line before the ticketTokenRe comment.
- Copy audit (5a): e547.removed-line, e547.own-commit-msg, e547.check-warning-tail (both warnings), e547.coord03-17 (byte-identical to the golden and the S4 pin), e547.usage-shipped, e547.lane-protocol-44, e547.lane-protocol-48 and e547.install-finish all match the spec.

## Architecture
No architecture spec. The change stays inside the `finish` flow: one read-only planner next to planPendingApply, and the commit join inside executeLaneClose's existing pathspec commit. This matches the spec's "Behaviour fixed at the cut". The token rule is shared, not copied. The no-symlink rule is kept in coord-03, lane-protocol and both warnings.

## Security
No findings. Every git call uses argv arrays (no shell). Removal paths come from `ls-tree -z` (no quoting) and are passed with `--literal-pathspecs` after `--`. The ticket id is regex-escaped. No absolute paths in the lane's reports (grepped qa_reports/*e547*, specs/e547-*.md, this file).

## Performance
No findings. One extra `git ls-tree` per `finish --shipped`, first level only. The removal is one `git rm` and at most one commit. No regression.

## Verdict
APPROVED. Every scenario S1-S6 is built and tested on the public CLI, the full suite and the context budget pass, `--abandoned` is unchanged, and the cap only went down.

Coverage: no line-coverage tooling runs over `bin/agc-init.mjs` (plain .mjs CLI driven by spawned processes), so coverage was not measured. The new planner and both commit paths are exercised end-to-end by S2, S2-untracked and S3a.
Same-model note: sr-engineer, qa-engineer and this judge all ran on opus (per the dispatch pins), so same-model bias is possible.
