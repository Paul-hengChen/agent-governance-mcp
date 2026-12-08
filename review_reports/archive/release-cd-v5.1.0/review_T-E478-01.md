# Review — T-E478-01

covers: T-E478-01, T-E478-02, T-E478-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

Base: `git diff origin/main...HEAD` (merge-base `5a02aa90`), HEAD `5af72e3e`.

## Summary
- New `prompts/install-root.ts` owns `INSTALL_ROOT` + `fillInstallRoot`; `prompts/build.ts` drops its private copy and imports it; `tools/role.ts` `switchRole` fills the SOP after `applyTextTransforms`; dist rebuilt.
- New `test/e478-switch-role-install.test.mjs` covers S1–S3; T-E478-03 changes only the expected value in `test/skill-manifest.test.mjs` (t-e51) and `test/e392-subagent-templates.test.mjs` (`expectedSop`).
- Code, tests and scope are sound. Full suite 5042/5045, 0 fail, 3 skips that were already there.
- Verdict: CHANGES_REQUESTED, for one ticket-file problem. `docs/tickets/E478.md` now says `status: in progress`, a value the ticket parser rejects. That breaks `check-tickets`, makes `fanout check e478` exit 1, and makes the server's AC-execution gate reject PASS with a parse error.

## AC Completeness
- S1 — implemented — tools/role.ts:109 (`fillInstallRoot(applyTextTransforms(...))`); test S1 green
- S2 — implemented — prompts/install-root.ts:12-19 (path built from CONTENT_DIR, so a copy of the build names itself); test S2 green
- S3 — implemented — prompts/build.ts:33 imports the shared module, private copy removed; compose goldens, `test/context-budget.test.mjs`, `test/e469-install-path.test.mjs` not edited and green

## Correctness
- **required** — docs/tickets/E478.md:8 `status: in progress` (commit bb3642b1). The ticket status values are `not started`, `done` and `stopped — <reason>`. As a result:
  - `node scripts/check-tickets.mjs docs/tickets/E478.md` exits 1: `unknown status "in progress"`.
  - `lookupTicketFiles` returns TICKET_FILE_INVALID, so `fanout check specs/fanout-conductor-s9.md e478 --base origin/main` cannot recognize the ticket edits as allowed bookkeeping. It reports `OUT docs/tickets/E478.md` and exits 1.
  - `gates/ac-execution.ts:311-313` returns a parse problem, so a PASS write is rejected.

  The ticket's other edits, read by hand, are all allowed bookkeeping under docs/lane-protocol.md:49: the status line, two Verification lines and `## Open question`. Fix: set the status line to a valid value (for example `not started`, its value before the stop; `done` once PASS lands). No code or test change is needed. After that, resume code-reviewer (`resume_of: code-reviewer`).
- Tests: each automatable scenario has a named test whose full title matches its Verification line (S1, S2), and the S3 light check matches too. Assertions are tight: S1 compares the whole SOP byte for byte after swapping the install root for the stand-in, for all 10 roles × 2 hosts, plus the handler path and the `.current/` override; it also checks that pm, code-reviewer and coordinator really hold placeholders, so it cannot pass vacuously. S2 runs a child process from a temp copy of the build and checks the copy is named and this checkout never is.
- Negative control (scratch copy outside the worktree, fill removed from `dist/tools/role.js`): S1 and S2 go red, S3 stays green. S3's red case is a missing module, as the manifest records.
- T-E478-03: each file has a one-line import plus one expected-value line wrapped in `fillInstallRoot(...)`. No test was renamed and no assertion dropped; the shared text-transform pass is still asserted.
- No other correctness findings. Filling after the transforms matches the prompt path. `split/join` replaces every occurrence and does not treat the text as a pattern.

## Quality
- optional — prompts/install-root.ts:12-15 duplicates the PROJECT_ROOT/CONTENT_DIR derivation still used in prompts/build.ts:38-41 for `loadContent`. This is deliberate: the spec asks for the same derivation, and moving `CONTENT_DIR` is out of scope. The two copies could drift later.
- `agc check — comments` warnings touching the diff:
  - test/e478-switch-role-install.test.mjs:1 long-block (15 lines). Kept: the header states the contract and the stand-in rule, though it is longer than needed (recommended trim, not blocking).
  - tools/role.ts high-ratio 32.9%. Kept: the file was already 32.5% on main; the diff adds one comment line that carries the E478 ordering reason.

## Architecture
No architecture spec (no architect hop, by the spec). This follows ruling Q2: one shared module imported by both render paths, not folded into `applyTextTransforms`, and `prompts/text-transforms.ts` is untouched. The install root is still derived from CONTENT_DIR with the `existsSync(PROJECT_ROOT/content)` check, not from `import.meta.url` alone, so prompt output stays byte-identical (S3). Code scope: every changed path is in the e478 owned set or lane bookkeeping. The only path `fanout check` flags is the ticket file, a false OUT caused by the parse failure above.

## Security
No findings. No new input crosses a trust boundary. The fill is a literal string replacement of a fixed token. No tracked file in the diff holds an absolute local path (grep of added lines for `/Users/`, `/home/`, `/private/tmp`: none). Tests use `os.tmpdir()` and the `<AGC_INSTALL_ROOT>` stand-in.

## Performance
No findings. One `existsSync` when the module loads; `fillInstallRoot` is linear per `tw_switch_role` call. No regression from base.

## Verdict
CHANGES_REQUESTED — the implementation and tests are approvable as written, but the branch's invalid `status: in progress` in the ticket breaks the ticket parser, `fanout check` and the server's PASS gate, so it must be set to a valid status first.

## Round 2 — APPROVED — by code-reviewer

Base: `git diff origin/main...HEAD`, HEAD `428b8545`. Resumed via `resume_of: code-reviewer` after the round-1 fix.

## Summary
- Since round 1 (`5af72e3e`) the only change outside lane bookkeeping is `docs/tickets/E478.md:8` `status: in progress` → `status: not started` (ad640324). No code, test or dist file changed.
- `node scripts/check-tickets.mjs docs/tickets/E478.md` exits 0 (3 scenarios, 0 problems). `node scripts/fanout.mjs check specs/fanout-conductor-s9.md e478 --base origin/main` exits 0: 27 files, 0 out of bounds; the ticket edits are now recognized as ticket-file bookkeeping.
- Round 1's code and test findings stand unchanged. Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/role.ts:109; test S1 green
- S2 — implemented — prompts/install-root.ts:12-19; test S2 green
- S3 — implemented — prompts/build.ts:33; compose goldens, test/context-budget.test.mjs, test/e469-install-path.test.mjs unedited and green

## Correctness
- Round-1 required finding (invalid ticket status) — resolved by ad640324; verified with check-tickets and fanout check as above.
- Targeted re-run on HEAD: `node --test test/e478-switch-role-install.test.mjs test/skill-manifest.test.mjs test/e392-subagent-templates.test.mjs test/e469-install-path.test.mjs test/context-budget.test.mjs` — 103/103 pass. Full suite from round 1 (5042/5045, 0 fail, 3 pre-existing skips) still applies: no code or test changed since.
- No new findings.

## Quality
Unchanged from round 1 (one optional finding on the duplicated PROJECT_ROOT/CONTENT_DIR derivation; two `agc check — comments` warnings kept with reasons).

## Architecture
Unchanged from round 1. Follows ruling Q2; every changed path is owned or lane/ticket bookkeeping (fanout check 0 out of bounds).

## Security
No findings; the round-2 change is one ticket-metadata line.

## Performance
No findings; no code changed.

## Verdict
APPROVED — the single round-1 blocker is fixed and verified, and the implementation and tests were already approvable.
