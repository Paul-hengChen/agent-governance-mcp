# Judge report — T-E489-01 (feature e489-pr-host, ticket E489)

covers: T-E489-01, T-E489-02, T-E489-03, T-E489-04, T-E489-05, T-E489-06

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on the committed tree at 103c3d91 (only lane state under `.current/e489/` dirty). It waited on the shared lock held by lane e487, then ran to completion: tests 5108, pass 5106, fail 0, cancelled 0, skipped 2, exit 0. The `prebuild` step (`npm run build`) left no diff under `dist/`, and `git status` showed no tracked change outside `.current/e489/`.

## Expected-Red Diff

Manifest `qa_reports/expected-red_e489-pr-host.txt`: 19 entries. Each is listed below with its outcome in this run.
- test/e489-pr-host.test.mjs | S1 … — green: scenario test, now passes after the build (tools/pr-host.ts)
- test/e489-pr-host.test.mjs | S2 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | S3 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | S4 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | Copy host table … — green: Copy row, now passes after the build
- test/e489-pr-host.test.mjs | Copy hint.not-set … — green: Copy row, now passes after the build
- test/e489-pr-host.test.mjs | S5 … — green: scenario test, now passes after the build (tools/config.ts filter)
- test/e489-pr-host.test.mjs | S6 … — green: scenario test, now passes after the build (bin/agc-init.mjs)
- test/e489-pr-host.test.mjs | S7 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | S11 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | S8 … — green: scenario test, now passes after the build
- test/e489-pr-host.test.mjs | Interface: agc pr-host exits 1 … — green: interface row, now passes after the build
- test/e489-pr-host.test.mjs | Copy usage.init / usage.pr-host … — green: Copy row, now passes after the build
- test/e489-pr-host.test.mjs | S9 … — green: scenario test, now passes after the build (docs/config.md, CLAUDE.md)
- test/e447-init-knowledge.test.mjs | Copy e447.usage-init … — green: re-pin, the usage line now carries `--pr-host`
- test/e436-stale-handoff-paths.test.mjs | AC1: CLAUDE.md lines 13/221 … — green: re-pin, the Layout row is added
- test/e432-judge-report-checks.test.mjs | AC14 (E435) … — green: re-pin, CLAUDE.md is 251 lines
- test/e481-ticket-reviewer.test.mjs | S7 … — green: re-pin, CLAUDE.md is 251 lines
- test/e443b-served-text.test.mjs | A2-25 … — green: re-pin, CLAUDE.md is 251 lines

Reds off the manifest: none (0 `not ok` lines in the run).

## AC Execution Log

- S1 — test test/e489-pr-host.test.mjs — S1: the prHost config key wins over a dev.azure.com origin — host github, source config — ok — pass
- S2 — test test/e489-pr-host.test.mjs — S2: GitHub https and scp-like origins resolve to github from origin, origin host github.com — ok — pass
- S3 — test test/e489-pr-host.test.mjs — S3: dev.azure.com https, ssh.dev.azure.com scp-like and <org>.visualstudio.com origins resolve to azure-devops from origin — ok — pass
- S4 — test test/e489-pr-host.test.mjs — S4: no origin remote resolves to none; an origin on gitlab.example.com resolves to unknown with that origin host — ok — pass
- S5 — test test/e489-pr-host.test.mjs — S5: loadConfig surfaces prHost azure-devops, drops bitbucket and adds no prHost when absent; config schema_version stays 2 — ok — pass
- S6 — test test/e489-pr-host.test.mjs — S6: agc init without --pr-host reports what it detected on stdout and writes no prHost key — ok — pass
- S7 — test test/e489-pr-host.test.mjs — S7: agc init --pr-host=azure-devops records the key; --pr-host=bitbucket exits 2 with init.bad-value before writing anything — ok — pass
- S8 — test test/e489-pr-host.test.mjs — S8: agc pr-host prints pr-host.config / .origin / .none / .unknown, exits 0 and writes nothing — ok — pass
- S9 — test test/e489-pr-host.test.mjs — S9: docs/config.md has a prHost section right after the waveDoneAt closing ---; CLAUDE.md lists tools/pr-host.ts after tools/conductor.ts and has 251 lines — ok — pass
- S10 — command npm test (via node scripts/test-lock.mjs -- npm test) — exit 0, 5106/5108 passed, 2 skipped, 0 failed — pass
- S11 — test test/e489-pr-host.test.mjs — S11: agc init --pr-host=github on a fresh repo creates a config holding prHost github and schema_version 2 — ok — pass

Extra manual probes in scratch repos (not scenarios), all as specified:
- `agc init --pr-host github` (space-separated) records the key.
- A bare `--pr-host` exits 2 with `(got "")`.
- In a non-git directory, init prints `init.no-remote` and `agc pr-host` prints `none (no origin remote; prHost not set)`.
- A re-run after recording prints no `init.*` line.
## 2026-12-02T08:43:56.787Z — PASS — by code-reviewer

suite-result: 5106/5108 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (round 1). S1-S11 each have a test, named as in the ticket, that drives the public interface (dist/tools/pr-host.js, loadConfig, the agc CLI in scratch git repos) with exact-value and before/after snapshot assertions; the build satisfies each one. Copy strings verbatim (init.*, pr-host.*, hint.not-set, both usage lines, CLAUDE.md row). Scope: fanout check --cut 0 out of bounds; no forbidden path touched. loadConfig adds no prHost default; init without the flag writes nothing; config schema_version stays 2; the docs/config.md prHost section sits after the waveDoneAt closing --- with its own closing ---; CLAUDE.md is 251 lines. No https URL on an Azure DevOps host and no absolute local path in the diff. Expected-red: all 19 manifest entries green, 0 reds off the manifest. sr judgement call (4): a re-run that prints the detection line drops 'All files already exist — nothing to do.'. Ruled acceptable, not a regression: the ticket requires the detection line plus the command to record the host, so 'nothing to do' would contradict it; 'Skipped (already exists)' still prints; the line returns once prHost is recorded; nothing pins it. No required findings; optional notes are in the review report. review_report: review_reports/review_T-E489-01.md

