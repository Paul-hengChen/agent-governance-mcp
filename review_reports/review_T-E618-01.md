# Review — T-E618-01

covers: T-E618-01, T-E618-02, T-E618-03, T-E618-04, T-E618-05, T-E618-06, T-E618-07

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
E618: the coordinator SOP after the role splits. It changes five coord fragments (changes 1–13 and 16) and five docs (changes 14 and 15). qa-engineer wrote the S1–S6 scenario tests, the re-pins, the re-baselines and the S9 batch-lane re-baseline of `test/feature-lease.test.mjs`. Diff `cb7ca910...HEAD`.

## AC Completeness
AC (S1) — implemented — content/coord-01-core-head.md:19,23,31 (changes 1, 2)
AC (S2) — implemented — content/coord-03-core-fallback.md:11,36 (changes 3, 4)
AC (S3) — implemented — content/coord-01-core-head.md:45,47,54-59 (change 5)
AC (S4) — implemented — content/coord-07-core-sop.md:7,14 (changes 6, 12)
AC (S5) — implemented — content/coord-03-core-fallback.md:59 (change 11)
AC (S6) — implemented — coord-02:14 (7), coord-03:3,7,49,65 (8, 9, 10, 16), coord-06:7 (13)
AC (S7) — partial — docs/agent-map.md:170: the roll-up line is re-cited to the wrong line (see Correctness)
AC (S8) — implemented — full suite 5261/5263 passed, 0 failed, 2 skipped, exit 0
AC (S9) — implemented — test/feature-lease.test.mjs:389 (label-only re-baseline)

## Correctness
required — docs/agent-map.md:170 — Change 15 says the integrator Stage 6 citation is "re-cited to the line that holds it after E620". The diff changed `content/skill-integrator.md:190` to `:189`, but E620 (827099de) is already in this lane's base, and `4. **Roll-up**` is at line 190 (`awk 'NR==190'` prints it). Line 189 is `3. **Done-marks**`. The map now cites the wrong rule. `check:agent-map` does not catch this because it checks only that the line exists, not what is on it. Fix: restore `content/skill-integrator.md:190`. The spec's verified note 4 already said that `:190` is current and needs no re-cite.

## Quality
optional — docs/config.md:446 — The `prAutoMerge` subsection heading still reads "whether the integrator and spec-workshop arm auto-merge", while its *Who reads it* bullet now adds the coordinator. The ticket does not ask for a heading change, so this is report-only.
optional — docs/gate-retro-procedure.md:37-41 — The change 14 sentence partly repeats the parenthesis just before it ("the `package.json` version at that moment"). It is still verbatim per the ticket.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — every ticket change matches its quoted text and the tests are sound, but the change 15 agent-map citation now points at the integrator's Done-marks item instead of its Roll-up item.

### Checks performed (for the record)
- Changes 1–13 and 16 compared with the quoted text: each is verbatim, and the content equals `qa_reports/e618-scratch-content.diff` (`git apply --check -R` exit 0). Changes 14 and 15 (architecture, config, addendum) are verbatim or follow the ticket's described wording.
- Test authorship: every `test/**` change is in qa commit `6c131625`. sr commit `4ed1dade` touches only `content/` and `docs/`.
- Scope: `node scripts/fanout.mjs check specs/fanout-e601-e622.md e618` exits 0 with 0 out of bounds. It lists `test/feature-lease.test.mjs` as the re-baseline that S9 names.
- S9 re-baseline conditions: only the test file changed; the kind of assertion is the same (`assert.match`, only the label moved); the new value is exactly what change 3 produces. In fan-out terms: e615 (wave 14) owns the file and no other wave-19 lane does; it is not named exactly in 禁止; it is not on the addendum's shared-generated list. All conditions hold.
- Test review: S1–S6 each have one test, on the served `teamwork` prompt (public interface), with exact-text assertions, and S1 runs on both host arms. S9's named test exists with its full title. The Verification lines name the real tests.
- Out of scope untouched: the coord-03 PASS row (K10), `driftBaselineIds` (K14), the retro trigger (K15), `scripts/feature-rollup.mjs`, `tools/**` and `dist/**`.
- Comment check: every comment the diff adds is a one-line re-pin or re-baseline note that names the ticket change. They are kept as the repo's convention.
- Coverage: no TS changed. Content/doc-only, so line coverage does not apply.
- Same-model note: qa, sr and this review all ran on opus (per dispatch pins), so model diversity is not available.

## Round 2 — APPROVED — by code-reviewer

## Summary
Round-1 fix: `docs/agent-map.md:170` now cites `content/skill-integrator.md:190` again (the `4. **Roll-up**` item). `git diff c6b60528..HEAD` shows only that line plus the `.current/e618/` state files. Covers T-E618-01..07.

## AC Completeness
AC (S1)–(S6) — implemented — unchanged since round 1 (content/coord-01, -02, -03, -06, -07)
AC (S7) — implemented — docs/agent-map.md:170 now cites `content/skill-integrator.md:190`, the line `4. **Roll-up**`. The S7 command exits 0.
AC (S8) — implemented — full suite exit 0, 0 failed, 2 skipped. check-scenario-tests exit 0.
AC (S9) — implemented — test/feature-lease.test.mjs:389, unchanged since round 1

## Correctness
ok

## Quality
ok — the round-1 optional findings (docs/config.md:446 heading, docs/gate-retro-procedure.md:37-41 repetition) stay report-only.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — the only round-1 finding is fixed, nothing else changed, and the suite, the scenario check and S7 are all clean.
