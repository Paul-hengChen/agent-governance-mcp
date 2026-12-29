# Checks before the approval of a cut

Spec-workshop run, 2026-12-28.

Source: issue #537. The human named issues #537, #536 and #538 and then narrowed the run to #537. Line numbers are
those of `main` @ `331dbe09` unless a commit is named.

The fan-out of E731 to E733 ran in the same primary checkout while this run asked its questions, so this record was
kept outside the checkout until that run had ended. The survey was made at `3585ecde`; what was checked again at
`331dbe09` stands under *After the approval*.

## Survey

### The two rules, and who looks at them today

1. **A scenario about the text of a document is verified by a command.** The rule is *Tests never read documents*
   (`docs/ticket-format.md:127-134`). The ticket checker reads the form of a verification line and not what the
   scenario is about (`tools/ticket-file.ts:183-216`). The eight checks of the ticket review do not name it
   (`content/skill-ticket-reviewer.md:18-25`). It is enforced once the test exists: `test/e538-no-doc-reads.test.mjs`
   runs `scripts/check-doc-reads.mjs` over every test file.
2. **A case that the Context of a ticket decides has a scenario of its own.** This repository's guide for the test
   author says it (`.claude/skills/agc-qa-engineer/SKILL.md:33`); nothing says it to whoever writes the ticket. The
   ticket format says what happens when such a case turns up during the work: it is appended
   (`docs/ticket-format.md:167-174`). Two roles of the lane look for it: pm at the cut (`content/skill-pm.md:15`, *A
   case the ticket's scenarios miss*) and qa-engineer while it writes the tests (`content/skill-qa-engineer.md:36`).
   Before the approval nobody does: the done condition of spec-workshop asks that every scenario has one
   verification (`content/skill-spec-workshop.md:22`), and the second check of the ticket review follows the rulings
   into scenarios, not what the Context alone decides (`content/skill-ticket-reviewer.md:19`).

### What a breach of the first rule cost

Thirteen tickets were approved with such a scenario after the rule was written on 2026-12-07 (`246d1d1f`): E550, E552,
E557, E564, E565, E567, E604, E606, E611, E613, E622, E697 and E700. Five of them needed a ruling of the human. The
lanes of E567 S6 (stopped by `338c8732`; the ruling is in the ticket, *Decisions made during the work*), of E604 S3
(`docs/tickets/E604.md:62-64`), of E622 S4 with a part of S10 (`docs/tickets/E622.md:241-242`) and of E697 S3, S4, S5
and S7 (`docs/tickets/E697.md:106`) stopped for it. For fourteen scenarios of E700 the ruling came before its lane
started (`git show 05c09bfd^:specs/fanout-e694-e700.md`, line 115). Question Q1 named four tickets, without E567; the
human was told the right number before the approval.
None of the 33 tickets E701 to E733 has one; this session's author looked for them by hand at each of those cuts, from
a note of its own.

**A trial of a mechanical check.** Over the first committed version of every ticket file, it names a scenario when the
verification is a test, the `When` line says that something `is read` or `are read`, and the `Given` or `When` line
names a `.md` file outside `content/`, `templates/` and `test/fixtures/` that git tracks or that is an allowed path.
Of the 1,203 scenarios of E538 to E733 it names 31: 30 read a document, and one does not (E554 S9, the task file of a
scratch workspace). The 30 are the scenarios of the thirteen tickets above. In E701 to E733 it names none of 330.
Without asking git it names two more that are not documents, a file of `content/` and one of `templates/` given by its
bare name (E587 S3, E617 S3). In today's tree nine finished tickets and two abandoned ones hold such a scenario that
still says `automated test`, so the check can apply to tickets at `not started` only: CI fails when a finished ticket
has a format problem (`scripts/check-scenario-tests.mjs:143-144`).

**A prototype of it.** Built into `runCheckTicketsCli` (`tools/ticket-file.ts:318-357`) in a scratch clone of
`3585ecde`, for tickets at `not started` only. It takes a named file for a document when the file exists in the
repository or the ticket's allowed paths name it, so it needs no git. Over the first committed versions it names the
same 31 scenarios and none of E701 to E733. It also looks at the form `test <file> — <title>`, which adds none to the
31; with that form, 14 finished and two abandoned tickets of today's tree hold such a scenario. The 218 ticket files of
today pass, because none of these is at `not started`.

**The whole change.** E734 was built from its own text in a scratch clone of `3585ecde`. S1 to S5 hold with the tables
of the ticket, and 23 deliberately wrong builds of the check each turn at least one of S1 to S4 red; the commands of
S6, S7, S9 and S10 pass with the change and fail without it. The whole suite ran on a first form of the change: 5,517
tests, 4 failures, all of them about the size of the spec-workshop text or the run of sentences in its step 5
(`test/context-budget.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`,
`test/e719-context-budget.test.mjs`). With the first two brought up to date the other two pass. On the form that the
review closed the whole suite passes: 5,517 tests, 0 failures, 0 skipped, and `scripts/check-scenario-tests.mjs` finds
the 838 named tests of the finished tickets. No test of E734 itself is among them; the scenarios were proven by a
script outside the repository.

### What a breach of the second rule cost

In the 13 tickets E718 to E730 the lanes added 33 scenarios, 13 by pm and 20 by the test author
(`grep -c 'Added:' docs/tickets/E7*.md`). Five of the 13 lanes were sent back once by the first review
(`review_rounds` in `.current/history/2026-12/<lane>/metrics.jsonl`), four of them (E719, E722, E726, E727) because
behaviour that was already decided had no test. The second round of these four, qa-engineer, sr-engineer and
code-reviewer again, took 22.6 of their 82.8 million cache-read tokens, 27%, and 91 minutes (summed from the session
records of the lanes).

**A trial of the second check.** Fresh subagents read approved tickets, and nothing else, sentence by sentence, and
listed the cases that the prose decides and no scenario covers. Four of them read one ticket each, one read E728, E731
and E733 together. Seven tickets were tried, each as approved: E727 and
E728 at `22845ba0`, E731, E732 and E733 at `46e71cbb`, E719 at `31231481`, E726 at `dd9d1c9b`. The first five had a
first wording, the last two a narrower one, which leaves out what stays as it was and puts cases of one rule together.
The scenarios that the lanes added later are the key; for E731 to E733 those added by 18:50 of 2026-12-28, while the
lanes of E732 and E733 still ran, each after one review that had sent the work back.

| ticket | entries listed | later scenarios found | missed |
|---|---|---|---|
| E727 | 28 | 10 of 14 | S27, S31, S32, S34 |
| E728 | 30 | 2 of 2 | |
| E731 | 11 | 1 of 1 | |
| E732 | 46 | 8 of 13 | S22 to S26 |
| E733 | 17 | 3 of 4 | S12 |
| E719, narrower wording | 15 groups | 3 of 5 | S17, S18 |
| E726, narrower wording | 21 groups | 5 of 9 | S25, S26, S27, S28 |
| all seven | | 32 of 48 | |

- By who added them: 16 of the 17 that pm added, 16 of the 31 that the test author added.
- By when: 29 of the 31 that were added before a review, and 3 of the 17 that were added after a review had sent the
  work back (E719 S15 to S18, E726 S25 to S28, E727 S32 to S34, E732 S22 to S26, E733 S12). Those come from the code
  and from broken variants of it, which the ticket alone does not show. None of the five send-backs would have been
  avoided.
- When Q3 was put, the key held 42 scenarios, of which 32 were found; the six of E732 and E733 that came after their
  reviews were added since, and none of them is on the lists.
- **Counted again on 2026-12-29, after the lanes had ended.** A second review sent E732 back once more, and three
  scenarios came with it, S27 to S29. The list of the trial holds the cases of S27 and S28 and one of the two of S29:
  34 of 51 later scenarios were found, and half of one more. That review named two gaps (`9cd019b7`), and one of them,
  an option that does not exist, is not on the list, so this send-back would not have been avoided either. E731 and
  E733 got no further scenario.
- It also found places where a ticket contradicts itself or is silent. E726 lets a label hold `/` ("of the same kinds"
  as the path) while the sentence it prints leaves `/` out; E719 S1 has a new lane print nothing while its Context has
  a lane that is first seen in `Blocked` print a line; E726 gives no outcome for a state file that names no target.
- Cost: 135 to 156 thousand tokens for each agent that read one ticket, 158 thousand for the one that read three
  (cache reads, cache writes and output together), and 6 to 8 minutes, all of them at the same time. The search of E734
  took 254 thousand and 9 minutes (*Review*). Question Q3 named about 100 thousand a ticket, which was the sum of the
  five agents divided by the seven tickets; the human was told the right figures before the approval. Counted the same
  way, the ticket review of E731 to E733 took 3.2 million, and the first round on E734 9.8 million.
- Many entries became no scenario: with the first wording 88 of 132. Most say that something stays as it is, or name
  the place or the wording of a sentence in a document.

## Rulings

Q-numbered rows are rulings made in this session. Each was put with a recommendation. To the first batch, Q1 and Q2,
the human answered "兩題都照建議". That answer came after Q3 had been put as well; it names two questions, so it was
taken for the two of the first batch and Q3 was asked again. The answer to Q3 was "照建議，核准前派子代理找漏掉的情境".
Each recommendation was accepted unchanged; the request for approval said so, and the human confirmed on 2026-12-29
that the three rulings are their own (*Approval*).

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-28 | Does the ticket checker report, before the approval, a scenario that is marked `automated test` and whose `When` line has a document read? | Yes. `check-tickets` reports it as a problem of a ticket that is `not started`; the document is a `.md` file outside `content/`, `templates/` and `test/fixtures/`. Finished tickets are not affected. A false report is answered by rewording the `When` line. | — |
| Q2 | 2026-12-28 | Does the record stay outside the checkout until E731 to E733 are merged, and move into `docs/discussions/` then? | Yes. The line numbers are checked again against the new `main` before it is written into the repository. | — |
| Q3 | 2026-12-28 | Does a fresh subagent look, before the approval, for the cases that a ticket's Context decides and no scenario covers? | Yes. Before the ticket review it reads the ticket alone, sentence by sentence, and lists those cases; spec-workshop answers each with a scenario or with the reason in the record why it needs none. It is a step of spec-workshop and no ninth check of ticket-reviewer. It is not expected to save a round of review in the lane. | — |

## Open questions

None.

## Not to do

- A ninth check of ticket-reviewer (Q3).
- A change of how pm and qa-engineer add a missing scenario in the lane. They stay the second net: the trial missed 16
  of 48.
- The step of pm that issue #509 asked for. That issue is closed and was not taken up here; the figures it waited for
  are those of the second trial above.
- A search for the ticket that an agent ruling writes in unattended mode (`docs/unattended-mode.md:120-125`).
- A check of finished tickets, or a rewrite of the 16 that hold such a scenario (Q1).
- Other words for reading than `is read` and `are read` (Q1).
- A write to the tracker. The human asked for none; issue #537 stays as it is.
- Issues #536 and #538, which the human took out of this run.

## Settled while cutting

Decided by spec-workshop while the ticket was written, inside the rulings above. None was a question of its own; the
human sees this list before the approval.

1. One ticket for Q1 and Q3. Both change `docs/ticket-format.md`, so two tickets would need two waves.
2. The checker also looks at a scenario verified by `test <file> — <title>`. Q1 named `automated test`; the test author
   puts the other form in its place once the test exists, and the problem would then go away with nothing mended.
3. The checker takes a named file for a document when it exists or when `allowed paths` lists it. The ticket format says
   "tracked by git"; asking git would be slower and would miss a document that the ticket is to create.
4. The problem comes from the command `check-tickets` and not from the function that parses a ticket. That function also
   serves the lane launcher, the check of the scenarios at PASS and CI, where a new problem would stop a run.
5. The search comes before the ticket review, once for each ticket. What the review changes later is not searched again;
   whoever changes the prose brings the scenario with it.
6. The rule stands in the ticket format, where everyone who writes a ticket finds it, and the search in the SOP of
   spec-workshop. The rule is the narrower wording of the trial with three changes: it says what the prose of a ticket
   is, that several cases of one rule may share a scenario, and what is done with a decided case that gets none. In
   that form it was tried once, on E734 itself (*Review*).
7. The README and `docs/architecture.md` keep their texts: what they say of the ticket review stays true.
8. The checker does not tie the words `is read` to the document. A scenario that names a document and has the output of
   a tool read is reported too; its author words the `When` line for what runs. No test holds this, so that a later
   change may lift it.
9. A case that the search lists may be answered with a corrected sentence too, where the ticket contradicts itself or
   leaves something open. Q3 named a scenario or a reason.
10. The short form gets the search as well. Its one ticket is approved in one confirmation, with no other look at it than
    the ticket review.
11. An interface detail is what the whole ticket leaves open, where the ticket format said "the scenarios"
    (`docs/ticket-format.md:170`); otherwise an exit code that the Context fixes would be both decided and left to the
    test author.
12. The number E734 is free on `main` and not reserved while this record is outside the checkout: a finding of a running
    lane could take it. It is checked again together with the line numbers (Q2); the ticket's S6, S7 and the name of its
    test file hold it. (It was still free at `331dbe09`.)

## Tickets

- **E734**, `docs/tickets/E734.md`: the checker's new problem (Q1), the rule and the search (Q3).

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E734 | — |

## Review

### The search for decided cases, tried on this ticket

2026-12-28, before the ticket review. A fresh subagent read E734 and the section *Every decided case has a scenario*,
nothing else: 62 sentences, 254 thousand tokens, 9 minutes. It listed 13 groups of cases, three contradictions, six
places that were left open and three commands that checked less than their `Then` line says.

- **Answered with a scenario:** groups 1, 3, 4, 5, 7, 8, 10, 11 and 12. They became rows of the two tables in part 1 of
  the ticket, and S3.
- **Answered with a corrected sentence:** group 2 (the two abandoned tickets are at `stopped`; S4 also tries a status
  that is not valid), group 6 (the directory of the run is the repository root), group 13 (one line, in S8); the
  contradictions (the `When` line of S8, what the record holds of a search, the two ways to leave a case out); of the
  open places, a line number behind a path, the heading, `is read-only`, a missing `When` or `Then` line, and a ticket
  that is drafted during the review.
- **No scenario:** group 9, which of several things is read (*Settled while cutting*, 8); of group 13 the number of
  characters, because that the rest of the text stays is checked on the diff; and a search that fails, which is sent
  again like any other.
- The three commands now compare the whole text and its place.

### The ticket review

2026-12-28, by the subagent `ticket-reviewer`, on E734 and this record.

Round 1: one blocking challenge and twelve advices.

- **C1, blocking, fixed.** A build could pass every scenario and miss each document in a folder whose name begins with
  a dot, this repository's role guides among them. The table has a row for it (A8).
- **C2, fixed.** Three more rows: a name at the end of a sentence (A9), two `When` lines (A10), a path behind a
  placeholder, which the ticket had not decided (B13).
- **C3, C8, C9, C10, fixed.** A wrong sentence about lines out of order; nine callers of the parser, not eight; the
  integrator as the third one that runs the checker; a fourth line of the map.
- **C4, C5, fixed; the human is told.** Two figures of the survey: thirteen tickets broke the first rule and five needed
  a ruling, not four; a search costs 135 to 156 thousand tokens a ticket, not about 100.
- **C6, C11, C12, fixed.** They are points 9 to 12 of *Settled while cutting*.
- **C7, fixed.** S9 is verified by a command: a test's title holds the size, and a ticket that names it would have to
  be edited with every later change of the text.
- **C13, fixed.** The guide of the test author in the survey, the result of the whole suite, and the two tests that are
  red as expected between the tests and the text.

Round 2: C1 to C13 fixed, no blocking challenge open, `close`. One new advice, C14, taken over as the reviewer had
tried it: three rows of the tables changed (A5, A8 and the `allowed paths` of the second table), so that three more
wrong builds turn a scenario red.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-29 | human | The ticket file E734; the wave table (wave 1: E734, no dependency); the rulings Q1 to Q3, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval, Q3 with the right cost of a search, which the request gave as 140 to 160 thousand tokens a ticket where the question had said about 100 thousand; and the 12 points of *Settled while cutting*. The request named four of them by themselves: the form `test <file> — <title>` is looked at too (point 2), a scenario that names a document and has the output of a tool read is reported (point 8), the short form gets the search (point 10), and a listed case may be answered with a corrected sentence (point 9). For the rest it pointed to this record and to the ticket. It also said that the search is not expected to save a round of review in the lane, and gave the result of the review, of the whole suite and of the 23 wrong builds. | the human's reply "確認並核准" to the request for approval in this session |

### After the approval

2026-12-29, before this record was written into the repository (Q2), at `331dbe09`, the merge of E731 to E733:

- Of the files that this record and the ticket cite by line, that merge changed one, `docs/agent-map.md`, in its lines
  184 and 187. The ticket cites line 187 for a checker that no npm lifecycle script and no CI step runs, and the line
  still says so of `check:tickets`. In the ticket only the commit that its line numbers are read at was changed.
- E734 is free: no ticket, backlog row, branch or specification has the number.
- 14 finished and two stopped tickets hold a scenario that the check would name, as before; none of E731 to E733 does.
- E734 was built from its text once more, on this commit: the same change, line for line. S1 to S5 hold, the commands
  of S6, S7, S9 and S10 pass, and each of the 23 wrong builds turns a scenario red. The whole suite passes: 5,553
  tests, 0 failures, 0 skipped, and `scripts/check-scenario-tests.mjs` finds the 878 named tests of the finished
  tickets.
