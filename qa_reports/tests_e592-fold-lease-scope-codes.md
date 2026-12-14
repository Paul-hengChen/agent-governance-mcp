# Tests — e592-fold-lease-scope-codes (qa-engineer, T-E592-01..05)

Ticket: `docs/tickets/E592.md` (S0–S10). Spec: `specs/e592-fold-lease-scope-codes.md`.
Placement: dispatch brief `Test-file placement` line — new file `test/e592-fold-lease-scope-codes.test.mjs`
(pre-authorized); every other edit is in a test file named by T-E592-02..05, plus the two ticket-authorized
out-of-owned re-baselines (`test/e591-retire-visual-round.test.mjs`, `test/e499-batch-rebaseline.test.mjs`).
Comment-only touches (allowed paths): `test/cut-approval-gate.test.mjs`, `test/e128-orchestrator-blocked-repair.test.mjs`.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S0 | test/e592-fold-lease-scope-codes.test.mjs | S0 — Both records missing give one rejection naming both |
| S1 | test/e592-fold-lease-scope-codes.test.mjs | S1 — An override without the note gets the lease rejection |
| S2 | test/e592-fold-lease-scope-codes.test.mjs | S2 — An audited override still passes |
| S3 | test/e592-fold-lease-scope-codes.test.mjs | S3 — A design-armed cut without a scope decision is a cut-approval rejection |
| S4 | test/e592-fold-lease-scope-codes.test.mjs | S4 — Either scope record clears it |
| S5 | test/e592-fold-lease-scope-codes.test.mjs | S5 — Non-design work is untouched |
| S6 | test/e592-fold-lease-scope-codes.test.mjs | S6 — The two codes are gone everywhere |
| S7 | command (judge runs it) | `npm run check:agent-map` — no test |
| S8 | test/e591-retire-visual-round.test.mjs | S1 — The code and the cap are gone (expected count 32 → 30; title unchanged) |
| S9 | test/e499-batch-rebaseline.test.mjs | S6 — The Manifest tier condition matches the tool: … (`CONST08_LINES_BEFORE` 13 → 12; title unchanged) |
| S10 | test/e425-stop-ticket-batch.test.mjs | AC2: … — NOT done here: T-E592-12, an sr-engineer return after T-E592-08 |

Ticket `Verification:` lines of S0–S6 now name the test (only those lines edited; `check-tickets` 0 problems).

Pins moved with the change (T-E592-02..05): feature-lease E10-AC2a/AC2b/AC8a, qa-flow C1-07 positive control,
e431 AC8/AC17, visual-evidence-gate AC-4 ×2 / AC-8, e26 R1/R2/U1/U2/D1/D2/T3b, e308 E303-AC12, e35 (16 steps,
order, codes, NON_JUDGE index 8 → 7), e419 AC2, e424 AC11, e432 AC14, e433 AC9/AC12, e434 AC10/AC13,
e448 HINT map/PIPELINE_NAMES/AC3/AC19/AC20, e462 AC1 mapping comment/AC4, e509 R3, error-code-contract
(count 30, union 14, AC2 edge codes, mapping 30 rows, count comments, AC3 allow-list, E308/AC3), e453 AC25.

## Open Interface Details

- **Hint markers.** S0/S3 require the `CUT_APPROVAL_REQUIRED` envelope `hint` to contain `scope_decision` and
  `.current/feature-split.md` when the scope decision is missing, and S0 also `cut_approved`. S1 requires the
  `FEATURE_LEASE_HELD` envelope `hint` to contain `lease-override:` and `pending_notes[0]`. Wording around those
  tokens stays the builder's (spec Copy `lease.hint.unaudited`, `cut.hint.scope`, `cut.hint.both`); the tokens are
  the field/file names the old hints already used, so a hint naming the record names them.
- **"Rejected once" (S0)** = the tool text starts `⛔ CUT_APPROVAL_REQUIRED\n` and carries exactly one `⛔`.
- **hintStatic of the neighbours stays byte-identical.** `FEATURE_LEASE_HELD` and `CUT_APPROVAL_REQUIRED`
  `hintStatic` are already pinned verbatim (e448 AC19, e509 R1); I kept those pins, so the added clauses are
  composed at the emit site (the lease branch already prefixes a dynamic part). Reason: it keeps the frozen
  registry hints and lets the hint vary by which record is missing.
- **Registry count comments (error-code-contract, E592 test).** Pinned to the shifted catalogue: "The 30-gate
  catalog", "---- orchestrator-json (codes 6-9)", "---- plain-text (codes 10-29)", "tool-boundary (code 30)",
  "14-member TransitionRejection[\"error\"] union", "9 additional handler-side"; the 32/15/10 forms must be gone.
- **Mapping comment.** e462 AC1 keeps the mapping comment byte-identical minus the three retired rows, except the
  `CUT_APPROVAL_REQUIRED` row's file list, which is free (its truth is checked against the quote sites by e434 AC10
  and error-code-contract).
- **Content code sets (e453 AC25).** Base sets minus the two codes; `skill-pm.md` additionally quotes
  `` `CUT_APPROVAL_REQUIRED` `` (spec Copy `skillpm.scope-row`: the row names it); in `constitution-rationale.md`
  `` `CUT_APPROVAL_REQUIRED` `` is optional.
- **error-code-contract AC2/AC3.** `EDGE_CHECKED_CODES` and `triggerEdgeCheckable` drop `SCOPE_DECISION_REQUIRED`;
  the `LEASE_OVERRIDE_AUDIT_MISSING` allow-list row is removed. If the builder rewrites `CUT_APPROVAL_REQUIRED`'s
  `armCondition` to name a camelCase predicate (e.g. `hasScopeDecision(...)`), its allow-list row would then be
  "both checked and allowlisted" — that is an sr → qa return, not an sr edit.
- **S6 scope.** "The composed constitution" is covered by scanning `content/*.md` (the composed text is a subset of
  it), along with `dist/**/*.{js,d.ts}`, the TypeScript sources outside `test/` and `index.ts`.
- **S9 count.** `CONST08_LINES_BEFORE = 12` is `split("\n").length` of the final const-08 (today 13 = 12 lines + the
  trailing newline); the fold removes one line. If T-E592-08 ends at another count, that is an sr → qa return.
- **Security smoke cases**: none apply — no new input field; `lease_override` / `scope_decision` keep their zod
  shapes (S1 covers the empty and wrong-prefix note).

## Red Reasons

- e592 S0, S3; qa-flow C1-07 positive control; e431 AC8; visual-evidence-gate AC-4 (envelope) — the armed build
  entry with no scope decision is still rejected `SCOPE_DECISION_REQUIRED` (pipeline step 2 not removed yet).
- e592 S1; feature-lease E10-AC2a, E10-AC2b — the unaudited override is still `LEASE_OVERRIDE_AUDIT_MISSING`.
- feature-lease E10-AC8a — const-08 still quotes `` `LEASE_OVERRIDE_AUDIT_MISSING` ``.
- e592 S6 — both codes still in the registry, the pipeline, dist, sources and content; registry 32, pipeline 17.
- visual-evidence-gate AC-4 (source), AC-8 — `gates/registry.ts`, the orchestrator and the union still name the code.
- e26 ×7, e308 E303-AC12, e419 AC2, e424 AC11, e431 AC17, e432 AC14, e433 AC9/AC12, e434 AC10/AC13, e448 AC3/AC20,
  e462 AC4, e509 R3, error-code-contract AC-1/AC-5 and E308/AC3, e591 S1 — `GATE_REGISTRY.length` is 32, not 30
  (and where pinned, the pipeline is 17 steps, not 16).
- e35 ×4 — the pipeline still has the SCOPE_DECISION_REQUIRED step and FEATURE_LEASE still lists the audit code.
- e462 AC1 — the mapping comment still has the SCOPE_DECISION_REQUIRED and LEASE_OVERRIDE_AUDIT_MISSING rows.
- error-code-contract DR-8 — the union still has 15 members (SCOPE_DECISION_REQUIRED); doc-file mapping — 32 rows;
  count comments — still 32 / 6-11 / 12-31 / 32 / 15 / 10; AC3 — LEASE_OVERRIDE_AUDIT_MISSING's triggerEdge and
  SCOPE_DECISION_REQUIRED's triggerEdge are now neither checked nor allowlisted until the entries leave.
- e453 AC25 — const-08, rationale and skill-pm still quote the folded codes; skill-pm does not quote
  `` `CUT_APPROVAL_REQUIRED` `` yet.
- e499 S6 — const-08 still has the separate Scope decision bullet (13, expected 12).

Already green and kept: e592 S2 (an audited override passes today), S4 (both scope records clear today), S5
(non-design build entry passes today) — behaviour that must survive the fold.

## Not mine now (sr-engineer return after T-E592-08)

T-E592-10/11 (compose goldens via `scripts/capture-constitution-golden.mjs`), T-E592-12 (context-budget anti-sweep
sentinel `SCOPE_DECISION_REQUIRED` + exact cap re-baselines; e425 frozen `CUT_LINE`). Those tests stay green at this
commit and turn red when T-E592-08 lands, which is expected and not on this manifest.

## CI Runnability

All tests run headless under `npm test` (temp workspaces under the OS temp dir, no network, no prompt).

## Round 2 — sr-engineer return (T-E592-10..12)

Branch acted on: the dispatch brief's `Test-file placement` line (six goldens, `test/context-budget.test.mjs`,
`test/e425-stop-ticket-batch.test.mjs`; no other test file).

- T-E592-10/11: `npm run build`, then `node scripts/capture-constitution-golden.mjs`. Exactly the six goldens
  moved (`constitution-monolith`, `hook-full`, `build-full-{design,design-fd,nondesign,nondesign-fd}`), each by the
  same three const-08 lines: the Scope decision gate bullet folded into the Cut-Approval Gate bullet, the
  Lease-Override ELSE clause naming no separate code, the Amend-Resume line naming one gate. The other six
  fixtures were byte-unchanged.
- T-E592-12, context-budget AC6: the `SCOPE_DECISION_REQUIRED` anti-sweep sentinel becomes
  `also record a scope decision` (const-08 Cut-Approval Gate bullet, both arms; still between the gated visual
  bullets).
- T-E592-12, caps (measured as e516 S5 / e517 S3 measure them; heading cap = asserted cap = measured, one
  `// E592 re-baseline:` comment each, the `// E517 re-baseline:` line untouched):
  - AC8 design-arm constitution `stripped`: 9727 → 9691 (-36)
  - AC8 teamwork bundle `bundle`: 20213 → 20177 (-36)
  - AC8 non-design constitution `nonDesign`: 7815 → 7779 (-36); design-only saving stays 1912
  - Unmoved: AC2 lean 6253 (lite composes no const-08), AC21 spec-workshop 2429.
- T-E592-12 / S10, e425 AC2: frozen `CUT_LINE` is the served folded Cut-Approval Gate line (taken from the
  regenerated golden), with an `E592 re-pin` comment; title and other assertions unchanged.

Open interface detail: the AC6 sentinel phrase is the one sr-engineer suggested; it sits on const-08 line 1, served
on both arms, and is the only phrase in the folded bullet that is specific to the scope decision.

Expected-red manifest rewritten: no reds at this commit (zero entries).
