# Tests — e550-relaunch-after-sendback (qa-engineer, T-E550-01 / T-E550-02)

Ticket: docs/tickets/E550.md. Spec: specs/e550-relaunch-after-sendback.md (cut 914c0af7).

Placement branch acted on: dispatch brief `Test-file placement` line — create `test/e550-relaunch-after-sendback.test.mjs`
and `test/e550-rules-text.test.mjs`, re-baseline `test/e465-config.test.mjs` S7 (S5). No other test file touched.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e550-relaunch-after-sendback.test.mjs | S1: a send-back after the final report starts a new session — old window closed first, new window in the lane worktree, prompt = batch render with the recorded base + the send-back paragraph, record running with relaunch, relaunched line, then polled until a new lane report finishes it |
| S2 | test/e550-relaunch-after-sendback.test.mjs | S2: a close does not restart the lane — exit 1 with the close refusal, no window opened or closed, the record still finished and the state file unchanged |
| S3 | test/e550-rules-text.test.mjs | S3: the rules say a send-back after a batch lane's final report restarts its session and no human wakes it — the integrator SOP 5a paragraph and the lane-protocol bullet |
| S4 | — (command scenario) | code-reviewer runs the ticket's `Verification: command node -e …` verbatim; no qa test (tests never read docs/lane-protocol.md) |
| S5 | test/e465-config.test.mjs | S7: the launcher's usage line and script header name --wake-weekly and --close-finished (title unchanged; USAGE / HEADER_USAGE take e550.usage / e550.header-usage, new HEADER_RELAUNCH asserted right after the options line). Its sibling "S7: an unknown option, a missing manifest or two manifests still print the usage line and exit 2" keeps its cases and goes red only through the shared USAGE constant. |

Spec cases beyond the scenarios (cut T-E550-01), same file as S1/S2:
- relaunch refusal 1..7 (checks 1–7 in spec order: unknown lane, not finished (`none` and `running`), no mailbox, no worktree, stopped ticket, no report, no reply — incl. reply to an earlier report, to `to-integrator#20`, and a non-reply type), plus the not-closed refusal.
- relaunch argv: usage errors and the `--wake-weekly` combination (both orders).
- relaunch: old final report does not finish a relaunched one-ticket lane.
- relaunch: window-gone resume keeps the byte-identical prompt and `relaunch`.
- relaunch launch state: malformed `relaunch` refused; pre-change record and well-formed `relaunch` load, version 1.

## Open Interface Details

- Fixtures: the launch state is pre-written (lane `finished`, recorded `baseSha` = the primary's HEAD, deliberately not the manifest `base:`), the worktree is made with `git worktree add`, and the old window is opened on the stand-in driver — so each check is reached on its own and "with the recorded base" is distinguishable from a fresh render.
- The integrator's answers carry `seq:` integer headers and `re: to-integrator#<n>`; the reply's `seq` is the `<seq>` of `e550.relaunched`, `e550.prompt` and `relaunch.toLane`.
- `<to-lane.md 的絕對路徑>` in `e550.prompt` = `path.join(<resolved mailbox>, <lane>, "to-lane.md")` (mailbox resolved by `resolveMailboxHeader`, i.e. `path.resolve(primary, "../mailbox")` in the fixture).
- "Close before open" is asserted as: the `/exit` write to the old window precedes the new window's `open` in the run's timeline; the old window no longer exists.
- Refusal = exit 1, `lane-launch: refused — <reason>` on stderr, no window opened, no forced close, state file bytes unchanged. For the not-closed refusal, only "no new window" and "state unchanged" are asserted (the close routine itself did run).
- A value of `--relaunch` that starts with `-` (incl. `--wake-weekly`, `-x`) is a usage error; `--wake-weekly` may come before or after `--relaunch <lane>`.
- Malformed `relaunch` (non-integer, string, missing field, array) makes `readLaunchState` refuse the file with the existing "does not parse; move it aside" line (spec: `isRecord` accepts absence or two integer fields only).
- S3: the SOP paragraph is checked in the raw `content/skill-integrator.md` (exactly once, own line, blank line each side, directly after the 5a `Pass → …` line, inside `### 5a.`) and in `stripOriginTags` output; the lane-protocol bullet is a frozen literal of `e550.lp` whose statements (incl. the five S4 phrases) are asserted.

## Red Reasons

- S1 — `--relaunch` is not parsed (exit 2, old usage line); relaunch step, `e550.relaunched`, `relaunch` record field not built.
- S2 — `--relaunch` not parsed (exit 2 instead of 1); `e550.ref-closed` not built.
- relaunch refusal 1–7, not-closed — `--relaunch` not parsed (exit 2 instead of 1); `e550.ref-*` not built.
- relaunch argv — `LANE_LAUNCH_USAGE` is the old line; `--relaunch` with `--wake-weekly` is a usage error today.
- relaunch: old report — `--relaunch` not parsed; one-ticket floor rule for relaunched records not built.
- relaunch: window-gone resume — `--relaunch` not parsed; `resume` does not carry `relaunch` nor append the send-back paragraph.
- relaunch launch state: malformed — `isRecord` does not validate `relaunch` yet, so the state loads.
- S3 — `e550.sop` not yet in `content/skill-integrator.md` 5a (T-E550-04).
- e465 S7 usage/header (S5) — old `LANE_LAUNCH_USAGE` (T-E550-03) and old header (T-E550-04).
- e465 S7 usage-error — the shared `USAGE` constant now holds `e550.usage`; the launcher prints the old line (T-E550-03).

Already green (kept, existing behaviour): "relaunch launch state: a state file written before this change (no relaunch) and one with a well-formed relaunch both load; the version stays 1" — `isRecord` already ignores unknown fields; the test guards that T-E550-03 keeps both loading.

## Notes for the batch summary

- Ticket bookkeeping not done: the cut's T-E550-02 asks qa-engineer to fill the S1/S2/S3/S5 test names into `docs/tickets/E550.md` verification lines, but the dispatch brief restricts this hop to the three test files and `qa_reports/`. The exact names are in the map above for whoever owns that edit.
- CI runnability: all tests are headless (stand-in driver, fake clock, temp git repos under os.tmpdir()).
