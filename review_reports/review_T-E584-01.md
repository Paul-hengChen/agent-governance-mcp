# Review — T-E584-01

covers: T-E584-01, T-E584-02, T-E584-03

## Round 1 — APPROVED — by code-reviewer

## Summary
Re-points the 45 citations in `docs/agent-map.md` that go into `tools/fanout-manifest.ts`, `tools/lane-launch.ts` and `bin/agc-init.mjs` at the merged code, adds 2 citations (47 in all), and extends the finish *Deleted:* sentences on map lines 143 and 216 to cover E585's lane-added reports. The diff changes only `docs/agent-map.md` (16 lines added, 16 removed), plus the qa audit and lane bookkeeping.

## AC Completeness
S1 — implemented — docs/agent-map.md:129-232. I followed all 47 citations into the three files at HEAD, and each one lands on the code its sentence describes. Every re-pointed citation agrees with the merged location in qa's independent audit (qa_reports/citation-audit_e584-map-citations.md), apart from the two judgement calls ruled below. No sentence citing the three files contradicts the merged behaviour.
S2 — implemented — `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` exits 0; the map is 49,086 bytes.

## Correctness
ok. Rulings on the two judgement calls:
- Row 13 (`tools/lane-launch.ts:92,749` → `93,776`): upheld. Line 93 is the `OUT.waiting` text and line 776 is `if (!c.met) { this.deps.out(OUT.waiting(...)) }` in `plan`. At HEAD, line 749 is `private async wake(`, so keeping 749 would have been wrong.
- Row 17 (`tools/lane-launch.ts:102` → `749-754`): upheld. The sentence says "usage-limit pauses wake by the launcher". Lines 749-754 are `wake()` ending in `OUT.woken`. qa's content-equivalent line 103 is `pausedStopped`, the "automatic continue stopped" message, which describes the case where no wake happens.
- Line 143: the added clause ("plus those the lane's own non-merge commits added after the recorded fork point (name match only with no fork point record)") matches `planLaneReportRemoval` (bin/agc-init.mjs:3356-3380) and its union in both finish verbs (4513-4519 for `--shipped`, 4621-4623 for `--abandoned`).
- Line 216: the `--abandoned` clause matches `laneReports` at 4590 and the union at 4622. These also agree with the usage text at 1505-1510.
- Line 144 ("as `qa_reports/*`") follows from the corrected line 143.
- I checked the E581, E582 and E583 changes against the sentences that cite those regions (relaunch acceptance 929-937, lock queue 1144-1159, `check --cut` 2993, 2789). None of those sentences is contradicted.
- No test was added. That is correct: `test/**` is forbidden in this lane, and neither scenario has a `test` verification (qa_reports/no-new-test_e584-map-citations.txt).

## Quality
ok

## Architecture
ok. The generated blocks are untouched, no Rulings index line was added (out of scope per the ticket), and `node scripts/fanout.mjs check specs/fanout-e580-e585.md e584` reports 9 files changed, 0 out of bounds.

## Security
ok. No absolute local paths appear in the qa reports, the spec or the map.

## Performance
ok

## Verdict
APPROVED. All 47 citations land on what their sentences describe, the two E585 sentence gaps are corrected, and S2 exits 0.

Independence note: `tw_get_state` returned sr-engineer's pending_notes together with the state. I made my verdict by reading each target at HEAD and comparing it with qa's audit table, not with sr's notes. sr, qa and this review all ran on opus, so same-model bias is possible. The citation checks are mechanical, which limits that risk.
