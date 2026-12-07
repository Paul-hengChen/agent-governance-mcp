# Test report — e520-readme (T-E520-01, qa-engineer)

Ticket: `docs/tickets/E520.md`. Rulings R13, R17, R18, R19: the README-wording tests are deleted, every
other assertion of the same tests is kept, and no new test is written.

## Test-file placement

Dispatch brief `Test-file placement` line: edit only `test/subagent-templates.test.mjs`,
`test/e433-test-first-rules.test.mjs`, `test/e434-reviewer-visual.test.mjs`,
`test/e481-ticket-reviewer.test.mjs`; no new test file. Branch acted on: edit existing files only.

## Edits

- `test/subagent-templates.test.mjs`: deleted the banner and the two whole README tests
  (`AC5: README adds ### Claude Code subagent install ...`, `v3.21.0 AC4: README surfaces @teamwork and @lite primaries`).
- `test/e433-test-first-rules.test.mjs`: deleted the `readme` read, the README chain line, the qa / code-reviewer
  row checks and the pin-sentence checks, and the now unused `COPY.readmeQaRow` / `COPY.readmeCrRow`.
  Title `AC10 (E435): README / architecture / release-cd — ...` became `AC10 (E435): architecture / release-cd — ...`.
- `test/e434-reviewer-visual.test.mjs`: deleted the README tier-row block and the now unused `COPY.readmeRvRow`.
  Title drops `README rv row at the old position, no qa-visual row; ` (both clauses checked only the README).
- `test/e481-ticket-reviewer.test.mjs`: deleted the `README` read, the ticket-reviewer role-row check and the
  README template-count and single-file-count entries. S7 title drops `README.md, `.
- `docs/tickets/E481.md:133`: verification line updated to the renamed S7 title (only that line).

## Scenario → Test Map

No scenario gets a new test (R19). S1 is device-or-person; S2–S8 are one-off commands the judge runs.

| scenario | verification | status at this hop |
|---|---|---|
| S1 | device-or-person (human reads README.md) | for the human |
| S2 | command (README grep) | sr-engineer's README work (T-E520-02) |
| S3 | command (release pin) | sr-engineer's README work |
| S4 | command (install guide) | sr-engineer's move |
| S5 | command (`test ! -e` research file) | sr-engineer's delete |
| S6 | `! grep -n 'README'` on the four test files | passes (grep exit 1, no hit) |
| S7 | `npm test` | passes: 5355/5358 pass, 0 fail, 3 skipped |
| S8 | `node scripts/check-scenario-tests.mjs --run` | passes: 227 named tests in 57 done tickets, no missing/skipped/failed |

## Open Interface Details

- The e433 AC10 title keeps `qa opus row and pin sentence`: the ticket says only to drop the README from the
  title; the qa(opus) line is still checked in docs/architecture.md.

## Red Reasons

None. The edits only delete assertions; `qa_reports/expected-red_e520-readme.txt` records no expected red.

## Runs (clean tree apart from lane state files, after commit)

- `node scripts/test-lock.mjs -- npm test`: exit 0; tests 5358, pass 5355, fail 0, skipped 3.
- `node scripts/check-scenario-tests.mjs --run`: exit 0; `check-scenario-tests: ok — 227 named test(s) in 57 done ticket(s) passed`.
- CI runnability: headless, no human interaction.

## T-E520-05 (Amendment 1, human ruling 2026-12-07)

Decision: no new test and no test change (R19). Test-file placement: brief says no test file is created or edited.

- `grep -rn` over `test/` for "packages a release", "After PASS", "after PASS: docs" and the
  `doc-writer`, `release-engineer` row: no hit.
- Other `README.md` hits in `test/` write or read scratch-fixture READMEs in temp repos, not the repo README.
- `test/e457-doc-numbers.test.mjs` reads README.md only in AC15 (step / gate count statements); the two deleted
  lines (README.md lines 63-64 sentence, line 163 roles row) carry no such statement, so AC15 is unaffected.
- Red Reasons: none. `qa_reports/expected-red_e520-readme.txt` records no expected red for T-E520-05.
- S2–S8 are rerun by sr-engineer and code-reviewer after the README edit; the full suite was not run at this hop.
