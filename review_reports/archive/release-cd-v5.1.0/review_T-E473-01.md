# Review — T-E473-01 (e472-close-before-finish)

covers: T-E473-01, T-E473-02, T-E473-03, T-E473-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Build a02e0cda: `content/skill-integrator.md` Stage 6 step 1 gains the `sop.s6-step1.close` sentence pair in place (file stays 269 lines); `bin/agc-init.mjs` adds `warnOpenLaneWindows`, called in `runFeatureFinish` right after `warnPrimaryNewPaths`, reading `<git common dir>/agc-lane-launch.json` read-only.
- Tests: `test/e473-close-before-finish.test.mjs` (S1–S4, S1 fixed at 32ff8179 to compare the composed prompt after the install-root fill); `test/e428-tracker-mirror.test.mjs` re-pins only `BASE[IN_FILE].sha` + its comment (human ruling).
- Scope (`git diff 1a40bbf5..HEAD --stat`): inside the ticket's allowed paths plus lane bookkeeping (`.current/e472/**`, `qa_reports/*e472-close-before-finish*`, the ticket's Verification lines). `tools/`, `dist/`, `scripts/` untouched.
- Full suite on the committed tree: 5060/5063 pass, 0 fail, 3 skipped. Verdict: APPROVED.

## AC Completeness
S1 — implemented — content/skill-integrator.md:206 (anchor + one space + `sop.s6-step1.close` + ` finish also removes the default-location mailbox`, byte-exact to spec)
S2 — implemented — bin/agc-init.mjs:2661 (`warnOpenLaneWindows`), call at bin/agc-init.mjs:4395 (before every check and mutation)
S3 — implemented — bin/agc-init.mjs:2673-2676 (`windowClosed === true` skipped; no entry for the lane skipped via `Object.hasOwn`; missing file caught)
S4 — implemented — bin/agc-init.mjs:2662-2670, 2676 (`status === "window-gone"` skipped; read/parse failure, non-object, `version !== 1`, non-object `manifests` all return silently)

## Correctness
No required findings.
- Tests: one test per scenario; titles match the ticket Verification lines byte-for-byte. S1 reads the composed prompt via `PROMPT_REGISTRY` + `buildPromptForRole` and the raw SOP, asserts exact in-place placement and single serving. S2 runs the real `agc feature finish` on a temp repo: exact warning line once, stderr only, exit code unchanged; on a refused `--shipped` the warning is the first stderr line and the worktree is still present (proves "before removal"); dedup across manifest keys; closed / gone / other-lane entries add nothing. S3/S4 compare stderr/stdout byte-for-byte with a no-record baseline, covering invalid JSON, empty file, wrong version, array manifests, top-level array, and a directory at the record path.
- Negative controls (scratch copy outside the worktree, never stash): removing the `warnOpenLaneWindows` call turns S2 red; dropping the `window-gone` skip turns S2 and S4 red. The tests catch wrong results.
- Behaviour matches the spec's record read: the lane key is finish's lower-cased `ticketId`; `windowId` must be a non-empty string; one line per distinct window id (Set); `git rev-parse --git-common-dir` failing is inside the same try → silent.
- optional: the spec's "`git rev-parse --git-common-dir` failing" no-warning case has no dedicated test (hard to fake inside a real repo); the code path is the same `catch` the unreadable-record cases exercise.
- e428 re-pin: only the `IN_FILE` sha + comment changed; AC6/AC12 green at the new hash.
- Coverage: no line-coverage tooling wired for `bin/*.mjs` spawned as a child process; every branch of `warnOpenLaneWindows` is hit by S2–S4 fixtures by inspection.

## Quality
No required findings. Naming and shape mirror the neighbouring `warnPrimaryNewPaths`; `process.stderr.write` and the `agc feature finish — warning:` prefix follow the existing warning lines.
Comment check (5d), `agc check — comments` warnings touching the diff, both kept:
- `test/e473-close-before-finish.test.mjs:1` long-block 13 lines — kept: the WHY header mapping S1–S4 to the fixtures is the same convention the lane's already-PASSed `test/e472-integrator-merge.test.mjs:1` header uses.
- `test/e428-tracker-mirror.test.mjs:170` long-block 10 lines — kept: the re-pin history comment is required verbatim by the spec's re-pin ruling and follows the prior E443/E466/E472 pattern.
- `bin/agc-init.mjs` new comments (4-line header + string-id tag) raise no warning; they state WHAT/WHY only.

## Architecture
No `specs/e472-close-before-finish-architecture.md`. `bin/agc-init.mjs` stays standalone (reads the JSON itself, imports nothing from `tools/` or `dist/`), as the spec requires; the record is never written. Served-text rules hold for the `content/**` insert: no bare ticket id (`/\bE\d{2,4}[a-z]?\b/` none), only the install form `<agc install>/scripts/lane-launch.mjs`, no repo-only path. Evidence files (`qa_reports/tests_e472-close-before-finish.md`, the expected-red manifest, the ticket) carry no absolute local paths.

## Security
No findings. The record path comes from git, not user input; the parsed JSON is shape-checked before use; `windowId` is printed only to stderr; `Object.hasOwn` avoids prototype-key lookups on `lanes`.

## Performance
No findings. One extra `git rev-parse` and one small file read per `agc feature finish` run; the loop is linear in manifest count.

## Verdict
APPROVED — all four scenarios implemented byte-exact to the spec Copy, tests are tight (proven by negative controls), and the full suite is green with no off-manifest reds.
