# Test report — e646-check-script-finds-comments (T-E646-01, T-E646-02, T-E646-03)

Updated after review round 1 (`review_reports/review_T-E646-01.md`).

Placement: the dispatch brief's `Test-file placement` line — new file `test/check-no-comments.test.mjs`, existing file `test/e558-wiring.test.mjs`.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/check-no-comments.test.mjs` | E646 S1: a line, a block and a trailing comment are listed, a line-1 shebang and // inside a string, a template literal and a regular expression are not |
| S2 | `test/check-no-comments.test.mjs` | E646 S2: a part named by top-level declarations holds its own leading comments and no others, so a cleaned part passes while the rest of the file still fails |
| S3 | `test/check-no-comments.test.mjs` | E646 S3: --same-code passes when only comments and whitespace changed since the commit and fails, naming the file and line, when a code token changed |
| S4 | `test/check-no-comments.test.mjs` | E646 S4: --cites passes when every citation of a changed file names its line's new number and fails when one was left behind |
| S4a | `test/check-no-comments.test.mjs` | E646 S4a: a range end may move onto lines added directly after the old end, and nowhere else |
| S4b | `test/check-no-comments.test.mjs` | E646 S4b: a changed file cited a different number of times than at the commit fails, naming the file and both counts |
| S5 | `test/check-no-comments.test.mjs` | E646 S5: a part whose name is no top-level declaration cannot be checked and exits 2 |
| S6 | `test/check-no-comments.test.mjs` | E646 S6: --ratchet names a file that was clean at the merge-base, or is new, and has a comment now, and leaves a file that already had comments alone |
| S7 | `test/e558-wiring.test.mjs` | E646 S7: pretest runs the build, then the agent-map check, then the no-comments ratchet, and nothing else |
| S10 | `test/check-no-comments.test.mjs` | E646 S10: every comment is listed once wherever it stands between two tokens, and comment-like text inside strings, templates and regular expressions never is |
| S11 | `test/check-no-comments.test.mjs` | E646 S11: with no target every file of the scope and nothing outside it is checked, also in a directory without .git |
| S12 | `test/check-no-comments.test.mjs` | E646 S12: whatever stops the script from running exits 2 with a message on stderr, never 1 |
| S13 | `test/check-no-comments.test.mjs` | E646 S13: --cites accepts the new numbers of a comment that stayed and of a code line that lost its trailing comment, and fails when the code line's is one off |
| S14 | `test/check-no-comments.test.mjs` | E646 S14: without a base to compare with, --ratchet prints one warning line and exits 0 |
| S16 | `test/check-no-comments.test.mjs` | E646 S16: --cites lists a citation of a changed line for the reviewer without failing, and still fails a wrong citation of an unchanged line of the same file |
| S17 | `test/check-no-comments.test.mjs` | E646 S17: --same-code fails, naming the file and line 1, when the line-1 shebang was removed or changed, and passes when only the comments below it were removed |
| S18 | `test/check-no-comments.test.mjs` | E646 S18: --same-code fails, naming the file and line, when removing a comment joins a return to the value on the next line, and passes when the line break stays |
| S8 | none, command | `node scripts/check-no-comments.mjs scripts/check-no-comments.mjs` |
| S9 | none, command | `npm test` |
| S15 | none, command | the command in the ticket (grep, `--cites` on the real map, `check:agent-map`) |

S16, S17 and S18 were added to the ticket under `## Added during build`. The E558 S8 test in `test/e558-wiring.test.mjs` keeps its title and now
checks that the build and then `check:agent-map` are the first two parts of `pretest`; it is green before and after.

## Open Interface Details

- A comment is reported on a stdout line that starts with `<path>:<line>`, the path as the target gave it (relative to the root for the walk); what follows is free — spec, *findings*.
- `--same-code` names the file and the line of the first difference on one stdout line; the line is the first number after the file name (`f.ts:3`, or `f.ts, line 3`) — the spec fixes the content, not the form, and a line number of `<base>` must not pass for it.
- `--cites` prints a wrong citation on stdout as the doc writes it (`f.ts:10`), and a changed count as one stdout line holding the file and both numbers — one line per finding.
- A citation listed for the reviewer appears as the doc writes it, on stdout or stderr — the spec does not name the stream.
- The ratchet's warning is one line on either stream and nothing else is printed — "prints one warning line".
- The wording of messages is not tested; on exit 2 stderr must be non-empty.

## Red Reasons

- S17: `--same-code` does not compare the line-1 shebang yet; it exits 0 when the shebang was removed and when it was changed. The part of the test in which only the comment goes passes today.

Every other test of both files is green: `scripts/check-no-comments.mjs` has the behaviour already, S18 and the cases below included.

## Cases Added After Review Round 1

| finding of the review | where | today |
|---|---|---|
| shebang removed or changed under `--same-code` | S17, new scenario | red |
| same tokens parsed differently | S18, new scenario | green |
| S4a "nowhere else": a single line, a list entry, a range start | S4a test | green |
| a file TypeScript cannot parse (finder, `--same-code`, `--cites`, `--ratchet`); a part that holds nothing (`#a..a`, `#..a`) | S12 test | green |
| `--ratchet` with no file of the scope (recommended) | S12 test | green |
| a citation past the end of the file at `<base>`, or of a file `<base>` does not have (recommended) | S16 test | green |

The review's optional items (the `master` refs, a citation of a shebang line, one of a blank line inside a template literal) have no test.

## Runs

- Each new green case was run against copies of the script, in a scratch directory outside the repository, with that one behaviour broken: 15 copies, and in each the test of the case goes red with the message of that case.
- S17 was run against five more copies: with the shebang compared it is green, so the fixture is right; with only a removed one, only a changed one or only whole files covered, or with the wrong line named, it is red.
- To break the script the test author had to read it. The new cases come from the review report and the ticket.
- Round 1: the 14 script tests passed against a throwaway stub before the script existed, and 25 of 27 broken variants of the stub failed at least one test.
- `node scripts/check-tickets.mjs docs/tickets/E646.md`: 0 problems. `node scripts/check-doc-reads.mjs` on the test file: exit 0.
- Headless, no network; the scratch repositories use their own git config, identity and branch names.
