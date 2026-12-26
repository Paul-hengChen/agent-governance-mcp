# e722-lighter-requests

## Problem Statement
Every request of a lane carries text that the role does not need: long field descriptions of `tw_update_state`, a file-by-file list in `CLAUDE.md`, and whatever the machine's Claude Code account brings into each window agc opens. Beside that, the adapter blocks ask for a role watermark in sessions that have no role, and the SessionStart hook prints a tier label that is `undefined` for one model name. This change shortens the first two, lets `launchOptions` name four Claude Code settings per kind of window, and corrects the watermark line and the model hint.

## User Stories
- As the owner of a fan-out, I want each request of a lane to carry only what its role uses, so that a run reads fewer tokens.
- As the owner of a workspace, I want to name settings per kind of window in the config, so that a window agc opens can leave out what my account brings.
- As a user of an adopting project, I want the watermark asked for only in a session that acts in an agc role, so that other sessions write none.

## Acceptance Criteria
Ticket: docs/tickets/E722.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17

Every scenario carries its own verification line.

| scenario | tests by | built by |
|---|---|---|
| S1 | T-E722-01 | T-E722-02 |
| S2 | T-E722-01 | T-E722-02 |
| S3 | T-E722-01 | T-E722-02 |
| S4 | command | T-E722-05 |
| S5 | command | T-E722-05 |
| S6 | T-E722-01 | T-E722-06 |
| S7 | T-E722-01 | T-E722-06 |
| S8 | command | T-E722-05 |
| S9 | T-E722-01 | T-E722-03, T-E722-04 |
| S10 | T-E722-01 | T-E722-03, T-E722-04 |
| S11 | T-E722-01 | T-E722-03, T-E722-04 |
| S12 | T-E722-01 | T-E722-03, T-E722-04 |
| S13 | T-E722-01 | T-E722-03, T-E722-04 |
| S14 | command | T-E722-07 |
| S15 | command | T-E722-07 |
| S16 | T-E722-01 | T-E722-06 |
| S17 | command | T-E722-07 |

## Ready patches
Both files are in `docs/discussions/2026-12-26-review-followups-run-2/`; the record's section *Ready patches* says how they were made and tried. Each is applied from the repository root with `patch --no-backup-if-mismatch -p1 < <file>`, once, with the first task of its role. No role applies both.

- `E722-tests.diff`: qa-engineer applies it in T-E722-01 and does not read the other file.
- `E722.diff`: sr-engineer applies it in T-E722-02 and does not change qa-engineer's tests. It leaves `dist/` out; `npm run build` writes it.

A text of a patch is changed only for a reason that the review can check. Each later task checks and commits its own files from the already patched tree.

## Expected red
With only the test patch applied nine tests fail: the eight new tests of S1, S3, S6, S7, S9, S11, S12 and S13, and the test of `test/e617-hook-install-root.test.mjs` that holds the adapter lines (S16). The tests of S2 and S10 pass before and after. qa-engineer lists the nine in `qa_reports/expected-red_e722-lighter-requests.txt`.

## Build and check order
- `npm run build` may change only the outputs of `tools/registry`, `tools/config` and `tools/lane-launch` under `dist/`. A difference in any other `dist/` file stops the ticket.
- After the build, `npm run agent-map` changes nothing.
- The `--cites` check of S15 and the command of S17 run after the commit.
- Code and tests carry no comments.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| adapter.claude.watermark | `- Watermark: required on every reply once you act in an agc role, in the format of Constitution §1's watermark table` … `With no agc role, write none.` | ticket E722, S8 verification line |
| adapter.other.watermark | `- Watermark: required once you act in an agc role. End every chat response with a role watermark in the format of Constitution §1's watermark table` … `With no agc role, write none.` | ticket E722, S8 verification line |
| hook.modelHint | `Recommended model for this role: <name>.` | ticket E722, S7 |
| launcher.settingsName | `launchOptions.<kind>.settings` | ticket E722, S12 and S14 |
| launcher.settingsKeyName | `launchOptions.<kind>.settings.<key>` | ticket E722, S11, S13 and S14 |
| launcher.settingsKeyWithoutText | `a key of launchOptions.<kind>.settings` | ticket E722, S11 and S14 |

The three launcher names fill the standard error line that agc already prints for an unusable `launchOptions` value; the line itself does not change. The new field descriptions of `tw_update_state` and the new prose of `docs/architecture.md` and `docs/config.md` are in `E722.diff` and are not copied here.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The description of any other tool, and any name, type, limit or check of `tw_update_state`.
- Any section of `CLAUDE.md` other than `## Layout` and the watermark line.
- The settings of a window that the human opens, a settings key beyond the four, and which of the four a workspace names, this repository's own `launchOptions` included.
- A scenario for the fallback parser of the hook, which cannot run (ticket Context, *The model hint*).
- Any file under `content/`.

## Dependencies / Prerequisites
None. No persisted artifact changes its schema version; `settings` is an optional field of an existing config key. No design source. No external reference is open. Visual Structural Assertions are omitted: there is no design file.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E722-01 | qa-engineer: apply the test patch and record the expected red (S1–S3, S6, S7, S9–S13, S16) | none | 4 | `test/e617-hook-install-root.test.mjs`, `test/e722-*.test.mjs` |
| T-E722-02 | sr-engineer: apply the source patch once; the field descriptions and their build outputs (S1–S3) | T-E722-01 | 5 | `tools/registry.ts`, `dist/tools/registry.*` |
| T-E722-03 | sr-engineer: the `settings` field of the config parser and its build outputs (S9–S13) | T-E722-02 | 5 | `tools/config.ts`, `dist/tools/config.*` |
| T-E722-04 | sr-engineer: the launcher's command and its build outputs (S9–S13) | T-E722-03 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E722-05 | sr-engineer: the architecture guide, `CLAUDE.md` and this repository's other two adapter blocks (S4, S5, S8) | T-E722-02 | 4 | `docs/architecture.md`, `CLAUDE.md`, `AGENTS.md`, `.antigravityrules` |
| T-E722-06 | sr-engineer: the three adapter templates and the hook (S6, S7, S16) | T-E722-02 | 4 | `templates/agent-adapters/claude.md`, `templates/agent-adapters/codex.md`, `templates/agent-adapters/antigravity.md`, `bin/agent-governance-context.mjs` |
| T-E722-07 | sr-engineer: last build commit, the config guide and the map citations, then delete the patch folder (S14, S15, S17) | T-E722-04, T-E722-05, T-E722-06 | 4 | `docs/config.md`, `docs/agent-map.md`, `docs/discussions/2026-12-26-review-followups-run-2/**` |
