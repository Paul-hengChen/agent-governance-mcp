# e513-trial-scratch-copy

## Problem Statement

Lane sessions run in bypass permission mode, yet the agent host still stops and asks the human before a shell
`rm` whose target is computed or sits inside a `bash -c` script; an unanswered stop is refused after two
minutes. The only ticket commands that hit it are the twelve verification lines of E511a–E511f (scratch-copy
check and full-suite check). This feature adds `agc trial`, which copies a commit into a scratch directory,
edits named files there, runs a command in it and removes the copy in Node; adds `--run` to
`scripts/check-scenario-tests.mjs` so the full-suite check needs no temporary file in the shell; makes the
ticket checker reject `rm` / `rmdir` in a command verification; states the rule in the ticket format
document; and rewrites the twelve E511 lines.

## User Stories

- As a lane agent, I want to run tests on an edited scratch copy of the committed tree without a shell `rm`,
  so that my run is not stopped by a permission prompt nobody answers.
- As a ticket author, I want the ticket checker to refuse a command verification that runs `rm` or `rmdir`,
  so that no new ticket carries a command that stops a lane.
- As a reviewer, I want `node scripts/check-scenario-tests.mjs --run` to run the suite and check it in one
  call, so that the full-suite verification line is one plain command.

## Acceptance Criteria

Ticket: docs/tickets/E513.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13

## Copy / Strings

Exact texts the builder writes and qa-engineer pins. Interface details not listed here (other error
wording, option parsing details) are qa-engineer's to fix in the tests.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| trial.usage | `agc trial: usage: agc trial --file <path> [--file <path>]... [--delete-line <text>] [--insert-after-h1 <text>] [--append <text>] [--ref <ref>] -- <command> [<arg>...]` | authored-here — the ticket's command-line spec (R7, R11, R19) in the `<prefix>: usage:` shape of check-scenario-tests |
| trial.str-usage-line | `  trial            run a command in an edited scratch copy of a commit, then remove the copy\n` (one new line in `STR_USAGE`, directly after the `pr-host` line; the init and pr-host lines stay byte-identical) | authored-here — S8; column alignment copied from the `pr-host` line |
| trial.header-line | `//   agc trial --file <path>... [edits] [--ref <ref>] -- <command>  run it in an edited scratch copy, then remove the copy.` (one new line in the comment header, directly after the `agc pr-host` line) | authored-here — S8 |
| trial.claude-row | `tools/trial.ts            agc trial core: git archive scratch copy, file edits, runs the command, removes the copy (agc trial)` (CLAUDE.md Layout, directly after the `tools/pr-host.ts` row and before the `tools/ticket-file.ts` row) | authored-here — S8 / AC-E395-5 coverage; never between the conductor and pr-host rows (e489) |
| cst.usage | `check-scenario-tests: usage: node scripts/check-scenario-tests.mjs (--results <file> [--adapter <module>] \| --run) [--tickets <dir>]` | authored-here — S9; replaces the old usage line in the script and in `test/e427-check-scenario-tests.test.mjs` |
| tickets.no-rm | `scenario <id> has a command verification that runs rm or rmdir; use agc trial for a check on an edited scratch copy` | authored-here — S10 (must name `agc trial`); shape of the checker's other `scenario <id> …` problems |
| tf.no-rm-para | the four lines in the fenced block below, verbatim, as one paragraph with a blank line before and after, placed directly after the `Verification forms` table and before `### Filling in the test name later`; the table rows stay unchanged | authored-here — S11; holds no repository path, link or ticket id (e455 AC8) and passes the hygiene scan |

`tf.no-rm-para` (exact bytes, four lines):

```
A command verification never contains `rm` or `rmdir`: the agent's host may stop and ask before a shell
removal, and the checker reports such a command as a problem. For a check on an edited scratch copy of the
committed tree, use `agc trial`: it makes the copy, edits the named files, runs the command in it and removes
the copy itself.
```

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The Constitution rule against shell `rm` (E514, wave 4).
- Any launch environment variable or hook that switches the host stop off (R2).
- The prompts of the wave-1 E511 lanes, answered by hand (R5).
- Reopening any ruling; any dependency on E499 (R1).

## Dependencies / Prerequisites

None blocking: E483, E502, E511a–f and E516 are merged into this lane's base `0d09f613`. No architect hop:
the ticket fixes the design (`tools/trial.ts` following `tools/pr-host.ts`, loaded from `dist/` only when the
subcommand runs; `git archive <ref>` into `fs.mkdtempSync(os.tmpdir())`, removed with `fs.rmSync(…,
{ recursive: true, force: true })` in a `finally`; no shell for the command). No external references (the
ticket cites only in-repo discussion records). Visual Structural Assertions omitted: no `design/<feature>.md`,
mode = no-design.

Builder constraints (integrator pre-dispatch test-impact check):

1. `test/e455-ticket-checker-strict.test.mjs` (not owned) reads `docs/ticket-format.md` prose: the new text
   (`tf.no-rm-para`) must hold no `docs/`, `scripts/`, `tools/`, `test/`, `dist/` path, no link, no bare
   ticket id.
2. In `bin/agc-init.mjs` the existing `init` and `pr-host` usage lines stay byte-identical (e489 Copy
   `usageInit` / `usagePrHost`); only one `trial` line is added to `STR_USAGE` and one to the header.
3. The CLAUDE.md Layout row for `tools/trial.ts` goes after the `tools/pr-host.ts` row (never between the
   `tools/conductor.ts` and `tools/pr-host.ts` rows, e489 S9).
4. New text passes the hygiene scan: no absolute path, no internal link.
5. `agc trial` without `dist/` must not break other subcommands: load `dist/tools/trial.js` by dynamic import
   inside the trial path only (the `loadPrHost` pattern).

Pins this change moves (all in owned paths; qa-engineer re-pins them, finding each by its assertion text):

| test file | pin | from → to |
|---|---|---|
| `test/e432-judge-report-checks.test.mjs` | AC14 CLAUDE.md line count | 251 → 252 (title and assertion) |
| `test/e443b-served-text.test.mjs` | A2-25 CLAUDE.md line count | 251 → 252 (title and assertion) |
| `test/e481-ticket-reviewer.test.mjs` | S7 "CLAUDE.md stays 251 lines" | 251 → 252 |
| `test/e489-pr-host.test.mjs` | S9 CLAUDE.md line count | 251 → 252 (title and assertion) |
| `test/e436-stale-handoff-paths.test.mjs` | AC1 line positions after the new row (`cl[195]`, `cl[220]`, `cl[221]`, and the "lines 13/221 … 196" title) | each index past line 80 +1; `cl[12]`, `cl[43]`, `cl[63]` unchanged |
| `test/e427-check-scenario-tests.test.mjs` | `USAGE` constant (copied whole from the script) | old usage → `cst.usage` |
| `test/e428-tracker-mirror.test.mjs` | `BASE[TF_FILE]` sha256 of `docs/ticket-format.md` with C-TF1 removed | re-pin over the base with `tf.no-rm-para` added; keep the old value `2321639c08c98cd5023d6f16bb51396a74c5d1d28200e8f37be12121a3f04407` in a `// Re-pinned by E513 …; was …` comment above it, as the E480/E481/E497/E516 comments do |

qa-engineer re-measures any other pin or cap the change trips (e.g. a fixture in `test/e422-ticket-file.test.mjs`
or `test/e424-per-scenario-acceptance.test.mjs` whose command verification would now be reported) and lists
it in `qa_reports/expected-red_e513-trial-scratch-copy.txt` if red before the build. A pin outside the owned
paths is a scenario defect: stop the ticket per lane protocol §3.

Cut amendment (2026-12-06, human ruling after the S13 stop): the e489 S9 test title re-pinned above is also
named, by its old title, in the S9 `Verification: test` line of the done ticket `docs/tickets/E489.md`, so S13
reported `E489 S9: test not found`. The human added `docs/tickets/E489.md` to E513's allowed paths and to the e513
owned column of `specs/fanout-merged-waves.md` (Decisions, human row dated 2026-12-06; PR #279 `6d197e09`, merged
into this lane at `5643a75a`). Task T-E513-10 changes only that line's test title, `… and has 251 lines` to
`… and has 252 lines`; no other line of E489.md changes, S9's Then line included.

S12 rewrite shape (each E511 file): the S1 line becomes
`- Verification: command node bin/agc-init.mjs trial --file content/skill-integrator.md --file content/skill-conductor.md --file docs/lane-protocol.md --insert-after-h1 "trial line" --append '## Trial section\n\ntrial text' -- node --test <the same test files, same order>`
and the full-suite line becomes `- Verification: command node scripts/check-scenario-tests.mjs --run`.
Only those two lines change in each file.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E513-01 | qa-engineer: S1–S8 tests for `agc trial` (temp git repos; scratch-dir removal; no shell; node_modules link; docs/usage presence) | none | 1 | `test/e513-trial.test.mjs` | — |
| T-E513-02 | qa-engineer: S9–S12 tests (`--run` in a scratch workspace; rm/rmdir checker rule; ticket-format paragraph; E511 lines clean and S1 commands exit 0) | none | 1 | `test/e513-ticket-rules.test.mjs` | — |
| T-E513-03 | qa-engineer: re-pin CLAUDE.md line count 251→252 and e436 line positions | none | 5 | `test/e432-judge-report-checks.test.mjs`, `test/e436-stale-handoff-paths.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e489-pr-host.test.mjs` | — |
| T-E513-04 | qa-engineer: re-pin e427 `USAGE` to `cst.usage` and e428 `BASE[TF_FILE]` over the base plus `tf.no-rm-para` (old hash in comment) | none | 2 | `test/e427-check-scenario-tests.test.mjs`, `test/e428-tracker-mirror.test.mjs` | — |
| T-E513-05 | sr-engineer: `tools/trial.ts` + `agc trial` subcommand, STR_USAGE and header lines; build dist (S1–S7, S8 CLI part) | T-E513-01 | 3 | `tools/trial.ts`, `dist/tools/trial.*`, `bin/agc-init.mjs` | — |
| T-E513-06 | sr-engineer: `--run` in check-scenario-tests (S9); rm/rmdir rule in the ticket checker, build dist (S10) | T-E513-02, T-E513-04 | 3 | `scripts/check-scenario-tests.mjs`, `tools/ticket-file.ts`, `dist/tools/ticket-file.*` | — |
| T-E513-07 | sr-engineer: install.md `agc trial` section (S8), ticket-format paragraph (S11), CLAUDE.md Layout row | T-E513-03, T-E513-04, T-E513-05 | 3 | `docs/install.md`, `docs/ticket-format.md`, `CLAUDE.md` | — |
| T-E513-08 | sr-engineer: rewrite the S1 and full-suite lines of E511a–E511c (S12) | T-E513-05, T-E513-06 | 3 | `docs/tickets/E511a.md`, `docs/tickets/E511b.md`, `docs/tickets/E511c.md` | — |
| T-E513-09 | sr-engineer: rewrite the S1 and full-suite lines of E511d–E511f (S12); run `node scripts/check-scenario-tests.mjs --run` green (S13) | T-E513-07, T-E513-08 | 3 | `docs/tickets/E511d.md`, `docs/tickets/E511e.md`, `docs/tickets/E511f.md` | — |
| T-E513-10 | sr-engineer: in `docs/tickets/E489.md` change only the S9 `Verification: test` line's test title 251 lines → 252 lines (human ruling 2026-12-06); then run `node scripts/check-scenario-tests.mjs --run` green (S13) and the full suite | T-E513-09 | 1 | `docs/tickets/E489.md` | — |
