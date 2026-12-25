# Documentation check before the next release, and the highlights the README does not show

Spec-workshop run, 2026-12-25, against commit 137b31b7. Source: the human's request in this session to check every
document of the project before the next release for stale, wrong or missing content, to find processes worth sharing
and strengths of the project that the README does not show, and to add them.

Survey: nine read-only subagents, split by file group (README and install guides; configuration guides; architecture
documents; process and format documents; contributor documents, skills and registry descriptions; constitution and
coordinator texts; role SOPs; CHANGELOG and release preconditions; README highlights).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-25 | Q1 — Cut the findings into tickets and let the conductor run them before the release, not direct edits from this session? | Yes: tickets on the normal lane chain, merged before the release. | — |
| R2 | 2026-12-25 | Q2 — Raise the `sharp` override from `^0.35.5` to `^0.35.6` before the release? `sharp` 0.35.5 bundles libheif 1.23.5, which high-severity advisories of 2026-10-05 and 2026-10-26 cover, so the re-review trigger at `docs/dependency-advisories.md:153-155` has fired; 0.35.6 bundles libheif 1.23.7. | Yes: upgrade, and record the advisories. | — |
| R3 | 2026-12-25 | Q3 — Put these ten highlights in the README and keep the flow diagram? (1) the reviewer starts clean; (2) tests are seen failing before the code exists; (3) it can go on while you are away; (4) a PASS must show a run for every scenario; (5) a crash or a usage limit costs a step, not the wave; (6) tickets are attacked before you approve them; (7) nobody merges on a lane's word; (8) you decide who merges; (9) your team's craft on top (`roleGuides`); (10) try it without leaving a trace (`--knowledge=local`, `agc eject`). For (3) the README states what the mode does and claims no results, because it has had one real run, in a separate test repository. | Yes: all ten; the flow diagram stays (R6 of `docs/discussions/2026-12-07-readme-v5.1.0.md`). | R7 and R20 of `docs/discussions/2026-12-07-readme-v5.1.0.md` (only "five points"; the other README rulings stand) |
| R4 | 2026-12-25 | Q4 — Add a `LICENSE` file with the ISC text and the line "Copyright (c) 2026 Paul-hengChen"? `README.md:191` and `package.json:37` name ISC, but the repository has no licence file and GitHub shows none. | Yes. | — |
| R5 | 2026-12-25 | Q5 — Add a paragraph to the README that shows the project built with itself: the night of 24 December 2026, five approved tickets in four pull requests (#487–#490), 4 h 25 min from the merge of the plan to the last merge, no further question to a person, two tickets sent back by the reviewer; with links to the rulings, one ticket, the review that sent it back and its pull request? | Yes: only this one dated example, no running totals, because totals go stale. | — |
| R6 | 2026-12-25 | Q6 — Delete `multi-agent-scripts/` (five files) and `pnpm-lock.yaml`? The first tells readers to run a `handoff.sh` that does not exist; CI and Docker install with `npm ci`, and nothing reads the second. | Yes: delete both, and take the folder out of the release script (`.claude/skills/agc-release-engineer/scripts/release.mjs:40`) and the two tests that name it. | the note at `docs/tickets/E612.md:86` that keeps `multi-agent-scripts/*` as history |
| R7 | 2026-12-25 | Q7 — Let `agc feature start` also copy the override files of `.current/` and `.current/exemptions.json` into the new lane? With the default `artifacts: local` git ignores `.current/`, and start copies only `.config.json` (`bin/agc-init.mjs:1602-1617`), so a lane reads the bundled rules without a warning, while `docs/config.md:565` says the overrides apply to every lane. | Yes: fix the code with tests in this run; the guide says the lane gets the version of the moment it is opened. | — |
| R8 | 2026-12-25 | Q8 — Delete the four old "Recommended execution order" tables (`docs/backlog.md:841-1013`) and refresh E420, the only open row? Every ticket in the tables is closed, but more than 50 rows carry no done mark, and `content/coord-03-core-fallback.md:50` makes the coordinator take the next ticket from that order (it would take E73, done since 2026-09-24). | Yes: delete the tables; E420 stays open and loses the codes and files that no longer exist. | — |
| R9 | 2026-12-25 | Q9 — Is the next version 6.1.0? It adds unattended mode and its config key; the 13 tools, 11 prompts and 27 gates of 6.0.1 are all still there, and no schema version changes. | Yes: 6.1.0. | — |
| R10 | 2026-12-25 | Q10 — Write three defects that 6.0.1 has too into the documents as known limits now, and fix them in a run of their own after the release? (1) HTTP mode serves one client session per process (`transport/http.ts:74`); (2) with a conductor, `"waveDoneAt": "pr-open"` still waits for the merge (`tools/conductor.ts:705`, `tools/fanout-handoff.ts:463`); (3) a complete `npx` install brings `sharp` 0.32.6 through `@xenova/transformers`, because npm ignores the `overrides` of a dependency. | Yes: known limits now, the fixes in another run, because each one changes behaviour and needs its own ticket and tests. | — |
| R11 | 2026-12-25 | Q11 — Put `--omit=optional` into the install commands for stdio mode? It leaves out `better-sqlite3` and `@xenova/transformers`, which only HTTP mode uses, and the install shrinks from 306 MB to 52 MB. | Yes: the commands of HTTP mode keep the complete install. | — |
| R12 | 2026-12-25 | Q12 — Add the topics `mcp`, `mcp-server`, `model-context-protocol`, `claude-code`, `ai-agents`, `multi-agent` and `developer-tools` to the repository on GitHub, which has none? | Yes: set with `gh repo edit --add-topic` on the same day. | — |
| R13 | 2026-12-25 | Q13 (ticket-reviewer found that the deletions exceed the size of a task) — One task is at most 5 files and 300 lines (`content/const-01-core-head.md:18`), and sr-engineer must stop on a larger one (`content/skill-sr-engineer.md:11`). In E712 and E717 only, may the files that are deleted whole stay outside this limit? E712 deletes `multi-agent-scripts/` and `pnpm-lock.yaml` (six files, 2,111 lines, one of them 1,425 lines long), E717 the folder with the ready patches (13 files, about 6,200 lines). The judge checks them by command instead of reading them line by line; every edited file counts as usual. | Yes. | — (an exception to the constitution's `task_size` budget for these two tickets only, like the ones for E586, E647 and E691) |

R1–R4: the human accepted all four recommendations unchanged ("Q1-Q4 都照建議"). R5–R8: accepted unchanged ("Q5-Q8 照建議").
R9–R12: accepted unchanged ("Q9-Q12 照建議"), and R13 ("Q13 也可以"). The example given with Q11 said that `npm audit` lists nothing after the change. That
holds only for `npm audit --omit=optional`; the plain command still lists the six findings, for packages that are not installed.

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E710 | `sharp` 0.35.6 or newer, an advisory record that says what an `npx` install gets, and a checkout that works with npm 12 | R1, R2, R10, R11 |
| E711 | `agc feature start` copies the override files and the exemptions into the lane | R1, R7 |
| E712 | contributor documents and project skills; `multi-agent-scripts/` and `pnpm-lock.yaml` go | R1, R6, R13 |
| E713 | descriptions of tools, fields and prompts, the hints of the gates, the statements of the agent map | R1 |
| E714 | the constitution, the coordinator's fragments and the role SOPs | R1 |
| E715 | process and architecture documents | R1 |
| E716 | the README and `LICENSE` | R3, R4, R5, R10, R11 |
| E717 | the user guides, what a new lane gets, and the line numbers in the agent map | R1, R7, R10, R11, R13 |

R8 is done in the commit of this record: the four tables are gone from `docs/backlog.md`, its head says in which order the
open rows are taken, and E420 names the codes and files of today. R12 changes no file.

For R9, `docs/discussions/2026-12-25-release-notes-6.1.0-draft.md` holds the draft of the change log entry, with the eight
tickets of this run already in it. The release gate checks it against what was merged, moves it under `## [Unreleased]` in
`CHANGELOG.md` and deletes the draft.

## Ready patches

Every ticket's change was made in a clone of `137b31b7` and tried before the cut. The patches are in
`docs/discussions/2026-12-25-doc-check-and-readme-highlights/`:

| ticket | outside `test/` | under `test/` | left out, made by hand or by a command |
|---|---|---|---|
| E710 | `E710.diff` | — | — |
| E711 | `E711.diff` | `E711-tests.diff` | — |
| E712 | `E712.diff` | `E712-tests.diff` | `multi-agent-scripts/` and `pnpm-lock.yaml`: delete them |
| E713 | `E713.diff` | `E713-tests.diff` | `dist/`: `npm run build` writes it |
| E714 | `E714.diff` | `E714-tests.diff` | — |
| E715 | `E715.diff` | — | — |
| E716 | `E716.diff` | — | — |
| E717 | `E717.diff` | `E717-tests.diff` | — |

- Apply one from the repository root: `patch --no-backup-if-mismatch -p1 < <file>`. Without the option, macOS leaves a copy
  named `<file>.orig` when a line has moved. `patch` is an editor's tool, not a git operation; it leaves the
  change uncommitted.
- No role applies both files of a ticket: qa-engineer does not read the implementation, and sr-engineer does not change
  qa-engineer's tests.
- `E717.diff` is made against the tree that has the changes of wave 1.
- In E717, sr-engineer deletes the folder in the last build commit. The patches stay in the history, in the commit that added this record.

Checked before the approval, on scratch clones:

- `patch -p1` gives the same tree as the change it was made from, for each ticket of wave 1 on `137b31b7`.
- The seven tickets of wave 1 were merged into one branch, lane by lane, and E717 was put on top. On that tree the build,
  `check:agent-map`, `check:md-tables`, `check:no-comments` and `check-tickets.mjs` pass, `check-no-comments.mjs --cites` finds no wrong
  line number in the agent map, and the whole suite passes: 5396 tests, 5396 pass, 0 fail, 0 skipped.
- Each of the 62 scenarios that a command verifies fails on the tree before its ticket and passes on the tree after it. Every other
  scenario has its test in the tests patch, except S12 of E712, whose test exists already.
- On the same tree the release script's check of `package-lock.json` finds no difference with npm 10.9.9 and 12.0.1, and its check of the
  change log's citations accepts the draft of the entry.
- The commands of the install guide ran with npm 9 to 12. HTTP mode started through `npx` with npm 12.1, and the package that
  `tw_index_prd` uses loaded. `npm ci` gives a checkout with a working `better-sqlite3` with npm 10.1, 11.15, 11.20 and 12.0.1.

## Settled while cutting

Points that needed no question, because a rule, an earlier ruling or the code decides them. The approval covers them.

- **E711.** `skill-coordinator.md` is copied too, although `content/` has no file of that name: the coordinator's SOP is put
  together from parts, and one override file replaces all of them (`docs/config.md:615`).
- **E712.** The design skill follows the rule of `docs/design-format.md` for a source that no tool can fetch: the human exports
  images or a PDF. It asked for pasted JSON.
- **E713.** Three more gate conditions in the agent map name the part that holds only in file mode; the survey had found two.
- **E713.** Two errors on a missing package of HTTP mode say how to repair an install made by `npx`. The one at start now also covers a
  missing binary; no other start-up error changes.
- **E714.** `AGENTS.md` and `CLAUDE.local.md` stand beside `.antigravityrules` and `CLAUDE.md` in the constitution's order of
  documents, because `agc init` writes agc's block into them. The constitution also says how the name of an evidence file is built from a task
  id; before, only the code knew.
- **E714.** When the human abandons a lane, the same ruling now also says what happens to each lane that depends on it: it goes on
  without that work, it waits for the lane that takes over the work, or it is abandoned too. `docs/config.md:388` already asks for a
  new plan there, without saying which, and `docs/unattended-mode.md:382-386,395-397` has this rule for unattended mode. A lane that goes on
  gets its waiting tickets back to `not started`; otherwise the launcher takes them for finished and nothing is built.
- **E715.** The exception to a typed approval in `docs/lane-protocol.md` names the manifest tier only. Whether the tier for small
  cuts holds in a lane too is left open below.
- **E710.** The ids of the high `protobufjs` findings that a complete `npx` install shows stay out of the record on purpose: the
  release script takes every id in that file as decided for this repository.
- **E710.** `package.json` allows the install script of `better-sqlite3` by name (`allowScripts`), because npm 12 runs no install
  script without that; older versions of npm have always run it. Without the entry a new checkout has no SQLite binary
  (`npm ci` with npm 12.0.1, seen on 2026-12-25), and the lane of this ticket could not pass the suite.
- **`docs/backlog.md`.** Its head now says that open rows are taken from top to bottom and which marks close a row, because more than
  50 closed rows say so only in their text.
- **The ready patches** are applied with `patch`, not `git apply`, because the constitution lists the git operations of a role and
  `git apply` is not on that list.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E710 | — |
| 1 | E711 | — |
| 1 | E712 | — |
| 1 | E713 | — |
| 1 | E714 | — |
| 1 | E715 | — |
| 1 | E716 | — |
| 2 | E717 | E711, E713, E715 |

Three lanes run at once, so wave 1 takes three turns.

## Left for a later run

Found while the documents were checked against the code. No ticket of this run changes them; each needs a decision or a
change of behaviour.

- HTTP mode serves one client session per process (`transport/http.ts:74`; R10).
- With a conductor, `"waveDoneAt": "pr-open"` still waits for the merge, because its hand-over check wants the wave merged
  (`tools/conductor.ts:705`, `tools/fanout-handoff.ts:463`; R10).
- A complete `npx` install brings an old `sharp` through `@xenova/transformers` (R10). Its successor now depends on a fixed one.
- In a PASS over several tasks the check of the scenario record reads the first listed task's report that has the section
  (`gates/ac-execution.ts:107-114`), so lines written by hand in an earlier report were accepted although the field named one
  scenario only.
- `tw_sync` hides a tick that failed and still answers `ok: true` (`tools/sync.ts:50-56`).
- A hand-over that the integrator writes while its mailbox watch runs records the watch; once the window is closed, the check
  reports a difference and exits 1 (`tools/fanout-handoff.ts:339,350`).
- On Linux and Windows the conductor and the lane launcher tell the person to install iTerm2 (`tools/conductor.ts:56`); naming the
  `integrator` prompt would help.
- With no `artifacts` key and a git-ignored `.current/`, the conductor looks for the config on the target branch, finds none and
  uses defaults without a word (`tools/conductor.ts:268-272`).
- `conductor.mjs precheck` can say `ready` although the first window will wait at Claude Code's one-time warning about its bypass
  permission mode. This is known from Claude Code's documentation, not from a run.
- A lane that starts from the integration branch lists other lanes' commits in its closing report.
- Does the automatic approval of small cuts hold inside a lane too (`docs/lane-protocol.md` §5, rule 2)?
- `.claude/skills/agc-architect/SKILL.md:11` says that sr-engineer runs a check that no text of sr-engineer names. The human put
  this sentence into a class of its own on 2026-12-16 (`docs/discussions/2026-12-16-role-guide-architect.md`).
- The conductor's procedure does not say what to do when the human gives the same record again, with more waves, after its run
  is done.
- Where the human merges a `docs/` pull request, two procedures do not ask for a merge commit (`content/coord-03-core-fallback.md:59`,
  `content/skill-spec-workshop.md:38`); after a squash merge `git branch -d` refuses to delete the branch.

## Review

2026-12-25, ticket-reviewer as three subagents side by side (E713 and E714; E711, E712 and E715; E710, E716, E717, the record and the
plan), in the full steps, 3 rounds, 44 challenges (6 blocking, 38 advice). Each of the three ended with `close`. The blocking ones:

- E710: the lock file written by npm 12 would have stopped the release with `LOCKFILE_DRIFT`. It is written with npm 10 now.
- E712: its deletions exceed the size of a task. The human ruled on it (R13), for E717 too.
- E714: the first condition of S6 was wrong; two more gates return the object. It is worded correctly now.
- E714: the new rule on an abandoned lane left the waiting tickets of a lane that depends on it stopped, so nothing would have been
  built there. The rule now says what happens to them.
- E717: the guide sent Windsurf users to a menu that the product no longer offers. The section follows today's documentation.
- E717: S22 looked for a merge title that no rule prescribes. It accepts the three titles used so far.

The advice was all taken in: sharper checks, wrong line numbers and labels, and sentences that promised more than was tested.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-25 | human | The tickets E710–E717, the wave table (wave 1: E710–E716; wave 2: E717, after E711, E713 and E715), the rulings R1–R13, which the human confirmed as their own, the README text of E716, and the points under *Settled while cutting*. No wish on the models or on seeing pm's cut. | this session, spec-workshop ("核准，R1-R13 都是我的決定") |
