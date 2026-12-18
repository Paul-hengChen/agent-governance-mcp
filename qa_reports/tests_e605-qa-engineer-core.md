# E605 test report — e605-qa-engineer-core (qa-engineer, T-E605-01, T-E605-05, T-E605-06)

Test-file placement: brief line `Test-file placement` acted on — new tests in `test/e605-qa-engineer-core.test.mjs`,
fixtures under `test/fixtures/e605/`, re-baselines only in the files the brief names (plus `test/e433-test-first-rules.test.mjs`,
which is in the ticket's allowed paths; see Open Interface Details 4).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e605-qa-engineer-core.test.mjs | E605 S1: content/skill-qa-engineer.md keeps only process — the kept parts with changes 8-15, the role guide checks bullet in place of CI Runnability, step 4 lettered a, b, c, e, g, h, top-level steps 1 to 8, none of the five removed blocks |
| S2 | test/e605-qa-engineer-core.test.mjs | E605 S2: with no roleGuides key, the qa-engineer prompt and tw_switch_role("qa-engineer") each serve the core heading, the core sentence and the qa-engineer core text, with no role guide heading and no warning, identical on both paths |
| S3 | test/e605-qa-engineer-core.test.mjs | E605 S3: composing tw_switch_role("qa-engineer") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-qa-engineer |
| S4 | test/e605-qa-engineer-core.test.mjs | E605 S4: a role outside the registry is still served whole — ticket-reviewer is served from .current/skill-ticket-reviewer.md exactly on both paths, with no core heading and its roleGuides entry ignored |
| S5 | — (command) | judge runs `node scripts/test-lock.mjs -- npm test` |
| S6 | test/e605-qa-engineer-core.test.mjs | E605 S6: the qa core says where the manifest check lands and who appends to it — step 4e's tail, the step 6 manifest parenthesis and the No new test needed sentence; the three old claims are gone |
| S7 | test/e605-qa-engineer-core.test.mjs | E605 S7: the qa core reads the design file and states the visual checks' threshold, reach mechanism and skip rule — Artifact names ## Visual Checks, step 3 ends with the design read, step 4g holds the threshold, reach and skip sentences, and names no CI |
| S8 | test/e605-qa-engineer-core.test.mjs | E605 S8: the qa core has the Integrator regeneration row — a ## Integrator dispatch section between step 8 and ## Escalation Routes with the sentence and the one-row table verbatim, and the Escalation Routes table keeps its two data rows |
| S9 | — (command) | judge runs `awk 'n>=2{print} /^---$/{n++}' .claude/skills/agc-qa-engineer/SKILL.md \| diff - test/fixtures/e605/role-guide-body.txt` |
| S10 | test/e178a-integrator-role.test.mjs | AC16: interim `.claude/commands/integrator.md` retired; the only paths tracked under .claude/ are the E603 sr-engineer and E605 qa-engineer role guides |

Re-baselines (ticket changes 6-7, Test impact, S10):

| file | test | change |
|---|---|---|
| test/e329-integrator-sop-followups.test.mjs | AC-E327-1 (renamed; no ticket names it) | stops requiring 4f in the qa core (count 0); the same literal is pinned exactly once in `test/fixtures/e605/role-guide-body.txt` |
| test/e602-role-guides.test.mjs | E602 S7 (title kept) | unregistered role qa-engineer → ticket-reviewer (roleGuides key, `.current/skill-ticket-reviewer.md`, override heading, messages); rest unchanged |
| test/skill-manifest.test.mjs | t-e51-switchRole-uses-the-shared-pass | `E602_REGISTERED_ROLES` gains qa-engineer |
| test/e469-install-path.test.mjs | S1 (rawComposed) | `E602_REGISTERED_SKILLS` gains skill-qa-engineer.md |
| test/e478-switch-role-install.test.mjs | S1 (rawSop) | `E602_REGISTERED_SKILLS` gains skill-qa-engineer.md |
| test/e178a-integrator-role.test.mjs | AC16 (S10) | title per S10's Verification line; expected `git ls-files .claude` = the qa and sr role guides |
| test/e433-test-first-rules.test.mjs | AC3 (E435) | clause splitter: `, ` followed by a backtick no longer ends a clause (see Open Interface Details 4) |
| test/e603-*.test.mjs, test/e604-*.test.mjs | — | no change needed: neither reads the docs nor expects the roleGuides object's contents beyond sr-engineer (E604 S3 and E603 S6/S7 are command-verified); E603 S2 composes sr-engineer only, unaffected by a qa-engineer entry |

## Open Interface Details

1. **Expected core as a fixture.** S1 compares the whole of `content/skill-qa-engineer.md` with
   `test/fixtures/e605/expected-core.md`, generated from the file at this lane's base with exactly ticket changes 2-4
   and 8-15 applied (every ticket string matched once; change 15's block diffed against the ticket's fenced text).
   Tests may not read git history, so the expected text is frozen.
2. **S9 fixture layout.** `test/fixtures/e605/role-guide-body.txt` = the five blocks in file order, verbatim, one
   blank line between blocks, starting at `## Persona` (no blank line after the front matter, as E603's fixture), ending
   in one newline. sr-engineer's SKILL.md body must match it byte for byte (S9 command).
3. **E602 S7 title kept.** Ticket change 7 says "the rest of the test stays", and done ticket `docs/tickets/E602.md:131`
   names that title (CI `check-scenario-tests` would report a rename as not found). The title still says qa-engineer;
   the body now uses ticket-reviewer. A rename needs the E602.md Verification line synced, which is outside this
   ticket's allowed paths.
4. **e433 AC3 collision (missed by the cut's survey).** Change 15's table cell "none: steps 1–8 do not apply; never call
   `tw_update_state`, `tw_complete_task` or `tw_rollback_task` | ..." was split by the AC3 pairing scan at `, ` into the
   clause "`tw_complete_task` or `tw_rollback_task` | the regenerated files", which carries a judge term and no
   negation, so AC3 went red on the verbatim ticket text. Fix in the (allowed) test: a `, ` followed by a backtick
   continues a list of names under the same verb. Checked over every `content/*.md`: the only clauses this un-flags
   are three negated lists (this cell, and the "never call `tw_update_state`, `tw_add_task`, `tw_complete_task`..."
   lines of skill-spec-workshop and skill-ticket-reviewer); no affirmative clause is hidden. AC3 is green before and
   after the build. Code-reviewer: please judge whether this is acceptable as a test-parsing fix.
5. **NEEDS A RULING — S10 rename vs done ticket E603.** S10's Verification line fixes the new AC16 title. Done ticket
   `docs/tickets/E603.md:213` names the old title, so CI's `node scripts/check-scenario-tests.mjs` will report
   "E603 ... test not found" once this lands, unless E603.md:213 is synced to the new title in the same change
   (docs/ticket-format.md: "A change that renames such a test therefore updates the ticket's verification line in the
   same change"). `docs/tickets/E603.md` is not in E605's allowed paths. Not changed here; routed to the coordinator
   (pm amendment of allowed paths, or integrator bookkeeping). `npm test` (S5) is not affected.

## Red Reasons

- E605 S1 — the qa core is uncut: the five blocks are present and changes 4, 8-15 are not applied.
- E605 S2 — qa-engineer is not in `ROLE_GUIDE_REGISTRY`, so no core heading block is served.
- E605 S3 — no registry entry, no `roleGuides` qa-engineer entry, no `.claude/skills/agc-qa-engineer/SKILL.md`.
- E605 S6 — old REPRO_MANIFEST_MISSING / bug-fix gate / "reds it leaves itself" wording still present.
- E605 S7 — Artifact, step 3 and step 4g lack the change 11-14 text.
- E605 S8 — no `## Integrator dispatch` section.
- AC-E327-1 (e329) — item 4f is still in the qa core.
- t-e51-switchRole-uses-the-shared-pass (skill-manifest), S1 (e469), S1 (e478) — they expect the core heading block for qa-engineer, which is not registered yet.
- AC16 (e178a) — `.claude/skills/agc-qa-engineer/SKILL.md` is not tracked yet.
- E605 S4 is green now and stays green (ticket-reviewer is outside the registry); kept as the regression guard. E602 S7 (re-baselined) is likewise green before and after.

## Run

- `node scripts/test-lock.mjs -- npm test` before the build: 5418 pass, 11 fail (exactly the 11 manifest entries), 2 skipped.
- Simulated build (core replaced by the expected fixture, registry + config entry + SKILL.md from the body fixture, then reverted): all 7 e605 tests and every re-baselined test green; S9 command diff empty; the full suite's only red was e433 AC3, fixed per Open Interface Details 4 and then green.
- CI runnability: headless, no interaction.
