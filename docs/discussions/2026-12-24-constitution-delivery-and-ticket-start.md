# The constitution does not reach every session, and approved tickets have no start instructions

Spec-workshop run, 2026-12-24. Source: the human's report in this session: in another repository that uses agc, an agent
in the spec-workshop role did not know agc's own process, and gave two different answers on whether the conductor could
run its tickets. Line numbers are those of `main` @ `06a878de`.

## Survey

- **The constitution is left out after `/clear`.** The server remembers, per process, which workspace it has sent the
  constitution to (`index.ts:63`, `index.ts:107-108`). `/clear` starts a new conversation and keeps the server process,
  so the next prompt carries only the line "already in context via hook — omitted" (`prompts/build.ts:203-207`), and
  the new conversation has no constitution. Reproduced on the built server: the second `spec-workshop` prompt of one
  process has neither the constitution heading, nor section 3.1, nor the git rule of section 6.
- **The same happens after the lite prompt.** `teamwork-lite` gets the constitution without the chain sections
  (`prompts/build.ts:391-394`); a later `teamwork` in the same process gets none, so section 3.1 never arrives
  (reproduced the same way).
- **How often.** In the local session records, five sessions started with `/clear` and were then sent the omission line.
  None of the five received the constitution. The reported session is one of them. (This count and that of the subagents
  below come from the session records on the human's machine, which are not in this repository.)
- **The recovery line does not work.** It tells the agent to call `tw_switch_role`, which returns the role's SOP and no
  constitution (`tools/role.ts:76-80`).
- **Role subagents do not get it either.** The shipped templates load a role with `tw_switch_role`. Of the 160 subagents
  of the last 21 days that did so, 8 ever saw the git rule of section 6 in their context.
- **The ticket review does not ask whether the roles may do the work.** In the reported run ticket-reviewer replied
  `close`, and the human approved the tickets. Asked later, for the first time, what would stop them under the
  conductor, it found five blocking items, among them a hand-off that cannot compile (section 2, *Build gate*), test
  files that no role would write, and files over the `task_size` budget. None of its seven checks
  (`content/skill-ticket-reviewer.md:18-24`) asks this, and it had not read the constitution before that round.
- **Nothing says how to start approved tickets.** `content/skill-spec-workshop.md` never names the conductor. The
  conditions stand in the code (`tools/conductor.ts:232-235`, `tools/conductor.ts:480-498`) and in `docs/config.md`,
  and no command checks them without opening a window: `open` is the only one that reports them. The agent ran 14 shell
  commands to put a start prompt together.
- **A ticket whose work is itself a merge has no rule.** Section 6 gives `git merge` to the integrator only
  (`content/const-15-core-tail.md:15`) and names no exception that a ticket or a human ruling can open for a lane. The
  row "any git operation outside this role's §6 grant" (`content/skill-integrator.md:237`) covers the integrator's own
  actions.

- **More than section 6 stops such a ticket.** In a scratch repository a lane merged an upstream with seven new files and
  one conflict. `git diff main...HEAD`, the range the ownership check reads (`tools/fanout-manifest.ts:1740`), lists all
  eight files as the lane's own change. The comment scan reads from the same merge base (`tools/comment-scan.ts:188-196`),
  code-reviewer sends back every comment that the diff adds (`content/skill-code-reviewer.md:77`), and sr-engineer stops
  over the `task_size` budget (`content/skill-sr-engineer.md:11`). `git show --remerge-diff` on the merge commit lists
  only the file whose conflict was resolved by hand.
- **The project file names no way in.** The block that `agc init` writes into a project's `CLAUDE.md` or
  `CLAUDE.local.md` says to follow the constitution and names `/teamwork` and `teamwork-lite`
  (`templates/agent-adapters/claude.md:8-15`). None of the three adapters names spec-workshop, the integrator or the
  conductor.

That the missing constitution caused the wrong answers is likely, not proven: the rule the agent missed while it cut the
tickets is in section 6.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-24 | Does every agc prompt call send the whole constitution, with no omission? | Yes. | C11 (2026-07-08, v3.48.0), which left it out to save tokens |
| Q2 | 2026-12-24 | Does `tw_switch_role` return the constitution too, so that subagents get it? | Yes. | "No ticket is filed for the rest" in `docs/discussions/2026-12-23-review-independence-without-templates.md` (*Settled while cutting*) |
| Q3 | 2026-12-24 | Before the approval, is every ticket checked for whether the roles may and can do it under the rules? | Yes, by spec-workshop and by ticket-reviewer: the git operations it needs, a build without errors at every hand-off, the `task_size` budget, and who may write its tests. | — |
| Q4 | 2026-12-24 | After the approval, does spec-workshop check the start conditions and give the human the start prompt? | Yes. A new conductor command only checks: it opens no window and lists every unmet condition at once. | — |
| Q5 | 2026-12-24 | May an approved ticket name one merge that sr-engineer runs in its lane, and does the code that the merge brings in unchanged stay out of the ticket's own change? | Yes, both together. The ticket names the commit to merge; every other merge stays forbidden. The `task_size` budget and the comment check look only at the conflicts that were resolved and at our own edits. The build and the tests must pass as before. Accepted cost: a defect of the merged-in code itself is found only by the build and the tests. | — |
| Q6 | 2026-12-24 | Does the block that `agc init` writes into a project say which prompt belongs to which stage? | Yes, three lines: planning is `spec-workshop`, running approved tickets is `conductor`, a small edit is `teamwork-lite`. An existing project gets them by running `agc init` again. | — |
| Q7 | 2026-12-24 | When the merge that a ticket names has begun and cannot be finished, may sr-engineer run `git merge --abort`? | Yes, for that merge only, and the merge starts only from a tree without uncommitted changes to tracked files. Accepted cost: the conflicts resolved so far are lost. | — (it adds to Q5) |
| Q8 | 2026-12-24 | Does a merge with many files in conflict stop at the `task_size` budget? | No. sr-engineer resolves every conflict, however many files have one: a person would have AI resolve them as well. The ticket holds no number of conflicts. | the part of Q5 that held the budget against the resolved conflicts |
| Q9 | 2026-12-24 | In unattended mode, may an agent ruling add or approve a merge? | No. Which commit is merged is the human's decision only. A merge that the human approved goes on to its end, also while the human is away. | — (it adds to Q5) |
| Q10 | 2026-12-24 | Does the hand-over of the start also give the command that opens the conductor's window? | Yes, the one in `docs/config.md:391-395`. Its window runs commands without asking and refuses the ones that would still need a Yes / No answer. | — (it adds to Q4) |
| Q11 | 2026-12-24 | Does agc tell every session, when the server connects, what it is, which prompt belongs to which stage and where its documents are? | Yes, in a ticket of its own outside this run, E708, with a record of its own. | — |

## Settled while cutting

Nobody ruled on these; the approval covers them.

- **A long tool result.** With the constitution, `tw_switch_role` returns about 38,000 to 83,000 characters, by role,
  `host` and design; the coordinator's result and pm's are always over 50,000. Claude Code writes a result over 50,000
  characters to a file and shows only the path, unless the tool declares `anthropic/maxResultSizeChars`
  ([documentation](https://code.claude.com/docs/en/mcp)). Tried on a scratch copy, one run each with Sonnet: without the
  declaration the coordinator's result arrived as a file path and sr-engineer's as text; with it both arrived as text.
  So the tool declares the limit.
- **Order.** E702 has a run of its own, whose manifest is on `main` (`specs/fanout-e702.md`). It changes
  `test/context-budget.test.mjs`, as E703, E705 and E706 do, so this run starts after E702 is merged. E703 is first,
  because it is the defect that was reported. E704 and E707 share files with it (`docs/config.md`, `docs/agent-map.md`,
  `CLAUDE.md`) and none with each other, so they follow together.
- **Conflicts in test files.** Q5 does not say who resolves them. A merge cannot be committed with conflicts left, so
  sr-engineer resolves them in the merge commit; every other change to a test stays with qa-engineer. The new bullet of
  section 6 overrides by name the three sentences that forbid it (`content/const-05-core-standards.md:5`,
  `content/skill-sr-engineer.md:17`).
- **How "unchanged" is decided.** `git show --remerge-diff <merge commit>` compares git's own merge with the recorded
  one. It exists since git 2.36 (release notes). In the scratch repository of the survey it lists only the file with the
  conflict.
- **A merge that cannot be finished.** With conflicts left, `git commit` is refused, so a lane could not even commit its
  stopped ticket. E706 therefore lets sr-engineer run `git merge --abort` for the ticket's own merge, which starts only
  from a clean tree. Tried in a scratch repository: the abort returned to the commit before the merge and kept an
  untracked file. It is refused while a file of the merge has an edit that is not staged, so those files are staged
  first; a state file is not, and keeps its change. This is a git permission that Q5 does not name, so the human was
  asked for it by name: Q7.
- **The lane rules.** `docs/lane-protocol.md:55` forbids every merge in a lane. Its line gets the exception of Q5.
- **Two messages.** The text after a prompt's name is taken for the workspace path (`index.ts:33-48`): with a record's path
  there, the served text had no state and read none of the workspace's overrides. So every text that tells how to start a
  run names two messages, the prompt and then the path.
- **What Q1 leaves.** Each prompt sends the constitution of its own mode; `teamwork-lite` still has no chain sections.
- **Where the merge is named.** In one line of the ticket's Context, `Merge: <full commit id> — <what it is>`. The
  checker does not read it. A ticket of the short form cannot carry it, because the grant holds in a lane only.
- **A merge that one session does not finish.** With no limit on the conflicts (Q8), a session may end before the merge
  is committed. The open merge stays in the lane's worktree, and the next session goes on with it. Tried in a scratch
  repository: a second `git merge` is refused with exit 128, and resolving the rest and committing works. So E706 says
  to go on, not to start again.
- **What the merge rule costs.** Section 6 grows by about 420 tokens, in every prompt and in every result of
  `tw_switch_role`.
- **Which adapter.** Only the one for Claude Code gets the lines of Q6: the conductor runs there only (`README.md:111`).
- **What `teamwork-lite` takes.** The line of E707 first offered it for "one or two files". Its role stops at a second
  source file, a new public API, a needed test or a design decision (`content/skill-coordinator-lite.md:26`), so the line
  names one source file that needs no new test. Found on 2026-12-24 by the review of E708, after the second approval.
- **What `precheck` checks beyond `open`.** That the record is on the target branch, in the version that the checkout
  has, or, for a file that git does not track, in the primary checkout. `open --record` does not look.
- **Unattended mode.** There ticket-reviewer alone makes the check of Q3: a subagent that writes a ticket follows only
  two parts of the spec-workshop SOP (`docs/unattended-mode.md:120-125`).
- **The `lite` subagent.** It still gets no constitution: it reads its SOP from a file and does not call
  `tw_switch_role` (`templates/claude-code-agents/lite.md:9`).

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E703 | every prompt and `tw_switch_role` deliver the whole constitution | Q1, Q2 |
| E704 | `conductor.mjs precheck` lists every unmet start condition and opens nothing | Q4 |
| E705 | spec-workshop and ticket-reviewer check what the roles may do; spec-workshop hands over the start | Q3, Q4, Q10 |
| E706 | a ticket may name one merge, and what it brings in unchanged is not the role's own change | Q5, Q7, Q8, Q9 |
| E707 | the project file that `agc init` writes names the prompt for each stage | Q6 |

## Trial

Rulings Q1–Q6 were drafted on a scratch copy of `06a878de`, texts and code; Q7 was tried in a scratch repository. The
whole suite (5,320 tests) then had 36 failures, every one a comparison with an earlier text, a size limit, a snapshot,
or a check of the omission that Q1 ends. With the mechanical ones moved (snapshots, size limits, the usage line), nine
were left, in five files: `test/prompt-state-footer.test.mjs` and `test/e137-render-sanitise.test.mjs` (E703), and
`test/e481-ticket-reviewer.test.mjs`, `test/e559-premise-check.test.mjs` and `test/e622-ticket-reviewer-docs.test.mjs`
(E705). The allowed paths of the tickets come from these lists. The size limits were measured without E702, which moves
some of them first. Each `command` verification fails on the unchanged tree and passes on the edited copy.

After E702 was merged, all five tickets with the texts of the second review were built on a copy of `main` @ `f6ce2c31`:
57 files, every one in the allowed paths of its ticket. The whole suite then ran 5,322 tests, none failed and one was
skipped, as on the unchanged tree. Each `command` verification exited 1 on the unchanged tree and 0 on the copy.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E703 | — |
| 2 | E704 | — |
| 2 | E707 | — |
| 3 | E705 | E703, E704 |
| 4 | E706 | E705 |

The run starts after E702 is merged; E702 is in the wave table of
`docs/discussions/2026-12-23-review-independence-without-templates.md`.

## Review

2026-12-24, ticket-reviewer as a subagent, 3 rounds, 26 challenges (4 blocking, 22 advice). Round 1 raised the four
blocking ones and 13 points of advice; all 17 were closed by changes in the tickets and in this record. The four were:
three test titles that done tickets name word for word (E705), a start prompt on one line that loads the wrong workspace
(E705, with E704 and E707), a command that accepted a wrong architecture map (E705), and the lane rules that still forbade
the merge (E706). Round 2 confirmed them and replied `close`, with seven more points of advice; six were closed by
changes, and the seventh, `git merge --abort`, went to the human as Q7. Round 3 looked at the new wave order, after E702
had got a run of its own, and at those changes, and replied `close`. Its two points: the wave table cannot hold the wait
for E702, so whoever hands over the start says it again; and the size figure in E706 was a little low, now corrected.

2026-12-24, second review, after E702 was merged and before the run, at the human's request: ticket-reviewer as a
subagent, 4 rounds, 31 challenges (3 blocking, 28 advice), with a check by spec-workshop beside it. The three blocking
ones: the tickets cited Q8–Q10 before the human had ruled, closed by the rulings; E706 left out one of the three
sentences that forbid sr-engineer to change a test, closed by naming it; and git refuses to abort a merge while one of
its files has an edit that is not staged, after which the commit of the stopped ticket would have recorded a
half-finished merge, closed by the rule in E706. That two standing rules forbade what E706 lets sr-engineer do in test
files was found by spec-workshop. The advice was taken into the tickets and this record, except the cost of the merge
rule, which was put to the human, who asked for no change. Round 4 replied `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-24 | human | Rulings Q1–Q7 as the human's own, ticket files E703–E707, the wave table (4 waves, after E702 is merged), and the points under *Settled while cutting*, among them conflicts in test files (sr-engineer resolves them in the merge commit) | this spec-workshop session ("核准") |
| 2026-12-24 | human | Rulings Q8–Q10 as the human's own, the ticket files E703–E707 as changed by the second review, and the points it added under *Settled while cutting*; the tickets, the waves and the allowed paths stay as they were | this spec-workshop session ("核准") |
| 2026-12-24 | human | One changed line of E707: `teamwork-lite` is offered for a small edit of one source file that needs no new test, no longer for "one or two files"; nothing else of the run changes | this spec-workshop session ("核准") |
