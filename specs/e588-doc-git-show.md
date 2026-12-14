# e588-doc-git-show

Ticket: docs/tickets/E588.md

## Problem Statement

E586 (wave 2) deletes the files under `specs/` that existed at `daa628f2`. Several current docs still point at
those files. The agent map cites three specs as Instance or example (`docs/agent-map.md:138-140`), and E586's
deletion would make `check:agent-map` fail on `:138`. Four other docs carry "full design in this spec"
pointers that would be left dangling (`docs/architecture.md:254`, `:285`;
`docs/qa-flow-enforcement-architecture.md:5`, `:193`, `:588`, `:749`; `docs/schema-versions.md:4-5`). Rulings R10
and R11 of `docs/discussions/2026-12-14-specs-research-cleanup.md` decide the fix. The map's three citations
take the `git show <sha>:<path>` form already used at `:130`. The other pointers are deleted, and each sentence
is reworded so it still reads without the pointer.

## User Stories

- As a reader of the agent map, I want each spec citation to resolve after E586 deletes `specs/`, so that every
  Instance in the map can still be opened.
- As a reader of the current docs, I want no pointer to a spec that no longer exists, so that every sentence I
  read is complete and true.
- As the E586 lane, I want `check:agent-map` to stay green after my deletion, so that wave 2 is not blocked.

## Acceptance Criteria

Ticket: docs/tickets/E588.md

Scenarios: S1, S2, S3, S4. Each one carries its own `command` verification line in the ticket file, and
code-reviewer runs it word for word at judge time. No scenario is added under `## Added during build`.

## Copy / Strings

These are the doc text edits. The exact wording below is the target. sr-engineer may make only the minimal
punctuation adjustment needed so that the surrounding markdown still parses. Pinned by the ticket's
R10/R11 wording, the `git show` form at `docs/agent-map.md:130`, and the shas from `git log -1 --format=%h -- <path>`
(checked at cut time: `8b5ab4ed`, `6dc9abe9`, `8f308947`).

| string id | exact text (quote verbatim) | source |
|---|---|---|
| map.138 | `` a Mechanism block (`git show 8b5ab4ed:specs/e552-resume-ruled-ticket.md`, lines 26, 91). `` replaces `` a Mechanism block (`specs/e552-resume-ruled-ticket.md:26,91`). `` | ticket E588 Context R10 |
| map.139 | `` Instance: `git show 6dc9abe9:specs/e560-agent-map-content.md`. `` replaces `` Instance: `specs/e560-agent-map-content.md`. `` | ticket E588 Context R10 |
| map.140 | `` Instance: `git show 8f308947:specs/e443b-lane-launcher-architecture.md`. `` replaces `` Instance: `specs/e443b-lane-launcher-architecture.md`. `` | ticket E588 Context R10 |
| arch.254 | delete the sentence `Full design: [specs/subagent-dispatch.md](../specs/subagent-dispatch.md), [specs/subagent-short-names.md](../specs/subagent-short-names.md).`. The line then reads `... so **re-copy after upgrading templates**. The README's *Install* section carries the same copy step.` | ticket E588 Context R11 |
| arch.285 | delete the line `Full design: \`specs/rag-lifecycle-automation.md\`.` and the blank line before it. The RAG bullet list then ends the subsection | ticket E588 Context R11 |
| qaflow.5 | `Implementation blueprint for the QA-flow enforcement feature. Sr-engineer` replaces `` Implementation blueprint for `specs/qa-flow-enforcement.md`. Sr-engineer `` | ticket E588 Context R11 |
| qaflow.193 | `(conditional precedence rule, originated v3.47.0 — backlog C1; mechanism superseded v3.55.0 — backlog C9; narrowed E435)` replaces the parenthetical that carries the three spec citations and `AC-4`. `AC-4` is dropped because it names an AC of the deleted spec | ticket E588 Context R11 |
| qaflow.588 | `` > Feature: `server-scope-decision-gate` (v3.30.0 proposed). `` replaces the same line ending in `` Spec: `specs/server-scope-decision-gate.md`. `` | ticket E588 Context R11 |
| qaflow.749 | delete the quoted-hint line `"See specs/server-scope-decision-gate.md.";`. The previous line, 748, ends in `no-design.";` instead of `no-design. " +`, which matches the live hint after E448 | ticket E588 Context R11 |
| schema.4-5 | `to ship a new version.` ends the paragraph. The sentence `` Design background: `specs/schema-versioning.md` and `specs/schema-versioning-architecture.md`. `` is deleted | ticket E588 Context R11 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `docs/architecture.md:280`: `specs/PRD.md` is a path the server probes (`prompts/build.ts:326`), not a pointer.
- Placeholder paths such as `specs/<feature>.md`, `specs/<feature>-architecture.md` and `specs/fanout-<id>.md`.
- Historical records: `CHANGELOG.md`, `docs/discussions/**`, `docs/tickets/**` and `.current/history/**`.
- The Rulings index lines of `docs/agent-map.md` (240-263), and every map line other than 138-140.
- Spec pointers in code and test comments (R5), `content/**` and `tools/registry.ts` (E587), and the deletion of `specs/` itself (E586).
- Release bookkeeping (backlog done-mark, CHANGELOG) belongs to the wave integrator (5c) or release-engineer, not this chain.

## Dependencies / Prerequisites

- None blocking. This is wave 1 of `specs/fanout-specs-research-cleanup.md`. E586 (wave 2) depends on this ticket.
- `docs/agent-map.md` belongs only to this lane in wave 1, and `npm run agent-map` is not run. The map's
  line count must stay the same, so its section line ranges (the architecture map index) do not move. Each edit
  changes text within a line, and no line is added or removed. Pending E584 also touches the map, but in a
  different wave.
- `docs/qa-flow-enforcement-architecture.md` is read by `scripts/check-transitions-sync.mjs` at `postbuild`.
  The edited lines (5, 193, 588, 748-749) are outside the transition matrix it parses, and S4 (`npm run build`)
  confirms this.
- No test pins the edited doc text. `grep -rn` over `test/` and `scripts/` finds these spec paths only in code
  comments. `test/visual-evidence-gate.test.mjs:608` checks the *assembled code* hint, not the doc.
  `test/e437-repo-only-paths.test.mjs` and `test/e539-dockerfile-sources.test.mjs` name the doc file but not
  these lines.
- Testing decision: the four scenarios are all `command` verifications, and `test/**` is forbidden for this lane.
  So qa-engineer writes **no new test file**. code-reviewer verifies S1-S4 by running the ticket's own commands at
  judge time (AC Execution Log). qa-engineer still writes `qa_reports/expected-red_e588-doc-git-show.txt`. Before
  the build, S1 and S3 are red, but they are commands and not `node --test` tests, so the manifest has zero entries:
  it holds a comment line stating "no expected reds". `scripts/check-scenario-tests.mjs` checks only `test`
  verifications, so it is a no-op for this ticket.
- Route: pm → qa-engineer → sr-engineer → code-reviewer. There is no architect: one module, no data model, no API.
- External references: none. The resource-audit grep over the ticket, the manifest rows and the target lines
  hits only repo-internal paths and commit shas. The only link in the edited text is the relative link at
  `docs/architecture.md:254`, which is being deleted.

### PM probe

`node scripts/test-lock.mjs -- npm test` on the lane branch at the cut (before any edit): see the Gate Summary below.

## Gate Summary

- Visual State-Count Split / Geometric-Density Split: not triggered (no design).
- Parallel-Lane Cut: not triggered. This is one lane of an approved fan-out, and the four files are edited by one serial chain.
- Scope Decision: `single-feature`. The rationale is one ticket, four doc files, and text-only edits.
- Resource Audit: zero external refs, so `external_refs` is omitted.
- Question Batch: zero questions. The ticket and the manifest scope cut decide every edit, and the exact wording is in Copy / Strings.
- Ambiguity: none.
- Cut-Approval: Constitution §3.1 manifest tier (`specs/fanout-specs-research-cleanup.md`, Decisions 2026-12-14 人類 row). The coordinator sets `cut_approved` after the integrator pre-review.
- PM probe (full suite, pre-edit): `node scripts/test-lock.mjs -- npm test` exit 0: 5392 tests, 5389 pass, 0 fail, 3 skipped. No red test in any file, so there is no per-file red list.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E588 | Map lines 138-140 cite specs via `git show <sha>:` (R10); delete spec pointers in architecture, qa-flow-enforcement-architecture and schema-versions docs (R11); S1-S4 | none | 4 | `docs/agent-map.md`, `docs/architecture.md`, `docs/qa-flow-enforcement-architecture.md`, `docs/schema-versions.md` | — |

## Tasks

- T-E588-01 [P0] qa-engineer: write no new test file (S1-S4 are ticket `command` verifications and `test/**` is forbidden). Write `qa_reports/expected-red_e588-doc-git-show.txt` with zero entries and a `#` line stating that there are no expected reds. Record the testing decision in `qa_reports/`. | depends_on: none
- T-E588-02 [P0] sr-engineer: rewrite `docs/agent-map.md` lines 138, 139 and 140 to the `git show` citations (map.138-140). Keep the line count and positions unchanged. Implements S1 and S2. Verify with the S1 command and `npm run check:agent-map`. | depends_on: T-E588-01
- T-E588-03 [P0] sr-engineer: delete the spec pointers and reword the sentences in `docs/architecture.md` (254, 285), `docs/qa-flow-enforcement-architecture.md` (5, 193, 588, 748-749) and `docs/schema-versions.md` (4-5), per Copy / Strings. Implements S3 and S4. Verify with the S3 command and `npm run build`. | depends_on: T-E588-01
