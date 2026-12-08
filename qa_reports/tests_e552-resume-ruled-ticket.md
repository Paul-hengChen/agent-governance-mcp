# Tests: e552-resume-ruled-ticket (qa-engineer, T-E552-01 / T-E552-02)

Test-file placement: the dispatch brief's `Test-file placement` line (new `test/e552-resume-ruled-ticket.test.mjs` and
`test/e552-rules-text.test.mjs`, pre-authorized; re-baselines in `test/e465-config.test.mjs`,
`test/e550-relaunch-after-sendback.test.mjs` :51 only, `test/e425-stop-ticket-batch.test.mjs` C-IN1 / C-IN3 only).

## Scenario → Test Map

- S1 → `test/e552-resume-ruled-ticket.test.mjs` — "S1: a ruled ticket resumes in a new session — old window closed first, new window in the lane worktree, record running with the recorded base and ruling, ruled line, then polled until a new lane report finishes it"; not-closed case: "S1: an old window that does not close — refused with the reused not-closed reason, no new window, state not written"
- S1a → same file — "S1a: the new session's prompt is the batch render with the recorded base, leaving out done and other stopped tickets, then the ruling paragraph with the last matching row's line byte for byte"
- S2 → same file — "S2: no 人類 row beginning 裁決 T1： — rows that only mention T1, name an id sharing its prefix, or come from the integrator, and a type: reply in to-lane.md, resume nothing"
- S3 → same file — "S3: after the resume, A done with its report opens B's session (stopped — waiting on A, set back to not started) through the next-ticket path, with no second resume, before any later wave"
- S3a → same file — "S3a: another launcher run holding the launch lock refuses the resume with the existing busy reason — no window opened or closed, nothing typed"
- S4 → `test/e552-rules-text.test.mjs` — "S4: the rules say a mid-batch human ruling is recorded as a 人類 Decisions row and resumes the stopped ticket through --resume-ruled — the integrator SOP 5a paragraph and sub-bullets, and the lane-protocol bullet"
- S5 → command (no test); code-reviewer runs the ticket's verification command verbatim.
- S6 → re-baseline: `test/e465-config.test.mjs` USAGE / HEADER_USAGE to `e552.usage` / `e552.header-usage`, new HEADER_RESUME (`e552.header-resume`) asserted right after the relaunch header line; `test/e550-relaunch-after-sendback.test.mjs` :51 USAGE to `e552.usage`. Titles and other assertions unchanged.
- S7 → re-baseline: `test/e425-stop-ticket-batch.test.mjs` FROZEN C-IN1 / C-IN3 to `e552.c-in1` / `e552.c-in3`. Titles and other assertions unchanged.
- Extra cases from the cut (T-E552-01 desc / spec Mechanism): resume refusals 1-5 in check order, argv usage errors, one-ticket resumed lane not finished by an old lane report, window-gone resume keeps `ruling` (and falls back to the plain prompt once the row no longer rules), malformed `ruling` refused, pre-change state file loads.

## Open Interface Details

- Decisions row number = the parsed manifest's 1-based data-row number of the Decisions table (`Decision.row` from `tools/fanout-manifest.ts`); the fixture approval row is row 1. Reason: the existing parser already numbers rows this way and the prompt text says "Decisions 表第 <row> 列".
- `ruling` record shape `{ ticket: string, row: integer }` (spec); a malformed one makes the launch state unparseable, mirroring E550's `relaunch` rule.
- A ticket status `stopped — waiting on T1B and T2` is not "exactly `stopped — waiting on T1B`", so it is skipped from the listed tickets (spec Out of Scope, multi-id statuses).
- Check 5 with status `not started` is refused (`status: not started`), with no status line `status: none`.

## Red Reasons

- `test/e552-resume-ruled-ticket.test.mjs` (15 tests): `--resume-ruled` is not parsed yet, every run exits 2 with today's usage line; the resume step, `e552.*` OUT strings, refusals and `ruling` field do not exist (T-E552-03).
- `test/e552-resume-ruled-ticket.test.mjs` "resume launch state: a state file written before this change …" is GREEN already: today's `isRecord` ignores unknown keys, and a state without `ruling` loads; kept as a regression guard.
- `test/e552-rules-text.test.mjs` S4: `e552.sop` and the C-IN1 / C-IN3 replacements are not in `content/skill-integrator.md` yet (T-E552-04).
- `test/e465-config.test.mjs` both S7 tests: `LANE_LAUNCH_USAGE` is not `e552.usage` (T-E552-03); the header lines are not written (T-E552-04).
- `test/e550-relaunch-after-sendback.test.mjs` "relaunch argv: …": compares the usage line, still today's (T-E552-03).
- `test/e425-stop-ticket-batch.test.mjs` AC4 and AC14: the C-IN1 / C-IN3 sub-bullets are still today's (T-E552-04).

## CI Runnability

All suites run headless under `npm test` (stand-in window driver, fake clock, temp git repos); no human interaction.
