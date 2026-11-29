<!-- schema_version: 2 -->
# Tasks

## e469-install-path

- [ ] T-E469-01 [P0] qa-engineer: write E469 S1–S5 as red tests in test/e469-*.test.mjs (S1 every role prompt holds no `<agc install>` and names the install root; S2 a copied install in a temp dir composes the integrator prompt naming that copy; S3/S4 render names absolute <install>/docs/lane-protocol.md with key unset and set, including install == primary; S5 no golden holds the checkout's absolute path); choose the fixed stand-in and re-pin the owned tests the change moves (compose-equivalence, context-budget AC4, e289-render-addendum AC-E289-8 and unset pointer, e290 UNSET/SET pointer, e443a-batch-render pointer lines, e177a-manifest as needed) | depends_on: none
- [ ] T-E469-02 [P0] sr-engineer: prompts/build.ts buildPromptForRole substitutes the install root for `<agc install>` in the composed constitution and skill (not the state block); tools/fanout-manifest.ts render names absolute <install>/docs/lane-protocol.md with laneProtocolAddendum unset (through replaceLanePointer, silent keep on undefined, no new error) and set (drop the same-checkout relative shortcut); rebuild dist/prompts/build.* and dist/tools/fanout-manifest.*; recapture build-full-* goldens with the stand-in | depends_on: T-E469-01
- [ ] T-E469-03 [P1] sr-engineer: docs/config.md laneProtocolAddendum section — Value table and the Where-the-generic-rules-come-from bullet describe the absolute install pointer for both key states, keeping the e342-pinned ADDENDUM_INVALID bullet and the bullet's start/end copy verbatim | depends_on: T-E469-02
