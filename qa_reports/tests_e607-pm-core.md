# Tests — e607-pm-core (qa-engineer, T-E607-01, 02, 03, 04, 07, 08)

Ticket: docs/tickets/E607.md. Placement branch: dispatch brief `Test-file placement` line (new tests in
`test/e607-*.test.mjs`, fixtures in `test/fixtures/e607/`, re-baselines in the files the tasks name).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | test/e607-pm-core.test.mjs — E607 S1: content/skill-pm.md keeps only process — … |
| S2 | test/e607-pm-core.test.mjs — E607 S2: with no roleGuides key, the pm prompt and tw_switch_role("pm") … |
| S3 | test/e607-pm-core.test.mjs — E607 S3: composing tw_switch_role("pm") in this repository … |
| S4 | test/e607-pm-core.test.mjs — E607 S4: content/skill-pm.md ends with the change 10 ## Escalation Routes section; … |
| S5 | test/e607-pm-core.test.mjs — E607 S5: the Resource Audit Gate holds the **Design sources** text; … |
| S6 | test/e607-pm-core.test.mjs — E607 S6: no *Integrator Stage 0 cut* row and no Deferred-surface gate; … |
| S7 | test/e607-pm-core.test.mjs — E607 S7: the Output rule, step 2's first sentence, … |
| S8 | command (judge runs): `node scripts/test-lock.mjs -- npm test` |
| S9 | command (judge runs): `awk 'n>=2{print} /^---$/{n++}' .claude/skills/agc-pm/SKILL.md \| diff - test/fixtures/e607/role-guide-body.txt` |
| S10 | test/e178a-integrator-role.test.mjs — AC16 (title unchanged; expected list gains `.claude/skills/agc-pm/SKILL.md`, sorted) |

Exact titles: `qa_reports/expected-red_e607-pm-core.txt` and the ticket's Verification lines.

## Fixtures

- `test/fixtures/e607/expected-core.md` — the whole expected `content/skill-pm.md` (89 lines): the file at the cut
  base with only changes 2, 3, 9 and 10 applied, each verbatim from the ticket. S1 byte-compares the file with it
  (E606 precedent). Built by a script that applied each quoted replacement to the line the ticket names and
  asserted each `from` text occurs exactly once.
- `test/fixtures/e607/role-guide-body.txt` — the five removed blocks verbatim, file order, one blank line apart, no
  heading (S9's diff target; S1 also asserts each block is absent from the core).

## Re-baselines (T-E607-02, 03, 04, 07, 08)

- e426 AC3: 119 → 89 lines (title said "keeps 119 lines", not quoted by any ticket → "has 89 lines").
- e499: `PM_REBASELINE` takes the P4 parenthesis; `PM_LINES_BEFORE` 120 → 90. Title kept (E499 S4 quotes it).
- e562: pm step 2 `line: 85` → `43`; `skill-pm.md` base line count 119 → 89.
- e413: `lines[108]` → `lines[66]`, `lines[110]` → `lines[68]`; pinned texts and titles kept.
- pixel-perfect-design-coverage: AC-4 deleted; AC-5 pm half and the unused `PM_PATH` dropped, auditor half kept
  (title now "backwards-compat clause exists in the auditor skill"; not quoted by any ticket).
- e288: AC-E288-6, `checkAC6`, `PM_ROW`, `CUT_HEADER`, `PM` and the two PM negative-control mutations deleted.
- context-budget: pm cap 5330 → 5338 (see Open Interface Details).
- skill-frontmatter, e478 S1 override, skill-manifest `t-e51-override-is-stripped`: override role pm → ticket-reviewer.
- skill-manifest `E602_REGISTERED_ROLES`, e469 / e478 `E602_REGISTERED_SKILLS`: pm added (they were not
  registry-derived).
- skill-manifest `t-unsplit-passthrough` (`composeSkill("skill-pm.md")` = raw file): unchanged, stays green.
- T-E607-04 (e602, e603, e604) and the e605 / e606 half of T-E607-08: surveyed; none of these tests reads
  `docs/config.md`, `docs/install.md`, `CLAUDE.md`, this repository's `roleGuides` object or the registry's role list
  (e538 forbids doc reads), and none uses pm as an unregistered example role. No change needed; none is red.
- e178a AC16 (S10): expected `git ls-files .claude` gains `.claude/skills/agc-pm/SKILL.md`; title unchanged.

## Open Interface Details

- **context-budget pm cap (R7)**: chosen = set the cap now to the post-change size, measured the way the test
  measures it (`stripRationale(stripOriginTags(expandPartials(body)))`, `ceil(len/4)`) on
  `test/fixtures/e607/expected-core.md`: **5338 ~tok** (+8 over 5330). The test is therefore green now (5330 ≤ 5338)
  and not in the manifest. sr-engineer must not change this cap, only verify: since S1 byte-compares the file with the
  same fixture, a built file that passes S1 measures exactly 5338.
- S3 role guide `description` prose is sr-engineer's (spec Copy / Strings: authored-here); no test pins it.
- S4 situation names are matched as the first cell of each Escalation Routes row with its parenthesis dropped
  (`design gap (…)` → `design gap`), so every `*Escalation Routes: <situation>*` in the file must name one of the six.

## Validation against a scratch build

A scratch copy (outside the repo, no `.git`) with `content/skill-pm.md` = the expected-core fixture, `pm: 2` in
`ROLE_GUIDE_REGISTRY`, `.claude/skills/agc-pm/SKILL.md` (front matter + role-guide-body fixture) and the
`roleGuides.pm` entry, rebuilt with `tsc`: every test above green except e178a AC16 (needs git, the copy has none);
S9's awk | diff clean. Full suite in the copy: 8 failures, all git-dependent (e538 S1-S6, release-staging
Partition, e178a AC16); e538 and release-staging run green in the real worktree with these tests.

## Red Reasons

- e607 S1, S4-S7: `content/skill-pm.md` not yet cut (changes 2, 3, 9, 10 not applied).
- e607 S2, S3: pm not in `ROLE_GUIDE_REGISTRY` (no core heading block); S3 also needs
  `.claude/skills/agc-pm/SKILL.md` and the `roleGuides.pm` entry.
- e426 AC3, e499 S4, e562 S6: skill-pm still 119 lines / step 2 at line 85 / old Cut parenthesis.
- e413 (4 tests): Question Batch and Cut-Approval rows still at index 108 / 110.
- skill-manifest t-e51-switchRole-uses-the-shared-pass, e469 S1, e478 S1: expect pm served under the core heading
  block; pm not registered yet.
- e178a AC16: `.claude/skills/agc-pm/SKILL.md` not tracked yet.
