# Tests — e612-delete-design-auditor (qa-engineer, 2026-12-19)

Ticket: `docs/tickets/E612.md`. Spec: `specs/e612-delete-design-auditor.md`. Red list: `qa_reports/expected-red_e612-delete-design-auditor.txt` (120 tests).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | `test/e612-delete-design-auditor.test.mjs` — S1 — design-auditor is gone from the served surface |
| S2 | `test/e612-delete-design-auditor.test.mjs` — S2 — An old handoff left by design-auditor can still move on |
| S3 | `test/e612-delete-design-auditor.test.mjs` — S3 — The baseline-selection gates are gone and the visual gates still fire |
| S4 | `test/e612-delete-design-auditor.test.mjs` — S4 — Content and templates no longer name the role |
| S5 | command `node scripts/test-lock.mjs -- npm test` (judge runs it) |
| S6 | `test/e607-pm-core.test.mjs` E607 S1 (88 lines) and `test/fixtures/e607/expected-core.md` |
| S7 | `test/e606-code-reviewer-core.test.mjs` E606 S8 (code set without BASELINE_*) |
| S8 (added by qa) | `test/e426-ticket-scenarios-fixed.test.mjs` AC3 (88 lines) |

S1–S4 drive the real `TOOL_REGISTRY` entries (`tw_update_state`, `tw_switch_role`) in temp workspaces under `os.tmpdir()`.

## How the re-baselines were measured

A scratch copy of HEAD carried a reference build of changes 1–7. The test files there match the worktree byte for byte. The full suite passed in that copy: 5342 pass, 0 fail, 9 skipped. The goldens, caps and hashes were all taken from it.

The content bytes they depend on are in `test/fixtures/e612/content-changes.patch`, which covers changes 5–6 and the adapter line. `git apply --check` passes on HEAD. sr-engineer should apply it rather than re-word the text.

## Open Interface Details

- **Content text.** Where the ticket gives a meaning but not the words, the patch is the text. This covers:
  - const-13 lines 11–15;
  - the constitution-rationale actor sites;
  - coord-01 "(separable units)";
  - reviewer-visual "the exported baseline" and "(from the design file)".
- **Hints.** Both are the ticket's change 4 text, verbatim.
  - `test/e448-judge-evidence-checks.test.mjs` AC20 now exempts exactly `docs/design-format.md` on `VISUAL_BASELINES_REQUIRED` and `VISUAL_ASSERTIONS_REQUIRED`.
  - The reason is that the file ships in every install. This is recorded in the ticket's Decisions section.
- **`gates/registry.ts` count comments.** These are pinned by `test/error-code-contract.test.mjs`:
  - "The 27-gate catalog";
  - "---- orchestrator-json (codes 6-8)";
  - "---- plain-text (codes 9-26)";
  - "tool-boundary (code 27)";
  - "13-member TransitionRejection[\"error\"] union";
  - "8 additional handler-side".
- **Mapping comment.** The three deleted rows go, and the `VISUAL_BASELINES_REQUIRED` row drops `skill-design-auditor.md`.
- **Transitions.** There are 69 accepted edges, pinned by `test/qa-flow.test.mjs`. Every edge into design-auditor goes. `design-auditor:In_Progress` and `design-auditor:Blocked` each lead only to `pm:In_Progress`. `isAgent` rejects design-auditor with `AGENT_ID_REQUIRED`.
- **`gates/visual.ts`.** It must not contain `checkSourceCredibility` or a "Source-credibility gate" comment (e462 AC9).
- **Test titles.** E481, E466, E607 and E606 titles that other tickets cite verbatim keep their old counts; only the bodies changed. Titles nobody cites now state the new counts.
- **E606 S8.** The assertion ":98 row kept (E612 deletes it)" was a placeholder for this ticket. It now asserts that the three rows are gone.
- **Test design choices.**
  - `test/e38-next-role-lookahead.test.mjs` probes with `researcher` in place of `design-auditor`, which `next_role` now rejects.
  - In `test/e612-delete-design-auditor.test.mjs`, `test/qa-flow.test.mjs` and `test/e462-stale-comments-wording.test.mjs`, the per-role sweeps run over 7 agent roles. The exhaustive matrix universe still includes design-auditor, so it proves no edge reaches it.

## Red Reasons

All 120 entries in the manifest are red only because changes 1–7 are not built yet. Each group's reason is a `#` line in the manifest.

Three red files need no edit and turn green when the content lands:
- `test/e517-coord-batch-stop-lease.test.mjs` reads the teamwork cap from context-budget;
- `test/e573-capture-stand-in.test.mjs` reads the goldens;
- `test/e516-spec-workshop-git-grant.test.mjs` reads the lean cap.

`npm test`'s pretest (`check:agent-map`) fails until `docs/agent-map.md` is regenerated and its citations are fixed. That is sr's change 7.
