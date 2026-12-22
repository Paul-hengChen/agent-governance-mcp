# e645-install-config-docs-describe

## Problem Statement
E644 changed the comment scan of `agc check`: it now warns on every added comment line outside three exceptions, and its
block-length and ratio rules are gone. `docs/install.md:161` still describes the old rules, their doc-tag exclusions
included, and `docs/config.md:242` and `CONTRIBUTING.md:48` still call it a comment-length scan. A reader of the guide
would keep comments the scan flags, and look for warnings it no longer prints (rulings R12, R21 and R23 of
`docs/discussions/2026-12-21-repo-comment-cleanup.md`).

## User Stories
- As a developer whose repository uses agc, I want the install guide to say which added comments `agc check` flags and
  which it leaves alone, so that I can read its warnings without reading the scanner.
- As a contributor to agc, I want the config guide and the file map to name the scan by what it does, so that I look for
  the right thing.

## Acceptance Criteria
Ticket: docs/tickets/E645.md

Scenarios: S1, S2, S3, S4.

All four are verified by a command, so no test is written: a test may not read a document (`docs/ticket-format.md`,
*Tests never read documents*). No existing test goes red: `node scripts/check-doc-reads.mjs test/*.test.mjs` exits 0,
and the tests that name one of the three files either write a stand-in under a temporary directory or only quote the
path as text. `content/**` does not change, so no compose golden and no context-budget cap moves.

### The three edits
Each replaces text inside one existing line. No line is added or removed in any of the three files:
`docs/agent-map.md` cites `docs/install.md:265` and `:380-382`, below the paragraph (R23).

1. `docs/install.md:161`: the whole line becomes `install.scan-paragraph`.
2. `docs/config.md:242`: `a comment-length scan` becomes `config.scan-name`; the rest of the line stays.
3. `CONTRIBUTING.md:48`: `comment-length scan` becomes `contributing.scan-name`; the rest of the line, its column
   alignment included, stays.

### What changes in the install paragraph
The text was checked against `tools/comment-scan.ts` and the lexers by running `analyzeText` on a sample of each case.

| part | change |
|---|---|
| base ref, scope, extension list, skipped files, output prefix | none |
| `long-block`, `high-ratio`, the 50-line exemption | removed |
| lines that are "not counted", the doc-tag exclusion list, "Rustdoc headings, Go doc prose …" | removed: these rules served the block count only |
| which lines are flagged, the trailing-comment limit (R21), the three exceptions | added |
| cap and summary | kept; the summary also repeats the comment rule |
| misreads: doc-tag exclusions, blank lines in a docstring | removed: a doc tag gets no exemption any more, and a blank line inside a comment is flagged on purpose |
| misread: interpolation nested past one level | removed for Kotlin, Swift and Ruby, whose lexers read depth two and three correctly; C# stays, as untracked holes |
| every other misread | none: each still misreads |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| install.scan-paragraph | the fenced line below, without the fence | authored-here — describes `tools/comment-scan.ts` as E644 left it; the unchanged parts are the current line's |
| config.scan-name | `an added-comment scan` | authored-here — names the scan by what it does (S2) |
| contributing.scan-name | `added-comment scan` | authored-here — same name as in the config guide |

```text
`agc check` also runs an **added-comment scan** (advisory, exit code unaffected). It is diff-only: it looks only at lines the current change adds, compared with the merge-base of `HEAD` and the first ref that exists of the branch's upstream, `origin/main`, `origin/master`, `main` or `master` (else `HEAD`). Committed-on-branch, staged, unstaged and untracked non-ignored work are all in scope. Outside a git repo, or before the first commit, it prints nothing. It scans `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.mts` and `.cts` (JavaScript and TypeScript), `.c`, `.h`, `.cc`, `.cpp`, `.cxx` and `.hpp` (C and C++), `.java`, `.cs`, `.go`, `.kt`, `.kts`, `.swift`, `.rs`, `.py`, `.sh`, `.bash`, `.zsh` and `.rb`, matched case-sensitively on the last suffix (not `.d.ts`, `.d.mts` or `.d.cts`, nothing under `dist/` or `node_modules/`). Every other file, including YAML, TOML, JSON, Markdown, extensionless files and other languages, is skipped, so silence on it is not a clean result. Every line starts with `agc check — comments`. Each added comment line gets one warning, `<path>:<line> added comment`, doc comments included: a `//` or `#` line, and every line of a `/* */` span (nested in Rust, Kotlin and Swift), a Ruby `=begin`/`=end` span or a Python docstring, its delimiter lines and blank lines too. A Python docstring is a triple-quoted string that is the first statement of a module, `def`, `async def` or `class`; every other string, raw string or triple-quoted string is code. A line that holds both code and a comment counts as code, so a trailing comment (`foo(); // why`) is not flagged. Three kinds of comment are not flagged. The first is a shebang (`#!`) on line 1. The second is a directive that a tool reads, when it opens the comment and belongs to the file's language: `eslint-`, `@ts-`, `prettier-ignore`, `istanbul` and `c8` in JavaScript and TypeScript; `# type:`, `# noqa`, `# pylint:` and `# pragma` in Python; `//go:` and `//nolint` in Go, with no space after the slashes; and `swiftlint:` in Swift. A `//` or `#` directive covers its own line only; a `/*` directive covers its comment up to the closing `*/`. Any other directive, for example `# shellcheck`, is flagged; a `#pragma` line in C, C++ or C# is code. The third is a license header: the first run of consecutive comment lines in the file, with only blank lines or a line-1 shebang above it, when any of its lines contains `SPDX-License-Identifier`, `Copyright` or `License` (case-sensitive); the whole run is then exempt. At most 50 warnings are listed, then a count of the rest and a one-line summary that names the scanned extensions and repeats the comment rule. The scan uses heuristic per-language lexers, not parsers, so these known cases can be misread: a JS regex literal right after `)` and comment-like JSX text; shell and Ruby heredoc bodies; Ruby `%q{}`, `%w[]` and `/regex/` literals, `?#` and `?'` char literals, and text after `__END__`; C/C++ backslash-newline continuation of a `//` comment; C++ digit separators (`1'000`); Python f-string holes that reuse the outer quote; C# `$"…"` and `$@"…"` holes, which are not tracked; a Kotlin `"""` string followed by extra quotes, which closes on the first three; and Swift regex literals.
```

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The scanner, its lexers and its output (E644).
- `CLAUDE.md`, which also says comment-length scan (E692), and the comments of the other `tools/comment-*.ts` files and of
  `bin/agc-init.mjs` that do.
- Finer forms the guide leaves to `docs/tickets/E644.md`: `## noqa`, `///nolint`, and a license comment under a Rust `#![`
  attribute.
- Limits the current paragraph does not mention either, such as the 1 MiB file size limit.

## Dependencies / Prerequisites
- E631, E632 and E644 are merged (waves 1 and 2).
- Fan-out manifest `specs/fanout-e631-e692.md`, lane `e645`, wave 3.
- S4's command reads `dist/`, which is committed and which this ticket does not change.
- The planner's choices are recorded in the ticket under `## Decisions made during the work`; no open question.
- No external reference and no design file; Visual Structural Assertions omitted. No schema change.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E645-01 | qa-engineer: run the S1–S4 commands of the ticket on the unchanged documents and record each command with its result in `qa_reports/no-new-test_e645-install-config-docs-describe.txt`; no test file | none | 1 | — |
| T-E645-02 | sr-engineer: replace the scan paragraph of the install guide and the scan's name in the config guide and the contributor file map with the spec's texts, verbatim, one line for one line (S1–S4) | T-E645-01 | 3 | `docs/install.md`, `docs/config.md`, `CONTRIBUTING.md` |
