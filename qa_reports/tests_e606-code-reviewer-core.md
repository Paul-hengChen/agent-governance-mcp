# Tests — e606-code-reviewer-core (qa-engineer, T-E606-01..06)

Test-file placement: brief line `Test-file placement` (new tests in `test/e606-*.test.mjs`, fixtures under
`test/fixtures/e606/`, pre-authorized) — acted on that branch. Precedent mirrored: E605 (`0b5e5d98`).

## Scenario → Test Map

| scenario | verification | test file — exact test name |
|---|---|---|
| S1 | test | test/e606-code-reviewer-core.test.mjs — E606 S1: content/skill-code-reviewer.md keeps only process — the kept parts with changes 9 and 10, the role guide checks sentence in place of the coverage sentence, the Performance line ending "regressions only.", the new step 6a, unchanged step numbers, none of the three removed blocks |
| S2 | test | test/e606-code-reviewer-core.test.mjs — E606 S2: with no roleGuides key, the code-reviewer prompt and tw_switch_role("code-reviewer") each serve the core heading, the core sentence and the code-reviewer core text, with no role guide heading and no warning, identical on both paths |
| S3 | test | test/e606-code-reviewer-core.test.mjs — E606 S3: composing tw_switch_role("code-reviewer") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-code-reviewer |
| S4 | test + command | test/e606-code-reviewer-core.test.mjs — E606 S4: with a workspace .current/skill-reviewer-visual.md, the served code-reviewer step 6a names only the install path of skill-reviewer-visual.md and not the workspace file; docs half: command below |
| S5 | command | `node scripts/test-lock.mjs -- npm test` (judge runs it) |
| S6 | test | test/e606-code-reviewer-core.test.mjs — E606 S6: code-reviewer's Clean context, Artifact lines, step 2, step 5c, step 6, step 9 and scenario defect row hold the change 9 text; the Escalation Routes table has six data rows ending with the design defect row (Blocked, human), and the Design defect row bullet's call carries no next_role |
| S7 | test | test/e606-code-reviewer-core.test.mjs — E606 S7: a ## Integrator dispatch section sits between step 9 and ## Escalation Routes with the change 10 sentence and table verbatim, one data row named Integrator merge review whose state-writes cell allows no tw_* write |
| S8 | test | test/e606-code-reviewer-core.test.mjs — E606 S8: content/skill-reviewer-visual.md holds the change 11 text at each anchor, writes no state, has no impl path, Step B0, carry-forward row, canonical-exemplar sentence, Missing impl capture row, user-supplied baseline, Figma node id fingerprint or <agc install> path, names the threshold column with default 0, and quotes the same gate codes |
| S9 | test (existing) | test/error-code-contract.test.mjs — doc-file mapping (c12): gates/registry.ts's errorCode→doc-file mapping comment matches the actual backtick-quote sites (no fixed list needed the row; green now, green after the build; goes red only between the content edit and the registry edit) |
| S10 | command | `awk 'n>=2{print} /^---$/{n++}' .claude/skills/agc-code-reviewer/SKILL.md \| diff - test/fixtures/e606/role-guide-body.txt` |
| S11 | test (re-baselined) | test/e178a-integrator-role.test.mjs — AC16: interim `.claude/commands/integrator.md` retired; the only path tracked under .claude/ is the E603 sr-engineer role guide (title unchanged, expected value only) |

S4 docs half (tests may not read `docs/`, test/e538-no-doc-reads.test.mjs): `grep -cx '.current/skill-reviewer-visual.md' docs/config.md`
must print `0` (the whole-file override list no longer has that line; the `skill-reviewer-visual.md` bullet below it
may still name the workspace path when it says the copy is not read).

Fixtures:
- `test/fixtures/e606/expected-core.md` — `content/skill-code-reviewer.md` at the cut base with exactly ticket changes
  2–5, 9 and 10 applied (each anchor located by its quoted text, each matched exactly once). 16466 bytes.
- `test/fixtures/e606/role-guide-body.txt` — the three removed blocks verbatim, file order, one blank line apart,
  trailing newline (S10 command target; the S1 test splits it to check the blocks are gone).

Re-baselines (only the pins the ticket's Test impact names; titles unchanged everywhere):
- T-E606-02: e118 AC5 (Performance sha256 → `19d2a423…`), e118 AC7 cap 14640 → 16466; e557 CR_SCHEMA Performance
  line, CR_ROUNDS_LINE → the new Review report line, S6 SIZE_AFTER 14640 → 16466 and its "smaller than before"
  assertion dropped (title kept: docs/tickets/E557.md quotes it); e556 SOP.artifact + cap 14685 → 16466; e499
  CR_STEP4_BEFORE (coverage → role guide checks sentence); ac-execution AC6 5 → 6 rows.
- T-E606-03: e434 AC2 (new 6a constant `crVisualStepE606` for the live checks; the old `crVisualStep` kept for the
  LANE_END_SHA blob check; override-order check dropped), AC5 (`impl path` → actual image; Blocked with no
  `next_role`; baseline and scale; carry-forward annotation now asserted absent); e453 rv.row_* constants, code-reviewer
  code set gains REPRO_MANIFEST_MISSING (via `E592_CODE_SETS`, BASE_CODE_SETS left as the base record); e437
  multi-value sentence; pixel-perfect :65 / AC-5; qa-visual-skill-split :121 and AC-3 (S15 half now asserts the
  annotation is absent; B1 half kept).
- T-E606-04: e462 FROZEN_REG_MAPPING_COMMENT row; e178a AC16 expected list (S11). error-code-contract and e434 AC10
  derive the mapping from the quote sites: no change.
- T-E606-05: no change needed — e602–e605 read no doc, no repository `roleGuides` object and no registry role list
  that code-reviewer joins (checked by the simulated build below: all green with the files untouched).
- T-E606-06: skill-manifest / e469 / e478 registered sets gain code-reviewer.

## Open Interface Details

- **Byte caps** (e118 AC7, e556 S18, e557 S6): set to 16466, the byte size of `test/fixtures/e606/expected-core.md`.
  S1 pins the file byte-equal to that fixture, so a build that passes S1 meets every cap exactly; sr-engineer
  edits no test. If code-reviewer ever accepts a different core text, the fixture and the three caps move together.
- **S2/S3 model hint**: `recommended_model` stays `opus` from the core's front matter (the role guide carries no
  `metadata.recommended_model`).
- **S8 gate-code set**: computed from `GATE_REGISTRY` error codes backtick-quoted in the file, compared with the seven
  codes quoted at the cut base.
- **S7 "names no tw_* write as allowed"**: every `tw_*` name in the state-writes cell appears after "never call", and
  the cell starts with `none:`.
- **S6 "followed by the Design defect row bullet"**: read as the bullet directly after the `- **Rejection rows**:`
  bullet (ticket change 9 places it there); the Escalation Routes table ends with the design defect row.

## Red Reasons

- E606 S1 — content/skill-code-reviewer.md not cut; != expected-core.md.
- E606 S2 — code-reviewer not in ROLE_GUIDE_REGISTRY: no core heading block.
- E606 S3 — no registry entry, no roleGuides entry, no `.claude/skills/agc-code-reviewer/SKILL.md`.
- E606 S4 — step 6a still names `.current/skill-reviewer-visual.md`.
- E606 S6 — change 9 not applied.
- E606 S7 — no `## Integrator dispatch` section.
- E606 S8 — change 11 not applied to skill-reviewer-visual.md.
- e118 AC5 — Performance line still ends with the micro-benchmarking clause.
- e557 S1 — schema Performance line (change 4).
- e557 S5 — rounds rule not yet on the Review report line (change 9).
- e556 S18 — Judge report Artifact line (change 9).
- e499 S5 — step 4 still has the coverage sentence.
- ac-execution AC6 — Escalation Routes still 5 rows.
- e434 AC2 — step 6a still names the override.
- e434 AC5 — reviewer-visual still names `impl path`, Blocked to pm, carry-forward.
- e453 AC3 — rv rows still tw_update_state calls.
- e453 AC25 — code-reviewer does not quote REPRO_MANIFEST_MISSING yet.
- e453 AC26 — rv.row_* constants land on no line yet.
- e437 AC-E437-3 — old multi-value sentence.
- pixel-perfect AC-3 — Step B2 still `impl path`.
- pixel-perfect AC-5 — still `user-supplied baseline`.
- qa-visual-skill-split AC-3 — carry-forward annotation still present.
- e462 AC1 — mapping row not updated (change 12).
- e178a AC16 — agc-code-reviewer SKILL.md not tracked.
- skill-manifest t-e51 / e469 S1 / e478 S1 — code-reviewer served without the core heading block yet.

Regression run (pre-build, this commit): `node scripts/test-lock.mjs -- npm test` → 5438 tests, 5409 pass, 27 fail
(exactly the 27 manifest entries), 2 skipped. No other test changed state.

Simulated post-build (scratch clone, not committed: expected-core.md as the core, ticket change 11 applied to
reviewer-visual, `"code-reviewer": 4` in the registry, the roleGuides entry, a SKILL.md built from the fixture, the
change 12 mapping row, `npm run build`): full suite 5438 tests, 5436 pass, 0 fail, 2 skipped; the S10 command diffs
clean. CI runnability: headless, no human interaction.

## Not done here (brief forbids docs/ edits)

The SOP's step 6 edits each scenario's `Verification: automated test` line in `docs/tickets/E606.md` to name its test.
The brief forbids editing any `docs/` file, so the ticket's S1–S4 and S6–S8 Verification lines are unchanged; the
map above gives the exact titles for whoever owns that edit.
