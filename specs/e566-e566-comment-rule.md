# e566-e566-comment-rule

## Problem Statement
The constitution's comment-discipline bullet (`content/const-15-core-tail.md:33`) tells agents that long
rationale lives in "a tracked spec/design file or the commit message". Agents follow it by writing rationale
into the feature spec and pointing a code comment at it. Once feature specs are deleted when work ends
(E564, E565, E567), those pointers dangle on the day the work ships. The comment-length scan
(`tools/comment-scan.ts:58`) repeats the same advice ("a tracked spec"). Both must instead name a tracked file
under `docs/`, without growing the served constitution by a single character (ruling R8,
`docs/discussions/2026-12-11-delete-specs-at-finish.md`).

## User Stories
- As an agent reading the served constitution, I want the comment rule to send long rationale to a file that
  survives when work ends, so that my one-line pointer never dangles.
- As a developer running `agc check`, I want the comment scan's advice to match the constitution, so that the
  two never disagree.

## Acceptance Criteria
Ticket: docs/tickets/E566.md

Scenarios: S1, S2, S3, S4. No `## Added during build` scenario at the cut.

S2 and S3 are command scenarios (`node --test test/context-budget.test.mjs`,
`node --test test/compose-equivalence.test.mjs`), run verbatim by code-reviewer. S1 is covered by the repinned
`test/e258a-comment-rule.test.mjs:58-61` (plus its existing every-compose-mode check at `:83-102`); S4 by a new
`test/e566-*.test.mjs` (qa-engineer names it) asserting the scan's summary advice names "a tracked file under
docs/" or "the commit message" and does not contain "tracked spec".

Verified at the cut (pm, 2026-12-11):
- `"a tracked spec/design file".length === 26` and `"a tracked file under docs/".length === 26`
  (`node -e`); the bullet's line wrap at `content/const-15-core-tail.md:33` is unchanged.
- The sentence is at `content/const-15-core-tail.md:33`; the scan advice string at `tools/comment-scan.ts:58`.
- 11 of the 12 files in `test/fixtures/compose-golden/` contain "spec/design file" (the ticket's eleven).
- No other test under `test/` pins "spec/design file" or the scan's "tracked spec" advice.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| constitution.comment-discipline.rationale | `Long rationale lives in a tracked file under docs/ or the commit message, with at most a one-line pointer in the comment.` | docs/tickets/E566.md Context (ruling R8) |
| comment-scan.summary.advice | `keep a comment to WHAT and WHY, move long rationale to a tracked file under docs/ or the commit message (see Comment discipline, constitution section 6)` | authored-here — ticket S4 fixes the meaning (tracked file under docs/ or the commit message, no "tracked spec"); wording mirrors the constitution phrase |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Rewriting existing comments that point at specs.
- Moving existing rationale files (separate cleanup, R4).
- Any change to `test/context-budget.test.mjs` or `test/compose-equivalence.test.mjs` (forbidden; must stay
  unchanged and green).
- Any other `content/**` file; E567 and E568 are separate tickets in this lane.

## Dependencies / Prerequisites
None. Goldens are regenerated with `npm run build && node scripts/capture-constitution-golden.mjs` after the
content edit; `dist/tools/comment-scan.*` is rebuilt by `npm run build` (only those `dist/` files may change).
No design file (mode = no-design). No external references (Resource Audit: zero hits). No question for the human.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E566-01 | qa-engineer: repin `test/e258a-comment-rule.test.mjs:58-61` to "a tracked file under docs/" (S1) and add `test/e566-*.test.mjs` for S4, listing both in `qa_reports/expected-red_e566-e566-comment-rule.txt`; sr-engineer: replace "a tracked spec/design file" with "a tracked file under docs/" at `content/const-15-core-tail.md:33` (26 chars, no rewrap), reword `tools/comment-scan.ts:58` advice to "a tracked file under docs/ or the commit message", `npm run build && node scripts/capture-constitution-golden.mjs`, confirm only `dist/tools/comment-scan.*` changed in `dist/`; S2/S3 green unchanged | none | 17 | `content/const-15-core-tail.md`, `tools/comment-scan.ts`, `dist/tools/comment-scan.js`, `dist/tools/comment-scan.js.map`, `test/e258a-comment-rule.test.mjs`, `test/e566-*.test.mjs`, `test/fixtures/compose-golden/*.txt` | — |
