# Judge report — T-E513-01

covers: T-E513-01, T-E513-02, T-E513-03, T-E513-04, T-E513-05, T-E513-06, T-E513-07, T-E513-08, T-E513-09, T-E513-10

## Round 1 — PASS — by code-reviewer

## Expected-Red Diff

Manifest: qa_reports/expected-red_e513-trial-scratch-copy.txt (20 entries). Suite: `node scripts/test-lock.mjs -- npm test` at 4005898c on a clean tree, 5245 tests, 5242 pass, 0 fail, 3 skipped.

- test/e513-trial.test.mjs S1–S8 (8) — scenario tests, now green, built.
- test/e513-ticket-rules.test.mjs S9–S12 (4) — scenario tests, now green, built.
- test/e427-check-scenario-tests.test.mjs AC13 — USAGE re-pinned to cst.usage, now green.
- test/e428-tracker-mirror.test.mjs AC5, AC12 — TF_FILE hash re-pin plus the tf.no-rm-para text, now green.
- test/e432 AC14, test/e443b A2-25, test/e481 S7, test/e489 S9 — CLAUDE.md 252-line re-pins, now green.
- test/e436 AC1 — line positions shifted by the new Layout row, now green.
- Actual reds off the manifest: none (0 fail).
- Skips (3): these predate this branch and are unrelated (history- and git-version-dependent).

## AC Execution Log

- S1 — test test/e513-trial.test.mjs — S1: trial runs the command on an edited copy of the committed tree — doc.md in the copy is the committed bytes plus the inserted line after the first heading line and the appended section; the working tree is unchanged; the exit status is the command's — ok — pass
- S2 — test test/e513-trial.test.mjs — S2: delete-line removes every line holding the substring — in each named file both RULE-X lines are gone and every other line is unchanged, in order — ok — pass
- S3 — test test/e513-trial.test.mjs — S3: the copy is removed whatever the outcome — after a command exiting 0, one exiting 1 and a command name that does not exist, no scratch directory is left and agc trial exits 0, 1 and non-zero — ok — pass
- S4 — test test/e513-trial.test.mjs — S4: an edit that matches nothing stops before the command runs — each case exits 2 naming the file and the edit (or printing the usage line), never runs the command and leaves no scratch directory — ok — pass
- S5 — test test/e513-trial.test.mjs — S5: only the committed tree is copied — the copy starts from the committed doc.md without the uncommitted change, and with --ref from that older commit's doc.md — ok — pass
- S6 — test test/e513-trial.test.mjs — S6: the command runs without a shell — `$(echo hi)` after -- is printed literally — ok — pass
- S7 — test test/e513-trial.test.mjs — S7: node_modules is reachable in the copy — the copy's node_modules is a symbolic link to the root's node_modules, and no link is made when the root has none — ok — pass
- S8 — test test/e513-trial.test.mjs — S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line, and docs/install.md has one agc trial section between the pull-request host section and the Feature lanes section naming every option, the -- command, the exit statuses and the removal — ok — pass
- S9 — test test/e513-ticket-rules.test.mjs — S9: check-scenario-tests runs the suite itself with --run — in a scratch workspace it runs every test/*.test.mjs with the sibling reporter into a Node-made temp file, gives the same report and exit status as --results, leaves no file behind, works with --tickets, and rejects --run with --results or --adapter (or neither) with exit 2 and the usage line — ok — pass
- S10 — test test/e513-ticket-rules.test.mjs — S10: the ticket checker rejects shell rm in a command verification — rm or rmdir as a command word (start, after whitespace, ;, &, |, ( or a quote, before whitespace or the end, inside bash -c too) is a problem naming agc trial; format and --rm are not — ok — pass
- S11 — test test/e513-ticket-rules.test.mjs — S11: the ticket format document states the rule — right after the Verification forms table the tf.no-rm-para paragraph says a command verification never contains rm or rmdir and names agc trial — ok — pass
- S12 — test test/e513-ticket-rules.test.mjs — S12: the twelve E511 lines carry no shell rm and check the same thing — each S1 line is the agc trial rewrite with the same files and tests, each full-suite line is --run, check-tickets reports no problem in the six files, and each rewritten S1 command exits 0 from the repository root — ok — pass
- S13 — node scripts/check-scenario-tests.mjs --run — exit 0 ("ok — 171 named test(s) in 42 done ticket(s) passed" before E513 status done; re-run after setting it done: "ok — 183 named test(s) in 43 done ticket(s) passed"; no `node --test exited` hint) — pass
## 2026-12-06T03:18:29.746Z — PASS — by code-reviewer

suite-result: 5242/5245 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E513 PASS. S1-S12 each have a ticket-named test that drives the public CLI with byte-exact or exit-code assertions. Negative controls run through agc trial itself turned S3/S4 (finally rmSync removed) and S10 (rule removed) red. The scope against merge-base 6d197e09 sits entirely in allowed paths and the e513 owned column. The E513.md edits are the allowed-paths addition (human Decisions row), Open question/Decisions and the Verification names. The integrator constraints hold (e455 green, init/pr-host usage byte-identical, CLAUDE.md row after pr-host), the e428 old hash is kept in a comment, the build gives no dist diff, there is no shell rm and no `any`. All Copy strings are byte-exact. All 20 expected-red entries are green, with no red off the manifest. S13 --run exit 0 (183 named tests in 43 done tickets after status done). Recommended: --run decides exit only from named tests, which meets S9 as written; S13's 'no test fails' was verified by the full suite. The E511 full-suite lines no longer catch un-named reds (the old && did), a possible pm follow-up. Separately, insideCopy does not resolve committed directory symlinks. Optional: three long file-header comments (kept); repeated value options are rejected with usage but undocumented. No required findings.

