# Review — T-E595-01

covers: T-E595-01, T-E595-02, T-E595-03, T-E595-05, T-E595-06

## Round 1 — APPROVED — by code-reviewer

## Summary
Adds the optional ticket field `stack:` (parser name rule, checker pack check, template and format doc), resolves the active ticket's stack ahead of `defaultStack` on both SOP render paths, and copies `.current/stack-*.md` into new lanes under the `.config.json` condition; diff `87b24766...4b37b09d`, 27 files, all inside the lane's owned set (fan-out check: 0 out of bounds). T-E595-04 is voided.

## AC Completeness
S1 — implemented — prompts/build.ts resolveTicketStack + stackName callback; tools/role.ts activeFeatureOf + stackName callback
S2 — implemented — same callbacks: the ticket stack is tried before loadConfig(...).defaultStack
S3 — implemented — resolveTicketStack returns undefined for LEGACY_LANE, no matching id, or no/empty stack field
S4 — implemented — tools/ticket-file.ts stackPackProblem checks `<cwd>/.current/` and the install's `content/`
S5 — implemented — tools/ticket-file.ts checkFields name-rule problem; stackPackProblem skips a bad name (no lookup)
S6 — implemented — templates/ticket.md empty `stack:` line; `node scripts/check-tickets.mjs templates/ticket.md` exits 0
S7 — implemented — bin/agc-init.mjs bootstrapLaneEnv stack-pack copy loop after the config copy block

## Correctness
Tests: every scenario S1–S5 and S7 has one test on the public interface (dist build/role exports, scripts/check-tickets.mjs, `agc feature start`) whose assertions fail on a wrong outcome; S3 keeps a fixture-b ticket in every case so a non-active-ticket lookup would be caught; S5 plants a path a traversal lookup would find. Named verification titles match the tests verbatim. The e422 AC1 re-baseline is inside allowed paths. Copy / Strings audit: all eight entries match the spec verbatim.
optional — bin/agc-init.mjs:2101 — `fs.statSync` inside the filter throws on a dangling `stack-*.md` symlink and the catch then drops every pack for that lane; a per-entry try would keep the others. No scenario covers it.

## Quality
recommended — test/e595-ticket-stack-field.test.mjs:1 — the 18-line file header (agc check comment warning, limit 7) restates the ticket; trim to WHAT/WHY and point at docs/tickets/E595.md.
optional — tools/ticket-file.ts:80 — MODULE_ROOT / CONTENT_DIR sit between SCENARIO_SECTION and ADDED_SECTION, splitting the section constants.

## Architecture
ok — D5 placement honoured (lookup in prompts/build.ts; tools/ticket-file.ts gained no runtime export and no lane-paths import; scripts/check-tickets.mjs and prompts/stack-manifest.ts unchanged); D6 changes only the two stackName callbacks, so a SOP without a slot token reads no ticket.

## Security
ok — a stack value is only used as a path after isStackName accepts it (checker and E594 loader); the ticket scan reads only `.md` files of the resolved ticket directory.

## Performance
ok — the ticket-directory scan runs only when a SOP holds a slot token, once per compose; no regression vs base.

## Verdict
APPROVED — every scenario S1–S7 is met by the diff, the full suite is clean, and no finding is required.
