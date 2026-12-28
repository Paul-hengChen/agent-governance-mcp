# E733: CI checks the built output and the document tables

## Acceptance Criteria
Ticket: docs/tickets/E733.md

S1, S2, S3, S4, S5, S6, S7, S8, S9

The ticket is the contract. This cut appends S9 under `## Added during build`.

| scenario | tested by | built by |
|---|---|---|
| S1 | T-E733-01 | T-E733-03 |
| S2 | T-E733-01 | T-E733-02 |
| S3, S4, S5 | T-E733-01 | T-E733-02 |
| S6 | `command` | T-E733-02 |
| S7, S8 | `command` | T-E733-04 |
| S9 | T-E733-01 | T-E733-02 |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| check-dist.ok | `check:dist — OK (<n> file(s))` | ticket E733, Context section 1 |
| check-dist.failed | `check:dist — FAILED: run npm run build and commit dist/; remove a built file whose source is gone` | ticket E733, Context section 1 |
| check-dist.differs | `<path>: differs from the file git tracks` | authored-here: the ticket asks for the path and the kind and gives no wording |
| check-dist.missing | `<path>: tracked and not on disk` | authored-here: same reason |
| check-dist.untracked | `<path>: on disk, not tracked and not ignored` | authored-here: same reason |
| check-dist.no-source | `<path>: has no source file that git tracks` | authored-here: same reason |
| ci.step-built | `Check built output` | ticket E733, Context section 2 |
| ci.step-tables | `Check document tables` | ticket E733, Context section 2 |

The two lines of the architecture map and the two items of `CONTRIBUTING.md` are given word for word in the ticket's Context, section 3.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Visual Structural Assertions
None: the ticket has no design file.

## Dependencies / Prerequisites
- No earlier wave. The ticket's line numbers are of `main` at `74d41fe0`; the lane's base is `3585ecde`.
- Scope of the lane: the two CI steps, `scripts/check-dist.mjs`, the two lines of the architecture map and the two items of `CONTRIBUTING.md`. Not: a dependency audit in CI, a change of `pretest`, any role guide.
- The title of the `AC14 …` test in `test/e427-ci-wiring.test.mjs` does not change.
- The new script entry is the last one of `scripts` in `package.json`.
- `check:md-tables` and `check:dist` read tracked files only: run them after committing.
- The architecture map edit is two hand-written lines; `npm run agent-map` must produce no difference.
- No open question, no option for the human, no external reference.
- Chain: qa-engineer, then sr-engineer, then code-reviewer. No architect: the ticket gives the script's behaviour, and there is no data model and no shared interface.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E733-01 | qa-engineer: tests for S1 (the list of the `AC14` test becomes four steps), S2 to S5 and S9, and the expected-red list | none | 2 | `test/e427-ci-wiring.test.mjs`, `test/e733-check-dist.test.mjs` |
| T-E733-02 | sr-engineer: the new script and its `package.json` entry (S2 to S6, S9) | T-E733-01 | 2 | `scripts/check-dist.mjs`, `package.json` |
| T-E733-03 | sr-engineer: the two CI steps (S1) | T-E733-02 | 1 | `.github/workflows/ci.yml` |
| T-E733-04 | sr-engineer: the two lines of the architecture map and the two items of the contributing guide (S7, S8) | T-E733-03 | 2 | `docs/agent-map.md`, `CONTRIBUTING.md` |
