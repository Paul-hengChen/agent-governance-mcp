# Briefs for the independent readers

Contents: How to run a review round · Brief A: contradiction and clarity · Brief B: facts · Brief C: role trial · After the rewrite · What to do with the findings

## How to run a review round

- Give each brief to a **fresh** agent, one that has not seen this conversation. A copy of yourself already knows what you meant and reads the guides the way you do.
- The readers need no web access, so the paths in a brief may be real. They read and report; they change nothing. Say so in the brief.
- Briefs A and B can run at the same time, and they pay off most: on the first repository they found nearly everything that mattered. Brief C costs the most; run it at full depth only, and after A and B are clean, so that it tests the text you intend to ship.
- Use the model the person prefers for reviews. A weaker reader finds fewer contradictions; that saving is not worth it here.
- Without subagents: do brief B yourself with the scripts, and for brief A read each guide once more directly below the constitution and its core SOP, as the role would, after you have worked on something else in between. Say in the report that no independent reader was available.
- With two staged folders (host loading), name both in briefs A and B where they say `<staging folder>`: the addendum and the check scripts are in the second one.
- How many rounds, and when to stop: `SKILL.md`, phase 10.

Fill the `<…>` parts. Keep the rest: each sentence is there because a reader without it went wrong.

## Brief A: contradiction and clarity

```text
You are reviewing role guides for a tool called agc. agc gives each of five roles (pm, architect,
qa-engineer, sr-engineer, code-reviewer) one text made of three parts: a constitution (rules for every
role), then the role's core SOP, then a role guide written for one repository. The order of authority
is: the repository's own instruction files (CLAUDE.md, CLAUDE.local.md, AGENTS.md), then the
constitution, then the core SOP, then the role guide. A role guide cannot waive or change a rule
above it. I wrote the role guides and need a reader who did not.

Read, in full:
- the constitution: every file <agc install>/content/const-*.md
- the five core SOPs: <agc install>/content/skill-pm.md, skill-architect.md, skill-qa-engineer.md,
  skill-sr-engineer.md, skill-code-reviewer.md
- the rules for lanes: <agc install>/docs/lane-protocol.md, and the parts of
  <agc install>/content/skill-integrator.md that mention the addendum
- the repository's own instruction files, where they exist: <repository>/CLAUDE.md, CLAUDE.local.md,
  AGENTS.md
- the repository's replacements of agc's texts, where they exist: <repository>/.current/const-*.md and
  partial-*.md. Each takes the place of the installed part of the same name: read it in place of that part
- the guides under <staging folder>: every SKILL.md, every file under a references/ folder, and
  lane-protocol-addendum.md if it exists. Do not review README.md; no role sees it.

For each guide, read it as the role would: directly below the constitution and its core SOP, with a
ticket in hand and nothing else. Report every place where:
1. following the guide makes the role do something that the constitution, its core SOP or the
   repository's instruction files forbid, or skip something they require (quote both sentences);
2. the guide waives, loosens or re-interprets a rule above it ("not needed here", "may be skipped");
   before you report it, read that rule to its end: some rules carry their own exception;
3. the guide repeats a rule above it, so that the role reads the same rule twice in different words;
4. the role cannot carry out an instruction with what it has: a value it is not given, a file it is
   told elsewhere not to read, a command whose placeholder is never explained;
5. a sentence can be read two ways, or one word means two things in two guides;
6. a check does not say what to do when it fails;
7. two guides ask two roles for things that cannot both hold;
8. the addendum changes a rule of the lane protocol or of the integrator's SOP instead of filling one
   of their open slots.

Do not report style, and do not propose new rules. Do not run anything in <repository>; you may read it.
Do not open files that hold credentials or keys. You change no file.

Return a numbered list, most serious first. For each finding: the file and line, the quoted text, what
goes wrong in a concrete run (who does what, and what happens then), and the smallest change that
would fix it. End with one line: how many findings would make a role act wrongly, and how many are
unclear wording only.
```

## Brief B: facts

```text
Role guides were written for the repository at <clone> (a throwaway clone; you may run commands in it,
and you may delete nothing outside it). Check every statement the guides make about that repository.

Read every SKILL.md under <staging folder>, every file under a references/ folder there, and
lane-protocol-addendum.md if it exists.

For each statement of fact, find the evidence in the clone: a path exists; a class, function, option
or task has that name; a command runs as written and prints what the guide says; a version is the one
in the build files; a rule the guide gives matches what the code does today. Run each command the
guides give, exactly as written, from the root of the clone. Commands of the tool agc itself
(tw_* tools, agc subcommands) are out of scope: do not run them. Do not run a command that pushes or
that changes anything outside the clone either: report it.

Do not open files that hold credentials or keys (.env files, names that say secret, password or
keystore, signing keys). If a command needs one, report that instead of working around it.

Return three lists:
1. WRONG: the statement, where it is, and what is true instead (with the command or file that shows it).
2. COULD NOT CHECK: the statement and why.
3. RAN: each command, its exit code, and the last line it printed.
```

Give this reader a clone in which the guides are installed (phase 9, step 3), so that the paths of the check scripts are real there.

## Brief C: role trial

Use it when the repository has a finished ticket whose real outcome you know: what the review sent back, what was fixed afterwards. Prepare the trial:

1. A clone that ends at the commit before that ticket's work started, with the ticket file in it: `python3 scripts/prepare_clone.py --repo <repository> --base <that commit> --to <scratch>/trial --trial --bring <ticket file>`. `--trial` leaves out every later commit, so that the agent on trial cannot read how the work really ended; `--bring` is for a ticket file that is not in git. Such a file is the copy the finished work left behind, and it tells the outcome: its `status:` line, its `Verification:` lines, and the sections *Open question*, *Decisions made during the work* and *Added during build* are what a lane writes into its ticket. In the clone's copy, never in the repository, put those five back to what they were before the work began; where you cannot tell, empty them.
2. The staged guides installed into that clone with `scripts/install_guides.py`.
3. The text each role would be served, written out: `node scripts/serve_check.mjs <scratch>/trial --out <scratch>/served` leaves one file per role.

```text
You will do one step of a software process, exactly as its instructions say, in the repository at
<clone>. It is a scratch copy: work only inside it.

Your instructions are the text in <scratch>/served/<role>.md. It has three parts: a constitution with
rules for every role, the core SOP of your role, and a role guide for this repository. Where they
disagree, the part further up wins. The text ends with a block on the state of the work; in this
trial that block is empty or stale, ignore it.

The work item is <path of the ticket file in the clone>.

Two changes to the instructions, because this is a trial without the tool's server:
- wherever they tell you to call a tw_* tool, do not call it; write the call you would have made, with
  its arguments, into <clone>/trial-notes.md instead;
- do the role's own step only, then stop. Do not continue as the next role.

While you work, also note in trial-notes.md every point where an instruction of the role guide was
unclear, could not be carried out, or sent you somewhere that did not exist. Quote the instruction.

When you are done, return: what you produced (paths), the calls you would have made, and those notes.
```

With host loading (guides under `.claude/skills/`), the served text does not contain the guide: it tells the role to invoke a skill, which an agent on trial cannot do in a scratch clone. Add to the brief: "Where the instructions tell you to invoke the skill <name>, read <clone>/.claude/skills/<name>/SKILL.md instead and follow it as your role guide."

A role later in the chain needs what the earlier roles produced. For a trial of the code-reviewer, let the clone end at the ticket's last commit before the real review instead, and bring along the spec and the test report when they are not in git. A trial clone keeps no other branch, so give it the name the reviewer's diff is taken against: add `--mark <base branch>=<commit the ticket's work started from>` (written like `origin/main` when the guide's checks compare with that name), and name that base in the brief.

Then compare, yourself: did the role do what the real run did well; did the guide's checks catch what the real review found; did the guide cause a step the real run did not need? A trial with the guide and one without, on the same ticket, shows what the guide adds. Remove the clone with `python3 scripts/prepare_clone.py --remove <scratch>/trial`.

## After the rewrite

Every fix is new text that nobody has read. Run brief A again on the rewritten guides, with a fresh reader, and add this paragraph to it:

```text
These guides were revised after an earlier review. The earlier findings are listed below with what was
changed. Check that each change does what it says and introduces no new problem, then review the whole
text again as if for the first time: the earlier reader may have missed things.

<the earlier findings, one line each, with the change made>
```

## What to do with the findings

1. **Check each finding against the source before you edit.** Open the text at the sentence the reader quotes and read the whole rule; run the command the reader says fails. A reader is sometimes confidently wrong, and so are you: a fix for a problem that does not exist creates one that does.
2. A confirmed contradiction with a text above the guide is always fixed by changing the guide.
3. A finding that reveals a choice only the person can make (two readings that are both reasonable, a rule whose cost falls on their team, a rule above the guide that the repository's practice does not meet) becomes a ruling for the report, with a worked example.
4. A finding about agc itself is noted for the person as a candidate improvement. The guide does not work around agc.
5. Record the round in the README: how many findings, how many confirmed, what changed.
