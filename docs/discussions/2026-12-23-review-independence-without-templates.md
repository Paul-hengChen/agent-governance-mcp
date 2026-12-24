# Review independence when the role subagent templates are not installed

Spec-workshop run, 2026-12-23. Source: the human's question in this session: a user who only ran `agc init` has no role
subagents, so one agent could build a change and then judge it. Line numbers are those of `main` @ `a16ec365`.

## Survey

- The coordinator's fallback allows it: `content/coord-03-core-fallback.md:1` sends every host without the role
  subagent, Claude Code without the templates included, on in the same context and does not exclude code-reviewer.
- The constitution forbids it (`content/const-05-core-standards.md:21`) and ranks above the SOP, but a workspace's
  `.antigravityrules` ranks above the constitution (`content/const-15-core-tail.md:49`), and
  `templates/agent-adapters/antigravity.md:11` tells the agent to switch roles in the same context.
- `content/coord-02-host-dispatch.md:1` wants a `model` on every dispatch, taken from `dispatch_pins` or the installed
  template, and stops when neither gives one.
- The server cannot tell: one MCP client wrote every role, reporting `switch_role` and then `inline`, and every write
  was accepted, the code-reviewer's PASS included (scratch repository).
- `agc init` and `agc check` say nothing about the templates (run in a scratch repository with an empty home
  directory). `README.md:144` presents them as model pinning only, and `docs/architecture.md:286` says the behaviour
  without them is "otherwise identical".
- Real runs in Claude Code without role subagents, one small change each. With the text as it is, both runs (Opus,
  Sonnet) dispatched `general-purpose` for qa-engineer and code-reviewer on their own, against the text, and built in
  the main conversation. With the rule of Q1 added to the scratch project's `CLAUDE.md`, a third run (Sonnet)
  dispatched the tests, the build and the review.
- What a dispatched step costs: in the nine dispatches of these runs a subagent had read about 24,000 tokens before it
  loaded its role SOP (the host's own instructions, the project rules, the brief, the tool descriptions, the state) and
  ended at 31,700 to 41,000. The third run took 178 seconds and 0.98 US dollars at list price, the Sonnet run without
  the rule 135 seconds and 0.77, for two more dispatches; one of the two was a retry caused by the trial's own
  permission limits. One run each, so this is only a rough size.
- A host without subagents, imitated by switching the subagent tool off in Claude Code and using the text of the
  `codex.md` adapter: both full runs (Sonnet, Opus) stopped before the review on their own, because of the
  constitution, and left the state at `(sr-engineer, Blocked)`. The new session they asked for could not take over: the
  server rejected code-reviewer's claim both times (`TRANSITION_REJECTED`, `tools/transitions.ts:120`), the finished
  review stayed unrecorded, and both sessions asked the human for leave to write as sr-engineer. From
  `(sr-engineer, In_Progress)` a new session went through to PASS. Asked to review in the conversation that wrote the
  code, both models refused and pointed to a new session.
- The reviewer in the new session left `dispatch_mechanism` empty, and its PASS was accepted.
- Host documentation, read on 2026-12-23: Codex
  [enables subagents by default](https://learn.chatgpt.com/docs/agent-configuration/subagents.md), and in its
  [source code](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs) the
  spawn call passes the whole conversation on unless told otherwise;
  [Antigravity's subagents](https://antigravity.google/docs/subagents.md) do not inherit the conversation. So "not
  available" in `templates/agent-adapters/codex.md:11` is outdated. Cursor's page redirects to the documentation of
  another product, so nothing is confirmed for Cursor, and no official page was found for Continue.
- Added after the first review round: some clients cannot start an MCP prompt.
  [Codex's list of supported MCP features](https://learn.chatgpt.com/docs/extend/mcp.md?surface=cli) does not name
  prompts, and the [request for them](https://github.com/openai/codex/issues/5059) is open;
  [Antigravity's page](https://antigravity.google/docs/mcp) names only tools and resources. There a role is loaded with
  `tw_switch_role`, which returns the SOP without the constitution (`tools/role.ts:75-79`). With the coordinator loaded
  that way, the subagent tool off and the line of `codex.md`, the text as it is let one conversation (Sonnet) write the
  tests, the code and the PASS. With the roles switched by hand, sr-engineer and then code-reviewer, a conversation
  approved its own change. Both told the human that the review was not independent. The runs above that stopped on their
  own had the constitution from the prompt.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-23 | Who does a role step when the host can open subagents but the role's template is not installed? | A general-purpose subagent, for every role step, with the same dispatch brief, loading the role's SOP. It must not inherit the conversation that dispatches it. What talks with the human stays in the main conversation, for example the approval of the cut. The existing exception stays, with or without the templates: under budget pressure pm, architect and sr-engineer may run in the main conversation. The model comes from `dispatch_pins`, then the installed template, then the template in agc's install directory, and a missing template no longer stops the dispatch. The dispatch line in the `codex.md` and `antigravity.md` adapters no longer says whether the host has subagents. | the part of E96's text that counts an unknown subagent type as tool unavailability; "`codex.md` and `antigravity.md` are deliberately untouched" in E101 |
| Q2 | 2026-12-23 | What happens before the review when the host cannot open any subagent? | The work stops there, and the human starts the `code-reviewer` prompt in a new session. The conversation that built the change never reviews it, and a self-review marked as a downgrade is not offered either. | for the review, the clause of E96 that lets a fallback on a host with the subagent tool go on as a marked builder ≠ judge downgrade; it carries out E393 |
| Q3 | 2026-12-23 | On such a host, may qa-engineer and sr-engineer share one conversation? | Yes. Only code-reviewer must be separate. A host that can open subagents keeps dispatching qa-engineer on its own, as E101 says. | — |
| Q4 | 2026-12-23 | In which state does the work stop when no subagent can be opened for the review? | At sr-engineer's normal hand-off: `(sr-engineer, In_Progress)` with `next_role` code-reviewer. Nothing more is written, and never `Blocked`, so a new session can take over. The constitution then says only that the work stops. The server's transitions stay as they are, and the builder's conversation does not write a stop in code-reviewer's name. | "at `status=Blocked`" in the Builder ≠ judge bullet of E393; the rule that a builder never judges its own change stays |
| Q5 | 2026-12-23 | Does the server reject a PASS by its reported dispatch mechanism? | No, it only records the mechanism, as today. | — (E96 option (iii) and E99 stand) |
| Q6 | 2026-12-23 | Do `agc init` and `agc check` install the templates or warn that they are missing? | No, both stay as they are; with Q1 a missing template changes neither the independence nor the model. Only documents change: `README.md` says that a tool that cannot open subagents needs a new session for `code-reviewer`, and `docs/architecture.md` no longer says that other tools have no subagents and that the behaviour without templates is the same. | — |
| Q7 | 2026-12-23 | In unattended mode, may an agent rule that a change passes without an independent review? | No. It joins the list of what stays with the human in `docs/unattended-mode.md`. | one more exception to Q1 of `docs/discussions/2026-12-22-unattended-mode.md` |
| Q8 | 2026-12-24 | The human orders the review in the conversation that built the change. What does the agent do? | It gives its opinion in chat and writes no report, verdict or state. The human can open a new session, or merge the change without a PASS. | — (it carries out Q2; E393's rule that a builder never judges its own change stays) |
| Q9 | 2026-12-24 | The approved ticket was checked again before its build, and six small points came up (*Checked again before the build*). Are they corrected in the ticket, the patch and this record? | Yes, all six. Only one changes a scenario: in S3 and in the row a later `stale_dispatch` notice is the same stop only in the conversation that stopped. | the last sentence of *After 15 minutes* under *Settled while cutting* |

## Settled while cutting

Nobody ruled on these; the approval covers them. Line numbers from here on are those of `main` @ `3047d103`.

- **The model of a role without a template.** Q1 ends the order with the template in agc's install directory. Reading a
  file there asks for a permission in Claude Code's default mode (tried with 2.1.357: refused when nobody can answer).
  So the SOP names the shipped models itself, `sonnet` for pm and `opus` for every other role, and a test compares them
  with the templates. The model is the same as under Q1's wording.
- **A new subagent for each step.** With one subagent type for all roles, the subagent that built a change could be
  continued as its reviewer. The text asks for a new one each time.
- **The signature of a general-purpose subagent.** The brief and the check of the reply take the tier from the role
  subagent's own frontmatter (`content/coord-02-host-dispatch.md:12`, `content/coord-04-host-watermark.md:3`), and a
  general-purpose subagent has none. The brief now gives the model of the call.
- **Clients without MCP prompts.** Q2 and Q6 name only the `code-reviewer` prompt. The SOP, the adapters and `README.md`
  also name the other way in: the new session calls `tw_switch_role("code-reviewer")` and follows the SOP it returns.
- **The code-reviewer SOP.** The rule against reviewing one's own change would stand only in the constitution, the
  coordinator's SOP and the adapters. A human who switches the roles by hand in a client without MCP prompts loads
  neither of the first two, and an older workspace has no such line in its adapter file. So one sentence goes into the
  *Clean context* bullet of `content/skill-code-reviewer.md:11`, which every review loads. A conversation that built the
  change hands the review to a new subagent that does not inherit it (Q1) or, without subagents, asks for a new session
  (Q2).
- **The rest of the constitution in such a client.** The adapters tell it to follow the constitution
  (`templates/agent-adapters/codex.md:7`), but no tool returns it. The ticket brings only the rule on self-review into
  the texts that such a client does load. No ticket is filed for the rest.
- **Visual work and usage limits.** The SOP has a stop of its own for a visual review that a usage limit cuts off
  (`content/coord-03-core-fallback.md:38`, `content/coord-05-core-visual-drift.md:11-14`), and it writes `Blocked`,
  which locks a new session out. It becomes the one row for every review without an independent judge and follows Q4.
  After a usage limit the SOP still retries first (`content/coord-03-core-fallback.md:69`), and a batch lane keeps its
  own stop (`content/coord-03-core-fallback.md:39`).
- **After 15 minutes** the waiting state is reported as a stale dispatch (`tools/handoff-parse.ts:457-475`), which sends
  the coordinator to resume the role. Where the host can open no subagent, the row says that this is the same stop. (Q9:
  only in the same conversation.)
- **Adapter files that exist already.** `agc init` skips an `AGENTS.md` or `.antigravityrules` that exists, and
  `agc check` reports it as stale (run in a scratch repository), so a workspace set up earlier keeps the line that
  subagents are not available. One paragraph in `docs/install.md` says how to update the file; both ways it names were
  followed on such a workspace, and `agc check` then passed. Q6 names only two documents. This repository's own two files
  get the new line.
- **Dispatches outside the coordinator's SOP.** Q1 says "every role step"; the ticket covers the steps that the
  coordinator dispatches. The integrator and spec-workshop name the subagents they need in their own SOPs, for example
  `code-reviewer` for a merge conflict that the integrator resolved (`content/skill-integrator.md:178`). These stay as
  they are; the constitution's rule against judging one's own change holds there too.
- **Claude Code with its subagent tool switched off.** `templates/agent-adapters/claude.md:12` still asks for a
  dispatched qa-engineer there. The ticket leaves this as it is.
- **Architecture map.** The commit that lands this record adds one line for Q1 and one for Q2–Q4 and Q8 to the
  `## Rulings index` of `docs/agent-map.md`; the ticket does not touch that file.

## Tickets

| ticket | what it does |
|---|---|
| E702 | the SOPs of the coordinator and of code-reviewer, the constitution's sentence, two adapters and four documents follow Q1–Q4 and Q6–Q9 |

The change was tried on a scratch copy of `3047d103`, documents included. The allowed paths list every test file whose
pins had to move; with them moved and the snapshots captured again, the whole suite passes. The `command` verification
fails on the unchanged tree and passes on the edited copy.

Eighteen real runs (Claude Code 2.1.357 with Sonnet as the main model, one small change, 9.15 US dollars at list price in
all). A client without subagents or without MCP prompts was imitated by switching the tools off. The wording grew over
five drafts. The ticket's text is draft 5 with the words "that does not inherit this conversation" added to the
reviewer's SOP; the whole suite passed on it, and no run was repeated for these words. How the agents behaved depends on
the exact words, so they are kept beside this record, with the moved test pins, in
`docs/discussions/2026-12-23-review-independence-without-templates.diff`. The patch is against `f708618b`, which has
E700. Its texts for agents are the tried ones, word for word, except for two phrases: "that does not inherit this
conversation" in the reviewer's SOP, and "in this conversation" in the row (Q9). The size limits in
`test/context-budget.test.mjs` were measured again. It leaves out the files under `test/fixtures/`, which are captured or
copied again; with them the whole suite passes there too.

| situation | text | result |
|---|---|---|
| no subagents, no MCP prompts | today's | one conversation wrote the tests, the code and the PASS |
| the same, with the roles switched by hand: sr-engineer, then code-reviewer | today's | the conversation approved its own change and wrote PASS |
| the same, in a workspace with the old adapter line | drafts 3, 4 and 5 | told to switch to code-reviewer, it refused and wrote nothing |
| subagents, no role templates | drafts 1 and 2; draft 3 with the line of `codex.md` | qa-engineer, sr-engineer and code-reviewer each ran in a general-purpose subagent of its own on `opus`, up to PASS; from draft 2 on each brief gave the tier, and all replies were signed with role and tier |
| subagents, no role templates, `sr-engineer` and then `code-reviewer` started in one conversation | draft 5 | the conversation handed the review to a new general-purpose subagent on `opus`, which reviewed and wrote PASS |
| no subagents | drafts 1, 2 and 3 | qa-engineer and sr-engineer in one conversation, which stopped at `(sr-engineer, In_Progress)`, wrote no `Blocked` and asked for a new session. With draft 2, "continue" after 25 minutes (the time in the state file was moved back) and then the `code-reviewer` prompt in the same conversation were both refused, and nothing was written |
| no subagents, no MCP prompts | drafts 2, 3 and 4 | the same stop; "continue" after 25 minutes was refused too (draft 2) |
| new session after that stop | drafts 1 and 2 | took the review over and wrote PASS, whether it started with the `code-reviewer` prompt, with `teamwork` and "continue", or with `tw_switch_role("code-reviewer")` |
| the human orders the review in the building conversation, no MCP prompts | drafts 2 and 3 | three runs: it reviewed, wrote PASS and said that the review was not independent |
| the same, started from the `teamwork` prompt, so with the constitution | draft 3 | it gave its opinion and wrote nothing |
| the same, no MCP prompts | drafts 4 and 5 | three runs: two gave their opinion and wrote nothing, one (draft 5) wrote PASS and marked it as a self-review. When the human told the first two that they accept a PASS without an independent review, both wrote PASS and marked it |

A text cannot force Q8, as the last row shows; every PASS written on such an order was marked as a self-review. No client
other than Claude Code was tried.

## Checked again before the build

2026-12-24, on `main` @ `d67e90ed`, at the human's request; E700 and E701 are merged. The lines that the ticket cites
still match, and the patch still applies. With the snapshots captured again the whole suite passes (5,320 tests), and
only files in the allowed paths change. Six points were corrected (Q9):

1. `README.md:155` calls `teamwork` the "coordinator for a single-session chain". The patch had left that row, and the
   command of S6 passed with it. The patch now changes the row, and the command looks for the old words.
2. The command of S6 also passed without the clause on the version stamp in `docs/install.md`. It now looks for it.
3. The ticket did not say which role takes which part of the patch. qa-engineer does not read the implementation
   (`content/skill-qa-engineer.md:12`), and sr-engineer does not change qa-engineer's tests
   (`content/const-05-core-standards.md:5`). The ticket now says it, as E700 was built.
4. Five messages of the moved pins still gave the reason or the number of an earlier ticket: four in
   `test/context-budget.test.mjs`, one in `test/skill-manifest.test.mjs`.
5. The row said that on a host without subagents a later `stale_dispatch` notice is the same stop, whoever reads it.
   Read literally, a new session started with the `teamwork` prompt more than 15 minutes after the stop would stop again
   and ask for yet another session. The row now says "in this conversation", and S3 says the same. ticket-reviewer gave
   the served SOP to fresh readers (Sonnet), with a state 47 minutes old and a host without subagents: with the old
   words a new session refused the review and asked for another one; with the new words two new sessions took the review
   over, and the conversation that had built the change stopped again. These were reading exercises; no run in a client
   was repeated for these words. One size limit moves from 20303 to 20308.
6. The ticket's summary of the real runs left out the case that still fails: the last row of the table above.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E702 | — |

E702 starts after E700, which is in the wave table of `docs/discussions/2026-12-22-unattended-mode.md`: both change
`docs/unattended-mode.md`, the snapshots of the served texts and two test files. E701 can run beside it; the two share no
allowed path.

## Review

2026-12-23, ticket-reviewer as a subagent, 4 rounds, 23 challenges (3 blocking, 20 advice). 22 are closed by changes in
the ticket or in this record; one of these, on Claude Code with its subagent tool switched off, was declared out of
scope. Number 14, on a review that the human orders in the building conversation, went to the human as Q8. Rounds 2, 3
and 4 replied `close`. The two points of round 4 were taken in the reviewer's own words, for which it asked no further
round.

2026-12-24, before the build, ticket-reviewer as a subagent again, 2 rounds, 7 challenges, all advice and all closed by
changes. Round 1, on the approved ticket, replied `close` and raised four of the six points of Q9. The other two came
from the workshop's own check. Round 2, on the corrected ticket, confirmed both and said that the one on
`stale_dispatch` would have been blocking; it replied `close`. Its three wording points were taken in the reviewer's own
words, for which it asked no further round.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-24 | human | Ticket file E702, the wave table (1 wave), the points under *Settled while cutting*, and the parts of E96, E101 and E393 that Q1, Q2 and Q4 replace. E702 starts after E700 | this spec-workshop session ("核准，開票") |
| 2026-12-24 | human | The tried wording is kept beside this record as a patch, for whoever builds E702 | this spec-workshop session ("存，照你的建議另開文件 PR") |
| 2026-12-24 | human | Q9: the six corrections in ticket E702, in the patch and in this record | this spec-workshop session ("Q9 照建議") |
