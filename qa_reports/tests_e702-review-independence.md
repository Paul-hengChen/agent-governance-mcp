# Test report: e702-review-independence

Test-file placement: the dispatch brief names both new files (creation pre-authorized); every other test change is a file named in tasks T-E702-03 to T-E702-06.

## Scenario → Test Map

- S1 → `test/e702-coordinator-sop.test.mjs` — S1: a step whose role subagent is not registered goes to a new general-purpose subagent, never to a role switch in the same context
- S2 → `test/e702-coordinator-sop.test.mjs` — S2: a role with no pin and no installed template gets the model of its shipped template
- S3 → `test/e702-coordinator-sop.test.mjs` — S3: when no subagent takes the review of a change this conversation built, the work stops before the review and the state stays claimable
- S4 → `test/e702-reviewer-and-adapters.test.mjs` — S4: the reviewer's SOP turns away the conversation that built the change, also on the human's order
- S5 → `test/e702-reviewer-and-adapters.test.mjs` — S5: agc init in an empty repository writes adapters whose dispatch line keeps the review out of the building conversation
- S6 → no test: a `command` scenario, code-reviewer runs its command.

Pins moved with the patch: `test/context-budget.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e556-fields-schema.test.mjs`, `test/skill-manifest.test.mjs`, `test/subagent-templates.test.mjs`. Titles changed only in `test/context-budget.test.mjs` (four size caps).

Fixtures: the 11 files of `test/fixtures/compose-golden/` and `test/fixtures/e606/expected-core.md`, made by the spec's `agc trial` command.

## Open Interface Details

- The coordinator SOP is read both from the `teamwork` prompt and from `tw_switch_role("coordinator")` — both serve it, and a client without MCP prompts only has the second.
- "Every dispatch mode" of the constitution is the `teamwork` and `teamwork-lite` prompt, each with and without an armed design — these are the four compositions.
- S4 also runs with and without `host` `claude-code` — the reviewer's SOP and the row are served to every host.
- S5 uses a git repository without a commit as the empty repository.

## Red Reasons

- S1: the fallback paragraph has no general-purpose step, it names clients, and `coord-02` falls back on unknown-subagent-type.
- S2: `coord-02` has no shipped default and tells the coordinator to stop; the brief and the reply check take the tier from the frontmatter.
- S3: the row covers visual work only and writes `Blocked`, as do the *Unavailable judge* bullet and the constitution's bullet.
- S4: the *Clean context* bullet does not name a conversation that built the change.
- S5: the dispatch lines say "not available" and "unverified".
- The other 25 entries: grouped with their reason in `qa_reports/expected-red_e702-review-independence.txt`.
