# Test report — e710-sharp-upgrade

No test file was created or changed. Placement branch: the dispatch brief says that this round has no test file.

## Scenario → Test Map

Each command was taken unchanged from `docs/tickets/E710.md` and run at commit `11da4ed4` with bash, sh and zsh; the exit
code was the same in all three. Node 22.23.0, npm 12.0.1.

| scenario | test | exit code at `11da4ed4` | exit code due after the build |
|---|---|---|---|
| S1 | none — command | 1 | 0 |
| S2 | none — command | 1 | 0 |
| S3 | none — command | 1 | 0 |
| S4 | none — command | 1 | 0 |
| S5 | none — command | 1 | 0 |

`test/dependency-overrides.test.mjs` covers the `overrides` entry only in part: its lower limit for `sharp` is 0.35.3, so it
passes before and after the change and proves nothing about S1.

## Open Interface Details

None.

## Red Reasons

No test is red for this feature. Why each command fails now:

- S1: the `overrides` entry and the lock file hold `sharp` 0.35.5. The lock file has no `libc` field, so that half already holds.
- S2: the record has neither the row of libheif's own advisories nor the `cross-spawn` id `GHSA-w3gc-668g-rf8f`.
- S3: the record has no section about an `npx` install.
- S4: the old sentence about the rate limiter is still there and the text on the array caps names three arrays.
- S5: `package.json` has no `allowScripts` key, so the command ends with a `TypeError`, exit code 1.

## What the commands do not check

The commands are usable as they are. These parts of a Then line need a look by the judge:

- S4: the Then line asks for all seven arrays, and the command looks for six. It does not look for `ac_execution_log`, the
  seventh array with a cap in `tools/registry.ts`. A text without it would pass.
- S3: the command does not check the statement that only HTTP mode uses the two packages.
- S1: the command reads the lock file, not the installed package, and tests the npm 10 form only by the absence of `libc`.
  `npm ci` plus the version of the installed `sharp`, and a lock file written again with npm 10 without a difference, cover the rest.
- S5: the command reads the key only. `npm ci` with npm 12 and a database opened by `better-sqlite3` show the effect.

## Suite

`node scripts/test-lock.mjs -- npm test` on the unchanged code: exit code 0, 5357 tests, 5357 passed, 0 failed, 0 skipped. The build
left no difference in `dist/`. `npm audit --audit-level=high`: exit code 0; 7 moderate and 1 low finding stay.
