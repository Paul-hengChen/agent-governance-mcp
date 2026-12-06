# Tests — e508-fresh-session-per-ticket (T-E508-01a, T-E508-01b)

Author: qa-engineer, 2026-12-06. Ticket: `docs/tickets/E508.md` (S1–S14). Spec: `specs/e508-fresh-session-per-ticket.md`.

Test-file placement: the dispatch brief's `Test-file placement` line pre-authorized the new file `test/e508-fresh-session.test.mjs` and `test/fixtures/e508/**`; acted on that branch (no existing test covers the per-ticket session scope).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e508-fresh-session.test.mjs | S1: a done ticket starts a fresh session for the rest — window closed, new window in the same worktree, reading list E902 + E903, next-ticket line |
| S2 | test/e508-fresh-session.test.mjs | S2: a status change alone does not end the session — the window stays open and no new session starts |
| S3 | test/e508-fresh-session.test.mjs | S3: a stopped ticket also starts the next session — its prompt names E902 and E903 |
| S4 | test/e508-fresh-session.test.mjs | S4: the first ticket's lane report does not finish the lane |
| S5 | test/e508-fresh-session.test.mjs | S5: the last ticket finishes the lane — third session, E903's lane report finishes it and no new session opens |
| S6 | test/e508-fresh-session.test.mjs | S6: a dependent stopped with its prerequisite leaves nothing to run — no new session, finished by a batch stop |
| S7 | test/e508-fresh-session.test.mjs | S7: a one-ticket lane behaves as today — done with a lane report finishes it |
| S8 | test/e508-fresh-session.test.mjs | S8: the plain batch render is unchanged — `fanout.mjs render --batch` for a three-ticket lane is byte-identical to the pre-change baseline |
| S9 | test/e508-fresh-session.test.mjs | S9: the texts say one session per ticket — lane protocol §3 / 怎麼停 / §5 rule 3 / §6 and the served integrator SOP Lifecycle row 4, launcher sentence and 5a |
| S10 | test/e508-fresh-session.test.mjs | S10: a resumed lane gets the filtered list — after E901 turned done and its window went, the re-run's prompt names E902 and E903 |
| S11 | test/e508-fresh-session.test.mjs | S11: a launch record from before this change still loads — accepted, and the lane is handled as today |
| S12 | test/e425-stop-ticket-batch.test.mjs | AC1: lane protocol holds C-LP1 on §3's first bullet, C-LP2 as the 批次 lane subsection inside §3 and C-LP3; skeleton headings in order (title unchanged; frozen C-LP2 re-baselined) |
| S13 | test/e443b-served-text.test.mjs | A2-19: content/skill-integrator.md names the launcher's re-run moment after the merge (the usage-limit moment moved to the conductor); Work overview, Lifecycle and Stage 3 say it replaces hand-opened sessions and a refused wave stays hand-started (title unchanged; COPY.lifecycle4 / COPY.launcher re-baselined) |
| S14 | test/e443b-scheduling.test.mjs | A2-27: a lane report, or a report while every ticket is done or stopped (one stopped), finishes the lane and frees its slot (title unchanged; lane-report case sets T1 and T1B `done` before the lane report; batch-stop case unchanged) |

Fixtures: `test/fixtures/e508/tickets/e901.md`–`e903.md` (three ticket files, `not started`); `test/fixtures/e508/render-batch-three-tickets.expected.txt` (S8 baseline).

Harness extension (`test/fixtures/e443b/harness.mjs`, backward compatible): `makeEnv` takes an optional `tickets` (a fixture ticket directory copied instead of the harness's own `tickets/`); absent, behaviour is byte-for-byte as before. e465, e468, e507 and all e443b suites stay green (checked: 56/56 in those files).

## S8 baseline capture

Captured before any code change, from the committed `dist/` at `11465c99` (branch head when qa started): `node scripts/fanout.mjs render specs/fanout-e443b-fixture.md t1 --batch` in a harness temp primary with lane `t1` = E901、E902、E903. The temp directory, the install root and the base sha are replaced by `<TMP>`, `<ROOT>` and `<BASE>` in the stored file and in the test's comparison (they differ per run); every other byte is compared.

## Open Interface Details

- **Launch record session list**: `LaneLaunchRecord.sessionTickets?: string[]` — the ticket ids the current session's prompt lists, in manifest (票 cell) order. Absent = every ticket of the lane (S11). S1 and S10 assert it equals `["E902", "E903"]` after the transition / resume. Reason: the spec leaves the name open; it is read back from the state file, so it is pinned.
- **Render skip option**: `RenderOptions.skipTickets?: string[]` — ticket ids left out of the batch `<一句話>` and reading list; absent or empty → byte-identical output (S8). Not asserted directly by any test (no scenario names it; the CLI gains no flag); recorded as the suggested name for sr-engineer.
- **What "the prompt names a ticket" means in S1/S3/S5/S10**: the prompt's reading list names `docs/tickets/<id>.md` or its summary names the ticket title. The header's 票-cell echo (`你只負責 t1 lane 的 E901、E902、E903`) is not asserted either way — the Build contract only filters the summary and the reading list.
- **Next-ticket line**: exactly `next ticket <lane> — window <new window id> (after <id> done|stopped)`, printed via `out`.
- **5a sentence placement (S9)**: the test accepts the 5a sentence anywhere on the `Pass → …` line after one space (directly after `naming what is missing.`, before `"Send back" = …`, satisfies it; so would the line end).
- **§5 rule 3 insertion (S9)**: asserted as the anchor sentence immediately followed (no space) by the inserted sentence on the same line.
- **Served integrator SOP (S9)**: `content/skill-integrator.md` through `stripOriginTags` from `dist/prompts/build.js`.
- **S4 probe**: tested through the run loop (no `finished t1` line, status not `finished`), not by calling `probeFinished` directly, so its input shape stays sr-engineer's choice.

## Red Reasons

- S1 — run ends `finished t1 — lane report` after E901's lane report; no second window (launcher transition, T-E508-03).
- S3 — no transition: with E901 stopped and E902/E903 unsettled the one session keeps running (T-E508-03).
- S4 — `probeFinished` finishes any lane on a `## Lane report:` (Build contract 5, T-E508-03).
- S5 — the lane finishes after one session (T-E508-02 + T-E508-03).
- S9 — lane protocol and integrator SOP not edited yet (T-E508-04).
- S10 — resume renders every ticket and records no `sessionTickets` (T-E508-02 + T-E508-03).
- S12 (e425 AC1) — re-baselined frozen C-LP2 expects the new bullet and 怎麼停 tail (T-E508-04).
- S13 (e443b A2-19) — re-baselined Lifecycle row 4 and launcher sentence (T-E508-04).
- Knock-on, outside qa's paths and not changed: `test/e513-ticket-rules.test.mjs` S12 runs `docs/tickets/E511e.md`'s S1 command, which runs `test/e443b-served-text.test.mjs` in an agc trial copy of HEAD; A2-19 is red there, so S12 is red until T-E508-04 is committed.

Green on today's code (behaviour already exists; kept as regression guards — the PM's note expected only S8 and S11 green):
- S2 — today never opens a second session, so a status change alone already keeps the window.
- S6 — today's batch-stop rule already finishes an all-stopped lane on a report after the stop, and never opens a session.
- S7 — today's one-ticket lane already finishes on its lane report.
- S8, S11 — as the spec says.
- S14 (A2-27) — the re-baselined setup (both tickets `done` before the lane report) finishes the lane today too; it holds before and after the change.

Validation of the text tests: S9, S12 and S13 were run once against a scratch application of the spec's Copy / Strings to `docs/lane-protocol.md` and `content/skill-integrator.md` (reverted with `git checkout` straight away, nothing committed); all three passed, and so did the boundary suites e466, e499, e491, e430, e425 and e443b-served-text.

## Not done here

- The ticket's `Verification: automated test` lines were not rewritten to name the tests: the dispatch brief limits qa to the test files and `qa_reports/`, and `docs/tickets/E508.md` is not among them. The map above names each test.

## Full-suite run (hand-off)

`node scripts/test-lock.mjs -- npm test` on the committed tests (worktree clean apart from the tracked `.current/e508/` state files): 5322 passed / 5334 tests (9 failed, 3 skipped). Red: e508 S1, S3, S4, S5, S9, S10; e425 AC1; e443b A2-19; e513 S12 (knock-on). All other tests as before.

## CI Runnability

All tests are headless (`node --test`), hermetic (temp dirs under `os.tmpdir()`, stand-in window driver and clock); no human interaction.
