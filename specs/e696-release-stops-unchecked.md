# e696-release-stops-unchecked

## Problem Statement
In unattended mode a ticket whose only open scenarios need a person merges first and is checked later. Until then its
status on `main` is `stopped — awaiting manual verification`. The release script does not read ticket statuses, so it
would release work nobody has checked, and the CI check of named tests reads only `done` tickets, so a later change could
delete or rename a test that such a ticket names without turning CI red.

## User Stories
- As a maintainer, I want a release to stop while a merged ticket waits for a person's check, so that no unchecked work
  ships.
- As a maintainer, I want the named tests of such a ticket checked in CI, so that they still exist when I check it.

## Acceptance Criteria
Ticket: docs/tickets/E696.md

S1, S2, S3, S4, S5, S6, S7, S8, S9

S8 and S9 are added at the cut.

## Behaviour Contract
"Unchecked" means the ticket's `status` is exactly `stopped — awaiting manual verification`. Every other status, other
`stopped — <reason>` values included, is not unchecked.

### `release.mjs`
- One function finds the unchecked tickets of the working tree and stops with `DONE_MARK`, naming every one of them (by
  `id`, or by file name when the ticket has no readable `id`). No exit class is added: the table keeps its 33 rows.
- `start` calls it twice: with the other human artifacts (step s3), before the audit, and again after `main` is pulled
  (step s5), before the release branch is created. Under `--dry-run` the fetch and the pull are only recorded, so both
  calls read the same tree.
- `prepare` calls it once, after its preconditions and before step 7a, so that nothing is removed, written, staged or
  committed.
- `publish` does not call it.
- Files read: the `.md` files directly in the ticket directory, `README.md` left out. A missing directory is not a stop.
- Ticket directory: `ticketDir` of `.current/.config.json`, read as plain JSON, else `docs/tickets`. Do not call
  `resolveTicketDir` or `loadConfig`: they rewrite a config file of an older schema version, outside the script's runner
  and even under `--dry-run`. In a trial that turned `AC-S3` and `AC-S6` of `test/e394-release-script.test.mjs` and
  `E567 S7` of `test/e567-release-spec-removal.test.mjs` red.
- Status: read with `parseTicketFile` of `dist/tools/ticket-file.js`, loaded with `import(pathToFileURL(…))` from the
  script's own repository (`ROOT`), not from the released root, and only when the ticket directory exists.
  `test/e394-release-script.test.mjs:689` allows no static relative import but `./gh-compat.mjs`. A parser that cannot be
  loaded stops the phase; it is never taken as "no unchecked ticket".

### `scripts/check-scenario-tests.mjs`
- It reads unchecked tickets as well as `done` ones, with the same rules: named tests not found, skipped or failed, and
  format problems, each make it exit 1.
- The lines of `test/e427-check-scenario-tests.test.mjs:21-27` keep their wording; the count of `done ticket(s)` includes the
  unchecked tickets. In the format-problem line the ticket's own status stands where `done` stands today, so the line of a
  `done` ticket does not change.

### Documents
- `docs/ticket-format.md`: each sentence that limits the check to `done` tickets names the unchecked status too: in
  *Named tests checked in CI* (lines 227 to 230, 243, 244 and 252 of the base) and in the tooling section (lines 369 and
  370). Keep the file's number of lines, since `docs/agent-map.md` cites it and belongs to another lane.
- `.claude/skills/agc-release-engineer/SKILL.md`: the `DONE_MARK` row stays one row and says that a ticket at
  `stopped — awaiting manual verification` needs the person's check first. That case is not a "fix, re-run": the agent
  writes Blocked and hands back to the human.
- `references/release-cd.md`: an item under *Before you trigger*, the dry-run list, and the `DONE_MARK` example in the
  paragraph after the runner-only classes say the same.

### Expected red
Before the sr-engineer tasks S1, S2, S4, S8 and S9 are red. S3 and S5 already pass: they guard against a stop that is too wide.
S6 and S7 are commands that code-reviewer runs.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| stop.unchecked | `<ids, comma-separated>: status is "stopped — awaiting manual verification" — a person has not checked it yet; that check comes before the release` | authored-here — a stop detail; S1 fixes only its content |
| check.format-problem | `check-scenario-tests: <file>: <status> ticket has format problems; run check-tickets on it` | authored-here — the existing line with the ticket's own status |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The release tooling of other projects, and the `publish` phase.
- `docs/agent-map.md`: its line 184 says that only `done` tickets are checked and cites a line of the checker. The file belongs
  to lane e695 in this wave and to E700 in wave 3.
- The merge rule for unchecked tickets and the setting that turns the mode on (E694, E700).

## Dependencies / Prerequisites
- The ticket depends on no other ticket.
- External references: none in the ticket. No design source.
- No architect hop: two scripts change, with no new module, data model or shared API.
- No test outside the lane's files needs a new baseline: a trial of both script changes ran every test file that names
  them, the release skill or the ticket format, 490 tests, and all passed.
- serial — shared layer: one lane, one ticket. The report files and the ticket file are bookkeeping and are not in
  `touches`.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E696-01 | qa-engineer: S1, S2, S3 and S8 as tests of `start` and `prepare`; start the expected-red list | — | 1 (~250 lines) | `test/e696-release-unchecked.test.mjs` |
| T-E696-02 | qa-engineer: S4, S5 and S9 as tests of the named-test check; finish the expected-red list | T-E696-01 | 1 (~120 lines) | `test/e696-check-unchecked.test.mjs` |
| T-E696-03 | sr-engineer: `start` and `prepare` stop with `DONE_MARK` on an unchecked ticket (S1, S2, S3, S8) | T-E696-02 | 1 (~40 lines) | `.claude/skills/agc-release-engineer/scripts/release.mjs` |
| T-E696-04 | sr-engineer: the named-test check reads unchecked tickets, and the format document says so (S4, S5, S6, S9) | T-E696-03 | 2 (~30 lines) | `scripts/check-scenario-tests.mjs`, `docs/ticket-format.md` |
| T-E696-05 | sr-engineer: the release manual and the release guide name the stop (S7) | T-E696-04 | 2 (~15 lines) | `.claude/skills/agc-release-engineer/SKILL.md`, `.claude/skills/agc-release-engineer/references/release-cd.md` |
