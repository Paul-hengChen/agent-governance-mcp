# Review — T-E561-01

covers: T-E561-01, T-E561-02, T-E561-03, T-E561-04, T-E561-05

## Round 1 — APPROVED — by code-reviewer

## Summary
E561: the agent map corrects the release path, chain-after-PASS and build-gate statements, adds a CI/npm/release-script enforcement tier and the eleven missing processes (corrections 4–14), and raises the map cap from 40,960 to 102,400 bytes in the checker, its test pin and the rulings index (diff `e1faa2cf...HEAD`).

## AC Completeness
S1 — implemented — docs/agent-map.md:167 (release-engineer is the manual path, `docs/release-cd.md:3,109-117`), :207 (four roles after `code-reviewer:PASS`, `tools/transitions.ts:266-271`, release batched), :189 (build gate: prompt plus CI and scripts); old statements at base :167/:188/:198 gone
S2 — implemented — docs/agent-map.md:177 (three tiers) and the "Third tier, CI and scripts" list :197-203 citing `.github/workflows/ci.yml`, `package.json:20-25`, `scripts/release.mjs`
S3 — implemented — corrections 4–5 Release bullets :211-212; 6–7 third-tier list; 8–9 Lane lifecycle; 10–13 mailbox paragraph and three sub-bullets; 14 Rule enforcement lease line and roll-up / join-precondition line
S4 — implemented — scripts/check-agent-map.mjs:12,20,207; test/e558-check-agent-map.test.mjs:25,136-160
S5 — implemented — `npm run build && npm run check:agent-map` exit 0; map 45,262 bytes
S6 — implemented — docs/agent-map.md:254 cites 2026-12-11 R1; grep finds no 40 KB / 40,960 statement
S7 — manual — the human's fresh-session check (questions 4–17)

## Correctness
recommended — docs/agent-map.md:189 — "CI builds and tests every push and pull request" is broader than `ci.yml:3-7` (push only to `main`, `feat/**`, `integ/**`, `release/**`; PR only to `main`); the third-tier line :199 states it exactly, so a reader following the map is not misled.
optional — docs/agent-map.md:189 — `scripts/release.mjs:1462-1466` covers the test step (TEST_FAILED) only; the build step is at `scripts/release.mjs:1454-1455` (BUILD_FAILED). The claim is true; the line range is narrower than the claim.
Tests: S4's named test exists with the exact title, pads to CAP+1 and CAP via `padToBytes` with byte-length assertions, asserts exit 1 with a stderr line naming 102,401 and 102,400 and exactly one problem, then exit 0 at 102,400; it would fail on the old 40,960 cap (manifest red reason confirmed by the diff). qa changed only that test plus the CAP constant.

## Quality
ok — index-and-relations style kept; every added line cites a source; no SOP text copied. Spot-verified at HEAD: `docs/release-cd.md:3-13,20,34,35,59-69,71-117`, `.github/workflows/release.yml:27-42`, `.github/workflows/ci.yml:3-42`, `package.json:13-25`, `scripts/release.mjs:519,1236,1522`, `tools/transitions.ts:266-271`, `content/skill-release-engineer.md:36,37,52`, `content/coord-03-core-fallback.md:11`, `content/skill-integrator.md:115-145,203`, `docs/lane-protocol.md:94-177`, `bin/agc-init.mjs:1491-1527`, `tools/lane-launch.ts:19`, `scripts/check-scenario-tests.mjs:3`.

## Architecture
ok — generated blocks (lines 9–122) untouched; edits confined to the allowed paths plus the ticket's S4 Verification line and lane bookkeeping (`.current/e561/`, `specs/`, `qa_reports/`). Copy / Strings `checker.size-error`, `checker.comment-cap`, `rulings.cap-line` match the spec verbatim.

## Security
ok — no absolute local paths in the tracked changed files; `npm audit --audit-level=high` exit 0.

## Performance
ok

## Verdict
APPROVED — every automatable scenario (S4, S5) passes, the device-or-person scenarios S1–S3 and S6 check out against cited sources at HEAD, and no finding is required; S7 remains the human's.
