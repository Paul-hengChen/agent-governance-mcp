# Review — T-E494-01

covers: T-E494-01, T-E494-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Replaces the final sentence of the Stage 3 launcher paragraph in `content/skill-integrator.md` (line 107) in place with `sop.refusal`: unchanged hand-start rule without a conductor; under a conductor a refusal stops the integrator (one `type: question` to the conductor's mailbox, no re-plan, no hand-started lanes unless the human says so with a `human` Decisions row). 1 line changed; file stays 269 lines.
- New `test/e494-launcher-refusal.test.mjs` covers S1. S2 re-pins `BASE[IN_FILE].sha` in `test/e428-tracker-mirror.test.mjs`, `COPY.launcher` in `test/e443b-served-text.test.mjs` and `AFTER` in `test/e466-integrator-sop.test.mjs`. Each has a one-line history comment and no assertion change. `test/fixtures/e466/integrator-relaunch.expected.md` is left untouched, per the cut's Finding 1 (accepted by the integrator).
- Every changed path is in the cut's touched set, in the ticket's allowed paths, or is lane bookkeeping (`.current/e486/`, `qa_reports/`, `specs/`, and only the S1 `Verification:` line of the ticket).
- Verdict: APPROVED.

## AC Completeness
AC (S1) — implemented — content/skill-integrator.md:107 (base line prefix + `sop.refusal`; 269 lines)
AC (S2) — implemented — full suite exit 0 (5146/5148, 0 fail, 2 skipped) with the three re-pinned literals

## Correctness
No findings.
- Copy audit: the `>` quote was extracted programmatically from `docs/tickets/E494.md`. Line 107 of the SOP equals (base 5cf8ff8c line 107 minus the old sentence) + that quote, byte for byte. Only line 107 differs from 5cf8ff8c. Line count is 269 before and after.
- Tests: the S1 test checks the composed `integrator` prompt (the line ends with ` ` + sop.refusal; sop.refusal appears once; the old sentence appears zero times). It also checks the content file (the line equals the frozen base prefix + sop.refusal; 269 lines). Negative control, run in a copy outside the worktree with the base SOP and the current tests: S1, e428 AC6/AC12, e443b A2-19 and e466 S8 are red (exactly the 5 manifest entries) and the other 14 tests in those files are green. So each scenario has a test that fails without the change.
- Named tests: the S1 `Verification: test …` title in the ticket matches the test title exactly and contains no `"` or `&`. S2 keeps `Verification: command npm test`.
- Re-pins: e428 changes only the sha literal, plus one comment naming E494 and the old sha. e443b changes only the `COPY.launcher` literal tail, plus one comment. e466 changes only the `AFTER` literal, plus one comment. No assertion changed.
- Suite-count discrepancy: sr-engineer's handoff note (commit 00571f38) reported 5153/5155. The coordinator corrected it: sr's real run at 69d00e32 was 5146/5148. My own run on the clean tree at 1f19d281 is 5146/5148 (exit 0). Only my run is recorded in `qa_suite_result`.

## Quality
- optional — test/e494-launcher-refusal.test.mjs:1 has a 14-line header comment, and the file's comment ratio is 31.9% (`agc check — comments` advisories). Kept: it matches the header convention of the sibling SOP test e486-insertion-lane (14 lines) and holds the scenario mapping plus the WHY.
- optional — test/e466-integrator-sop.test.mjs is high-ratio (34.3%). Kept: the file was already over the limit at base (31.9%), and the one added line is the history comment the re-pin requires.
- optional — test/e428-tracker-mirror.test.mjs:172 has a long-block advisory. Kept: it is the existing re-pin history block, which grows by one line per re-pin.

## Architecture
No architecture spec exists (the cut rules no architect hop). The change is SOP text only; no tool, gate, schema or `dist/` change.

## Security
No findings. Text-only SOP and test changes; no input boundary and no secrets. No absolute local path in the test, spec, ticket or qa evidence files (grep clean). `sop.refusal` cites no path, no bare ticket id and no host command (the S1 test also asserts there is no bare ticket id).

## Performance
No findings. No runtime code changed. The new test builds the prompt once in a temp workspace and removes it.

## Verdict
APPROVED — `sop.refusal` is byte-identical to the ticket and in place, the text before it is unchanged, 269 lines are kept, the S1 test and the re-pins are discriminating and literal-only, and the full suite exits 0.
