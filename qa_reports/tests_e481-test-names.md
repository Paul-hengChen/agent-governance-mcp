# QA test report — e481-test-names (T-E481-01)

## What changed and why
- `test/e481-ticket-reviewer.test.mjs`: the S2 and S3 test names lose their two `\"` escapes, so they now read `tw_switch_role(ticket-reviewer)`. Bodies, assertions, comments and other names are unchanged. Reason: Node's junit reporter writes `"` as `&amp;quot;`, and `scripts/scenario-results-node.mjs` decodes it only once (E483), so CI's *Check ticket scenario tests* step reported S2 and S3 as `test not found`. The human ruled to rename (specs/fanout-e480.md, Decisions 2026-12-01, ruling C).
- `docs/tickets/E481.md`: only the S2 and S3 `- Verification:` lines changed, and their titles now equal the new test names byte for byte. The Given / When / Then text is unchanged.
- Commit: 44b553f5.

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| E481 S2 | test/e481-ticket-reviewer.test.mjs | S2: tw_switch_role(ticket-reviewer) returns the ticket-reviewer SOP with recommended model opus, every earlier role is still accepted, and the role stays outside the routing chain |
| E481 S3 | test/e481-ticket-reviewer.test.mjs | S3: templates/claude-code-agents/ticket-reviewer.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role(ticket-reviewer) |

Test-file placement: I edited the existing file named in the dispatch brief. No new test file.

## Open Interface Details
None. The spec's Copy / Strings section gives the exact names.

## Red Reasons
None. This is a rename only, with no new behaviour, so no test is expected to be red. No expected-red manifest was written: nothing red is expected after the rename, and both renamed tests pass, as they did before. The no-new-test record is `qa_reports/no-new-test_e481-test-names.txt`.

## AC-done result (clean tree after 44b553f5)
```
suite=0
check-scenario-tests: ok — 64 named test(s) in 15 done ticket(s) passed
check=0
```

## Regression
`node scripts/test-lock.mjs -- npm test` exited 0. Of 5094 tests, 5091 passed, 0 failed and 3 were skipped. The suite runs headlessly.
