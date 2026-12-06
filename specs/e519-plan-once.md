# e519-plan-once

## Problem Statement
A `wave-done` run that starts at the integrator-open step with every fact met computes `planAfterWave` at
`tools/conductor.ts:731`. When that plan opens no later wave, the run goes on to `closeFinished` (`:741`) and computes
`planAfterWave` again at `:742`. No fetch happens between the two calls (the one fetch is at `:674`) and
`closeFinished` only closes lane windows, so the second call reads the same manifest and finish records again: three
manifest reads (`manifestIn` once, the plan twice) and, when later waves exist, two `git ls-tree .current/history/`
calls. The run should reuse the first plan; behaviour and output do not change (rulings R4, R10 in
`docs/discussions/2026-12-06-wave8-followups.md`).

## User Stories
- As a conductor operator, I want the last `wave-done` step to compute the after-wave plan once, so that the run does
  no redundant git reads of the target branch.

## Acceptance Criteria
Ticket: docs/tickets/E519.md

Scenarios: S1, S2, S3.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string is introduced or changed; output stays byte-identical (ticket S1, S3) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any other repeated read in the conductor.
- The order of `closeFinished` and the plan.
- Passing the text `manifestIn` read into `planAfterWave` (R10: the manifest is still read twice, once by
  `manifestIn` and once by the plan).
- The `wave-closed` start path, which already computes the plan once (`:742` only) and keeps doing so.

## Dependencies / Prerequisites
- Rulings R4 and R10 (`docs/discussions/2026-12-06-wave8-followups.md`) are binding and not reopened.
- Classification: non-design (no `design/e519-plan-once.md`; Visual Structural Assertions omitted), no schema change,
  feature dispatch mode (v5 chain: qa-engineer writes the scenario tests and
  `qa_reports/expected-red_e519-plan-once.txt` first; sr-engineer builds to them without editing them; code-reviewer
  judges, writes PASS and completes tasks). Routed to qa-engineer, not architect: one module, no data model, no API.
- Resource Audit: the ticket and manifest carry no external reference (no URL, Figma, JIRA); every cited path is in
  this repo. `external_refs` omitted.
- Question Batch: zero clarifications. Ambiguity Gate: clear.
- Cut approval: manifest tier (Constitution §3.1); the coordinator records `cut_approved` after the integrator mailbox
  pre-review. PM does not set it.
- PM probe (`node scripts/test-lock.mjs -- npm test` at the lane base `21999284`, 2026-12-06): exit 0, 5340/5343
  pass, 0 fail, 3 skipped. Red tests: none. That matches the ticket's test-impact check (readers
  `test/e515-handover.test.mjs`, `test/e466-wave-done.test.mjs` and `test/e490-wave-done-host.test.mjs` are expected
  to stay unchanged), and the probe found no new red. No re-baseline is needed.

## Gate Summary
| gate | result |
|---|---|
| Visual State-Count Split | not triggered (non-design) |
| Geometric-Density Split | not triggered (non-design) |
| Parallel-Lane Cut | not triggered: one file of behaviour, already its own lane |
| Scope Decision | `single-feature` |
| Resource Audit | zero external refs |
| Question Batch | zero questions |
| Ambiguity | clear |
| Cut-Approval | manifest tier; no option for the human to choose; no needs-human-ruling item |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E519-01 | qa-engineer: write S1 and S3 as tests with a git runner that counts its calls (manifest `git cat-file` reads on the target branch = 2; `git ls-tree` on exactly `.current/history/` = 1 in S3; exact output lines); record the red ones in `qa_reports/expected-red_e519-plan-once.txt`; S2 is the existing suites | none | 1 | `test/e519-plan-once.test.mjs` | — |
| T-E519-02 | sr-engineer: in `conductorWaveDone` reuse the `planAfterWave` result from the integrator-open branch at the post-`closeFinished` step instead of recomputing (wave-closed start still computes once); `npm run build`; S1, S3 tests green and the S2 command green (S1–S3) | T-E519-01 | 3 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
