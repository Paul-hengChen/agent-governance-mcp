# Tests — e478-switch-role-install (T-E478-01)

Author: qa-engineer. Ticket: `docs/tickets/E478.md` (S1–S3). Spec: `specs/e478-switch-role-install.md`.
Test-file placement: dispatch brief's `Test-file placement` line (new `test/e478-*.test.mjs` pre-authorized; no
other test file may be touched) — that branch was acted on; no question asked. No existing test file was edited.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e478-switch-role-install.test.mjs` | `S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout` |
| S2 | `test/e478-switch-role-install.test.mjs` | `S2: tw_switch_role served from a temp copy of the build (standing in for a lane worktree) names that copy, never this checkout` |
| S3 | `test/e478-switch-role-install.test.mjs` (light check only) | `S3: prompts/install-root exports INSTALL_ROOT and fillInstallRoot, and buildPromptForRole's module uses it instead of a private copy` |

S3 is a `command` scenario (`npm test`: the compose goldens, `test/context-budget.test.mjs` and
`test/e469-install-path.test.mjs` pass unchanged). The judge runs it; the light check above only pins the shared
module seam (ruling Q2), not byte identity. Ticket `Verification:` lines updated for S1 and S2; S3's command line
left as is.

### What each test asserts

- **S1** — for each of the 10 roles in `tw_switch_role`'s enum, in two temp workspaces (no config; `.current/.config.json`
  with `host: "claude-code"`, so `coord-02` is composed): `switchRole(role, ws).sop` holds zero `<agc install>`; the
  install-root count is ≥ the placeholder count of the same SOP composed without the fill (`composeSkill` →
  `expandPartials` → `parseSkillFile` → `applyTextTransforms({fullDetail:false})` over shipped `content/`); and with the
  install root (both spellings, resolved and realpath) mapped to `<AGC_INSTALL_ROOT>` the SOP equals that raw text with
  `<agc install>` mapped to `<AGC_INSTALL_ROOT>` (every site, nothing else changed). Non-vacuity: pm (4 sites),
  code-reviewer (1) and coordinator (2 / 3 with host claude-code) must carry ≥ 1 placeholder in source. Also: the MCP
  handler `handleSwitchRole` serves the filled pm SOP, and a whole-file `.current/skill-pm.md` override passes through
  the fill (spec Scope 3).
- **S2** — copies `dist/` and `content/` plus `package.json` (and a `node_modules` symlink) into a temp dir under
  `os.tmpdir()`; a child process imports `switchRole` from the copy and loads pm, code-reviewer (no config) and
  coordinator (host claude-code). Each SOP: zero placeholders, zero occurrences of this checkout, ≥ 1 of the copy.
- **S3** — `dist/prompts/install-root.js` exists and exports `INSTALL_ROOT` (= this checkout) and `fillInstallRoot`
  (replaces every placeholder, leaves other text unchanged); `dist/prompts/build.js` and `dist/tools/role.js` import
  `install-root.js` and define no private `fillInstallRoot`.

## Open Interface Details

- **Test file name**: `test/e478-switch-role-install.test.mjs` (feature slug, the E469 convention).
- **Stand-in**: `<AGC_INSTALL_ROOT>` (E469 convention; distinct from the placeholder literal so a missed
  substitution cannot pass).
- **No derivation assumed**: per the integrator note, `INSTALL_ROOT` derives from `CONTENT_DIR` with the
  `existsSync` PROJECT_ROOT check; tests compare only against the checkout / copy actually serving (both path
  spellings), never re-derive it from `import.meta.url`.
- **Import-site detection (S3)**: regex on the compiled JS, accepting `./install-root.js` (build.js) or
  `../prompts/install-root.js` (role.js); matches tsc's emitted `from "…"` form.
- **Role list**: hardcoded from `tw_switch_role`'s schema enum (ROLE_SKILL_MAP is not exported); the test names
  the skill file each role composes.

## Red Reasons

- S1: `switchRole` does not apply `fillInstallRoot` yet — `pm (host=none): no <agc install> placeholder survives` (4 !== 0).
- S2: same cause seen from the temp copy — `pm: no <agc install> placeholder` (4 !== 0).
- S3: `dist/prompts/install-root.js` is not built (module does not exist yet).

A pre-build probe confirmed the S1/S2 equality assertions are not over-strict: today the SOP equals the raw compose
byte-for-byte for every role and host, and a simulated fill makes the stand-in compare hold for all 20 cases.

## Regression run

`npm test` (prebuild + full suite): 5045 tests, 5039 pass, 3 fail — exactly the three tests above; every other test
as before (the 7 existing `switchRole(` callers, compose goldens, context-budget, e469 all green). Runs headlessly.

## T-E478-03 (ruling Q5)

Placement branch: the dispatch brief's `Test-file placement` line — only `test/skill-manifest.test.mjs` and
`test/e392-subagent-templates.test.mjs` (added to the allowed paths by ruling Q5); existing tests updated, no new file.

| spec Scope 5 target | file | change |
|---|---|---|
| "t-e51-switchRole-uses-the-shared-pass" | `test/skill-manifest.test.mjs` | `expected = fillInstallRoot(applyTextTransforms(body, { fullDetail: false }))` |
| "AC3: switchRole(\"coordinator\") parity" — claude-code, no-config | `test/e392-subagent-templates.test.mjs` | helper `expectedSop(host)` returns `fillInstallRoot(applyTextTransforms(...))` |

- `fillInstallRoot` is imported from `dist/prompts/install-root.js` in both files (one added import line each).
- The expected value is still computed through the shared `applyTextTransforms` pass, now followed by the
  install-path fill — the order `switchRole` applies (spec Scope 3). The parity WHY comment ("asserts equality against
  the SHARED pass") still holds, so no comment changed. Test names, messages and every other assertion are unchanged.
- `expectedSop` is also read by AC9 [E418 re-pin] and both AC12 tests; their assertions are substring checks (haiku
  pairing, the tier rule, the `Task(...)` alias count) that the fill does not touch — all green.
- No absolute local path added. The other five files that call `switchRole(` were not touched.

### Regression run (T-E478-03)

`node scripts/test-lock.mjs -- npm test` (prebuild + full suite, headless): 5045 tests, 5042 pass, 0 fail, 3 skipped
(the two history-dependent e130 skips and the E417 F6 git-version skip, all pre-existing). Green: the three parity
tests, E478 S1–S3, `test/e469-install-path.test.mjs`, the compose-equivalence goldens, `test/context-budget.test.mjs`.
No red tests remain, so the expected-red manifest gets no new entry.
