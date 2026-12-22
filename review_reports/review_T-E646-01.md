# Review — T-E646-01

covers: T-E646-01, T-E646-02, T-E646-03, T-E646-04, T-E646-05, T-E646-06

## Summary
Adds `scripts/check-no-comments.mjs` (four modes), its tests, the ratchet in `pretest` and the map entry; scope is `git diff origin/main...HEAD`, commits `b8efc332`, `5180e67b`, `87fb723f`.

## AC Completeness
S1 — implemented — scripts/check-no-comments.mjs:146-163
S2 — implemented — scripts/check-no-comments.mjs:186-202
S3 — partial — scripts/check-no-comments.mjs:211-244; renamed identifiers fail, a removed or changed shebang passes (first Correctness finding)
S4 — implemented — scripts/check-no-comments.mjs:295-369
S4a — implemented — scripts/check-no-comments.mjs:308-310; its test is loose (Correctness)
S4b — implemented — scripts/check-no-comments.mjs:349-352
S5 — implemented — scripts/check-no-comments.mjs:189
S6 — implemented — scripts/check-no-comments.mjs:371-397
S7 — implemented — package.json:24, test/e558-wiring.test.mjs:40
S8 — implemented — the command exits 0
S9 — implemented — full suite green
S10 — implemented — scripts/check-no-comments.mjs:133-163
S11 — implemented — scripts/check-no-comments.mjs:85-97
S12 — implemented — scripts/check-no-comments.mjs:408, 416-425
S13 — implemented — scripts/check-no-comments.mjs:260-268, 304-307
S14 — implemented — scripts/check-no-comments.mjs:373-386
S15 — implemented — docs/agent-map.md:185
S16 — implemented — scripts/check-no-comments.mjs:313, 364-365 (in the ticket, not in the spec's AC list)

## Correctness
required — scripts/check-no-comments.mjs:211-227 — `--same-code` exits 0 when the line-1 shebang is removed or changed: `parseCode` notes the shebang only as a flag and `firstDifference` compares `tokens`, which do not hold it. The ticket ignores only comments and whitespace, and says a shebang is not a comment; the spec counts its line as code. Reproduced in a scratch clone: comments of the first part of `bin/agc-init.mjs` removed together with line 1, then `bin/agc-init.mjs#..isSafelyLinkedOutside` passes the finder (0) and `--same-code HEAD` (0), while `./bin/agc-init.mjs` fails with `import: command not found`. The same with line 1 changed to `#!/bin/sh`. Expected: exit 1, naming the file and line 1. 29 scripts of the scope start with a shebang, `agc` among them, and the deletion tickets cut directly below it.
required — test/check-no-comments.test.mjs:179 — no test covers that case (S3 changes a file without a shebang): removed and changed shebang must each exit 1.
required — test/check-no-comments.test.mjs:179 — no test covers `--same-code` failing when the same tokens parse differently (`return`, a two-line comment, a value). The behaviour is right (exit 1) and stops a real change of meaning by a comment removal, but the script without the `opened` comparison passes all tests.
required — test/check-no-comments.test.mjs:269 — S4a says "nowhere else", but a script that lets every endpoint (a single line, a list entry, a range start) move onto lines added after it passes all tests. Needs `g.yml:42` becoming `g.yml:43` and a list entry doing the same, each exit 1. The script itself is right here.
required — test/check-no-comments.test.mjs:433 — S12 has no row for a file TypeScript cannot parse, nor for a part that holds nothing (`f.ts#a..a`): both exit 2 today, and the script passes all tests with either check removed, which would let a target pass unchecked.
recommended — test/check-no-comments.test.mjs — two more decided behaviours have no test: `--ratchet` exiting 2 where no file of the scope exists, and a citation already past the end of the file at the base being listed. Neither can hide a comment or a code change in the later tickets' commands.
optional — test/check-no-comments.test.mjs:310 — the ratchet's `master` refs and their order, a citation of a shebang line and one of a blank line inside a template literal are not tested.

## Quality
optional — specs/e646-check-script-finds-comments.md:18 — the AC list ends at S15; S16 is only in the ticket.

## Architecture
ok

## Security
ok

## Performance
optional — scripts/check-no-comments.mjs:389-396 — the ratchet starts one `git cat-file` per file that has comments now, 128 today, about 3 s on each `npm test`; it falls as files are cleaned.

## Verdict
CHANGES_REQUESTED — `--same-code` lets a removed or changed shebang through, and four behaviours that decide pass or fail have no test that would notice their loss.
