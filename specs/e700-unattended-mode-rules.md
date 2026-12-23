# e700-unattended-mode-rules

## Problem Statement

The parts of unattended mode exist (agent-ruling rows, held lanes, the two subagents, the resume on an agent ruling, the list and the replies), but no text tells the integrator and the conductor to use them. A question that nobody answers still stops the fan-out. This ticket writes the rules into `docs/unattended-mode.md`, points the two SOPs at that file, and corrects the sentences elsewhere that would contradict it.

## User Stories

- As the person who starts a fan-out, I want it to go on when I do not answer in time, so that one question does not hold up the wave.
- As the person who comes back, I want one list of what was decided and a safe way to change it, so that nothing is settled behind my back.
- As an integrator without unattended mode, I want the SOP to say how a ruling that changes a cut resumes its ticket, so that the text matches what is done.

## Acceptance Criteria

Ticket: docs/tickets/E700.md

- S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22
- Added during build: S23, S24, S25, S26, S27, S28, S29, S30, S31, S32

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S10, S13, S18, S23, S24, S25, S26, S27, S30 |
| command | S2, S3, S4, S5, S6, S7, S8, S9, S11, S12, S14, S15, S16, S19, S20, S21, S22, S28, S29, S31, S32 |
| device or person | S17 |

S2, S5, S8, S11 and S16 read the document and an SOP. Their own verification is a command on the document; the SOP half is S23, S24, S25, S26 and S27. No test reads a file under `docs/`. The full `npm test` run belongs to the judge: a command does not run the tests.

## Design

### Headings of `docs/unattended-mode.md`

The preamble and `## An agent ruling` keep their headings and their text, apart from the three additions below. `<agc install>/scripts/` stays named once, in the preamble; everywhere else a script is named alone. The file cites no line number and no ticket id, and names SOP sections by their titles.

| heading | rules of the ticket |
|---|---|
| `## When the mode is on` (directly after the preamble, before `## An agent ruling`) | what the mode needs; otherwise the human is waited for; this file wins over an SOP |
| `## The integrator` (after `## An agent ruling`) | — |
| `### Asking and waiting` | 2, first paragraph |
| `### Looking for an answer` | 2, second paragraph |
| `### Making a ruling` | 3 |
| `### After close` | 4, first paragraph |
| `### Committing a ruling` | 4: Open the branch, Check, Commit |
| `### Reaching the lane` | 4: Reach the lane, the lane that waits for an insertion lane, the red branch, the manifest tier; and the ref for the lane's scope from then on |
| `### Lanes that have not started` | 4, the bullet of that name |
| `### A ticket given up` | 4, the bullet of that name |
| `### A ticket at the hop cap` | 4, the bullet of that name |
| `### With local knowledge files` | 4, the bullet on `"knowledge": "local"` |
| `### Questions left to the human` | 5; it refers to *What stays with the human* and repeats none of its entries but the two exceptions |
| `### Simulated acceptance` | 6 |
| `### Checks after the merge` | 7 |
| `### The replies of the human` | 8 |
| `### Closing` | 10 |
| `### A new session` | 12 |
| `## The conductor` | — |
| `### The list` | 11, The list |
| `### Which command stores a reply` | 11, Which command |
| `### An unclear reply` | 11, An unclear reply |
| `### The text of a reply` | 11, The text of a reply |
| `### Opening an integrator for the replies` | 11, Opening an integrator; how a run that ended with `no wave can open` goes on |
| `### When you still wait for the human` | 11, Its own stops |
| `### Where the commands read` | 11, Where it reads |
| `## What the human should know` | the paragraph "The file also tells the human three things" |

Rules 1 and 9 are for every repository and go into the integrator SOP only. The six cases of rule 8 are a numbered list in the ticket's order. Rule 10's conditions are one list.

### Three additions to `## An agent ruling`

1. *A ruling that gives up a ticket*: when a human's reply gives a ticket up and does not say what becomes of a dependent ticket, spec-workshop adds no ruling of its own; it names the gap in its answer, and the integrator asks that as a question of its own.
2. *The shape of a ruling*: for a removed ticket, `改前：` names the ticket and what it asked for, and `改後：` reads `無`.
3. *A changed or new ticket*: *Outputs* also asks for a backlog line for a new ticket. spec-workshop writes nothing into the checkout, so it puts that line into its answer, and the integrator adds it.

### Commands the file may name

Checked against the scripts and their `tools/*.ts`:

- `conductor.mjs list [--ticket <id>]`, `cap`, `take-answers` and `answer` accept `--manifest <manifest>`. `answer` takes one of `--ratify` (no text), `--overturn <n>`, `--ticket <id>`, `--accept <id> [--scenarios <ids>]` or `--topic <topic>`; all but `--ratify` need `--text <text>`.
- `cap` exits 0 below ten rulings, 1 at ten, 2 when it cannot count.
- `conductor.mjs open --manifest <manifest> --wave <n>` is allowed at step `done`. After it, `wave-done` for that wave works again; the integrator's report must name a pull request.
- `lane-launch.mjs <manifest> --resume-ruled <lane> <ticket> --source '<出處>'`.
- `fanout.mjs owners <manifest> --paths -`, `fanout.mjs validate <manifest>`, `check-tickets.mjs <files>`.

### Required phrases

The commands look for these phrases inside the named section, up to the next heading of the same or a higher level. Case, line breaks, backticks and asterisks do not count. `…` stands for any text: the pieces must follow one another in the section. Everything else in a section is free wording; the ticket's rules decide its content.

| scenario | section | phrase |
|---|---|---|
| S2 | `## When the mode is on` | a conductor runs the fan-out |
| S2 | `## When the mode is on` | sets unattendedAfterMinutes |
| S2 | `## When the mode is on` | prAutoMerge to true |
| S2 | `## When the mode is on` | waveDoneAt is merged |
| S2 | `## When the mode is on` | when one of them is missing, the human is waited for |
| S3 | `### Asking and waiting` | background timer of unattendedAfterMinutes minutes |
| S3 | `### Asking and waiting` | keep serving the other lanes |
| S3 | `### Asking and waiting` | counts at any time until the manifest holds the row of the ruling |
| S3 | `### Asking and waiting` | one of three ways: in the conductor |
| S3 | `### Asking and waiting` | or as a pull request to <target> |
| S3 | `### Asking and waiting` | merging waits only while a timer, a ruling or a simulated acceptance is under way |
| S3 | `### Asking and waiting` | never waits for a question that stays with the human |
| S3 | `### Asking and waiting` | such as a red check, is asked as a question |
| S3 | `### Asking and waiting` | only notify the human… |
| S3 | `### Asking and waiting` | a diverged target branch, a pull request whose checks never start, a refused auto-merge |
| S3 | `### Asking and waiting` | the two-hour idle stop does not apply |
| S3 | `### Looking for an answer` | every ticket of the manifest and every ticket that a new one has replaced |
| S3 | `### Looking for an answer` | before a question is asked…its timer has ended…before the row of a ruling is written…before lanes are merged…a session starts…a watch is re-armed…before a wave is reported done |
| S3 | `### Looking for an answer` | git log --first-parent <base>..origin/<target> -- <ticket file> |
| S3 | `### Looking for an answer` | lane has not started…only giving it up is an answer |
| S3 | `### Looking for an answer` | conductor.mjs answer --ticket |
| S3 | `### Looking for an answer` | names the pull request, what it settles or changes, and the number of the ruling |
| S3 | `### Looking for an answer` | one pull request can answer for several tickets, and one ticket can get several |
| S3 | `### Looking for an answer` | of two pull requests the later one counts |
| S3 | `### Looking for an answer` | against a reply that the human typed…stays with the human…goes below the row of the pull request |
| S3 | `### Looking for an answer` | a ruling that a pull request goes against stays on the human |
| S4 | `### Making a ruling` | rulings are made one at a time |
| S4 | `### Making a ruling` | never dispatched, except the two |
| S4 | `### Making a ruling` | under way until the manifest holds its row or an answer has taken its place |
| S4 | `### Making a ruling` | look for an answer…the answer wins…conductor.mjs cap…only exit 0 goes on |
| S4 | `### Making a ruling` | spec-workshop subagent…lists for it, the next free ticket id, and a new, empty directory under agc-conductor/rulings/ |
| S4 | `### Making a ruling` | a changed ticket starts from the copy in the primary checkout |
| S4 | `### Making a ruling` | ticket-reviewer subagent…lists for it and the path of that directory |
| S4 | `### Making a ruling` | go back to the same spec-workshop subagent, up to the limit that section sets |
| S5 | `### After close` | becomes a 代理 row…出處 names the ruling…directory |
| S5 | `### After close` | stands for the human…wherever the SOP asks for one, except for what stays with the human |
| S5 | `### After close` | the always the human column |
| S5 | `### After close` | mid-wave base fix |
| S5 | `### After close` | a lane or wave that is given up |
| S5 | `### After close` | a take-over that shows a DIFF |
| S5 | `### After close` | every resume names its row…--source…which can answer another question |
| S5 | `### After close` | stays stopped when a mismatch has no known cause, and when the check cannot compare |
| S6 | `### Questions left to the human` | the one list of these questions is what stays with the human |
| S6 | `### Questions left to the human` | the upgrade that clears a high or critical dependency finding |
| S6 | `### Questions left to the human` | the new ticket that takes the place of one at the hop cap |
| S6 | `### Questions left to the human` | a held lease needs no ruling…runs out 30 minutes after the last write…the ticket resumes on a row |
| S6 | `### Questions left to the human` | ### 待人類決定…never given to an agent |
| S6 | `### Questions left to the human` | ten rulings |
| S6 | `### Questions left to the human` | the fifth reply of ticket-reviewer is not close |
| S6 | `### Questions left to the human` | 整合者 row 留給人類 <ticket or topic>：<question>；原因：<why> |
| S6 | `### Questions left to the human` | the ticket stays stopped |
| S6 | `### Questions left to the human` | unrelated work goes on |
| S7 | `### Simulated acceptance` | the two subagents first settle whether a simulation can replace the device |
| S7 | `### Simulated acceptance` | starts at once, without the wait |
| S7 | `### Simulated acceptance` | a fresh subagent that built nothing in that ticket |
| S7 | `### Simulated acceptance` | agc-conductor/acceptance/<ticket id>/ |
| S7 | `### Simulated acceptance` | a check that passed gets a 模擬驗收 row |
| S7 | `### Simulated acceptance` | a check that failed…goes back to the lane…代理 row of its own…裁決 <ticket>：<what failed> |
| S7 | `### Simulated acceptance` | counts towards the ten |
| S7 | `### Simulated acceptance` | worked on again after its simulated acceptance, the check runs again |
| S7 | `### Simulated acceptance` | such a row of its own in two more cases…a lease that has run out…a send-back of a ticket that a person or a simulation had passed |
| S8 | `### Checks after the merge` | a lane whose only open scenarios need a person is merged with the wave |
| S8 | `### Checks after the merge` | its ticket stays stopped — awaiting manual verification |
| S8 | `### Checks after the merge` | the exception is a dependent that needs something only the human can supply |
| S8 | `### Checks after the merge` | becomes done when every device-or-person scenario of it has passed since the ticket was last worked on |
| S8 | `### Checks after the merge` | a check that passed before that does not count |
| S9 | `### The replies of the human` | conductor.mjs take-answers |
| S9 | `### The replies of the human` | run it when a session starts, after you have stored an answer yourself, and whenever the conductor |
| S9 | `### The replies of the human` | the replies wait only while a pull request of the integrator…can merge by itself…commit the new rows at once |
| S9 | `### The replies of the human` | 追認 needs nothing more |
| S9 | `### The replies of the human` | 驗收 <ticket> completes the ticket |
| S9 | `### The replies of the human` | 部分驗收 <ticket> <scenario ids> covers only the checks it names |
| S9 | `### The replies of the human` | goes by the state of the ticket…the first case that fits counts…1. merged, given up before, or its lane is gone…2. given up by this reply, or stopped at the hop cap…3. stopped on the question the reply answers, or awaiting manual verification…4. stopped on another question since…5. done and not merged…6. not started, or waiting on another ticket |
| S9 | `### The replies of the human` | a lane that still runs…after the lane…next report |
| S9 | `### The replies of the human` | a new one has replaced at the hop cap…store the reply once more |
| S9 | `### The replies of the human` | undone only by new commits |
| S9 | `### The replies of the human` | the same words have answered an earlier question |
| S9 | `### The replies of the human` | refuses a send-back while a ticket of the lane is stopped |
| S9 | `### The replies of the human` | what the reply decides goes into the file of the ticket |
| S9 | `### The replies of the human` | a reply that waits is looked at again after the lane |
| S9 | `### The replies of the human` | 裁決 <topic> answers the step |
| S9 | `### The replies of the human` | approval cell is human…the order to clear that cell |
| S9 | `### The replies of the human` | 裁決 沒說回答哪一題 starts nothing by itself…when none is open…stays with the human…reply #<number> |
| S9 | `### The replies of the human` | 推翻 of a 模擬驗收 sets the ticket back to stopped — awaiting manual verification |
| S11 | `### Closing` | report a wave done only when |
| S11 | `### Closing` | no timer, ruling or simulated acceptance is under way |
| S11 | `### Closing` | a last look for an answer…right after the closing pull and fetches nothing |
| S11 | `### Closing` | every row is carried out, or it, its ticket or a stopped ticket of its lane waits for the human |
| S11 | `### Closing` | every given-up ticket whose lane is finished or never started reads as given up |
| S11 | `### Closing` | merged or given up, has stopped, is held, or waits for the human…started late…still runs |
| S11 | `### Closing` | the rows written after the wave…pull request are merged |
| S11 | `### Closing` | under ### 待人類決定 the closing handoff names every pull request that this run has taken as an answer |
| S11 | `### Closing` | does not become 已結案 while a ticket waits for the human, a 留給人類 row has no answer, or a 代理 ruling is neither ratified nor overturned |
| S16 | `### The list` | conductor.mjs list right after conductor.mjs state…again when conductor.mjs wave-done has ended the run |
| S16 | `### The list` | show the human every list |
| S16 | `### The list` | group the checks that need a person by device |
| S16 | `### The list` | go on with the loop at once |
| S16 | `### Which command stores a reply` | before you store a reply on a ticket, run conductor.mjs list --ticket <id> |
| S16 | `### Which command stores a reply` | answer --ratify |
| S16 | `### Which command stores a reply` | answer --overturn <n> |
| S16 | `### Which command stores a reply` | answer --ticket <id> |
| S16 | `### Which command stores a reply` | answer --accept <id> --text |
| S16 | `### Which command stores a reply` | some checks passed…answer --accept <id> --scenarios <ids> |
| S16 | `### Which command stores a reply` | found something wrong in a check…answer --ticket <id> |
| S16 | `### Which command stores a reply` | answer --topic <topic> |
| S16 | `### Which command stores a reply` | every check is made again after the repair |
| S16 | `### An unclear reply` | unclear which question a reply answers |
| S16 | `### An unclear reply` | cannot find what the words refer to |
| S16 | `### An unclear reply` | store the reply at once with answer --topic 沒說回答哪一題…ask afterwards |
| S16 | `### The text of a reply` | says by itself what was decided |
| S16 | `### The text of a reply` | comes first, quoted |
| S16 | `### The text of a reply` | 推翻第 n 項…the decision of the ruling and its 改回： part |
| S16 | `### Opening an integrator for the replies` | at step done run that command yourself |
| S16 | `### Opening an integrator for the replies` | replies are left after the last wave |
| S16 | `### Opening an integrator for the replies` | only on the human |
| S16 | `### Opening an integrator for the replies` | in the first wave…--manifest <manifest> |
| S16 | `### When you still wait for the human` | window is gone or does not close, or the state of a pull request cannot be read…wait |
| S16 | `### When you still wait for the human` | ask no agent |
| S16 | `### Where the commands read` | list, cap, answer and take-answers, and for the config state and open, read the primary checkout |
| S19 | `### Committing a ruling` | the integrator alone uses git…never commits |
| S19 | `### Committing a ruling` | before a new row is written or a file is copied in…switch -c integ/<feature> <target>…commit what the manifest holds uncommitted…then merge origin/<target> when it holds commits the branch lacks |
| S19 | `### Committing a ruling` | both stay, the human…rows last |
| S19 | `### Committing a ruling` | row follows the ticket: a changed ticket changes the row, and an added one gets a lane |
| S19 | `### Committing a ruling` | look for an answer once more |
| S19 | `### Committing a ruling` | goes back to the subagent first |
| S19 | `### Committing a ruling` | four checks pass: check-tickets.mjs…fanout.mjs validate…fanout.mjs owners…bookkeeping check…commit all of it on that branch |
| S19 | `### Committing a ruling` | no pull request of its own |
| S19 | `### Committing a ruling` | can merge by itself, write nothing into the manifest and commit nothing on its branch…auto-merge is armed, no required check is red, it has no conflict, and its branch is not behind |
| S19 | `### Committing a ruling` | a reply waits in the conductor…store…waits in the session |
| S19 | `### Reaching the lane` | mid-wave base fix, with integ/<feature> in place of origin/<target> |
| S19 | `### Reaching the lane` | is condition 1…condition 2 falls away…for condition 3…paused and acked…for condition 4…only in the lane…own ticket file is merged and both sides are kept…except status:…condition 5 stays |
| S19 | `### Reaching the lane` | check-tickets.mjs passes on the merged file…the manifest tier approves the new cut…only then does the ticket resume |
| S19 | `### Reaching the lane` | waits for an insertion lane is reached once that lane is merged into the branch |
| S19 | `### Reaching the lane` | only the lane that repairs it takes from it or starts there |
| S19 | `### With local knowledge files` | "knowledge": "local" nothing is committed |
| S19 | `### With local knowledge files` | straight into the lane |
| S19 | `### With local knowledge files` | agc feature reseed |
| S20 | `### Lanes that have not started` | new tickets and changed waves go into the current manifest |
| S20 | `### Lanes that have not started` | does not have a change of the target branch, bring that change in |
| S20 | `### Lanes that have not started` | after a run has ended, run the launcher again as long as a lane of this 波次 or an earlier one is neither started nor held |
| S20 | `### Lanes that have not started` | a held lane is one whose own approval cell is human, or one that depends on a lane that has stopped or is held |
| S20 | `### Lanes that have not started` | waits for the wave…pull request, run the launcher after the merge |
| S20 | `### A ticket given up` | stopped — abandoned by <the human or an agent ruling> on <date>, will not be resumed |
| S20 | `### A ticket given up` | holds a ticket that is not given up, a finished one included: the ticket first becomes a changed ticket…also when a pull request gave it up…takes back what the lane has committed for it…only after the lane…agc feature finish |
| S20 | `### A ticket given up` | every ticket in it is given up…a lane or wave the human abandons…the status is written then |
| S20 | `### A ticket given up` | never started: the ticket leaves the 票 cell…the whole row goes…the status is written at once |
| S20 | `### A ticket given up` | directly or through another ticket, is given up as well or goes on without it |
| S20 | `### A ticket given up` | no longer names the given-up ticket in depends on, and goes back to not started |
| S20 | `### A ticket given up` | settled before the launcher runs again and before the wave is reported done |
| S20 | `### A ticket given up` | does not say which, it is a question of its own |
| S20 | `### A ticket at the hop cap` | goes on as a new ticket in the same lane |
| S20 | `### A ticket at the hop cap` | 30 minutes after its last write at the earliest |
| S20 | `### A ticket at the hop cap` | a ticket that waited on the old one waits on the new one |
| S20 | `### A ticket at the hop cap` | in another lane its status names the new id |
| S21 | `### The replies of the human` | the spec-workshop subagent writes the changed or new ticket from the human…words, in its turn, without a timer and outside the cap of ten |
| S21 | `### The replies of the human` | ticket-reviewer checks that the file says what the human said |
| S21 | `### The replies of the human` | lands like the files of an agent ruling |
| S22 | `### A new session` | works in this order…the take-over check…the look for an answer…the branch…the replies…the launcher run of its wave…the resumes |
| S22 | `### A new session` | carries out every row that still counts, that an earlier session left |
| S22 | `### A new session` | counts until a later row answers the same question |
| S22 | `### A new session` | show a row as carried out…the launch record for a resume, the mail to a lane, a new ticket |
| S22 | `### A new session` | already resumed its ticket answers no later question |
| S22 | `### A new session` | asks every open question that has no row again, with a new timer |
| S22 | `### A new session` | starts an unfinished simulated acceptance again |
| S22 | `### A new session` | a handoff section has served once the take-over check has passed or its rotation was dropped…write the committed text back |
| S28 | `#### A ruling that gives up a ticket` | does not say what becomes of a dependent ticket…names the gap…a question of its own |
| S28 | `### The shape of a ruling` | for a removed ticket…改後： reads 無 |
| S28 | `### A changed or new ticket` | backlog line…into its answer…the integrator adds it |
| S29 | `### The replies of the human` | order to clear that cell…run the launcher again yourself |
| S29 | `### Opening an integrator for the replies` | a run that ended with no wave can open goes on this way…reports the wave done again…conductor.mjs wave-done then opens each wave that can open |
| S32 | `## What the human should know` | from the first ruling until the wave…pull request has merged, the primary checkout stays on integ/<feature> |
| S32 | `## What the human should know` | best made in a second clone |
| S32 | `## What the human should know` | counts as an answer when…goes against a ruling…gives any ticket up |
| S32 | `## What the human should know` | after the last wave nobody looks at the target branch any more…into the conductor…window |

S6 also fails when `### Questions left to the human` contains one of: lease override, hop continuation, `allowSchemaChange`, `allowDesignArmed`.

### `content/skill-integrator.md` (exact text)

The wording is fixed, because the tests and the re-baselined literals of T-E700-01 and T-E700-02 compare it. Lines 112-122, 198, 229-236 and 262 stay as they are. The file contains no `scripts/conductor.mjs` and no word with `releas` in it, and only the *Rotation* heading may hold the word "conductor".

Replace

~~~text
to resume a stopped ticket (5a, *Resume after a ruling on a stopped batch ticket*), and the other lanes run on.
~~~

with

~~~text
to resume a stopped ticket (5a, *Resume after a ruling on a stopped batch ticket*), and the other lanes run on.
  - **A lane held by its `approval` cell**: when the human says in your session that they need not see the cut of a lane that has not started, clear its `approval` cell, commit the manifest (*Your own commits*, Stage 6) and re-run the lane launcher yourself once no run is active: the conductor does not open an earlier `波次` again for a lane without `相依`.
~~~

Replace

~~~text
policy or scope question — a ruling that needs no new cut approval, no lease override and no hop-cap continuation — record
~~~

with

~~~text
policy or scope question — a ruling that needs no lease override and no hop-cap continuation — record
~~~

Replace

~~~text
Without such a row the launcher prints why and opens nothing. While
~~~

with

~~~text
Without such a row the launcher prints why and opens nothing. In every repository the ruling may change the ticket's allowed paths, scenarios or verification: then the changed ticket file and the lane's manifest row reach the lane before the resume, by *Mid-wave base fix* or, with `"knowledge": "local"`, by a copy of the ticket file into the lane's worktree and `agc feature reseed` for the manifest, and the Constitution §3.1 manifest tier approves the new cut. While
~~~

Replace

~~~text
merge the unrelated lanes as usual.
4. Resolve
~~~

with

~~~text
merge the unrelated lanes as usual. One exception, in unattended mode only: a lane whose only open scenarios need a person is merged with its ticket's status unchanged, unless a ticket that depends on it needs something only the human can supply; the ticket becomes `done` once every such scenario has passed since the ticket was last worked on (*Checks after the merge* in `<agc install>/docs/unattended-mode.md`). Once the stopped ticket, or the ticket that took its place, is resolved, set the tickets of other lanes at `stopped — waiting on <id>` back to `not started` on the integration branch; a ticket that is given up is not resolved.
4. Resolve
~~~

Replace

~~~text
`node <agc install>/scripts/fanout.mjs validate <manifest>` exits 0 before step 2's push.
   - **Write the handoff**
~~~

with

~~~text
`node <agc install>/scripts/fanout.mjs validate <manifest>` exits 0 before step 2's push. In unattended mode the manifest also stays open while a ticket waits for the human, a `留給人類` row has no answer, or a `代理` ruling is neither ratified nor overturned (*Closing* in `<agc install>/docs/unattended-mode.md`).
   - **Write the handoff**
~~~

Replace

~~~text
exactly `人類` or `整合者` (`node
~~~

with

~~~text
exactly `人類`, `代理` (an agent ruling or a simulated check, in unattended mode only) or `整合者` (`node
~~~

Replace

~~~text
**A question for the human under a conductor** (*Under a conductor*, Stage 3): send
~~~

with

~~~text
**A question for the human under a conductor** (*Under a conductor*, Stage 3): ask it as plain text in this window, never with a menu, because mail and timers only queue behind an open menu; send
~~~

Replace

~~~text
when a question gets no answer (its question prompt declined or dismissed), restate
~~~

with

~~~text
when a question gets no answer, restate
~~~

Replace

~~~text
## Rotation (under a conductor)
~~~

with

~~~text
## Unattended mode

Under a conductor (*Under a conductor*, Stage 3) and only when `.current/.config.json` sets `unattendedAfterMinutes`: read `<agc install>/docs/unattended-mode.md` when your session starts, before *Take-over*, and follow its part *The integrator*. Where it differs from this SOP, it wins.

## Rotation (under a conductor)
~~~

### `content/skill-conductor.md` (exact text)

*Loop* step 5 stays byte-identical, because a done ticket's test compares it.

Replace

~~~text
refuses when the fetch fails or the manifest is not there.
~~~

with

~~~text
refuses when the fetch fails or the manifest is not there. One exception, in unattended mode: `list`, `cap`, `answer` and `take-answers`, and for the config `state` and `open`, read the primary checkout (*Where the commands read* in `<agc install>/docs/unattended-mode.md`).
~~~

Replace

~~~text
which runs `conductor.mjs state` and continues from the recorded step.
~~~

with

~~~text
which runs `conductor.mjs state` and continues from the recorded step.

A run that ended with `no wave can open` goes on once the human says that what a lane waits for is settled: run `conductor.mjs open --manifest <manifest> --wave <n>`, `<n>` the wave `state` prints, and watch the mailbox again (*Loop* step 2). The integrator it opens carries the freed lanes through and reports wave-done for wave `<n>` again.
~~~

Replace

~~~text
## Resume
~~~

with

~~~text
## Unattended mode

When `conductor.mjs state` prints `unattendedAfterMinutes: <minutes>`, read `<agc install>/docs/unattended-mode.md` before you go on, and follow its part *The conductor*. Where it differs from this SOP, it wins.

## Resume
~~~

### `content/const-08-chain-31-mid.md` (exact text)

Condition (2), that the manifest itself needs a `人類` row, does not change. The caps below are measured with exactly this text.

Replace

~~~text
`<date>` = the `日期` of the latest `人類` Decisions row → DO
~~~

with

~~~text
`<date>` = the `日期` of the Decisions row that approves the cut: the latest `人類` row or, in unattended mode (agc's `docs/unattended-mode.md`), a fresh `代理` row → DO
~~~

Replace

~~~text
A manifest changed mid-wave needs a fresh `人類` row, merged
~~~

with

~~~text
A manifest changed mid-wave needs a fresh `人類` row or, in unattended mode, a fresh `代理` row, merged
~~~

Replace

~~~text
In that mode the fresh `人類` row a mid-wave
~~~

with

~~~text
In that mode the fresh row a mid-wave
~~~

### Lane protocol and addendum

- *裁決後重開*: the ruling may be a `人類` or, in unattended mode, a `代理` row; the words 不需要重新核准 cut go, the exclusions of a lease override and a hop continuation stay; the ruling may change allowed paths, scenarios or verification, and then the changed ticket file and manifest row reach the lane first and the manifest tier approves the new cut.
- *待人工驗收*: with `unattendedAfterMinutes` set and in unattended mode, the lane is merged first and the ticket keeps its status.
- *整合者那一側*: once the stopped ticket is resolved, giving up not counted, the tickets that waited on it go back to `not started`.
- §7 item 4 (目標分支): a lane into which the integrator merged `integ/<feature>` uses `git diff integ/<feature>...HEAD`, also for the report's `commits` and `files touched` lines. The two lines at the report format itself say the same or refer to it.
- Addendum, the sentence on the scope check computed from the merge base: `--base integ/<feature>` in that case.

### `docs/config.md`

- A row for `unattendedAfterMinutes` in the key table, value "positive integer".
- A section `### `unattendedAfterMinutes` — …`: how many minutes a question waits; absent means every question waits for the human; a bullet **Who reads it**; it works only under a conductor, with `prAutoMerge` `true` and `waveDoneAt` `merged`, and needs the subagent templates `spec-workshop` and `ticket-reviewer` copied from `templates/claude-code-agents/`; the rules are in `docs/unattended-mode.md`. S14's command wants the phrases "minutes", "waits for the human", "Who reads it", "under a conductor", and the key names directly followed by their values.
- The bullet **Dependencies under `"merged"`**: a finish record counts only once the lane's work is in the ref the dependent lane starts from; work that is only on the integration branch does not count.

### `docs/agent-map.md` and `CLAUDE.md`

- A line starting `**Unattended mode**` in the section on processes names `docs/unattended-mode.md`.
- *Ticket file*: for an agent ruling the integrator copies the ticket files in. *conductor*: the list and the replies, `take-answers` named. *A stopped lane*: the exception for `awaiting manual verification` in unattended mode. *A dependency counts as met*: work that is only on the integration branch does not count, with a citation of `workLanded` in `tools/lane-launch.ts`. *Ticket scenario tests*: a ticket at `stopped — awaiting manual verification` is checked too.
- Every citation of `tools/lane-launch.ts`, `tools/conductor.ts`, `tools/fanout-manifest.ts`, `tools/config.ts`, `scripts/check-scenario-tests.mjs`, `content/skill-integrator.md`, `content/skill-conductor.md`, `docs/lane-protocol.md`, `docs/config.md` and `CLAUDE.md` points at its line again. S31's command names, per map line, the code each citation has to hold. Do this task last: the other tasks move lines.
- `CLAUDE.md`: one layout line starting `tools/unattended.ts`, beside `tools/conductor.ts`.

### Tests, goldens and caps that move

From a trial of every edit above on the whole suite (450 test files), these are red and nothing else is:

| file | why |
|---|---|
| `test/e425-stop-ticket-batch.test.mjs` | literals of the manifest-tier line and of the stopped-lane rule |
| `test/e447-served-text.test.mjs` | literal of the local-knowledge bullet |
| `test/e474-question-relay.test.mjs` | literal of the question rule |
| `test/e552-rules-text.test.mjs` | literal of the resume paragraph; its unused mirror of the lane-protocol bullet follows the new text |
| `test/context-budget.test.mjs` | caps 9589 → 9624, 20047 → 20082, 7899 → 7935, zero headroom kept; the lite cap 6241 does not move |
| five files of `test/fixtures/compose-golden/**` | `build-full-design.txt`, `build-full-design-fd.txt`, `build-full-nondesign.txt`, `build-full-nondesign-fd.txt`, `hook-full.txt` |

Titles stay, except the three in `test/context-budget.test.mjs` that hold a cap number. The reason to state there: the manifest tier takes an agent ruling's row in unattended mode. `test/e516-spec-workshop-git-grant.test.mjs` and `test/e517-coord-batch-stop-lease.test.mjs` read the caps and turn green by themselves.

qa writes the goldens and caps before the constitution text exists in the checkout: apply the exact text of `content/const-08-chain-31-mid.md` in a scratch copy (`node bin/agc-init.mjs trial --file <path> … -- <command>`), run `node scripts/capture-constitution-golden.mjs` there, and copy the five files out.

### S17: a person runs it

No task builds S17. After code-reviewer's PASS the lane sets the ticket to `stopped — awaiting manual verification`, and its report holds these steps:

1. Copy the repository, with this ticket merged, into a throwaway GitHub repository: public, auto-merge allowed, `main` requires the CI check.
2. Build the copy (`npm run build`) and let the sessions there load the agc server from it.
3. In the copy's `.current/.config.json` set `unattendedAfterMinutes` to 1 and `prAutoMerge` to `true`, and leave `waveDoneAt` at `merged`. Copy the templates `spec-workshop` and `ticket-reviewer` from `templates/claude-code-agents/` into the directory where Claude Code looks for subagents.
4. Write a manifest with two waves. One ticket of wave 1 needs a file outside its allowed paths; another lane of wave 1 has enough work to be still running when the first one stops.
5. Open a conductor in iTerm2, start wave 1 and answer nothing.
6. Check: the integration branch gets a commit with a `代理` row and the widened ticket; the ticket resumes while the other lane runs; one pull request takes the wave and both to `main`; wave 2 runs.
7. Open a new conductor session: it shows the ruling first. Answer 「全部追認」. Check that the manifest on `main` gets a `人類` row that ratifies it.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| status.given-up | `stopped — abandoned by <the human or an agent ruling> on <date>, will not be resumed` | ticket, rule 4 |
| status.person | `stopped — awaiting manual verification` | docs/ticket-format.md, *Batch summary* |
| row.left-to-human | `留給人類 <ticket or topic>：<question>；原因：<why>` | ticket, rule 5 |
| row.failed-check | `裁決 <ticket>：<what failed>` | ticket, rule 6 |
| topic.unclear | `沒說回答哪一題` | ticket, rule 11 |
| topic.reply | `reply #<number>` | ticket, rules 8 and 11 |
| branch.open | `git switch -c integ/<feature> <target>` | ticket, rule 4 |
| look.log | `git log --first-parent <base>..origin/<target> -- <ticket file>` | ticket, rule 2; `<base>` is the manifest's base |
| sop.texts | the fixed SOP and constitution texts under *Design* | authored-here — no canonical source; they carry the ticket's rules 1 and 9 and its list of sentences that change |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Changes to any script or `tools/*.ts`.
- The rule in `content/coord-03-core-fallback.md` that takes the approval note's date from the output of `fanout.mjs check --cut`. That output names the latest `人類` row only. The file is outside the allowed paths.
- Setting `unattendedAfterMinutes` in this repository.
- `content/skill-spec-workshop.md` and `content/skill-ticket-reviewer.md`.

## Dependencies / Prerequisites

E694, E695, E696, E697, E698 and E699 are merged. Visual Structural Assertions are left out: the mode is no-design. No architecture document is needed: the ticket changes texts and tests only.

## Task map

| scenario | builds it | tests it |
|---|---|---|
| S1, S10, S18, S23, S24, S25, S26 | T-E700-04 | T-E700-01, T-E700-02 |
| S13 | T-E700-06 | T-E700-01, T-E700-02, T-E700-03 |
| S27 | T-E700-05 | T-E700-01 |
| S30 | T-E700-04, T-E700-05 | T-E700-01 |
| S2, S3, S4, S5, S28 | T-E700-07 | command |
| S19, S20 | T-E700-08 | command |
| S6, S7, S8, S9, S11, S21, S22 | T-E700-09 | command |
| S16, S32 | T-E700-10 | command |
| S29 | T-E700-09, T-E700-10 | command |
| S12 | T-E700-11 | command |
| S14 | T-E700-12 | command |
| S15, S31 | T-E700-13 | command |
| S17 | none | a person |

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E700-01 | qa: SOP and constitution tests (S1, S10, S13, S18, S23, S24, S25, S26, S27, S30) | — | 1 | `test/e700-sop.test.mjs` |
| T-E700-02 | qa: re-baseline the literals that hold a changed line, and the three caps | — | 5 | `test/e425-stop-ticket-batch.test.mjs`, `test/e447-served-text.test.mjs`, `test/e474-question-relay.test.mjs`, `test/e552-rules-text.test.mjs`, `test/context-budget.test.mjs` |
| T-E700-03 | qa: composed goldens for the new constitution text (S13) | — | 5 | `test/fixtures/compose-golden/**` |
| T-E700-04 | sr: integrator SOP (S1, S10, S18, S23, S24, S25, S26, S30) | T-E700-01, T-E700-02 | 1 | `content/skill-integrator.md` |
| T-E700-05 | sr: conductor SOP (S27, S30) | T-E700-01 | 1 | `content/skill-conductor.md` |
| T-E700-06 | sr: constitution manifest tier (S13) | T-E700-01, T-E700-02, T-E700-03 | 1 | `content/const-08-chain-31-mid.md` |
| T-E700-07 | sr: unattended mode — start, gaps, asking to acting (S2, S3, S4, S5, S28) | — | 1 | `docs/unattended-mode.md` |
| T-E700-08 | sr: unattended mode — committing, reaching and starting lanes (S19, S20) | T-E700-07 | 1 | `docs/unattended-mode.md` |
| T-E700-09 | sr: unattended mode — human questions, checks, replies, closing, new session (S6, S7, S8, S9, S11, S21, S22, S29) | T-E700-08 | 1 | `docs/unattended-mode.md` |
| T-E700-10 | sr: unattended mode — the conductor and the human (S16, S29, S32) | T-E700-09 | 1 | `docs/unattended-mode.md` |
| T-E700-11 | sr: lane protocol and addendum (S12) | — | 2 | `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md` |
| T-E700-12 | sr: config document (S14) | — | 1 | `docs/config.md` |
| T-E700-13 | sr: agent map and layout list (S15, S31) | T-E700-04, T-E700-05, T-E700-06, T-E700-10, T-E700-11, T-E700-12 | 2 | `docs/agent-map.md`, `CLAUDE.md` |
