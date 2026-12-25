# e719-integrator-window

## Problem Statement
The integrator's window is woken by lines that ask nothing of it: ordinary steps of a lane's chain on the status watch, and acks that answer no request of its own on the mailbox watch. After a compaction it keeps only the first part of its SOP and nothing tells it to read the rest again; the coordinator has the same problem. The context budget test counts a token as four characters, which is wrong by half, so its caps do not say what they claim. Contract, reasons and measurements: the ticket file.

## User Stories
- As the integrator, I want both watches to print only what I must act on, so that a wave does not spend tokens on idle wake-ups.
- As the integrator or the coordinator, I want my SOP to tell me to read it again after a compaction, so that I do not work from a part of it.
- As a maintainer, I want the context budget stated in characters, so that each cap is the size it names.

## Acceptance Criteria
Ticket: docs/tickets/E719.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14

| scenario | test task | build task |
|---|---|---|
| S1, S2, S3, S4, S5, S14 | T-E719-01, T-E719-02 | T-E719-06 |
| S6, S7, S8 | T-E719-03 | T-E719-07 |
| S9 | T-E719-04 | T-E719-08 (`content/skill-integrator.md`) |
| S10 | T-E719-04 | T-E719-08 (`content/coord-01-core-head.md`) |
| S11 | none: command in the ticket, run by code-reviewer | T-E719-08 (`docs/lane-protocol.md`) |
| S12 | T-E719-05 | T-E719-08 (the paragraph of part 3 f brings the coordinator bundle to its cap) |
| S13 | none: command in the ticket, run by code-reviewer | T-E719-08 (no line of the two cited files moves) |

## Copy / Strings
`<state>` is what `formatWatchState` returns today. The lines at the start, `expiring — re-arm` and both re-arm commands stay as they are.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| status.blocked | `[<lane>] blocked: <state>` | authored-here — S2 asks for lane, case and state; the form follows `[<lane>] baseline: <state>` |
| status.unreadable | `[<lane>] no longer readable: <state>` | authored-here — S3; `<state>` is `unreadable (<reason>)` and carries the reason |
| status.cut-unsent | `[<lane>] cut not in the mailbox: <state>` | authored-here — S4 |
| status.expiry | `[<lane>] at expiry: <state> — last state write <n> min ago` | authored-here — S5; `<n>` = whole minutes, rounded down, never below 0 |
| status.expiry-no-time | `[<lane>] at expiry: <state>` | authored-here — S5, S14; an unreadable lane, a gone lane, and a `last_updated` that is no time |
| status.usage | `print a lane only when it becomes Blocked, when its state can no longer be read or, with --mailbox-root, when it left the pm step with no cut in its mailbox; at the deadline list every lane with the minutes since its last state write` | authored-here — replaces "stream one line per lane handoff-state change until the deadline"; wrapped to the column of the usage text |
| mailbox.held-with-report | `changed: <key> count <n> (was <b>) — <file>` | S8 — "in the same form"; the line of today |
| mailbox.held-expiry | `held: <key> count <n> (was <b>) — <file>` | authored-here — S8, several watched files |
| mailbox.held-expiry-single | `held: count <n> (baseline <b>) — <file>` | authored-here — S8, one watched file; follows today's `new message:` line |
| sop.integrator-compaction | the fenced block of the ticket's Context, part 3 a, literally | E719 part 3 a |
| sop.integrator-launch-options | the fenced block of part 3 b, literally, its leading space included | E719 part 3 b |
| sop.integrator-watches | the fenced block of part 3 c, literally | E719 part 3 c |
| sop.integrator-idle-stop | the fenced block of part 3 d, literally | E719 part 3 d |
| sop.integrator-unacknowledged | the fenced block of part 3 e, literally | E719 part 3 e |
| sop.coordinator-compaction | the fenced block of part 3 f, literally | E719 part 3 f |
| rules.pause-ack | the fenced block of part 3 g, literally | E719 part 3 g |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- What the ticket's Context names under *Out of scope*: rotation, checks on final reports in a subagent, what the integrator reads at its start, `scripts/measure-context-cost.mjs`, the two caps of 550 tokens in other tests, `docs/agent-map.md`.
- The code of `launchOptions` (ticket E718, same wave).

## Dependencies / Prerequisites
No external reference and no design source. No architect step: the ticket fixes the design, two programs change, and no data model or shared interface does.

Points for the test author and the builder:

- **Checked at the lane's base** (`6272c845`): the lines the ticket cites in the owned files are where it says. The seven sizes and three savings measure as in its table, and the coordinator bundle with the paragraph of part 3 f is 84,489 characters. S11's command exits 1 and S13's exits 0.
- **Start lines and fingerprints.** The case of S4 needs `cut_approved`, and the lines at expiry need `last_updated`. Neither may enter the state line: that would change the lines at the start and every `--baseline` fingerprint.
- **Two cases at one reading.** Each case is judged alone. When `blocked` and `cut not in the mailbox` begin at the same reading, both lines are printed, in this order.
- **The readings that count.** The reading at the start counts, so a lane already `Blocked` there is not printed again. A tick without a lane list is no reading. A lane that was gone and returns counts as seen for the first time.
- **Expiry reads nothing.** The lines at expiry come from the last reading, as the re-arm command does today (`test/e178b-lane-watch.test.mjs`, "AC4 expiry and re-arm command"); the minutes are counted to the deadline with the watch's own clock.
- **Lanes listed at expiry** (S5, S14): every lane the watch has read since it started, and every lane that `--lanes` names. A lane known only from `--baseline` and gone at the start is not watched: it keeps its one `gone` line at the start.
- **Held mail.** The reading at the start counts too: messages between `--baseline` and the current count are judged like later ones. In a reading that reports a file, a file with held acks is reported wherever it stands in the order.
- **Expected-red.** Golden and caps come from the ticket's literal wording on a scratch copy (`node bin/agc-init.mjs trial`, `node scripts/capture-constitution-golden.mjs`). Until T-E719-08 these are red: "t-golden-byte-identity …" in `test/skill-manifest.test.mjs`, S1 of `test/e573-capture-stand-in.test.mjs`, S5 of `test/e516-spec-workshop-git-grant.test.mjs`, S3 of `test/e517-coord-batch-stop-lease.test.mjs`. The coordinator cap in `test/context-budget.test.mjs` is not: it is an upper bound, and the text is still 480 characters shorter. The manifest is written from a real run, not from this list.
- **After T-E719-08** a fresh capture changes no golden, and `content/skill-integrator.md` (280 lines) and `docs/lane-protocol.md` (178 lines) keep their line counts.
- **After T-E719-06** the build changes no `dist/` file outside `dist/tools/lane-status.*`.
- No code comments, no amended commit, no absolute local path in a tracked file. A test that no longer holds is deleted, not kept.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E719-01 | qa-engineer: tests for the status watch (S1–S5, S14) | none | 1 | `test/e719-status-watch.test.mjs` |
| T-E719-02 | qa-engineer: change or delete the older status watch tests that no longer hold | T-E719-01 | 2 | `test/e178b-lane-watch.test.mjs`, `test/e223-watch-rearm-gone.test.mjs` |
| T-E719-03 | qa-engineer: tests for the mailbox watch (S6–S8) | none | 1 | `test/e719-mailbox-watch.test.mjs` |
| T-E719-04 | qa-engineer: tests for the two SOP texts (S9, S10) and the coordinator golden from the ticket's wording | none | 2 | `test/e719-sop-texts.test.mjs`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt` |
| T-E719-05 | qa-engineer: context budget in characters, with the two tests that read its caps, and the test for S12 | T-E719-04 | 4 | `test/context-budget.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e517-coord-batch-stop-lease.test.mjs`, `test/e719-context-budget.test.mjs` |
| T-E719-06 | sr-engineer: status watch prints three cases and the lines at expiry, usage text, rebuilt output (S1–S5, S14) | T-E719-01, T-E719-02 | 5 | `tools/lane-status.ts`, `dist/tools/lane-status.*` |
| T-E719-07 | sr-engineer: mailbox watch holds back acks that answer no proposal (S6–S8) | T-E719-03 | 1 | `scripts/mailbox-watch.mjs` |
| T-E719-08 | sr-engineer: texts 3 a–3 g copied literally (S9–S13) | T-E719-04, T-E719-05 | 3 | `content/skill-integrator.md`, `content/coord-01-core-head.md`, `docs/lane-protocol.md` |
