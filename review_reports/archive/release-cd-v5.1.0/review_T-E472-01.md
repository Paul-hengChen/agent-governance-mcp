# Review — T-E472-01 (e472-integrator-merge)

covers: T-E472-01, T-E472-02, T-E472-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Build f9358c41 replaces `content/skill-integrator.md` Stage 6 step 3 in place (one line, file stays 269 lines): auto-merge only under `waveDoneAt` `merged`; a *Pull request is in clean status* refusal is retried once after checks start, a second refusal stops and tells the human; under `pr-open` no auto-merge, the human merges, wave-done once the pull request is open.
- Tests: `test/e472-integrator-merge.test.mjs` (S1, S2, in-place pins) on the composed integrator prompt; `test/e428-tracker-mirror.test.mjs` re-pins only `BASE[IN_FILE].sha` per the human ruling merged at 763e4f2a.
- Scope (`git diff origin/main...HEAD --stat`): inside the ticket's allowed paths plus lane bookkeeping (`.current/e472/**`, `specs/e472-integrator-merge.md`, `qa_reports/*e472*`, the ticket file's Verification lines).
- Full suite: 5056/5059 pass, 0 fail, 3 skipped. Verdict: APPROVED.

## AC Completeness
S1 — implemented — content/skill-integrator.md:211 (`Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human ... report wave-done once the pull request is open`)
S2 — implemented — content/skill-integrator.md:211 (`When GitHub refuses that command with *Pull request is in clean status* ... run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command`)

## Correctness
No required findings.
- Tests: one test per scenario, titles match the ticket Verification lines byte-for-byte; both read the composed prompt via `PROMPT_REGISTRY` + `buildPromptForRole`, assert byte-equality with spec `sop.s6-step3.new`, and assert the scenario clauses on the correct sub-span (S2 slices the refusal rule between the auto-merge command and the pr-open branch and counts exactly one `gh pr merge`). A wrong result (old line, missing clause, extra merge flag) fails them.
- e428 re-pin: only the `IN_FILE` sha and its comment changed; the test passes at the new hash; the move comes solely from the step 3 line (`git diff origin/main -- content/skill-integrator.md` is one line).
- The pr-open cross-reference "(**Under a conductor**, Stage 3)" resolves: line 107 carries that label and already says wave-done under `pr-open` comes after Stage 6 step 3 — consistent.
- optional: under `pr-open`, Stage 6 step 4 (*Wait for the merge*) still reads as unconditional; the spec places step 4 out of scope (forbidden reader pins) and Stage 3 says the report replaces step 7's re-run, so not a defect of this diff.
- Coverage: content-only change; line coverage not measurable for markdown.

## Quality
No findings. The edit follows the surrounding imperative style; the re-pin comment follows the existing E443a/E443b/E466 pattern. Comment check (5d): the test header comment is a WHY block per repo convention; no `agc check — comments` warning touches the content line.

## Architecture
No `specs/e472-integrator-merge-architecture.md`; served-text rules hold: no bare ticket id on the new line (`/\bE\d{2,4}[a-z]?\b/` none), only adopter-workspace path `.current/.config.json`, no repo-only path. Evidence files carry no absolute local paths.

## Security
No findings. Narrows the merge grant (no new merge command, explicitly forbids alternatives on refusal).

## Performance
No findings. Text-only change; tests build one prompt per test.

## Verdict
APPROVED — both scenarios implemented byte-exact to the approved copy, tests are tight, scope is clean and the full suite is green.
