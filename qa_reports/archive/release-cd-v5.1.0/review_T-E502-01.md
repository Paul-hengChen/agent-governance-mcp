# Judge report — T-E502-01

covers: T-E502-01, T-E502-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e502-init-help.txt` (11 entries). Suite: `node scripts/test-lock.mjs -- npm test` on a clean committed tree — exit 0, tests 5189, pass 5186, fail 0, skipped 3. Actual reds: none.
- test/e502-init-help.test.mjs | S1: agc init --help prints the usage on stdout, exits 0, and creates or changes nothing — scenario test, now green — built
- test/e502-init-help.test.mjs | S2: agc init --artifacts=local -h in an initialised repo prints usage, exits 0, CLAUDE.md and .current/ unchanged — scenario test, now green — built
- test/e502-init-help.test.mjs | S2b: help wins over a bad value and is never taken as an option value — scenario test, now green — built
- test/e502-init-help.test.mjs | S2b: agc init --artifacts=bogus --help — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S2b: agc init --pr-host --help — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S3: an unknown argument is a usage error (exit 2) before anything is written — scenario test, now green — built
- test/e502-init-help.test.mjs | S3: agc init --bogus — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S3: agc init -x — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S3: agc init . — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S3: agc init -- — scenario subtest, now green — built
- test/e502-init-help.test.mjs | S3: agc init - — scenario subtest, now green — built
- Off-manifest reds: none.
- Negative control: the same test file run against a `git archive 501035a5` copy of the base tree (outside the worktree) gave exactly these 11 reds and S4 green.

## AC Execution Log
- S1 — node --test test/e502-init-help.test.mjs (S1: agc init --help prints the usage on stdout, exits 0, and creates or changes nothing) — ok — pass
- S2 — node --test test/e502-init-help.test.mjs (S2: agc init --artifacts=local -h in an initialised repo prints usage, exits 0, CLAUDE.md and .current/ unchanged) — ok — pass
- S2b — node --test test/e502-init-help.test.mjs (S2b: help wins over a bad value and is never taken as an option value, 2 subtests) — ok — pass
- S3 — node --test test/e502-init-help.test.mjs (S3: an unknown argument is a usage error (exit 2) before anything is written, 5 subtests) — ok — pass
- S4 — node --test test/e502-init-help.test.mjs (S4: agc init --artifacts=local --pr-host none still scaffolds and exits 0) — ok — pass
- AC-suite — node scripts/test-lock.mjs -- npm test — exit 0, 5186/5189 pass, 0 fail, 3 skipped — pass

e502 file alone: tests 12, pass 12, fail 0.
## 2026-12-05T17:17:54.482Z — PASS — by code-reviewer

suite-result: 5186/5189 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1, S2, S2b, S3, S4 each proved by a discriminating test in test/e502-init-help.test.mjs (negative control on a base-tree copy: exactly the 11 manifest reds, S4 green). bin/agc-init.mjs: --help/-h scanned before parsing (stdout usage, exit 0, nothing written); any other unrecognised argument -> 'agc init: unknown option <arg>' + usage on stderr, exit 2, before any write; comment above parseInitArgs updated. Expected-red manifest all green, no off-manifest reds. Scope inside the owned set; dist/ unchanged (bin/ not compiled); no absolute local paths. Non-blocking: recommended trim of the 10-line comment block at bin/agc-init.mjs:444; optional trim of the test header comment (8 lines).

