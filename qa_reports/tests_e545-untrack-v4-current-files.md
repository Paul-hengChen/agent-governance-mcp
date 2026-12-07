# Tests — e545-untrack-v4-current-files (T-E545-01)

## Placement decision
Branch acted on: the dispatch brief's `Test-file placement` line — no new test file expected
(Constitution §2 *Conditional test writing*). I agree with it and wrote no test file:

- The change only removes two tracked files from git (`git rm` of `.current/feature-split.md` and
  `.current/multi-agent-pipeline.md`). It adds or changes no interface, command, tool or file format,
  so no new behaviour needs a test to pin it.
- S1 is a property of the git index, not of the shipped code. The ticket's own verification command
  checks it exactly. A resident test would assert on the tracked `.current/` set of this repository,
  which is not product behaviour and which every adopter's checkout differs from.
- S2 is the existing full suite. The PM probe in the spec (before and after, at the base tree
  `8936553e`) shows 5238 tests, 5235 pass, 0 fail, 3 skipped, both times. Every test that names
  `feature-split.md` builds its own workspace in a temporary directory, so none depends on the
  tracked files.
- The lane owns no `test/` path (ticket `allowed paths` lists only the two removed files).

## Scenario → Test Map
| scenario | test | verification |
|---|---|---|
| S1 — Neither file is tracked | none (command scenario) | code-reviewer runs the ticket's `node -e "...git ls-files .current..."` command verbatim; expected exit 0 after the change (exit 1 on the base tree) |
| S2 — The full suite stays green | existing full suite | code-reviewer runs `npm test`; expected: no test fails that passed before the change |

Both commands are copied verbatim into `qa_reports/expected-red_e545-untrack-v4-current-files.txt`.

## Open Interface Details
None. The ticket fixes what is removed and what stays tracked.

## Red Reasons
None. No test is expected red, before or after the change. S1's command exits 1 before sr-engineer's
`git rm` and 0 after; it is a command, not a test.

## Note for the judge
`qa_reports/expected-red_e545-untrack-v4-current-files.txt` exists (comment lines only), so it arms
`EXPECTED_RED_DIFF_MISSING`: the review report needs a `## Expected-Red Diff` section (expected: no
reds, none on the manifest) before the PASS write.

## CI runnability
`npm test` runs headlessly. Nothing to flag.
