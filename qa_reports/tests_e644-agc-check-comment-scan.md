# Tests — e644-agc-check-comment-scan (T-E644-01, T-E644-02)

Placement: the dispatch brief's `Test-file placement` line (existing files only; no new test file, no fixture change).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e258b-comment-scan.test.mjs | E644 S1: an added one-line comment gets one warning naming its path and line, and the exit code does not change |
| S2 | test/e258b-comment-scan.test.mjs | E644 S2: an added shebang, eslint directive, noqa line and SPDX header are not flagged, while a plain comment beside each one is |
| S3 | test/e258b-comment-scan.test.mjs | E644 S3: every line of an added doc comment above an exported function is flagged, tag lines included |
| S4 | test/e258b-comment-scan.test.mjs | E644 S4: a comment-heavy file with an unchanged 10-line block is silent on a code-only diff, and one added comment flags its own line only |
| S7 | test/e258b-comment-scan.test.mjs | E644 S7: a directive counts only in its own language and form, and a block directive ends at its closing delimiter |
| S8 | test/e258b-comment-scan.test.mjs | E644 S8: a license header is exempt only as the file's first comment block, under a shebang too, and the same words lower down are flagged |
| S9 | test/e258b-comment-scan.test.mjs | E644 S9: each line of an added block comment and docstring is flagged once, delimiter and blank lines included |
| S10 | test/e258b-comment-scan.test.mjs | E644 S10: a trailing comment on a code line is not flagged, while the same comment on its own line is |
| S11 | test/e258b-comment-scan.test.mjs | E644 S11: 60 added comment lines list 50 warnings, one line counting the other 10 and one summary that gives the current rule |
| S12 | test/e258b-comment-scan.test.mjs | E644 S12: every directive of the per-language list is exempt in its own language, and a near miss or another language's directive is flagged |
| S13 | test/e258b-comment-scan.test.mjs | E644 S13: an edited line of a committed license header is exempt, while a second block below it and a lower-case license word are flagged |
| S5 | command in the ticket (judge runs it) | — |
| S6 | command in the ticket (judge runs it) | — |

S12 and S13 were added to the ticket's `## Added during build` by the test author: the directive table and the "whole file is read" rule of the spec had no scenario that would fail when an entry is missing.

## Existing tests

- Deleted: `test/e259-comment-scan-limits.test.mjs` (AC28); in `test/e258b-comment-scan.test.mjs` AC4 (ratio), AC4 (`formatPct`), AC5 and both AC14b tests; in `test/e259-comment-scan-hash.test.mjs` AC21–AC24. Their only subject is the block count, the ratio, the limits or the doc-tag exclusion.
- Replaced by a scenario test in the same file: AC6 (JSDoc tag bodies) by S3, which keeps its fixture; AC11 (60 blocks, cap and summary) by S11.
- Restated over flagged lines, titles changed where they named a count: the entries of the manifest that are not `E644 S…`.
- Restated and green already: e259 brace AC4 (frozen baseline) compares `kinds` only. The `blocks`, `nonBlank` and `commentLines` fields of `test/fixtures/e259/js-baseline.fixture.txt` have no reader left; the fixture is outside the allowed paths and still read.
- Not touched, green before and after: e258b AC9 (`parseAddedLines`), AC10, AC12, AC13; e259 brace AC1, AC2, AC9, AC25; e259 hash AC26.
- Every file under `test/fixtures/e258b/` and `test/fixtures/e259/` still has a reader.

## Open Interface Details

- S2 and S10 name lines that must not be flagged; today's scan prints nothing for them either, so each test also adds a plain `// why` or `# why` line that must be flagged. S4 adds one comment line after its silent run for the same reason.
- S9 and S3 pin the order path, then line, that the spec keeps for `formatFindings`.
- Near misses pinned by S12 follow the spec's table literally: "whole word" for `noqa`, `pragma`, `nolint`; "followed by white space" for `istanbul`, `c8`; no white space after `//` in Go; case-sensitive.
- Not pinned, because the spec leaves it open: a Python directive after more than one `#`, and a Go directive after more than two `/`.

## Red Reasons

- 40 red at this commit; each has its reason in the `#` line above its group in `qa_reports/expected-red_e644-agc-check-comment-scan.txt`. No file fails to load: every import exists today.
- All 50 tests of the four files pass against a throwaway implementation of the spec in a scratch copy outside the repository, and 21 one-line faults put into it (directive scope and word boundaries, header range and case, block directive end, skipped delimiter or blank lines, sort, cap) each turned at least one test red. The scratch copy is not part of this change.

## CI Runnability

`npm test` runs every test here headlessly.
