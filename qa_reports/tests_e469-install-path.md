# Tests — e469-install-path (T-E469-01)

Author: qa-engineer. Ticket: `docs/tickets/E469.md` (S1–S5). Spec: `specs/e469-install-path.md`.
Test-file placement: dispatch brief's `Test-file placement` line (new `test/e469-*.test.mjs` pre-authorized, plus
re-pins in the listed owned tests) — that branch was acted on; no question asked.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e469-install-path.test.mjs` | `S1: every registered role prompt (chain and lite, design and non-design, fullDetail both ways) holds no <agc install>; every site names this checkout` |
| S2 | `test/e469-install-path.test.mjs` | `S2: a server running from another checkout (temp copy standing in for a lane worktree) names that copy, never this checkout` |
| S3 | `test/e469-install-path.test.mjs` | `S3: with no laneProtocolAddendum, render names <install>/docs/lane-protocol.md by absolute path, never relative to the workspace` |
| S4 | `test/e469-install-path.test.mjs` | `S4: with laneProtocolAddendum set, render names the absolute <install>/docs/lane-protocol.md and still names the addendum` |
| S5 | `test/e469-install-path.test.mjs` | `S5: no file under test/fixtures/compose-golden/ holds this checkout's absolute path or the home directory` |

No `command` or device-or-person scenario.

### Re-pinned owned tests (behaviour the change moves)

| file | test | re-pin |
|---|---|---|
| `test/compose-equivalence.test.mjs` | the four `build-full-*` byte-identity tests (lite four use the same path, unaffected) | composed constitution compared with the install root (both spellings) -> stand-in; plus "golden holds no raw `<agc install>`" |
| `test/context-budget.test.mjs` | `AC4: every surviving (non-gated) rule on the non-design arm is byte-identical to source` | served text root -> stand-in; expected source `<agc install>` -> stand-in |
| `test/e425-stop-ticket-batch.test.mjs` | `AC2: C-C08 is served once, …` | served constitution root -> stand-in; frozen C-C08 / CUT_LINE / MANIFEST_LINE `<agc install>` -> stand-in |
| `test/e428-tracker-mirror.test.mjs` | `AC1: spec-workshop has ## Tracker mirror (C-SW2) …; served text carries it` | served text root -> stand-in; C-SW2 `<agc install>` -> stand-in (the SOP-file assertions unchanged) |
| `test/e434-reviewer-visual.test.mjs` | `AC2: code-reviewer step 6a …` | only the composed-prompt count compares through the stand-in; SOP-file and base-blob assertions unchanged |
| `test/e177a-manifest.test.mjs` | `AC6 render e177a` | prompt root -> stand-in; the frozen golden's one relative pointer -> `先完整讀 <AGC_INSTALL_ROOT>/docs/lane-protocol.md（` in-test (fixture file unchanged) |
| `test/e235b-relative-worktree.test.mjs` | `R3 AC2 golden` | same pointer-line stand-in as above (ruling Q15); every other line as before; fixture unchanged |
| `test/e289-render-addendum.test.mjs` | `AC-E289-7 …` | key-unset baseline line is now `unsetPointer(path.join(install, "docs", "lane-protocol.md"))` |
| `test/e289-render-addendum.test.mjs` | `AC-E289-8 …` (title updated: "generic is still the absolute install path (E469 S4)") | same-checkout and symlinked install: absolute generic path; relative form never emitted |
| `test/e290-lane-protocol-generic.test.mjs` | `AC-E290-7 …` | two-layer line with generic `<AGC_INSTALL_ROOT>/docs/lane-protocol.md`; key-unset pointer absent in relative and absolute forms |
| `test/e443a-batch-render.test.mjs` | `A1-10 …` (subtest "first line holds the titles …") | reading line compared with the install root -> stand-in |

`test/e423-*`, `test/e437-*`, `test/e445-*` (allowed) stayed green with the probe and were not edited. Forbidden
files untouched; `test/fixtures/e177a/render-e177a.golden.txt` and `test/fixtures/compose-golden/**` unchanged.

## Open Interface Details

- **Install-root stand-in: `<AGC_INSTALL_ROOT>`** — distinct from the literal `<agc install>`, so a missed substitution
  cannot pass a golden compare (spec recommendation). Normalisation replaces both spellings of this checkout's root
  (`path.resolve` form and `fs.realpathSync` form, longest first). Recaptured `build-full-*` goldens must hold
  `<AGC_INSTALL_ROOT>` where the raw capture holds the install root (= today's `<agc install>` sites). Verified with a
  one-off script against a probe build: normalised composed text == today's golden with `<agc install>` -> stand-in.
- **"Install root" = the checkout directory that holds `content/`, `docs/`, `scripts/`** (the repo root), not
  `dist/`. Note: in compiled `dist/prompts/build.js`, `PROJECT_ROOT` resolves to `<checkout>/dist`; S1 asserts
  `<checkout>/scripts/…`-style paths, because `<agc install>/scripts/conductor.mjs` must exist.
- **Substituted paths may use either spelling** of the root (as resolved or realpath); tests accept both.
- **S1 "every site"** is proved by mapping the install root back to `<agc install>` and comparing with the raw
  composition rebuilt from the exported stages (`composeConstitution`, `stripOriginTags`/`stripRationale`,
  `composeSkill` with `hostCapabilitiesFor(undefined)`, `expandPartials`, `parseSkillFile`). The trailing handoff
  state block is excluded (spec: not substituted).
- **S2 subject**: the integrator prompt (planner decision in the spec — the conductor prompt lands in e466). The test
  also composes the `conductor` prompt automatically once it is in `PROMPT_REGISTRY` and then requires
  `<copy>/scripts/conductor.mjs`. The copy holds `dist/ content/ docs/ scripts/ templates/ package.json` and a
  `node_modules` symlink.
- **Render, symlinked install root (AC-E289-8)**: either the root as given or its realpath is accepted; the relative
  form never.
- **Key unset, install lacks `docs/lane-protocol.md`**: S3 requires render to succeed and still name the absolute path
  (spec Dependencies; no `LANE_PROTOCOL_ABSENT`).
- **CLI coverage**: S3/S4 also run `scripts/fanout.mjs render` with no seam and require the pointer under this
  checkout (stand-in compare).
- S5 forbids both spellings of this checkout's root and of `os.homedir()` (skipped when the home dir is `/` or
  missing).

## Red Reasons

- S1 — `buildPromptForRole` still emits `<agc install>` (e.g. sr-engineer constitution, const-08).
- S2 — same; the copy's integrator prompt holds 34 raw placeholders, no path under the copy.
- S3 — key-unset render still emits the relative `先完整讀 docs/lane-protocol.md`.
- S4 — key-set render with install = primary still emits the relative generic path.
- S5 — **green now** (no golden holds a local path today); it guards the recapture (a raw recapture after the build
  would carry the checkout path).
- `compose-equivalence` build-full ×4 — goldens hold the raw `<agc install>`; red now and still red after the build
  until sr-engineer recaptures them with the stand-in (verified: with a probe build only these four stay red).
- `context-budget` AC4, `e425` AC2, `e428` AC1, `e434` AC2 — served text still holds `<agc install>` where the
  stand-in is expected.
- `e177a` AC6, `e235b` R3 AC2, `e289` AC-E289-7/8, `e290` AC-E290-7, `e443a` A1-10 — render still emits the relative
  pointer.

## Probe (not shipped)

`dist/prompts/build.js` and `dist/tools/fanout-manifest.js` were patched in place to approximate the change
(substitute `<agc install>` -> `path.dirname(CONTENT_DIR)` after the transforms; key-unset pointer through
`replaceLanePointer` naming `path.join(installRoot, "docs/lane-protocol.md")`; key-set generic always absolute), the
owned tests plus `test/e343-render-pointer-guard.test.mjs` were run (217 pass, 4 fail = the build-full goldens awaiting
recapture), then reverted with `git checkout`.

## CI Runnability

`npm test` runs headless; the new file uses temp dirs only, spawns `node` (S2 child, S3/S4 CLI), no network.

## Full-suite run

See the hand-off note (run after commit, clean tree).
