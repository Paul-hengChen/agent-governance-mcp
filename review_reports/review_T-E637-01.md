# Review — T-E637-01

covers: T-E637-01, T-E637-02

## Summary
Adds the subsection *Scenarios state the change only* to `docs/ticket-format.md` (8 lines) and re-points one citation in `docs/agent-map.md:117`; documents only, no code and no test.

## AC Completeness
S1 — implemented — docs/ticket-format.md:135-141, between *Tests never read documents* (:126) and *Filling in the test name later* (:143)
S2 — implemented — docs/agent-map.md:117 cites docs/ticket-format.md:276-278, the `done`, `stopped` and `waiting` rows
S3 — implemented — the full suite and its pretest step pass at c422a946

## Correctness
recommended — docs/ticket-format.md:140-141 — the text says the allowed paths are "checked on the diff" by "the fan-out check of the cut", but `fanout.mjs check --cut` compares the cut's planned files with the lane's owned files; `fanout.mjs check <manifest> <lane>` compares the diff. The ticket's Context fixes this wording and the ticket records the difference under *Decisions made during the work*, so the change follows its approved text.
optional — docs/tickets/E637.md:56 — S1's command checks the heading's position and one sentence, so a change in the rest of the paragraph would still pass it. For this review the whole subsection was compared by script with the ticket's Context block and with the spec's `tf.state-change-only`: identical.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1, S2 and S3 hold, the inserted text is the approved text word for word, and no finding blocks it.

Notes on the evidence:

- No test is the right outcome: every scenario has a `command` verification and a test may not read a document. The no-new-test record has one line per scenario.
- S1 and S2 were also run on two scratch copies. On the base documents S1 exits 1 and S2 exits 0; with the subsection inserted and the map left at `:268-270`, S2 exits 1, so S2 does catch a citation that was not moved.
- Removing the inserted lines from the ticket format gives the base file, and the citation is the only word that differs in the map.
- The commands of E536, E546, E557, E625, E631 and E633 that search the two documents still exit 0. No live document other than the map cites a line of the ticket format below the insertion.
- The lane check against 463161f7 reports 9 files changed and 0 out of bounds; in the ticket file only *Decisions made during the work* was added.
- Line coverage cannot be measured: the diff has no code. The builders and this review are pinned to the same model tier.
