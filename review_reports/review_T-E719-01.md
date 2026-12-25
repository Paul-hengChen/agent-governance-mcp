# Review — T-E719-01

covers: T-E719-01, T-E719-02, T-E719-03, T-E719-04, T-E719-05, T-E719-06, T-E719-07, T-E719-08

## Summary
The status watch prints three cases and lists every lane at expiry, the mailbox watch holds back acks that answer no proposal, seven texts go into the two SOPs and the lane rules, and the context budget counts characters. Scope: S1 to S14 of `docs/tickets/E719.md`, tests and code.

## AC Completeness
S1 — implemented — tools/lane-status.ts:1085, 1307
S2 — implemented — tools/lane-status.ts:1087
S3 — implemented — tools/lane-status.ts:1088
S4 — implemented — tools/lane-status.ts:1089, 1139
S5 — implemented — tools/lane-status.ts:1093, 1285
S6 — implemented — scripts/mailbox-watch.mjs, `allHeld`
S7 — implemented — scripts/mailbox-watch.mjs, `answersProposal`
S8 — implemented — scripts/mailbox-watch.mjs, `runWatch`
S9 — implemented — content/skill-integrator.md:5, 62, 98, 99, 110
S10 — implemented — content/coord-01-core-head.md:6
S11 — implemented — docs/lane-protocol.md:175
S12 — implemented — test/context-budget.test.mjs
S13 — implemented — docs/agent-map.md is unchanged and no line it cites moved
S14 — implemented — tools/lane-status.ts:1289

## Correctness
No defect found in the implementation. Three test defects, each shown by a one-line fault in a scratch copy that leaves the tests of this ticket and `test/e177b-mailbox-watch.test.mjs`, `test/e178b-lane-watch.test.mjs` and `test/e223-watch-rearm-gone.test.mjs` green:

required — test/e719-mailbox-watch.test.mjs — no test gives the watch several new messages of one file in ONE reading of which only some would be held. The ticket (Context, part 2) holds a file only when all its new messages are held. With `allHeld` judging only the last new message (`e.messages.slice(-1)`), a question followed by an ack within one interval is not reported until the watch expires; with a file held as soon as one of its acks answers nothing, a pause ack beside an ordinary ack is not reported either. Both faults pass every test. Wanted: an added scenario with a question and then an unrelated ack in one reading, and an ack that answers the proposal beside one that does not, in both orders, each reported at once.
required — test/e719-mailbox-watch.test.mjs — no test shows that only the topic of a `type: proposal` counts in case (ii) of part 2. With the check of the type removed there, an ack whose `re:` holds the topic of a `close` or `reply` wakes the integrator, which is what this ticket removes, and every test passes: in S6 no ack names the topic of a message that the file holds. Wanted: an ack that holds the whole `re:` of a `close` or `reply` stays silent.
required — test/e719-mailbox-watch.test.mjs — no test covers that the watch reads an ack's `re:` in the forms the send command accepts (`to-lane.md#<n>`, `#<n>`). The code does it and existing code decides the meaning (`normalizeRe`), but with the call removed every test passes. Wanted: such an ack to the proposal is reported, one to the `close` is held.
recommended — test/e719-mailbox-watch.test.mjs — a `reset:` line has no test at all, before this change or after it: neither that it is printed while acks of another file are held, nor that it leaves them held.
optional — scripts/mailbox-watch.mjs, `runWatch` — reading every file before judging any also makes a report independent of the order of the files; good, and S8 covers it with both orders.

Readings that the ticket does not spell out: (1) the forms of `re:` are accepted: they mean `to-lane#<n>` wherever the send command writes them, and the difference can only wake, never hide; (2) a `reset:` line alone does not bring held acks along, accepted: it reports no message, and the held acks stay listed with the next report or at expiry; (3) the minutes at expiry are counted to the clock at the moment of expiry, accepted: "since then" is measured when the line is printed, and the spec's "deadline" is the same moment except for the delay of a timer.

Older tests: the deleted "AC2 transition line" checked only `changed:` lines that no longer exist; S1 checks the silence, and the field order of the state line is still checked by "AC1 baseline on start". The changed tests keep the checks of the degraded lane list, the argument rules, the real script, the pre-review state and the re-arm fingerprint. The seven caps, the three lower bounds and the two cap readers were measured again in characters.

## Quality
ok

## Architecture
optional — tools/lane-status.ts — the export `diffWatchState` is gone; no file of the repository used it outside this module.

## Security
ok

## Performance
optional — scripts/mailbox-watch.mjs, `allHeld` — while acks are held, `to-lane.md` is read again at each reading; one small file per interval, no concern.

## Verdict
CHANGES_REQUESTED — the code meets S1 to S14, but the mailbox tests pass on faults that would hide a question or a pause ack until the watch expires.

## Round 2 — APPROVED — by code-reviewer

covers: T-E719-01, T-E719-02, T-E719-03, T-E719-04, T-E719-05, T-E719-06, T-E719-07, T-E719-08

## Summary
Four scenarios (S15 to S18) and their tests join the mailbox watch tests; no source file changed since the first round. Scope: the changes since that round, judged with the whole feature, S1 to S18 of `docs/tickets/E719.md`.

## AC Completeness
S1 to S14 — implemented — unchanged since the first round, evidence there
S15 — implemented — scripts/mailbox-watch.mjs, `allHeld`
S16 — implemented — scripts/mailbox-watch.mjs, `answersProposal`
S17 — implemented — scripts/mailbox-watch.mjs, `answersProposal` through `normalizeRe`
S18 — implemented — scripts/mailbox-watch.mjs, `runWatch`

## Correctness
ok

The findings of the first round, each checked again with one-line faults in a scratch copy, where the unchanged code passes:

- Several messages in one reading: closed by S15. It turns red when only the last new message is judged, when one unrelated ack holds the whole file, and when one ack of any kind holds it. Both pairs run in both orders, with one file and with two.
- Only the topic of a proposal counts: closed by S16. It turns red when the check of the type is removed. The file also holds a proposal with another topic, so the test does not pass for want of one.
- Other forms of `re:`: closed by S17. It turns red when the call of `normalizeRe` is removed; the forms are checked for the proposal and for the close.
- The `reset:` line (recommended): closed by S18. It turns red when a reset brings held acks along, when no reset line is printed while acks are held, and when a reset keeps the old baseline.

The added scenarios agree with part 2 of the ticket's Context: S15 with "all of them are held", S16 with case (ii), S18 with "when a reading reports any file", since a reset reports no message. S17 extends case (i) only by what `normalizeRe` of the send command already decides. Each carries its `Added:` and `Verification:` line, and no earlier scenario changed.

S6 to S8 check what they checked before: apart from the brackets that make each message one argument of `send`, their text is identical, and the helper writes the same blocks. Faults in the unreadable file, the unknown number, the file name and the lines at expiry still turn S7 or S8 red.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — the three required findings and the recommended one are closed, and S1 to S18 are met.
