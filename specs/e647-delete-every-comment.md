# e647-delete-every-comment

## Problem Statement
Constitution §6 says code carries no comments, but 128 of this repository's 131 source files still hold 7,320 of them.
They cost tokens on every read, vary in accuracy, and only a ratchet in `pretest` keeps the three clean files clean.
This feature deletes them all in one scripted change, moves the document citations that shift, and replaces the ratchet
with the full check in `pretest` and CI.

## User Stories
- As an agent working in this repository, I want source files without comments, so that I learn the code from the code.
- As a maintainer, I want `npm test` and CI to fail on any new comment, so that the files stay that way.

## Acceptance Criteria
Ticket: docs/tickets/E647.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13

No scenario is added at the cut. The pm decisions behind the contract below are in the ticket's
`## Decisions made during the work`.

S8 is the only scenario that still says `automated test`. qa-engineer replaces that line with the test's path and title in
T-E647-02, when the test is written and before sr-engineer starts.

## Behaviour Contract

### The deletion script (T-E647-03)
- It lives in a scratch directory outside the repository and is not committed.
- It covers the files that S1's command lists (131 today; `scripts/check-no-comments.mjs`, `tools/comment-scan.ts` and
  `tools/transitions.ts` have no comment, so 128 change).
- It removes every comment the TypeScript parser sees between two tokens, trailing ones included, and keeps a line-1
  shebang. A walk over syntax nodes alone is not enough (Context of the ticket).
- It collapses the blank lines a removed block leaves behind and strips the space before a removed trailing comment. Blank
  lines that stand away from a removed comment stay.
- No code token changes, and no line break goes where it decides the meaning (`return`, then a value on the next line).
  Text in strings, templates and regular expressions stays, the `--` lines of the SQL in `tools/storage-sqlite.ts` included.
- It writes a table from old to new line numbers per file, for T-E647-04.
- S1's file list and S2 are the proof. A file that fails S2 is fixed in the script and the script is run again from the
  committed files; the result is not patched by hand.
- `npm run build` then rewrites `dist/`.

### Citations (T-E647-04, T-E647-05)
The base is `git merge-base HEAD origin/main`. `--cites` reads 133 citations of the source files. No citation is added or
dropped, so new text names a file without a line number.

Seventeen of them name a comment line at the base. `--cites` accepts any code line for these, so each is chosen by reading
the entry, and code-reviewer reads all seventeen against it:

| cited in | old citation | what the entry says is there |
|---|---|---|
| `docs/agent-map.md:116` | `tools/fanout-waves.ts:107` | `fanout.mjs waves` reads the wave table |
| `docs/agent-map.md:118` | `tools/fanout-manifest.ts:2989` | a lane's `check --cut` |
| `docs/agent-map.md:118` | `tools/fanout-manifest.ts:1200-1206` (start) | the closed test `isManifestClosed` |
| `docs/agent-map.md:127` | `bin/agc-init.mjs:4577-4587` (start) | the `--shipped` removal of the lane's specs and reports |
| `docs/agent-map.md:127` | `bin/agc-init.mjs:4654-4657` (start) | the `--abandoned` removal of the same |
| `docs/agent-map.md:129` | `tools/tasks.ts:72-73` (start) | `tw_complete_task`, judge only |
| `docs/agent-map.md:133` | `gates/visual.ts:77` | Mode arms the visual gates |
| `docs/agent-map.md:135` | `tools/gate-stats.ts:274` | `tw_gate_stats` reads `telemetry.jsonl` |
| `docs/agent-map.md:136` | `tools/metrics.ts:2` | one line per finished feature, field `version` |
| `docs/agent-map.md:136` | `tools/gate-stats.ts:350` | `tw_gate_stats` reads `metrics.jsonl` |
| `docs/agent-map.md:136` | `tools/lane-registry.ts:81` | the lane registry reads `metrics.jsonl` |
| `docs/agent-map.md:140` | `tools/lane-paths.ts:28` | `exemptions.json` is not a lane file |
| `docs/agent-map.md:140` | `tools/exemptions.ts:2` | the exemption file and its loader |
| `docs/agent-map.md:140` | `tools/handoff-parse.ts:612-616` (start) | `tw_get_state` shows the exemptions |
| `docs/agent-map.md:161` | `gates/visual.ts:77` | a design file whose Mode needs visuals |
| `docs/agent-map.md:184` | `scripts/check-scenario-tests.mjs:3` | the check fails when a done ticket's named test is missing or did not pass |
| `docs/dependency-advisories.md:83` | `tools/handoff-parse.ts:156` | the first `yaml.load` call, at `:151` at the base |

Settled by reading, because `--cites` does not read the form or does not decide the case:

- `docs/agent-map.md:196`: `bin/agc-init.mjs:2370-2409,2466` keeps its form and takes the new numbers.
- `docs/dependency-advisories.md:83`: the short form `:418` becomes the new line of the second `yaml.load` call (`:410` at
  the base), still in short form.
- `docs/agent-map.md:127`: `bin/agc-init.mjs:2682,2687` takes the new numbers. `--cites` already checks this one (E646 S13),
  so the mode does not change.
- `docs/agent-map.md:173`: `.github/workflows/ci.yml:3-7,30-34` is also in a form `--cites` does not read. The new CI step
  goes last, so these lines do not move.

Citations of the files edited by hand, moved in T-E647-05: `package.json` (`docs/agent-map.md:161,173,185,186`), `CLAUDE.md`
(`docs/agent-map.md:177,217,218`), and the CI entry's range (`docs/agent-map.md:183`). `--cites` lists the `pretest`
citation at `:173` as "check by hand" and does not fail it; S10 checks it.

The generated blocks of `docs/agent-map.md` do not change. If `npm run check:agent-map` calls one of them stale, the ticket
stops and says so.

### Documents (T-E647-04)
`docs/gate-retro-procedure.md:102-105`: the paragraph gives a `grep -l` command over `content/*.md` for the backticked code
in place of the pointer to the mapping comment. The rest of the paragraph keeps its meaning.

### The check in `pretest` and CI (T-E647-05)
- `package.json`: a script `check:no-comments`, exactly `node scripts/check-no-comments.mjs`, directly after
  `check:agent-map`. `pretest` becomes exactly
  `npm run build && npm run check:agent-map && npm run check:no-comments`.
- `.github/workflows/ci.yml`: one new last step after `Check agent map`, with the keys `name`, `if` and `run`:
  `Check no comments`, `${{ !cancelled() }}`, `npm run check:no-comments`.
- `scripts/check-no-comments.mjs`: the `--ratchet` mode goes with its usage line, its list of refs and any helper nothing
  else calls. The other three modes do not change. `--ratchet` is then an unknown option: exit 2.
- `docs/agent-map.md`: the `pretest` entry names `check:no-comments` in place of the ratchet; the CI entry names it as well.
- `CLAUDE.md`: one bullet in *Dev workflow when editing this repo* names `check:no-comments` and what `pretest` checks. The
  layout entry for `tools/comment-*.ts` says what the scan flags now (added comments); the one for `tools/handoff-types.ts`
  drops "per-field semantics". The rule itself is not repeated.

### Tests and done tickets (T-E647-01, T-E647-02)
A done ticket's Verification line changes in the same commit as the test it names (R22).

| test file | change | done ticket line |
|---|---|---|
| `test/e513-trial.test.mjs` | S8 loses the header half and its constant, gets the title in the ticket | `docs/tickets/E513.md` S8 |
| `test/error-code-contract.test.mjs` | the doc-file mapping test with its parser and lead comment, and the E592 count comments test with its lead comment, go | `docs/tickets/E606.md` S9, the command in the ticket |
| `test/e408-core-task-alias-tail.test.mjs` | the two assertions on deleted comments go, the title stays | none |
| `test/check-no-comments.test.mjs` | the E646 S6 and S14 tests go; the ratchet rows of the E646 S12 test go, its title stays | `docs/tickets/E646.md` S6 and S14, each `Verification: command npm run check:no-comments` |
| `test/e558-wiring.test.mjs` | the E646 S7 test becomes the S8 test of this ticket: `pretest`, the package script and the last CI step, with a new title; the E558 S8 test says and checks that `Check agent map` comes right after `Check ticket scenario tests`, no longer that it is last | `docs/tickets/E646.md` S7, the new title |
| `test/e427-ci-wiring.test.mjs` | after `Check ticket scenario tests` come `Check agent map` and the new step, in that order and nothing else; the title stays | none |

`docs/tickets/E646.md` S15 stays as it is, as history (R29). The two wiring files are red until T-E647-05; qa-engineer lists
those tests in `qa_reports/expected-red_e647-delete-every-comment.txt`. The other test edits are green at once.

### Review
code-reviewer checks the deletion with S1, S2 and S4 instead of reading it line by line, and reads in full every file edited
by hand, the seventeen citations and the four places above included. S4 and S11 mean something only once the work is
committed.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| package.script | `check:no-comments` | docs/tickets/E647.md Context (R9) |
| ci.step-name | `Check no comments` | authored-here — a CI step label, worded like `Check agent map` next to it |
| test.e513-s8 | `S8: agc trial is documented — STR_USAGE has one agc trial line` | docs/tickets/E647.md Context |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Comments in `test/` (R11, backlog E691) and in `.current/history/`.
- The `agc check` scan and the constitution text (E643–E645).
- Any other part of `CLAUDE.md`; any other line of a done ticket.
- The SQL text in `tools/storage-sqlite.ts` that points at the deleted comment on `voidTaskStmt`: changing it changes code.
- `docs/backlog.md`, the E634 row included: the integrator closes it.

## Dependencies / Prerequisites
- Every ticket in `depends on` is merged at the base, `6979e381`.
- `typescript` is already a devDependency; the deletion script uses it.
- External references: none in the ticket. No design source.
- `task_size`: the lines the script deletes and `dist/` do not count (R28), so T-E647-03 is one task. The files edited by
  hand are within 5 files and 300 lines per task. This ticket's own file is lane bookkeeping and is not in `touches`.
- No architect hop: the ticket and the rulings fix the design, and there is no new module, data model or shared API.
- No test outside the lane's files needs a new baseline. The hand edits of T-E647-05 were tried in a scratch clone of the
  base: the full suite (5,147 tests) had 5 failures, all in tests this cut changes (E646 S6, S7 and S14, E558 S8, E427
  AC14). The integrator's trial deletion, run against the tests that read these files, turned red only the three tests
  that the ticket names. Deletion and hand edits together first meet the full suite in T-E647-05.
- The cut is serial: T-E647-04 needs the line table of T-E647-03, and T-E647-05 edits `docs/agent-map.md` again. Between
  T-E647-03 and T-E647-05 the tree fails its own checks, so sr-engineer hands over only after T-E647-05.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E647-01 | qa-engineer: the tests that read deleted comments lose those parts, and the Verification lines of E513 S8 and E606 S9 follow (S5, S6) | none | 5 | `test/e513-trial.test.mjs`, `test/error-code-contract.test.mjs`, `test/e408-core-task-alias-tail.test.mjs`, `docs/tickets/E513.md`, `docs/tickets/E606.md` |
| T-E647-02 | qa-engineer: the wiring tests pin the full check in `pretest` and CI, the ratchet tests go, the Verification lines of E646 S6, S7 and S14 follow, this ticket's S8 line names its test, expected-red list (S8, S9) | T-E647-01 | 4 | `test/check-no-comments.test.mjs`, `test/e558-wiring.test.mjs`, `test/e427-ci-wiring.test.mjs`, `docs/tickets/E646.md` |
| T-E647-03 | sr-engineer: run the deletion script over every source file, prove the code unchanged, rebuild `dist/`, the three test files of T-E647-01 green on the result (S1, S2, S4, S5, S6); script output, not counted (R28) | T-E647-02 | 128 and `dist/` | `index.ts`, `tools/*.ts`, `gates/*.ts`, `prompts/*.ts`, `guards/*.ts`, `schema/*.ts`, `transport/*.ts`, `lib/*.ts`, `bin/*.mjs`, `scripts/*.mjs`, `.claude/skills/agc-release-engineer/scripts/*.mjs`, `dist/**` |
| T-E647-04 | sr-engineer: citations of the source files follow the code, the retro procedure gives the grep command (S3, S7) | T-E647-03 | 3 | `docs/agent-map.md`, `docs/dependency-advisories.md`, `docs/gate-retro-procedure.md` |
| T-E647-05 | sr-engineer: `check:no-comments` in `package.json`, `pretest` and CI, the ratchet mode deleted, map entries and `CLAUDE.md`, S3 again, full suite green (S3, S8, S9, S10, S11, S12, S13) | T-E647-04 | 5 | `package.json`, `.github/workflows/ci.yml`, `scripts/check-no-comments.mjs`, `docs/agent-map.md`, `CLAUDE.md` |
