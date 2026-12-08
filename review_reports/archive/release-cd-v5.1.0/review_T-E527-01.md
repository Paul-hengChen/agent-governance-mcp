# Review — T-E527-01

covers: T-E527-01, T-E527-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Deletes the assertions in 11 owned test files that read a document (`docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/ticket-format.md`, `CLAUDE.md`), plus the constants and helpers only they used, and renames 10 tests. Commit e97a80f9; 93 tests become 78 (15 deleted), and no file is deleted.
- T-E527-02 (f232fbdd) repoints the four Verification lines in E471/E479/E499 (reviewed in `review_reports/review_T-E527-02.md`).
- Scope: `git diff 735d77ea..HEAD` touches only the owned paths (the 11 tests, E471/E479/E499.md, specs/e527-*, .current/e527/**, qa_reports/). Nothing is out of bounds.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` over the 11 files exits 0 (command verbatim from the ticket).
- S2 — implemented — `node --test` over the 11 files: 78/78 pass, exit 0. The second Then ("every assertion that read no document is still present, unchanged") was confirmed by reading the diff (see Correctness).
- S3 — implemented — check-tickets reports 0 problems; `check-scenario-tests --run` reports 228 named tests in 60 done tickets passed; exit 0.

## Correctness
- Every deleted assertion reads a document. I checked each `-` assertion line in the diff: every operand comes from `LP`, `ADD`, `GENERIC`/`LINES`, `lane`, `lp`, `doc` (lane-protocol / ticket-format) or `read("CLAUDE.md")`. These are `e329` AC-E334-1/2, the LP line in AC-E334-3, `b`/ADD in AC-E327-2; `e349` the headings / addLines / sec7 / addendum loop / `count(ADD…)`; `e351` AC-E352-2, AC-E351-2/3/4/6(d), the `s1`/`s3` parts of AC-E352-1/AC-E351-1; `e355` AC-E355-3 and the `count(ADD…)`/`list`/`named` parts of AC-E355-4; `e383` AC-E383-7; `e385` AC-E385-8; `e416` the two tests; `e430` the `ls`/`block`/`LP` parts of AC2; `e471` S6 and E479 S4; `e499` S1 and the `lane`/`para`/`stop` parts of S2; `e508` the `lp` half of S9. None of these operands comes from code, `content/**`, `templates/**` or a fixture.
- Every kept assertion is byte-unchanged. In each partially edited test (e329 AC-E334-3 and AC-E327-2, e349 AC-E349-2, e351 AC-E352-1 and AC-E351-1, e355 AC-E355-4, e430 AC2, e499 S2, e508 S9), the kept assertion lines appear in the diff only as context lines. Only the `test(` title lines and the comments the spec calls for change. AC-E351-5 changes only in its title.
- The renamed titles match spec *Copy / Strings* byte for byte (title.e329.*, title.e349, title.e351.*, title.e355, title.e430, title.e499, title.e508), and none of them names a document.
- Constants and helpers: a script check of every top-level `const`/`function`/import binding across the 11 files finds none left unused. The removed ones (`LP`, `ADD`, `S4`, `LP_*`, `addLines`, `GENERIC`, `LINES`, `count`/`sec`/`nextLine` in e351, `S1_OLD`, `S3_COMMIT_KEPT`, `S3_HARVEST`, `S4_*`, `LP_RULE6`, `TF_*`, `LP_REBASELINE`, `SUMMARY_ITEMS`, `norm`, e508 `LP`) had no other user; S2 runs green with no ReferenceError.
- A test that is still red off the manifest: none (full suite 5351/5354 pass, 3 skipped, 0 fail).

## Quality
- recommended — `test/e351-lane-protocol-gaps.test.mjs:2` header still reads "AC-E352-1, 2 and AC-E351-1..6(d)". AC-E352-2 and AC-E351-2/3/4/6(d) no longer exist in the file. This is not a defect: the spec's e351 instruction covers only the WHY paragraph, which was rewritten, and this line names the spec ACs rather than a document read. A later edit could make it "AC-E352-1, AC-E351-1 and AC-E351-5".
- recommended — the same applies to `test/e499-batch-rebaseline.test.mjs:2` ("S1-S6"; S1 is gone) and the "so 'only this string was added' is exact" sentence at lines 9–10, which now describes guards only.
- optional (accepted under S2, as the integrator noted) — several kept assertions now compare test constants with test constants: e351 AC-E352-1 and AC-E351-1 (`S1_FALLBACK`, `S3_LOCAL`), e355 AC-E355-4 (`W9_LOAD`), e430 AC2 (`C_LP1` versus `LEAD`/`RULES`) and e499 S2 (`LP_PARA_BEFORE`/`LP_STOP_BEFORE`). They can only fail if someone edits the test file itself. The ticket's S2 rule ("still present, unchanged") requires keeping them, so I left them as written. A later round could drop them.
- `agc check — comments` warnings touching the diff: `e385:1` long-block 8, `e471:1` long-block 17, `e499:1` long-block 12, and `e499` high-ratio 30.1%. All four are pre-existing header blocks that this diff only shortened. The e499 ratio crosses 30% because code lines were removed, not because comments were added. I am keeping them: trimming them further is outside this ticket's comment rule.

## Architecture
No architecture spec exists (no-design, deletion-only), and no production code changed. Test structure follows each file's existing conventions.

## Security
No findings. Test-only deletions with no new I/O, no secrets and no new trust boundary.

## Performance
No findings. 15 tests removed and no new work added; S2 runs in about 12 s.

## Verdict
APPROVED — every deleted assertion read a document, every kept assertion is byte-unchanged, nothing unused is left behind, and S1, S2, S3 and the full suite are green.
