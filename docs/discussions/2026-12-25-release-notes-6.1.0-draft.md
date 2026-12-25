# Draft of the change log entry for 6.1.0

For the release gate (`docs/discussions/2026-12-25-doc-check-and-readme-highlights.md`, R9). Check it against what was merged, move everything below
the line under `## [Unreleased]` in `CHANGELOG.md`, add the sentence on the gate spec to its first paragraph, and delete this file.

---

MINOR release. It ships 43 backlog tickets landed on `main` since v6.0.1. Semver: MINOR, because it
adds unattended mode, which stays off until you turn it on, with its config key, its conductor
commands and a subagent template, and it removes no tool, prompt, role, parameter or gate. No
handoff or other schema version changes, so nothing is migrated. Some behaviour changes without any
setting: agents write no comments in code, the conversation that built a change never reviews it,
and every role prompt brings the constitution. Read *Upgrading* at the end of this entry.

### Added — a fan-out can go on while you are away (E694, E697, E699, E700)

- Unattended mode is off until you set `unattendedAfterMinutes`, a whole number of minutes, in
  `.current/.config.json` (`docs/config.md`). When the integrator asks you something and you do not
  answer within that time, a `spec-workshop` subagent rules on the question and a `ticket-reviewer`
  subagent has to accept the ruling; then the run goes on. The mode needs a conductor, `prAutoMerge`
  set to `true`, and `waveDoneAt` at its default, `merged`. The rules are in
  `docs/unattended-mode.md`.
- You have the last word on each ruling. It is a row of the manifest's Decisions table with the
  decider `代理`, and says what it rests on and how to undo it. The conductor shows you the
  rulings you have not answered yet and what else waits for you, and takes your reply in its window
  (`scripts/conductor.mjs`, commands `list` and `answer`); the integrator then carries it out
  (command `take-answers`). After ten rulings without an answer from you, the next question waits
  for you (command `cap`).
- Some things always wait for you, among them a release, a check that only a person can make, a lane
  whose `approval` cell is `human`, a new manifest and a lease override.
- In this mode a lane whose only open checks need a person can be merged with its wave. Its ticket
  stays at `stopped — awaiting manual verification` until those checks have passed.
- `tw_switch_role` accepts the role `spec-workshop`, and
  `templates/claude-code-agents/spec-workshop.md` is a new subagent template.

### Added — from an idea to a started run (E704, E705, E707, E708, E709)

- The server introduces itself. A client that connects over stdio in a workspace with `.current/`
  gets a short text: what agc is, which prompt fits which stage, and where the documents are. It
  holds no rules. The text is `content/server-introduction.md`; a file of the same name in
  `.current/` replaces it, and an empty one switches it off (`docs/config.md`, E708).
- The agc block that `agc init` writes into `CLAUDE.md` names the prompt for planning a change, for
  running approved tickets and for a small edit (E707).
- `node scripts/conductor.mjs precheck --record <record>` prints one line for each condition that a
  run does not meet yet, and starts nothing (E704).
- Before spec-workshop asks for your approval, it checks that the roles of the chain are allowed and
  able to carry out every ticket; ticket-reviewer checks the same. Once you have approved the wave
  table, spec-workshop runs the check above and gives you the command and the messages that start
  the run (E705).
- A ticket cut in spec-workshop's short form gets a wave table too, so your one approval is enough
  to run it. Approved tickets of several records can share one wave table (E709).

### Added — a ticket may name one merge (E706)

- The work of a ticket may be a merge, for example an update from an upstream project. Its Context
  then holds the line `Merge: <full commit id> — <what it is>`; sr-engineer runs that one merge in
  the ticket's lane and resolves its conflicts, and the review reads what was resolved by hand.
  Every other merge stays with the integrator. See *A ticket that merges* in
  `docs/ticket-format.md`; it needs git 2.38 or later.

### Added — a lane gets your own texts and your exemptions (E711)

- When git ignores `.current/`, `agc feature start` now copies your override files and the list of
  build-gate exemptions into the new lane, beside the workspace config, and names every copied file.
  Before, a lane read the texts that agc ships and knew no exemption, without a warning. The copy is
  a snapshot: a later change in the primary checkout does not reach a running lane
  (`docs/config.md`, *Override files in `.current/`*).

### Changed — the constitution comes with every role prompt (E703)

- Each time you start a role prompt, it brings every part of the constitution that its mode uses.
  Before, the server left the constitution out when it had already sent it from the same process or
  when the SessionStart hook had just run. A conversation after `/clear`, or one that went from
  `teamwork-lite` to `teamwork`, could therefore work without some or all of the rules.
- `tw_switch_role` returns the constitution as well, in the new field `constitution` beside `sop`.
  This makes its result about 34,000 characters longer.

### Changed — no conversation reviews its own change (E702)

- A role step runs in a new subagent even when the role's template is not installed: a
  general-purpose subagent loads the role. Before, the coordinator switched roles in its own
  conversation.
- The conversation that built a change does not review it, not even when you ask for it. In a tool
  that cannot open subagents, the work stops before the review and you are asked to open a new
  session in the same directory, with the `code-reviewer` prompt or
  `tw_switch_role("code-reviewer")`.

### Changed — code carries no comments (E643, E644, E645)

- The Constitution (§6) allows only three kinds of comment in code: directives that a tool reads,
  license headers that the law requires, and doc comments of an API published to outside users. A
  reason that the code cannot show becomes a test or goes into the commit message. code-reviewer
  sends every other added comment back.
- `agc check` prints one `added comment` warning for each comment line that a change adds, doc
  comments included, instead of the `long-block` and `high-ratio` warnings. It is still advice and
  does not change the exit code (`docs/install.md`).

### Changed — lane launcher, conductor and integrator (E695, E698, E700, E701)

- A stopped ticket, or a lane that waits for your approval, holds back only the lanes that depend on
  it; before, every later wave waited. When nothing more can start, `conductor.mjs wave-done` prints
  `no wave can open` with each waiting lane and the reason, instead of reporting the run as done
  (E695).
- Every window that the launcher or the conductor opens refuses a command for which Claude Code
  would show a Yes / No box, and tells the agent why; before, the window waited for you. This needs
  Claude Code 2.1.319 or later, and no key switches it off (E701).
- The launcher reads the manifest again before it starts a waiting lane or carries out a request, so
  a ruling written while it runs counts. It starts a lane only from a commit that has the current
  ticket files and the lane's current row of the manifest; otherwise it prints `not started` and the
  reason (E698).
- Each ruling row resumes its ticket once, so a ticket that stops again needs a new row. The new
  option `--source <出處>` of `--resume-ruled` picks the row when a ticket has several; without it
  the last one counts (E698).
- With `waveDoneAt` at `merged`, a finished lane whose branch is gone counts as merged only once its
  work has reached the branch that the dependent lane starts from (E698).
- Your ruling on a stopped ticket may now change its allowed paths, its scenarios and how they are
  checked. Under a conductor the integrator asks you in plain text, never with a menu (E700).

### Changed — token brake and ticket checks (E631, E637, E696)

- The token brake (`tokenBudgetPerFeature`) runs only with the opt-in usage hook, and the guides now
  say so. Without the hook the coordinator was told to add up transcripts in the workspace, but
  Claude Code does not write them there, so that way out is gone (`docs/arming.md`, E631).
- A ticket's scenario states what the change does, and never asks that text outside the change stays
  as it was (`docs/ticket-format.md`, E637).
- `scripts/check-scenario-tests.mjs` also checks the tests named by tickets at
  `stopped — awaiting manual verification` (E696).

### Fixed

- The install commands work with npm 12 and later, which refuse a package from GitHub without
  `--allow-git=root`. They also carry `--omit=optional`, which leaves out 250 MB or more that only
  HTTP mode needs. The guides say that the first download can take longer than the 30 seconds that
  Claude Code waits, what HTTP mode needs with npm 12, and that one HTTP server process serves one
  client session (`README.md`, `docs/install.md`, `docs/http-mode.md`, E716, E717).
- Texts that told an agent the wrong thing now say what the server does (E713, E714). The ones that
  cost most: a PASS in file mode needs `qa_suite_result` beside `qa_review`, and a report written by
  hand does not count; the constitution and two hints say how a task id is written in the name of a
  report (the report of T-01a is named review_T-01_A.md); the pm and architect procedures show their
  state write with `agent_id`; `sr-engineer` is described as the role that builds; the hint for a
  missing scenario record names the field `ac_execution_log`; and when HTTP mode lacks a package,
  the error says how to repair an install made by `npx`.
- `sharp` is 0.35.6 or newer in a checkout of this repository, because older versions bundle a
  libheif with high-severity advisories (`docs/dependency-advisories.md`). With npm 12 a checkout
  gets the binary of `better-sqlite3` again, because `package.json` allows its install script
  (E710).
- The configuration, process and architecture guides were checked against the code line by line
  (E712, E715, E717). New in `docs/config.md`: a section on the list of build-gate exemptions and
  the conditions a conductor run needs before it starts.
- A ticket whose stop reason holds a colon, such as `status: stopped — needs a path: src/x.ts`, is
  read as written. Before, its whole field block was refused as invalid YAML (E698).

### Removed

- `multi-agent-scripts/` and `pnpm-lock.yaml`, which nothing used (E712).
- Code that nothing called: the migrations from lane folders back to the flat layout of `.current/`
  (`docs/schema-versions.md`, E635) and two exports that only tests used (E636).

### Internal

- The repository has a `LICENSE` file; the licence is ISC, as before (E716).
- This repository's own source and test files hold no comments any more and a check keeps it that
  way; outdated tests and small documentation leftovers are gone (E632, E633, E634, E638–E642,
  E646, E647, E691, E693). Its release script stops while a ticket waits for a person's check (E696).

### Upgrading

- Run `agc init` again in each project: it refreshes the agc block in `CLAUDE.md`. It never changes
  an existing `AGENTS.md` or `.antigravityrules`, and their line on subagents is new. If you did not
  edit the file, delete it and run `agc init` again; otherwise copy the line from
  `templates/agent-adapters/codex.md` or `templates/agent-adapters/antigravity.md` and set the
  version in the first line (`docs/install.md`, *Upgrade / pin a version*).
- If you set `tokenBudgetPerFeature` without the usage hook, register the hook (`docs/install.md`,
  *SubagentStop usage hook*). Without it the budget has no effect.
- If you use the lane launcher or the conductor, update Claude Code to 2.1.319 or later. A window
  that you open yourself, the first conductor included, does not get the new setting;
  `docs/config.md` has the command that starts it the same way.
- With npm 12 or later, register the server again with the new command (`docs/install.md`,
  *Upgrade / pin a version*). HTTP mode has a command of its own (`docs/http-mode.md`); if you used
  the stdio command with the same tag before, run `npx clear-npx-cache` first, because an install
  made with `--omit=optional` does not hold the database package.
- If your tool cannot open subagents, plan a second session for each review.
- If you keep changed copies of agc's texts in `.current/`, compare them with this version, because
  a copy keeps the old rules. Changed are the constitution fragments const-05 to const-08, const-10,
  const-13 and const-15, the coordinator parts coord-02 to coord-06, and the guides for the
  integrator, the conductor, spec-workshop and ticket-reviewer. To keep your own rule on comments,
  put a changed copy of `content/const-15-core-tail.md` in `.current/`.
- If your CI runs `scripts/check-scenario-tests.mjs`, it can now fail on a ticket that waits for a
  person's check.
- To use unattended mode, copy the templates `spec-workshop` and `ticket-reviewer` from
  `templates/claude-code-agents/` to the folder where Claude Code looks for subagents, and set the
  keys as `docs/config.md` says.
- The SessionStart hook no longer writes a marker file in `.current/`. You can delete the old one,
  .agc-hook-marker.json.
