# e592-fold-lease-scope-codes

## Problem Statement
Two gate codes have never fired in any measured workspace and duplicate a neighbouring rejection.
`LEASE_OVERRIDE_AUDIT_MISSING` is raised only inside the lease-held branch, where the same write without an
override already gets `FEATURE_LEASE_HELD`; `SCOPE_DECISION_REQUIRED` guards the same build-entry edge from the
same predecessor as `CUT_APPROVAL_REQUIRED`. Rulings R6 (as amended by R18), R7, R19 and R20 fold both into their
neighbours: an unaudited lease override gets `FEATURE_LEASE_HELD` with a hint naming the missing
`lease-override:` note, and the cut-approval step also requires the scope decision on a design-armed build entry
(one rejection naming both when both are missing). `GATE_REGISTRY` goes 32 → 30, the pipeline 17 → 16 steps, and
the served text and docs follow.

## User Stories
- As a PM entering build on a design-armed feature, I want one `CUT_APPROVAL_REQUIRED` rejection that names
  everything missing (cut approval, scope decision), so that I clear the build-entry edge in one retry.
- As a coordinator attempting a lease override, I want an unaudited override to get the ordinary
  `FEATURE_LEASE_HELD` rejection with a hint naming the missing `lease-override:` note, so that there is one lease
  code to learn.
- As a maintainer reading the registry, I want no code that cannot fire on its own, so that the registry, the
  retro tooling and the docs describe gates that exist.

## Acceptance Criteria
Ticket: docs/tickets/E592.md

- S0 — Both records missing give one rejection naming both
- S1 — An override without the note gets the lease rejection
- S2 — An audited override still passes
- S3 — A design-armed cut without a scope decision is a cut-approval rejection
- S4 — Either scope record clears it
- S5 — Non-design work is untouched
- S6 — The two codes are gone everywhere
- S7 — The architecture map stays consistent
- S8 — The E591 registry-count pin follows the new count (Added during build, re-baseline)
- S9 — The const-08 line-count pin follows the folded bullet (Added during build, re-baseline)
- S10 — The frozen Cut-Approval Gate line follows the folded bullet (Added during build, re-baseline)

Scenario → task mapping (implementation task first, then the test task that pins it):

| scenario | implementation task | test task |
|---|---|---|
| S0, S3, S4, S5 | T-E592-07 (orchestrator cut-approval step) | T-E592-01, T-E592-02 |
| S1, S2 | T-E592-07 (orchestrator lease step), T-E592-06 (`gates/lease-override.ts` comment) | T-E592-01, T-E592-02 |
| S6 | T-E592-06 (registry, union), T-E592-07 (pipeline, tool descriptions, build), T-E592-08 (content) | T-E592-01, T-E592-03, T-E592-04, T-E592-05 |
| S7 | T-E592-09 (docs + `npm run agent-map`) | command `npm run check:agent-map` (code-reviewer runs it) |
| S8, S9 | T-E592-06 / T-E592-08 (the change that moves the pin) | T-E592-05 |
| S10 | T-E592-08 | T-E592-12 |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| lease.hint.unaudited | `FEATURE_LEASE_HELD` hint gains a clause naming the missing `lease-override:` first note (`pending_notes[0]`); wording the builder's | docs/tickets/E592.md ## Context, change point 1; ruling R6/R18 |
| cut.hint.scope | `CUT_APPROVAL_REQUIRED` hint names the scope decision (`.current/feature-split.md` or `scope_decision: single-feature`) when it is the missing record; wording the builder's | docs/tickets/E592.md change point 2, S3 |
| cut.hint.both | with both records missing, one `CUT_APPROVAL_REQUIRED` hint naming both the cut approval and the scope decision | docs/tickets/E592.md S0; ruling R20 |
| const08.cut-bullet | the Cut-Approval Gate bullet in `content/const-08-chain-31-mid.md` absorbs the scope-decision requirement (design-armed only), states it is file-mode only, keeps the WHEN/DO/ELSE form | docs/tickets/E592.md change point 4 |
| const08.lease-else | the Lease-Override ELSE clause names no separate code | docs/tickets/E592.md change point 4 |
| const08.resume-line | "The Cut-Approval Gate does not arm on the resume edge" (one gate named) | docs/tickets/E592.md change point 4 |
| skillpm.scope-row | Scope Decision Gate row keeps its heading and names `CUT_APPROVAL_REQUIRED` | docs/tickets/E592.md change point 4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `DISPATCH_PIN_TIER_REJECTED` (kept, R19); `EXTERNAL_REFS_UNRESOLVED` (kept, R9); the visual codes (E420).
- A scope-decision check in SQLite/HTTP mode (dropped with the step, accepted in R7).
- History documents (retros, discussions, `CHANGELOG.md`, `docs/backlog.md`, `docs/prompt-audit-2026-11-02.md`).
  `docs/qa-flow-enforcement-architecture.md:313` also says "17-step" but is outside allowed paths and no test reads
  it; recorded here as a follow-up observation, not edited.
- `scripts/capture-constitution-golden.mjs` (run, not edited); `bin/**`, `scripts/**`, other `content/**`, other goldens.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
- Fan-out manifest `specs/fanout-e591-e593.md`, lane e592, wave 2, depends on e591 and e593 (both merged at base
  `9bd4eedb`); approval column empty (manifest tier). Rulings R6, R7, R18, R19, R20 of
  `docs/discussions/2026-12-14-gate-retro-followups.md`.
- No schema change: the change only removes two gate codes and one pipeline step. `scope_decision` and
  `lease_override` stay as tool fields; no handoff/tasks/SQLite/config `schema_version` moves. Not design-armed.
- No external references (Resource Audit: the ticket cites repository paths only).
- Ticket line numbers predate the wave-1 merge in places (e.g. the map's role lines sit at `:158`/`:167`/`:183`,
  the handoff-types comment at `:98`); builders locate the edit sites by content, not by line number.
- Write-path constraints found by the PM probe (each turns a forbidden-path test red if missed):
  - The folded const-08 bullet must keep the forward pointer to `content/constitution-rationale.md` (today on
    line 1, "Why these §3.1 gates exist: …"); `test/compose-equivalence.test.mjs` requires const-08 or const-11
    to mention it.
  - The const-08 Manifest-tier line stays byte-unchanged and the Batch-lane sub-bullet (C-C08) stays directly
    after it (`test/e425-stop-ticket-batch.test.mjs` AC2).
  - `content/skill-pm.md` keeps the literal heading `Scope Decision Gate` (`test/context-budget.test.mjs:73`).
  - The `context-budget` anti-sweep sentinel that replaces `SCOPE_DECISION_REQUIRED` must be a phrase that sits in
    const-08 on both arms.
  - Every cap in `test/context-budget.test.mjs` that `test/e516-spec-workshop-git-grant.test.mjs` S5 and
    `test/e517-coord-batch-stop-lease.test.mjs` S3 re-measure is re-baselined to EXACTLY the measured size (title
    cap = asserted cap = measured, e517 S3 rule), with a new `// E592 re-baseline:` history line in the existing
    form; the `// E517 re-baseline:` line stays untouched.
- PM probe. Baseline: `node scripts/test-lock.mjs -- npm test` in the worktree, 5404/5407 pass, 3 skipped,
  0 fail. Probe: `node bin/agc-init.mjs trial` running a scratch script that applies an approximation of change
  points 1–4 (registry, union, pipeline, lease branch, scope folded into the cut-approval step, content edits;
  goldens and tests not touched), builds, and runs the whole suite: 62 failures. Per file:
  - In allowed paths, updated by qa-engineer (T-E592-02..05, T-E592-10..12):
    `test/context-budget.test.mjs` (AC6 anti-sweep sentinel); `test/e26-gate-stats.test.mjs` (R1, R2, U1, U2, D1,
    D2, T3b: count 32); `test/e308-single-source-tier-enum.test.mjs` (E303-AC12); `test/e35-pipeline-order.test.mjs`
    (4: 17 steps, order, codes, E591 step-index); `test/e419-retired-write-mechanisms.test.mjs` (AC2);
    `test/e424-per-scenario-acceptance.test.mjs` (AC11); `test/e431-test-first-server-path.test.mjs` (AC8, AC17);
    `test/e432-judge-report-checks.test.mjs` (AC14); `test/e433-test-first-rules.test.mjs` (AC9, AC12);
    `test/e434-reviewer-visual.test.mjs` (AC10, AC13); `test/e448-judge-evidence-checks.test.mjs` (AC3, AC19,
    AC20); `test/e453-served-text-v5.test.mjs` (AC25); `test/e462-stale-comments-wording.test.mjs` (AC1, AC4);
    `test/e509-batch-stop-lease.test.mjs` (R3, registry FEATURE_LEASE_HELD entry); `test/error-code-contract.test.mjs`
    (7: count 32, union 15, AC2 edge literals, doc-file mapping, AC3 allow-list, E308/AC3);
    `test/feature-lease.test.mjs` (E10-AC2a, AC2b, AC8a); `test/qa-flow.test.mjs` (C1-07 positive control);
    `test/visual-evidence-gate.test.mjs` (AC-4 x2, AC-8). Not red but in allowed paths, comment-only touch at
    qa-engineer's discretion: `test/cut-approval-gate.test.mjs`, `test/e128-*.test.mjs`.
  - Goldens (allowed), regenerated by `scripts/capture-constitution-golden.mjs`: `test/compose-equivalence.test.mjs`
    tests 249–252 (build-full-*), 254 (hook-full), 255 (constitution-monolith).
  - Forbidden paths, re-baseline only, added as ticket scenarios S8–S10 before `check --cut`:
    `test/e591-retire-visual-round.test.mjs` S1 (32 → 30), `test/e499-batch-rebaseline.test.mjs` S6
    (`CONST08_LINES_BEFORE` 13 → 12), `test/e425-stop-ticket-batch.test.mjs` AC2 (frozen `CUT_LINE`).
  - Forbidden paths, NOT edited, green once the allowed re-baselines land: `test/e516-spec-workshop-git-grant.test.mjs`
    S5 and `test/e517-coord-batch-stop-lease.test.mjs` S3 (cap = measured), `test/e573-capture-stand-in.test.mjs` S1
    (goldens regenerated), `test/compose-equivalence.test.mjs` 257 (forward pointer kept, constraint above).
  - Trial-copy artefacts (no `.git`, copy under the system temp directory), red in a pristine trial of the same
    files and green in the worktree baseline: `test/e522-check-doc-reads.test.mjs` x4,
    `test/e538-no-doc-reads.test.mjs` x2, `test/release-staging.test.mjs` E66 partition.
- Chain: v5 — qa-engineer writes the S0–S6 tests and updates the pins first, and writes
  `qa_reports/expected-red_e592-fold-lease-scope-codes.txt`; sr-engineer builds and does not edit qa's tests;
  the golden / budget / frozen-line re-baselines that depend on the final served text come back to qa-engineer
  via an sr-engineer return (T-E592-10..12); code-reviewer judges, runs S7's command, writes PASS.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E592-01 | qa-engineer: new e592 test file, S0–S6 (S0–S5 behaviour through tw_update_state in file mode; S6 registry 30, pipeline 16, no code in dist/ or content/*.md); expected-red manifest | none | 1 | `test/e592-fold-lease-scope-codes.test.mjs` | — |
| T-E592-02 | qa-engineer: behaviour tests that assert the removed codes move to the folded rejections (S0–S5) | T-E592-01 | 5 | `test/feature-lease.test.mjs`, `test/qa-flow.test.mjs`, `test/e431-test-first-server-path.test.mjs`, `test/visual-evidence-gate.test.mjs`, `test/cut-approval-gate.test.mjs` | — |
| T-E592-03 | qa-engineer: count / sequence pins, part A (S6) | T-E592-01 | 5 | `test/e26-gate-stats.test.mjs`, `test/e308-single-source-tier-enum.test.mjs`, `test/e35-pipeline-order.test.mjs`, `test/e419-retired-write-mechanisms.test.mjs`, `test/e424-per-scenario-acceptance.test.mjs` | — |
| T-E592-04 | qa-engineer: count / whole-compare pins, part B (S6) | T-E592-01 | 5 | `test/e432-judge-report-checks.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e448-judge-evidence-checks.test.mjs`, `test/e462-stale-comments-wording.test.mjs` | — |
| T-E592-05 | qa-engineer: contract / served-code-set pins and the two count re-baselines (S6, S8, S9) | T-E592-01 | 5 | `test/e509-batch-stop-lease.test.mjs`, `test/error-code-contract.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e591-retire-visual-round.test.mjs`, `test/e499-batch-rebaseline.test.mjs` | — |
| T-E592-06 | sr-engineer: drop the two registry entries, union members and mapping rows; drop `SCOPE_DECISION_REQUIRED` from the `TransitionRejection` union; reword the predicate-module comments (S1, S2, S6) | T-E592-02, T-E592-03, T-E592-04, T-E592-05 | 5 | `gates/registry.ts`, `gates/lease-override.ts`, `gates/scope-decision.ts`, `gates/cut-approval.ts`, `tools/transitions.ts` | — |
| T-E592-07 | sr-engineer: orchestrator — unaudited override falls to `FEATURE_LEASE_HELD` with the note hint, FEATURE_LEASE codes list, remove pipeline step 2, cut-approval step also checks the design-armed scope decision (one rejection naming both); tool descriptions and the handoff-types comment; `npm run build` (S0–S6) | T-E592-06 | 3 | `tools/handoff-orchestrator.ts`, `tools/registry.ts`, `tools/handoff-types.ts`, `dist/gates/*`, `dist/tools/*` | — |
| T-E592-08 | sr-engineer: served text — const-08 bullets 1/2/7/10 (fold, keep the rationale pointer), skill-pm Scope Decision row, rationale paragraph (S6, S9, S10) | T-E592-07 | 3 | `content/const-08-chain-31-mid.md`, `content/skill-pm.md`, `content/constitution-rationale.md` | — |
| T-E592-09 | sr-engineer: docs — `npm run agent-map` + hand edits and moved citations, 17-step → 16-step, registry 32 → 30, architecture pipeline diagram; `npm run check:agent-map` (S7) | T-E592-08 | 5 | `docs/agent-map.md`, `docs/architecture.md`, `README.md`, `CLAUDE.md`, `CONTRIBUTING.md` | — |
| T-E592-10 | qa-engineer (sr-engineer return): regenerate the constitution goldens, part A, with `scripts/capture-constitution-golden.mjs` (S6) | T-E592-08 | 4 | `test/fixtures/compose-golden/constitution-monolith.txt`, `test/fixtures/compose-golden/hook-full.txt`, `test/fixtures/compose-golden/build-full-design.txt`, `test/fixtures/compose-golden/build-full-design-fd.txt` | — |
| T-E592-11 | qa-engineer (sr-engineer return): goldens part B from the same capture run (S6) | T-E592-10 | 2 | `test/fixtures/compose-golden/build-full-nondesign.txt`, `test/fixtures/compose-golden/build-full-nondesign-fd.txt` | — |
| T-E592-12 | qa-engineer (sr-engineer return): context-budget anti-sweep sentinel replacement and exact cap re-baselines (e516 S5 / e517 S3 rule); frozen `CUT_LINE` (S6, S10) | T-E592-08 | 2 | `test/context-budget.test.mjs`, `test/e425-stop-ticket-batch.test.mjs` | — |

## Gate Summary

| gate | result |
|---|---|
| Visual State-Count Split | not triggered — no design file |
| Geometric-Density Split Gate | not triggered — non-design feature |
| Parallel-Lane Cut | not triggered — already one lane of `specs/fanout-e591-e593.md`; serial within the lane |
| Scope Decision Gate | not gated (no design); `scope_decision: single-feature` recorded anyway |
| Resource Audit Gate | zero external references |
| Question Batch Gate | no-op — rulings R6/R7/R18/R19/R20 and the ticket fix every behaviour; hint wording is the builder's |
| Ambiguity Gate | clear |
| Cut-Approval Gate | cut presented inline; manifest tier — coordinator attests, PM does not set `cut_approved` |
| Manifest-Tier Self-Attestation | `fanout.mjs check --cut` run; schema change: none; design-armed: no; no option choice, no needs-human-ruling item |
