# Review — T-E541-01, T-E541-02 (e541-extensionless-root-path)

covers: T-E541-01, T-E541-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Tests (b44b40c3): `test/e541-extensionless-root-path.test.mjs`, one test per scenario S1-S6, all through the public CLI (`scripts/fanout.mjs waves | check | check --cut | validate`) against throwaway git repos / plain dirs.
- Build (a789b6a6): `tools/fanout-manifest.ts` and `tools/fanout-waves.ts` (+ rebuilt `dist/tools/fanout-{manifest,waves}.*`). A bare span (no `/`, no extension) is a path only when it is in an optional trailing `rootFiles` set. The set comes from `trackedRootFiles(dir)`, one `git ls-files --stage --full-name -z -- ':(top,glob)*'` with gitlinks dropped and a fail-soft empty set. `check`, `waves` and `check --cut` read it only when a bare candidate span exists.
- Scope: `node scripts/fanout.mjs check specs/fanout-doc-audit.md e541 --base 8936553e`: 16 files, 0 out of bounds, exit 0. `tools/conductor.ts`, `tools/lane-launch.ts` and `tools/fanout-handoff.ts` are untouched.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `tools/fanout-waves.ts` runWaves reads `trackedRootFiles(primary)` into `validateManifest`. Test S1 asserts the exact `OWNED_OUTSIDE_ALLOWED` line and exit 1, then exit 0 with Dockerfile allowed.
- S2 — implemented — `tools/fanout-manifest.ts` runCheckCut reads the set from `findGitEntry(spec dir).root` and passes it to `parseManifest` and `checkCut` → `parseCutSection` → `malformedCutSpan`. Test S2 asserts the summary `2 token(s), 0 out of bounds`.
- S3 — implemented — runCheck reads `trackedRootFiles(repoDir)` (`--repo`, default the manifest's directory). Test S3 asserts no OUT line and `2 file(s) changed, 0 out of bounds`.
- S4 — implemented (unchanged behaviour) — `isPathToken` admits a bare span only via `rootFiles.has`. The set holds tracked root files only (directories never: the `glob` pathspec `*` does not cross `/`).
- S5 — implemented — `isPathToken` excludes `.` and `..` explicitly; non-ASCII still fails `PATH_TOKEN_RE`. Copy string `cut.malformed.notPathToken` matches the spec verbatim (`malformedCutSpan`) and is pinned byte-exact by the S5 Copy subtest.
- S6 — implemented — `parseLanes` forbiddenTokens are `pathTokens(forbidden, rootFiles)`. Test S6 asserts `OUT  Dockerfile  (禁止: Dockerfile)`.
- Build constraints: the optional trailing input is on `isPathToken`, `pathTokens`, `ownedPathTokens`, `parseManifest`, `validateManifest`, `parseCutSection` and `checkCut`. Without it, `rootFiles?.has(t) === true` is false, so the result is byte-identical to the base. The `runCheckCut` and `malformedCutSpan` doc comments are updated. `render`, `owners`, `validate` and `handoff` still call the parser without the set.

## Correctness
Tests:
- Every automatable scenario has a CLI-level test whose assertion fails on a wrong result. Negative control 1: the new test file run against the base tree `8936553e` (git archive copy in scratch). S1, S2, S3, S6 and the S5 Copy subtest went red; S4 and the other S5 subtests stayed green. This matches `qa_reports/expected-red_e541-extensionless-root-path.txt` exactly.
- Negative control 2: in a copy of HEAD, the dist `trackedRootFiles` was mutated to also return the first segment of nested paths (so `scripts` would be a "root file") with gitlinks kept. S4's cut subtest went red, so the tracked-directory rule is guarded.
- recommended: S4's subtest "check counts only src/a.ts as owned" builds its repo with `laneRepo`, which tracks no `scripts/` directory (test file, `laneRepo` at the S3 section). So that subtest does not exercise the "tracked directory" precondition for `check`; only the cut subtest does. The mutation above confirmed the gap: the check subtest stayed green. Adding `scripts/run.sh` to that fixture would close it. Not blocking: the scenario's "refused in a cut" clause is covered, and the same `rootFiles` set drives both paths.
- Ticket verification lines are `Verification: automated test`, not `test <file> — <title>`, so step 4a (named tests) does not apply. No `## Added during build` entries.

Implementation:
- `isBareRootCandidate` (`!isPathToken(t) && isPathToken(t, new Set([t]))`) is the exact set of spans for which a `rootFiles` argument can change `isPathToken`'s result. So the lazy gate cannot change output. A manifest or cut with no candidate gives the same result whether or not the set was read.
- `manifestHasBareCandidate` scans the same Lanes tables `parseLanes` reads (`header[0] === "lane"` and a known `lanesShape`), and checks the same owned and forbidden cells (indexes 4 and 5). It is a superset trigger: it also scans rows with a wrong cell count, which is harmless. `cutHasBareCandidate` reads the same `Cut` sections, `cutTableLines` and touches cell index 4 as `parseCutSection`.
- `trackedRootFiles`: `-z` disables path quoting; the `:(top,glob)*` pathspec plus the `!name.includes("/")` guard keep it to the top level from any subdirectory. Mode 160000 (submodule) records are dropped, and any git failure returns an empty set (today's reading).
- waves: `resolvePrimary` moved ahead of the manifest read so the root set can come from primary. `PRIMARY_NOT_FOUND` is still pushed after the manifest and table errors, and `resolvePrimary` ran unconditionally before as well, so error order and git calls are unchanged.
- The bare-candidate condition in `check` and `waves` (the brief asked whether it stays in spec): the spec makes the lazy read mandatory only for `check --cut`. For `check` and `waves` it is an output-neutral optimisation, by the equivalence above, and every R11 source is honoured (`--repo`/manifest dir; `--primary`/resolved primary). It saves a git call on every manifest without a bare span. It stays inside the spec.
- Integrator conditions: the new `parseManifest` input is optional and behaviour without it is unchanged. `tools/conductor.ts` and `tools/lane-launch.ts` are untouched (not in `git diff --stat`). `check --cut` runs `git ls-files` only with a `.git` entry and a bare span; this is pinned by the S5 git-shim subtest. `test/e500-cut-rebaseline.test.mjs` and `test/e296-manifest-tier.test.mjs` are green in the full suite below.

## Quality
- No findings that block. Naming follows the file (`trackedRootFiles` beside `resolvePrimary`, the `(E541)` tag like `(E381)`).
- `agc check — comments` warnings touching the diff, each kept with a reason:
  - `tools/fanout-manifest.ts:2623` (`parseCutSection` doc, 25 lines): over the limit at base; the diff adds one clause.
  - `tools/fanout-manifest.ts:2830` (`malformedCutSpan` doc, 12 lines): over the limit at base; the spec's build constraints require this update.
  - `tools/fanout-manifest.ts:3348` (`runCheckCut` doc, 8 lines): the spec requires the update, because the comment states the no-git promise this ticket widens. It is one line over the limit.
  - `tools/fanout-waves.ts:1` (header, 9 lines): over the limit at base; the diff adds one line keeping the read-only contract accurate.
  - optional: `test/e541-extensionless-root-path.test.mjs:1` (header, 11 lines) follows the repo's qa test-header convention. It could be trimmed to the WHAT plus the R11 line.
- optional: `docs/tickets/E541.md` `status:`/`Verification:` lines are lane-editable bookkeeping per docs/lane-protocol.md §3, and the fan-out check lists them as implicit ticket-file bookkeeping. qa left them unchanged, believing them out of bounds. The existing `Verification: automated test` lines are valid, so nothing is wrong; the integrator may update `status:` at merge.

## Architecture
No `specs/e541-extensionless-root-path-architecture.md`. Layering is unchanged: git access stays in the existing `gitOut` helper, and the pure functions (`parseManifest`, `checkCut`) take the set as data. All I/O stays in the `run*` CLI entry points.

## Security
No findings. `git` runs through `execFileSync` with no shell and a constant pathspec. `dir` is only the `cwd`. Output is parsed NUL-delimited, and a name enters the set only as an exact-match string. A tracked root file name can only widen the path reading for that exact span, which must still pass `PATH_TOKEN_RE` (ASCII, no spaces, no `:` or `-` lead). Test fixtures use a placeholder identity (`a@b.c`) and temp dirs only. No secrets, and no personal paths in the diff.

## Performance
No regression. At most one `git ls-files` per command, run only when a bare candidate exists. The candidate scans are linear in the manifest or spec size. `GIT_MAX_BUFFER` (64 MiB) covers the stage listing.

## Verification run
- Full suite on the clean committed tree: `node scripts/test-lock.mjs -- npm test` — 5248 pass / 3 skipped / 0 fail of 5251, exit 0. Targeted re-run of `test/e500-cut-rebaseline.test.mjs`, `test/e296-manifest-tier.test.mjs`, `test/e541-extensionless-root-path.test.mjs`: 55/55.
- `dist/` vs fresh build: the suite's `pretest` rebuilt `dist/`, and `git status` after it shows no `dist/` change (committed dist matches a fresh build).
- `npm audit --audit-level=high`: exit 0.
- `node scripts/fanout.mjs check specs/fanout-doc-audit.md e541 --base 8936553e`: exit 0, 0 out of bounds.

## Verdict
APPROVED — all six scenarios are implemented and pinned by sound CLI tests (negative-controlled), the optional-input and lazy-git constraints hold, scope is clean, and the suite is green; the remaining notes are recommended or optional only.
