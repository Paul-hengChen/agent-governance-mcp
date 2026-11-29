# e469-install-path

## Problem Statement
Role SOPs and the constitution write the placeholder `<agc install>` and never say how to resolve it. In the
conductor's real run the server ran from a lane worktree, the reader resolved `<agc install>` to the primary
checkout, found no `scripts/conductor.mjs` there and stopped. Separately, `fanout.mjs render` tells a lane to
read the relative path `docs/lane-protocol.md` unless `laneProtocolAddendum` is set; that file exists only in
agc's own install, so in an adopter repository the lane is sent to a file that is not there. Ruling Q5 (merging
backlog E470 into E469) fixes both: when the server composes a prompt it replaces `<agc install>` with the
directory the server itself runs from, and `render` always names `docs/lane-protocol.md` under that directory.

## User Stories
- As a role agent reading a served prompt, I want every agc path to name the install that is actually serving me, so that I open the script or document that really exists (a lane worktree's copy when the server runs from that worktree).
- As an adopter integrator rendering a lane prompt, I want the lane-rules pointer to name agc's own `docs/lane-protocol.md` by absolute path, so that a lane in my repository is never sent to a file my repository does not have.
- As a maintainer, I want compose goldens and tests to stay machine-independent, so that a recaptured golden never carries the absolute path of the checkout it was captured in.

## Acceptance Criteria
Ticket: docs/tickets/E469.md

Scenarios: S1, S2, S3, S4, S5 (no `## Added during build` scenarios at the cut).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| render.pointer.unset | `先完整讀 <agc install>/docs/lane-protocol.md（共同規則，包括信箱與回報格式），` with `<agc install>` filled by the absolute install root at render time | authored-here — the existing `LANE_PROTOCOL_POINTER` wording kept byte-for-byte except the path, so the replacement seam and every reader keep their anchor (ticket S3; ruling Q5) |
| render.pointer.set | `LANE_PROTOCOL_POINTER_TWO_LAYER` unchanged; `<generic>` always the absolute `<install>/docs/lane-protocol.md` | ticket S4; ruling Q5 |
| docs.config.laneProtocolAddendum | the rewritten *Where the generic rules come from* bullet and the Value table rows of `docs/config.md` | authored-here — sr-engineer writes the prose under the constraints in *Dependencies / Prerequisites* (pinned lines kept) |

No served role-prompt wording changes: S1 only substitutes the path into text `content/**` already holds.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Scope
1. **Prompt composition (S1, S2)** — `prompts/build.ts` `buildPromptForRole` replaces every `<agc install>` in the
   composed constitution slice and the composed skill body with the absolute install root the module runs from
   (the existing `PROJECT_ROOT`, derived from `import.meta.url`, which is the serving checkout — a lane worktree when
   the server runs from one). The handoff state block (reported data) is NOT substituted. `composeConstitution`
   stays a pure fragment join (its monolith goldens do not move); substitution happens after the text transforms.
2. **Render pointer (S3, S4)** — `tools/fanout-manifest.ts`: with `laneProtocolAddendum` unset, `render` replaces
   the template's single `LANE_PROTOCOL_POINTER` (through `replaceLanePointer`) with the same sentence naming
   `<install root>/docs/lane-protocol.md`; with the key set, `<generic>` in `LANE_PROTOCOL_POINTER_TWO_LAYER` is the
   absolute install path in every case (the same-checkout relative shortcut is removed). `LANE_PROTOCOL_POINTER`,
   `replaceLanePointer` and the two-layer guard stay as they are.
3. **Goldens and tests (S5)** — tests that compare composed prompt text replace the install root with one fixed
   stand-in before comparing or measuring; the recaptured goldens hold the stand-in, never an absolute local path.
4. **Docs** — `docs/config.md` `laneProtocolAddendum` section describes the new pointer for both key states.

## Files Touched
| file | change |
|---|---|
| `prompts/build.ts` | install-root substitution in `buildPromptForRole` (constitution + skill, not state block) |
| `dist/prompts/build.js`, `dist/prompts/build.d.ts` | rebuilt |
| `tools/fanout-manifest.ts` | key-unset pointer names the absolute install path; key-set `<generic>` always absolute |
| `dist/tools/fanout-manifest.js`, `dist/tools/fanout-manifest.d.ts` | rebuilt |
| `docs/config.md` | `laneProtocolAddendum` section |
| `test/fixtures/compose-golden/build-full-*.txt` | recaptured, install root as stand-in (only if the chosen stand-in differs from the literal placeholder) |
| `test/compose-equivalence.test.mjs`, `test/context-budget.test.mjs` | normalise install root before comparing / measuring composed prompt text |
| `test/e423-spec-workshop.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e437-repo-only-paths.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs`, `test/e289-*.test.mjs`, `test/e290-lane-protocol-generic.test.mjs`, `test/e443a-batch-render.test.mjs`, `test/e177a-manifest.test.mjs` | re-pin only the assertions the change moves (ruling Q11 list) |
| `test/e235b-relative-worktree.test.mjs` | `R3 AC2 golden`: compare the pointer line with the install path replaced by the fixed stand-in; every other line as before (ruling Q15). `test/fixtures/e177a/render-e177a.golden.txt` stays unchanged |
| `test/e469-*.test.mjs` (new, qa names) | S1–S5 |

## Test Plan (scenario → test)
| scenario | test (qa-engineer names the file under `test/e469-*.test.mjs`) |
|---|---|
| S1 | For every registered role prompt (each `PROMPT_REGISTRY` skill through `buildPromptForRole`, chain and lite, design and non-design, `fullDetail` both ways): the composed constitution + skill text holds zero `<agc install>`; every site that held one in the raw composed text now holds the install root (count of install-root occurrences ≥ raw placeholder count). |
| S2 | Copy `dist/` and `content/` (plus `docs/`/`scripts/` as needed) into a temp directory standing in for a lane worktree, import `buildPromptForRole` from that copy in a child process, compose the integrator prompt (on this base the conductor prompt does not exist yet; see *Dependencies*), and assert every substituted path names the temp copy and none names this checkout. |
| S3 | `renderPrompt` with a temp primary whose config has no `laneProtocolAddendum` and a temp `installRoot`: the pointer line names `path.join(installRoot, "docs", "lane-protocol.md")`; no line starts the pointer with the relative `docs/lane-protocol.md`. Also with `installRoot` equal to primary (same checkout): still absolute. |
| S4 | Same with the key set (addendum file present): the line names the absolute install `docs/lane-protocol.md` and the addendum path; also with `installRoot` equal to primary: absolute, not relative. |
| S5 | Read every file under `test/fixtures/compose-golden/`: none contains this checkout's absolute root (`ROOT`, its realpath) nor `os.homedir()`. |

## Out of Scope
- SessionStart hook assembly (`bin/agent-governance-context.mjs`) — its served text keeps the literal placeholder; `hook-*.txt` goldens do not move.
- `tw_switch_role` SOP text (`tools/role.ts`, not owned) — keeps the literal placeholder; logged as a lane finding, not done here.
- `scripts/capture-constitution-golden.mjs` (forbidden) — keeps writing raw composed text; recapture is followed by the stand-in replacement in the test/golden step (a raw recapture is caught loudly by the S5 test). Below the §4 finding threshold; noted in the PM report only.
- Any `content/**` wording change, server write, gate, or error-code change.
- E471 (same lane, separate feature after this one PASSes).

## Dependencies / Prerequisites
- **Forbidden-test constraints (must stay green unedited):**
  - `test/e343-render-pointer-guard.test.mjs`: `LANE_PROTOCOL_POINTER` occurs once in `PROMPT_TEMPLATE_3B`; `replaceLanePointer` semantics; with the key UNSET a template holding the pointer zero or two times renders successfully with the template unchanged (so the key-unset replacement must silently keep the template when `replaceLanePointer` returns undefined, and must raise no `LANE_PROTOCOL_ABSENT`); with the key set the two-layer pointer names `path.join(install, "docs", "lane-protocol.md")`.
  - `test/e342-config-doc-wording.test.mjs` (not owned): the `laneProtocolAddendum` section must keep the exact `ADDENDUM_INVALID` bullet, and keep exactly one bullet starting `- **Where the generic rules come from (key set).**` that ends with ` Run \`render\` from primary: run from a lane worktree's own build output, the agc install is that worktree, so the prompt would name an absolute path into the worktree.` — sr-engineer rewrites the rest of that bullet around those fixed ends.
  - `test/e177a-check-cli*`, `test/e178b-*`, `test/e443b-*`: untouched behaviour.
- **S2 subject:** the conductor prompt (`prompts/conductor.ts`, `content/skill-conductor.md`) lands in wave 2 (lane e466) and is not on this base. Substitution is generic in `buildPromptForRole`, so the conductor prompt inherits it when e466 merges; S2 is tested here on the integrator prompt, which names `<agc install>/scripts/…` the same way. Recorded as a planner decision (batch lane), not a scenario change.
- **Key unset, install without `docs/lane-protocol.md`:** render still succeeds and names the absolute path; `LANE_PROTOCOL_ABSENT` stays key-set-only (no error-code change; `docs/config.md` keeps "Never raised while the key is unset").
- **Stand-in:** qa-engineer chooses the fixed stand-in token (recommended: a token distinct from `<agc install>`, so a missed substitution cannot pass a golden compare) and records it in its report.
- **Pinned tests / goldens / caps that move**: see *Probe*. All are in owned paths; `test/e235b-relative-worktree.test.mjs` was added to `allowed paths` and the e469 owned set by ruling Q15 (2026-11-30), which resolved the stop.
- **Ruling Q15 (human, 2026-11-30):** `test/e235b-relative-worktree.test.mjs` is allowed. Its `R3 AC2 golden` compares the pointer line with the install path replaced by the fixed stand-in; the fixture `test/fixtures/e177a/render-e177a.golden.txt` is not edited.
- External refs: none (no URL, design or tracker reference in the ticket).

## Lane Tasks
Lane tasks: T-E469-01 (qa-engineer, S1–S5 red tests + owned re-pins), T-E469-02 (sr-engineer, build.ts + fanout-manifest.ts + dist + goldens), T-E469-03 (sr-engineer, `docs/config.md`).

## Probe
PM probe, 2026-11-30, on base `437661ac`: the compiled `dist/` was patched in place to approximate the change, the
suite was run with `node --test`, and the patch was reverted (`git checkout`). These are not the final tests.

1. **Prompt substitution** (`<agc install>` -> install root in `buildPromptForRole`, constitution + skill): 5011
   tests, 8 red, all in owned files:
   - `test/compose-equivalence.test.mjs`: the four `build-full-*` golden comparisons (the full chain constitution
     includes `const-08`, which holds the placeholder). The lite goldens are unaffected.
   - `test/context-budget.test.mjs`: `AC4: every surviving (non-gated) rule on the non-design arm is byte-identical to source`.
   - `test/e425-stop-ticket-batch.test.mjs`: `AC2: C-C08 is served once, directly after the Manifest-tier line…`.
   - `test/e428-tracker-mirror.test.mjs`: `AC1: spec-workshop has ## Tracker mirror (C-SW2)…; served text carries it`.
   - `test/e434-reviewer-visual.test.mjs`: `AC2: code-reviewer step 6a (cr.visual_step)…`.
   - `e423`, `e437`, `e445` stayed green. No token-count cap moved: the caps measure content files directly.
2. **Render pointer** (absolute `<install>/docs/lane-protocol.md` with the key unset and set): 543 render-related
   tests, 7 red:
   - owned: `test/e177a-manifest.test.mjs` `AC6 render e177a`; `test/e289-render-addendum.test.mjs` AC-E289-7
     and AC-E289-8; `test/e290-lane-protocol-generic.test.mjs` AC-E290-7; `test/e443a-batch-render.test.mjs` A1-10.
   - **not owned: `test/e235b-relative-worktree.test.mjs` `R3 AC2 golden`.** It renders with no install-root
     seam and compares every non-worktree line with `test/fixtures/e177a/render-e177a.golden.txt`, whose
     pointer line holds the relative path. No implementation of S3 keeps it green, and the golden cannot hold the
     absolute path.

**Result: batch-lane stop** (`docs/lane-protocol.md` §3, case 2: the work needs a file outside `allowed paths`).
The ticket's `## Open question` records it.

**Stop resolved (2026-11-30):** ruling Q15 added `test/e235b-relative-worktree.test.mjs` to the ticket's
`allowed paths` and the e469 owned set (`specs/fanout-conductor-s9.md`, merged as `fbaddc82`). The test author
re-pins its `R3 AC2 golden` pointer line with the install path replaced by the fixed stand-in; the fixture file
stays unchanged. The ticket status is back to `not started` and the lane continues with T-E469-01.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E469 | Served prompts and lane prompts name agc's real install path (S1–S5): `<agc install>` replaced by the serving install root in composed prompts; `render` names absolute `<install>/docs/lane-protocol.md` with or without `laneProtocolAddendum`; goldens and tests compare with a fixed stand-in | none | ~20 | `prompts/build.ts`, `tools/fanout-manifest.ts`, `dist/prompts/build.*`, `dist/tools/fanout-manifest.*`, `docs/config.md`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`, `test/compose-equivalence.test.mjs`, `test/e177a-manifest.test.mjs`, `test/e289-*.test.mjs`, `test/e290-lane-protocol-generic.test.mjs`, `test/e443a-batch-render.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e235b-relative-worktree.test.mjs`, `test/e469-*.test.mjs`, `specs/e469-*.md` | — |
