# Review — T-E505-01

covers: T-E505-01, T-E505-02, T-E505-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature e505-wave-done-prs, diff `9b7f1be3...HEAD`: the conductor's wave-done first item accepts a `, #`-separated list of pull requests; each distinct number is judged on its own; `--pr-confirmed` confirms every listed number; integrator and conductor SOPs state the list form and the plural.
- T-E505-01 (this file's primary id): new `test/e505-wave-done-prs.test.mjs` (S1–S9) and re-pins of e466-integrator-sop S8 (+ fixture `test/fixtures/e466/integrator-relaunch.expected.md`), E490 S8 and e443b A2-19.
- Scope: every changed file is in the ticket's allowed paths or the lane's owned files (`.current/e505/**`, `qa_reports/`, `specs/e505-*`); `docs/tickets/E505.md` changes only its `Verification:` lines. `test/fixtures/e466/harness.mjs` untouched; `test/fixtures/e466/skill-conductor.expected.md` not recreated.
- Full suite on a clean tree: 5251 pass / 0 fail / 3 skipped of 5254. Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/conductor.ts:673-686 (per-number loop); test S1
- S2 — implemented — tools/conductor.ts:683-685 (unmet number's factPr only); test S2
- S3 — implemented — judgePr under `pr-open` per number; test S3
- S4 — implemented — FIRST_ITEM_RE single-number form still matches (tools/conductor.ts:334); test S4
- S5 — implemented — tools/conductor.ts:674-677 (`prConfirmed` per number, `continue` before judgePr); test S5
- S6 — implemented — regex refuses any separator other than `, #`; existing factReport path; test S6
- S7 — implemented — content/skill-integrator.md:107, content/skill-conductor.md:16-17; test S7
- S8 — implemented — unverifiable prints prUnverifiable and is not replied; facts still replied; test S8
- S9 — implemented — `[...new Set(listed)]` (tools/conductor.ts:346); test S9

## Correctness
Tests (T-E505-01):
- Every scenario has exactly one test whose title equals the ticket's `Verification:` line (step 4a checked for S1–S9). Assertions are tight: host calls recorded per number in call order (`asked`), the S2 reply compared verbatim, S5 asserts zero host queries and exactly the two confirmed lines in order, S8 asserts the reply names #256 only and #257's unverifiable line goes to stderr.
- Negative control (scratch copy outside the worktree, `dist/tools/conductor.js` from base 9b7f1be3): S1, S2, S3, S5, S8, S9 fail; S4, S6 pass (backward-compatible behaviour, correct); S7 passes there only because the copy kept the new SOP text — its red-before is recorded in the expected-red manifest.
- C1 held: titles of e466-integrator-sop "S8: …" and "E490 S8: …" are byte-unchanged; only literals moved. C4 held: per-number `prState` map is local. C5 held: S7 reads only the `## Loop` and `## Stage 3 — Dispatch` sections, never `## Limits`.
- Coverage: no line-coverage tooling runs in this suite; not measured. Every new branch in the conductor change (list parse, unsafe integer, dedup, confirmed loop, unverifiable, unmet, met) is exercised by S1–S9.

Implementation: no findings (see review_T-E505-02.md, review_T-E505-03.md).

## Quality
- optional: the test file header comment (test/e505-wave-done-prs.test.mjs:1-20) is long; it states the contract the file pins, consistent with neighbouring e466/e490 test headers. Kept.

## Architecture
No architecture spec (no architect hop); spec Design decisions 1–6 are followed exactly.

## Security
No findings. S6 covers hostile first items (`#$(rm -rf ~)`, oversized number); the parser only yields safe integers that are passed to the existing `prState` seam. No absolute paths or host URLs in new text (C7, grep of added lines).

## Performance
No findings. One host query per distinct number; list length is human-authored and tiny.

## Verdict
APPROVED — all nine scenarios implemented and tested with sound assertions; scope and constraints C1–C7 held.
