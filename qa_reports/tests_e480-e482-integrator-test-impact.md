# Tests — e480-e482-integrator-test-impact (ticket E482)

qa-engineer, 2026-11-30. Tasks T-E482-01 (S1 test + manifest) and T-E482-02 (S2 e428 re-pin).

## Test-file placement

Dispatch brief `Test-file placement` line acted on: new file `test/e482-integrator-test-impact.test.mjs` (creation
pre-authorized); the S2 re-pin edits `test/e428-tracker-mirror.test.mjs`. No other existing test touched.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e482-integrator-test-impact.test.mjs` | `S1 — Stage 1 finds the tests that compare a changed output whole: step 1 finds the tests that read each changed file or call the function that serves it, marks whole-output comparers, checks each is in the allowed paths, says a string grep alone does not complete the check, takes a real test run's failure list with a ready diff, and sends a missing path back to the ticket's author before Stage 2` |
| S2 | (no dedicated test) | `Verification: command npm test` — the judge runs `node scripts/test-lock.mjs -- npm test`. The one re-pin it permits is `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` `5e573e60…386b0` → `5b43f2d9…c9bd`, with a history comment naming E482 (AC6 and AC12 read it). |

S1 checks, on the composed `integrator` prompt (`PROMPT_REGISTRY` entry → `buildPromptForRole`): Stage 1 has six
numbered steps; served step 1 equals `in.s1.anchor` + ` ` + `in.s1.find` + ` ` + `in.s1.run` + ` ` + `in.s1.back`
(install root filled, a no-op for these sentences); each new sentence is served once, in order; step 4 is
byte-identical; one assertion per S1 bullet; a served-text scan of the three sentences (repo-only path patterns of
the e423 AC11 scan plus `test/…` / `content/…`, bare ticket id, URL). On the raw file: 269 lines and the step 1 line
present once as a whole line.

## Open Interface Details

- Test file name `test/e482-integrator-test-impact.test.mjs` (matches the spec feature slug).
- Bare ticket id pattern `/\bE\d{2,4}[a-z]?\b/` (the e474 convention, wider than the spec's `/\bE\d{3}\b/`, so a
  suffix id like `E443a` is also caught).

## Re-pin measurement (T-E482-02)

The Copy was applied temporarily with Edit to `content/skill-integrator.md` line 89. With it applied: the S1 test
passed, and the base with C-IN1 removed hashed to `5b43f2d9e32ebdcd5a27f36c13b122c94f8f193dadec8b4b4e2757ff9e15c9bd`
(the same as the PM probe). With the re-pin applied, `test/e428-tracker-mirror.test.mjs`,
`test/e466-integrator-sop.test.mjs`, `test/e473-close-before-finish.test.mjs` and `test/e474-question-relay.test.mjs`
passed 21/21. The SOP was then restored with Edit: sha256 `28eb2753b656796c228e1bdfef3dd5c3c84d19770c1abcd869ffe04c6c6b8c80`
before and after, the same as HEAD.

## Red Reasons

- `test/e482-integrator-test-impact.test.mjs` S1 — Stage 1 step 1 does not carry `in.s1.find` / `in.s1.run` /
  `in.s1.back` yet (T-E482-03 not built).
- `test/e428-tracker-mirror.test.mjs` AC6 — `baseOf(IN_FILE)` hashes to the old base `5e573e60…386b0`, but the pin is
  now `5b43f2d9…c9bd` (the base with the Copy).
- `test/e428-tracker-mirror.test.mjs` AC12 — same `baseOf(IN_FILE)` hash mismatch.

## CI Runnability

Headless; `node --test`, no human interaction.

## Full suite

`node scripts/test-lock.mjs -- npm test` on commit `b181a86f` with a clean tree (no untracked files): exit 1;
`# tests 5094`, `# pass 5088`, `# fail 3`, `# skipped 3`. The three failures are exactly the manifest entries (e428 AC6,
e428 AC12, e482 S1); every other test is as before (PM probe on the base: 5093 tests, 2 failing = the same e428 AC6 /
AC12 with the Copy applied; +1 test = the new S1).
