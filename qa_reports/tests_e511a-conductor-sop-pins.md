# Tests — e511a-conductor-sop-pins (qa-engineer)

Test-only ticket (docs/tickets/E511a.md). The rewritten tests pass on the current tree, so no test is expected to fail and no expected-red manifest was written.

Test-file placement: the dispatch brief's `Test-file placement` line was used. I edited only the six listed test files and deleted the fixture. No new test file was added.

## Scenario → Test Map

| scenario | how it is verified |
|---|---|
| S1 | `command` scenario (code-reviewer runs it as written): on `git archive HEAD` with the trial edit, run the six test files |
| S2 | `command` scenario, done by code-reviewer (`## Reverse check`). Assertions rewritten by this ticket are listed under *Rewritten assertions* below |
| S3 | `command` scenario: full suite with the scenario-results reporter plus `check-scenario-tests.mjs` |

## Changes per file

### T-E511A-01
- `test/e474-question-relay.test.mjs`: deleted the `INTEGRATOR_SOP_LINES = 269` and `CONDUCTOR_SOP_LINES = 41` constants and their two line-count asserts (S1, S3). Every other assertion stays. The titles did not name a line count, so `docs/tickets/E474.md` is unchanged.
- `test/e476-origin-main-reads.test.mjs`: deleted `CONDUCTOR_SOP_LINES` and the line-count assert. `lines[9] === SOP_LINE_10`, a whole-line pin, is now a lookup. The test finds the one line that starts with `TOOL_CALLS_HEAD` (`**Tool calls**: \`node <agc install>/scripts/conductor.mjs <command>\``) and asserts that it contains `SOP_ANCHOR + " " + SOP_READS`. The composed-prompt check changed the same way: it finds the served Tool calls line by its filled head and asserts that it contains the filled anchor plus sop.reads. The S3 title is unchanged, so `docs/tickets/E476.md` is unchanged.
- `test/fixtures/e466/skill-conductor.expected.md`: deleted (`git rm`). Because it was already staged, this deletion was committed in the T-E511A-01 commit (ce1392ff), not the T-E511A-04 commit. The commit was not amended.

### T-E511A-02
- `test/e488-sop-reads.test.mjs`: deleted `CONDUCTOR_SOP_LINES`, `lines[9]` and the frozen `LINE_10_HEAD` text before `**Where it reads**:`. The test now finds the one line that holds `**Where it reads**:` and asserts that the text from the mark on starts with `SOP_WHERE_IT_READS`. These asserts are kept: the mark appears once, the old origin/main wording is gone, and the text has no bare ticket id. Renamed to `E488 S9: content/skill-conductor.md reads sop.where-it-reads from **Where it reads**: on, once, and no longer says origin/main`. Only the matching `Verification: test` line in `docs/tickets/E488.md` was updated.
- `test/e490-wave-done-host.test.mjs`: deleted `SOP_LINES`, `lines[13]`, `lines[16]`, `LINE14_BEFORE` and `LINE17_BEFORE`. A new `h2Section(raw, title)` helper returns the lines of a `##` section, up to the next `## `. Inside `## Loop`, the test finds the Start step by `START_STEP_HEAD` (`1. **Start**: \`conductor.mjs state\`.`) and asserts it holds `SOP_NO_REMOTE`. It finds the fact-unmet bullet by its opening sentence, `FACT_UNMET_HEAD`, and asserts it holds that sentence, one space, then `SOP_UNVERIFIABLE`. The once-only and no-ticket-id asserts and the docs/config.md asserts stay. Renamed to `E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable, and docs/config.md holds docs.conductor and docs.later-wave`. Only the matching `Verification: test` line in `docs/tickets/E490.md` was updated.

### T-E511A-03
- `test/e493-launcher-precheck.test.mjs`: deleted `SOP_LINES`, `lines[13]` and `LINE14_BEFORE`. The test finds the Start step inside `## Loop` by `START_STEP_HEAD` and asserts that `SOP_PRECHECK` appears on it exactly once. These asserts are kept: it appears once in the whole SOP, and it has no bare ticket id. Renamed to `E493 S5: content/skill-conductor.md's Loop Start step holds sop.precheck once, and the SOP holds it nowhere else`. Only the matching `Verification: test` line in `docs/tickets/E493.md` was updated.

### T-E511A-04
- `test/e466-prompt.test.mjs`: deleted `SOP_EXPECTED` (the fixture read) and the S2 assert `sop === SOP_EXPECTED`. The other S2 assertions (frontmatter, every paragraph served, loop phrases, no tw_update_state, no bare ticket id) and all titles are unchanged (R12). `docs/tickets/E466.md` is untouched.

## Rewritten assertions (for the S2 reverse check)

Before handing off I ran a sanity check of my own on a scratch `git archive HEAD` copy. For each rule I deleted the sentence that starts it from `content/skill-conductor.md` (up to its first `. `), then ran the test files that check it:

| rule sentence deleted | failing test(s) |
|---|---|
| `**Where it reads**: the conductor reads … only through \`conductor.mjs\`.` | e476 `S3: the composed conductor prompt …`; e488 `E488 S9: …` |
| sop.no-remote (`\`open\` refuses a workspace with no origin remote; …`) | e490 `E490 S8: …` |
| sop.unverifiable (`When the script prints that a pull request's state cannot be verified, …`) | e490 `E490 S8: …` |
| sop.precheck (`Before any window opens, …`) | e493 `E493 S5: …` |
| sop.watch.question (`A \`type: question\` message …`); e474 only had deletions | e474 `S3 — The conductor SOP notifies the human …` |

This is not the code-reviewer's `## Reverse check`, which stays the reviewer's job (R10).

## Open Interface Details
- New titles (R11/R14): each renamed title describes what the test still checks. It names no line number, no line count and no "unchanged".
- Lookups: a line is found by its own opening text (`**Tool calls**: …`, `1. **Start**: …`, the fact-unmet opening sentence) or by its mark (`**Where it reads**:`). The Loop lines are looked up inside the `## Loop` section only.

## Red Reasons
None. This is a test-only ticket, and every rewritten test passes on the current tree.

## Results
- S1 (verbatim, on `git archive HEAD` at 2a8ddc59): exit 0, 25/25 pass.
- S3 (verbatim, wrapped in `node scripts/test-lock.mjs -- bash -c '…'`, clean tree): exit 0; `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`; reporter results 5151 testcases, 0 failures, 3 skipped (5148/5151 passed, 0 failed).
- CI runnability: headless, no interaction.
