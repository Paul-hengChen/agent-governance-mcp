# Tests: e701-deny-permission-prompts

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | `test/e701-launch-setting.test.mjs` — `E701 S1: a lane, an integrator and a fresh conductor each start in bypass permission mode with their name and with --settings holding only permissions.denyInsteadOfPrompting true, with and without unattendedAfterMinutes` (four subtests) |
| S2 | `test/e701-launch-setting.test.mjs` — `E701 S2: a shell hands the setting to Claude Code as one argument, with the name after -n, in a worktree whose path has spaces, quotes and a $(…)` |
| S3 | no test: a `command` scenario, the judge runs it |
| S4 | no new test: a `command` scenario, the judge runs it. The expected command changed in `test/e443b-window.test.mjs` (`launchCmd`), `test/e468-close-window.test.mjs` (two assertions of S2) and `test/fixtures/e466/harness.mjs` (`conductorCommand`) |

Test-file placement: the dispatch brief names the new file and authorizes its creation.

The `Verification` lines of S1 and S2 in `docs/tickets/E701.md` still say `automated test`: the dispatch brief puts the ticket file out of bounds for this hop.

## Open Interface Details

None. The spec fixes the command. S1 and S2 compare the options as flag and value pairs, so they do not pin the order of the options; the three S4 files pin the whole string.

## Red Reasons

`launchCommand` does not add `--settings` yet. That is the only reason for all 13 entries of `qa_reports/expected-red_e701-deny-permission-prompts.txt`:

- `test/e443b-window.test.mjs`: A2-15 with three of its subtests, and A2-16.
- `test/e468-close-window.test.mjs`: S2.
- `test/e515-handover.test.mjs`: S1, through the shared harness.
- `test/e701-launch-setting.test.mjs`: S1 with its four subtests, and S2.

`test/e515-successor.test.mjs` also uses `conductorCommand`, but only feeds it to a driver, so it stays green.

## Runs

- Full suite, tests in place and product unchanged: 5320 tests, 5307 pass, 13 fail. The 13 are the manifest entries.
- Throwaway copy with the spec's command in the built launcher: the new file, the changed files and every test file that uses `launchCommand` or `test/fixtures/e466/harness.mjs`, 192 tests, all green.
- The same copy with a wrong command: a second key and a `false` value turn S1 and S2 red; JSON without shell quotes turns S2 red.
- CI: headless, no person needed.
