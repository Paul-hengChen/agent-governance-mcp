# e646-check-script-finds-comments

## Problem Statement
The deletion tickets E647–E688 and E690 remove about 7,300 comments from 130 source files and must prove, file by
file, that the comments are gone, that the code did not change and that the documents still cite the right lines. No
tool does that today: `npm run check:agent-map` catches only a citation past the end of a file, and E633 showed that a
quick walk over syntax nodes reports "clean" with 53 comments left. A file that was cleaned can also gain a comment
again before the last ticket (E689) turns on the full check.

## User Stories
- As the agent on a deletion ticket, I want one script that finds comments, compares code tokens and checks moved
  citations, so that each scenario of the ticket is one command.
- As a maintainer, I want `npm test` to fail when a clean file gains a comment, so that finished work stays finished.

## Acceptance Criteria
Ticket: docs/tickets/E646.md

S1, S2, S3, S4, S4a, S4b, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15

S10–S15 are under `## Added during build`. The pm decisions behind the contract below are in the ticket's
`## Decisions made during the work`.

## Behaviour Contract
`scripts/check-no-comments.mjs`, plain Node, no import from `dist/`.

### All modes
| topic | contract |
|---|---|
| root | The current directory. Targets, docs and the walk are relative to it; git runs in it. TypeScript is loaded from the script's own location, so a scratch repository needs no `node_modules`. |
| exit 0 | The check holds. |
| exit 1 | A comment, a token difference or a wrong citation was found. |
| exit 2 | It cannot run: unknown or combined options, `--same-code` or `--cites` without a `<base>` or without a target, an empty `<base>` or one git cannot resolve to a commit, a file missing on disk or at `<base>`, a malformed `#` part, a declaration name not found, `<to>` before `<from>`, TypeScript not loadable, any unexpected error. The message goes to stderr. |
| precedence | Every target is evaluated and every finding printed; 2 wins over 1, 1 over 0. |
| findings | On stdout, one line per finding, starting with `<path>:<line>` for a comment. |
| git | Results do not depend on the user's git diff settings (external diff, prefixes, rename detection, colour). |

A comment is any `//` or `/* */` comment the TypeScript parser sees between two tokens, wherever it stands (S1,
S10). It is listed once, at the line it starts on. A line-1 shebang is not a comment. Text inside a string, a
template's literal part, a regular expression or another comment is not a comment.

R1's scope: `*.ts` except `*.d.ts`, outside the root's `dist/`, `test/`, `.current/` and outside any `node_modules/`;
`bin/*.mjs`; `scripts/*.mjs`; `.claude/skills/agc-release-engineer/scripts/*.mjs` (the last three not recursive). The
walk reads the file system only, follows no symbolic link and enters no nested directory that has its own `.git`.

### `[<target>…]` — find comments
- `<path>` is the whole file. It need not be in R1's scope.
- `<path>#<from>..<to>` is a part. A name matches a top-level function, class, interface, type, enum or variable
  declaration; the first match counts (`writeHandoffState` has three overload declarations). An empty `<from>` is the
  top of the file, an empty `<to>` its end.
- Comments between the previous statement and a declaration belong to the declaration's part, except one that starts on
  the line where the previous statement ends, which belongs to the previous part.
- No target: the whole scope. No file of the scope found: exit 2.

### `--same-code <base> <target>…`
- Compares the sequence of code tokens (kind and text) of the whole file with the same path at `<base>`, also when the
  target names a part; the part's names must still exist.
- Names each file that differs and the line of the first difference.

### `--cites <base> <doc>…`
- Citation form: the one `scripts/check-agent-map.mjs:80` reads: `path:N`, `path:N-M`, `path:N,M,…` in backticks.
- A changed file is one that differs between `<base>` and the working tree, new and untracked files included. Citations
  of unchanged files are not checked.
- For each changed file: a different number of citations in the doc than at `<base>` → exit 1 naming the file and both
  counts. Otherwise the k-th pairs with the k-th; a pair whose form or entry count differs is a wrong citation.
- Each endpoint (single line, range start, range end, list entry) is judged by what it named at `<base>`:

| the line at `<base>` | file in R1's scope | any other file |
|---|---|---|
| left unchanged by the diff | must name its new number; a comment or blank line may instead name any code line | must name its new number |
| code line that only lost its trailing comment | must name its new number | — (not told apart: changed) |
| comment or blank line, changed or removed | must name a code line now | listed for the reviewer, not failed |
| code line, changed or removed | listed for the reviewer, not failed | listed for the reviewer, not failed |

- A range end whose line is unchanged may instead name any line the diff added directly after it (S4a).
- A code line is a line that holds any part of a code token, a line inside a multi-line template literal and the
  shebang included.

### `--ratchet`
- Base: the first of `@{upstream}`, `refs/remotes/origin/main`, `refs/remotes/origin/master`, `refs/heads/main`,
  `refs/heads/master` that resolves to a commit (the order of `tools/comment-scan.ts:180-196`), then its merge-base
  with `HEAD`.
- Checks each file of R1's scope in the working tree, untracked ones included. One that had no comment at the base, or
  did not exist there, and has one now is named with its lines → exit 1. One that had a comment at the base is not
  checked.

| case | exit |
|---|---|
| not a git work tree, git not installed, or no commit yet | one warning line, 0 |
| none of the five refs resolves | one warning line, 0 |
| the first ref that resolves has no merge-base with `HEAD` (shallow clone, unrelated history) | one warning line, 0; the next ref is not tried |
| CI (`.github/workflows/ci.yml:17-19`, `fetch-depth: 0`) | not run: the Test step calls `node --test`, so `pretest` never runs there; E689 adds the CI check |
| TypeScript not loadable | 2 |

### Command forms the later tickets use
Every form in the `Verification:` lines of E647–E690 and E692 is covered: one to five targets in one call, parts and
whole files mixed (E650, E652, E653, E655, E667); `--same-code "$(git merge-base HEAD origin/main)"` with the same
target lists; `--cites` with one doc or two (E657, E658); no target in an `agc trial` copy, which has no `.git` and a
linked `node_modules` (E689 S4, which needs exit 1 and not 2). The part names they use (`isSafelyLinkedOutside`,
`runFeatureReseed`, `executeFindingsPreserve`, `PATH_START`, `ownedLine`, `ALL_AGENT_NAMES`, `writeHandoffState`) are
top-level declarations today.

### Wiring
- `pretest` becomes exactly `npm run build && npm run check:agent-map && node scripts/check-no-comments.mjs --ratchet`.
  No line is added to `package.json`, so no citation of it moves.
- `test/e558-wiring.test.mjs`: a new test for S7 pins that exact value; the E558 S8 test keeps its title and checks that
  the build and then `check:agent-map` come first. S7's `Verification:` line then names the new test's title.
- `docs/agent-map.md:185`: the `pretest` part of the entry also names `node scripts/check-no-comments.mjs --ratchet`,
  without a line number: a new citation of a changed file would fail `--cites`. `:161`, `:173` and `:186` stay true and
  keep their `package.json` citations.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| comment.line | `{path}:{line}` at the start of the line | docs/tickets/E646.md Context (`file:line`) |
| messages.other | the ratchet warning, the citation, token and count messages, usage and errors | authored-here — developer tool output; qa-engineer fixes what the tests match (paths, lines, counts) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Deleting any comment (E647–E688, E690); a package script and the CI step for the full check (E689); `CLAUDE.md` (E692).
- `CONTRIBUTING.md:215` and `CLAUDE.md:186`, which say `pretest` builds: still true, outside the allowed paths.
- Comments in `test/`; the `agc check` scan; changing `tools/comment-scan.ts` or sharing its code.
- Short-form citations (`:418`) and files named without a line.

## Dependencies / Prerequisites
- E637 is merged (`depends on`), so the map is free to edit in wave 5; `docs/agent-map.md` is this lane's for the wave.
- `typescript` is already a devDependency.
- External references: none in the ticket. No design source.
- Baseline at `39c14016`, counted in two independent ways: 130 files in scope, 7,320 comments; only
  `tools/comment-scan.ts` and `tools/transitions.ts` have none, so the ratchet guards those two and new files today.
- This branch must pass its own ratchet: the only file of the scope it adds is the new script (S8).
- The cut is serial, one script and its wiring: T-E646-01 and T-E646-02 share the test file, T-E646-04 and T-E646-05 the
  script.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E646-01 | qa-engineer: tests for finding comments, parts, the scope walk, `--same-code` and exit 2 (S1, S2, S3, S5, S10, S11, S12) in scratch directories and repositories | none | 1 | `test/check-no-comments.test.mjs` |
| T-E646-02 | qa-engineer: tests for `--cites` and `--ratchet` (S4, S4a, S4b, S6, S13, S14) in scratch repositories | T-E646-01 | 1 | `test/check-no-comments.test.mjs` |
| T-E646-03 | qa-engineer: S7 test pins the new `pretest`, E558 S8 keeps its title; expected-red list of all new tests; test names filled into the ticket's Verification lines | T-E646-02 | 1 | `test/e558-wiring.test.mjs` |
| T-E646-04 | sr-engineer: the script without comments: arguments, exit codes, comment finder, parts, scope walk, `--same-code` (S8) | T-E646-03 | 1 | `scripts/check-no-comments.mjs` |
| T-E646-05 | sr-engineer: `--cites` and `--ratchet` in the script | T-E646-04 | 1 | `scripts/check-no-comments.mjs` |
| T-E646-06 | sr-engineer: ratchet in `pretest`, map entry, full suite green (S9, S15) | T-E646-05 | 2 | `package.json`, `docs/agent-map.md` |
