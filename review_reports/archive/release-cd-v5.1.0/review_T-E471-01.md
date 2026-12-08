# Review — T-E471-01

covers: T-E471-01, T-E471-02, T-E471-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature `e469-ticket-bookkeeping` (ticket `docs/tickets/E471.md`, S1–S6), commits 0aba5178..f3266b26: new `test/e471-ticket-bookkeeping.test.mjs` + `test/fixtures/e471/**` (qa), `checkLane` own-ticket-file bookkeeping in `tools/fanout-manifest.ts` + dist (sr), one §3 bullet in `docs/lane-protocol.md` (sr).
- Scope matches the spec. `check --cut`, `tools/fanout-waves.ts`, `content/**`, `bin/**`, `scripts/**` and the forbidden tests (`test/e343-*`, `test/e177a-check-cli*`, `test/e178b-*`, `test/e443b-*`) are untouched by this feature. The ticket file diff only fills the six `Verification:` lines.
- Negative control: on 0aba5178 (tests only) S1, S2, S5 and S6 are red and S3/S4 green. Three over-broad mutants of the built dist (whole own file allowed, `## Decisions made during the work` allowed, any `docs/tickets/*` treated as own) are each killed by S3 or S4.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/fanout-manifest.ts:2113 (`ownTickets.includes(p) && ticketChangeIsBookkeeping(...)`), `ticketWithoutBookkeeping` drops the field-block `status:` line and every `Verification:` line
- S2 — implemented — `ticketWithoutBookkeeping`: the `## Open question` section up to the next `## ` heading, and `## Added during build` to end of file
- S3 — implemented — any other differing line makes the stripped texts unequal, so the file is an `OUT` line. Added or deleted files are OUT (`ticketChangeIsBookkeeping` returns false when the file is missing at either rev)
- S4 — implemented — `ownTicketFiles` resolves only the lane's `票` ids via `lookupTicketFiles`
- S5 — implemented — the waves half was already green (no `fanout-waves.ts` change, per spec Scope 2). The check half is covered by S1's mechanism
- S6 — implemented — docs/lane-protocol.md:49. It is byte-identical to Copy/Strings `lp.ownTicketFile` (checked programmatically) and sits directly after the task-id bullet

## Correctness
No required findings.
- Tests: each scenario has one test on the public CLI (`scripts/fanout.mjs check|waves`) against temp git repos. Assertions are exact: exit code, OUT line per path, and the summary count. S1 also checks that the `implicit lane bookkeeping:` line is byte-identical, with the `check.ticketBookkeeping` line directly after it, printed once. S1(c) covers the no-own-ticket guard, and S3(d) covers Decisions. Each Verification line names a test whose full title exists in the file and checks that scenario (step 4a).
- Copy `check.ticketBookkeeping` (tools/fanout-manifest.ts `ticketBookkeepingLine`) matches the spec text verbatim. It is printed only when the lane has at least one own ticket file, so the pinned full-output tests stay green (e177a-check-cli and e178b pass unedited).
- Bypass analysis: the predicate is equality of the base and branch texts after stripping. Moving a `## Added during build` or `## Open question` heading earlier, or deleting the `## ` heading that closes an Open question section, removes base-present text from the branch side and so reads as OUT. I found no way to hide a contract-line change.
- **Judged (sr flag), optional:** runs of blank lines are collapsed and trailing blank lines dropped. I probed this: an added blank line under `## Context` reads as in bounds, and so does a whole-file LF→CRLF conversion (`split(/\r?\n/)`). A changed Context word and trailing spaces on a Then line both read as OUT. Ruling: this stays within ruling Q3. Q3 protects the content of the other lines ("其他行仍算越界"), and a blank-line or line-ending change alters no text in any of them. The collapse is also needed so that adding or removing an Open question section (which carries its own blank lines) is not read as a change around it. If the integrator later wants byte-strict handling outside the four parts, collapse only at the boundaries of removed sections.
- Optional: `Verification:` lines are matched anywhere in the file, not only inside scenarios. A probe line `Verification: anything` added under `## Context` reads as in bounds. This is the literal reading of Q3 ("every `Verification:` line") and is consistent with `docs/ticket-format.md`. Noted only.
- Coverage: the repo has no line-coverage tooling. All new branches in `ticketWithoutBookkeeping` and `ticketChangeIsBookkeeping` run through S1–S4, including the add/delete path through the S3 fixtures' false return. The error-swallowing `catch` arms (no git toplevel, merge-base failure) are not exercised.

## Quality
No required findings. Helpers are small, named for what they do and placed next to `implicitBookkeepingLine`. JSDoc is limited to what and why.
- Comment check (5d): `agc check` warns `test/e471-ticket-bookkeeping.test.mjs:1 long-block 13 lines (limit 7)`. Kept: it is the file-header scenario/WHY block in the same shape as the already-approved sibling `test/e469-install-path.test.mjs:1`, and it is test documentation rather than code commentary. Optional trim later. The new comments in source are within limits.

## Architecture
No architecture spec exists. The change stays inside `checkLane` and its output helpers, as spec Scope 1 says. It reuses `lookupTicketFiles` and `ticketIds`, so the match rule is the same as render/waves. It adds no error code, gate or server write, and leaves `checkCut` unchanged.

## Security
No findings. Git is invoked via `gitOut` (execFile argv, no shell). The `${rev}:${file}` arguments come from refs already validated by `refOk`/`REF_INVALID` and from paths `lookupTicketFiles` produced. All operations are reads.

## Performance
No regression. `ownTicketFiles` makes one `rev-parse` call plus one ticket-directory scan per `票` id (a cell usually names one id). `ticketChangeIsBookkeeping` makes one merge-base call and two `git show` calls, only for a changed own ticket file. All are linear.

## Verdict
APPROVED — all six scenarios are built and covered by tests that are red before the change and kill the over-broad mutants, with zero required findings. Full suite: 5028/5031 pass, 3 skipped, 0 fail.
