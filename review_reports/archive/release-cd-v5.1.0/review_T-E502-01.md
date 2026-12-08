# Review — T-E502-01

covers: T-E502-01, T-E502-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- T-E502-01 (qa-engineer, 1d6baf3e) adds `test/e502-init-help.test.mjs`: 5 top-level tests (S1, S2, S2b, S3, S4) with 7 subtests, driving the real CLI in scratch git repos under `os.tmpdir()`.
- T-E502-02 (sr-engineer, 5a944f6d) changes only `bin/agc-init.mjs`: `parseInitArgs` scans every argument for `--help` / `-h` before parsing any, and throws `usageError("agc init: unknown option <arg>")` for every unrecognised argument; `runInit` prints `STR_USAGE` to stdout and returns before any probe or write on help.
- Scope: `bin/agc-init.mjs`, `test/e502-init-help.test.mjs`, `specs/e502-init-help.md`, `qa_reports/`, `.current/e502/**` — all inside the owned set. `dist/` unchanged; correct, since `tsconfig.json` `include` does not cover `bin/`.
- Verdict: APPROVED.

## AC Completeness
Ticket: docs/tickets/E502.md (scenarios stand as the ACs; spec `## Acceptance Criteria` maps them).
- S1 — implemented — bin/agc-init.mjs:455 (help scan), :537-541 (stdout usage, return before any write)
- S2 — implemented — bin/agc-init.mjs:455 (`-h` handled the same as `--help`, regardless of position)
- S2b — implemented — bin/agc-init.mjs:455 (the scan runs before the value loop, so `--pr-host --help` never takes `--help` as a value and `--artifacts=bogus` is never validated)
- S3 — implemented — bin/agc-init.mjs:483-485 (`else` branch throws the usage error); the existing init catch at bin/agc-init.mjs:5198-5203 prints the message, then `STR_USAGE`, on stderr and exits 2
- S4 — implemented — recognised-option branches unchanged (bin/agc-init.mjs:461-482)
- AC-suite — implemented — full suite exit 0 (see judge report)

## Correctness
No findings.
- Tests: each scenario has a test on the public interface (spawned `node bin/agc-init.mjs init ...`); every assertion fails on a wrong outcome: exit status by exact value, usage text extracted verbatim from the `STR_USAGE` literal and checked with `includes`, S3's stderr checked with `startsWith("agc init: unknown option <arg>\n")`, and a whole-tree byte snapshot (outside `.git/`) compared before and after. S2 additionally isolates `CLAUDE.md` + `.current/` as the scenario's Then requires.
- Negative control: the test file run against a `git archive 501035a5` copy of the base tree gives exactly the manifest's 11 reds (4 top-level + 7 subtests) and S4 green — the tests discriminate.
- Scenario titles: the ticket's verification lines read `Verification: automated test` (no named test), so step 4a has nothing to match; `qa_reports/tests_e502-init-help.md` maps each scenario to its exact title, and every title begins with its scenario id.
- Implementation: the help scan matches exact `--help` / `-h` only, so `--artifacts=--help` is a (rejected) value, not help — consistent with the ruling's "arguments scanned for `--help` and `-h`". `parseInitArgs` has one caller (bin/agc-init.mjs:537), so the new `{ help: true }` return shape breaks no other consumer. Help returns before `resolveRepoRootOrNull`, so it also works outside a git repo and writes nothing.

## Quality
No required findings.
- Comment check (`agc check — comments`, two advisories touching the diff, both kept):
  - `bin/agc-init.mjs:444 long-block 10 lines (limit 7)` — kept: the block counts the `// --- subcommand: init ---` section header plus the rewritten 9-line comment above `parseInitArgs`, which the ticket requires updating; every line is WHAT/WHY of the parse contract (help precedence, rejected argument kinds, error-before-write, return shape), no history. `recommended` — the "Returns { ... }" sentence could be trimmed to bring it back to 7 lines; not blocking.
  - `test/e502-init-help.test.mjs:1 long-block 8 lines (limit 7)` — kept: states the contract under test and the isolation strategy. `optional` — the last sentence duplicates the inline comment on `snapshot()` and could go, bringing it under the limit.

## Architecture
No `specs/e502-init-help-architecture.md` (none required for a one-function change). The change stays in the existing parse-then-act shape of `runInit` ("everything that can fail on bad input ... runs before the first write"); the error shape reuses `usageError` and the existing init catch, matching `agc feature` (bin/agc-init.mjs:1700, :1719) as ruling R3 requires.

## Security
No findings. The new branch only rejects input; the offending argument is echoed to stderr verbatim, which is the existing `agc feature` / `agc eject` convention and carries no injection surface (no shell, no file path built from it). No secrets, no absolute local paths in any tracked file in the diff.

## Performance
No findings. One extra O(n) `argv.some` scan over a handful of CLI arguments; help now short-circuits before the git probes, which is strictly cheaper than base.

## Verdict
APPROVED — all five ticket scenarios are proved by discriminating tests, the implementation matches rulings R2/R3/R5 with the comment updated, scope stays in the owned set, and the full suite is green.
