# e711-lane-override-copy

## Problem Statement

A workspace may replace agc's texts with files of its own in `.current/`, and exempt paths from the build gate in
`.current/exemptions.json`. When git ignores `.current/`, which is the default, `agc feature start` copies only
`.config.json` into a new lane, so the roles there read the texts agc ships and see no exemption, without a warning. Three
messages of the same command-line tool also mislead: they name a guide that the reader's repository does not have, or leave
out a case.

## User Stories

- As a team with its own rules in `.current/`, I want each new lane to start with them, so that work in a lane follows the same rules as work in the primary checkout.
- As a person who starts a lane, I want to see which files were copied and that they are a snapshot, so that I know that a later change does not reach it.
- As a reader of the help of `agc`, I want it to say where the guide is and what each option does, so that I can find the one and predict the other.

## Acceptance Criteria

Ticket: docs/tickets/E711.md

S1, S2, S3, S4, S5, S6, S7.

No scenario was added at this cut.

## Design

The change is ready as two patches in `docs/discussions/2026-12-25-doc-check-and-readme-highlights/`. Their words are the
starting point; change one only for a reason that the review can check, and record it in the ticket under
`## Decisions made during the work`.

| patch | applied by | files | changed lines, headers included |
|---|---|---|---|
| `E711-tests.diff` | qa-engineer | `test/agc-adapters.test.mjs`, `test/e444-claude-local-adapter.test.mjs`, `test/lane-override-copy.test.mjs` (new; its creation is authorized here) | 159 |
| `E711.diff` | sr-engineer | `bin/agc-init.mjs` | 103 |

- From the root of the worktree: `patch --no-backup-if-mismatch -p1 < <file>`. Each patch is applied once. No role applies
  both: qa-engineer does not read `E711.diff`, and sr-engineer does not edit the tests.
- At this cut a dry run of each patch on the lane's base exits 0 with no rejected or shifted part. Neither was applied.

### Tests

| scenario | file | tests |
|---|---|---|
| S1, S2, S3, S5, S6 | `test/lane-override-copy.test.mjs` | one each, the title starts with the id of the scenario |
| S4 | `test/lane-override-copy.test.mjs` | two: a file that git tracks, and one that it neither tracks nor ignores |
| S7 | `test/agc-adapters.test.mjs` | two: the new `E711 S7: …` and AC22, for the two help texts |
| S7 | `test/e444-claude-local-adapter.test.mjs` | two: AC3 and AC5, for the note of `agc init` |

- S4 and S5 hold before the change too, because nothing but `.config.json` is copied today. Their three tests should be
  green from the start and stay green; they are not on the expected-red list.
- Read from the code, not run: the other eight tests are red until `bin/agc-init.mjs` changes, namely S1, S2, S3 and S6 of
  the new file, `E711 S7: …`, AC22, AC3 and AC5. qa-engineer writes `qa_reports/expected-red_e711-lane-override-copy.txt`
  from a run, not from this list.
- qa-engineer fills in the `Verification:` lines of the ticket with the titles of the tests.
- `test/e429-lane-config-copy.test.mjs` holds the messages about `.config.json`, which do not change; it stays green unedited.

### No architecture step

One file changes outside the tests, with no new data model and no interface that another module uses. The next role is
qa-engineer.

## Copy / Strings

The ticket asks for the names of the patches here instead of their texts. The exact text of each string is in the patch.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| help.init.adapter | in `E711.diff`, `STR_USAGE` | ticket E711, Context and S7 |
| note.init.tracked | in `E711.diff`, `runInit`; the same text is `S_SUGGESTION` in `E711-tests.diff` | ticket E711, Context and S7 |
| help.feature.start | in `E711.diff`, `STR_USAGE_FEATURE` | ticket E711, Context |
| help.eject | in `E711.diff`, `STR_USAGE_EJECT` | ticket E711, Context and S7 |
| start.copied | in `E711.diff`, `copyConfigAndOverridesIntoLane`, the line that names the copied files | ticket E711, S2 |
| start.copy-failed | in `E711.diff`, `copyConfigAndOverridesIntoLane`, the warning for one file | ticket E711, S6 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A command that brings a running lane up to date: the copy is a snapshot.
- The user guides, `docs/config.md` and `docs/install.md` included: E717 changes them after this is merged.
- `docs/backlog.md`, `CHANGELOG.md` and `dist/`: the first two are the integrator's or E717's, and the third holds nothing of `bin/`.

## Dependencies / Prerequisites

None. The ticket depends on no other, no question is open, and there is no external reference. Visual Structural Assertions
omitted: no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E711-01 | qa-engineer: apply `E711-tests.diff` (S1–S7) and write the expected-red list from a run | none | 3 | `test/agc-adapters.test.mjs`, `test/e444-claude-local-adapter.test.mjs`, `test/lane-override-copy.test.mjs` |
| T-E711-02 | sr-engineer: apply `E711.diff`: the copy into a new lane (S1–S6) and the three messages (S7) | T-E711-01 | 1 | `bin/agc-init.mjs` |
