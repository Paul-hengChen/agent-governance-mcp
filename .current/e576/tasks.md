<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E576-01 [P2] E576 S1: add one §3 bullet to docs/lane-protocol-addendum.md — code-reviewer's pre-PASS full suite is `npm run pretest`, then `node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<file> test/*.test.mjs`, then `node scripts/check-scenario-tests.mjs --results <file>`, PASS only on exit 0, no extra suite run; qa records no new test (command scenario) | depends_on: none
