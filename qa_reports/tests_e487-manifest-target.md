# Tests — e487-manifest-target (T-E487-01, T-E487-02)

Ticket: `docs/tickets/E487.md` (scenarios S1–S6, no `## Added during build`). Spec: `specs/e487-manifest-target.md`.
Placement: dispatch brief `Test-file placement` line — new files `test/e487-manifest-target.test.mjs` (S1, S4, S5)
and `test/e487-launcher-target.test.mjs` (S2), creation pre-authorized. No existing owned test was edited
(`test/e390-check-recorded-base.test.mjs`, `test/e386-handoff-recorded-target.test.mjs` unchanged: no scenario
needed it). The e443b harness is imported read-only; no forbidden-column file was touched.

## Scenario → Test Map

| scenario | verification | test file | exact test name |
|---|---|---|---|
| S1 | automated test | `test/e487-manifest-target.test.mjs` | `E487 S1: a target: release/2.3 line below base: parses as target release/2.3 with no error; without the line there is no target key and the errors are unchanged` |
| S2 | automated test | `test/e487-launcher-target.test.mjs` | `E487 S2: with target: dev in a dev-only primary and wave 1 finished, each wave-2 lane starts from dev with dev's sha as its dispatch base; the lowest wave still starts from base:` |
| S3 | command | — (judge runs it) | `node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs` |
| S4 | automated test | `test/e487-manifest-target.test.mjs` | `E487 S4: check without --base uses the target: line (dev) over a recorded 目標分支 of main; --base main wins; an unresolvable dev fails with check.base-target` |
| S5 | automated test | `test/e487-manifest-target.test.mjs` | `E487 S5: handoff --closing without --target prints 目標分支 dev @ <short sha>, --check compares against dev; without a target: line both behave as today` |
| S6 | command | — (judge runs it) | `npm test` |

What each test asserts (public interface only: `validateManifest` export, `scripts/fanout.mjs check|handoff`,
`runLaneLaunch` via the e443b harness seams):

- S1: `target: release/2.3` below `base:` → `manifest.target === "release/2.3"`, `errors` `[]`; no line → no `target`
  key; an invalid fixture's error codes are frozen (`LANE_ID_INVALID`, `PINS_LANE_UNKNOWN`); adding the line below
  `base:` yields the same errors with each `line N` reported as `line N+1` (the inserted line moves later lines down;
  codes, scopes, lanes and text otherwise identical), and adding it below every error-bearing line (above
  `## Decisions`) yields byte-identical errors; `manifest.target-line` regex: first match anywhere wins, a late line is read, surrounding whitespace
  trimmed; boundary inputs (`target:`, `target:   `, `target: a b`, indented, `Target:`) set no key and add no error.
- S4: temp repo with `main`, `dev` (one commit ahead), lane branch `feat/a`; manifest `target: dev` plus a pasted
  section recording `目標分支：main @ …`. `check <M> a` → exit 0, diff range `dev...feat/a`; `--base main` →
  `main...feat/a`; a repo with no `dev` (recorded `main` resolves) → exit 2, stderr exactly
  `fanout: error: REF_NOT_FOUND: <check.base-target>\n` with `<repo>` = the manifest's directory (as in e390).
- S5: `handoff <M> --closing` and plain generate with `target: dev` → fact `目標分支：dev @ <dev sha7>`;
  `--closing --target main` → `main @ …` (flag wins); with a recorded `main` section, `--check` → exit 1 and the
  now-fact names `dev @ <sha7>`; `target: gone-branch` → exit 2 with `handoff.target-line` for `--closing`,
  generate and `--check`; a manifest without the line: `--check` with recorded `dev` → exit 0, 0 differ; generate
  and `--closing` → `main @ <main sha7>` (AC-E386-6).
- S2: e443b harness env, lanes t1 (wave 1), t3 (wave 2, depends on t1), t4 (wave 2); t1 merged + lane report;
  `target: dev` committed; `main` renamed to `dev` (no `main`). Run → t3 and t4 open, nothing waits, both
  `featureStart` calls have `base: "dev"`, every ancestry check uses ref `dev`, both lane records' `baseSha` = `dev`'s
  sha. Second env, same dev-only primary, nothing finished → only t1 opens, `featureStart.base` = the manifest's
  `base:` sha, lane record `baseSha` = that sha.

## Open Interface Details

- `<repo>` in `check.base-target`: the manifest's directory, the same fill the existing `err.base-*` messages use
  (pinned that way in `test/e390-check-recorded-base.test.mjs`). Reason: the ticket says `<repo>` is filled at run
  time "as in the existing messages".
- S4 failing-run stderr is asserted byte-exact (`fanout: error: REF_NOT_FOUND: <msg>\n`), like e390; S5's is
  asserted by `includes`, like e386 (handoff may print more around it).
- S5 additionally asserts plain generate and an explicit `--target` over the line: the spec fixes that the line
  applies to all three modes through one resolution and that `--target` comes first. No new interface decided.
- S1 boundary inputs (`target: a b`, indented, `Target:`) follow directly from the Copy regex
  `^target:\s*(\S+)\s*$` (case-sensitive, anchored); a no-value line adds no error (spec: "No new error code").
- S1 "adds no error" compares errors modulo the one-line shift (sr-return round 1): error messages carry real
  source line numbers (`section "## Lanes" line 8`, `Dispatch pins line 11`), an existing interface the ticket did
  not change, so exact equality with the below-`base:` insertion was impossible for a correct parser.
- CLI runs use the temp primary as cwd (not this checkout), so no fallback can read the real repository.

## Red Reasons

- S1 — `validateManifest(...).manifest.target` is `undefined`: the parser has no `target:` header regex yet (T-E487-03).
- S2 — wave-2 start ref is the literal `main`: `waiting t3 — depends on t1: git: fatal: Not a valid object name main`
  and `not started t4 — render failed: BASE_INVALID` (T-E487-04).
- S4 — default base comes from the recorded `目標分支` (`main...feat/a`), not the `target:` line (T-E487-05).
- S5 — `--closing` prints `目標分支：main @ …`, not `dev @ …` (T-E487-06).

Probes on the base (temporary copies, deleted): the parts of S4 (`--base main`) and S5 (no `target:` line) that
encode unchanged behaviour pass today, and so does the S2 lowest-wave part; each test is red only at its new
target-line assertion.

## sr-return round 1 (2026-12-02)

sr-engineer returned E487 S1 at `f04d7376`: `assert.deepEqual(invalidWithLine.errors, invalid.errors)` compared
messages holding source line numbers that the inserted `target:` line shifts by one (line 8 → 9, line 11 → 12).
Real test defect, fixed in the test only: the below-`base:` case now compares against the no-line errors with every
`line N` shifted by +1 (still exact on codes, scopes, lanes and message text), and a second case puts the line below
every error-bearing line and asserts byte-identical errors. The scenario is not weakened: any added, removed or
reworded error still fails. `node --test test/e487-*.test.mjs` against `f04d7376`: 4 tests, 4 pass, 0 fail. No red
test remains; the expected-red manifest lists none.

## Command scenarios (recorded on the base, before any sr change)

- S3: `node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs` → exit 0, `# tests 40`, `# pass 40`,
  `# fail 0`.
- Full suite (S6 base / regression check with the two new files): see *Full suite* below.

## Full suite

`node scripts/test-lock.mjs -- npm test` with the two new files on the base sources: exit 1, `# tests 5098`,
`# pass 5092`, `# fail 4`, `# skipped 2`, `# cancelled 0`. The 4 failures are exactly the 4 entries of
`qa_reports/expected-red_e487-manifest-target.txt` (E487 S1, S2, S4, S5). Against the PM base probe (5094 tests,
5092 pass, 2 skipped, 0 fail) every pre-existing test is unchanged; the +4 tests are the new red ones. No
compile/type error: no `.ts` file changed, and both new files load (each fails at an assertion, not at import).

## CI Runnability

Both files run headless under `node --test` (no prompt, no window, no network); git repos live in temp dirs under
`os.tmpdir()` and are removed in `after` (e443b `cleanup` for S2).
