# e751-js-yaml-4-3-3

## Acceptance Criteria

Ticket: docs/tickets/E751.md

Scenarios: S1, S2, S3, S4. The ticket has none under `## Added during build`.

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3, S4 | `command` | T-E751-01 |

All four are verified by the command in the ticket. No new test is written and no test is expected to turn red (*Settled while cutting* 3 in `docs/discussions/2027-01-01-js-yaml-advisory.md`). qa-engineer records why in `qa_reports/no-new-test_e751-js-yaml-4-3-3.txt`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string of the product changes; the ticket's Context gives the text of the advisory record |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

No blocking ticket. The ticket's line numbers are of `main` at `98dbe2b9`; the manifest's base is `d1a5f7ff`.

From the lane row and the manifest section for this lane's pm (`specs/fanout-e751.md`):

- In scope: the floor and the locked version of js-yaml go to 4.3.3; the js-yaml entry and the version table of `docs/dependency-advisories.md` change as the ticket gives them, and the temporary decision is removed.
- Out of scope: js-yaml 5.x, the moderate and low advisories of other packages, any change to a source file or a test.
- Build gate before the upgrade: `npm audit --audit-level=high` fails with js-yaml as its one high finding. The *Temporary decision* bullet of the js-yaml entry in `docs/dependency-advisories.md` accepts it: cite it and go on. After the upgrade the same command exits 0. Another high or critical finding stops the work.
- `node_modules` in this lane is a link to the primary checkout: remove only the link (`rm node_modules`), then run `npm ci`. S3 needs the new version installed.
- S1 reads committed files: commit before running it. S1 and S2 need the network.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E751-01 | sr-engineer: S1 to S4. Upgrade js-yaml to 4.3.3 and update the advisory record as the ticket's Context gives it | none | 3 | `package.json`, `package-lock.json`, `docs/dependency-advisories.md` |
