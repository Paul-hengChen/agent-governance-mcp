# e572-own-ticket-from-branch

## Problem Statement
`node scripts/fanout.mjs check <manifest> <lane>` lets a lane edit five parts of its own ticket files
(`docs/lane-protocol.md:49`). `ownTicketFiles` (`tools/fanout-manifest.ts:2331-2348`) finds those files with
`lookupTicketFiles` in the working tree of the repo the check runs in (`:2334`, `:1520`), while the diff it checks
comes from `git diff <base>...<lane branch>` (`:2233`); the result therefore depends on where the check runs and on
uncommitted edits. A file that does not parse is dropped without a word (`:2342-2345`), so the check prints a bare
`OUT  <path>` although `lookupTicketFiles` already built the reason (`:1539-1541`). In wave 1 of the
delete-specs-at-finish fan-out, `docs/tickets/E565.md` on lane e564 printed only `OUT  docs/tickets/E565.md`.
E572 makes the check read and parse the lane's own ticket files from the lane branch and puts the parse reason on
the `OUT` line of an own ticket file that does not parse (rulings R2, R6 of
`docs/discussions/2026-12-12-wave1-observations.md`).

## User Stories
- As an integrator closing a lane, I want the `OUT` line of an own ticket file that does not parse to say why, so
  that I can fix the file without re-running the parser by hand.
- As an integrator, I want the ticket-file check to read the same branch as the diff, so that the result does not
  depend on the checkout it runs in or on uncommitted edits.
- As a lane with two tickets, I want both ticket files treated as bookkeeping when they parse, so that a
  multi-ticket lane closes like a single-ticket one.

## Acceptance Criteria
Ticket: docs/tickets/E572.md

Scenarios: S1, S2, S3. (`## Added during build` is empty at the cut: the PM probe found no red test, see
*Probe result*.)

Chain (v5, batch lane): qa-engineer writes the tests first and writes
`qa_reports/expected-red_e572-own-ticket-from-branch.txt` (if nothing is expected red, the file says so);
sr-engineer implements and never edits qa's tests; code-reviewer judges, runs the ticket's scenarios, writes PASS
and `tw_complete_task`. No scenario needs a device or a person.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| check.out-unparsed | `OUT  <path>  <reason>` where `<reason>` is, byte for byte, the message `lookupTicketFiles` builds for the file: `ticket <id>: ticket file <path> does not parse: <first parse problem>` | ruling R2 ("the parse reason `lookupTicketFiles` already builds", `tools/fanout-manifest.ts:1539-1541`); two-space separator from ticket E572 Context (the form `test/e471-ticket-bookkeeping.test.mjs:115` and `test/e500-check-rebaseline.test.mjs:194` accept) |
| check.out-unparsed-forbidden | `OUT  <path>  <reason>  (禁止: <token>)` — only when the same path also matches a forbidden token | authored-here — keeps today's `  (禁止: <token>)` suffix (`tools/fanout-manifest.ts:2284`) last, so a reader of either part finds it where it is today |

Every other line of `check` output (owned line, implicit bookkeeping lines, re-baseline lines, plain `OUT` lines,
summary, notes, warnings) stays byte-identical. Exit codes unchanged (1 when any `OUT` line, else 0; 2 on input
errors).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `check --cut` (`workingTreeRebaselineContext` keeps reading the working tree), `owners`, `waves`.
- `isImplicitBookkeeping` for reports named with a lane's second ticket id (R9: no ticket).
- Reading the ticket directory setting (`ticketDir` in `.current/.config.json`) from the branch: the directory is
  resolved as today (`resolveTicketDir` on the repo top level); only the file list and file contents come from the
  branch.
- `docs/agent-map.md` (E578 re-points its citations after the merge); release bookkeeping (version, CHANGELOG,
  backlog done-mark): integrator / release-engineer, post-PASS.

## Dependencies / Prerequisites
- Rulings R2, R6 of `docs/discussions/2026-12-12-wave1-observations.md` stand; not reopened. Scope = the e572 row of
  `specs/fanout-wave1-observations.md` (wave 1, batch lane, manifest-tier cut approval). No
  `design/e572-own-ticket-from-branch.md`: mode = no-design; no Visual Structural Assertions.
- Resource Audit: the ticket, the discussion record, the manifest and every cited file are in-repo; no external
  reference.
- **Behaviour fixed for qa and sr** (interface; sr-engineer may refine the code shape, not the behaviour):
  - Own ticket files are found on the lane branch: list the top-level files of the ticket directory at
    `<branch>` (git, not the file system), read each with `git show <branch>:<path>` (as `fileAt`,
    `tools/fanout-manifest.ts:2351`), parse with `parseTicketFile`, and match each id of the lane's `票` cell by
    the `id` field exactly as `lookupTicketFiles` does (absent → nothing; more than one → nothing; one that
    parses → own ticket file; one that does not parse → unparsed own ticket file carrying the
    `lookupTicketFiles` message). No working-tree read of ticket files remains in `check`.
  - An own ticket file that parses behaves exactly as today (bookkeeping when only the five parts changed; listed
    in the `implicit ticket-file bookkeeping:` line, in `票` cell order; its added scenarios feed the re-baseline
    context).
  - An unparsed own ticket file changed on the branch is out of bounds even when only bookkeeping parts changed,
    and its `OUT` line is check.out-unparsed. It is not listed in the `implicit ticket-file bookkeeping:` line and
    adds no re-baseline scenario (today's behaviour for a file that does not parse). An unparsed own ticket file
    the branch does not change prints nothing.
  - A ticket directory outside the repo, or a git failure while listing it, yields no own ticket files (as today:
    never an error).
- `tools/fanout-manifest.ts` stays at ≥ 2871 lines (cited by `docs/agent-map.md`; 3375 on the cut base);
  `npm run check:agent-map` stays exit 0; the map is not edited.
- **Test fixtures with ticket files only in the working tree** (manifest instruction): every existing test that
  runs `check` (not `check --cut`) against a lane with ticket files builds them with `commit-tree` and leaves the
  working tree on the branch version — `test/e471-ticket-bookkeeping.test.mjs` (`laneRepo`, lines 85-97) and
  `test/e500-check-rebaseline.test.mjs` (`laneRepo`, lines 159-176). In both, a ticket file deleted on the branch
  is also absent from the working tree. No other `check` test has ticket files: `test/e541-extensionless-root-path.test.mjs`,
  `test/e487-manifest-target.test.mjs`, `test/e503-origin-only-target.test.mjs` and the `checkLane` importers
  (`test/e115-…`, `test/e177a-…`, `test/e177b-…`, `test/e178b-…`, `test/e235b-…`, `test/e367-…`, `test/e390-…`,
  `test/e443b-config-ancestry.test.mjs`) hold no ticket directory; `test/e447-*` and `test/e541` S2/S4 run
  `check --cut` only (out of scope); `test/e466-wave-done.test.mjs` runs the conductor's `check`, not fanout's.
  So reading from the branch changes no existing fixture's result. None found → no stop condition.

### Probe result
`node scripts/test-lock.mjs -- npm test` on the unmodified cut base `66d6216c`: exit 0, 5366 tests, 5363 pass, 0 fail,
3 skipped (pretest build included). No red test in any file, owned or forbidden, so no re-baseline scenario is
added under `## Added during build`. `test/e471-ticket-bookkeeping.test.mjs` and
`test/e500-check-rebaseline.test.mjs` match an `OUT` line by `OUT  <path>` or `OUT  <path>  …` (`:115`, `:194`),
so the new suffix moves none of their assertions; they stay unedited unless qa-engineer finds otherwise.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E572-01 | qa-engineer: tests for S1, S2, S3 in one new file — S1 two-ticket lane, second file has a section after `## Added during build` and only its `status:` line changed: exit 1, its `OUT` line is check.out-unparsed with the parse problem; S2 branch copy unparsed vs working-tree copy parsing (`--repo` checkout, uncommitted edit): reported as S1; reverse (branch copy parses, bookkeeping-only change, working-tree copy unparsed): not reported; S3 two-ticket lane, both files parse, `status:`-only changes plus owned files: exit 0, both files in the `implicit ticket-file bookkeeping:` line in `票` order; write `qa_reports/expected-red_e572-own-ticket-from-branch.txt` | none | 1 | `test/e572-own-ticket-unparsed.test.mjs` | — |
| T-E572-02 | sr-engineer: S2, S3 — `ownTicketFiles` lists, reads and parses the ticket files from the lane branch (`git show <branch>:<path>`), matching ids as `lookupTicketFiles` does; no working-tree read of ticket files in `check`; file stays ≥ 2871 lines; `npm run build` | T-E572-01 | 2 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*` | — |
| T-E572-03 | sr-engineer: S1 — an unparsed own ticket file changed on the branch is out of bounds with check.out-unparsed (and check.out-unparsed-forbidden); exit codes and every other line unchanged; `npm run build`, `npm run check:agent-map` exit 0, full suite green via `node scripts/test-lock.mjs -- npm test` | T-E572-02 | 2 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*` | — |
