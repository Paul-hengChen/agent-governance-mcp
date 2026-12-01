# e481-test-names

## Problem Statement
The integration branch `integ/e480` fails CI's *Check ticket scenario tests* step (run 46410416257): `scripts/check-scenario-tests.mjs` reports E481 S2 and S3 as `test not found`. Both test names in `test/e481-ticket-reviewer.test.mjs` contain double quotes; Node's junit reporter writes them as `&amp;quot;` and `scripts/scenario-results-node.mjs` decodes entities only once, so the result title never equals the ticket's Verification title. The human ruled (fan-out manifest `specs/fanout-e480.md`, Decisions 2026-12-01, ruling C) to rename the two tests without double quotes and sync the ticket's Verification lines; the decoder bug is E483, not this lane.

## User Stories
- As the integrator, I want the E481 S2 and S3 test names to survive the junit round trip, so that the integration branch's CI goes green and the PR can open.

## Acceptance Criteria
Ticket: docs/tickets/E481.md

Scenarios affected: S2, S3 (Verification line titles only; Given / When / Then unchanged). No scenario is added under `## Added during build`.

- **AC-done** — after the T-E481-01 commit, CI's two steps run on the lane tree report every named test of every done ticket found and passed.
  proof: `T=$TMPDIR/e481-results.xml; node --test --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=$T test/*.test.mjs; echo "suite=$?"; node scripts/check-scenario-tests.mjs --results $T; echo "check=$?"` prints `suite=0`, `check-scenario-tests: ok — 64 named test(s) in 15 done ticket(s) passed` and `check=0`.

Reporter form (planner's decision, recorded per docs/lane-protocol.md §3 *批次 lane* — a role decision, not a stop condition): the manifest row's done check names `--test-reporter=junit`. Node's built-in junit reporter writes no repo-relative `classname`, so `scripts/check-scenario-tests.mjs` (it matches `file` and `title` exactly, `statusOf`) finds none of the 64 named tests on any tree — measured on the base tree: `64 problem(s) in 64 named test(s)`. CI (`.github/workflows/ci.yml:34`) uses `--test-reporter=./scripts/scenario-results-node.mjs`, which sets `classname` to the repo-relative file; on the base tree that form reports exactly the two problems this ticket fixes (`2 problem(s) in 64 named test(s) from 15 done ticket(s)`, E481 S2 and S3). AC-done uses the CI form, which is what "the PR can pass" means in the ruling.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| test.S2.old | `S2: tw_switch_role("ticket-reviewer") returns the ticket-reviewer SOP with recommended model opus, every earlier role is still accepted, and the role stays outside the routing chain` | test/e481-ticket-reviewer.test.mjs:350 (current), docs/tickets/E481.md:65 |
| test.S2.new | `S2: tw_switch_role(ticket-reviewer) returns the ticket-reviewer SOP with recommended model opus, every earlier role is still accepted, and the role stays outside the routing chain` | specs/fanout-e480.md Lanes row e481 + Decisions 2026-12-01 (人類, ruling C): drop the double quotes, e.g. `tw_switch_role(ticket-reviewer)` |
| test.S3.old | `S3: templates/claude-code-agents/ticket-reviewer.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role("ticket-reviewer")` | test/e481-ticket-reviewer.test.mjs:388 (current), docs/tickets/E481.md:73 |
| test.S3.new | `S3: templates/claude-code-agents/ticket-reviewer.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role(ticket-reviewer)` | same as test.S2.new |

The only change in each name is removing the two `"` characters (in the source file, the two `\"` escapes). The ticket Verification lines become `- Verification: test test/e481-ticket-reviewer.test.mjs — <new name>` byte for byte.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `scripts/scenario-results-node.mjs` single-decode bug (E483) and `scripts/check-scenario-tests.mjs`.
- Any assertion or body of the S2 / S3 tests; any other test name.
- Historical evidence that quotes the old names (`qa_reports/review_T-E481-01.md:16-17`, `qa_reports/tests_e480-e481-ticket-reviewer.md:12-13`, `qa_reports/expected-red_e480-e481-ticket-reviewer.txt:7-8`): these record what wave 1 ran and are not read by any check; left unchanged.
- Any line of `docs/tickets/E481.md` other than the S2 and S3 `Verification:` lines (scenario text keeps `tw_switch_role("ticket-reviewer")` in backticks — prose, not a test name).

## Dependencies / Prerequisites
- Base: `integ/e480` (E480–E482 merged), branch `feat/e481-test-names`.
- Test impact (grep of the whole tree for both old names): the old names appear only in `test/e481-ticket-reviewer.test.mjs:350,388`, `docs/tickets/E481.md:65,73` and the historical `qa_reports/` files above. No test reads E481's ticket file or matches these test names; no other test or script references them. `test/e478-switch-role-install.test.mjs` has an unrelated `S2: tw_switch_role served …` name and is untouched.
- No external references (Resource Audit: zero hits needing fetch).
- Ticket file edit: the two Verification lines are own-ticket lane bookkeeping (docs/lane-protocol.md §3, E471), so they are not in the `touches` cell.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E481-01 | qa-engineer: rename the S2 and S3 test names in `test/e481-ticket-reviewer.test.mjs` per Copy / Strings (bodies and assertions unchanged), sync the S2 and S3 `Verification:` lines of `docs/tickets/E481.md`, run AC-done; sr-engineer confirms nothing to build | none | 1 (+ own ticket Verification lines) | `test/e481-ticket-reviewer.test.mjs` | — |
