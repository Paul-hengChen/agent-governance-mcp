# Tests — e562-agent-map-index (qa-engineer)

Ticket `docs/tickets/E562.md`, spec `specs/e562-agent-map-index.md`. Tasks T-E562-01, 08, 09, 10, 11.

Placement branch (Constitution §2 *Conditional test writing*): the dispatch brief's `Test-file placement` line
pre-authorized the new file `test/e562-agent-map-index.test.mjs` and edits to the existing files T-E562-08..11
name; acted on that branch.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e562-agent-map-index.test.mjs | S1: spec-workshop, ticket-reviewer and pm prompts carry one fenced index block listing the map's `## ` headings with their line ranges |
| S1 (boundary) | test/e562-agent-map-index.test.mjs | S1 — boundary: a map with no `## ` heading yields the path line only, and a heading holding a backtick run cannot close the fence |
| S2 | test/e562-agent-map-index.test.mjs | S2: without the key no prompt carries the block and tw_switch_role has no index field; the keyed prompt minus the block equals the unkeyed prompt |
| S3 | test/e562-agent-map-index.test.mjs | S3: with the key set, the sr-engineer, qa-engineer, code-reviewer and teamwork prompts carry no index block, and tw_switch_role adds the field for no other role |
| S4 | test/e562-agent-map-index.test.mjs | S4: pm and ticket-reviewer through tw_switch_role carry the index in `architecture_map_index`, the same block the prompt carries, and `sop` is byte-identical to the unkeyed result |
| S5 | test/e562-agent-map-index.test.mjs | S5: a refused architectureMap is a per-key rejection — key absent, getConfigError null, host still loads — and the prompts and tw_switch_role carry the refused notice naming the value |
| S5 | test/e562-agent-map-index.test.mjs | S5: a valid path loads as the configured string; a path naming no file or a directory yields the missing notice; every prompt still builds |
| S5 | test/e562-agent-map-index.test.mjs | S5: with the key absent, loadConfig returns no architectureMap property at all |
| S6 | test/e562-agent-map-index.test.mjs | S6: the spec-workshop, ticket-reviewer and pm SOPs each end their fixed line with the read-the-matching-section sentence, served once, naming no repository path |
| S7 | test/e562-agent-map-index.test.mjs | S7: spec-workshop step 3 ends with the every-reply sourcing sentence, served once, naming no repository path |
| S8 | test/e562-agent-map-index.test.mjs | S8: this repository's config sets architectureMap to docs/agent-map.md, loads clean, and the root pm prompt carries the live map's index |
| S8 (citations) | — | device-or-person: the judge / human compares each changed map citation before and after, and runs `npm run build && npm run check:agent-map` |
| S9 | — | command: `npm test` (the suite itself) |
| S10 | — | device-or-person: the human judges a fresh spec-workshop answer |

Every expected block is built through `renderDataBlock` from `dist/lib/render-boundary.js` with the spec's exact
heading / notice / label / body / `lang: "text"`, so the tests pin the shape without a hand-built fence.
Prompts are built from the `PROMPT_REGISTRY` entry (skillFile + description) through `buildPromptForRole`;
`tw_switch_role` runs through its `TOOL_REGISTRY` entry. Config through `loadConfig` / `getConfigError` only;
no resolver name is assumed (the spec leaves it to sr-engineer).

### Re-baselines (T-E562-08..11)

Measured on a scratch worktree of the cut with the four Copy / Strings sentences appended at their placement
(and a throwaway spec-conforming prototype, never committed, so the key-set full suite could be run). With the
prototype and the key set, the full suite ran 5334 tests, 0 fail, after these re-baselines.

| file | change |
|---|---|
| test/context-budget.test.mjs | skill-pm cap 5289 → 5330 (+41 ~tok), skill-spec-workshop cap 2352 → 2429 (+77 ~tok); `E562 re-baseline:` comment each, zero headroom, title figure = assertion |
| test/e428-tracker-mirror.test.mjs | spec-workshop base sha re-pinned (24dc0953… → 4ee05848…), comment kept on the same line so line 449 does not move |
| test/e462-stale-comments-wording.test.mjs | FROZEN_SW_SOP steps 2 and 3 carry the two appended sentences; `E562 re-pin` comment |
| test/e480-spec-workshop-sourcing.test.mjs | S2: step 2 now ends with sw.s2.run then sw.map-read |
| test/e481-ticket-reviewer.test.mjs | SOP_COPY "What you read" line carries tr.map-read |
| test/e497-raw-text-tests.test.mjs | S1: step 2 = head, sop.sw, tail, then sw.map-read |
| test/e559-premise-check.test.mjs | BASE_SOP "What you read" line carries tr.map-read |

Confirmed unchanged (green with the sentences and the key set; no edit needed): `test/e445-spec-workshop-questioning.test.mjs`,
`test/e423-spec-workshop.test.mjs`, `test/e499-batch-rebaseline.test.mjs` (line count unchanged by append-only placement),
`test/e426-ticket-scenarios-fixed.test.mjs`, `test/e413-pm-question-batch-inline.test.mjs` (fixed line indexes unchanged),
`test/render-structure.test.mjs` (the root pm prompt with the live map's index has no list marker),
`test/e269-budget-title-sync.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs` (moves on its own with the
context-budget caps). No further whole-output comparison of the three prompts built at the repository root
turned up in the key-set full run, so no extra qa task.

Must-stay-green lines untouched: `test/e423-spec-workshop.test.mjs:142`, `test/e178a-integrator-role.test.mjs:203`,
`test/e466-prompt.test.mjs:143`, `test/e428-tracker-mirror.test.mjs:449` (same line number, same text).

## Open Interface Details

- Section end line with a trailing newline: a file ending in `\n` has as many lines as `\n` characters (the
  empty string after the last `\n` is not a line), so "the file's last line" of a 12-line map is 12. Reason:
  matches `wc -l` and editor line numbers, which the map's `file:line` citations use.
- A map path naming a directory yields the missing notice (the spec's "not a regular file"); tested with `docs`.
- Refused set exercised: POSIX absolute, Windows drive (`C:\`, `C:/`, `c:map.md`), UNC, `~` and `~/`, `../`,
  `docs/../../`, `..\` (backslash), `.`, `docs/..`, empty string, number, null, boolean, array, object — the
  spec's rule (same as `isValidAddendumPath`) plus non-string values.
- The body's first line is the path as written in the config (`./docs/map.md` stays `./docs/map.md`).
- S3 extends to `tw_switch_role`: roles other than pm and ticket-reviewer (sr-engineer, qa-engineer,
  code-reviewer, coordinator, architect) get no `architecture_map_index` field, per the spec's "roles `pm` and
  `ticket-reviewer` only".
- Ticket `Verification:` lines were not rewritten to `test <path> — <title>`: `docs/**` is outside this hop's
  owned paths per the dispatch brief. The map above stands in for it.

## Red Reasons

- e562 S1, S1 boundary, S4, S5 (refused), S5 (valid/missing): `architectureMap` not parsed and no block / field
  rendered yet (T-E562-03..05).
- e562 S2: no keyed block yet, and the unkeyed prompts lack the new SOP sentences (T-E562-04, 06).
- e562 S6, S7: the four SOP sentences are not appended yet (T-E562-06).
- e562 S8: `.current/.config.json` does not set the key yet (T-E562-03) and no block is served (T-E562-04).
- e428 AC1, AC12; e462 AC6; e480 S2; e497 S1: re-pinned spec-workshop text includes sw.map-read /
  sw.cite-every-reply, not in `content/skill-spec-workshop.md` until T-E562-06.
- e481 S4; e559 S4: re-pinned ticket-reviewer text includes tr.map-read, not in the SOP until T-E562-06.
- e516 S5: requires the spec-workshop cap to equal the measured size; the cap is 2429, the content measures
  2352 until T-E562-06.

Already green before the build (behaviour exists, kept): e562 S3 and S5 (key absent) — no block and no field is
today's behaviour; both guard that the build adds nothing there. `test/context-budget.test.mjs` caps are upper
bounds, so they are green before and after.

CI runnability: all tests run headless under `npm test`; temp workspaces under the OS temp dir, removed in `after`.
