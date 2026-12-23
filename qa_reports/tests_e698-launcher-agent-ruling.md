# Tests — e698-launcher-agent-ruling (E698)

Ticket `docs/tickets/E698.md`, S1 to S19. 103 red entries before the build: 15 scenario tests with 84 red subtests, and 4 existing tests whose usage constant changed.
S2, S3, S5 and S19 already hold today; their tests stay as guards. Test-file placement: the files that the dispatch brief names, plus `test/e698-helpers.test.mjs` (shared fixtures, no tests of its own).

## Scenario → Test Map

| scenario | test file | test name | now |
|---|---|---|---|
| S1 | `test/e698-agent-ruling.test.mjs` | E698 S1: with unattendedAfterMinutes set, --resume-ruled resumes a stopped ticket on a 代理 ruling row and the prompt says that an agent ruled | red (3 subtests) |
| S2 | `test/e698-agent-ruling.test.mjs` | E698 S2: without unattendedAfterMinutes a 代理 ruling row opens nothing and the refusal says that there is no 人類 ruling row | green |
| S3 | `test/e698-agent-ruling.test.mjs` | E698 S3: with a 代理 ruling row followed by a 人類 one, the prompt carries the 人類 row and says that the human ruled | green |
| S4 | `test/e698-awaiting-person.test.mjs` | E698 S4: --close-finished closes the window of a merged lane that awaits a person when unattendedAfterMinutes is set, and keeps it without the setting | red (3 subtests) |
| S5 | `test/e698-awaiting-person.test.mjs` | E698 S5: --close-finished keeps the window of a lane that also stopped on a question and of a lane that is not merged yet | green |
| S6 | `test/e698-awaiting-person.test.mjs` | E698 S6: a simulated or a partial acceptance starts no session that sets the ticket to done | red (4 subtests) |
| S7 | `test/e698-reread-manifest.test.mjs` | E698 S7: a run reads the manifest again before each queued request | red (7 subtests) |
| S8 | `test/e698-stop-reason.test.mjs` | E698 S8: an unquoted stop reason with a colon is read as it stands | red (5 subtests) |
| S9 | `test/e698-start-commit.test.mjs` | E698 S9: a lane opens only from a commit that has the primary checkout's ticket files and manifest row | red (8 subtests) |
| S10 | `test/e698-start-commit.test.mjs` | E698 S10: a lane starts from the first commit that fits | red (5 subtests) |
| S11 | `test/e698-reread-manifest.test.mjs` | E698 S11: a waiting lane is checked again right before it opens | red (11 subtests) |
| S12 | `test/e698-target-change.test.mjs` | E698 S12: a change on the target branch that the primary checkout lacks stops the start until it is brought in | red (6 subtests) |
| S13 | `test/e698-used-ruling.test.mjs` | E698 S13: a ruling row resumes its ticket once | red (8 subtests) |
| S14 | `test/e698-landed-dependency.test.mjs` | E698 S14: a dependency that has not landed on the target branch does not start a dependent lane | red (8 subtests) |
| S15 | `test/e698-used-ruling.test.mjs` | E698 S15: --source names the ruling row a resume uses | red (7 subtests) |
| S16 | `test/e698-awaiting-person.test.mjs` | E698 S16: --relaunch sends back a lane that awaits a person when unattendedAfterMinutes is set | red (4 subtests) |
| S17 | `test/e698-awaiting-person.test.mjs` | E698 S17: a progress report does not end a send-back, the lane report does | red (4 subtests) |
| S18 | `test/e698-used-ruling.test.mjs` | E698 S18: a ruling row that a record from before this change names by number only counts as used | red (1 subtests) |
| S19 | `test/e698-target-change.test.mjs` | E698 S19: a change that the primary checkout already had when it came to the target branch as a squash does not stop the start | green |

Usage line: `test/e465-config.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`, `test/e552-resume-ruled-ticket.test.mjs` — only the constant changed, titles as before.

## Open Interface Details

- One test per scenario with a subtest per clause; the ticket names the parent test, which fails when any subtest fails.
- `<ref>` in the `not started` lines: `base:` as the manifest writes it, the target branch's name, `origin/<target>` when that is the ref compared. `(<cells>)` holds the column names of the manifest table that differ.
- A row removed on the target branch (S12): the line begins `the manifest row of <lane>`; whether cells follow in brackets is left open.
- A waiting lane whose row is gone from the manifest (S11): any reason after `not started <lane> — `; a row in another wave gets the exact line of the spec.
- A manifest that cannot be read (S7): the line begins `cannot read ` and names the file; the reason after it is left open.
- The `queued` line of a request with a source (S15) holds the source; how it is quoted is left open.
- A session that starts after `mailbox:` changed uses the new mailbox; a lane that runs keeps the one it started with (S7, S11).
- With the setting on, a ticket at `stopped — waiting on <id of another lane>` still makes `--relaunch` refuse (S16), as the spec says for any other stopped ticket.
- During a send-back, a ticket that stops on a question ends the lane with the report of the stop, as today (S17).
- `usedRulings` that is no list of `{ ticket, text }` strings makes the launch state refused, like the other fields (S13).
- A stop without a reason, `stopped:` and `stopped` as the start of a longer word stay problems (S8); a value folded over two lines is read as before.

## Red Reasons

- S1: a 代理 ruling row is not accepted: the launcher refuses, or takes the earlier 人類 row; the refusal names only 人類.
- S4: the window stays: only `done` counts on the integration branch (or in the primary copy).
- S6: --relaunch gives the stopped-ticket refusal instead of the refusals for no reply, close or no report, and does not start the send-back.
- S7: the queued request is served from the manifest copy read at the start, so the new row, the failed check, the missing file or the new mailbox is not seen.
- S8: an unquoted stop reason with a colon is invalid YAML (status none) and ` #` cuts the reason.
- S9: the lane opens although no commit has its ticket file or manifest row.
- S10: the lane always starts from the base (first wave) or the target branch.
- S11: the waiting lane opens from the manifest copy and the commit of the start of the run.
- S12: the lane opens although the target branch has a change that the primary checkout lacks.
- S13: the used row resumes the ticket again; `usedRulings` is neither recorded nor checked; a moved row is lost after a window was gone.
- S14: a finish record alone meets the dependency, so the dependent lane opens before the work is on main.
- S15: --source is an unknown option (usage error); the usage line does not name it.
- S16: --relaunch refuses the lane, or starts the acceptance session when a 驗收 row exists.
- S17: --relaunch refuses the lane, so no send-back runs.
- S18: the row that the record names by number resumes the ticket again.
- Usage line tests (e465 S7 twice, e550 argv, e552 argv): the usage line does not name `--source` yet.

## Checks of the tests themselves

- Every red test fails on an assertion about the launcher's or the parser's behaviour, none on a fixture.
- The tests were run in a throwaway copy with a rough sketch of the design, which was then dropped: all of them passed, and so did the launcher tests e443b, e465, e487, e518, e550, e552, e575, e577, e583 and e695. Each of twelve deliberate mistakes in that sketch turned at least one test red.
- Real scratch repositories are used throughout, under the system's temporary directory, removed with `fs.rmSync`. The tests run headless with `npm test`.

## Full suite before the build

Run on commit `9338c705` with a clean tree, `npm run pretest` exit 0: 5166 passed, 104 failed. 103 of the failures are the entries of the red-test manifest.
The other one is `test/verify-release.test.mjs` — `E326 AC-E326-7: Check 6 with [] and a non-zero budget polls (>= 2 gh calls), then the unchanged WARN, exit 0`. It needs two polls inside a 2-second budget, passed three times out of three when run alone, and no file it reads was changed here; the likely cause is load, which was not proven. It is not on the integrator's list of load-sensitive tests.
Until the usage line is built, `check-scenario-tests` reports E550 S5 and E552 S6, which name the usage line test of `test/e465-config.test.mjs`.

## Review round 1 — S20 to S24 and one S14 subtest

Written against the build of `a22329d5`. The tables above show the state before the build; the 103 entries they count are green now.

| scenario | test file | test name | now |
|---|---|---|---|
| S14 | `test/e698-landed-dependency.test.mjs` | E698 S14 … > git tracks no finish record: it waits before the pull request merges and starts after a squash onto a target that had moved | green from the start |
| S20 | `test/e698-start-commit.test.mjs` | E698 S20: an existing worktree whose branch shares no commit with the primary checkout does not open | green from the start |
| S21 | `test/e698-landed-dependency.test.mjs` | E698 S21: an older finish record of the same lane name on the target branch does not make a dependency landed | green from the start |
| S22 | `test/e698-landed-dependency.test.mjs` | E698 S22: a target branch merged back into the integration branch after a squash does not hold the dependent lane | green from the start |
| S23 | `test/e698-reread-manifest.test.mjs` | E698 S23: a waiting lane whose 相依 changes to a lane whose work is not there does not open | green from the start |
| S24 | `test/e698-landed-dependency.test.mjs` | E698 S24: a target branch that is not local does not make a dependency landed | red (4 of 8 subtests) |

New lines in the expected-red file: five, the last group — the S24 parent and its four red subtests (before the merge on origin, and neither ref present, each with tracked and with untracked finish records). The older 103 lines were kept as they are and are green.
The other four S24 subtests (origin has the merge commit or the squash, tracked and untracked) pass already and guard the build against a dependency that never lands.

S24 is red because a start ref that names no commit counts as landed, so the lane opens from the integration branch.

### Each new green test can fail

Every row is one change to `dist/tools/lane-launch.js` in its own `agc trial` copy, with the three test files run on it. "Turned red" leaves out the five S24 entries, which are red without any change. An unchanged copy showed those five only.

| breakage | turned red |
|---|---|
| a worktree without a shared commit counts as fitting (`sharedCommitProblem`) | S20 |
| `every` → `some` for the tracked finish records (`workLanded`) | S21, both subtests |
| the squash range starts at the integration branch's merge base (`squashedInto`) | S22 |
| no `git cherry` comparison (`squashedInto`) | the new S14 subtest |
| no dependency check in `startWaiting` | S23 |

S24 in the same way:

- With the spec's rule (own name first, then `refs/remotes/origin/<start ref>`, neither is unmet) all 8 subtests pass, and so does every other test of the three files.
- With a rule that never looks at origin (no local ref is unmet), the four subtests after the merge turn red.

### Suite after these tests

Run with a clean tree on the commit after `9297f7e7` (state files only), `npm run pretest` exit 0: 5281 passed, 5 failed. The five failures are the S24 entries of the expected-red file.
