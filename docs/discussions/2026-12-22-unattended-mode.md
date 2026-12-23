# Unattended mode: a fan-out that goes on when the human does not answer

Spec-workshop run, 2026-12-22. Source: the human's idea in this session: once the conductor is started, a question
that needs the human must not hold the whole run until they are back. Line numbers are those of `main` @ `589ae698`.

## Survey

- A batch lane waits for no typed approval: whatever needs the human stops its ticket (`docs/lane-protocol.md:62`,
  `:63`, `:67`). Unrelated lanes run on and dependents are not dispatched (`:70`).
- The integrator asks in its own window and mails the question to the conductor; no rule forbids a menu
  (`content/skill-integrator.md:273`). The conductor only notifies (`content/skill-conductor.md:15`). Mail and timers
  queue behind an open menu: in an earlier wave one menu question hid a lane's cut letter until the human answered.
- Only `人類` counts today: the decider values (`tools/fanout-manifest.ts:30`, `:869`,
  `scripts/check-bookkeeping.mjs:13`, `:318`), `check --cut` (`tools/fanout-manifest.ts:2348-2363`), the launcher's
  ruling and acceptance rows (`tools/lane-launch.ts:719`, `:733`) and the prompts it writes (`:122`, `:130`).
- A stopped ticket with a dependent, or a lane whose `approval` cell is `human`, keeps every later wave waiting,
  unrelated lanes included (`tools/lane-launch.ts:955`; tried with the built launcher and test stand-ins). The
  conductor never goes back to an earlier wave (`tools/conductor.ts:356`, `:656`).
- A merged ticket at `stopped — awaiting manual verification` lets its dependents start; only `--close-finished` keeps
  its window (`tools/lane-launch.ts:866`, `:886`). The release script reads the backlog's done-marks and never a
  ticket's `status` (`.claude/skills/agc-release-engineer/scripts/release.mjs:406`), and the CI check of named tests
  reads only `done` tickets (`scripts/check-scenario-tests.mjs:139`).
- A running launcher reads the manifest once, at its start (`tools/lane-launch.ts:993`), so a queued resume does not
  find a ruling written since; the human's rulings are affected too (reproduced on the built launcher).
- An edit to the manifest in the primary checkout between the bookkeeping commit and the merge makes `git switch` and
  `git merge --ff-only` refuse (tried in a scratch repository, exit 1 for both). So the conductor cannot write the
  human's replies into the manifest itself.
- spec-workshop has no subagent template, `tw_switch_role` refuses it (`tools/role.ts:18-26`) and its SOP forbids the
  dispatch (`content/skill-spec-workshop.md:48`). ticket-reviewer has no round limit
  (`content/skill-ticket-reviewer.md:36`).
- Of the 21 questions mailed to the conductor since 2026-12-18, 4 need a person under Q1 (3 device checks, 1 release)
  and an agent may rule on the other 17 (counted by hand in the conductor's mailbox, which git does not track).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-22 | May an agent rule when the human has not answered, and on what? | Yes. The integrator asks in text and sends a notification; a background timer runs 30 minutes while the other lanes go on, and a human answer wins at any time. Without an answer a spec-workshop subagent rules and a ticket-reviewer subagent reviews the ruling; on `close` the work goes on, otherwise that ticket stops. An agent may rule on everything, relaxing a definition of done, adding or removing tickets, changing scenarios, widening allowed paths and approving a cut or a manifest change included, except a device check and a release. Q1a sets the number of replies; Q1b, Q8 and Q9 change the part on device checks. | for agent rulings, R101 of `docs/discussions/2026-12-17-post-split-process-review.md` (no round limit) |
| Q1a | 2026-12-22 | How many replies may ticket-reviewer give on an agent ruling? | At most 5. When the fifth is not `close`, the ticket stops. | the 3 rounds first ruled in Q1 |
| Q1b | 2026-12-22 | Does a device check always need a person? | No. What a simulated environment can check is checked there; only what really needs a person goes to the person. Releases stay with the human. | the device-check exception of Q1 |
| Q2 | 2026-12-22 | Do agent rulings reach `main` or a separate branch, and how is one undone? | They reach `main` as usual. The human undoes one with a new commit or a new ticket, never by moving `main` back. | — |
| Q3 | 2026-12-22 | A setting or the default? | A setting per repository that holds the minutes to wait. Without it everything waits for the human, as today. | — |
| Q4 | 2026-12-22 | Is there a limit? | At most 10 agent rulings in a row since the human's last answer; then tickets stop for the human and unrelated work goes on. Reaching it suggests that the cut or the wave plan was wrong. | — |
| Q5 | 2026-12-22 | How is an agent ruling recorded? | With a third decider value, `代理`, in the manifest's Decisions table. `人類` is only for what the human decided. | — |
| Q6 | 2026-12-22 | Where does the human read the rulings afterwards, and what does the list hold? | In the conductor's window; a new conductor prints the list first. It holds the agent rulings nobody has ratified and the tickets that wait for the human. The human answers there with 「全部追認」 or 「推翻第 n 項」; a ruling without an answer stays valid and is listed again. Each item gives the decision, its basis, how to undo it and its cause, and the text before and after when a criterion, a verification or the set of tickets changed. Rulings that no check can prove wrong come first; at the limit of Q4 a warning stands on top. No extra file. | — |
| Q7 | 2026-12-22 | May an agent approve a lane whose `approval` cell is `human`? | No, and an agent never sets or removes that mark. | an exception to Q1 |
| Q8 | 2026-12-22 | Who decides that a simulation may replace the device? | An agent, and only with ticket-reviewer's `close`; in doubt the check goes to the human. The real program must run, without fake data, and the simulated environment must really have the thing to check. It runs at once, without the wait; its output goes with the list. | — |
| Q9 | 2026-12-22 | Does a ticket that needs a person's check wait, or is it merged first? | It is merged once every other check has passed, and later tickets go on. The person may do all checks at the end of the batch, or earlier. A failure is fixed by a new commit or ticket. The ticket waits only when a later one needs something that only the human can supply. Every check is done before a release. | in this mode, "the integrator does not merge this lane" in `docs/lane-protocol.md:69` |
| Q10 | 2026-12-22 | What if the integrator's window is gone or does not close, or a pull request's state cannot be read? | Notify the human and stop, as today. No new integrator is opened by itself and no agent rules on it. | an exception to Q1 |
| Q11 | 2026-12-22 | When is this built? | After the E631–E692 run. Until then the tickets are drafted outside the repository; afterwards line numbers are checked again, ticket-reviewer reviews them and the human approves. | — |
| Q12 | 2026-12-22 | How are the human's replies carried out? | The human answers in the conductor's window. The conductor records each reply with a script, and the integrator writes it into the manifest as a `人類` row and acts on it. When no integrator is left, the conductor opens a new one to finish. | — |
| Q13 | 2026-12-22 | A stopped ticket keeps every later wave waiting: is that changed? | Yes: only the tickets that depend on it wait, and the same holds for a `human` lane whose cut nobody has looked at yet. It applies to every repository and reads no setting. | the invariant in `docs/agent-map.md` that a later wave starts only when every lane of the current one is finished |
| Q14 | 2026-12-22 | Who runs a simulated check, and how is it recorded? | A fresh subagent that wrote none of that code. The output or screenshots are kept, the row says 「模擬驗收」, and it does not count towards the 10 of Q4. | — |
| Q15 | 2026-12-22 | When is a merged ticket that nobody has checked yet complete? | With the setting it stays `stopped — awaiting manual verification` until a person has checked it, then becomes `done`; agc's own release script refuses to release while one exists. Without the setting nothing changes: the check comes before the merge. | — |
| Q16 | 2026-12-22 | How does an integrator under a conductor ask the human? | Always in text, never with a menu. It applies to every repository and reads no setting. | — |
| Q17 | 2026-12-22 | What does ticket-reviewer see of an agent ruling? | The question, the options, the evidence and the ruling, but not which option the integrator recommended. The integrator opens both subagents; its recommendation goes only to spec-workshop. | — |
| Q18 | 2026-12-22 | Does the list show pending decisions that block nothing? | Yes, at its end: the items of the manifest's `### 待人類決定`. They are only listed, never given to an agent. | — |
| Q19 | 2026-12-22 | Which waves does this mode cover? | Only the waves a conductor opens. When the human opens the integrator, it waits for the human as today. | — |
| Q20 | 2026-12-22 | A new integrator finds that the repository does not match the handoff it takes over, and the human does not answer: may an agent let the wave go on? | Yes, when the ruling names the cause of every mismatch. If one has no known cause, the take-over stays stopped for the human. | in this mode, "list every mismatching fact and stop" in `content/skill-integrator.md:262` |
| Q21 | 2026-12-22 | A dependency has a HIGH or CRITICAL finding with no recorded decision, which stops every build, and the human does not answer: what may an agent decide? | Only an upgrade to a version that clears the finding; then the work goes on. Accepting the finding or dropping the dependency stays with the human: the release script only looks the advisory id up in the record (`.claude/skills/agc-release-engineer/scripts/release.mjs:1034`), so an accepted finding would not stop a release. | this one point of Q1 |
| Q22 | 2026-12-22 | May an agent approve a cut that a stop made necessary to change? | Yes. A ruling that changes a ticket's paths, scenarios or verification, adds a ticket or changes the waves goes on without the human. What the config keeps closed still waits: a schema change without `allowSchemaChange`, an armed design without `allowDesignArmed`. | the settled item that a new cut approval stays with the human |
| Q23 | 2026-12-22 | May an agent open a new fan-out manifest? | No, and stuck work never needs one: the tickets a ruling adds and the waves it changes go into the current manifest without the human. Only another batch after the last wave waits for the human. | — |

## Settled while cutting

Nobody ruled on these; the approval covers them.

- A wave's merge waits only while a timer, a ruling or a simulated check is under way. A question that stays with the
  human holds up its own ticket and the tickets that depend on it, nothing else, and a wave in which no lane can merge
  is closed with its bookkeeping alone.
- A step where the integrator stops and reports, such as a red check, is asked as a question too. Where only a
  forbidden command would get past it (a diverged target branch, a pull request whose checks never start, a refused
  auto-merge), nothing is asked: the human is notified and waited for.
- The manifest is not closed while a ticket waits for the human, a question left to the human has no answer, or an
  agent ruling is neither ratified nor overturned.
- The rules of the mode are in a file of their own, `docs/unattended-mode.md` (E697, E700). Each SOP names it in one
  short paragraph, so a repository that does not use the mode loads nothing more. It holds the only list of what stays
  with the human.
- An agent ruling stands for the human's decision wherever the integrator SOP asks for one, an insertion lane and a
  lane or wave given up included. It never replaces what Constitution §6 forbids and never opens a new fan-out
  manifest.
- A launcher refusal about the host or the config stays with the human too. So do a lease override and a hop
  continuation, which need a person (`content/const-08-chain-31-mid.md:6`, `docs/lane-protocol.md:54`), but the work
  goes on without them: a lease runs out by itself after 30 minutes, and at the hop cap an agent may rule that a new
  ticket takes the old one's place in its lane, where the work already is.
- In every repository a ruling that changes the cut may resume its ticket. `docs/lane-protocol.md:68` and
  `content/skill-integrator.md:152` exclude it today, but 14 of the 16 human rulings on a stopped ticket between
  2026-12-12 and 2026-12-22 changed its scenarios, verification or allowed paths, and the ticket resumed. E700 brings
  the text in line.
- A subagent shares the integrator's checkout, so it never commits: it writes changed and new tickets as copies next
  to the conductor's mailbox. The integrator checks them and commits them with the ruling's row on the wave's
  integration branch, which it opens early when needed and into which it first merges what has changed on `main`. The
  primary checkout stays on that branch until the wave's pull request has merged. The stopped lane takes the files
  from there, so a ticket resumes without waiting for a pull request, and the wave's pull request brings them to
  `main`. The integrator did the same on 2026-12-19 for two lanes after human rulings (`ba3062d8` for E615, `4963f84e`
  for E616). A trial with the real scripts took four states: before any lane is merged, after others are, on a branch
  that is red because of the lane itself, and after the wave's pull request has merged.
- While a pull request of the integrator's can merge by itself, nothing is written into the manifest or committed on
  its branch, because a commit made after the merge reaches nobody. The human's replies wait in the conductor's store.
  An agent ruling waits in the integrator's session, and is made again when that session ends first. At any other
  time, a red pull request included, both are committed at once.
- The human can answer in the conductor's window, in the integrator's, or by a pull request to `main` that settles the
  question in the ticket file, as for E638 on 2026-12-21 (#452), or gives the ticket up. All three are stored the same
  way, and no agent rules over them. Of two pull requests the later one counts; when one contradicts a reply that the
  human typed, the human is asked which counts. A pull request counts for each ticket it changes, also when the ticket
  was answered before (#453 changed E638 again 18 minutes later) or when an agent has ruled, and that ruling stays on
  the human's list until the human answers it there. When it is not clear which question a typed reply answers, the
  reply is stored as it is and the conductor asks. A stored reply, like an agent ruling, says by itself what was
  decided: words such as 「選 (a)」 get the option's text quoted in front, because a lane is told to go by that row
  alone. The integrator looks for such pull requests at fixed moments, for every ticket of the manifest, up to the
  report of a wave, and the list names those it took as answers; after the last wave only the conductor's window
  counts.
- Rulings are made one at a time, so no two of them work on the same file at once.
- A failed simulated check goes back to its lane on an agent row that the integrator writes itself. A ticket whose
  held lease has run out, and one that the integrator sends back after a person or a simulation had passed it, get
  such a row too. It counts towards the ten of Q4.
- A human reply on a ticket that is merged, or whose lane is gone, becomes a new ticket. Where a reply calls for a
  changed or new ticket, a subagent writes it from the human's words and ticket-reviewer checks it against them.
- When a ticket is given up, by a reply or by an agent ruling (Q1 lets an agent remove tickets), what becomes of the
  tickets that depend on it is settled before anything else starts, because today their lane waits forever or, once
  the branch is gone, starts without the work (`docs/config.md:387`). In a lane that has started and holds a ticket
  that is not given up, a finished one included, the ticket is changed instead of dropped: its session takes back what
  was built for it, the lane is merged, and once it is finished the ticket reads as abandoned. In a lane that never
  started the ticket leaves the manifest's row.
- A question whose timer or review ended with its session is asked again by the next one. A question left to the human
  stays with the human; a row beginning `留給人類` says why, and the conductor's list shows it.
- With the key set, a ticket that awaits a person counts like a finished one for the launcher: its window closes after
  the merge, and its lane can be sent back (E698). A check that passed before the ticket was worked on again does not
  count. The person can pass the checks of one ticket one after another, for example device by device (`部分驗收`).
- While anything waits for the human, the integrator does not stop its watches after two idle hours.
- The integrator reports a wave done only when every ruling and reply on record is carried out or waits for the human,
  the rows written after the wave's pull request are merged, and every lane of the wave or an earlier one is merged or
  given up, has stopped, is held, or waits for the human. The conductor does not check this: two trials, one with a
  resumed lane still running and one with a lane that a ruling had added and nobody had started, ended with
  `all waves done`.
- More changes apply to every repository. A ticket that waited on a resolved one goes back to `not started` (E700).
  The launcher finds a ruling written after its start, reads a stop reason that holds a colon, lets one ruling row
  resume its ticket only once, and can be told which row to resume on, because a ticket's last ruling row can answer
  another question than the one it is stopped on. It opens a lane only from a commit that holds the ticket files and
  the manifest row as the primary checkout has them, and only when that checkout has every change to them that `main`
  holds. It opens a lane that depends on a finished one only when that lane's work has landed: the finish record alone
  is written before the wave's pull request merges (E698).
- The conductor's script stores the replies next to its mailbox, and the integrator's session moves them into the
  manifest word for word, because of the refusal in the Survey.
- The CI check of named tests also reads merged tickets that nobody has checked yet (E696).
- When the commit a lane usually starts from does not hold the current files, the launcher tries the target branch,
  then the wave's open integration branch, where an insertion lane belongs. So the manifest's `base:` never has to
  move.
- The human sets the key; no ticket changes `.current/.config.json`. The mode needs `prAutoMerge` `true`, `waveDoneAt`
  `merged`, and a host with subagents and background timers.
- `test/e559-premise-check.test.mjs` S4 compares a whole SOP with the text E559 started from. It is outdated and E697
  deletes it.

## Tickets

| ticket | what it does |
|---|---|
| E694 | the decider `代理`, the shape of its rows, and the config key `unattendedAfterMinutes` |
| E695 | a stopped or `human` lane holds back only its dependents, in the launcher and the conductor (every repository) |
| E696 | the release script stops on a merged, unchecked ticket, and CI keeps checking the tests it names |
| E697 | spec-workshop as a subagent for one ruling, ticket-reviewer's review of it in at most five replies, and the first part of `docs/unattended-mode.md` |
| E698 | the launcher resumes a ticket on an agent ruling, finds a ruling written while it runs, uses each ruling row once, opens a lane only with current ticket files, and closes the window of a merged, unchecked lane |
| E699 | `conductor.mjs list`, `cap`, `answer` and `take-answers` |
| E700 | the integrator's and the conductor's rules in `docs/unattended-mode.md`, the lane protocol, the constitution sentence and one real run |

The allowed paths come from a trial of each change on a scratch copy: every test file that turned red is listed in its
ticket. The whole suite then ran on one copy that holds all seven trials: it turned no other file red. New SOP
sections and commands were tried with placeholder text, so a test that reads their wording can still turn red. Each
`command` verification was run on the unchanged tree (it fails) and on an edited copy (it passes).

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E694 | — |
| 1 | E695 | — |
| 1 | E696 | — |
| 2 | E697 | E694, E695 |
| 2 | E698 | E694, E695 |
| 2 | E699 | E694, E695 |
| 3 | E700 | E696, E697, E698, E699 |

## Review

2026-12-22 to 2026-12-23, ticket-reviewer as a subagent, 17 rounds, 171 challenges (64 blocking, 107 advice); none
touched a ruling. The blocking ones were all closed by fixes in the tickets or in this record, and so was the advice,
apart from one item that was refuted, about the title of a test that E691 has deleted since. Round 16 replied `close`,
and round 17 confirmed it for the final text. After the approval E691 was merged, so the line numbers and the test
lists were moved to `589ae698`. Round 18 confirmed that no scenario, rule or ruling changed; its 2 pieces of advice
are taken.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-23 | human | Ticket files E694–E700, the wave table (3 waves) and the points under *Settled while cutting*. They enter the repository after E691; line numbers and test lists are checked again then, and a change to a scenario or a rule goes back to the human first | this spec-workshop session ("核准") |
