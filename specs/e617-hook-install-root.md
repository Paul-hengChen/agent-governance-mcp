# e617-hook-install-root

## Problem Statement
The SessionStart hook (`bin/agent-governance-context.mjs`) composes the constitution and the coordinator skill text
from raw fragments and injects them with `<agc install>` unfilled, while both prompt render paths fill it through
`fillInstallRoot` (`prompts/install-root.ts`). In full mode the agent receives
`node <agc install>/scripts/fanout.mjs check --cut …`, a path it cannot run. Separately, the adapter `- Watermark:`
lines (three templates, plus this repository's `CLAUDE.md`, `AGENTS.md`, `.antigravityrules`) tell every agent to
carry a model tier, which Constitution §1 gives only when a parent dispatch pinned the model. Findings C11 and C12
(rulings R1, R4, R92, R93) fix both; the Constitution, the coordinator SOPs and `prompts/install-root.ts` do not change.

## User Stories
- As an agent started by the SessionStart hook in full mode, I want every agc script path in my context to be an
  absolute path to the install, so that I can run the manifest-tier `check --cut` command as written.
- As an agent reading an adapter file, I want the watermark line to point at Constitution §1's table, so that I add a
  tier only when a parent dispatch pinned my model.
- As a maintainer, I want the hook's goldens compared after the same install-root stand-in as the build-mode goldens,
  so that the equivalence check covers the filled hook output.

## Acceptance Criteria
Ticket: docs/tickets/E617.md

- S1 — The full-mode hook injects a runnable install path
- S2 — The hook's constitution still matches the goldens
- S3 — The adapter templates' watermark lines follow §1
- S4 — This repository's CLAUDE.md, AGENTS.md and .antigravityrules carry the same lines
- S5 — The full suite passes

The exact changes are the ticket's Context items 1–3; sites are located by the quoted text, not line numbers (R77).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| adapter.watermark.claude | the `- Watermark:` line change 3 gives for `templates/agent-adapters/claude.md` and the `CLAUDE.md` Execution Profile | docs/tickets/E617.md Context 3 (C12, R1) |
| adapter.watermark.codex-antigravity | the `- Watermark:` line change 3 gives for `codex.md`, `antigravity.md`, `AGENTS.md`, `.antigravityrules` | docs/tickets/E617.md Context 3 (C12, R93) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The Constitution (`content/const-*.md`), the coordinator SOPs, `prompts/install-root.ts`, both prompt render paths.
- Running `stripOriginTags` / `stripRationale` in the hook (`test/skill-manifest.test.mjs:493-501` stays as is).
- Build-mode compose goldens; any golden other than `hook-full.txt` / `hook-lite.txt`.
- Rewriting existing adopters' `AGENTS.md` / `.antigravityrules` (`agc init` behaviour unchanged); `agc-version` stamps.
- `docs/agent-map.md` (owned by lane e620 this wave), backlog, CHANGELOG.
- TypeScript changes (none, so no `dist/` change).

## Dependencies / Prerequisites
- E616 merged (wave 15) and E610 merged (wave 16, PR #423) — done; this branch starts from that `main`.
- Resource Audit: the ticket cites only repository files and the discussion record; zero external references.
- No design file; Visual Structural Assertions omitted (mode = no-design).
- PM verification on this branch (2026-12-19): `composeConstitution` and `composeSkillText` sit in
  `bin/agent-governance-context.mjs` as quoted; `fillInstallRoot` is exported from `dist/prompts/install-root.js` and
  fills `INSTALL_ROOT`, derived from the module's own location, so importing it from `<SERVER_ROOT>/dist` fills the
  install the hook loads from; `hook-full.txt` holds one `<agc install>`, `hook-lite.txt` none; the six
  `- Watermark:` lines are the old text the ticket quotes (`CLAUDE.md` now at :264).
- Golden handling: the regenerated `hook-full.txt` differs from today's only in `<agc install>` →
  `<AGC_INSTALL_ROOT>` (the capture stands the filled root in). qa-engineer writes that expected golden in T-E617-01
  (red until the hook fills the root); sr-engineer's T-E617-02 runs `node scripts/capture-constitution-golden.mjs`
  after the hook change and confirms it leaves every golden byte-unchanged (`git diff --exit-code test/fixtures/compose-golden/`).
  sr-engineer does not edit tests or goldens.
- Expected reds after T-E617-01: the new e617 tests for S1 and S3, the hook-full test of
  `test/compose-equivalence.test.mjs`, and the hook-full comparison of `test/e573-capture-stand-in.test.mjs`
  (qa-engineer lists them in `qa_reports/expected-red_e617-hook-install-root.txt`).

## Cut
| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E617-01 | qa-engineer: write S1–S3 as tests in `test/e617-hook-install-root.test.mjs` (S1 hook full mode: no `<agc install>` in constitution or coordinator text, `check --cut` names this checkout's absolute `scripts/fanout.mjs`; S3 one exact `- Watermark:` line per template, no `(<model-tier>)` / `(<model>)`); edit the two hook tests of `test/compose-equivalence.test.mjs` to stand the root in and assert neither hook golden holds raw `<agc install>`; re-baseline `test/fixtures/compose-golden/hook-full.txt` (`<agc install>` → `<AGC_INSTALL_ROOT>`); write the expected-red manifest | none | 3 | `test/e617-hook-install-root.test.mjs`, `test/compose-equivalence.test.mjs`, `test/fixtures/compose-golden/hook-full.txt` |
| T-E617-02 | sr-engineer: in `bin/agent-governance-context.mjs` pass the composed constitution (after the lite collapse) and the `composeSkillText` result through `fillInstallRoot` imported from `<SERVER_ROOT>/dist/prompts/install-root.js` (import failure → `""`); rerun the capture and confirm no golden changes; S1/S2 green | T-E617-01 | 1 | `bin/agent-governance-context.mjs` |
| T-E617-03 | sr-engineer: replace the `- Watermark:` line of the three adapter templates per ticket change 3; S3 green | T-E617-02 | 3 | `templates/agent-adapters/claude.md`, `templates/agent-adapters/codex.md`, `templates/agent-adapters/antigravity.md` |
| T-E617-04 | sr-engineer: replace the `- Watermark:` line of `CLAUDE.md` (claude.md line), `AGENTS.md` and `.antigravityrules` (codex/antigravity line) per ticket change 3; run the ticket's S4 grep; S5 full suite green | T-E617-03 | 3 | `CLAUDE.md`, `AGENTS.md`, `.antigravityrules` |
