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
| S14 | test/e258b-comment-scan.test.mjs | E644 S14: a directive behind a longer opener is exempt in Python and for nolint in Go, while ///go:build is flagged |
| S15 | test/e258b-comment-scan.test.mjs | E644 S15: a license comment under a Rust inner attribute on line 1 is flagged, while one above the attribute is exempt |
| S16 | test/e258b-comment-scan.test.mjs | E644 S16: a file of 345000 added comment lines under the 1 MiB limit lists 50 warnings, the count of the rest and the summary |
| S5 | command in the ticket (judge runs it) | — |
| S6 | command in the ticket (judge runs it) | — |

S12 and S13 were added to the ticket's `## Added during build` by the test author: the directive table and the "whole file is read" rule of the spec had no scenario that would fail when an entry is missing. S14–S16 were added in review round 1, see that section.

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
- Left open by the spec and not pinned in the first pass: a Python directive after more than one `#`, and a Go directive after more than two `/`. The builder decided both in the ticket; S14 pins them.

## Red Reasons

- First pass (62f5cf4a): 40 red; each has its reason in the `#` line above its group in `qa_reports/expected-red_e644-agc-check-comment-scan.txt`. No file fails to load: every import exists today.
- All 50 tests of the four files pass against a throwaway implementation of the spec in a scratch copy outside the repository, and 21 one-line faults put into it (directive scope and word boundaries, header range and case, block directive end, skipped delimiter or blank lines, sort, cap) each turned at least one test red. The scratch copy is not part of this change.

## Review Round 1

The review report found two decided behaviours with no scenario and no test, and recommended a third case. The three are S14–S16 of the ticket.

- Red at this commit: none. The build already behaves this way, so the three tests are green when written, and the manifest has 0 entries.
- Each test can fail. One-line faults in `dist/tools/comment-scan.js` of a scratch copy outside the repository, each run against all four comment-scan test files (53 tests, all green without a fault):

| fault | red tests |
|---|---|
| Python directive opener `#+` changed to `#` | S14 only |
| Go `\/\/+nolint` changed to `\/\/nolint` | S14 only |
| Go `\/\/go:` changed to `\/\/+go:` | S14 only |
| shebang pattern without `(?!\[)` | S15 only |
| findings spread into one `push` call | S16 only (the scan prints "scan skipped (unexpected error)") |

- S14 also adds a plain `## why` and `/// why` line that must be flagged, so the test cannot pass on a scan that prints nothing for a file.
- S16 writes 1,035,000 bytes and takes about 1.3 s.
- Source read this round: the review report and, on the dispatch brief's instruction, `tools/comment-scan.ts`. The tests still use only the `agc check` command.

## CI Runnability

`npm test` runs every test here headlessly.
