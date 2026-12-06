<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E505-01 [P0] qa-engineer: write test/e505-wave-done-prs.test.mjs — S1–S6, S8, S9 through runConductorCli with the e466 harness (sendWaveDone firstItem + local per-number deps.prState; harness.mjs not owned), S7 on the served SOP text (do not freeze the conductor SOP's ## Limits) — and re-pin e466-integrator-sop S8 (+ test/fixtures/e466/integrator-relaunch.expected.md), E490 S8, e443b A2-19 to the new SOP text, titles unchanged (spec specs/e505-wave-done-prs.md, Constraints C1–C7) | depends_on: none
- [x] T-E505-02 [P0] sr-engineer: tools/conductor.ts — multi-number FIRST_ITEM_RE, parseWaveDoneFirstItem/WaveDoneReport return prs (deduped, report order), conductorWaveDone judges each listed number via judgePr and --pr-confirmed prints prConfirmed per number with no host query; CONDUCTOR_OUT wording and state file unchanged; npm run build → dist/tools/conductor.* (spec Design decisions 1–5) | depends_on: T-E505-01
- [x] T-E505-03 [P1] sr-engineer: the three in-place SOP edits — content/skill-integrator.md first item `pull request #<number>[, #<number>…]`, content/skill-conductor.md step 3 "every pull request of the wave has merged" and unverifiable bullet "which pull requests to check"; all other text byte-unchanged (spec Copy / Strings, C2/C3) | depends_on: T-E505-01
