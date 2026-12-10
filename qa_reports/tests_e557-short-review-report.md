# Tests — e557-short-review-report (T-E557-01)

Placement: the dispatch brief's `Test-file placement` line (new `test/e557-short-review-report.test.mjs`, pre-authorized; re-pins in the three named files).

## Scenario → Test Map

| scenario | test file | test name (starts with) |
|---|---|---|
| S1 | test/e557-short-review-report.test.mjs | `S1: the composed code-reviewer prompt's schema lists the eight sections in order, …` |
| S2 | test/e557-short-review-report.test.mjs | `S2: the AC Completeness rule keeps one line per AC …` |
| S3 | test/e557-short-review-report.test.mjs | `S3: neither the schema nor the example asks for or shows the test command …` |
| S4 | test/e557-short-review-report.test.mjs | `S4: the example report has the eight headings in order, …` |
| S5 | test/e557-short-review-report.test.mjs | `S5: the rounds rule says a later round appends …` |
| S6 | test/e557-short-review-report.test.mjs | `S6: content/skill-code-reviewer.md is smaller than before this ticket, …`; plus the re-pinned cap in test/e118-reviewer-ac-completeness.test.mjs `AC7 - token discipline: file grows by at most 5115 bytes over BASE (9525 bytes)` |
| S7 | test/e557-short-review-report.test.mjs | `S7: a review report in the new form clears the review-evidence gate …` |
| S8 | test/e557-short-review-report.test.mjs | `S8: the composed integrator prompt runs the batch summary for the whole batch and per lane — …` |
| S9 | test/e557-short-review-report.test.mjs | `S9: the batch summary run with --reports naming a lane's qa_reports/ …` |
| S10 | test/e557-short-review-report.test.mjs | `S10: the lane-protocol and ticket-format text (frozen copies) say …` |
| S11 | — (command) | judge runs `node --test test/context-budget.test.mjs` |
| S12 | — (command) | judge runs `npm test` (here: `node scripts/test-lock.mjs -- npm test`) |
| S13 | — (command) | judge runs the ticket's `node -e …` command against the two documents |

Re-pins (re-baselines, same assertions, new expected values): e118 AC5 (new sha256 for Summary, Correctness, Quality, Performance, Verdict; Architecture and Security unchanged), AC6 (frozen cr.schema example), AC7 (cap 14685 → 14640); e425 `C-IN3` and e552 `C_IN3` → int.summary.

## Open Interface Details

- S6 / e118 AC7 cap is 14640, not the spec's 14641: applying cr.schema and cr.rounds byte for byte gives 14679 − 100 + 61 = 14640 (cr.rounds adds 61 bytes, not 62; checked by applying both strings to a scratch copy). The cap is the measured size the spec's exact text produces; 14641 would also leave 1 byte of slack the spec did not ask for.
- S7 fixture: the review report is the cr.schema example retitled `# Review — T-1`; the PASS carries a clean `qa_suite_result` (evidence schema 4, as E556 requires) so the review-report rule is the one that decides.
- S8 placement: int.finish must be the last sub-bullet of Stage 6 step 1 (only blank lines between it and step 2); int.summary must be a sub-bullet of step 7. The composed integrator prompt fills `<agc install>` with the install root; the test maps it back before comparing.
- S9: the integrator's cwd is a separate temp directory (its primary), the lane is another temp directory; `--reports` and the ticket path are absolute. The missing directory is `<lane>/no-such-dir/qa_reports`.
- S10: frozen copies of lp.summary and tf.summary (tests never read documents); also checks lp.summary still ends with e552's `LP_SIDE` sentence so e552's statement checks stay true.
- Ticket `Verification:` lines were not rewritten to name tests: the ticket is under `docs/**`, outside this dispatch's owned paths.

## Red Reasons

- S1 — the served schema section is not cr.schema (prose bullets, "3-5 bullets").
- S2 — green now, and stays green: the AC Completeness bullet is kept byte for byte (the scenario pins that it does not change).
- S3 — no "does not repeat the test command" line; the example shows "exit code 0 verified".
- S4 — example sections are prose (Summary has three lines); 791 bytes.
- S5 — the Artifact line still ends "section, never overwrite.".
- S6 — the file is 14679 bytes; cap 14640.
- S7 — green now: the gate checks only that the review report exists (existing behaviour, kept).
- S8 — int.summary / int.finish not in content/skill-integrator.md.
- S9 — green now: scripts/batch-summary.mjs already reads a `--reports` directory and tolerates a missing one (the ticket says S9 checks behaviour the script has, on the path the integrator now uses).
- S10 — green now by construction (frozen literals); S13's command checks the documents and is red until T-E557-03.
- e118 AC5, AC6, AC7; e425 AC4, AC14; e552 S4 — re-pinned to the new text, red until the build.

Simulation: cr.schema, cr.rounds, int.summary, int.finish, lp.summary, tf.summary applied to a scratch copy of the tree → all 94 test files that read these files, test/context-budget.test.mjs and the e557 file pass, and S13's command exits 0 (the only full-suite failures in the copy were tests that need a `.git`, absent from the copy).

CI runnability: headless, no interaction; temp directories under os.tmpdir() are removed after the run.
