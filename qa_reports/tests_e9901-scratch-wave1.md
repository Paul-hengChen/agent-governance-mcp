# Test report: e9901-scratch-wave1 (T-E9901-01)

Test-file placement: brief pre-authorized creating `test/e9901-scratch.test.mjs` (S1) and an edit of `test/release-staging.test.mjs` (S2, re-baseline only).

## Scenario → Test Map
- S1 → `test/e9901-scratch.test.mjs` — `S1 — The wave-1 scratch file holds its one line`
- S2 → `test/release-staging.test.mjs` — `Partition (E66, T-E66-02): every top-level repo directory is classified in exactly one of FEATURE_DIRS / NON_SOURCE_DIRS` (re-baselined: one entry `"scratch-s9/"` added to `NON_SOURCE_DIRS`; assertion unchanged)

## Open Interface Details
- None. The test reads `scratch-s9/e9901.md` relative to the repo root (as other tests resolve ROOT) and compares with strict equality.
- The ticket's `Verification:` lines were not rewritten: the brief forbade touching other files (`docs/tickets/E9901.md`).

## Red Reasons
- S1: `scratch-s9/e9901.md` does not exist yet (ENOENT); sr-engineer creates it.
- S2 Partition: not red. `scratch-s9/` is not yet tracked, so the Partition test stays green with the extra entry; it would only go red without the entry once the file is tracked. Disjointness holds (the entry is only in NON_SOURCE_DIRS).

## Notes
- CI runnability: headless, no interaction.
- Visual checks: none (non-design).
