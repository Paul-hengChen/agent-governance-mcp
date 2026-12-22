# Test report — e638-stale-test-cleanup-shard (qa-engineer)

Ticket: docs/tickets/E638.md. Delete-only / no-new-test ticket: no test is added, no manifest entry is red
(record: qa_reports/no-new-test_e638-stale-test-cleanup-shard.txt). Placement branch: dispatch brief
`Test-file placement` (the 29 existing files only; no new file).

## Scenario → Test Map

All five scenarios are `command` scenarios; the judge runs them. qa ran S1–S5 on a clean tree at 8a02f19e
(after T-E638-08..10):

| scenario | result |
|---|---|
| S1 `npm test` | exit 0 — 5254 tests, 5254 pass, 0 fail, 0 skipped |
| S2 `! grep -nE …` over the 29 files | exit 0 (no match) |
| S3 `! grep _clearRegistryForTests … && node --test` 3 files | exit 0 (88/88 pass) |
| S4 `! grep 121ddc8 … && node --test … "# skipped 0"` | exit 0 |
| S5 AC11 `[E394 re-pin AC-S6]` count = 2 | exit 0 |

Targeted: `node --test test/compose-equivalence.test.mjs test/e90-golden-capture-completeness.test.mjs
test/e178a-integrator-role.test.mjs` — 31/31 pass. `node scripts/check-tickets.mjs` exit 0 on E603, E605, E606,
E607, E609, E611, E614, E617.

## Earlier blocker — resolved by R18

The first pass deleted AC8, which removed the only `readGolden("constitution-monolith.txt")` call, so the e90
class guard failed (5252/5253). Ruling R18 keeps AC8; T-E638-08 restores it, and the e90 guard is green again.
e90, e604, the capture script and the fixture are untouched.

## Per-file changes

T-E638-01 (64f6920e)
- ac-execution: deleted the STAMP_PROVENANCE_SUSPECT rationale comment above `forceSeedStamp(ws)` in seedJudgeInProgress.
- agc-adapters: E101 test keeps only the codex/antigravity half; `claudeTpl` and the claude.md assertions deleted; title and section comment now "codex.md and antigravity.md do NOT carry the standing request".
- agc-feature-lifecycle: deleted AC29 and its now-empty "Docs / security (AC27-AC29)" section header.
- compose-equivalence: 10 titles (8 BUILD_MODES + 2 hook) "is byte-identical to pre-refactor golden" → "matches the current golden snapshot"; deleted the Option R comment; deleted AC8 (later restored by T-E638-08 per R18). Fixture `constitution-monolith.txt` kept.
- constitution-deliverable-guard: deleted the evidence-file.ts:342 comment (kept the "A2 — Required visual sections" label); A2 message now names `gates/visual.ts`; deleted A4 old-wording-absent.

T-E638-02 (7c5e3f68)
- cut-approval-gate: deleted M1 and M2; import reduced to `CURRENT_VERSIONS`; R5 retitled "judge FAIL", seed `lastAgent: "code-reviewer"`, its comments and two assertion messages say judge FAIL; header comment R5 wording too; deleted the R-schema-1 re-baseline comment ("17 after…").
- dispatch-pins: deleted M2 (v19 refuse-loud), M3 (copied chain), the sanity test with its "really is 16" comment, and the whole `schema/versions.js` import.
- drift-baseline: deleted `CURRENT_VERSIONS.config 2`; title now "AC-6: a config fixture already at CURRENT loads unmigrated"; removed the unused `CURRENT_VERSIONS` import.
- e114: deleted the `CURRENT_VERSIONS.handoff 18` sanity line and the "CURRENT is now 15" comment; title drops "the real chain reaches 18"; import reduced to `runMigrations`.
- e115: deleted AC6 and its section header; removed the now-unused `SCRIPT_SOURCE` constant.

T-E638-03 (792ebd06)
- e118: deleted AC5, `BASE_BULLET_SHA256` and its comment, `BASE_EXAMPLE_BLOCK`, `E557_EXAMPLE_BLOCK` with their comments, AC6's byte comparison (kept heading order + AC row checks), AC7 with its re-baseline comments; AC6 retitled; removed the unused `crypto` import; header no longer mentions sha256.
- e128: deleted the forceSeedStamp rationale comment.
- e130: deleted AC4 zero-code-diff and AC14 (with section comment), `unresolvedSha`, `skipIfHistoryAbsent` and their comment, the `execFileSync` import; AC4 section comment drops the zero-code-change/121ddc8 half; AC11 comment drops the `specs/release-sop-history.md` pointer. Both AC11 tests untouched.
- e137: ragStub fixture drops `qa_round: 0`.
- e178a: AC3 drops `PROMPT_REGISTRY.length 11` and the re-pin comments, retitled; AC15 deleted and the now-unused `FANOUT_MANIFEST_TS` constant removed; AC16 drops the `.claude/commands/integrator.md` existence check and re-pin comment, retitled "the paths tracked under .claude/ are exactly this repository's skills"; AC17 drops the skill-frontmatter source read and its comments, title drops "skill-file count updated to 15".

T-E638-04 (f7afed9e)
- e178b-cut-prereview: reader fixture drops `qa_round: 0`.
- e178b-lane-watch: deleted AC7's (3) structural block (R7 literal action; code-anchor alternative not chosen).
- e18: deleted the forceSeedStamp rationale comment.
- e20-e21: deleted the 3 `bookkeeping_write` assertions and the 2 `administrative|untouched|file-mode only` assertions; QA-E21-2, SR-E21-2, CROSS-1 titles drop the bookkeeping clause.
- e22: deleted S1 sanity and its section header (import kept: still used by fixtures).

T-E638-05 (4cecc215)
- e23: deleted AC2-1, AC2-2 and the AC2 section header; removed the whole `schema/versions.js` import (no other user); deleted both STAMP_PROVENANCE_SUSPECT comments.
- e26: deleted the `GATE_REGISTRY.length 27` sanity and the "hardcoded 27" history comment; every hard-coded 27 (7 sites) now `GATE_REGISTRY.length`; R1 title drops "count is 27".
- e28: deleted the forceSeedStamp rationale comment.
- e284: PASS fixture and the 3 expected lane-status strings now name code-reviewer.
- e285: deleted the two `scripts/fanout.mjs` usage-text assertions; removed the now-unused `FANOUT` constant.

T-E638-08 (9abdebd6) — R18
- compose-equivalence: AC8 restored with title `compose-equivalence: cat(manifest fragments in order) === the raw fragment snapshot (constitution-monolith.txt)`; section comment and assertion message say "raw fragment snapshot" (section comment also drops the "15" count); `CONSTITUTION_SEGMENTS` import restored; `readGolden("constitution-monolith.txt")` line unchanged. The header comment again names the check ("...and that the fragments concatenate to the raw fragment snapshot"), consistent with AC8 existing.
- docs/tickets/E617.md S2 Verification line now names the current hook-full title (R19, same commit as the test edit).

T-E638-09..10 (8a02f19e) — R19, R21
- docs/tickets/E603, E605, E606, E607, E609, E611, E614: the `AC16: interim …` Verification line now names `AC16: the paths tracked under .claude/ are exactly this repository's skills` (renamed in T-E638-03, not deleted, so R20 does not apply). Only that line changed in each file.

T-E638-06 (8b751757)
- e289: deleted AC-E289-2 and the unused `CURRENT_VERSIONS` import.
- e291: deleted AC-E291-11 / D3 (config 2) and the unused `CURRENT_VERSIONS` import (other AC-E291-11 tests kept).
- e292-config-sister-repos: deleted `CURRENT_VERSIONS.config 2`, kept the no-rewrite check; title "AC-E292-2 a v2 config with the key is not rewritten"; import removed.
- e292-external-deps-validate: fixture lane-status line names code-reviewer.

## Open Interface Details

None (no new interface; test-only removals).

## Judgement calls

- e26: also retitled R2 ("=== GATE_REGISTRY.length"), U1 ("full-registry coverage") and D1 ("full-registry zero_fire coverage"); their titles quoted the 27 the ticket removes from the bodies.
- cut-approval-gate R5: the two assertion messages with "QA-FAIL" were updated with the title (same test, R9 wording).
- Left untouched (not on the list): constitution-deliverable-guard line 45 message still names `tools/evidence-file.ts`; dispatch-pins M1b re-baseline comment ("now 15 … v16"); cut-approval-gate XR1 comment "after a QA-FAIL bounce"; e114 AC1 literal 18s in `applied`/payload; e178b-lane-watch fixtures' `qa_round: 0`. Candidates for the later repo-wide comment cleanup.

## Red Reasons

None: no new or updated test is expected red. The restored AC8 is green at its commit (the fragments already concatenate to the snapshot), so it is not a manifest entry; the full suite is green.
