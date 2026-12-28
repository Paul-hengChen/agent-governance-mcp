# E732 — release rehearsal and the release skill

## Acceptance Criteria

Ticket: docs/tickets/E732.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, and under *Added during build* S14, S15, S16, S17.

| scenario | tested by | built by |
|---|---|---|
| S1, S2 | T-E732-01 | T-E732-05 |
| S3, S4, S5, S6, S14 | T-E732-02 | T-E732-04 |
| S7, S8, S9, S10, S15, S16, S17 | T-E732-03 | T-E732-06 |
| S11 | `command` | T-E732-07, T-E732-08 |
| S12 | `command` | T-E732-08 |
| S13 | T-E732-01 | T-E732-06, T-E732-07, T-E732-08 |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| prepare-no-push-ok | `release: prepare OK (vX.Y.Z) — committed, not pushed` | ticket E732, Context section 2 |
| usage-prepare-tail | `--message-file <file> [--no-push] [--dry-run]` | ticket E732, Context section 2 |
| input-dry-run | `Dry run: rehearse the release up to its push; nothing is pushed, opened or filed` | ticket E732, Context section 1 |
| step-names | `Prepare (rehearsal)` and `Test the release commit` | ticket E732, Context section 1 |
| check-ok | `check-entry: OK` | ticket E732, Context section 3 |
| check-failed | `check-entry: FAILED (<n>)` | ticket E732, Context section 3 |
| check-fault-unnamed | `check-entry: ticket <id> is not named in the entry` | authored-here: the ticket asks only that the line names the id |
| check-fault-unlisted | `check-entry: ticket <id> is named in the entry but is not in the list` | authored-here: the ticket asks only that the line names the id |
| check-fault-text | `check-entry: the entry does not hold the text <text>` | authored-here: the ticket asks only that the line holds the text |
| check-fault-entry | `check-entry: there is no entry` | authored-here: the ticket asks only for one fault line |
| check-fault-path | `check-entry: <sentence of checkChangelogCitations>` | ticket E732, Context section 3 |
| check-usage | `usage: node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --tickets <E1[,E2…]\|none> [--file <draft>] [--also <path>]… [--has <text>]…` | ticket E732, Context section 3 (the command line it gives) |
| claude-releasing | `## Releasing` and the one line under it | ticket E732, Context section 4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no design source |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- No ticket or wave comes before this one.
- No architect step: the ticket fixes every interface, exit code and output line, and there is no new data model.
- The ticket's line numbers are of `main` @ `74d41fe0`. Up to the lane base `3585ecde` only documents changed, so they hold for the code.
- The five texts of the release skill are copied from the folder beside the record with `cp`, never typed again.
- `CLAUDE.md`: nothing is added above line 172.
- The titles of the tests `AC-W3 [E614 re-pin] …` and `AC16: …` stay: finished tickets name them.
- This lane never triggers the `Release` workflow. The new dry run has not run on a GitHub runner; the closing report says so.
- Not done here: a real release, a rehearsal of `publish`, another token for the dry run, `AGENTS.md`.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E732-01 | qa-engineer: re-pin the workflow tests (S1, S2) and the list of tracked skill paths (S13) | none | 2 | `test/e405-release-workflow.test.mjs`, `test/e178a-integrator-role.test.mjs` |
| T-E732-02 | qa-engineer: tests of `prepare --no-push` (S3, S4, S5, S6, S14) | none | 1 | `test/e732-*.test.mjs` |
| T-E732-03 | qa-engineer: tests of `check-entry.mjs` (S7, S8, S9, S10, S15, S16, S17) | none | 1 | `test/e732-*.test.mjs` |
| T-E732-04 | sr-engineer: `release.mjs` takes `--no-push` | T-E732-02 | 1 | `.claude/skills/agc-release-engineer/scripts/release.mjs` |
| T-E732-05 | sr-engineer: the dry run of the workflow rehearses the release | T-E732-01, T-E732-04 | 1 | `.github/workflows/release.yml` |
| T-E732-06 | sr-engineer: new script `check-entry.mjs` | T-E732-03 | 1 | `.claude/skills/agc-release-engineer/scripts/check-entry.mjs` |
| T-E732-07 | sr-engineer: copy `SKILL.md`, `manual-fallback.md` and `release-cd.md` from the record's folder | T-E732-01 | 3 | `.claude/skills/agc-release-engineer/SKILL.md`, `.claude/skills/agc-release-engineer/references/manual-fallback.md`, `.claude/skills/agc-release-engineer/references/release-cd.md` |
| T-E732-08 | sr-engineer: copy `preparing-a-release.md` and `release-gate-spec.md`, and add the section `## Releasing` to `CLAUDE.md` | T-E732-07 | 3 | `.claude/skills/agc-release-engineer/references/preparing-a-release.md`, `.claude/skills/agc-release-engineer/references/release-gate-spec.md`, `CLAUDE.md` |
