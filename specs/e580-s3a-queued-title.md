# e580-s3a-queued-title

## Problem Statement
Since E577, a launcher resume made while another launcher run of the same manifest holds the launch lock is queued for that run. The S3a test in `test/e552-resume-ruled-ticket.test.mjs` already checks the queued result, but its title still says the resume is refused "with the existing busy reason". A comment above it explains that the old title was kept on purpose, because `docs/tickets/E552.md` names that title in S3a's Verification line. This change renames the test so the title matches what the test checks, deletes that comment, and updates E552's S3a Verification line to the new title in the same change, as `docs/ticket-format.md` requires.

## User Stories
- As a maintainer reading the test suite, I want the S3a test title to describe the queued resume it checks, so that the title and the assertions agree.
- As the scenario-test checker (`scripts/check-scenario-tests.mjs`), I want E552's S3a Verification line to name the renamed test exactly, so that the ticket still maps to a real test.

## Acceptance Criteria
Ticket: docs/tickets/E580.md

- S1
- S2

Proposed title. qa-engineer uses this exact string as the S3a test title, and the E552.md Verification line uses the same string:

`S3a: a resume while another launcher run of the same manifest is live is queued for that run — no window opened or closed, nothing typed`

- In `test/e552-resume-ruled-ticket.test.mjs`, the first argument of the S3a `test(...)` call (about line 430) becomes the proposed title. The three-line comment above it (lines 427-429, starting `// The title is kept verbatim:`) is deleted. Nothing else in the file changes.
- In `docs/tickets/E552.md`, line 94 (S3a's Verification line) becomes exactly:
  `- Verification: test test/e552-resume-ruled-ticket.test.mjs — S3a: a resume while another launcher run of the same manifest is live is queued for that run — no window opened or closed, nothing typed`
  Nothing else in that file changes.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| test.e552.s3a.title | `S3a: a resume while another launcher run of the same manifest is live is queued for that run — no window opened or closed, nothing typed` | authored-here — it repeats the section header above the test (`a resume while another launcher run of the same manifest is live is queued for that run`) and keeps the old title's `no window opened or closed, nothing typed` tail; it meets E580 S1 (contains `queued`, does not contain `busy reason`) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The S3a test's body and assertions, and every other test in `test/e552-resume-ruled-ticket.test.mjs`. The section header comment above the test (lines 420-425) stays as it is.
- Every other line of `docs/tickets/E552.md`.
- `scripts/check-scenario-tests.mjs` and every other file.

## Dependencies / Prerequisites
None. No external references. Ticket `docs/tickets/E580.md`, manifest `specs/fanout-e580-e585.md` (lane `e580`, wave 1, latest 人類 Decisions row dated 2026-12-14). Non-design feature (no `design/e580-s3a-queued-title.md`, mode = no-design). No schema change. Visual Structural Assertions omitted.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E580-01 | qa-engineer: rename the S3a test to the proposed title, delete the comment about keeping the old title (`:427-429`), and set E552's S3a Verification line to the new title (E580 S1, S2); sr-engineer confirms nothing to build | none | 2 | `test/e552-resume-ruled-ticket.test.mjs`, `docs/tickets/E552.md` | — |
