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
None. Test ownership (Constitution §2): qa-engineer edits the 11 compose goldens in the test-first phase,
replacing only the 26-char phrase, and lists the resulting `test/compose-equivalence.test.mjs` reds in the
expected-red manifest; they turn green once sr-engineer changes `content/const-15-core-tail.md`. sr-engineer
never writes under `test/`; it MAY run `node scripts/capture-constitution-golden.mjs` only to confirm the goldens
show no diff. `npm run build` rebuilds `dist/tools/comment-scan.*` (only those `dist/` files may change).
Task size: each task touches at most 5 files. Scenario to task: S1 → T-E566-01, T-E566-05; S2 → T-E566-05;
S3 → T-E566-02, T-E566-03, T-E566-04, T-E566-05; S4 → T-E566-01, T-E566-05.
No design file (mode = no-design). No external references (Resource Audit: zero hits). No question for the human.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E566-01 | qa-engineer (S1, S4): repin `test/e258a-comment-rule.test.mjs:58-61` to "Long rationale lives in a tracked file under docs/ or the commit message"; add `test/e566-*.test.mjs` for S4 (scan advice names a tracked file under docs/ or the commit message, no "tracked spec"); list both reds in `qa_reports/expected-red_e566-e566-comment-rule.txt` | none | 2 | `test/e258a-comment-rule.test.mjs`, `test/e566-*.test.mjs` | — |
| T-E566-02 | qa-engineer (S3): in the four full-mode goldens replace only "a tracked spec/design file" with "a tracked file under docs/"; list the compose-equivalence reds in the expected-red manifest | none | 4 | `test/fixtures/compose-golden/build-full-design.txt`, `test/fixtures/compose-golden/build-full-design-fd.txt`, `test/fixtures/compose-golden/build-full-nondesign.txt`, `test/fixtures/compose-golden/build-full-nondesign-fd.txt` | — |
| T-E566-03 | qa-engineer (S3): same replacement in the four lite-mode goldens; list the reds in the expected-red manifest | none | 4 | `test/fixtures/compose-golden/build-lite-design.txt`, `test/fixtures/compose-golden/build-lite-design-fd.txt`, `test/fixtures/compose-golden/build-lite-nondesign.txt`, `test/fixtures/compose-golden/build-lite-nondesign-fd.txt` | — |
| T-E566-04 | qa-engineer (S3): same replacement in the monolith and hook goldens; list the reds in the expected-red manifest | none | 3 | `test/fixtures/compose-golden/constitution-monolith.txt`, `test/fixtures/compose-golden/hook-full.txt`, `test/fixtures/compose-golden/hook-lite.txt` | — |
| T-E566-05 | sr-engineer (S1–S4): replace "a tracked spec/design file" with "a tracked file under docs/" at `content/const-15-core-tail.md:33` (26 chars, no rewrap); reword `tools/comment-scan.ts:58` advice to "a tracked file under docs/ or the commit message"; `npm run build` (only `dist/tools/comment-scan.*` change in `dist/`); MAY run `node scripts/capture-constitution-golden.mjs` only to confirm no golden diff, never writes under `test/`; T-E566-01..04 reds turn green, `test/context-budget.test.mjs` and `test/compose-equivalence.test.mjs` green unchanged | T-E566-01, T-E566-02, T-E566-03, T-E566-04 | 4 | `content/const-15-core-tail.md`, `tools/comment-scan.ts`, `dist/tools/comment-scan.js`, `dist/tools/comment-scan.js.map` | — |
