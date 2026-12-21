# Tests — e641-stale-test-cleanup-shard

## Scenario → Test Map

All six scenarios are `command` scenarios (no test written; the judge runs them). No new test file (dispatch brief: edit only the 29 owned files).

| scenario | verification | result at qa hand-off |
|---|---|---|
| S1 | `npm test` | not run by qa (sr-engineer T-E641-07); the 29 owned files together: 473 tests, 0 fail |
| S2 | grep for count/version literals | exit 0 |
| S3 | `! grep -n _clearRegistryForTests test/success-metrics.test.mjs && node --test test/success-metrics.test.mjs` | exit 0 (35 tests, 0 fail) |
| S4 | S-test titles in e612/e613/e615/e616 | exit 0 |
| S5 | release-staging >= 40 tests, 0 fail | exit 0 (46 tests) |
| S6 | no `v3.15.0 AC-1[12]` / `AC-9` tests | exit 0 |

## Per-file actions applied

- e608-drop-design-link: skill-pm line-count assertion and `PM_LINES` constant with its re-pin comments deleted.
- e611-design-file: the "names no design-auditor" assertions (pm sites loop, sr row, Design-source detection, coord routing row) deleted.
- e612-delete-design-auditor: S1 prompt count (11) deleted, comment rewritten; S3 pipeline-15 assertion and comment deleted. S1 (incl. `!existsSync`) and S4 kept.
- e613-delete-researcher / e615-remove-releases / e616-remove-doc-writer: S1 prompt count (11) deleted, comment rewritten. S1/S3, S1/S6, S1/S3 kept.
- e618-coordinator-post-split: "no routing row names researcher" deleted.
- feature-rollup: AC2 `SEAM FOR E132` comment-text test deleted, with `FEATURE_ROLLUP_SOURCE`, `ROOT`, `__filename`, `fileURLToPath` import; section header retitled.
- feature-split-lifecycle: AC6 ~550 budget test deleted.
- gates-expected-red, hop-count-transitions (2), qa-flow (2), qa-review-scoped-append: old "hand-authored" / E148 stamp rationale comments deleted.
- handoff-migration: AC-10(g) v19 refuse test deleted; real-chain tests kept.
- p0-onboarding-lite-default: REGRESSION (E34) test deleted with the `ALLOWED_TRANSITIONS` import.
- phase-0-5-sop: the two `visual_split` doesNotMatch deleted; AC-4 title drops ", no visual split".
- pixel-perfect-design-coverage: AC-1 `!existsSync`, `pass_budget` absence, `AUDITOR_PATH` and re-pin comment deleted; AC-2 retitled to the `fix_try` row check; header rewritten.
- pixel-perfect-visual-compare: AC-1 `!existsSync` deleted and retitled; AC-2, AC-3, AC-4, step-numbering regression deleted; AC-6 keeps only the `existsSync(QA_VISUAL_PATH)` check, retitled; `AUDITOR_PATH`, `QA_PATH`, `OLD_QA_VISUAL_PATH` and stale comments deleted; header rewritten.
- qa-visual-skill-split: stale header lines 2–5 deleted (attribution line kept); AC-1 gains the unique AC-3/AC-4 assertions (Read both, Region Diff, sub-section per surface id, `review_round`, widget shape → sr-engineer, check defect, design defect); AC-2 and AC-6 deleted; AC-3's two doesNotMatch deleted and retitled; the Step A.0 test retitled (was a second "AC-2: skill-qa-visual.md …"). :104 byte cap (AC-5) and the steps 1..8 test (AC-4) kept; AC-4's comment no longer points at the deleted twin.
- qa-flow: v3.15.0 AC-11 (3 tests) and AC-12 (2 tests) deleted; AC-13's qa_round-sentinel doesNotMatch deleted, title and comment trimmed; section header rewritten.
- release-staging: stale header rewritten; E548 step 7a "no archive derivation" test and its explanatory comment deleted (46 tests left).
- repro-first-gate: `CURRENT_VERSIONS.handoff, 18` sanity and its import deleted; M1 title rewritten (no longer "migrates to v11").
- reviewer-completed-tasks-gate: both `REMOVED_LEDGER_CODES` doesNotMatch and the constant deleted.
- skill-evolution-v3.11: AC-10 absence test deleted; zod-enum and PROMPT_REGISTRY absence checks deleted (AC-10/11 retitled); transitions doc-writer absence deleted; AC-10 (E591) schema regex test deleted; header rewritten.
- stale-dispatch-detection: T8b v19 refuse test and T10 sanity (with its header comment) deleted; `CURRENT_VERSIONS` import deleted.
- subagent-templates: AC8 version-match test with its section header deleted.
- success-metrics: E8-M1 hand-registered chain, E8-M3 v19 refuse, E8-C3, `CURRENT_VERSIONS.handoff, 18` sanity, E148 rationale comment deleted; `registerMigration`, `_clearRegistryForTests`, `runMigrations` imports removed (the rest of the file now runs on the real migration chain); the listed "no visual key" sub-assertions and `qa_rounds_total`/`qa_round` sub-assertions (ticket lines 421/439/471/491 sit at 422/440/472/492 — relocated by text) deleted; titles of M4, C2, C5, H1–H4 trimmed.
- visual-round-transitions: only the two kept tests (old-cap prev_visual_round, pm rebudget) remain; header, E591 comment, `VISUAL_KEYS`, `noVisualKey`, namespace import replaced by `import { validateTransition }`.
- widget-shape-spec: `!existsSync(SKILL_DESIGN_AUDITOR)`, the constant and its comments deleted; AC-2 retitled.
- writestate-options-object: both AC-9 `@deprecated` JSDoc tests deleted; header updated.

## Open Interface Details

- None: no interface decided. Retitles chosen to describe what each remaining test asserts.
- Same-class assertions left because the ticket's list does not name them: success-metrics E8-M2 `qa_rounds_total`/`qa_round` absence (orig :180, :188), E8-M4 :258, E8-C1 :292–293, E8-E1 :551, E8-E2 `qa_rounds`/`visual_rounds` absence; skill-evolution AC-7 file list comments; e611 :112 comment.

## Red Reasons

- None: no new or updated test is red; the no-new-test record is `qa_reports/no-new-test_e641-stale-test-cleanup-shard.txt`.

## Old-title check

Every deleted or retitled test title was grepped in `docs/tickets/` (excluding E641.md): no hits. Every `Verification: test` line in other tickets that cites one of the 29 owned files still names an existing title.
