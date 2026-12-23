# Test report — e691-delete-test-comments

Ticket: `docs/tickets/E691.md`. Author: qa-engineer, 2026-12-23. No verdict is given here.

## Commits

| task | commit |
|---|---|
| T-E691-01 | 8e3978fa |
| T-E691-02 | b8ade9a0 |
| T-E691-03 | f56655aa |
| T-E691-04 | 00148c51 |
| T-E691-05 | 6aed8533 |
| T-E691-06 | addd1d16 |
| T-E691-07 | 60143522 |
| T-E691-08 | 4a8ad62c |
| T-E691-09 | bc123f9a |
| T-E691-10 | 34f3fcf5 |
| T-E691-11 | c0fe2556 |
| T-E691-12 | bf768d6e |
| T-E691-13 | 28efd2d0 |
| T-E691-14, the deletion commit | e1525fe6 |

## Scenario → Test Map

Test file placement: existing test files only, no new one.

| scenario | test or command | state at e1525fe6 |
|---|---|---|
| S1 | the ticket's command | its first and third part exit 0; the second (`npm run check:no-comments`) covers `test/` only after T-E691-15 |
| S2 | the ticket's command | exits 0 |
| S3 | `test/check-no-comments.test.mjs` — E646 S11: with no target every file of the scope and nothing outside it is checked, also in a directory without .git | red, see below |
| S4 | the ticket's command | for the judge; needs T-E691-15 |
| S5 | `test/e517-coord-batch-stop-lease.test.mjs` — E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size | green: the test itself was the thing to change (T-E691-03) |
| S6 | the ticket's command | exits 0: the 86 listed names are gone, no other |
| S7 | the ticket's command | exits 0: the 27 titles are there |
| S8 | the ticket's command | for the judge; the files under `test/` are gone, the capture script and `CONTRIBUTING.md` follow in T-E691-15 |
| S9, S14 | the ticket's commands | for the judge; need T-E691-15 |
| S10 | the ticket's command | for the judge; needs T-E691-16 and T-E691-17 |
| S11, S12 | the ticket's commands | for the judge; need T-E691-18 |
| S13 | the ticket's command | for the judge; needs T-E691-19 |
| S15, S16 | the ticket's commands | for the judge, on the finished branch |

## Open Interface Details

None in an interface. The deletion script had to decide four points of layout the ticket leaves open:

- A block that held only a comment on its own line becomes `{}`, as the source files write it, not `{ }`.
- A comment between two pieces of code on one line goes with the blanks on one side, so one blank stays after a comma.
- Where the first lines of a file were a comment, the blank line after it goes too; no file starts with a blank line.
- A `catch` block whose comment stood on a line of its own keeps its two braces on two lines.

## Red Reasons

Full suite at e1525fe6: 5084 tests, 5079 pass, 5 fail, none skipped; `pretest` exits 0. The five are the entries of
`qa_reports/expected-red_e691-delete-test-comments.txt`, and T-E691-15 turns them green.

- `test/check-no-comments.test.mjs`, E646 S11: the check still leaves `test/` out, so it does not list the four files.
- `test/e90-golden-capture-completeness.test.mjs`, E90 class guard (count of 11): the capture script still writes the
  constitution snapshot, so it captures 12 files.
- The same file, E90 class guard (captured set equals the set on disk): the snapshot is captured and no longer on disk.
- The same file, E90 class guard (fixtures the suites read): the snapshot is captured and no suite reads it.
- `test/e573-capture-stand-in.test.mjs`, S1: a capture on a scratch copy writes the snapshot back.

Until T-E691-15 `node scripts/check-scenario-tests.mjs --run` exits 1 with one problem: the done ticket E646 names the red
E646 S11.

## The deletion commit

- Before it: 451 tracked `.mjs` files under `test/`. It changes 447 of them, each held a comment; no file had only a gap.
- 19,165 comments; 536 lines added (code lines that lost a trailing comment, and moved blank lines), 21,728 deleted. The
  trial of the ticket counted 19,193 comments in 447 files, on its own version of the hand edits.
- 47 `catch` blocks and one `while` body held only a comment and are empty now, as the ticket says.
- No string or template literal holds two blank lines in a row, so the gap check of S1 finds nothing in one.
- No text fixture changed. Outside `test/` the commit holds two files under `.current/`.

## Names that nothing uses, left alone

They were unused before this ticket and are not in its list:

- `TOOL_REGISTRY` in `test/feature-lease.test.mjs`
- `parseSkillFile` in `test/e423-spec-workshop.test.mjs`
- the `COPY` entry `da.edge` in `test/e453-served-text-v5.test.mjs`
- `hasVisualBaselinesInDesign`, `ARMED_DESIGN` and `carryForwardReport` in `test/pixel-gate-attestation.test.mjs`
- `getActiveStorage` in `test/cut-approval-gate.test.mjs`
- `renderJoinPreconditionReport` in `test/e115-join-precondition.test.mjs`
- `sanitised` in `test/qa-flow.test.mjs`
- `spawnSync`, `scopeDecisionWhyRecordsMiniChain` and `which` in `test/release-staging.test.mjs`
