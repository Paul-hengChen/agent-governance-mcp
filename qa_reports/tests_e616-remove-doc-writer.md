# Tests — e616-remove-doc-writer

Ticket: docs/tickets/E616.md. Spec: specs/e616-remove-doc-writer.md.

Test-file placement: the brief's `Test-file placement` line pre-authorized `test/e616-remove-doc-writer.test.mjs`
(branch acted on: pre-authorized new file); re-pins in the existing files the ticket's Test impact lists; no fixture
was needed (S2 builds its ledger in a temp workspace).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | test/e616-remove-doc-writer.test.mjs — S1 — doc-writer is gone from the served surface |
| S2 | test/e616-remove-doc-writer.test.mjs — S2 — An open doc-writer row blocks the judge's PASS |
| S3 | test/e616-remove-doc-writer.test.mjs — S3 — The content no longer names the role |
| S4 | command, no test: `node scripts/test-lock.mjs -- npm test` (the judge runs it) |

Re-pins (behaviour the ticket changes, treated as new red tests where red):
- T-E616-02: `test/e446-doc-writer-close.test.mjs` deleted (R5); e433 AC7 checks integrator only; e437 site 9 and its
  bundle entry dropped; e391 AC-G2-08 drops the doc-writer check; skill-evolution-v3.11 AC-10 / AC-10/11 assert absence,
  the schema check and the c9 file entry drop doc-writer.
- T-E616-03: e247 AC3 (a doc-writer row blocks; pure predicate lists it), e510 S2 + both context tests (hint
  shortened, row listed), e448 AC19 hint, e615 S5 reversed (both role rows named), e615 S1 11 prompts.
  `error-code-contract` `EDGE_RE` left unchanged (the ticket leaves the choice open; nothing asserts the name).
- T-E616-04: e481 S1/S2/S7, e178a AC3 (+ AC16 frontmatter count source pin 11), e466 S1, e423 AC1, e469 S1 lower bound 11.
- T-E616-05: e392 AC4 (7 roles), e453 AC25 (skill-doc-writer.md joins the gone-files list) + AC27 (enum), e434 AC1 (9
  templates), subagent-templates (9 templates, `HAIKU_ROLES` = lite only), skill-frontmatter (11).
- T-E616-06: render-structure sweep, skill-manifest, e478 S1 role lists drop doc-writer; e408 AC6 asserts role.ts names
  no doc-writer and no post-chain comment; `test/eval/lib/bundle.mjs` comment and entry.
- T-E616-07: e612 S1, e613 S1 (11 prompts).

## Open Interface Details

- S2 "the hint carries no sentence about exempt rows": asserted two ways — the rejection text has no `exempt`
  (case-insensitive), and `GATE_REGISTRY` `PASS_TASKS_INCOMPLETE.hintStatic` equals the spec's Copy / Strings
  `hint.PASS_TASKS_INCOMPLETE` byte for byte.
- S2 ledger: `T-1` ticked and completed in the PASS write, `T-2 [P2] doc-writer: docs` open; feature `e900-x` on branch
  `feat/e900-x` with lane ledger `.current/e900/tasks.md` (the E615 S5 arming pattern).
- S1 "rejected at the tool boundary": `tw_switch_role.run({ role: "doc-writer" })` throws or returns `isError`.

## Red Reasons

27 red, all listed in `qa_reports/expected-red_e616-remove-doc-writer.txt`:
- e616 S1: PROMPT_REGISTRY holds doc-writer (12 prompts), ROLE_SKILL_MAP / enum carry it, the three files exist.
- e616 S2: `POST_PASS_ROW_RE` exempts the row, so the PASS is accepted.
- e616 S3: content/skill-doc-writer.md and templates/claude-code-agents/doc-writer.md still name the role.
- skill-evolution-v3.11 AC-10, AC-10/11: ROLE_SKILL_MAP, the zod enum and PROMPT_REGISTRY still hold doc-writer; the SOP exists.
- e247 AC3, e510 context (listOpenFeatureTasks), e615 S5: the doc-writer row is still skipped.
- e448 AC19, e510 S2, e510 hint context: the hint still ends with the exempt-rows sentence.
- e178a AC3, e423 AC1, e466 S1, e481 S1, e612 S1, e613 S1, e615 S1: 12 prompts, doc-writer at index 7.
- e481 S2, e392 AC4, e453 AC27: tw_switch_role enum still has doc-writer (8 values).
- e481 S7, e434 AC1, subagent-templates AC1: 10 templates (doc-writer.md present).
- e481 S7, skill-frontmatter: 12 skill files.
- e453 AC25: content/skill-doc-writer.md still exists.
- e408 AC6: role.ts still has the doc-writer entry and the post-chain comment.

Green both before and after (re-pins that only drop doc-writer from a list or a lower bound): e433 AC7, e437 site
list + bundle, e391 AC-G2-08, skill-evolution schema check and c9 sweep, e469 S1, render-structure sweep,
skill-manifest, e478 S1, subagent-templates haiku/loop tests, e178a AC16.

Full suite at hand-off: 5233 tests, 5204 pass, 27 fail — exactly the manifest; no red outside it.
