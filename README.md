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

1. You talk the idea through with the `spec-workshop` role. It asks questions in small batches and records each
   answer as a ruling. A separate `ticket-reviewer` challenges the result. You approve the tickets once.
2. The `integrator` splits the approved tickets into lanes that can run at the same time and writes a fan-out
   manifest: which lane owns which files, and in which wave it runs.
3. The `conductor` opens a fresh integrator for each wave. Every lane gets its own git worktree and runs the
   build chain there: `pm` → `qa-engineer` (tests first) → `sr-engineer` (code) → `code-reviewer` (verdict).
4. The integrator checks each lane's report, merges the lanes into one pull request, and the next wave starts
   when it has merged.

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
                           integrator                     verifies reports, merges lanes
                              │                           into one pull request
                              ▼
                           conductor                      PR merged → wave n+1, or done
```

Outside a wave, you start the same chain from a single session: the `teamwork` prompt is a coordinator that
dispatches each role in turn (`architect` joins when a feature needs it). A tool that cannot open subagents stops
before the review: open a new session in the same directory and start the `code-reviewer` prompt there or, if the
tool has no MCP prompts, ask it to call `tw_switch_role("code-reviewer")` and follow what it returns.

## Five things that make it work

**(a) You decide at two points; anything unusual stops and waits for you.** Routine decisions happen only at the
rulings and the one approval. An exception stops the work and goes to the human: a round cap or token-budget cap
reached, an item marked as needing a human ruling, a fan-out manifest that no approved wave table covers, or opening an insertion lane in
the middle of a wave and classifying whether it blocks that wave's pull request.

**(b) Whoever builds a change never judges it.** `qa-engineer` writes the tests for every ticket scenario before
any code exists. `sr-engineer` builds to those tests and may not edit them. Only `code-reviewer` can write PASS,
and it reviews both the tests and the code.

**(c) The server rejects state writes that break the rules.** A role that tries to skip a step, approve its own
work, or claim PASS without evidence gets an error back instead of a saved state. A file lock and a freshness
check also stop two editors or sessions from overwriting each other's state.

**(d) Lanes run in parallel.** Each lane works in its own git worktree on files no other lane owns, so lanes do
not collide; the integrator merges them on one integration branch and opens a single pull request.

**(e) Each role can run on its own model.** Every role declares a recommended model tier, the Claude Code
subagent templates pin one per role, and a feature can pin a tier per role in its state. Reasoning-heavy roles
get a strong model, mechanical ones a cheaper one.

## How the server enforces it

The rules reach the agents in three ways, from soft to hard.

| layer | what it is | what it does |
|---|---|---|
| Prompts | 11 MCP prompts, one per role (`teamwork`, `teamwork-lite`, `pm`, `qa-engineer`, `code-reviewer`, …) | load the constitution, the role's procedure and the live project state into the agent's context |
| Tools | 13 `tw_*` tools (`tw_get_state`, `tw_update_state`, `tw_complete_task`, …) | the only sanctioned way to change the handoff state and the task list; every argument is schema-checked |
| Gates | a pre-flight read, a cross-process file lock, a freshness check, then a 15-step gate pipeline | refuse a write that breaks the role-transition table, a round cap, the test-first order or the evidence rules |

An agent must call `tw_get_state` before any write. Every `tw_update_state` then runs the 15-step pipeline
(`UPDATE_STATE_GATE_PIPELINE` in `tools/handoff-orchestrator.ts`) before anything touches disk. A rejected write
returns a machine-readable error code and a hint, so the agent can correct itself or escalate. Accepted writes
are published atomically (temp file, then rename). `tw_detect_drift` compares the handoff with the task list and
reports any mismatch at the start of the next session.

The full pipeline, state machine and gate list: [docs/architecture.md](docs/architecture.md).

## Where each part runs

| part | runs in |
|---|---|
| Role prompts, `tw_*` tools and the server's gates | any MCP client |
| Lanes run by hand (the integrator renders one prompt per lane for you to paste) | any MCP client that can work in a git worktree |
| Automated waves (the conductor and the lane windows it opens) | Claude Code inside iTerm2, on macOS only |
| Shared state across machines | HTTP mode with SQLite storage ([docs/http-mode.md](docs/http-mode.md)) |

## Install

Register the server in Claude Code:

```bash
claude mcp add -s user agent-governance-mcp -- npx -y github:Paul-hengChen/agent-governance-mcp#v6.0.1
```

Then mark your project as managed. `agc init` creates `.current/` and `tasks.md`; by default it keeps them out of
git (`--artifacts=repo` tracks them instead):

```bash
npx -y -p github:Paul-hengChen/agent-governance-mcp#v6.0.1 agc init
```

`claude mcp list` should now show the server as connected. The first `npx` download takes up to a minute.

To start, invoke a prompt in that project:

- `teamwork` — the full coordinator: it routes your request through the role chain.
- `teamwork-lite` — solo mode for one-file edits, doc tweaks and questions; it writes no state.
- `spec-workshop`, then `integrator` or `conductor` — the idea-to-merge flow above.

In Claude Code the prompts appear as `/mcp__agent-governance-mcp__<name>`. Rules load only when you invoke a
prompt. Before that, the server sends a session in a workspace with `.current/` only a short introduction: what
agc is and which prompt fits which stage. In any other project it sends nothing. You can replace the introduction
or switch it off: [docs/config.md](docs/config.md#override-files-in-current).

- Other clients (Cursor, Windsurf, Cline, Continue, Zed, Claude Desktop, Gemini, Anti-Gravity): same `npx`
  command, different config file — see [docs/install.md](docs/install.md).
- Optional token-budget hook (Claude Code): setup in [docs/install.md](docs/install.md).
  It records each subagent's token usage so the coordinator can stop at a per-feature budget.
- Per-role model pinning in Claude Code: copy `templates/claude-code-agents/*.md` into `~/.claude/agents/`.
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

Each role's procedure is a Markdown file under `content/`.

## Limits

- **The rules are put into context, not forced on the model.** The gates stop bad state writes; they do not
  stop bad reasoning.
- **A direct file edit is caught late.** An agent that edits the state files without the tools is caught by the
  drift check in the next session, not when it writes.
- **`agent_id` is self-declared.** The server rejects unknown or misspelled role names but cannot tell which
  role is really writing.
- **Stdio mode has only a local-filesystem lock.** It does not sync across machines; use HTTP mode for that.
- **Automated waves need macOS and iTerm2.** Elsewhere you run lanes by hand.
- **A human approval is attested, not verified.** The context that saw you approve records it; the server cannot
  check that you did.

## Links

- [docs/install.md](docs/install.md) — every client, workspace setup, lanes, upgrades
- [docs/architecture.md](docs/architecture.md) — the gate pipeline and state machine
- [docs/ticket-format.md](docs/ticket-format.md) — the ticket file format
- [docs/config.md](docs/config.md) — workspace configuration
- [CHANGELOG.md](CHANGELOG.md) — what changed in each version
- [CONTRIBUTING.md](CONTRIBUTING.md) — working on this server

License: ISC
