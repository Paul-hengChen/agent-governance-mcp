# Tests — e601-remove-stack-packs (E601)

Test-file placement branch: dispatch brief `Test-file placement` line — restore seven test files to their
`8ea7111c` content, delete `test/e594-stack-pack.test.mjs`, `test/e595-ticket-stack-field.test.mjs` and
`test/fixtures/e594/` (9 files). No new test file.

Method: each restored file was written from `git show 8ea7111c:<path>`; the deletions used `git rm`.
`git diff --cached --exit-code 8ea7111c -- test` exited 0 before the commit (the `test/` half of S1 holds).

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 — Files are back to their state before E594 | command (`git diff --exit-code 8ea7111c -- ...`) | no test: command scenario, the judge runs it |
| S2 — The full suite passes | command (`node scripts/test-lock.mjs -- npm test`) | no test: command scenario, the judge runs it; the seven restored tests below are the tests it depends on |

## Open Interface Details

None: the ticket decides every file's content (its `8ea7111c` text).

## Red Reasons

Run: `node --test` on the seven restored files after the commit — 113 tests, 106 pass, 7 fail. Matches the
PM's prediction exactly (one red per file, same tests).

- `test/e118-reviewer-ac-completeness.test.mjs` — AC7: `content/skill-code-reviewer.md` is 14663 bytes, over the cap 14640 (still carries E594 slot text).
- `test/e422-ticket-file.test.mjs` — AC1: `tools/ticket-file.ts` still exports the E595 `stack` field.
- `test/e469-install-path.test.mjs` — S1: the served sr-engineer skill still has `{{STACK:}}` slots filled by `prompts/build.ts`.
- `test/e478-switch-role-install.test.mjs` — S1: `tools/role.ts` still fills `{{STACK:}}` slots.
- `test/e499-batch-rebaseline.test.mjs` — S5: code-reviewer step 4 text still carries the E594 slot.
- `test/e557-short-review-report.test.mjs` — S6: `content/skill-code-reviewer.md` 14663 bytes > 14640.
- `test/skill-manifest.test.mjs` — t-e51-switchRole-uses-the-shared-pass: `tools/role.ts` stack fill makes the sop differ from the shared pass.

## CI Runnability

All seven files run headlessly under `node --test`; no interaction.

## Re-cut round (T-E601-15 / S3)

- S3 is a `command` scenario: no test written; the judge runs its verification command (recorded in `qa_reports/no-new-test_e601-remove-stack-packs.txt`).
- Current state before T-E601-15: `docs/tickets/E594.md` and `docs/tickets/E595.md` both read `status: done`, so the S3 command fails until sr-engineer edits the two status lines.
- Expected-red manifest unchanged; all seven entries checked to still name existing tests in their files.
