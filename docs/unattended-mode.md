# Unattended mode

`<agc install>` is the directory agc is installed in, the one that holds this file as `docs/unattended-mode.md`; the
scripts named below are in `<agc install>/scripts/`.

These rules hold when a fan-out goes on although the human has not answered a question in time.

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
added ticket, `改前：` reads `無`.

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
it. All of this also holds when a human's reply gives the ticket up. Never write a status that says a ticket was given
up: the integrator writes it, after the lane.

### A changed or new ticket

spec-workshop writes the whole ticket file, not only the changed lines. It follows two parts of its usual SOP; the
rest of the SOP does not apply:

- the ticket format, as *Outputs* says under *Ticket files*;
- the search for the tests that read what the ticket changes, in the step *Check what exists first*. The tests it finds
  go into the ticket's allowed paths, as that step says.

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
