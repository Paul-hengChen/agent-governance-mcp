# Review — T-E506-01 (tests)

## Round 1 — APPROVED — by code-reviewer

## Summary
- qa-engineer's tests for E506: the new `test/e506-integrator-rotation.test.mjs` (S1–S7), and S8 in `test/e466-integrator-sop.test.mjs`, where one assertion line changed (the heading check) and the title did not.
- Every ticket scenario (S1–S8) has one test on the public interface: the served prompt from `buildPromptForRole`, or the raw shipped `content/` file for S5.
- Negative control: in a scratch copy of HEAD with both SOP files reverted to base `b4fa27e7`, all 8 tests fail (0/8). On HEAD all 8 pass.
- Verdict: APPROVED.

## AC Completeness
Spec AC = ticket scenarios (`Ticket: docs/tickets/E506.md`).
- S1 — implemented — test/e506-integrator-rotation.test.mjs:123 (verbatim line, placement between step 3's last sub-bullet and step 5, order state → check → close → open → tell, `manifest —`, other-exit, read-only exception, no approval / no context judging)
- S2 — implemented — test/e506-integrator-rotation.test.mjs:168 (section equals the decision-2 layout exactly, next H2 is `## Take-over`, step order)
- S7 — implemented — test/e506-integrator-rotation.test.mjs:205
- S6 — implemented — test/e506-integrator-rotation.test.mjs:226
- S3 — implemented — test/e506-integrator-rotation.test.mjs:240
- S4 — implemented — test/e506-integrator-rotation.test.mjs:260
- S5 — implemented — test/e506-integrator-rotation.test.mjs:278 (reads the raw `content/` lines; checks URL, bare ticket id, version label and repo-only paths, with `<agc install>/scripts/` allowed)
- S8 — implemented — test/e466-integrator-sop.test.mjs:56 (`deepEqual` to `["## Rotation (under a conductor)"]`; the title is byte-identical to base)

## Correctness
No required findings.
- The assertions are tight. Each scenario's line or section is compared byte for byte with the spec's Copy / Strings, and the scenario facts are also checked with targeted `includes` / in-order checks, so a reworded or reordered build fails.
- C6 holds: no test locates or freezes the conductor `## Limits` section, and no other existing section is frozen. The only existing text checked is the renumbered Last wave line, and only its text after the number.
- Served-text mapping: `INSTALL_ROOT` is mapped back to `<agc install>` before the comparison, so S1–S4, S6 and S7 test what an agent actually receives.
- S5 also checks that every Copy / Strings entry is in the scanned lines, so it cannot pass vacuously on an empty set.
- Coverage: these are SOP-text tests. There is no executable code under test, so line coverage does not apply.

## Quality
No findings. File layout, WHY comments and the scenario-id title prefixes match the surrounding e4xx/e5xx test files. The S8 assertion message mentions E506 in a test file, not in served text, which is acceptable.
- recommended (comment check): the header comment block (lines 1–12) is longer than most. It is kept because it records why the tests read served versus raw text, which is load-bearing for the next maintainer.

## Architecture
No architecture spec (the spec says no architect hop). Placement follows spec decision 3: new tests in `test/e506-integrator-rotation.test.mjs`. The re-baseline follows decision 4: one assertion line changed in e466.

## Security
No findings. The tests write only to an `os.tmpdir()` mkdtemp directory, which an `after` hook removes.

## Performance
No findings. The served prompt is built once per SOP and memoised (`served` Map).

## Verdict
APPROVED — every scenario has a test that fails without the change and passes with it, and nothing beyond the spec's strings is frozen.
