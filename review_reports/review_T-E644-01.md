# Review — T-E644-01

covers: T-E644-01, T-E644-02, T-E644-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
The comment scan of `agc check` now flags every added comment line outside directives, shebangs and license headers; the ratio and long-block rules, their tests and the scanner's own comments are gone (`git diff origin/main...ddc03284`, 18 files, 0 out of bounds per the fan-out check).

## AC Completeness
S1 — implemented — tools/comment-scan.ts:90, :155; test/e258b-comment-scan.test.mjs:102
S2 — implemented — tools/comment-scan.ts:47-74; test/e258b-comment-scan.test.mjs:115
S3 — implemented — tools/comment-scan.ts:83-86; test/e258b-comment-scan.test.mjs:123
S4 — implemented — `commentLimits` keeps three fields (tools/comment-scan.ts:10), no ratio or block code left; test/e258b-comment-scan.test.mjs:131
S5 — implemented — the ticket's command lists nothing and exits 0
S6 — implemented — the build leaves dist/ unchanged and the full suite is clean
S7 — implemented — tools/comment-scan.ts:56-66; test/e258b-comment-scan.test.mjs:143
S8 — implemented — tools/comment-scan.ts:68-74; test/e258b-comment-scan.test.mjs:151
S9 — implemented — tools/comment-scan.ts:83-86; test/e258b-comment-scan.test.mjs:160
S10 — implemented — lexers unchanged; test/e258b-comment-scan.test.mjs:167
S11 — implemented — tools/comment-scan.ts:34-42, :153-160, the summary matches the spec's Copy entry word for word; test/e258b-comment-scan.test.mjs:175
S12 — implemented — tools/comment-scan.ts:47-52; test/e258b-comment-scan.test.mjs:190
S13 — implemented — tools/comment-scan.ts:68-74 reads the whole file; test/e258b-comment-scan.test.mjs:226

## Correctness
required — tools/comment-scan.ts:49-50 — test defect: no scenario and no test covers a directive behind a longer opener. The code exempts `## noqa` and `## type: ignore` in Python and `///nolint` in Go, and flags `///go:build`. The spec's table allows "more `/` or `*`" for JavaScript, TypeScript and Swift and says nothing of the kind for Python and Go, so only the builder's entries in the ticket's decisions decide it. Changing `#+` to `#`, `\/\/+nolint` to `\/\/nolint`, or `\/\/go:` to `\/\/+go:` in the compiled scanner leaves all 50 tests of the four files green. The decisions are accepted as recorded (a tool reads such a line, and section 6 exempts what a tool reads). Needed: a scenario under `## Added during build` with its test, using those four forms.
required — tools/comment-scan.ts:54, :69 — test defect: no scenario and no test covers a line 1 that starts with `#![`. The code treats it as code, so a license comment under a Rust `#![allow(dead_code)]` is flagged, while a header above the attribute is exempt. That follows from the spec (only blank lines or a shebang may stand above the header), but dropping `(?!\[)` leaves all 50 tests green. Needed: a scenario with its test for both orders.
recommended — tools/comment-scan.ts:236 — findings are added one at a time so that a very large file does not break the scan. Checked: 349,000 comment lines (1,047,000 bytes, under the size limit) give 349,000 findings, and spreading them into one `push` throws a RangeError, which would turn the whole scan into "scan skipped". The code is right; putting the spread back leaves all 50 tests green. A case for it fits in the same round (S11 or the AC26 robustness test cover the neighbouring behaviour).
optional — tools/comment-scan.ts:60 — a line inside a longer block comment or docstring that itself starts with a directive form is exempt (`//go:generate` inside a Go `/* */`, `# noqa` inside a docstring). This is the spec's literal rule (the trimmed source line is matched), and the other lines of the same comment are still flagged, so the comment stays visible. Accepted as a known limit.

## Quality
optional — specs/e644-agc-check-comment-scan.md:19 — the scenario list stops at S11; S12 and S13 are in the ticket, which is the contract, with their `Added:` and verification lines. The spec's directive table also lacks the longer openers the builder decided for Python and Go.
recommended — tools/comment-tags.ts, tools/comment-lang-js.ts (`jsTags`), tools/comment-types.ts (`LangSpec.tags`) — the doc-tag rules have no reader and no test left. The spec records this and the files are outside this ticket's allowed paths; no later ticket of the plan removes them (E680–E682 and E688 only delete comments).

## Architecture
ok — exports match the spec's table; `bin/agc-init.mjs` calls `runCommentScan` as before; the languages, the lexers, the added-line collection and the exit code are untouched.

## Security
ok

## Performance
ok — one pass per file; the 1,047,000-byte probe takes about 0.1 s.

## Notes
- Test changes: the deleted tests were compared with the old files at b68a58ff. e258b AC4 (both), AC5 and both AC14b, e259 hash AC21–AC24 and e259 limits AC28 pin only the ratio, the block count, the limits or the doc-tag exclusion. AC6 and AC11 of e258b live on in S3 and S11. Every fixture still has a reader. The claim holds.
- Fault injection on a copy outside the worktree: 18 one-line faults in the compiled scanner. 10 turn a test red. 5 are the uncovered cases above. 3 change no outcome (`License` already matches `SPDX-License-Identifier`; the two `kind` checks in `directiveLines` only guard lines that are never flagged).
- Comment check: the diff adds no comment, and `agc check` prints no comments warning on this branch.
- With the ticket marked done in a scratch copy, the scenario checker resolves all 11 named E644 tests against this run's results file.
- Coverage of dist/tools/comment-scan.js from the four test files: 95.83% of lines; the uncovered lines are the two `catch` blocks (a file that cannot be read, an unexpected error).
- The tools named in the builder's decisions (flake8, ruff, pylint, coverage, pyright, mypy, golangci-lint) are not installed here, so those claims were not re-run.
- Test author, builder and judge are all pinned to opus: possible same-model bias.

## Verdict
CHANGES_REQUESTED — S1–S13 pass and the implementation is sound, but two decided behaviours have no scenario and no test, so the round goes to qa-engineer.

## Round 2 — APPROVED — by code-reviewer

covers: T-E644-01, T-E644-02, T-E644-03

## Summary
Since round 1 the lane added S14–S16 with one test each and reset the expected-red manifest to 0 entries; `tools/`, `dist/` and `bin/` are identical to `55d08c0f`. Reviewed at `7f5c90d1` over `git diff origin/main...HEAD`, 22 files, 0 out of bounds.

## AC Completeness
S1–S13 — implemented — as in round 1; the code is unchanged and each test passes again
S14 — implemented — tools/comment-scan.ts:49-50; test/e258b-comment-scan.test.mjs:236
S15 — implemented — tools/comment-scan.ts:54, :69; test/e258b-comment-scan.test.mjs:243
S16 — implemented — tools/comment-scan.ts:236; test/e258b-comment-scan.test.mjs:252

## Correctness
ok

## Quality
optional — specs/e644-agc-check-comment-scan.md:19 — still open from round 1: the scenario list stops at S11 and the directive table lacks the longer openers for Python and Go. The ticket, which is the contract, has both.

## Architecture
ok

## Security
ok

## Performance
ok — the 345,000-line test takes 1.8 s in the full suite.

## Notes
- Round 1 findings: both `required` ones are closed by S14 and S15, the `recommended` large-file case by S16. Each of the five faults that round 1 found uncovered now turns exactly one test red: the three opener faults S14, the shebang fault S15, the spread `push` S16. Run on a copy outside the worktree, together with six other one-line faults, all caught.
- The three new tests go through `agc check` only and compare the exact list of warnings, so a missing or an extra warning fails them.
- Still open from round 1, neither blocking: the `recommended` note on the doc-tag rules that have no reader left (`tools/comment-tags.ts`, `jsTags`, `LangSpec.tags`), and the `optional` note on a directive form inside a longer block comment or docstring (tools/comment-scan.ts:60).
- The four Copy entries of the spec match the scanner's strings word for word. The diff adds no comment to a code file, and `agc check` prints no comments warning on this branch.
- With the ticket marked done in a scratch copy, the scenario checker resolves all 14 named E644 tests against this run's results file.
- Coverage of dist/tools/comment-scan.js from the four test files: 95.83% of lines, the two `catch` blocks uncovered.
- Test author, builder and judge are all pinned to opus: possible same-model bias.

## Verdict
APPROVED — S1–S16 hold, the round 1 findings are closed by tests that fail on the faults they were asked for, and no finding blocks.
