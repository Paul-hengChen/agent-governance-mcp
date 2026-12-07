# Review — T-E530-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Test-only change (qa-engineer commit c68c2629): the 12 owned test files drop every assertion that reads a tracked `.md` outside `content/` and `templates/`, plus the constants, helpers and imports only those assertions used. 18 tests deleted, 13 retitled, 420 -> 402 tests in the owned files.
- Diff vs base 735d77ea touches only owned paths: the 12 test files, `specs/e530-doc-reads-release-b.md`, `.current/e530/**`, `qa_reports/`. No ticket, fixture, product or `dist/` change.
- S1 and S2 both exit 0 (402/402). Full suite exits 0: 5348 pass, 0 fail, 3 skipped, 5351 total.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` over the 12 files exits 0.
- S2 — implemented — `node --test` over the 12 files exits 0, 402/402; diff review (Correctness) confirms the second half.

## Correctness
No findings.
- Every added line (`git diff 735d77ea...HEAD -- test/ | grep '^+'`) is a test title or a comment. No assertion was added or rewritten.
- Every removed assertion has a document-derived operand: `HISTORY`/`readReleaseHistory()` (`specs/release-sop-history.md`), `ARCH`/`ARCH405` (`specs/e394-*`/`specs/e405-*` architecture), `DOC`/`CONTRIB` (`docs/release-cd.md`, `CONTRIBUTING.md`), `manualFallback()` (`docs/release-cd.md`), `spec` (`specs/e177a-fanout-manifest.md`), `specMd` (`specs/server-scope-decision-gate.md`), and `changelog` (`CHANGELOG.md`). The e405 `AC-D1 the doc agrees with the workflow file` test was deleted whole. Each of its `wf.includes(…)` operands is `&&`-joined with a `DOC` operand (R12, document-equals-code), and its last assertion reads `DOC` only.
- Removed non-assertion lines are each a constant, helper or import used only by the deleted assertions: `HISTORY`, `readReleaseHistory`, `ARCH`, `ARCH405`, `archRows`, `archRows405`, `DOC`, `CONTRIB`, `RELEASE_CD_63/69/95`, `section`, `tableRows`, the `fs` import in e405, `manualFallback`, the e463 `DOC` (fixture JSON used only by the deleted e463 assertions), and `__filename`/`ROOT`/`fileURLToPath` in e248. Leftover-use check: e405 has no remaining `fs.` use, so dropping the import is correct. The other files still use `fs`, `path` and `PROJECT_ROOT`.
- Non-document assertions survive byte-unchanged as context lines in the diff. This covers the SOP and script halves of release-staging and feature-lease, the e394 AC-R10 Set/frozen/RUNNER_PHASES assertions, the e405 AC-D2 `want` length and codes, the e464 `MIN_GH_VERSION`, the visual-evidence-gate `assembled` assertions, and the E17-S2 `skill.includes("`specs/release-sop-history.md`")` assertion, which has a `content/**` operand.
- Each test left with no assertion is deleted: feature-lease S2, e405 x4, e463 E463-AC6, e248 AC9, the three CHANGELOG regression guards, baseline-manifest AC-10 x4 and pixel-gate AC-9 x4, 18 tests in all. No file was left empty.
- Retitles drop only the document clause. All 13 match the spec's Copy / Strings rows character for character (checked against the `+test(` lines).
- R14: a grep for all 12 owned file names across `docs/tickets/*.md` (E530 excluded) hits E517 (a `node --test … test/feature-lease.test.mjs` command, still valid), E521 (prose and allowed paths) and E509. E509 hits only because of `gates/feature-lease.ts`, a product path, not the test. A grep for each deleted or old title fragment across `docs/tickets/` finds no hits. No done ticket's Verification line names a deleted or retitled test.
- Expected-red manifest: none. qa recorded `qa_reports/no-new-test_e530-doc-reads-release-b.txt`, which suits a deletion-only change verified by commands.

## Quality
- optional: the pixel-perfect-visual-compare header renumbering "t8 guards the SOP step numbering" -> "t7" is right, since that test is now seventh.
- No dead code is left behind. Header comments were trimmed to match the deleted reads.

## Architecture
No `specs/e530-*-architecture.md` (test-only chain). No layering change.

## Security
No findings. Only test files changed. No new input or secret.

## Performance
No findings. Deletion only. The owned files now read fewer documents at load.

## Verdict
APPROVED — every removed line is a document read or exists only to support one, every non-document assertion survives unchanged, S1/S2 and the full suite are green, and nothing outside the owned set changed.

### Notes (not blocking)
- recommended: `test/fixtures/e463/doc-paragraphs.json` is now unreferenced. It is outside this lane's allowed paths, so it is a coordinator follow-up (already noted in the spec's Out of Scope).
