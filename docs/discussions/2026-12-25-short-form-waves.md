# A ticket of the short form costs a second approval

Spec-workshop run, 2026-12-25. Source: the human's request in this session: a ticket that spec-workshop cuts in the
short form has no wave table, so every fan-out of one needs a separate approval of its manifest. Line numbers are those
of `main` @ `b4350e38`.

## Survey

- **Where the second question comes from.** The integrator goes on from its manifest without the human only when the
  manifest was built from a committed wave table that the human approved, and `fanout.mjs waves` exits 0
  (`content/skill-integrator.md:83`). The short form writes no table (`content/skill-spec-workshop.md:27`), so the command
  ends with `WAVE_TABLE_ABSENT` and exit 2 (`tools/fanout-waves.ts:83-87`), and the integrator asks. Nothing says so
  before the start: `precheck` looks at where the record is, not at its table (`tools/conductor.ts:548-554`).
- **How often.** 31 manifests were written since 2026-11-30
  (`git log --since='2026-11-30 00:00' --diff-filter=A -- 'specs/fanout-*.md'`), and four of them asked the human. E623 and
  E701 had no wave table, because both were cut in the short form. A third had a table that the tool could not read
  (`git show 9d54361e:specs/fanout-conductor-s9.md`, line 102). For the fourth, two tickets lacked a path
  (`git show ad4bda2e:specs/fanout-resume-stopped-ticket.md`, line 85). The other 27 went on by themselves. For E623 and
  E701 the human was there and answered in under one minute and in about three (session records on the human's machine, not
  in this repository). At night such a run waits for the morning, because an agent never approves a new manifest
  (`docs/unattended-mode.md:142`).
- **Several such tickets.** E539 and E540 were approved in two records without a table, so a third had to plan their waves
  (`docs/discussions/2026-12-07-v510-tail.md`). Two more records of that kind joined tables of earlier ones
  (`docs/discussions/2026-12-05-merged-waves.md`, `docs/discussions/2026-12-14-e580-e585-merged-waves.md`). The SOP says
  nothing about such a record.
- **Why the short form has no table.** The ruling of November 2026 says that one confirmation files the ticket and that no
  table is made; it gives no reason. The same ticket, E423, made the approved table the condition for going on without a
  second approval (commits `20caee14` and `8141284e`).
- **The start.** For the short form the SOP gives only `teamwork` and the ticket's path
  (`content/skill-spec-workshop.md:64`). There pm's cut needs an approval of its own, except for a small cut within
  `cutApprovalAutoTier` (`content/const-08-chain-31-mid.md:1-2`), and nobody merges: only the integrator may
  (`content/const-15-core-tail.md:15`), and the coordinator SOP has no step for it (searched in `content/coord-*.md`).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-25 | Does the short form write a wave table too, one row for its ticket, which the human approves in the same confirmation as the ticket? | Yes. The approval stays the human's own, in spec-workshop; the integrator's comparison and the tools stay as they are. | "The short form writes no wave table" (`content/skill-spec-workshop.md:27`; E423, from the ruling of November 2026 that one confirmation files the ticket and that no wave table is made) |
| Q2 | 2026-12-25 | When tickets that were approved separately are to run together, does spec-workshop write a new record that only plans their waves, which the human approves once, and does its SOP say so? | Yes. Tickets cut in one run share one wave table and are approved with it. | — |
| Q3 | 2026-12-25 | After the approval of a ticket of the short form, does spec-workshop run `precheck` and give the conductor's start command, with `teamwork` only as the alternative? | Yes. The line of the alternative says that pm's cut needs an approval of its own there and that `teamwork` does not merge. | "For a ticket of the short form — no check; two messages: the `teamwork` prompt, then the ticket's path" (`content/skill-spec-workshop.md:64`; E705) |
| Q4 | 2026-12-25 | Does `precheck` stay without a warning about a record that has no wave table? | Yes, no warning. | — |
| Q5 | 2026-12-25 | Does this change also correct the two places of `README.md` that say every new manifest goes to the human? | Yes: only a manifest that no approved wave table covers needs the human's approval. | The example "every new manifest" in R20 of `docs/discussions/2026-12-07-readme-v5.1.0.md`, for the text of the README only |

## Not taken

- **Treat an approved ticket without a table as one wave.** A tool would have to read the approved ticket from the approval
  row, which is free text: that of E701 also names E694 and E700.
- **Ask at the approval whether the ticket will be fanned out**, and write a table only then. One more question for every
  ticket, and a ticket that is fanned out after all still asks twice.
- **Let the conductor take ticket ids and work out the waves.** The largest change, and allowed paths alone miss some
  overlaps (`docs/discussions/2026-12-05-merged-waves.md:34`).

## Settled while cutting

Nobody ruled on these; the approval covers them.

- **What is no longer asked at the manifest.** There the human could also change the model pins and name a lane whose cut
  they want to see. A run of one ticket now skips that, as a run with a wave table always did. Such a wish is said at the
  approval, and the record carries it to the integrator, as `docs/discussions/2026-12-07-v510-tail.md` did for E539.
- **A ticket that waits for one outside its table.** `depends on` takes only tickets of the same table
  (`tools/fanout-waves.ts:132`), and no tool looks at the others when a run starts. The records of E703 and E708 say it in
  words. E709 has the role say it with the start.
- **The order in the short form.** The ticket file and the table are written before the confirmation, no longer after it.
  The checks read both, and `fanout.mjs waves` ends with `TICKET_FILE_ABSENT` when the file is missing. A table that fails
  only at the manifest would ask the human twice after all, as `specs/fanout-conductor-s9.md` did. When the human
  declines, the role deletes the ticket file, so that nobody builds it later (`content/coord-01-core-head.md:77`).
- **Two words of the rulings.** By Q3 pm's cut needs an approval of its own under `teamwork`. The SOP says "usually":
  where `cutApprovalAutoTier` is set, with its default limits, a cut of at most two files and no more urgent than P3 passes
  without the human (`docs/config.md:182-191`). By Q2 the new record only plans the waves. The SOP leaves out "only" and
  names the comparison of the allowed paths. The two records that joined tables (*Survey*) both made it, and each also
  corrected a ticket: E499 in `docs/discussions/2026-12-05-merged-waves.md`, E585 in
  `docs/discussions/2026-12-14-e580-e585-merged-waves.md`.
- **A ticket with a `Merge:` line** may now be cut in the short form. `docs/ticket-format.md:311-312` kept it out because
  such a ticket had to run in a lane. Now it says how to start one: with the conductor or the integrator, not with
  `teamwork`, which does not always open a lane (`content/coord-03-core-fallback.md:12-15`). So the SOP does not offer
  `teamwork` for such a ticket.
- **Without a remote** `precheck` refuses and names the `integrator` prompt. `teamwork` works there: `agc feature start` was
  tried in a repository without a remote. The SOP says so, because so far such a ticket got `teamwork` at once.
- **The architecture map** gives the human's approval at Stage 2 as the rule (`docs/agent-map.md:118,192`). It gets the
  same correction as the README.
- **Records approved before this change** stay as they are, and their fan-out still asks. There is none here: of the 193
  ticket files on `main`, 186 are `done` and 7 are stopped for good.

## Trial

The wording of E709 was tried on a copy of `main`. The whole suite ran 5,353 tests, and 14 failed. Eight of them fail in an
unchanged copy too and pass in the checkout. The other six compare the sentences that the change replaces: two in
`test/e423-spec-workshop.test.mjs`, three in `test/e480-spec-workshop-sourcing.test.mjs` and one in
`test/e481-ticket-reviewer.test.mjs`. The SOP grows from 3936 to 4118 tokens by the measure of
`test/context-budget.test.mjs`; with that limit raised, nothing else failed. The two commands of the ticket fail on today's
documents and pass on the changed ones.

With a table of one row added to their records, `fanout.mjs waves` passes the manifests of E701 and E623
(`git show e438ce7d:specs/fanout-e701.md`, `git show a80d8186:specs/fanout-e623.md`).

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E709 | the short form writes a wave table that is approved with the ticket; the SOP says how approved tickets of several records run together, and gives a ticket of the short form the same start | Q1–Q3, Q5 |

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E709 | — |

E705 and E706, whose texts E709 changes, are `done`.

## Review

2026-12-25, ticket-reviewer as a subagent, in the full steps, 2 rounds, 10 challenges (1 blocking, 9 advice), all closed by
changes. The blocking one: the start offered `teamwork` for every ticket of the short form, which the ticket format forbids
for a ticket with a `Merge:` line. The review also corrected a number of this record: four of the 31 manifests had asked
the human, not two. Round 2 replied `close`. Its two points, that a declined ticket would leave its file behind and that S4
did not ask for the sentence about a missing remote, were taken in afterwards and needed no further round.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-25 | human | The ticket E709, the wave table (wave 1: E709, no dependency), the rulings Q1–Q5, which the human confirmed as their own, and the points under *Settled while cutting*. No wish on the models or on seeing pm's cut. | this session, spec-workshop |
