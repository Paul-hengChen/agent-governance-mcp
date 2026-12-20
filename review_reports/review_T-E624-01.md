# Review — T-E624-01

covers: T-E624-01, T-E624-02, T-E624-03, T-E624-04, T-E624-05

## Summary
Documentation sweep of docs/config.md, docs/arming.md, docs/http-mode.md and docs/install.md so they match 6.0.0 (ticket E624 S1–S7); prose only, no heading, code, content or test change.

## AC Completeness
S1 — implemented — docs/config.md:569-589 (override list drops the five core-SOP roles; "who reads them" names conductor, integrator, spec-workshop, ticket-reviewer and tw_switch_role for coordinator/ticket-reviewer, matching prompts/role-guide.ts:22-28,108-113 and prompts/{conductor,integrator,spec-workshop,ticket-reviewer}.ts; use cases point to roleGuides)
S2 — implemented — docs/config.md:534 (example is const-08-chain-31-mid.md, still overridable; its QA Completion-Evidence rule maps to QA_COMPLETION_EVIDENCE_MISSING)
S3 — implemented — docs/config.md:16-17 (Role SOP / core SOP and Role guide = roleGuides SKILL.md); body uses of "role guide" outside headings now all mean the roleGuides sense
S4 — implemented — docs/config.md:60 (architectureMap row, readers match ARCHITECTURE_MAP_SKILL_FILES in prompts/build.ts:154-158 and tools/role.ts:107)
S5 — implemented — docs/arming.md:28-29 (80% of tokenBudgetPerFeature, matches content/coord-06-host-token.md:9)
S6 — implemented — docs/http-mode.md:62 (agc init --artifacts=repo; option exists in bin/agc-init.mjs)
S7 — implemented — docs/install.md:389 (all three variables, in the order of bin/agent-governance-context.mjs:15-18)

## Correctness
ok

## Quality
optional — docs/config.md:17 — "one of those five roles" leans on the preceding Role SOP item for its antecedent; readable as is.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — all seven scenarios verify (each command exits 0), every rewritten statement holds against the code, headings and the E628 matcher lines are untouched, and the fan-out scope check reports 0 out of bounds.
