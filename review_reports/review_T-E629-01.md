# Review — T-E629-01, T-E629-02

covers: T-E629-01, T-E629-02

## Summary
Docs-only re-point of 13 line citations in `docs/agent-map.md` (outside the generated blocks) plus deletion of the R15 release-spec Rulings index line (commit bb6ad18d); qa-engineer recorded no new test (all four scenarios are command-verified, `test/**` outside the lane's allowed paths).

## AC Completeness
S1 — implemented — `docs/agent-map.md`: no citation to an existing file lands on a blank line (ticket S1 command exit 0)
S2 — implemented — `docs/agent-map.md:141` `docs/config.md:21`, `:130` `tools/handoff-orchestrator.ts:277`, `:169` `tools/handoff-orchestrator.ts:151`, `:149` `content/skill-qa-engineer.md:26,50`; the usage-hook citation was already right (ticket S2 command exit 0)
S3 — implemented — `docs/agent-map.md` Rulings index: the R15 line is deleted, with no other index line changed (ticket S3 command exit 0)
S4 — implemented — `npm run -s check:agent-map` exit 0; generated blocks unchanged

## Correctness
ok — independent check: every one of the 308 backticked `path:N[-M][,N]` citations outside the generated blocks, at base map 975b6c90 and at HEAD, paired by position (same count, same paths). For each line number, including both ends of every range, the text at the old number in `git show e82d03c0:<path>` was compared with the text at the new number in the current file. Result: the five sweep-drifted citations (`docs/ticket-format.md:268-270`, `docs/config.md:21`, `CLAUDE.md:212` twice, `CLAUDE.md:217-231`) land on the same base text at both ends. The six already-wrong ones now land on the text the map entry names: `tools/handoff-orchestrator.ts:277` is `export const UPDATE_STATE_GATE_PIPELINE`, `:151` is `const LEASE_TTL_MIN`, `tools/transitions.ts:317-333` runs from `REVIEW_ROUND_CAP` to `SR_RETURN_CAP` (twice), `tools/handoff-parse.ts:612-616` covers the exemptions comment and `loadExemptions`, and `content/skill-qa-engineer.md:26,50` are step 2 Claim and step 7 Hand off. No citation outside the generated blocks is still drifted. The only unchanged citations whose text differs from base are `docs/lane-protocol.md:119` and `content/skill-integrator.md:102`: the sweep replaced text on those same lines, so they correctly stay (spec Edit scope 3). No citation still right at base was touched. A word-level diff shows that nothing else in the map changed: no rewording, and the generated blocks are untouched.
optional — `docs/agent-map.md:131,149` — ruling on the judgment call `content/skill-qa-engineer.md:46` → `45`: accepted. The ticket's Context (the approved contract) names `:46` as off by one, so it had to move. Line 45 is the first bullet under step 6 **Record** (45 tests report Red Reasons, 46 expected-red, 47 no-new-test). It lands on text both entries name ("tests report"), and no scenario pins it. However, the stated reason, "the same −1 shift as `:27,51`", does not hold. Commit 21c98c71 already applied that shift to this citation (47→46), and base `e82d03c0:46` held the expected-red bullet, as it does now. In other words, `:46` was not an off-by-one of the `:27,51` kind. `44-47` (the whole Record step) or the Artifact lines `18-19` would cover all three files these entries name. That would be a follow-up, not a blocker here.

## Quality
ok

## Architecture
ok — edits stay inside the allowed path `docs/agent-map.md`, outside generated blocks; the lane's other files are qa records, spec and `.current/e629/` state.

## Security
ok

## Performance
ok — documentation only; no code path changed.

## Verdict
APPROVED — S1–S4 commands exit 0, every re-pointed citation lands on its cited text at both range ends, no drifted citation was missed, and no other map text changed.
