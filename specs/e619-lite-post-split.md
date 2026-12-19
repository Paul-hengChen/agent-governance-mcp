# e619-lite-post-split

## Problem Statement
After the role splits the coordinator-lite SOP escalates later than `/teamwork` does (three files against the Complexity
Scope Gate's two), cites this repository's own file names in a scope example, still tells lite to present a ticket cut
inline and wait for approval, and carries a watermark-validation section for subagents lite never dispatches; its own
watermark line does not state the tier the `lite` subagent carries under a pinned model. This is a text-only change to
`content/skill-coordinator-lite.md` plus the tests that pin it.

## User Stories
- As a solo developer in lite mode, I want lite to stop at two source files and on any ticket cut, so that work needing
  the chain goes to `/teamwork` instead of being simulated in lite.
- As an adopter, I want the lite scope example to be repository-neutral, so that it reads correctly in my project.
- As a coordinator dispatching the `lite` subagent, I want the lite SOP to state the `— @lite (<tier>)` form, so that the
  watermark coord-04 checks matches what the SOP tells the subagent.

## Acceptance Criteria
Ticket: docs/tickets/E619.md

Scenarios: S1, S2, S3, S4 (every scenario carries its own verification line in the ticket file).

| scenario | covered by | task |
|---|---|---|
| S1 — lite escalates at two source files, neutral example | `test/e619-lite-post-split.test.mjs` (raw file and served `teamwork-lite` prompt) | T-E619-01 → T-E619-03 |
| S2 — a needed ticket cut stops for `/teamwork` | `test/e619-lite-post-split.test.mjs` | T-E619-01 → T-E619-03 |
| S3 — no watermark-validation section, `## Watermark` is last with change 5's line | `test/e619-lite-post-split.test.mjs` (raw file and served `teamwork-lite` prompt) | T-E619-01 → T-E619-03 |
| S4 — full suite passes | `node scripts/test-lock.mjs -- npm test` (judge; addendum §3 sequence) | T-E619-02 (re-baselines), all |

## Copy / Strings
The ticket file's Context changes 1–5 quote every new and replaced string verbatim; that file is the contract and the
strings are not copied here.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e619.changes | the quoted text of each of Context changes 1–5 | docs/tickets/E619.md, Context changes 1–5 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The *Scope-creep examples* bullet "Fix the visual / make it match the design" (E610's rewrite) is not changed.
- `templates/claude-code-agents/lite.md`, `gates/registry.ts`, `docs/agent-map.md`, any user doc, any TS or `dist/**`.
- Constitution fragments and compose goldens: no golden holds the lite SOP; all must come out byte-identical.
- Tests the ticket lists as still passing (`teamwork-lite`, `e391`, `e407`, `e409`, `feature-scope-gate`,
  `skill-evolution-v3.11`, `e453`, `e462`, `e408`, `subagent-templates`, `e516`, `e269`) are not edited.

## Dependencies / Prerequisites
- E610 and E618 are merged on this lane's base (`c65cd9e5`), so every lite site is located by quoted text.
- No design file (`design` field absent), no external references: Resource Audit found zero hits outside the discussion
  record path, which is in-repo. No question batch, no ambiguity.
- Architect: not routed. Single content file plus test re-pins, no module, data model or API; next role is qa-engineer.

### Test impact verified against the current tree (`c65cd9e5`)
Ticket line numbers are from `6c59c6ff`; every site was located by quoted text. Discrepancies:
1. Lite SOP sites are as the ticket says: Cut-approval halt `:21`, SOP step 3 `:26`, config-option example `:32`,
   `## Subagent Reply Watermark Validation` `:41`–`:49`, own-watermark line `:51`.
2. `test/e164-e167-content.test.mjs` is now 84 lines: the "header per skill-pm *Cut-Approval Gate*" test is at `:63-69`
   (deleted, with its AC6 comment at `:55-56` trimmed to the surviving assertion); the `id | desc |` test at `:59-61`
   still passes.
3. `test/e410-task-alias-content-tail.test.mjs`: E620 already removed three Stage 0 rows, so the AC3 count at `:79` is
   **13**, not 16. Deleting the two lite rows (`:53-54`) drops it to **11** (ticket's "16 → 14" is the same −2 from
   the pre-E620 base), with one re-pin comment.
4. `test/e437-repo-only-paths.test.mjs`: site 11 test is `:69-77` (deleted); the lite assertion in the three-paths test
   is `:99` (the ticket's `:95`; dropped, and that test's title becomes two paths); the template test `:79-95` stays;
   the bundle sweep `:115-130` still passes (lite cites none of its paths).
5. `test/context-budget.test.mjs` AC2 lean cap is `6485` at `:214` (E610 history line at `:213`); it moves down to the
   measured size with one E619 history line. AC-9 floor (1200, `:301`) unchanged.
6. Other tests that read the lite SOP were checked and pin unchanged text: `e425:204` (no C-C08 in lite), `e610`
   S2/S6 (lite visual example, no lite cut writer), `skill-manifest` (coord-04 watermark section, not lite),
   `subagent-templates:63,77,157`.

No file outside the ticket's allowed paths is needed, so no `## Added during build` scenario is appended.

## Cut

| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E619-01 | qa-engineer: write `test/e619-lite-post-split.test.mjs` covering S1–S3 against the raw lite SOP and the served `teamwork-lite` prompt; list the red tests in `qa_reports/expected-red_e619-lite-post-split.txt` | none | 1 | `test/e619-lite-post-split.test.mjs` |
| T-E619-02 | qa-engineer: re-baselines per Test impact: delete e164-e167 AC6 Cut-Approval-Gate pin; e410 drop the two lite rows, AC3 count 13 → 11 with one re-pin comment; e437 delete site 11 test and drop the lite assertion from the three-paths test; context-budget AC2 lean cap to the size measured on a scratch copy with changes 1–5 applied, one E619 history line (red until T-E619-03; list it in the expected-red file) | T-E619-01 | 4 | `test/e164-e167-content.test.mjs`, `test/e410-task-alias-content-tail.test.mjs`, `test/e437-repo-only-paths.test.mjs`, `test/context-budget.test.mjs` |
| T-E619-03 | sr-engineer: lite SOP Context changes 1–5 (step 3 `≥ 2 source files`, neutral config-option example, Hard-rules bullet "Ticket cuts go to `/teamwork`.", delete `## Subagent Reply Watermark Validation`, `## Watermark` section with change 5's line) | T-E619-02 | 1 | `content/skill-coordinator-lite.md` |
