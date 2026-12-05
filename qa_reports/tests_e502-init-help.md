# Tests — e502-init-help (T-E502-01)

Test-file placement: brief's `Test-file placement` line — created `test/e502-init-help.test.mjs` (pre-authorized; no existing test file covers `agc init` argument rejection or help).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e502-init-help.test.mjs | `S1: agc init --help prints the usage on stdout, exits 0, and creates or changes nothing` |
| S2 | test/e502-init-help.test.mjs | `S2: agc init --artifacts=local -h in an initialised repo prints usage, exits 0, CLAUDE.md and .current/ unchanged` |
| S2b | test/e502-init-help.test.mjs | `S2b: help wins over a bad value and is never taken as an option value` (subtests `S2b: agc init --artifacts=bogus --help`, `S2b: agc init --pr-host --help`) |
| S3 | test/e502-init-help.test.mjs | `S3: an unknown argument is a usage error (exit 2) before anything is written` (subtests `S3: agc init --bogus`, `-x`, `.`, `--`, `-`) |
| S4 | test/e502-init-help.test.mjs | `S4: agc init --artifacts=local --pr-host none still scaffolds and exits 0` |

## Open Interface Details

- Usage text comparison: the expected usage is the `STR_USAGE` string literal extracted verbatim from `bin/agc-init.mjs` (same literal-extraction convention as `constText` in `test/e351-lane-protocol-gaps.test.mjs`, without whitespace collapsing); the test asserts stdout (help) / stderr (error) *contains* it exactly, so a trailing newline from `console.log` is allowed. The extraction also asserts the stable leading line `Usage: agc <command>`.
- Unknown-option line: stderr must start with `agc init: unknown option <arg>` followed by a newline (the shape `agc feature` uses), then contain the usage text.
- "Nothing created or changed": byte snapshot of every path under the repo except `.git/` (directories recorded too), compared before/after. `.git/` internals (e.g. `.git/info/exclude`) are out of the snapshot.
- S2 asserts `CLAUDE.md` + `.current/` byte-identity (the scenario's Then) and additionally the whole tree outside `.git/`.
- S4 "scaffolds as before" is checked as: exit 0, `.current/.config.json`, `tasks.md`, `CLAUDE.md`, `AGENTS.md`, `.antigravityrules` exist, config records `artifacts: "local"` and `prHost: "none"`.
- Isolation: each case runs in a fresh `git init -b main` repo under `os.tmpdir()` with a local identity and `HOME`/`USERPROFILE` pointed at a temp dir.
- Security smoke cases (boundary inputs) are covered by S3's arguments: `--`, `-`, `.`, single-dash and unknown long options.

## Red Reasons

- S1: base `agc init` ignores `--help`, scaffolds (tree changed) and prints no usage on stdout.
- S2: base ignores `-h` and re-runs init; stdout lacks the usage text.
- S2b `--artifacts=bogus --help`: base validates `--artifacts` first — exit 2, `agc init: --artifacts must be "local" or "repo" (got "bogus")`.
- S2b `--pr-host --help`: base takes `--help` as the value — exit 2, `agc init: --pr-host must be ... (got "--help")`.
- S3 (all five args): base silently ignores the argument, scaffolds, exits 0.
- S4: green on the base tree (behaviour exists); kept as the regression guard for recognised options.

## Ticket Verification Lines

Not edited: `docs/tickets/E502.md` is outside this hop's allowed paths (brief: touch no other file). The map above gives each scenario's test name for the judge.

## Regression Run

`npm test` on the lane tree with the new file: tests 5189, pass 5175, fail 11, plus 3 that were neither pass nor fail (skipped or todo). The 11 failures are exactly the manifest entries: 4 top-level E502 tests (S1, S2, S2b, S3) plus 7 subtests (S2b ×2, S3 ×5). No other test failed. S4 passes.

CI runnability: the file runs headlessly under `npm test` (node --test), no interaction.
