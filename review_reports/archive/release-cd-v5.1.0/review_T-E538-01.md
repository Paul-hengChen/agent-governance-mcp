# Review — T-E538-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds one test file, `test/e538-no-doc-reads.test.mjs` (54 lines, 2 tests), that runs `scripts/check-doc-reads.mjs` on every `test/*.test.mjs` (S1) and on a temp dir holding one offending test file (S2).
- Test-only ticket; no source, script or dist change. Diff vs lane base `d79f7275` touches only the allowed path plus owned governance files (`specs/e538-no-doc-reads-guard.md`, `.current/e538/**`, `qa_reports/*e538*`).
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — test/e538-no-doc-reads.test.mjs:29 (calls the check on `test/`, asserts exit 0)
S2 — implemented — test/e538-no-doc-reads.test.mjs:34 (temp dir with one file reading the install doc from the repository root; asserts exit exactly 1 and stdout names the file)

## Correctness
No findings.
- S1 (line 29-32) asserts `status === 0` and prints the script's output on failure; an empty directory is refused at line 22 so the script's exit 2 (no files) cannot pass or masquerade.
- S2 (line 49) asserts exit exactly 1, not merely non-zero, so a usage error (exit 2) fails the test; line 50 asserts the absolute offender path is on stdout, which is the "names that file" outcome. Both assertions fail on a wrong result — neither is loose.
- S2 is the negative control for S1's mechanism: the same `checkDir` helper reports an offender and exits 1.
- The offending source is assembled from joined pieces (line 38), so this file holds no literal document path; S1 scans this file too and stays green (confirmed by running S1's ticket command, exit 0, on the tree that includes it). The comment paths on lines 2-3 are not read targets, so the script does not report them.
- Temp dir is removed in `finally` with `fs.rmSync(..., { recursive: true, force: true })` (line 52), per the spec; no shell `rm`.
- Tests use only the script's public interface (CLI args, exit code, stdout); no internals.

## Quality
No findings. File header matches the convention (`// Coded by @qa-engineer` + one-line purpose). Comments are short and each carries a reason (Constitution §6 comment discipline); `agc check` reports no comment warning touching the diff.

## Architecture
No architecture spec for this feature. The test follows the spec's design guidance: one helper taking a directory, cwd = repository root derived from `import.meta.url`, `fs.mkdtempSync` for S2.

## Security
No findings. `spawnSync` with `process.execPath` and an argv array (no shell); file names come from `readdirSync` of a known directory. No secrets, no network, no home paths or internal identifiers in the diff (information hygiene clean).

## Performance
No findings. S1 spawns the script once over all test files (~7.5 s for the file in isolation, dominated by the script's static scan); no regression to other suites.

Optional: the ticket's S2 line reads `Verification: automated test` rather than naming the test; left as is per the coordinator's note (same convention as other tickets). The test names are recorded in `qa_reports/tests_e538-no-doc-reads-guard.md`.

## Verdict
APPROVED — both scenarios have a tight, public-interface test that passes, S1's ticket command exits 0, and the diff stays inside the ticket's allowed path.
