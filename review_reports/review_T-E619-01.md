# Review — T-E619-01

covers: T-E619-01, T-E619-02, T-E619-03

## Summary
E619 coordinator-lite post-split: `content/skill-coordinator-lite.md` changes 1–5 (two-source-file threshold, repo-neutral config example, "Ticket cuts go to `/teamwork`." bullet, watermark-validation section deleted, `## Watermark` section) plus the new S1–S3 test file and four re-baselined test files.

## AC Completeness
AC (S1) — implemented — content/skill-coordinator-lite.md:26 (step 3), :32 (config example); test/e619-lite-post-split.test.mjs S1
AC (S2) — implemented — content/skill-coordinator-lite.md:21; test/e619-lite-post-split.test.mjs S2
AC (S3) — implemented — content/skill-coordinator-lite.md:41-43; test/e619-lite-post-split.test.mjs S3
AC (S4) — implemented — full suite exit 0, check-scenario-tests exit 0

## Correctness
ok
recommended — docs/tickets/E619.md — S1–S3 verification lines read "automated test", not `test <file> — <title>`; the named-test check therefore cannot cover E619 once it is done. Rewrite the three lines to name test/e619-lite-post-split.test.mjs and the exact titles (outside this lane's allowed paths for build roles).

## Quality
ok
optional — docs/prompt-audit-2026-11-02.md:328 — still quotes the old "Cut-approval halt" bullet; it is a dated audit record, so leaving it is correct, noted only for search hygiene.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — changes 1–5 match the ticket text word for word, every re-baseline is justified against the current base, S1–S3 check both the raw file and the served `teamwork-lite` prompt, and the full suite plus the scenario checker exit 0.

### Notes
- Word-for-word check: the four quoted strings of changes 1, 2, 3 and 5 are byte-identical in the diff; change 4 removes the whole section (heading through the "Out-of-scope" line and the regex block); the E610 visual bullet is untouched; trailing blank line kept.
- Re-baselines: e410 13 → 11 is the ticket's −2 from a base where E620 already removed three rows (16 → 13, comment in file); e164 and e437 sites were located by text, the deleted pins are exactly the ones change 3 / change 4 remove, the surviving `id | desc |` and template pins stay; context-budget AC2 6485 → 6277 with one E619 history line, and e516 S5 (which requires cap == measured) passes, confirming zero headroom.
- Negative control (scratch copy, base c65cd9e5 lite SOP, HEAD tests): S1, S2, S3 and AC2 fail (4 red), so the assertions bite.
- e405-release-runner: no abort in this run (exit 0, 0 failed); the reported SIGABRT was not reproduced and the file is not touched by this diff.
- Coverage: content-only change, no line-coverage tooling applies.
- Same-model bias: sr-engineer and this review both ran on opus (pins); flagged per the role guide.
