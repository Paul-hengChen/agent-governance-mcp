# Agent Governance MCP

**Agent Governance MCP turns AI coding agents into a development team with fixed roles, written rules and a
server that refuses rule-breaking state changes.** It is a Model Context Protocol (MCP) server: any MCP client
(Claude Code, Cursor, Windsurf, Cline, Continue, Zed and others) loads the same rules and reads and writes the
same project state through it.

**The problem it solves.** Left alone, an agent plans, codes, tests and approves its own work in one context.
It marks work done without proof, loops on the same failure, forgets what another session decided, and asks the
human about everything or about nothing. This server splits that work across roles, keeps the shared state in
one place, and checks every state change against the rules before it is written.

**How one feature goes from an idea to a merged pull request:**

1. You bring an idea, a spec, a design or an issue number to the `spec-workshop` role. It asks questions in small
   batches and records each answer as a ruling. A separate `ticket-reviewer` attacks the tickets. You approve them
   once.
2. The `integrator` splits the approved tickets into lanes that can run at the same time and writes a fan-out
   manifest: which lane owns which files, and in which wave it runs.
3. The `conductor` opens a fresh integrator for each wave. Every lane gets its own git worktree and runs the
   build chain there: `pm` → `qa-engineer` (tests first) → `sr-engineer` (code) → `code-reviewer` (verdict).
4. The integrator checks each lane's branch, merges the lanes and opens a pull request. You merge it, or let it
   merge by itself once its required checks are green. Then the next wave starts.

Small solo edits skip all of this: the `teamwork-lite` prompt does a one-file change directly, with no chain.

Install is further down: [Install](#install).

---

## From idea to merge

```
 HUMAN                     ROLE                           WHAT HAPPENS
 ─────                     ────                           ────────────
 answers questions ──────▶ spec-workshop                  rulings recorded one by one
                           ticket-reviewer                challenges tickets and rulings
 approves once ──────────▶ spec-workshop                  ticket files + wave table committed
                              │
                              ▼
                           integrator                     fan-out manifest: lanes, owned
 (goes to the human only                                  files, waves; no file overlap
  when no approved wave       │
  table covers it)            ▼
                           conductor                      opens a fresh integrator for wave n
                              │
            ┌─────────────────┴─────────────────┐
            ▼                 ▼                 ▼         one git worktree per lane
         lane A            lane B            lane C
      pm                pm                pm              cuts the ticket into tasks
      qa-engineer       qa-engineer       qa-engineer     writes the tests first
      sr-engineer       sr-engineer       sr-engineer     builds to the tests
      code-reviewer     code-reviewer     code-reviewer   judges, writes PASS
            │                 │                 │
            └─────────────────┬─────────────────┘
                              ▼
                           integrator                     checks branches, merges lanes
                              │                           into one pull request
                              ▼
                           conductor                      PR merged → wave n+1, or done
```

Outside a wave, you start the same chain from a single session: the `teamwork` prompt is a coordinator that
dispatches each role in turn (`architect` joins when a feature needs it). A tool that cannot open subagents stops
before the review: open a new session in the same directory and start the `code-reviewer` prompt there or, if the
tool has no MCP prompts, ask it to call `tw_switch_role("code-reviewer")` and follow what it returns.

## Built with itself

This repository's own tickets go through this process. One example is the night of 24 December 2026: five approved
tickets reached `main` in four pull requests
([#487](https://github.com/Paul-hengChen/agent-governance-mcp/pull/487) to
[#490](https://github.com/Paul-hengChen/agent-governance-mcp/pull/490)). From the merge of the plan to the last
merge it took 4 hours and 25 minutes, with no further question to a person. `code-reviewer` sent two of the five
back before it passed them.

You can follow one of those two from end to end: [the
rulings](docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md), [the
ticket](docs/tickets/E706.md), [the review that sent it
back](https://github.com/Paul-hengChen/agent-governance-mcp/commit/a6aa6186) and [its pull
request](https://github.com/Paul-hengChen/agent-governance-mcp/pull/490).

## What makes it work

### Before any code is written

**You decide at two points.** They are the rulings and the one approval; routine work goes on without you. What is
not routine stops and comes to you: a cap on rounds or tokens is reached, an item is marked as needing a human
ruling, no approved wave table covers a new plan, or a lane is added to a running wave.

**Tickets are attacked before you approve them.** In a context of its own, `ticket-reviewer` opens every source the
tickets cite, runs every command again and looks for whatever would stop a lane halfway. A challenge closes only
with a fix, with evidence it can check itself, or with your ruling.

### While a ticket is built

**Tests are seen failing before the code exists.** `qa-engineer` writes a test for every ticket scenario that a test
can check, runs the new tests before the build and lists the ones that fail and why. Without that list, or a
written record that no new test is needed, the server refuses the builder's first write, and a PASS must account
for every test on the list.

**The reviewer starts clean.** `code-reviewer` works in a context of its own: it reads the ticket's scenarios, the
spec, the tests and the diff, never the builder's notes, and sends the work back when a test would pass on a wrong
result. A conversation that built a change is told not to judge it, even if you ask; with no independent reviewer
at hand, the work waits.

**A PASS must show a run for every scenario.** The reviewer lists what was run and what came out for each scenario
that a test or a command verifies. Leave one out, and the server refuses the PASS and names the scenario. The server
runs nothing itself, so there is [a script for your CI that checks the claim](docs/ticket-format.md#named-tests-checked-in-ci):
when a named test of a finished ticket is missing, skipped or failed, the build turns red.

**The server refuses state writes that break the rules.** The state is a handoff file and a task list in your
project. A role that skips a step, approves its own work or claims PASS without evidence gets an error that says
what is missing. Two of them, shortened:

```
⛔ REPRO_MANIFEST_MISSING: … Hand-off qa-engineer → sr-engineer needs the red-test manifest … Write one of them, then hand off again.
⛔ AC_EXECUTION_LOG_MISSING: … must hold a passing entry for every scenario verified by a test or a command. No entry for scenario(s): S2.
```

A file lock and a freshness check stop two sessions from overwriting each other's state.

### When several tickets run at once

**Nobody merges on a lane's word.** Each lane works in its own git worktree, on files no other lane of its wave
owns. The integrator checks the branch, not the report: a script names every file a lane changed outside its own,
and the tests must be green on exactly that commit. A merge conflict that needed a judgement gets its own review
before the pull request opens.

**You decide who merges.** No role pushes to a protected main branch; a wave ends in a pull request, on GitHub or
Azure DevOps. With `agc init --pr-auto-merge=true` it merges once its required checks are green; with `false` it
waits for you. Set neither, and the integrator asks.

**A crash or a usage limit costs a step, not the wave.** State, tickets and decisions live in files, not in a chat.
The next session first compares what the last one claimed with the files and commits, counts whatever it cannot
confirm as not done, and goes on from there.

**It can go on while you are away.** In automated waves with auto-merge on, set `unattendedAfterMinutes`. A question
you have not answered in that time goes to one agent that rules and to a second that reviews the ruling. Each ruling
is recorded with its facts and how to undo it, for you to confirm or overturn. A release, a new plan, a change
without an independent review and a check only a person can do still wait for you:
[docs/unattended-mode.md](docs/unattended-mode.md).

### In your project

**Your team's craft goes on top.** Point `roleGuides` in `.current/.config.json` at your own `SKILL.md` for `pm`,
`architect`, `qa-engineer`, `sr-engineer` or `code-reviewer`. The role gets your guide after agc's procedure; where
the two disagree, agc's wins. How to set it:
[docs/config.md](docs/config.md#roleguides--your-own-role-guide-on-top-of-agcs-core-sop-optional).

**Each role can run on its own model.** Every role declares a recommended model tier, the Claude Code subagent
templates pin one per role, and a feature can pin a tier per role in its state.

**Try it without leaving a trace.** `agc init --knowledge=local` keeps every file agc writes out of git. `agc eject`
prints what it would take out of the project again and, with `--yes`, does it.
The exclude rules that `--knowledge=local` adds stay in `.git/info/exclude` until you delete them by hand.

## How the server enforces it

The rules reach the agents in three ways, from soft to hard.

| layer | what it is | what it does |
|---|---|---|
| Prompts | 11 MCP prompts, one per role (`teamwork`, `teamwork-lite`, `pm`, `qa-engineer`, `code-reviewer`, …) | load the constitution, the role's procedure and the live project state into the agent's context |
| Tools | 13 `tw_*` tools (`tw_get_state`, `tw_update_state`, `tw_complete_task`, …) | the only sanctioned way to change the handoff state and the task list; every argument is schema-checked |
| Gates | a pre-flight read, a 15-step gate pipeline, then a write under a cross-process file lock with a freshness check | refuse a write that breaks the role-transition table, a round cap, the test-first order or the evidence rules |

An agent must call `tw_get_state` before any write. A refused write returns an error code and a hint, so the agent
can correct itself or escalate. `tw_detect_drift` compares the handoff with the task list and reports any mismatch
at the start of the next session.

The full pipeline, state machine and gate list: [docs/architecture.md](docs/architecture.md).

## Where each part runs

| part | runs in |
|---|---|
| Role prompts, `tw_*` tools and the server's gates | any MCP client; over HTTP only part of the gates ([docs/http-mode.md](docs/http-mode.md#notes)) |
| Lanes run by hand (the integrator renders one prompt per lane for you to paste) | any MCP client that can work in a git worktree |
| Automated waves (the conductor and the lane windows it opens) | Claude Code on a Mac with iTerm2, or on a Mac or Linux with tmux ([the windows](docs/config.md#the-windows--iterm2-or-tmux) open there), after you set `"cutApprovalAutoTier": { "manifest": true }` in `.current/.config.json` ([docs/config.md](docs/config.md#cutapprovalautotier--cut-approval-auto-tier-threshold-opt-in)) |
| Shared state across machines | HTTP mode with SQLite storage, one server process per client ([docs/http-mode.md](docs/http-mode.md)) |

## Install

Register the server in Claude Code:

```bash
claude mcp add -s user agent-governance-mcp -- npx -y --allow-git=root --omit=optional github:Paul-hengChen/agent-governance-mcp#v6.4.0
```

Then mark your project as managed. Run this in the project:

```bash
npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.4.0 agc init
```

npm 12 and later refuse packages from GitHub without `--allow-git=root`. `--omit=optional` leaves out two packages
that only [HTTP mode](docs/http-mode.md) needs, which saves 250 MB or more.

`agc init` creates `.current/` and `tasks.md`, which stay out of git by default (`--artifacts=repo` tracks them
instead). It also adds an agc block to `CLAUDE.md`, or to `CLAUDE.local.md` when your team already tracks
`CLAUDE.md`, and creates `AGENTS.md` and `.antigravityrules` when they do not exist.

The first download takes about a minute, sometimes longer, and Claude Code waits only 30 seconds for a server. So let
`agc init` finish before you start Claude Code. `claude mcp list` should then show the server as connected (`Not
checked` means that you have not opened this folder in Claude Code yet).

To start, invoke a prompt in that project and send your request as the next message, not on the prompt's own line.
For a first look at the whole chain, take one small change and use `teamwork`.

- `teamwork` — the full coordinator: it routes your request through the role chain.
- `teamwork-lite` — solo mode for one-file edits, doc tweaks and questions; it writes no state.
- `spec-workshop`, then `conductor` (Claude Code on a Mac with iTerm2, or on a Mac or Linux with tmux) or
  `integrator` (anywhere else) — the idea-to-merge flow above.

In Claude Code the prompts appear as `/mcp__agent-governance-mcp__<name>`. Rules load only when you invoke a
prompt. Before that, the server sends a session in a workspace with `.current/` only a short introduction: what
agc is and which prompt fits which stage. In any other project it sends nothing. You can replace the introduction
or switch it off: [docs/config.md](docs/config.md#override-files-in-current).

- Other clients (Cursor, Windsurf, Cline, Continue, Zed, Claude Desktop, Gemini, Anti-Gravity): same `npx`
  command, different config file — see [docs/install.md](docs/install.md).
- The `agc` command: `npx` does not put it on your PATH. For `agc <command>`, run the second line above with that
  command in place of `agc init`.
- Optional token-budget hook (Claude Code): setup in [docs/install.md](docs/install.md).
  It records each subagent's token usage so the coordinator can stop at a per-feature budget.
- Per-role model pinning in Claude Code (optional): copy the files in
  [templates/claude-code-agents/](templates/claude-code-agents/) of this repository into `~/.claude/agents/`.
- Workspace options (task format, lanes, opt-in features): [docs/config.md](docs/config.md).

## Roles

| role | job |
|---|---|
| `spec-workshop` | turns an idea into rulings, ticket files and a wave table you approve once |
| `ticket-reviewer` | challenges those tickets before you approve; never approves |
| `integrator` | plans lanes and waves, answers lanes' questions, verifies and merges their work |
| `conductor` | runs the waves of an approved manifest, one fresh integrator per wave |
| `teamwork` | coordinator for a chain you start from one session |
| `teamwork-lite` | direct one-file work, no chain |
| `pm` | writes the spec and cuts a ticket into tasks |
| `architect` | optional: architecture |
| `qa-engineer` | writes the scenario tests before the build |
| `sr-engineer` | builds to those tests |
| `code-reviewer` | the judge: reviews tests and code, writes PASS or FAIL |

Each role's procedure is plain Markdown under `content/`.

## Limits

- **The rules are put into context, not forced on the model.** The gates stop bad state writes; they do not
  stop bad reasoning.
- **The evidence is what the reviewer reports.** The server checks that it is complete and fits the verdict; it
  runs no test.
- **A direct file edit is caught late.** An agent that edits the state files without the tools is caught by the
  drift check in the next session, not when it writes.
- **`agent_id` is self-declared.** The server rejects unknown or misspelled role names but cannot tell which
  role is really writing.
- **A human approval is attested, not verified.** The context that saw you approve records it; the server cannot
  check that you did.
- **Stdio mode has only a local-filesystem lock.** It does not sync across machines; use HTTP mode for that.
- **HTTP mode checks less and serves one client per process.** Role order, round caps and "only `code-reviewer`
  writes PASS" hold there too. The recorded approval, the list of failing tests and the run per scenario are
  checked only in the default file mode.
- **Automated waves need iTerm2 on a Mac, or tmux on a Mac or on Linux.** Elsewhere you run lanes by hand. On Linux
  the tmux windows were tested with a stand-in program only: no real run has been made there yet.
- **Automated waves run without permission prompts.** The windows they open run commands without asking you and
  refuse any command that would still need a Yes or No.
- **Part of the lane tooling is in Traditional Chinese.** That is the case for the lane rules in
  [docs/lane-protocol.md](docs/lane-protocol.md), the prompt each lane starts with and the table headings of a
  fan-out manifest.

## Links

- [docs/install.md](docs/install.md) — every client, workspace setup, lanes, upgrades
- [docs/architecture.md](docs/architecture.md) — the gate pipeline and state machine
- [docs/ticket-format.md](docs/ticket-format.md) — the ticket file format
- [docs/config.md](docs/config.md) — workspace configuration
- [docs/bridge-contract.md](docs/bridge-contract.md) — the contract with a program outside agc that follows a run
- [CHANGELOG.md](CHANGELOG.md) — what changed in each version
- [CONTRIBUTING.md](CONTRIBUTING.md) — working on this server

License: [ISC](LICENSE)
