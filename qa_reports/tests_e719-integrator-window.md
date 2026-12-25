# Test report: e719-integrator-window

Ticket: `docs/tickets/E719.md`. Test-file placement: named and pre-authorized by the dispatch brief.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e719-status-watch.test.mjs` | S1: an ordinary step of a lane's chain prints nothing — last_agent, next_role, hop, review_round, feature, a status other than Blocked, a new lane and a lane that is gone are all silent |
| S2 | `test/e719-status-watch.test.mjs` | S2: a lane that becomes Blocked is printed once, and again only after another status |
| S3 | `test/e719-status-watch.test.mjs` | S3: a lane whose state can no longer be read is printed with the reason, a lane that has not written a state yet is not |
| S4 | `test/e719-status-watch.test.mjs` | S4: a lane that left the pm step while its cut never reached the mailbox is printed once; a sent cut and a watch without --mailbox-root print nothing |
| S5 | `test/e719-status-watch.test.mjs` | S5: at expiry the status watch lists every lane, with the whole minutes since its last state write when it has one |
| S6 | `test/e719-mailbox-watch.test.mjs` | S6: an ack that answers no proposal does not wake the integrator — nothing is printed while the watch runs, and a watch of one file does not exit |
| S7 | `test/e719-mailbox-watch.test.mjs` | S7: an ack that answers a proposal wakes the integrator, and so does one the watch cannot place |
| S8 | `test/e719-mailbox-watch.test.mjs` | S8: held acks are listed with the next other mail and at expiry, each once, and only a to-integrator.md holds an ack back |
| S9 | `test/e719-sop-texts.test.mjs` | S9: the served integrator SOP says what the watches print, and to read the SOP again after a compaction |
| S10 | `test/e719-sop-texts.test.mjs` | S10: the coordinator SOP says to read it again after a compaction, before Default mode, in the teamwork prompt, through tw_switch_role and in the committed golden |
| S11 | none | command in the ticket, run by code-reviewer |
| S12 | `test/e719-context-budget.test.mjs` | S12: the context budget is stated in characters — every upper cap is the size measured again, the three lower bounds are 960, 6628 and 7136, and no token is counted |
| S13 | none | command in the ticket, run by code-reviewer |
| S14 | `test/e719-status-watch.test.mjs` | S14: a lane that goes away under a watch of every lane is listed as gone at expiry, and the re-arm command names only the lane that is still there |
| S15 | `test/e719-mailbox-watch.test.mjs` | S15: several new messages of one file in one reading are held only when all of them are — one that is not is reported at once, in either order |
| S16 | `test/e719-mailbox-watch.test.mjs` | S16: an ack that holds the topic of a close or a reply is held — only the topic of a proposal counts |
| S17 | `test/e719-mailbox-watch.test.mjs` | S17: an ack that names the message in another form the send command accepts is read as to-lane#<n> — reported for the proposal, held for the close |
| S18 | `test/e719-mailbox-watch.test.mjs` | S18: a file that lost messages is printed as reset while the ack of another file is held, and leaves that ack held |

## Older tests

- Deleted: "AC2 transition line" (`test/e178b-lane-watch.test.mjs`). It asserted only `changed: … — Δ …` lines, which the status watch no longer prints; S1 asserts the silence.
- Changed in `test/e178b-lane-watch.test.mjs`:
  - "AC2 non-watched field silent …": leaves the line at expiry out of its count and asserts that no unwatched field, `cut_approved` included, changes the re-arm fingerprint. Green before and after the build.
  - "AC3 degrade honestly": expects only the `no longer readable` lines; the `changed`, `appeared` and `gone` lines are out.
  - "AC6 argument rules": holds the new usage text; the `appeared` line gives way to the lane's line at expiry.
  - "AC9 script end to end": waits for the `blocked:` line.
  - "AC15 prereview transition" is now "AC15 prereview state at the start and at expiry": the sent proposal is read from the line at expiry.
- Changed in `test/e223-watch-rearm-gone.test.mjs`: "AC1 gone key on start in the default set" expects the lines at expiry of the watched lanes after the start lines, and none for the lane known only from `--baseline`.
- `test/context-budget.test.mjs`: seven caps and three lower bounds in characters. The re-baseline histories inside the assertion messages counted tokens and are gone; git holds them.
- S5 of `test/e516-spec-workshop-git-grant.test.mjs` and S3 of `test/e517-coord-batch-stop-lease.test.mjs` measure in characters under their old titles.
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt` was captured on a scratch copy with the ticket's literal paragraph; the capture changed no other golden.

## Open Interface Details

- Line formats come from the *Copy / Strings* table of the spec; the tests decide no format of their own.
- Lines at expiry: the tests compare them without regard to the order of the lanes, except "AC1 gone key on start in the default set", which expects the order of the start lines.
- Lines of several files in one reading of the mailbox watch: compared without regard to order.
- A lane that is `Blocked`, or whose cut is unsent, at the reading at the start is not printed again; a lane seen for the first time while the watch runs is printed.
- An ack that holds only a part of a proposal's topic does not answer it and is held.
- A `last_updated` ahead of the watch's clock gives 0 minutes; one that is missing or no time gives no minutes.
- S17 also covers a bare `<n>`, the third form that the send command reads as `to-lane#<n>`.

## Red Reasons

- S1: the watch prints `changed:`, `appeared:` and `gone` lines for ordinary steps.
- S2, S3, S4: the watch prints none of the three new lines yet.
- S5, S14: the watch prints no line per lane at expiry.
- S6, S8: the watch reports every ack at once.
- S7 is green already: today every ack is reported. It keeps the build from holding too much.
- S9: the five integrator texts are not in `content/skill-integrator.md` yet.
- S10: the golden holds the paragraph, `content/coord-01-core-head.md` does not yet.
- S12: the coordinator bundle is 480 characters shorter than its cap until the paragraph is in; the two older cap tests that S12 runs are red for the same reason.
- "t-golden-byte-identity …" and S1 of `test/e573-capture-stand-in.test.mjs`: the committed golden is ahead of the content.
- "AC3", "AC6", "AC9", "AC15" of `test/e178b-lane-watch.test.mjs` and "AC1 gone key …" of `test/e223-watch-rearm-gone.test.mjs`: the new lines and the usage text are not built yet.
- S15, S16, S17, S18: never red. They were added after the first code review, on code that already behaves this way; they are not in the red-test manifest, whose 20 entries record the first round.

## Checks

- Full suite on the committed tests: 5389 of 5409 passed, 20 failed; the 20 are the entries of `qa_reports/expected-red_e719-integrator-window.txt`, each explained by this ticket.
- A scratch implementation of the whole ticket, in a clone outside the worktree, turned every listed test green, with `test/e177b-mailbox-watch.test.mjs` unchanged; the commands of S11 and S13 passed there (S13 against the clone's own head).
- Thirteen single-line faults put into that implementation were each caught by S2, S3, S4, S5, S7, S8 or S14.
- All tests run headlessly. The watch tests of this ticket use the injected clock and no real sleep; "AC9 script end to end" starts the real script and waits up to 20 seconds for each line.

## After the first code review

The review found three gaps in the mailbox watch tests and none in the code. S15 to S17 close them, and S18 covers the `reset:` line, which had no test. Several new messages of one reading are written with one write between two readings of the injected clock. The helper `send` now takes several messages for one write; S6 to S8 check what they checked before.

Each one-line fault below was put into a scratch copy of `scripts/mailbox-watch.mjs`; without a fault all seven tests of the file pass.

| fault | red tests |
|---|---|
| only the last new message is judged | S15 |
| only the first new message is judged | S8, S15 |
| one ack that answers nothing holds the whole file | S15 |
| one ack holds the whole file, whatever is beside it | S8, S15 |
| the topic of any message counts, not only of a proposal | S16 |
| the `re:` of an ack is not normalized | S17 |
| a reset reports the held acks of the other files | S18 |
| no reset line while acks are held | S18 |

Full suite on the commit that adds S15 to S18: 5413 of 5413 passed, exit code 0.
