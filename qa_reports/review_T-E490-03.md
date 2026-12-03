# Review — T-E490-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-03T03:51:55.510Z — FAIL — by code-reviewer

suite-result: 5150/5152 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED. One required finding: tools/conductor.ts hostLookup prints hint.not-set for any origin resolution with an originHost, including host unknown, so a no-key workspace with origin gitlab.example.com gets "detected unknown ... run agc init --pr-host=unknown", and agc init rejects that value (E489 init.bad-value). Existing code already decides the case: E489 splits the origin result into detected (init.detected / pr-host.origin, the form hint.not-set copies) and unknown (init.unknown / pr-host.unknown), and out.pr-unverifiable already names the unknown host to the human. So limiting the hint to github / azure-devops adds no string and needs no ruling; it is a defect this ticket introduces, fixed in this lane (lane-protocol §3 batch lane / §4). Route: qa-engineer appends a scenario under the ticket's ## Added during build (Added: line + Verification: test line) asserting no hint.not-set on open or wave-done for an unknown host while out.pr-unverifiable still prints, adds the test and an expected-red entry; then sr-engineer limits hostLookup to host github|azure-devops and rebuilds dist. S1-S9 pass; the expected-red manifest is all green with no red off it; the file boundary is clean; hygiene is clean; dist matches a fresh build. Optional: share the manifest read between preFetchTarget and openTargetBranch; pm may note the rule in spec constraint 7.

