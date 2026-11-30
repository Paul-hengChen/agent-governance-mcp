# e478-switch-role-install

## Problem Statement
E469 made the prompt path (`buildPromptForRole` in `prompts/build.ts`) replace `<agc install>` with the directory the
server runs from. The second render path, `switchRole` in `tools/role.ts` behind `tw_switch_role`, composes the same
skill text (`composeSkill` → `expandPartials` → `applyTextTransforms`) but never replaces the placeholder. Roles
loaded that way whose source holds the placeholder (pm, code-reviewer, coordinator) still read the bare
`<agc install>` and can resolve it to the wrong checkout, the failure E469 fixed for prompts. Ruling Q2 moves the
install root and its replacement into one shared module, `prompts/install-root.ts`, imported by both render paths.

## User Stories
- As a role agent loaded through `tw_switch_role`, I want every agc path in my SOP to name the install that is serving me, so that I open the script or document that really exists (a lane worktree's copy when the server runs from that worktree).
- As a maintainer, I want one definition of the install root and its replacement, so that the two render paths cannot drift apart again.
- As a maintainer, I want the prompt path's output unchanged by the move, so that no compose golden or context-budget cap moves.

## Acceptance Criteria
Ticket: docs/tickets/E478.md

Scenarios: S1, S2, S3 (no `## Added during build` scenarios at the cut).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no served wording changes: S1 only substitutes the path into text `content/**` already holds (ticket S3; ruling Q2) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Scope
1. **Shared module (Q2)** — new `prompts/install-root.ts` owns `INSTALL_ROOT` (the directory holding `content/`,
   i.e. the parent of the compiled `dist/`, derived from the module's own `import.meta.url` exactly as
   `prompts/build.ts` derives it today) and `fillInstallRoot(text)` (replace every `<agc install>` with
   `INSTALL_ROOT`). Both exported. Not folded into `applyTextTransforms` (`prompts/text-transforms.ts` is forbidden
   in this lane and is called raw by 9 tests).
2. **Prompt path (S3)** — `prompts/build.ts` drops its private `INSTALL_ROOT` / `INSTALL_PLACEHOLDER` /
   `fillInstallRoot` and imports `fillInstallRoot` from `./install-root.js`; the two call sites stay where they are.
   Output byte-identical. `CONTENT_DIR` in `build.ts` stays (still used by `loadContent`).
3. **tw_switch_role path (S1, S2)** — `tools/role.ts` `switchRole` applies `fillInstallRoot` to the SOP body after
   `applyTextTransforms` (mirroring `buildPromptForRole`, where the fill runs after the transforms), for every role
   in `ROLE_SKILL_MAP`, including a whole-file `.current/` override (same as the prompt path, whose override text
   also passes through the fill). The `instruction` string and `recommended_model` are untouched.
4. **Tests** — new `test/e478-*.test.mjs` (qa-engineer names it): compare the install path through the fixed stand-in
   `<AGC_INSTALL_ROOT>`, as `test/e469-install-path.test.mjs` does; no absolute local path in tests or fixtures.
5. **Existing switchRole parity tests (ruling Q5 = (a))** — `test/skill-manifest.test.mjs`
   ("t-e51-switchRole-uses-the-shared-pass") and `test/e392-subagent-templates.test.mjs` ("AC3: switchRole(\"coordinator\")
   parity", claude-code and no-config, both through `expectedSop(host)`) compare the SOP byte for byte with the
   unfilled pipeline, which S1 contradicts. qa-engineer changes only their expected values: apply `fillInstallRoot`
   (imported from `dist/prompts/install-root.js`) to the shared-pipeline expectation
   (`applyTextTransforms(...)` output), so each test still asserts the SOP goes through the shared text-transform
   pass, now followed by the install-path fill. No other change to those two files (no renamed test, no dropped or
   loosened assertion). The other five files that call `switchRole(` stay forbidden and must stay green.

## Files Touched
| file | change |
|---|---|
| `prompts/install-root.ts` (new) | `INSTALL_ROOT`, `fillInstallRoot` |
| `prompts/build.ts` | import from `./install-root.js`, private copies removed |
| `tools/role.ts` | `switchRole` fills the SOP body |
| `dist/prompts/install-root.js`, `dist/prompts/install-root.d.ts` (new) | built |
| `dist/prompts/build.js`, `dist/prompts/build.d.ts` | rebuilt |
| `dist/tools/role.js`, `dist/tools/role.d.ts` | rebuilt |
| `test/e478-*.test.mjs` (new) | S1–S3 |
| `test/skill-manifest.test.mjs` | t-e51-switchRole-uses-the-shared-pass: expected value gets `fillInstallRoot` (Q5) |
| `test/e392-subagent-templates.test.mjs` | AC3 coordinator parity (claude-code, no-config): expected value gets `fillInstallRoot` (Q5) |

## Test Plan (scenario → test)
| scenario | test |
|---|---|
| S1 | For every role in `tw_switch_role`'s enum (pm, researcher, design-auditor, sr-engineer, code-reviewer, qa-engineer, architect, doc-writer, release-engineer, coordinator), with a temp workspace both without config and with `host: "claude-code"` (so `coord-02` is served): `switchRole(role, ws).sop` holds zero `<agc install>`; the install-root count in the SOP is at least the placeholder count in the same SOP composed without the fill (raw `composeSkill` → `expandPartials` → `applyTextTransforms`); after replacing the install root with `<AGC_INSTALL_ROOT>`, the SOP equals that raw text with `<agc install>` replaced by `<AGC_INSTALL_ROOT>`. At least one role (pm) must carry ≥ 1 placeholder in source so the test cannot pass vacuously. |
| S2 | Copy the build (`dist/`, `content/`, plus `package.json` / `node_modules` linkage as needed) into a temp directory standing in for a lane worktree; in a child process import `switchRole` from that copy and load pm (and coordinator under `host: "claude-code"`); every substituted path names the temp copy, none names this checkout, zero placeholders remain. |
| Q5 | `test/skill-manifest.test.mjs` t-e51-switchRole-uses-the-shared-pass and `test/e392-subagent-templates.test.mjs` AC3 coordinator parity (both host variants) pass with expected = `fillInstallRoot(applyTextTransforms(...))`; their test names and every other assertion unchanged. |
| S3 | `npm test`: the existing compose goldens, `test/context-budget.test.mjs` and `test/e469-install-path.test.mjs` pass unchanged (none of them is edited). Optionally a direct check that `prompts/build.ts` no longer defines its own `fillInstallRoot` and imports the shared one. |

## Out of Scope
- SessionStart hook (`bin/agent-governance-context.mjs`) — keeps the literal placeholder (ruling Q1); `hook-*.txt` goldens do not move.
- Any served-wording change, compose-golden recapture, context-budget cap change.
- Folding the fill into `applyTextTransforms` (ruling Q2).
- Any server write, gate, error-code, or schema change.
- Release bookkeeping (version bump, CHANGELOG, `docs/backlog.md` done-marking) — release-engineer, post-PASS.

## Dependencies / Prerequisites
- E469 merged (base contains `fillInstallRoot` in `prompts/build.ts` and `test/e469-install-path.test.mjs`) — verified on this base.
- Rulings Q0–Q3 of `docs/discussions/2026-11-30-e478-e479.md` (human-approved 2026-11-30): P2; hook out of scope; shared module seam; test convention (`<AGC_INSTALL_ROOT>`, temp build copy for S2, no absolute local path).
- Fan-out lane row `e478` of `specs/fanout-conductor-s9.md`: of the seven existing tests that call `switchRole(`, `test/skill-manifest.test.mjs` and `test/e392-subagent-templates.test.mjs` are owned by e478 since ruling Q5 (their byte-for-byte parity with the unfilled pipeline contradicts S1; T-E478-03 updates the expected values only). The other five stay forbidden and expected to stay green; turning one red is a writing problem and stops the ticket.
- Ruling Q5 = (a) (`docs/discussions/2026-11-30-e478-e479.md`, human, 2026-11-30; `docs/tickets/E478.md` ## Open question): the two files above joined the ticket's allowed paths and the lane's owned set (merged into this lane at `f2810736`). T-E478-02 was already built before the stop; sr-engineer re-confirms it (full `npm test`) after T-E478-03.
- No architect hop: one new 2-export module and two import sites, no data model, no cross-cutting API.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E478-01 | qa-engineer: write S1–S3 as tests (`<AGC_INSTALL_ROOT>` stand-in; S2 via temp build copy) | none | 1 | `test/e478-*.test.mjs` | — |
| T-E478-02 | sr-engineer: add `prompts/install-root.ts`; `prompts/build.ts` and `tools/role.ts` import it; `switchRole` fills the SOP; rebuild `dist/` | T-E478-01 | 3 src + dist | `prompts/install-root.ts`, `prompts/build.ts`, `tools/role.ts`, `dist/prompts/install-root.*`, `dist/prompts/build.*`, `dist/tools/role.*` | — |
| T-E478-03 | qa-engineer: ruling Q5 — in the two switchRole parity tests, apply `fillInstallRoot` (from `dist/prompts/install-root.js`) to the shared-pipeline expected value; still assert the shared text-transform pass; no other change | T-E478-02 | 2 | `test/skill-manifest.test.mjs`, `test/e392-subagent-templates.test.mjs` | — |
