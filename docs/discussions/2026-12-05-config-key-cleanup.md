# Discussion record: config key cleanup (2026-12-05)

The topic: two keys in this repo's `.current/.config.json` are read by code but have no section in `docs/config.md`
(`host`, `driftBaselineIds`), and most of the ids in `driftBaselineIds` no longer name any task row.

## Facts checked before the first question

- `host` is read in `prompts/build.ts:478` (every role prompt) and `tools/role.ts:95` (`tw_switch_role`), both through
  `hostCapabilitiesFor`; `agc init` upserts it and never overwrites a non-empty value (`bin/agc-init.mjs:222-250`). `docs/config.md` has no `host` section (its `###` headings run from line 27 to line 353).
- `driftBaselineIds` is read in `tools/drift.ts:364-369`: ids listed there are left out of the vibe-coding drift check.
  `scripts/release.mjs:516-538` (step 7b) appends each release's `completed_tasks` ids and never removes any.
  The release-engineer SOP names the key as one of its writes (`content/skill-release-engineer.md:29`).
- Of the 950 ids, 159 match a task row id in `.current/_primary/tasks.md` (145 under `## Active`, 14 in older
  sections); 791 match no row. Counted with an exact match on the row id (a substring count over-counts: `D1-01`
  is inside `T-RELCD1-01`, `.current/_primary/tasks.md:108`). Rows were compacted out in E125c (comment at `.current/_primary/tasks.md:169`).
- `npm test` on main at `789c2d8f`: 5174 pass, 0 fail.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-05 | Q1 — keep only the `driftBaselineIds` ids that match a task row id in `.current/_primary/tasks.md` (159), drop the rest (791)? | Yes. | |
| R2 | 2026-12-05 | Q2 — a one-off cleanup only, with no change to how `scripts/release.mjs` step 7b writes the key? | Yes. | |
| R3 | 2026-12-05 | Q3 — let this ticket's builder edit `.current/.config.json` as a one-off exception, with no release-engineer SOP change? | Yes. | |
| R4 | 2026-12-05 | Q4 — add `host` and `driftBaselineIds` sections to `docs/config.md` after `prAutoMerge`, before the Conductor section, with a new test? | Yes. Reopened on 2026-12-05: `driftBaselineIds` is already documented in `docs/arming.md:35-48` (pointer at `docs/config.md:5`), and `test/e498-pr-auto-merge.test.mjs:259` requires the Conductor section to follow `prAutoMerge`. | |
| R5 | 2026-12-05 | Q5 — document only `host` in `docs/config.md`; leave `driftBaselineIds` to `docs/arming.md`? | Yes. | R4 |
| R6 | 2026-12-05 | Q6 — place the `host` section after the Conductor section's closing `---` (`docs/config.md:357`), before `## .current/const-*.md`? | Yes. | R4 |

## Ticket review

| date | mode | challenges | how closed |
|---|---|---|---|
| 2026-12-05 | full steps, round 1 | 0 blocking (reply `close`); 7 advisory notes | Fixed by spec-workshop: `host` also read at `prompts/build.ts:478`; three more `host` facts added to S4; the `tracker` word constraint, the "add no id" rule, the file format and the merge-conflict recovery added to the ticket's builder notes; compaction pointer corrected. Informational, no change: the 14 kept ids in archived sections also change no drift result (`tools/drift.ts:358-360`), which R1 already covers by keeping them. |

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E512 | — |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-05 | human | Approved ticket E512 and the wave table (wave 1: E512, no dependency); confirmed rulings R1–R3, R5, R6 as the human's own after accepting every recommendation unchanged | this session |
