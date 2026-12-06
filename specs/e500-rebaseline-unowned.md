# e500-rebaseline-unowned

## Problem Statement
A batch lane may re-baseline a test it does not own when a scenario under `## Added during build` in its own ticket
file runs that test (rulings R1–R3, R5, R10, R11, R15 in `docs/discussions/2026-12-02-pin-rebaseline-no-stop.md`).
The fan-out manifest tool still reports such a path as out of bounds, both in `check` at merge time and in
`check --cut` at the cut. A non-zero exit from `check --cut` fails condition (3) of the constitution's Manifest
tier, so the lane stops for a person. Both commands must let such a path through as a re-baseline, and keep every
negative case (another lane owns it, the forbidden cell names it exactly, only a substring match, a ticket file or
manifest path, a glob `touches` token, a failed ticket lookup, no ticket file to read).

## User Stories
- As a batch lane, I want `fanout.mjs check` to accept an unowned test that my added scenario runs, so that a re-baseline does not stop the lane for a person.
- As a batch lane PM, I want `fanout.mjs check --cut` to apply the same rule at the cut, so that the manifest tier stays open for a cut that names such a test.
- As an integrator, I want those paths listed on their own `re-baseline` lines, so that the code reviewer can see each one and check it against R1.

## Acceptance Criteria
Ticket: docs/tickets/E500.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14. The ticket has no `## Added during build`
section at cut time.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.rebaseline | `re-baseline (named by an added scenario): <path>` | docs/tickets/E500.md `## Copy / Strings` |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Rule text in the ticket format, the lane protocol, the integrator / code-reviewer / PM SOPs and the constitution (E499, wave 5).
- The forbidden-path check itself (unchanged).
- Telling shared generated files apart (R16): the code reviewer's call, not the tool's.
- Reopening any ruling in the discussion record.
- Release bookkeeping (version bump, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
- E492 (ticket depends on) and E503 (manifest `depends_on`) are on main at base `9b7f1be3`.
- Where the code lives (checked at cut): `scripts/fanout.mjs` only routes `check` to `runCheck` in
  `dist/tools/fanout-manifest.js`. `checkLane`, `ownTicketFiles`, `runCheckCut`, `checkCut`, `findGitEntry` and the
  raw config read (`knowledgeLocalIn`) all live in `tools/fanout-manifest.ts`. The added-scenario parse helpers
  in `tools/ticket-file.ts` and `lookupTicketFiles` may be imported read-only. Nothing outside the owned set has
  to be edited, so there is no batch-lane stop condition.
- `check --cut` reads the ticket directory from `.current/.config.json` raw (the `knowledgeLocalIn` pattern), not
  through `loadConfig` / `resolveTicketDir`, because those may make a migrating write.
- No external references: the only references are repository-relative paths (ticket, discussion record, manifest).
- Routing: one module changes (`tools/fanout-manifest.ts`), with no new data model and no cross-cutting API, so the
  next role is qa-engineer and architect is skipped.

### Build constraints (integrator test-impact check)
1. Keep the line directly above `HANDOFF_SUBITEMS` byte-for-byte (`test/e337-subitem-order.test.mjs`, lines 47–53).
2. Keep the doc comment and the bytes of `PROMPT_TEMPLATE_3B` (`test/e178a-integrator-role.test.mjs` 415–430, `test/e433-test-first-rules.test.mjs` 447–451, render golden).
3. The `parseCutSection` comment must keep the words "setext" and "homoglyph" (`test/e316-cut-heading-variants.test.mjs` 112–120).
4. Never write the double-dash `template` flag literal anywhere (`test/e343-render-pointer-guard.test.mjs` line 140).
5. Do not change existing test titles. Titles in the e471, e492 and e494 tests are quoted literally in completed tickets' Verification lines.
6. The done definition also runs `test/e503-*` (ticket review A4).
7. New text carries no absolute paths and no full host URLs (`test/e234-hygiene-scan`).
8. The comment on `runCheckCut` that says it reads only the two files is rewritten (R10). `check --cut` still runs no git.

## Done definition
- `npm run build` succeeds, and `dist/tools/fanout-manifest.*` is rebuilt and committed alongside the source.
- `node --test test/e500-*.test.mjs` passes, with S1–S13 each covered by at least one test whose title names the scenario id.
- S14: `node --test test/e471-ticket-bookkeeping.test.mjs test/e177a-check-cli.test.mjs test/e296-manifest-tier.test.mjs test/e178b-fanout-unmatched.test.mjs test/e178b-cut-prereview.test.mjs test/e390-check-recorded-base.test.mjs test/e316-cut-heading-variants.test.mjs test/e447-mode-off.test.mjs test/e447-cut-reseed.test.mjs` passes.
- `node --test test/e503-*.test.mjs` passes.
- `npm test` is fully green.
- The lane's diff is inside the `e500` 擁有 cell: `node scripts/fanout.mjs check specs/fanout-merged-waves.md e500` exits 0.

## Gate Summary
| gate | result |
|---|---|
| Visual State-Count Split | not triggered (no design file) |
| Geometric-Density Split Gate | not triggered (non-design) |
| Parallel-Lane Cut | not triggered: one ticket, one module, serial |
| Scope Decision Gate | `scope_decision: single-feature` recorded on the routing write |
| Resource Audit Gate | zero external references; `external_refs` omitted |
| Question Batch Gate | no-op: the ticket and rulings R5/R10/R11/R15 decide every case |
| Ambiguity Gate | clear |
| Cut-Approval Gate | cut presented below; `cut_approved` not set by PM (Task-dispatched) |
| Manifest-Tier Self-Attestation | `fanout.mjs check --cut` run; exit code quoted in the PM reply |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E500 | `fanout check` and `check --cut` let a changed path through as a re-baseline when this lane's own added scenario names it, no same-wave lane owns it and the forbidden cell does not name it exactly (S1–S14) | E492, e503 | 4 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.js`, `dist/tools/fanout-manifest.d.ts`, `dist/tools/fanout-manifest.js.map`, `dist/tools/fanout-manifest.d.ts.map`, `test/e500-*.test.mjs` | — |
