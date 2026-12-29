# Unattended mode

`<agc install>` is the directory agc is installed in, the one that holds this file as `docs/unattended-mode.md`; the
scripts named below are in `<agc install>/scripts/`.

These rules hold when a fan-out goes on although the human has not answered a question in time.

## When the mode is on

The mode is on when all four hold:

- a conductor runs the fan-out, as *Under a conductor* in the integrator SOP says;
- `.current/.config.json` sets `unattendedAfterMinutes`, the number of minutes a question waits for the human;
- the same file sets `prAutoMerge` to `true`;
- `waveDoneAt` is `merged`, which is also its default.

When one of them is missing, the human is waited for, as the SOPs say.

The integrator follows *The integrator* and the conductor *The conductor*. The two subagents follow *An agent ruling*.
Where this file differs from an SOP, this file wins. `<target>`, `<manifest>` and `integ/<feature>` mean what they mean
in the integrator SOP; the wave's integration branch is `integ/<feature>`.

## An agent ruling

The integrator hands the open question to a `spec-workshop` subagent, which rules on it. It then hands the ruling to a
`ticket-reviewer` subagent, which reviews it. A ruling may be used only after ticket-reviewer has replied `close`.

### What spec-workshop does

spec-workshop is dispatched for exactly one question. It receives the question, the options, the evidence and the
integrator's recommendation.

- It asks the human nothing.
- It reads the code and the documents itself. The recommendation is one opinion, not the answer.
- It returns one ruling, in the shape given in *The shape of a ruling*. When the question is on the list in *What stays
  with the human*, it returns that the question stays with the human, and why, and rules nothing.
- It writes nothing into the checkout and commits nothing. A changed or new ticket goes into the directory that the
  dispatch names, which is outside the checkout. The integrator copies it in after ticket-reviewer's `close`.

It may:

- relax a definition of done;
- change scenarios;
- add or remove tickets;
- widen allowed paths;
- approve a changed cut or a change to the manifest.

spec-workshop is also dispatched to write the changed or new ticket that a human's reply calls for. Then the reply is
the ruling. spec-workshop writes what the human said into the ticket and adds no ruling of its own. When the reply
leaves open something the ticket needs, it names the gap in its answer and does not fill it.

### The shape of a ruling

A ruling is one line of text. It becomes the `內容` cell of a `代理` row in the manifest's Decisions table. There are
three shapes: a ruling, a ruling that also shows the text before and after, and the result of a simulated check.

```text
裁決 <ticket or topic>：<decision>；依據：…；改回：…；起因：…；檢查：…
裁決 <ticket or topic>：<decision>；依據：…；改回：…；起因：…；檢查：…；改前：…；改後：…
模擬驗收 <ticket> <scenario ids>：<result>；依據：…；輸出：<file names>
```

The parts of a ruling:

- `<ticket or topic>`: the id of the ticket the question is about, and nothing else. A question that belongs to no
  ticket gets a short topic instead.
- `<decision>`: what is decided.
- `依據：` the facts the decision rests on.
- `改回：` how the human can undo it.
- `起因：` what raised the question.
- `檢查：` the check that turns red if the ruling is wrong, or `無` when there is none.
- `改前：` and `改後：` the text before and after the change.

`改前：` and `改後：` are due when the ruling relaxes a criterion, changes a verification, or adds or removes a ticket.
`fanout.mjs validate` cannot tell when they are due and accepts a ruling without them, so check this yourself. For an
added ticket, `改前：` reads `無`. For a removed ticket, `改前：` names the ticket and what it asked for, and `改後：` reads `無`.

The decision and the `改回：` part must make sense without the question. A lane is told to go by the row alone, and the
list the human reads does not show the question. So name an option by what it does, not only by its letter: write
"retry three times, then stop", not "option (b)".

The parts of a simulated check: the ticket, the ids of the scenarios that were checked, the result, `依據：` how it was
checked, and `輸出：` the names of the files that hold the output. This row records a check that has been run. It is not
a ruling.

`fanout.mjs validate` refuses a row that breaks one of these rules:

- The row begins with `裁決` or `模擬驗收` and a space.
- The parts stand in the order shown. `改前：` and `改後：` come after `檢查：`, and only together.
- No part is missing, empty or given twice.
- Each part begins with a full-width `；`, its name and a full-width `：`.
- When the text of a part has to contain `；`, a part's name and `：`, that text stands in `「…」`, double quotation marks
  or backticks, and each opening mark has its closing mark.

The row stands in a table cell, so it holds no line break and no bare `|`.

#### A ruling that gives up a ticket

Such a ruling also says what becomes of each ticket that depends on the given-up one, directly or through another
ticket: it is given up too, or it goes on without that work. Otherwise its lane would wait forever, or, once the
given-up lane's branch is gone, start without the work.

Look at the lane of the given-up ticket. When the lane has started and holds a ticket that is not given up, a finished
one included, do not drop the ticket: change it. The lane's branch is merged as a whole, so half-built work would be
merged too. The changed ticket file:

- says that the ticket was given up;
- asks only that nothing of it is left on that branch;
- reads `status: not started`;
- says that the ticket ends at `done` like any other.

When the lane has not started, or every ticket in it is given up, the ruling drops the ticket and changes no file for
it. All of this also holds when a human's reply gives the ticket up. When such a reply does not say what becomes of a
dependent ticket, spec-workshop adds no ruling of its own: it names the gap in its answer, and the integrator asks that
as a question of its own. Never write a status that says a ticket was given up: the integrator writes it, after the
lane.

### A changed or new ticket

spec-workshop writes the whole ticket file, not only the changed lines. It follows two parts of its usual SOP; the
rest of the SOP does not apply:

- the ticket format, as *Outputs* says under *Ticket files*;
- the search for the tests that read what the ticket changes, in the step *Check what exists first*. The tests it finds
  go into the ticket's allowed paths, as that step says.

*Outputs* also asks for a backlog line for a new ticket. spec-workshop writes nothing into the checkout, so it puts that
line into its answer, and the integrator adds it.

A ticket that is stopped on the question resumes on its row: the lane's new session is shown the ruling. A session that
starts any other ticket is shown no row. So whatever the ruling decides for a ticket that does not resume on its row
goes into that ticket's file, its `depends on` included.

### What stays with the human

spec-workshop never rules on these questions. It returns that the question stays with the human:

- a release;
- a check that only a person can do. Whether a device check can be simulated is a question it may rule on; *What
  ticket-reviewer checks* says when a simulation counts;
- a lane whose `approval` cell is `human`, and that mark itself: an agent never sets or removes it;
- a new fan-out manifest. Tickets that a ruling adds and waves that it changes go into the current manifest;
- anything that Constitution §6 forbids;
- accepting a HIGH or CRITICAL dependency finding, or dropping the dependency that has it;
- what the config keeps closed: a refusal of the lane launcher about the host or the config, a cut with a schema change
  where `allowSchemaChange` is not `true`, and a cut with an armed design where `allowDesignArmed` is not `true`;
- a lease override;
- letting a change pass without an independent review;
- a hop continuation;
- which one counts, when a pull request of the human's goes against a reply that the human typed;
- what a reply means that fits no open question.

Two of these questions still reach spec-workshop, each for one answer only. Any other answer stays with the human:

- **A HIGH or CRITICAL dependency finding**: an upgrade to a version that clears it.
- **A ticket at the hop cap**: a new ticket takes the old one's place in the lane. It has all the scenarios of the old
  ticket or, when the work is given up, asks only for the removal of that work.

### What ticket-reviewer checks

ticket-reviewer receives only the question, the options, the evidence, the ruling and any changed or new ticket. It is
not told what the integrator recommended.

For a ticket written from a human's reply, it receives the reply and the ticket, and checks that the file says what the
human said.

A challenge goes back to the agent that ruled. It closes in one of two ways, **fixed** or **refuted**, as the
ticket-reviewer SOP describes them. The human is away, so no challenge closes as ruled by the human.

ticket-reviewer gives at most five replies. When the fifth is not `close`, the ticket stops and the question waits for
the human.

These are always blocking challenges:

- The ruling gives an answer that *What stays with the human* keeps for the human, whatever its reasons. The two
  answers that an agent may still give, named at the end of that list, are not blocked for this.
- `改前：` and `改後：` are due and the ruling lacks them.
- The decision or the `改回：` part cannot be understood without the question.

**A simulated device check.** When the ruling is that a device check can be simulated, reply `close` only when all three
hold:

1. The real program runs.
2. No fake data stands in for what is being checked.
3. The simulated environment really has the thing to check.

In doubt, it is a blocking challenge, and the check stays with the human.

**A take-over whose facts do not match.** The integrator SOP stops a *Take-over* when the repository does not match the
handoff. When the ruling lets the integrator go on, reply `close` only when the ruling names the cause of every mismatch
and the evidence shows each cause. A mismatch without a known cause is a blocking challenge.



## The integrator

### Asking and waiting

Ask in plain text, as *Output* in the integrator SOP says. The mail that takes the question to the conductor names the
path of the manifest. Then start a background timer of `unattendedAfterMinutes` minutes and keep serving the other lanes
and both mailboxes.

The human's answer counts at any time until the manifest holds the row of the ruling. After that it is an overturn. It
comes in one of four ways: in the conductor's window, in the integrator's window, as a pull request to `<target>` that
settles the question in the ticket file, or through a program outside agc that calls `conductor.mjs reply`.

The subject of the mail of a question (`--re "<subject>"`) begins with `question timed` when you start a timer for it and
with `question` when you start none. Timed or not, it then goes on with two words:

- `manifest=<path>`, the path of the manifest from the root of the repository;
- then `ticket=<id>` when the question is about one ticket, or `topic=<topic>` for any other question. The topic is the
  rest of the subject: it can hold spaces, and it holds no `：`.

An example: `question timed manifest=specs/fanout-e745.md ticket=E745`. The mail of a stop that has no question to put
keeps the subject `question`, with nothing after it. The conductor's script reads the subject to tell the human until
when an answer still counts, and to name the manifest and the ticket or the topic in its event file.

In the text of the question, label each option with a token of 1 to 8 letters or digits, such as `A` and `B`. The
question says which option the integrator recommends, or that it recommends none.

Besides running lanes, merging waits only while a timer, a ruling or a simulated acceptance is under way. It never waits
for a question that stays with the human. Such a question holds up its own ticket and the tickets that depend on it,
nothing else. A wave in which no lane can merge is closed with its bookkeeping alone.

A step where the SOP stops and reports, such as a red check, is asked as a question in the same way. Nothing is asked
when only a command that the SOP or Constitution §6 forbids would get past the step: a diverged target branch, a pull
request whose checks never start, a refused auto-merge. There, only notify the human and wait. That notice is mailed to
the conductor too, as *Output* in the integrator SOP says.

While anything waits for the human, the two-hour idle stop does not apply, and both watches go on: the human answers in
the conductor's window, and without a watch nobody would read the mail that brings the answer.

### Looking for an answer

Look for an answer for every ticket of the manifest and every ticket that a new one has replaced:

- before a question is asked;
- when its timer has ended;
- before the row of a ruling is written;
- before lanes are merged;
- when a session starts;
- whenever a watch is re-armed;
- before a wave is reported done.

Fetch, then run both:

```bash
git log --first-parent <base>..origin/<target> -- <ticket file>
conductor.mjs cap --manifest <manifest>
```

`<base>` is the manifest's `base:`. The first command lists every pull request that changed the ticket since that base,
whatever became of the lane's branch. The second prints the replies that are not in the manifest yet.

A pull request that is not this run's is the human's answer for a ticket when it settles the ticket's question, goes
against a ruling on it, changes what it asks or gives it up. For a ticket whose lane has not started and that has
neither a question nor a ruling, only giving it up is an answer: any other change is in the file its lane will start
with.

Store such an answer with `conductor.mjs answer --ticket <id> --text <text>`, unless a reply for the same ticket names
that pull request already. The text names the pull request, what it settles or changes, and the number of the ruling it
goes against, so that a later session knows which question it answers. One pull request can answer for several tickets,
and one ticket can get several. Of two pull requests the later one counts.

When a pull request goes against a reply that the human typed, which of the two counts is a question that stays with the
human. Ask it before the pull request is carried out. The `留給人類` row of that question goes below the row of the pull
request, because a later answer on the same ticket takes the question off the human's list.

A ruling that a pull request goes against stays on the human's list until the human answers it there. So store the pull
request with `--ticket`, never as an overturn: then one that was misread hides no ruling.

An answer that the human types in the integrator's window is stored at once, with the command that *Which command stores
a reply* gives and a text as *The text of a reply* asks for.

### Making a ruling

Rulings are made one at a time. A ruling is under way until the manifest holds its row or an answer has taken its place;
a question whose timer ends meanwhile waits its turn. A question that stays with the human starts no timer and is never
dispatched, except the two that an agent may still answer in one way.

1. When the timer has ended, look for an answer. When the question has one, nobody rules: the answer wins.
2. Otherwise run `conductor.mjs cap --manifest <manifest>`. Only exit 0 goes on. Exit 1 means ten rulings since the
   human's last answer: the question is left to the human. Exit 2 means that the script could not count: no ruling is
   made until it can.
3. Dispatch a spec-workshop subagent with what *An agent ruling* lists for it, the next free ticket id, and a new, empty
   directory under `agc-conductor/rulings/` in the directory `git rev-parse --git-common-dir` prints. It writes changed
   and new tickets there; a changed ticket starts from the copy in the primary checkout.
4. Dispatch a ticket-reviewer subagent with what that section lists for it and the path of that directory. It is not
   told your recommendation.
5. Challenges go back to the same spec-workshop subagent, up to the limit that section sets.

When spec-workshop returns that the question stays with the human, go on as *Questions left to the human* says.

### After close

The ruling becomes a `代理` row. Its `出處` names the ruling's directory from `agc-conductor/` on, never by a path of the
machine. Then do what a human ruling would have started.

In this mode such a ruling stands for the human's decision wherever the SOP asks for one, except for what stays with the
human. By name, that covers:

- the *always the human* column of *Decision rights*;
- *Mid-wave base fix*, the insertion lane and a failed condition included;
- a lane or wave that is given up;
- a take-over that shows a `DIFF`. It stays stopped when a mismatch has no known cause, and when the check cannot
  compare at all (exit 2).

Every resume names its row: `lane-launch.mjs <manifest> --resume-ruled <lane> <ticket> --source '<出處>'`, with the cell
as it stands. Without `--source` the launcher takes the last ruling row of the ticket, which can answer another
question.

### Committing a ruling

Every ruling is committed on the wave's integration branch, and one that changes or adds tickets also reaches the lane
before the ticket resumes. The launcher does not check that for a lane that has started. The integrator alone uses git
in the primary checkout. A subagent shares that checkout and never commits.

1. **Open the branch**, before a new row is written or a file is copied in. Fetch. When the branch is not open yet,
   check that the local target branch is an ancestor of `origin/<target>` and run
   `git switch -c integ/<feature> <target>`. Do not pull first: a pull refuses a manifest with uncommitted changes. When
   git refuses the switch, because the checkout is on another branch that changed the manifest too, it is a stop like
   any other. Commit what the manifest holds uncommitted. Then merge `origin/<target>` when it holds commits the branch
   lacks, as step 4 of *Stage 6* does: the human may have amended a ticket or the manifest there. After that merge a
   lane's row follows the ticket: a changed ticket changes the row, and an added one gets a lane when the human added it
   for this run (*Lanes that have not started*). When both sides added rows to the Decisions table, both stay, the
   human's rows last, because the later answer to a question counts. *5b. Merge* later starts at its step 3, because the
   branch is already open.
2. **Check.** Look for an answer once more; when the question has one by now, drop the ruling. A file that changed on
   the branch since the subagent copied it goes back to the subagent first. Write the row, copy the files in, change the
   lane's manifest row and add the backlog line of a new ticket. Then four checks pass: `check-tickets.mjs` on the
   files, `fanout.mjs validate` on the manifest, `fanout.mjs owners <manifest> --paths -` with the added paths, which
   shows none that another lane of the same `波次` owns and has not merged yet, and the repository's bookkeeping check,
   when its addendum names one, which exits 0.
3. **Commit** all of it on that branch, and push when the branch has been pushed before. It gets no pull request of its
   own, and the ticket resumes without waiting for one: the wave's pull request takes it to `<target>`.

**While a pull request of the integrator's can merge by itself**, write nothing into the manifest and commit nothing on
its branch. It can when auto-merge is armed, no required check is red, it has no conflict, and its branch is not behind
a target branch that requires it to be up to date. A commit made after the merge would reach nobody, and a changed
manifest blocks the switch back to `<target>`. A reply waits in the conductor's store then, and a row of the
integrator's own, a ruling's included, waits in the session; when the session ends first, the next one asks, rules or
checks again.

At any other time every row is committed at once. On a branch that is behind, it is committed together with the merge
that brings the branch up to date.

### Reaching the lane

A changed ticket reaches its lane by *Mid-wave base fix*, with `integ/<feature>` in place of `origin/<target>`. Its five
conditions read:

1. The commit on `integ/<feature>` is condition 1.
2. Condition 2 falls away: what is on that branch meets the lane at the wave's merge anyway.
3. For condition 3, a lane that has stopped or reported, and whose worktree is clean at the sha it reported, counts as
   paused and acked.
4. For condition 4, a predicted conflict that is only in the lane's own ticket file is merged and both sides are kept.
   Of a line that both changed, keep the ruling's, except `status:`, which stays the lane's.
5. Condition 5 stays as it is.

`check-tickets.mjs` passes on the merged file, the manifest tier approves the new cut on the fresh `代理` row, and only
then does the ticket resume.

From then on the scope of a lane that merged this branch, or started from it, is computed against `integ/<feature>`: run
`fanout.mjs check <manifest> <lane> --base integ/<feature>`.

A lane whose ruling waits for an insertion lane is reached once that lane is merged into the branch, which happens as
soon as its report is closed. While the branch is red, only the lane that repairs it takes from it or starts there.

### Lanes that have not started

New tickets and changed waves go into the current manifest, as lanes of this `波次` or a later one, never into a new
manifest. The launcher finds the commit where such a lane can start, or says why there is none. When it says that the
primary checkout does not have a change of the target branch, bring that change in as step 1 of *Committing a ruling*
does.

A run in progress does not start a lane that was added meanwhile. After a run has ended, run the launcher again as long
as a lane of this `波次` or an earlier one is neither started nor held. A held lane is one whose own `approval` cell is
`human`, or one that depends on a lane that has stopped or is held. When the lane waits for the wave's pull request, run
the launcher after the merge.

### A ticket given up

A ruling or a reply can give a ticket up. In the end the ticket reads
`stopped — abandoned by <the human or an agent ruling> on <date>, will not be resumed` on the integration branch. The
way there depends on its lane:

- **Started, and it holds a ticket that is not given up**, a finished one included: the ticket first becomes a changed
  ticket, as *A ruling that gives up a ticket* says, also when a pull request gave it up. It then goes on by its state
  like any other ticket, and its own session takes back what the lane has committed for it. The status above is written
  only after the lane's `agc feature finish`, because the launcher keeps the window of a lane with a stopped ticket.
- **Started, and every ticket in it is given up**: the lane goes as *A lane or wave the human abandons* says, and the
  status is written then. Its window stays open for the human to close; finish only warns about it.
- **Never started**: the ticket leaves the `票` cell. When that cell holds no other, the whole row goes, with the lane's
  *Dispatch pins*: while the row stays, the conductor opens its wave again after every report. The status is written at
  once. Do not run `agc feature finish --abandoned`: there is no worktree for it.

Each ticket that depends on the given-up one, directly or through another ticket, is given up as well or goes on without
it, in the same lane too. A ticket that goes on says in its file how, no longer names the given-up ticket in
`depends on`, and goes back to `not started`; a given-up lane leaves the `相依` cell of its lane. This is settled before
the launcher runs again and before the wave is reported done. When the ruling or the reply does not say which, it is a
question of its own.

### A ticket at the hop cap

A ticket at the hop cap goes on as a new ticket in the same lane, because the server lets no role but pm take the old
one over. The new ticket has all the scenarios of the old one or, when the work is given up and the lane goes on, asks
only for the removal of that work. It takes the old ticket's place in the `票` cell: a lane of its own would start
without the work. The old ticket's file is added to the `擁有` cell, because the lane has changed it.

A ticket that waited on the old one waits on the new one and names it in `depends on`. In the same lane it goes back to
`not started` right after the merge that reaches the lane, because the launcher would refuse the send-back otherwise; in
another lane its status names the new id.

The lane then goes on by *Send-back after a batch lane's final report*, 30 minutes after its last write at the earliest,
because the old ticket holds the lane's lease until then. When another ticket of the lane is stopped on a question, the
resume of that ticket takes the new one along. After the lane's finish the old ticket gets the status of a given-up one.

### With local knowledge files

With `"knowledge": "local"` nothing is committed. The subagent's copy starts from the ticket file of the stopped lane
and goes straight into the lane's worktree. The primary copy stays as it was, because `agc feature reseed` refuses a
file that the lane has changed. A new ticket, or one whose lane has not started, goes into the primary checkout. The
manifest reaches the lane by `agc feature reseed`.

### Questions left to the human

The one list of these questions is *What stays with the human*. Two of them still go to the subagents, each for one
answer only: the upgrade that clears a HIGH or CRITICAL dependency finding, which comes in through an insertion lane,
and the new ticket that takes the place of one at the hop cap.

A held lease needs no ruling: it runs out 30 minutes after the last write, and the ticket resumes on a row of the
integrator's own, as *Simulated acceptance* describes.

A question is left to the human when only the human can answer it, when `cap` shows ten rulings, or when the fifth reply
of ticket-reviewer is not `close`. Then write an `整合者` row `留給人類 <ticket or topic>：<question>；原因：<why>` and commit it as
*Committing a ruling* says. The ticket stays stopped with its `## Open question`, and unrelated work goes on. A question
that belongs to no ticket stops only the step it blocks.

When a question that is left to the human was mailed with a subject that begins with `question timed`, mail it
once more, with `question` in place of `question timed` and the same two words after it.

The items of the manifest's `### 待人類決定` are only listed and never given to an agent. So a question that blocks something
is never written there.

### Simulated acceptance

For a `device-or-person` scenario the two subagents first settle whether a simulation can replace the device. This is
a ruling like any other, but it starts at once, without the wait. When a simulation cannot replace it, the check
stays with the human. When it can, a fresh subagent that built nothing in that ticket runs the check in the lane's
worktree, with the real program. Its output goes to `agc-conductor/acceptance/<ticket id>/` in the directory
`git rev-parse --git-common-dir` prints, because `agc feature finish` deletes the lane's reports.

- A check that passed gets a `模擬驗收` row.
- A check that failed gets no such row and goes back to the lane. The integrator writes a `代理` row of its own,
  `裁決 <ticket>：<what failed>` with all its parts, without the two subagents, and resumes the ticket on it. The row
  counts towards the ten like any other ruling.

When a ticket is worked on again after its simulated acceptance, the check runs again.

The integrator writes such a row of its own in two more cases: a lease that has run out, and a send-back of a ticket
that a person or a simulation had passed, when the send-back changes the ticket. That pass no longer counts, and the
human's list asks for the check again only after such a row.

### Checks after the merge

A lane whose only open scenarios need a person is merged with the wave, and its ticket stays
`stopped — awaiting manual verification`. The tickets that depend on it run. The exception is a dependent that needs
something only the human can supply: then the lane waits, as it does without this mode.

The ticket becomes `done` when every `device-or-person` scenario of it has passed since the ticket was last worked on,
by a `驗收`, a `部分驗收` or a `模擬驗收` row that nobody has overturned. A check that passed before that does not count. The
integrator sets `done` on the integration branch, once the lane is merged there.

### The replies of the human

`conductor.mjs take-answers --manifest <manifest>` moves the human's replies into the manifest. Run it when a session
starts, after you have stored an answer yourself, and whenever the conductor's mail says so; watch that mailbox from the
start. The replies wait only while a pull request of the integrator's can merge by itself. Otherwise commit the new rows
at once and carry each one out.

**`追認`** needs nothing more.

**`驗收 <ticket>`** completes the ticket as *Checks after the merge* says. **`部分驗收 <ticket> <scenario ids>`** covers only
the checks it names, and completes the ticket together with the checks that passed before it.

**`裁決 <ticket>`**, which `take-answers` also writes after the `推翻` of a ruling, goes by the state of the ticket. For a
lane that still runs, that is the state after the lane's next report. For a ticket that a new one has replaced at the
hop cap it is the state of the new one: store the reply once more for the new ticket, with the number of the first in
front, because the launcher resumes a ticket only on a row of its own. The first case that fits counts:

1. **Merged, given up before, or its lane is gone**: a new ticket. Merged work is undone only by new commits, never by
   moving the target branch back.
2. **Given up by this reply, or stopped at the hop cap**: as *A ticket given up* and *A ticket at the hop cap* say.
3. **Stopped on the question the reply answers, or awaiting manual verification**: it resumes on the row, also when the
   same words have answered an earlier question.
4. **Stopped on another question since**: the reply waits. Ask that question with the reply beside it; an answer that
   covers both carries the reply out.
5. **Done and not merged**: the send-back of *Send-back after a batch lane's final report*, its mail quoting the row.
   The launcher refuses a send-back while a ticket of the lane is stopped for any reason but a check by a person. Then
   the reply waits.
6. **Not started, or waiting on another ticket**: what the reply decides goes into the file of the ticket, because a
   session that starts a ticket is shown no row.

A reply that waits is looked at again after the lane's next report. In cases 1, 5 and 6, and for a ticket that awaits
manual verification, a reply that asks for nothing the ticket lacks needs nothing more.

**`裁決 <topic>`** answers the step that its question stopped. When that step is past, a new ticket or a change of the
manifest carries it out. For a lane whose `approval` cell is `human`, a reply that the human need not see the cut is the
order to clear that cell. Do so, commit the manifest and run the launcher again yourself, once no run is active: the
conductor does not open an earlier `波次` again for a lane without `相依`.

**A row whose `出處` ends `，外部程式`** was passed on by a program outside agc and counts as the human's own answer. A `裁決`
that answers a question this way holds the question in 「」 in front of the choice. `選 <token>` is the option that the
question labels with that token, and `照整合者的建議` is the option that the question recommends. Carry the row out as the
`裁決 <ticket>` or `裁決 <topic>` that it is. When the question offers no such option, or recommends none, the row decides
nothing: ask the question again as *Asking and waiting* says, with the reply beside it.

**`裁決 沒說回答哪一題`** starts nothing by itself. Ask each open question that the reply can mean again, as *Asking and waiting*
says, with the reply beside it. When none is open, what the reply means is a question that stays with the human, on the
topic `reply #<number>`. Nothing more is needed for the reply itself once a later reply names its number, or once the
human has answered every question it can mean. What is answered then is carried out instead.

**The `推翻` of a `模擬驗收`** sets the ticket back to `stopped — awaiting manual verification` on the integration branch, and
the list shows the scenario again.

**A reply that calls for a ticket.** When a reply changes the paths, scenarios or verification of a ticket, falls under
case 6 or needs a new ticket, the spec-workshop subagent writes the changed or new ticket from the human's words, in its
turn, without a timer and outside the cap of ten. ticket-reviewer checks that the file says what the human said. The
file lands like the files of an agent ruling, by *Committing a ruling* and *Reaching the lane*. A new
ticket names the reply it carries out, `reply #<number>`.

An answer by a pull request needs no such file: the merge of `origin/<target>` brings its file in, and after the checks
of *Committing a ruling* it reaches the lane the same way. It does need one when it gives up a ticket whose lane goes on,
or changes one that a new ticket has replaced.

### Closing

Report a wave done only when all of this holds:

- no timer, ruling or simulated acceptance is under way;
- a last look for an answer finds no new one. It comes right after the closing pull and fetches nothing itself, because
  a commit that is fetched and not pulled turns the closing check into a `DIFF`;
- every row is carried out, or it, its ticket or a stopped ticket of its lane waits for the human's answer;
- every given-up ticket whose lane is finished or never started reads as given up;
- every lane of this `波次` or an earlier one is merged or given up, has stopped, is held, or waits for the human. A lane
  that started late or was resumed and still runs is none of these: wait for it, because the conductor does not check
  it;
- the rows written after the wave's pull request are merged, because the conductor plans the next wave from
  `origin/<target>`.

Under `### 待人類決定` the closing handoff names every pull request that this run has taken as an answer, so that the human
notices one that was misread.

The manifest does not become `已結案` while a ticket waits for the human, a `留給人類` row has no answer, or a `代理` ruling is
neither ratified nor overturned.

### A new session

A timer or a subagent ends with its session. A new session works in this order:

1. the take-over check, which would show a `DIFF` once the branch is open;
2. the look for an answer;
3. the branch, as step 1 of *Committing a ruling*, when the manifest has uncommitted rows or the look found a reply;
4. the replies;
5. the launcher run of its wave;
6. the resumes, into that run: a resume for a lane of an earlier `波次` that runs first keeps the wave's own run out.

It carries out every row that still counts, that an earlier session left, and that nothing shows as carried out:

- A ruling row counts until a later row answers the same question. An overturn names its ruling, the reply of a pull
  request says in its text what it answers, and any other reply answers the question that was open when it was given,
  unless its words say otherwise.
- Three things show a row as carried out, each naming it: the launch record for a resume, the mail to a lane, a new
  ticket.
- A row that has already resumed its ticket answers no later question. The `出處` of a row leads to the files of the
  ruling.

It asks every open question that has no row again, with a new timer, and starts an unfinished simulated acceptance
again.

A handoff section has served once the take-over check has passed or its rotation was dropped. When it is all that the
manifest holds uncommitted, keep a copy of the file under `agc-conductor/` and write the committed text back
(`git show HEAD:<manifest>`), because a changed manifest blocks the later switch to `<target>`. Do not use `git stash`:
all worktrees share its list.

## The conductor

### The list

A conductor session that starts runs `conductor.mjs list` right after `conductor.mjs state`, and again when
`conductor.mjs wave-done` has ended the run, with `all waves done` or with `no wave can open`. Show the human every list
that you run without `--ticket`, because `--ratify` covers what the last one printed. Group the checks that need a
person by device. Then go on with the loop at once: nobody may be there, and at step `wave-closed` the next wave waits
for your `conductor.mjs wave-done`. When the script says that no manifest is recorded yet, there is nothing to show.

### Which command stores a reply

Turn each reply the human gives in your window into an `answer` call, and never store a reply the human did not give.
Before you store a reply on a ticket, run `conductor.mjs list --ticket <id>`: it shows the question that is open there
and every earlier ruling and answer.

`conductor.mjs reply` is the command of a program outside agc, which passes on a choice that the human made there
(`docs/bridge-contract.md`). The conductor never runs `reply`.

| the human | command |
|---|---|
| ratifies all that the last list showed | `answer --ratify`, which takes no text |
| overturns ruling `<n>` | `answer --overturn <n> --text <text>` |
| answers the open question of a ticket, or changes an earlier answer of their own | `answer --ticket <id> --text <text>` |
| says that every check of the ticket passed | `answer --accept <id> --text <text>` |
| says that some checks passed and the others are still to be made | `answer --accept <id> --scenarios <ids> --text <text>` |
| found something wrong in a check | `answer --ticket <id> --text <text>`, besides the `--overturn` of a simulated acceptance that had passed it |
| answers a question that belongs to no ticket, or need not see the cut of a held lane | `answer --topic <topic> --text <text>` |

An overturn of a simulated acceptance alone only asks for the check again; it does not say what is wrong. When the human
found something wrong in a check, what passed in the same ticket is not stored: every check is made again after the
repair.

### An unclear reply

It can be unclear which question a reply answers: it names no ticket while several questions are open, or the ticket has
been ruled on before. Or you cannot find what the words refer to. Then store the reply at once with
`answer --topic 沒說回答哪一題`, with the ticket in front of the words when it is known, and ask afterwards. The timer goes on,
and an answer that is not stored is no answer. What the human says to that is a reply of its own, whose text always
starts with the number of the first one, written `reply #<number>`. A `--ratify` takes no text: a second reply with
`--topic 'reply #<number>'` says what the first one meant, or that it no longer matters.

### The text of a reply

The text of a reply says by itself what was decided, because the launcher tells the lane to go by its row alone. When
the words refer to something they do not contain, that comes first, quoted, and the words follow as the human gave them:

- an earlier reply, with its number;
- the option that a letter or a number stands for;
- a recommendation;
- for a bare 「推翻第 n 項」, the decision of the ruling and its `改回：` part.

Show the human the line that `answer` prints, so that a wrong quote is noticed.

### Opening an integrator for the replies

When no integrator is open, `answer` prints the command that opens one, and `list` prints it below the replies that no
integrator has moved. At step `wave-closed` they name `conductor.mjs wave-done` instead, which your loop runs anyway. At
step `done` run that command yourself, once the human has finished answering, and also as soon as the run has ended when
such replies are left after the last wave. A run that ended with `no wave can open` goes on this way: the command opens
the integrator of the wave the run stopped at, the integrator takes the replies, starts what they set free and reports
the wave done again, and `conductor.mjs wave-done` then opens each wave that can open. Arm the mailbox watch again when
you have run it.

When the window of the integrator is gone in the middle of a wave, store the reply, say that the window is gone, and run
the command only on the human's word.

In the first wave no manifest is recorded yet: `list` and `answer` get `--manifest <manifest>`, with the path that the
integrator's mail names.

### When the script tells you of replies

After the last wave no session waits for a reply that a program outside agc passes on. So when `conductor.mjs reply` has
stored one then, the script types this line into your window, or starts a fresh conductor session with it as its first
message:

`接手調節 <manifest>，有回覆待處理`

On this line run `conductor.mjs state` and `conductor.mjs list`, as a session that starts does.

- When `list` prints the command that opens an integrator, run that command at once and arm the mailbox watch again. Do
  not wait for more answers: nobody is at your window.
- When `list` prints no such command, an integrator is open or no reply is left to move. Do nothing more.

The line carries no answer: the reply is in the store already. Store no reply because of the line.

### When you still wait for the human

When the integrator's window is gone or does not close, or the state of a pull request cannot be read, notify the human
and wait, as the SOP says. Open no integrator by yourself and ask no agent.

### Where the commands read

`list`, `cap`, `answer`, `reply` and `take-answers`, and for the config `state` and `open`, read the primary checkout.
This is an exception to *Where it reads* in the conductor SOP.

## What the human should know

From the first ruling until the wave's pull request has merged, the primary checkout stays on `integ/<feature>`. A
spec-workshop session that wants to commit there meanwhile asks first, as on every branch but `main`. So an amendment
during a wave is best made in a second clone.

An amendment counts as an answer when it settles a ticket's question in the ticket file, goes against a ruling, changes
what a ticket of a started lane asks, or gives any ticket up. The next take-over check then shows the target branch as
behind, a `DIFF` that stops it until it is answered like any question.

After the last wave nobody looks at the target branch any more. An answer goes into the conductor's window then, or
through a program outside agc that calls `conductor.mjs reply`.
