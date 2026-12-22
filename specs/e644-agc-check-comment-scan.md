# e644-agc-check-comment-scan

## Problem Statement
Constitution section 6 now says that code carries no comments outside three exceptions (E643), but the comment scan of
`agc check` still allows them: it warns only on a block over 7 counted lines and on a file over 30% comments, and its
advice tells the reader to keep WHAT and WHY comments. An added one-line comment passes in silence. The scan changes to
flag every added comment line outside the exceptions, the two old rules go, and `tools/comment-scan.ts` loses its own
comments (rulings R1, R5, R12, R15, R20, R21 of `docs/discussions/2026-12-21-repo-comment-cleanup.md`).

## User Stories
- As a developer whose repository uses agc, I want `agc check` to name each comment line my change adds, so that I can
  remove it before review.
- As a code-reviewer, I want directives and license headers left out of the list, so that each warning is a comment I
  have to judge.

## Acceptance Criteria
Ticket: docs/tickets/E644.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11.

### Which lines are flagged
A line is flagged when the change adds it, the lexer classes it `comment`, and no exemption below covers it. The lexers,
the scanned languages, the way added lines are collected and the exit code do not change.

- **Every `comment` line counts**, one warning each: `/**` and `*/` lines, blank lines inside a block comment, Ruby
  `=begin`/`=end` spans and Python docstrings included.
- **Shebang**: needs no rule. Every lexer already classes a line-1 `#!` as code. On a later line it gets no exemption.
- **Directive**: the trimmed source line starts with an opener and a directive of the file's own language, in the table
  below, case-sensitive. Match the source line, not `LexedLine.body`, which has lost the opener.
  - A `//` or `#` directive exempts its own line only.
  - A `/*` directive exempts its line and the comment lines after it, through the first line that holds `*/`.
- **License header**: take the first run of consecutive `comment` lines, when every line above it is blank or the line-1
  shebang. If any line of that run contains `SPDX-License-Identifier`, `Copyright` or `License` (case-sensitive), the
  whole run is exempt. The whole file is read for this, not only its added lines.

| language | opener, then | directive |
|---|---|---|
| JavaScript, TypeScript | `//` or `/*` (more `/` or `*` allowed), optional white space | starts with `eslint-`, `@ts-` or `prettier-ignore`; or `istanbul` or `c8` followed by white space |
| Python | `#`, optional white space | starts with `type:` or `pylint:`; or the whole word `noqa` or `pragma` |
| Go | `//`, no white space | starts with `go:`; or the whole word `nolint` |
| Swift | `//` or `/*` (more `/` or `*` allowed), optional white space | starts with `swiftlint:` |
| C, C++, C# | — | none; a `#pragma` line is already code to the lexer |
| Java, Kotlin, Rust, shell, Ruby | — | none |

### Exports of `tools/comment-scan.ts`
Tests and scanner build to these names. `bin/agc-init.mjs` uses only `runCommentScan`, whose call does not change.

| export | after this change |
|---|---|
| `analyzeText(text, lang?)` | returns `{ lines, flagged }`: `lines` as today, `flagged` the 1-based numbers, ascending, of the `comment` lines that no exemption covers |
| `findingsForFile(path, analysis, added)` | returns one `{ path, line }` for each flagged line that is in `added` |
| `Finding` | `{ path, line }`, no `kind` |
| `formatFindings(findings)` | same order (path, then line), cap, control-character escaping and summary; the new texts below |
| `commentCopy` | `line(path, line)` replaces `block` and `ratio` |
| `commentLimits` | keeps `maxListed`, `maxContentBytes`, `binarySniffBytes`; loses `maxBlockLines`, `maxRatioPercent`, `minRatioLines` |
| `formatPct`, `CommentBlock`, and the `nonBlank`, `commentLines` and `blocks` fields | gone |
| every other export | unchanged |

### What happens to the existing tests
qa-engineer owns the titles and the details. The rule:

- **Deleted**: a test whose only subject is the block count, the ratio, the limits or the doc-tag exclusion. That is the
  whole of `test/e259-comment-scan-limits.test.mjs`; AC4, AC5 and both AC14b tests of `test/e258b-comment-scan.test.mjs`;
  AC21–AC24 of `test/e259-comment-scan-hash.test.mjs`. S5 covers the scanner's own comments. The other
  `tools/comment-*.ts` modules keep theirs until E680–E682 and E688, so no test may ask that they have none.
- **Kept, restated over flagged lines**: tests of lexing, path selection, base and diff collection, the cap, the skipped-scan
  line and robustness. The frozen lexer baseline keeps comparing `kinds`.
- **Fixtures** are outside the allowed paths: none changes, and none may lose its last reader.
  `test/fixtures/e258b/jsdoc-tags.fixture.txt` serves S3.
- New test code carries no comments, and a comment that describes a removed rule goes with it.

## Copy / Strings
`<prefix>` is `agc check — comments`, unchanged.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| comments.line | `<prefix>: <path>:<line> added comment` | authored-here — replaces the `long-block` and `high-ratio` lines; keeps their `<path>:<line>` form |
| comments.more | `<prefix>: … <n> more warning(s) not listed` | unchanged (`tools/comment-scan.ts`) |
| comments.summary | `<prefix>: <n> warning(s) in <m> file(s) (only <extensions> are scanned) — advisory; code carries no comments except directives a tool reads, required license headers and doc comments of an API published to outside consumers; a WHY the code cannot show goes in a test, else in the commit message (see Comment discipline, constitution section 6)` | authored-here — the part up to `advisory; ` is unchanged; the advice restates `content/const-15-core-tail.md`, Comment discipline (E643) |
| comments.error | `<prefix>: scan skipped (<why>)` | unchanged (`tools/comment-scan.ts`) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Trailing comments on code lines (R21): the lexers class the line as code.
- Directives R12 does not name, such as `shellcheck`, `rubocop:`, `NOLINT` or `clang-format`: they are flagged, and
  code-reviewer keeps the ones a tool reads.
- `docs/install.md`, `docs/config.md` and `CONTRIBUTING.md` (E645); the constitution text (E643).
- The other `tools/comment-*.ts` modules. The doc-tag rules (`tools/comment-tags.ts`, `jsTags`, `LangSpec.tags`) lose their
  only reader here and stay as unused code, because their files are outside the allowed paths.
- The uncalled re-exports `lexLines`, `LineKind` and `LexedLine` of `tools/comment-scan.ts`.

## Dependencies / Prerequisites
- E636 is merged (wave 1): `isScannablePath` is already gone from `tools/comment-scan.ts`.
- Fan-out manifest `specs/fanout-e631-e692.md`, lane `e644`, wave 2.
- The planner's choices are recorded in the ticket under `## Decisions made during the work`; no open question.
- No external reference and no design file; Visual Structural Assertions omitted. No schema change.
- Caller check at the cut: the only readers of the scanner's exports are `bin/agc-init.mjs` and the six listed test files,
  and no ticket names a test of those files in a `Verification: test` line, so renaming one breaks no CI check.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E644-01 | qa-engineer: write S1–S4 and S7–S11 as tests, restate the kept tests of the e258b file, delete the ones that pin the old rules, and move the e566 advice test to the new summary text | none | 2 | `test/e258b-comment-scan.test.mjs`, `test/e566-comment-scan-advice.test.mjs` |
| T-E644-02 | qa-engineer: restate the e259 language tests over flagged lines, drop the doc-tag count tests, and delete the limits test file | none | 4 | `test/e259-lib.mjs`, `test/e259-comment-scan-brace.test.mjs`, `test/e259-comment-scan-hash.test.mjs`, `test/e259-comment-scan-limits.test.mjs` |
| T-E644-03 | sr-engineer: flag every added comment line outside the exemptions, remove the ratio and block rules and the module's own comments, build and commit the compiled output (S1–S11) | T-E644-01, T-E644-02 | 5 | `tools/comment-scan.ts`, `dist/tools/comment-scan.js`, `dist/tools/comment-scan.js.map`, `dist/tools/comment-scan.d.ts`, `dist/tools/comment-scan.d.ts.map` |
