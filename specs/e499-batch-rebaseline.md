# e499-batch-rebaseline

## Problem Statement
A batch lane stops whenever its work needs a file outside its ticket's allowed paths, and the integrator sends
every marked test missing from the allowed paths back to the ticket's author. Most such tests only compare a fixed
value the ticket moves (a line count, an allow-list, a golden file, a frozen hash), so each one now stops a lane for
a person although the fix is mechanical. Rulings R1–R4, R6, R13, R14 and R16–R18 of
`docs/discussions/2026-12-02-pin-rebaseline-no-stop.md` make such a re-baseline not a stop. This feature writes that
rule into agc's shared documents (ticket format, lane protocol, integrator, PM and code-reviewer SOPs) and corrects
the constitution's Manifest tier condition (3) wording per R5, then re-baselines the tests that freeze those texts.

## User Stories
- As a batch lane, I want a test that only needs a re-baseline to be updated in the lane, so that the lane does not stop for a person over a mechanical change.
- As an integrator, I want to note such a test in the lane's scope-cut cell instead of sending it back, so that the wave table still matches and Stage 2 does not halt.
- As a code reviewer, I want the three re-baseline conditions written in my SOP, so that I can tell a real re-baseline from a loosened test.

## Acceptance Criteria
Ticket: docs/tickets/E499.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8. The ticket file is the contract; no scenario is added at the cut (every
test the edits turn red is already in the ticket's allowed paths; see Dependencies note 1).

| scenario | task(s) | proof |
|---|---|---|
| S1 — ticket format states the re-baseline exception | T-E499-01a1 (test), T-E499-02a (text) | `node --test test/e499-*.test.mjs` |
| S2 — lane protocol states it for batch lanes | T-E499-01a1, T-E499-02a | `node --test test/e499-*.test.mjs` |
| S3 — integrator notes the test in the scope cut | T-E499-01a1, T-E499-02a | `node --test test/e499-*.test.mjs` |
| S4 — PM adds the scenario before the cut check | T-E499-01a1, T-E499-02b | `node --test test/e499-*.test.mjs` |
| S5 — code reviewer checks the three conditions | T-E499-01a1, T-E499-02b | `node --test test/e499-*.test.mjs` |
| S6 — Manifest tier condition matches the tool | T-E499-01a1, T-E499-02b | `node --test test/e499-*.test.mjs` |
| S7 — pinned copies, budgets and goldens re-baselined | T-E499-01a1 and T-E499-01a2 (re-pins), T-E499-01b (goldens + caps), T-E499-02a, T-E499-02b | the ticket's own S7 verification command |
| S8 — ticket format document still stands alone | T-E499-02a | the ticket's own S8 verification command |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| tf.rebaseline | verbatim from the ticket, with its placement and backtick notes | docs/tickets/E499.md Copy / Strings `tf.rebaseline` |
| lp.rebaseline | verbatim from the ticket, with its placement and backtick notes | docs/tickets/E499.md Copy / Strings `lp.rebaseline` |
| lp.override | `它指名覆寫四處` → `它指名覆寫五處`, plus the inserted clause, verbatim from the ticket | docs/tickets/E499.md Copy / Strings `lp.override` |
| int.rebaseline | verbatim from the ticket, with its placement and backtick/italic notes | docs/tickets/E499.md Copy / Strings `int.rebaseline` |
| pm.rebaseline | verbatim from the ticket, with its placement and backtick notes | docs/tickets/E499.md Copy / Strings `pm.rebaseline` |
| cr.rebaseline | verbatim from the ticket, with its placement and backtick notes | docs/tickets/E499.md Copy / Strings `cr.rebaseline` |
| const.cut | `(every file the cut names is in that row's owned set or is reported as a re-baseline)` | docs/tickets/E499.md Copy / Strings `const.cut` |

The ticket file is the single copy of each string; do not retype them here or in tests from this spec.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The fan-out check tool's matching behaviour (`fanout.mjs check` / `check --cut`): E500.
- Integrator Stage 1 step 4, the merge-time checks and the shared-artifact rule of the lane protocol (unchanged).
- The qa-engineer SOP; any PM SOP change beyond `pm.rebaseline`; reducing the number of pinned tests.
- Pinning the total line count of `docs/lane-protocol.md` (lane row scope cut, R6).
- Editing any test outside the owned set, including `test/e516-spec-workshop-git-grant.test.mjs` (see note 2).

## Dependencies / Prerequisites
- E492, E500, E513, E514, E516 are merged on this lane's base (wave 5 of `specs/fanout-merged-waves.md`). Lane
  `e499` owns the compose goldens and `test/context-budget.test.mjs` for wave 5.
- No design file; mode = no-design. Visual Structural Assertions omitted. No external refs beyond in-repo files.
- Test-impact check done at the cut by applying the six ticket edits to a scratch copy of HEAD and running
  `npm test`; failures that also occur on an unedited scratch copy (no `.git`: agc-adapters E104(ii),
  check-md-tables real corpus, e234 AC16, e258b AC14, e295 AC12, e299 real corpus, e513 S12, release-staging
  Partition) are environment-only and not part of this cut.
- Pre-build constraints (carry into every hop):
  1. Tests the edits turn red, all in the owned set, each needing only a re-baseline to the new text:
     `test/e425-stop-ticket-batch.test.mjs` AC1 (the `它指名覆寫四處` subsection sentence), AC2 (Manifest-tier line
     byte-unchanged, both arms), AC6 (whole *Batch summary* section); `test/e428-tracker-mirror.test.mjs` AC5 and
     AC12 (frozen hash of `docs/ticket-format.md`); `test/e482-integrator-test-impact.test.mjs` S1 (step 1 tail);
     `test/e497-raw-text-tests.test.mjs` S2 (step 1 = head + sop.int + tail; re-pin per R5 so the line is head +
     sop.int + tail + `int.rebaseline`); `test/e118-reviewer-ac-completeness.test.mjs` AC7 (code-reviewer growth
     cap, raise by exactly the bytes added); `test/context-budget.test.mjs` skill-pm cap and the three AC8 caps
     (design-arm constitution, teamwork bundle, non-design constitution); `test/compose-equivalence.test.mjs` via
     six goldens: `build-full-nondesign.txt`, `build-full-design.txt`, `build-full-nondesign-fd.txt`,
     `build-full-design-fd.txt`, `hook-full.txt`, `constitution-monolith.txt`. A re-baseline keeps each
     assertion's kind and subject and only moves the expected value.
  2. `test/e516-spec-workshop-git-grant.test.mjs` S5 (outside the owned set) reads the three AC8 caps by title and
     requires title number == assertion number == measured size. Set each raised cap EXACTLY to its measured value
     in both title and assertion (zero headroom) and record each raise in the file's bump history; then e516 S5
     stays green without an edit. Keep titles and caps in sync (`test/e269-budget-title-sync`).
  3. `scripts/capture-constitution-golden.mjs` writes the checkout's absolute path into the `build-*` goldens;
     replace it with `<AGC_INSTALL_ROOT>` in each regenerated golden (wave 4 e514 precedent). Goldens not listed in
     note 1 (lite arms, `hook-lite.txt`, `skill-coordinator-monolith.txt`) stay byte-identical.
  4. S4 and S6: `content/skill-pm.md` and `content/const-08-chain-31-mid.md` keep their line counts (append on
     the same line). `docs/ticket-format.md` wraps prose: the inserted text may re-wrap lines; tests compare with
     whitespace normalized, not by line.
  5. New text cites no path that exists only in this repository and no bare ticket id (`content/**` ships to
     every adopter; `test/e428` AC12 scans added lines).
- Expected-red: T-E499-01a1's S1–S6 tests and re-pins, T-E499-01a2's re-pins, and T-E499-01b's regenerated goldens and
  raised caps, are red until T-E499-02a and T-E499-02b land the text; qa-engineer lists them in `qa_reports/expected-red_e499-batch-rebaseline.txt` and
  computes goldens and caps from the ticket's verbatim text on a scratch copy (`agc trial`) without writing the six
  edited files.
- Stop conditions (batch lane): a test outside the owned set turns red and is not a pure re-baseline, or is owned by
  another wave-5 lane (e507), or is named in the forbidden cell → `status: Blocked` with the test name.
- Task size (budget ≤ 5 files per task): T-E499-01b exceeds it because the six goldens come from one script run
  (wave 2 e516 / wave 4 e514 precedent); every other task is within it.
- Cut amendment: amended at integrator cut pre-review (mailbox to-lane#1): T-E499-01a and T-E499-02 (6 files each,
  over budget) are voided and split into T-E499-01a1 / T-E499-01a2 and T-E499-02a / T-E499-02b; T-E499-01b's
  depends_on is updated in place from T-E499-01a to T-E499-01a1, T-E499-01a2.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E499-01a1 | qa-engineer: write S1–S6 as tests in `test/e499-*.test.mjs`; re-pin e425 AC1/AC2/AC6 and the e428 AC5/AC12 hash to the new text; list all in the expected-red manifest | none | 3 | `test/e499-*.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e428-tracker-mirror.test.mjs` | — |
| T-E499-01a2 | qa-engineer: re-pin e482 S1, e497 S2 (per R5) and the e118 AC7 cap (exact bytes added); add them to the expected-red manifest | none | 3 | `test/e482-integrator-test-impact.test.mjs`、`test/e497-raw-text-tests.test.mjs`、`test/e118-reviewer-ac-completeness.test.mjs` | — |
| T-E499-01b | qa-engineer: regenerate the six compose goldens (`<AGC_INSTALL_ROOT>` placeholder; `skill-coordinator-monolith.txt` stays byte-identical) and re-measure the skill-pm and three AC8 context-budget caps (title == assertion == measured, bump history); add them to the expected-red manifest | T-E499-01a1, T-E499-01a2 | 7 | `test/fixtures/compose-golden/*`、`test/context-budget.test.mjs` | — |
| T-E499-02a | sr-engineer: apply `tf.rebaseline`, `lp.rebaseline`, `lp.override`, `int.rebaseline` verbatim from the ticket at their anchors | T-E499-01a1, T-E499-01a2, T-E499-01b | 3 | `docs/ticket-format.md`、`docs/lane-protocol.md`、`content/skill-integrator.md` | — |
| T-E499-02b | sr-engineer: apply `pm.rebaseline`, `cr.rebaseline`, `const.cut` verbatim from the ticket at their anchors (same line counts) | T-E499-01a1, T-E499-01a2, T-E499-01b | 3 | `content/skill-pm.md`、`content/skill-code-reviewer.md`、`content/const-08-chain-31-mid.md` | — |
