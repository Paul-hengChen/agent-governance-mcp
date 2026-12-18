# Tests — e609-architect-core

Test-file placement: dispatch brief `Test-file placement` line (pre-authorized: test/e609-architect-core.test.mjs, test/fixtures/e609/**, and the named existing files).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e609-architect-core.test.mjs | E609 S1: content/skill-architect.md keeps only process — 46 lines, the kept parts with unchanged text, the change 4, 5, 10 and 11 text, steps 1 to 7 with no 4a, the baseline unreachable row, none of the text of changes 2 and 3 |
| S2 | test/e609-architect-core.test.mjs | E609 S2: with no roleGuides key, the architect prompt and tw_switch_role("architect") each serve the core heading, the core sentence and the architect core text, with no role guide heading and no warning, identical on both paths |
| S3 | test/e609-architect-core.test.mjs | E609 S3: composing tw_switch_role("architect") in this repository serves the core, then a role guide block with the host-load line naming step 2 and agc-architect |
| S4 | — (command) | `node scripts/test-lock.mjs -- npm test` — judge runs it |
| S5 | — (command) | the ticket's awk/diff/tail/grep command against test/fixtures/e609/architect-body.txt and qa-guide-tail.txt — judge runs it |
| S6 | test/e178a-integrator-role.test.mjs | AC16: interim `.claude/commands/integrator.md` retired; the only path tracked under .claude/ is the E603 sr-engineer role guide (title unchanged, expected value re-baselined) |

Fixtures (test/fixtures/e609/):
- `expected-core.md` — the 46-line core: content/skill-architect.md before this ticket with only changes 2-5, 10 and 11 applied (generated line-by-line from the pre-change file, so kept lines are byte-identical). Agent-map targets fall on lines 29 (step 2), 31 (step 4), 34 (step 7), 9-24 (Artifact Schema).
- `architect-body.txt` — S5: the four change-7 blocks (Persona; Sequence Diagram + Decision Records; Pre-build reachability self-check; Example subsection) verbatim, one blank line apart, no heading; the body starts on the line after the front matter's closing `---`.
- `qa-guide-tail.txt` — S5: one blank line, then the six Visual Harness sub-bullets verbatim with the W8e Diff library + threshold line.
- `deleted-text.txt` — the old text of changes 2-3 that S1 asserts absent (six original sub-bullets incl. the old `maxDiffPixelRatio` line, Task ordering rule, step 4a, the `visual harness task missing` row).

Re-pins (T-E609-02/03): phase-0-5-sop (AC-3 x3 rewritten/inverted, ORM AC-01 precondition, ORM AC-02 co-location, ORM AC-03 inverted); e438 (site 43 dropped; site 42 now checked against the e609 qa-guide-tail fixture and absent from the architect core); e439 (site 3 and the AC-E439-3 site 3 seam dropped, AC-E439-3 title drops "(site 3)"); e603 S3 (architect half deleted, title unchanged because docs/tickets/E603.md quotes it); test/fixtures/e605/role-guide-body.txt (blank line + six change-7 sub-bullets appended); skill-manifest, e469, e478 registered-role sets gain architect; e178a AC16 expected list gains `.claude/skills/agc-architect/SKILL.md`.

## Open Interface Details

- S2/S3 prompt path: `buildPromptForRole("skill-architect.md", "architect", ws)` — same shape as E607's test.
- The architect role guide body begins directly with `## Persona` on the line after the front matter (no leading blank line), matching agc-pm and the S5 awk command.
- No other open detail: every string is given verbatim by the ticket.

## Red Reasons

- E609 S1 — content/skill-architect.md is still the 90-line pre-cut file.
- E609 S2 — architect is not in ROLE_GUIDE_REGISTRY; served without the core heading block.
- E609 S3 — no `.claude/skills/agc-architect/SKILL.md`, no `roleGuides.architect`, architect not registered.
- phase-0-5 AC-3 (Matrix bullet), AC-3 (no sub-fields), AC-3 (no 4a), ORM AC-01 (precondition), ORM AC-02 (co-location), ORM AC-03 (self-check gone) — the core still has the old Visual Harness / 4a / Matrix wording.
- e438 AC-E438-3 renames — the Per-region structural numbers line is still in the architect core.
- e469 S1, e478 S1, skill-manifest t-e51-switchRole-uses-the-shared-pass — tests now expect architect served with the core heading block; it is not registered yet.
- e178a AC16 — `.claude/skills/agc-architect/SKILL.md` not tracked yet.

## Verification of the tests themselves

On a scratch copy with the expected-core fixture as content/skill-architect.md, architect registered with step 2, the role guide written from architect-body.txt, the qa tail appended and the roleGuides entry added, `node --test test/*.test.mjs` passed (5436 pass, 0 fail, 9 skipped) and the S5 command exited 0. Docs/agent-map changes (T-E609-06) were not simulated.
