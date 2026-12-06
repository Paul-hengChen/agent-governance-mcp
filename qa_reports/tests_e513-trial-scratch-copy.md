# Tests — e513-trial-scratch-copy (qa-engineer, T-E513-01..04)

Ticket: docs/tickets/E513.md (S1–S13). Spec: specs/e513-trial-scratch-copy.md.
Test-file placement: the brief's `Test-file placement` line pre-authorized creating `test/e513-trial.test.mjs`
(S1–S8) and `test/e513-ticket-rules.test.mjs` (S9–S12); acted on that branch. Existing pins re-pinned per the
spec's "Pins this change moves" table. `test/e455-ticket-checker-strict.test.mjs` not touched (not owned).

## Scenario → Test Map

Each test is a top-level `test(...)` whose title starts with the scenario id; the ticket's Verification lines
name the full title (E516 convention, read by scripts/check-scenario-tests.mjs).

| scenario | test file | test title (prefix) |
|---|---|---|
| S1 | test/e513-trial.test.mjs | `S1: trial runs the command on an edited copy of the committed tree — …` |
| S2 | test/e513-trial.test.mjs | `S2: delete-line removes every line holding the substring — …` |
| S3 | test/e513-trial.test.mjs | `S3: the copy is removed whatever the outcome — …` |
| S4 | test/e513-trial.test.mjs | `S4: an edit that matches nothing stops before the command runs — …` |
| S5 | test/e513-trial.test.mjs | `S5: only the committed tree is copied — …` |
| S6 | test/e513-trial.test.mjs | `S6: the command runs without a shell — …` |
| S7 | test/e513-trial.test.mjs | `S7: node_modules is reachable in the copy — …` |
| S8 | test/e513-trial.test.mjs | `S8: agc trial is documented — …` |
| S9 | test/e513-ticket-rules.test.mjs | `S9: check-scenario-tests runs the suite itself with --run — …` |
| S10 | test/e513-ticket-rules.test.mjs | `S10: the ticket checker rejects shell rm in a command verification — …` |
| S11 | test/e513-ticket-rules.test.mjs | `S11: the ticket format document states the rule — …` |
| S12 | test/e513-ticket-rules.test.mjs | `S12: the twelve E511 lines carry no shell rm and check the same thing — …` |
| S13 | — (command) | judge runs `node scripts/check-scenario-tests.mjs --run` |

Re-pins (T-E513-03, T-E513-04):

| file | pin | change |
|---|---|---|
| test/e432-judge-report-checks.test.mjs | AC14 CLAUDE.md line count | 251 → 252 (title + assertion) |
| test/e443b-served-text.test.mjs | A2-25 CLAUDE.md line count | 251 → 252 (title + assertion) |
| test/e481-ticket-reviewer.test.mjs | S7 "CLAUDE.md stays N lines" | 251 → 252 |
| test/e489-pr-host.test.mjs | S9 CLAUDE.md line count | 251 → 252 (title + assertion) |
| test/e436-stale-handoff-paths.test.mjs | AC1 positions | `cl[195]`→`cl[196]`, `cl[220]`→`cl[221]`, `cl[221]`→`cl[222]`; title 13/222, 44/64/197; `cl[12]`, `cl[43]`, `cl[63]` unchanged |
| test/e427-check-scenario-tests.test.mjs | `USAGE` | → cst.usage |
| test/e428-tracker-mirror.test.mjs | `BASE[TF_FILE]` | `2321639c…3f04407` → `840623ede53b64ffe8470e845e740f9cc03bf1dfb3f6175a6aa2a6a7f99e7674`, old value kept in a `// Re-pinned by E513 …; was …` comment |

The e428 hash was computed as sha256 of the current docs/ticket-format.md with tf.no-rm-para inserted exactly as
the spec places it (after the table's last row, one blank line before and after, before
`### Filling in the test name later`) and the `## Tracker mirror` block (C-TF1) removed; the same procedure on the
unedited file reproduces the old pin `2321639c…`, so the new pin moves only by the paragraph.

No other pin or cap tripped: grep found no command verification with a shell `rm` in any test fixture
(e422, e424, e427 fixtures) or ticket other than E511a–f, and the full run shows no other red.

## Open Interface Details

- **Usage stream**: `agc trial` prints `trial.usage` on stderr (as `check-scenario-tests` and `agc init` do).
  S4 asserts the usage line is one whole stderr line.
- **Edit-error message**: exit 2 with stderr naming the file path as given on the command line and the option
  name (`--insert-after-h1`, `--delete-line`); for a path not in the committed tree only the path is required.
  The wording is the builder's.
- **Path outside the tree**: `--file ../outside.md` is "not in the committed tree" → exit 2, command not run
  (security smoke case in S4).
- **Scratch-dir location**: tests set `TMPDIR` to a fresh empty directory for each run and require it empty
  afterwards — follows from `fs.mkdtempSync(os.tmpdir())` in the ticket; a copy made anywhere else would escape
  the check and is out of the ticket's design.
- **stdout**: content checks copy the edited file to an absolute path outside the copy, so `agc trial`'s own
  stdout is not pinned; S3 and S6 only need the command's stdout to pass through.
- **Command not found**: S3 requires a non-zero exit status (not a signal), no specific value.
- **Edit order check**: S2 also checks `--delete-line` runs before `--append` (appended text holding the
  substring survives), per the ticket's order rule.
- **`--run` file set**: S9 pins "every `test/*.test.mjs`" as non-recursive and excluding `test/helper.mjs` and
  `*.test.mjs` outside `test/` (a bare `node --test` would pick those up by its default patterns).
- **`--run` temp file**: made under `os.tmpdir()` (TMPDIR set to an empty directory in the test, required empty
  afterwards); the workspace listing must be unchanged.
- **`--run` exclusions**: `--run --results`, `--run --adapter`, `--tickets` alone, and no arguments each exit 2
  with cst.usage on stderr.
- **S10 cases**: reported = rm/rmdir at start, after space, tab, `;`, `&`, `|`, `(`, `'`, `"`, and at the end;
  not reported = `format`, `--rm`, `rm-tool`, `charm`, `rmx`. Output = one `check-tickets: <file>: <tickets.no-rm>`
  line per scenario, in scenario order, exit 1.
- **S12 command parsing**: the test splits each rewritten S1 line with a minimal quote-aware splitter (single and
  double quotes, no expansion) and runs it with `node` = `process.execPath` from the repository root; the six E511
  test-file lists are a frozen fixture taken from the cut base.
- Nested `node --test` runs: every child that may run `node --test` gets `NODE_TEST_CONTEXT` removed from its env.

## Red Reasons

- S1–S7 (test/e513-trial.test.mjs): `agc trial` is not a subcommand yet — bin/agc-init.mjs falls to the default
  usage and exits 2; no dist/tools/trial.js.
- S8: no `agc trial` header line, no `trial` line in STR_USAGE, no `### … agc trial` section in docs/install.md.
- S9: `--run` is an unknown option of scripts/check-scenario-tests.mjs (exit 2).
- S10: the ticket checker has no rm/rmdir rule (fixture ticket checks clean, exit 0).
- S11: docs/ticket-format.md has no tf.no-rm-para after the Verification forms table.
- S12: E511a–f still carry the `d=$(mktemp -d) … rm -rf` and `r=$(mktemp) … rm -f` lines.
- e427 AC13: the script still prints the old usage line.
- e428 AC5, AC12: `BASE[TF_FILE]` expects the base with tf.no-rm-para.
- e432 AC14, e443b A2-25, e481 S7, e489 S9: CLAUDE.md is 251 lines, pins expect 252.
- e436 AC1: positions after the new Layout row expect +1.

## Regression run

`node --test test/*.test.mjs`: 5245 tests, 5222 pass, 20 fail — exactly the 20 entries of
qa_reports/expected-red_e513-trial-scratch-copy.txt; no other test changed state. Runs headlessly (CI-runnable).
S12 runs six `agc trial` copies of the committed tree with their E511 test files; it has a 900 s timeout.

## T-E513-10 (PM cut amendment dcec635c) — no test change

- T-E513-10 changes one ticket-file line only: the S9 `Verification: test` line of `docs/tickets/E489.md`,
  test title `… and has 251 lines` → `… and has 252 lines` (human ruling 2026-12-06). It is not a test.
- The e489 S9 test was already re-pinned in 3681cb2d: `test/e489-pr-host.test.mjs` titles it
  `S9: … CLAUDE.md lists tools/pr-host.ts after tools/conductor.ts and has 252 lines`, so after the edit the
  ticket line names an existing test.
- S13 (`Verification: command node scripts/check-scenario-tests.mjs --run`) is a command scenario: no test, run
  by the judge (and by sr-engineer before hand-off). S1–S12 stay covered by test/e513-trial.test.mjs and
  test/e513-ticket-rules.test.mjs; no file under `test/` changes, and the red-test manifest is unchanged.
