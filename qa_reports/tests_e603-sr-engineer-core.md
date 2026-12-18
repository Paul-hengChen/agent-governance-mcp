# Tests — e603-sr-engineer-core (T-E603-01)

Ticket: docs/tickets/E603.md. Placement branch: the dispatch brief's `Test-file placement` line (new file
`test/e603-sr-engineer-core.test.mjs`, fixture `test/fixtures/e603/role-guide-body.txt`, Test-impact tests re-baselined).

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | test | test/e603-sr-engineer-core.test.mjs — E603 S1: content/skill-sr-engineer.md holds only the kept process — kept steps and sections with revision changes 1-8, the role guide checks line as step 5, no Persona, no step 6, no step 7a, no removed 3a items |
| S2 | test | test/e603-sr-engineer-core.test.mjs — E603 S2: composing tw_switch_role("sr-engineer") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-sr-engineer |
| S3 | test | test/e603-sr-engineer-core.test.mjs — E603 S3: the architect line names the sr-engineer render self-check only when its role guide has one, and the code-reviewer Security line ends after "unvalidated boundaries" |
| S4 | command (judge runs) | `node scripts/test-lock.mjs -- npm test` |
| S5 | test | test/e603-sr-engineer-core.test.mjs — E603 S5: the core's process fixes — step 1a claim after the partial, agent_id on the three hand-off calls, the 3b rewording, no impl path, step 4 reads Added during build, Round Reply step 2 writes nothing in the report, the task oversized note |
| S6 | command (judge runs) | `! grep -nE 'Figma\|get_figma_data\|impl path\|auditor.s asset manifest' .claude/skills/agc-sr-engineer/SKILL.md` |
| S7 | command (judge runs) | `awk 'n>=2{print} /^---$/{n++}' .claude/skills/agc-sr-engineer/SKILL.md \| diff - test/fixtures/e603/role-guide-body.txt` |
| S8 (Added during build) | test | test/e178a-integrator-role.test.mjs — AC16: interim `.claude/commands/integrator.md` retired; the only path tracked under .claude/ is the E603 sr-engineer role guide |
| S9 (Added during build) | test | test/release-staging.test.mjs — Partition (E66, T-E66-02): every top-level repo directory is classified in exactly one of FEATURE_DIRS / NON_SOURCE_DIRS |

Ticket `Verification:` lines were NOT rewritten to `test <path> — <title>`: docs/tickets/E603.md is outside both the
ticket's allowed paths and this hop's placement list. The coordinator / integrator should apply the four lines above
(S1, S2, S3, S5) before the ticket is marked done, or `scripts/check-scenario-tests.mjs` sees `automated test`.

## Open Interface Details

- **Fixture blank line between blocks.** The removed range `:6-8` ends with the blank line 8. "Separated by one blank
  line" is read as the result: exactly one blank line between the three blocks, so block 1 is lines 6-7 (line 8 is the
  separator). The fixture ends with a single trailing newline, and the role guide body starts on the line directly
  after the closing `---` (no blank line), since S7 compares every line after it.
- **S1 is whole-file equality.** "Their text does not change, except the process fixes" is pinned by comparing
  `content/skill-sr-engineer.md` with an expected text embedded in the test (the 8ea7111c kept lines with changes 1-8
  and the new step 5, trailing newline kept). Built mechanically from the current file; it also matches the agent-map
  line numbers the ticket gives (step 4 at :17, 3a item 2 at :14, 3a at :12-15, Code-Review Round Reply at :38).
- **S2 compares the full served role SOP part** with core block + `coreText("claude-code")` + the E602 role guide block
  (folder line `.claude/skills/agc-sr-engineer`, host-load line step 4 / `agc-sr-engineer`), on both render paths,
  with the repository root as workspace. It does not read SKILL.md (a tracked document, e538); body is S7's job.
- **Craft-text re-pins read the fixture.** Pins on moved text (e434 AC4/AC9, e393 AC-B/AC-C, e438 sites 39/40 and the
  Scoped Render Self-Check heading, e439 sites 9/10, phase-0-5-sop Visual Widgets / skip / pixel-progress) now assert
  the text is gone from the core and present in `test/fixtures/e603/role-guide-body.txt`, since tests may not read the
  tracked role guide file. e438 site 41 is re-pinned as absent (step 7a deleted). e393 AC-B drops sr-engineer from the
  citing list (its only `§3 builder ≠ judge` citation moved) and checks the core for stale forms.
- **context-budget AC9 (sr):** the stripped-shorter assertion becomes `stripped === expanded` (the core loses its only
  rationale fences); markers drop the four moved ones and add `1a. **Claim**` and `5. **Role guide checks**`.
- **Caps unchanged.** Per the ticket's Test impact, the sr token cap (context-budget, 3409) and the code-reviewer byte
  caps (e118, e556, e557) only get headroom and were not lowered. e556 needed no edit.
- **e118 AC5 Security hash** re-pinned to sha256 of `- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries.`
  (5a9da88d…); e118 was in the brief's list, its hash pin was not named in the ticket survey but is the same line.

## Validation

A candidate build made from the ticket's exact edits (cut sr core, architect/code-reviewer rewords, SKILL.md with the
fixture body, `roleGuides` entry) was applied in the worktree, the full suite run green (5420 pass, 0 fail, via
`node --test test/*.test.mjs`; agent-map not updated so `pretest` was bypassed), S6 and S7 commands passed, then every
implementation file was restored. Nothing of it is committed: sr-engineer builds T-E603-02..04.

## sr-engineer return (2026-12-19): two batch-lane re-baselines

sr-engineer returned two reds off the manifest, both caused only by E603 tracking
`.claude/skills/agc-sr-engineer/SKILL.md` (the validation run above left SKILL.md untracked, so it missed them).
Placement branch: the dispatch brief's `Test-file placement` line (coordinator ruling, batch lane, docs/ticket-format.md
*Batch summary*, docs/lane-protocol.md §3): only these two test files change, same kind of assertion, new expected
value exactly what the ticket produces. Appended as S8 and S9 under the ticket's `## Added during build`.

- S8 — `test/e178a-integrator-role.test.mjs` AC16: keeps the `.claude/commands/integrator.md` absence check and the
  `git ls-files .claude` equality; the expected value changes from empty to exactly
  `.claude/skills/agc-sr-engineer/SKILL.md`. Title and message adjusted to match.
- S9 — `test/release-staging.test.mjs`: `".claude/"` added to `NON_SOURCE_DIRS` with a one-line reason, replacing the
  removed-entry comment that said to re-add it when a tracked path lands under `.claude/` again. No other list change;
  the Partition test itself is unchanged.

Both are green at the qa-engineer commit (the implementation is already in at e436f98c), so the manifest gains no
entries; a comment line records that.

## Red Reasons

- e603 S1, S5 — content/skill-sr-engineer.md not cut yet (Persona, step 6, 7a, 3a items 4-5 still there; changes 1-8 absent).
- e603 S2 — no `roleGuides` entry in .current/.config.json and no .claude/skills/agc-sr-engineer/SKILL.md: no role guide block served.
- e603 S3 — skill-architect.md:24 and skill-code-reviewer.md:29 not reworded.
- context-budget AC9 (sr) — core still has rationale fences, no `1a. **Claim**` / `5. **Role guide checks**` markers.
- e20-e21 SR-E21-3 — no `5. **Role guide checks**` step yet.
- e393 AC-C — core still carries the fix_try sentence.
- e426 AC5 — FROZEN.SR_ESCALATION expects the new task oversized note (change 8).
- e434 AC4, AC9 — the whole-surface loop / sr.progress still in the core.
- e438 site 41, AC-E438-3 renames, AC-E438-3 heading — step 7a / C15 still there; sites 39/40 still in the core; architect still cites *Scoped Render Self-Check*.
- e439 sites 9, 10 — the stories and rules still in the core.
- phase-0-5-sop Visual Widgets exception, pixel-progress — still in the core.
- e118 AC5, e557 S1 — code-reviewer Security bullet still carries the sr-engineer checklist parenthesis.
- e516 S5 (not edited) — runs the context-budget suite, red while context-budget AC9 (sr) is red.

Green at this commit though updated: phase-0-5-sop "skips silently" (core 3a is already conditional; the skip
sentence is in the fixture), e438 / e439 loops (site 41 and sites 9/10 removed from the loops).

## CI Runnability

All tests run headless under `node --test`; S2 composes in-process from dist/ with the repository root as workspace.
