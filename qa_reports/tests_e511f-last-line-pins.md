# Tests — e511f-last-line-pins (T-E511F-01)

Ticket: docs/tickets/E511f.md (S1–S3), rulings docs/discussions/2026-12-05-e511.md R13. Test-only: three existing tests rewritten, no new test file (dispatch brief `Test-file placement`: modify existing). No-new-test record: qa_reports/no-new-test_e511f-last-line-pins.txt.

## Scenario → Test Map

All three scenarios are `command` scenarios; none gets its own test. The judge runs them.

| scenario | covered by |
|---|---|
| S1 | command (ticket verification line), runs the three files below on `git archive HEAD` with the trial edit |
| S2 | command; the judge's `## Reverse check` in review_reports/review_T-E511F-*.md |
| S3 | command; full suite with scenario-results reporter + scripts/check-scenario-tests.mjs |

Rewritten tests (the subject of S1/S2):

| file | old title | new title | change |
|---|---|---|---|
| test/e285-integrator-session-handoff.test.mjs | AC-E285-5: every local full suite runs in the verifier; repeated tables shown as differences | (unchanged) | dropped `SOP.trimEnd().endsWith(...)`; now asserts `sec("## Output")` includes the full watermark bullet `- End every reply with the watermark ... Constitution §1).`; the "differences above watermark" order check stays |
| test/e286-integrator-trust-and-git.test.mjs | AC5: lane-protocol section 7 is the last section and carries the pause / ack / resume rule | AC5: lane-protocol section 7 occurs exactly once and carries the pause / ack / resume rule | dropped the "last `##` section" assertion; kept the exactly-once heading count (now with a message) and every §7 content check |
| test/e290-lane-protocol-generic.test.mjs | AC-E290-2: generic file keeps exactly the eight base ## headings, §7 last | AC-E290-2: generic file keeps the eight base ## headings in order | `deepEqual` replaced by an in-order `indexOf(h, at + 1)` walk over the `## ` headings; other `##` sections allowed between and after |

Renamed-title check: grep over docs/tickets/ for Verification lines naming the three test files finds only E511f's own S1 command line (a command, not a test title); no done ticket's `Verification: test` line names the old titles, so no ticket file changes.

## Open Interface Details

- e285: the bullet is matched by its full text (including `— @integrator`), not a prefix, so a reworded watermark rule is caught. Reason: the old pin matched the bullet's tail text; the full line is the rule sentence.
- e290: in-order check uses exact heading-line equality (as the old `deepEqual` did), not `startsWith`.

## Reverse check (seen by qa-engineer, scratch copy under $TMPDIR scratchpad, not the repo)

Base: `git archive HEAD` + the three rewritten test files; each row mutates the served file in the scratch copy and runs that one test file.

| mutation | served file | result |
|---|---|---|
| delete the watermark bullet line | content/skill-integrator.md | AC-E285-5 fails (`the watermark bullet is inside ## Output`) |
| move the watermark bullet into an appended `## Trial section` | content/skill-integrator.md | AC-E285-5 fails |
| delete the `## 7. 中途修 base…` heading | docs/lane-protocol.md | e286 AC5 fails (AC6 also fails: it reads §7) |
| append a second `## 7. 中途修 base…` heading | docs/lane-protocol.md | e286 AC5 fails |
| delete `## 4. 新發現` | docs/lane-protocol.md | AC-E290-2 fails |
| swap headings 2 and 3 | docs/lane-protocol.md | AC-E290-2 fails |
| delete the §7 heading | docs/lane-protocol.md | AC-E290-2 fails |
| control: insert `## Extra` between §3 and §4 | docs/lane-protocol.md | e290 all pass (gaps allowed) |

## Red Reasons

None: test-only ticket; the three rewritten tests are green on the base tree (26/26 across the three files), so qa_reports/expected-red_e511f-last-line-pins.txt is not written.

## Run results

On commit b58ff94a, clean tree:
- S1 command (ticket verification line, verbatim): 26 tests, 26 pass, 0 fail.
- The three test files on the repo tree: 26/26 pass.
- `node scripts/test-lock.mjs -- npm test`: exit 0; tests 5177, pass 5174, fail 0, skipped 3.
- CI runnability: headless, no interaction.
