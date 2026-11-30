<!-- schema_version: 2 -->
# Tasks

## e469-install-path

- [x] T-E469-01 [P0] qa-engineer: write E469 S1–S5 as red tests in test/e469-*.test.mjs (S1 every role prompt holds no `<agc install>` and names the install root; S2 a copied install in a temp dir composes the integrator prompt naming that copy; S3/S4 render names absolute <install>/docs/lane-protocol.md with key unset and set, including install == primary; S5 no golden holds the checkout's absolute path); choose the fixed stand-in and re-pin the owned tests the change moves (compose-equivalence, context-budget AC4, e289-render-addendum AC-E289-8 and unset pointer, e290 UNSET/SET pointer, e443a-batch-render pointer lines, e177a-manifest as needed, e235b-relative-worktree R3 AC2 golden pointer line via the stand-in with the e177a fixture unchanged per ruling Q15) | depends_on: none
- [x] T-E469-02 [P0] sr-engineer: prompts/build.ts buildPromptForRole substitutes the install root for `<agc install>` in the composed constitution and skill (not the state block); tools/fanout-manifest.ts render names absolute <install>/docs/lane-protocol.md with laneProtocolAddendum unset (through replaceLanePointer, silent keep on undefined, no new error) and set (drop the same-checkout relative shortcut); rebuild dist/prompts/build.* and dist/tools/fanout-manifest.*; recapture build-full-* goldens with the stand-in | depends_on: T-E469-01
- [x] T-E469-03 [P1] sr-engineer: docs/config.md laneProtocolAddendum section — Value table and the Where-the-generic-rules-come-from bullet describe the absolute install pointer for both key states, keeping the e342-pinned ADDENDUM_INVALID bullet and the bullet's start/end copy verbatim | depends_on: T-E469-02

## Active
- [x] T-E471-01 [P0] qa-engineer: write ticket E471 S1–S6 as red tests in test/e471-*.test.mjs (fixtures test/fixtures/e471/**) per specs/e469-ticket-bookkeeping.md Test Plan; fill the ticket's Verification lines | depends_on: none
- [x] T-E471-02 [P0] sr-engineer: checkLane own-ticket-file bookkeeping (four parts, base vs branch) + conditional `implicit ticket-file bookkeeping:` line in tools/fanout-manifest.ts; rebuild dist/tools/fanout-manifest.*; fanout-waves.ts only if S5 test red | depends_on: T-E471-01
- [x] T-E471-03 [P1] sr-engineer: docs/lane-protocol.md §3 bullet lp.ownTicketFile directly after the task-id bullet (no pinned passage altered) | depends_on: T-E471-01
