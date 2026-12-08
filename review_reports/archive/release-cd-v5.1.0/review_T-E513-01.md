# Review — T-E513-01

covers: T-E513-01, T-E513-02, T-E513-03, T-E513-04, T-E513-05, T-E513-06, T-E513-07, T-E513-08, T-E513-09, T-E513-10

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds `agc trial` (tools/trial.ts, loaded from dist/ only inside the trial path of bin/agc-init.mjs): `git archive` of the ref's tree into a `fs.mkdtempSync(os.tmpdir())` directory, the edits delete-line → insert-after-h1 → append, a node_modules link, the command run through `spawnSync` with no shell, and `fs.rmSync` in a `finally`.
- Adds `--run` to scripts/check-scenario-tests.mjs, the rm/rmdir command-word rule to tools/ticket-file.ts, the install.md section, the ticket-format paragraph and the CLAUDE.md row. Also rewrites the twelve E511a–f lines, fixes the E489 S9 title (per the human ruling), and re-pins seven reader tests.
- Scope is computed against merge-base 6d197e09. Every touched file is in the ticket's allowed paths and in the e513 owned column of the fan-out manifest. The E513.md edits are the allowed-paths addition (human Decisions row), the Open question and Decisions sections, and the filled-in Verification test names.
- Full suite re-run independently on a clean tree at 4005898c: 5245 tests, 5242 pass, 0 fail, 3 skipped. S13 exits 0 (171 named tests in 42 done tickets).
- Verdict: APPROVED.

## AC Completeness
Spec AC section is `Ticket: docs/tickets/E513.md`, scenarios S1–S13:
S1 — implemented — tools/trial.ts:69-92 (edits), :117-172 (run); test/e513-trial.test.mjs S1
S2 — implemented — tools/trial.ts:71-80; test/e513-trial.test.mjs S2
S3 — implemented — tools/trial.ts:126,162-170 (127 on spawn error, finally rmSync); test/e513-trial.test.mjs S3
S4 — implemented — tools/trial.ts:35-61 (usage), :77, :84, :139-151; bin/agc-init.mjs runTrialCommand (TrialError → 2); test/e513-trial.test.mjs S4
S5 — implemented — tools/trial.ts:121-130 (`<ref>^{tree}`, git archive); test/e513-trial.test.mjs S5
S6 — implemented — tools/trial.ts:161 (`shell: false`); test/e513-trial.test.mjs S6
S7 — implemented — tools/trial.ts:155-158; test/e513-trial.test.mjs S7
S8 — implemented — bin/agc-init.mjs header line 13 and STR_USAGE; docs/install.md `### Checking an edited scratch copy: agc trial`; test/e513-trial.test.mjs S8
S9 — implemented — scripts/check-scenario-tests.mjs parseArgs and runSuiteEntries; test/e513-ticket-rules.test.mjs S9
S10 — implemented — tools/ticket-file.ts SHELL_RM_RE + checkScenario; test/e513-ticket-rules.test.mjs S10
S11 — implemented — docs/ticket-format.md (tf.no-rm-para after the Verification forms table); test/e513-ticket-rules.test.mjs S11
S12 — implemented — docs/tickets/E511a–f.md (two lines each); test/e513-ticket-rules.test.mjs S12
S13 — implemented — `node scripts/check-scenario-tests.mjs --run` exit 0, run by me

## Correctness
No required findings.
- Tests (step 4 / 4a): each S1–S12 has one test whose full title equals the ticket's Verification title. Each test drives the public CLI (`bin/agc-init.mjs trial`, `scripts/check-scenario-tests.mjs`, `scripts/check-tickets.mjs`) and makes byte-exact or exit-code assertions that would fail on a wrong result. Negative controls, run with `agc trial` on a scratch copy: deleting the `fs.rmSync(scratch…)` line from dist/tools/trial.js turns S3 and S4 red. Deleting the SHELL_RM_RE call from dist/tools/ticket-file.js turns S10 red.
- Byte equality with the E511 shell line: `${out}\n${append}\n` after a split/join insert reproduces `l.join("\n")+"\n## Trial section\n\ntrial text\n"` on a file ending in a newline. S1 pins the exact bytes, and S12 runs all six rewritten S1 commands from the root (exit 0).
- S9 semantics: `--run` reads the same reporter output and goes through the same `statusOf` path as `--results`, so the report and exit code are identical by construction. S9 asserts identical stdout and exit for a pass case and a fail case, that no temp file is left in TMPDIR or the workspace, and that `--run` is rejected with `--results`, with `--adapter`, and with neither option.
- Copy audit: trial.usage, trial.str-usage-line, trial.header-line, trial.claude-row, cst.usage, tickets.no-rm and tf.no-rm-para all match the spec byte-for-byte. Each is pinned by a test, and I also compared them against the diff. The init and pr-host STR_USAGE strings are unchanged; only `;` became `+` at the end of the pr-host line.
- Integrator constraints: tf.no-rm-para holds no docs/ scripts/ tools/ test/ dist/ path, no link and no bare ticket id, and e455 is green. The CLAUDE.md row sits after the pr-host row and before ticket-file, not between conductor and pr-host. The e428 TF_FILE re-pin keeps the old hash in a `// Re-pinned by E513 …; was 2321639c…` comment.
- recommended (sr-flagged, weighed): `--run` decides its exit only from ticket-named tests. When an un-named test fails, it only prints `node --test exited N` on stderr. This is what S9 requires as written ("the same report and exit status as `--results` on that file"; `--results` never looked at un-named tests), so it meets S9. S13's Then ("no test fails") is not fully guaranteed by its command alone, so I verified it independently with the full suite (0 fail). Note for pm: the old E511 full-suite lines chained `node --test … && check --results`, so they also failed on an un-named red test. Their `--run` rewrite (dictated by S12) no longer does. A later ticket could have `--run` exit 1 on a non-zero suite status. This is report-only, not a ticket.

## Quality
- optional: `agc check — comments` warns on three file-header blocks: scripts/check-scenario-tests.mjs:2 (10 lines), test/e513-trial.test.mjs:1 (10) and test/e513-ticket-rules.test.mjs:1 (9). I kept them because they are file-top usage and fixture-design notes that the surrounding scripts and tests also carry, and E516's 10-line header was kept on the same grounds.
- optional: parseTrialArgs rejects a repeated value option (e.g. two `--append`) with the usage line. The ticket does not cover this. It is a safe choice but undocumented in install.md.
- Naming, structure and the dynamic-import loading pattern match `agc pr-host`. The new code has no `any`.

## Architecture
No architecture spec (the ticket fixes the design). It follows the pr-host pattern as required: the core is in tools/trial.ts and imports only Node built-ins, and dist/tools/trial.js is imported only inside `runTrialCommand`, so other subcommands work without dist/. `npm run build` on the clean tree gives no diff.

## Security
- The command runs with `shell: false` (S6 proves `$(echo hi)` stays literal). Refs that are empty or start with `-` are refused, so a ref is never read as a git option. `--file` that is absolute or climbs out with `..` is refused, and a committed symlink as the named file is refused (`lstat().isFile()`).
- recommended: `insideCopy` (tools/trial.ts:101-105) checks the path string only. If the copied tree commits a *directory* symlink pointing outside, `--file link/x` would be written through it outside the copy. The risk is low because the repository and the arguments are the caller's own. A `realpathSync` on the parent directory compared with the copy would close it.
- No shell `rm` anywhere in new code or tests. Removal is `fs.rmSync` in `finally`/`after`, and the rm strings in test/e513-ticket-rules.test.mjs are fixture text fed to the checker. No absolute paths or secrets were added.

## Performance
No findings. `agc trial` does one `git archive` to a tar file and one extract per run. `--run` makes one `readdirSync` over test/ and one `node --test` spawn. The ticket-checker regex is linear and runs once per command verification. No hot-path change.

## Verdict
APPROVED — S1–S13 are met and verified (S13 command exit 0, full suite 5242/5245 with 0 fail), every touched file is in scope, every constraint holds, and there are no required findings.
