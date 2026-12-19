# e620-integrator-post-split

## Problem Statement
After the role splits, tickets reach the integrator already cut by spec-workshop, yet `content/skill-integrator.md`
still carries Stage 0 (a PM-dispatched ticket cut) and its PM dispatch, bookkeeping steps that name a queue file, a
milestone and a plan document no step writes, merge-review and regeneration dispatches that name no row of the
code-reviewer / qa-engineer `## Integrator dispatch` sections, no step to write or present the manifest's
`## Dispatch pins`, no step for a lane or wave the human abandons, a teardown grant wider than the tool needs, and
several sentences that still have PM cutting tickets. `docs/lane-protocol.md` still names "review / QA" findings and
a release flow agc no longer governs. E620 fixes these 15 text changes, regenerates the agent map's citations and
adds a CHANGELOG entry.

## User Stories
- As an integrator, I want an SOP with no Stage 0 and no queue / milestone / plan-document bookkeeping, so that I follow the post-split process and do not look for files no step writes.
- As an integrator, I want the merge review and regeneration dispatches to name their `## Integrator dispatch` rows, so that the reviewer and qa-engineer briefs match their own SOPs.
- As a human approving a fan-out, I want the manifest's `## Dispatch pins` written at Stage 1 and shown at Stage 2, so that one approval covers the lanes and their pins.
- As an integrator, I want a step for an abandoned lane or wave, so that it is torn down with `agc feature finish --abandoned` and the manifest status stays correct.
- As a lane agent, I want the lane protocol to name code-reviewer's findings and no release step, so that I report what my chain actually produces.

## Acceptance Criteria
Ticket: docs/tickets/E620.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9 (the ticket file has no `## Added during build` scenarios at the cut).

### Edit sites (located by quoted text at the lane base `0ba074c2`)
Replacement texts are the ticket's, verbatim; each "located by" text was verified present exactly once at the cut.

| change | file | located by (current text) | edit |
|---|---|---|---|
| 1 | `content/skill-integrator.md` | "`\| 0. Ticket cut (optional) \|`", "`\| Stage 0 only: dispatch PM`", "`\| 0 (optional) \| PM, dispatched`", "`## Stage 0 — Ticket cut`" … up to `## Stage 1 — Fan-out planning`; "(stages 0–3)" | delete the three rows and the section; "(stages 1–3)" |
| 2 | same | "or the Stage 0 cut file)." (Stage 1 input line) | ticket change 2 line |
| 3 | same | "(`docs/config.md`)"; "Message format, lane-side rules and the report format: `docs/lane-protocol.md` §5 and §6"; "(`docs/lane-protocol.md` §7)" | prefix `agc's` / `agc's generic` per ticket change 3 |
| 4 | same | "show it with the manifest at Stage 2."; "When Stage 0 ran, present the cut file with the manifest; one approval covers both." | insert the pins sentence; replace the Stage 2 sentence in place |
| 5 | same | 5b step 5 first sub-bullet | ticket change 5 text |
| 6 | same | 5b step 7 | ticket change 6 text |
| 7 | same | "; a reviewer's or QA's `recommended` / `optional` items" … end of 5c step 1 | ticket change 7 text |
| 8 | same | 5c step 3 | ticket change 8 text |
| 9 | same | "**Plan document**" (5c step 5); "(the 5c-5 close box, in the bookkeeping commit)" | delete step 5; "(in the bookkeeping commit)" |
| 10 | same | "Newly allocated ids → queue them (5c-1)."; "(queue entries, backlog rows and done-marks, the plan document)" | ticket change 10 texts |
| 11 | same | "**Findings finish did not number**" sub-bullet of Stage 6 step 1 | add the **A lane or wave the human abandons** sub-bullet after it, before **Close the manifest** |
| 12 | same | `## Git operations`: "`worktree remove` (never `--force`) … never to get past a refusal" | "`branch -d integ/<feature>` (6-6; never `-D`)" |
| 13 | same | "post-milestone queue placement of a new ticket"; "whether a new ticket enters the current milestone" | ticket change 13 rows |
| 14 | same | "Allocate and queue new tickets"; "finish and queue commits"; "goes back to PM or to the human"; "PM cuts tickets so"; "send the cut back to PM"; "PM decides what the tickets are" | ticket change 14 texts |
| 15 | `docs/lane-protocol.md` (`:48`, `:55`, `:74`, `:164`) | "在發版流程刪除證據之前"; "不要發版、"; "review / QA 的 `recommended`" (twice) | ticket change 15 texts |
| map | `docs/agent-map.md` | citations of `content/skill-integrator.md` (map lines 116–215) | re-cite to the moved lines; `npm run agent-map`; `npm run check:agent-map` exits 0 |
| log | `CHANGELOG.md` `[Unreleased]` | — | the four points of the ticket's CHANGELOG paragraph |

Constitution §6 (`content/const-15-core-tail.md`) is not edited (S6).

## Copy / Strings
Served prompt text the feature introduces or changes. Source (c): the ticket reference.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| int.invocation | "`fan-out <feature or wave>` (stages 1–3)" | docs/tickets/E620.md change 1 |
| int.stage1.input | "Input: the cut tickets — backlog rows, ticket files and the approved wave table, or a spec." | E620 change 2 |
| int.agc.docs | "(agc's `docs/config.md`)"; "agc's generic `docs/lane-protocol.md` §5 and §6"; "(agc's generic `docs/lane-protocol.md` §7)" | E620 change 3 |
| int.pins.stage1 | the "Write the manifest's `## Dispatch pins` section: …" sentence quoted in ticket change 4 | E620 change 4 |
| int.pins.stage2 | "Show the manifest's `## Dispatch pins` section with the tables; one approval covers the lanes and their pins." | E620 change 4 |
| int.5b5 | the 5b step 5 first sub-bullet quoted in ticket change 5 | E620 change 5 |
| int.5b7 | the 5b step 7 text quoted in ticket change 6 | E620 change 6 |
| int.5c1.tail | "; code-reviewer's `recommended` / `optional` findings are listed in the wave report, not filed. Give each new row, of both kinds, its priority and depends-on; when a remaining wave depends on it, say so in the final report (Stage 6 step 7)." | E620 change 7 |
| int.5c3 | the 5c step 3 text quoted in ticket change 8 | E620 change 8 |
| int.close.manifest | "(in the bookkeeping commit)" | E620 change 9 |
| int.6.ids | "Newly allocated ids → list them in the final report (step 7)."; "(backlog rows and done-marks)" | E620 change 10 |
| int.6.abandon | the **A lane or wave the human abandons** sub-bullet quoted in ticket change 11 | E620 change 11 |
| int.git.teardown | "`branch -d integ/<feature>` (6-6; never `-D`)" | E620 change 12 |
| int.rights | "\| a new backlog row's priority and depends-on \| policy rulings \|"; "\| folding a finding into an existing row \| whether a new ticket enters a wave of this manifest \|" | E620 change 13 |
| int.pm.wording | "Allocate new tickets"; "(the finish commits are commits like any other;"; "goes back to the human, who reopens spec-workshop"; "spec-workshop cuts tickets so they can run in parallel"; "send the cut back to the human"; "spec-workshop and the human decide what the tickets are" | E620 change 14 |
| lp.texts | "在證據被刪除之前"; "- 不要 push、不要 merge、不要刪 worktree —— 那些是整合者的事。"; "code-reviewer 的 `recommended` / `optional` 意見只在最終回報列一次"; "- code-reviewer 的 `recommended` / `optional` 意見：<列出，不開票>" | E620 change 15 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The Constitution §6 grant clean-up and the hard-coded `Monitor` / `TaskStop` / iTerm2 (deferred, R39, R42).
- Closing `specs/fanout-e594-e596.md` (E610).
- The cross-repo hand-off format's new home in spec-workshop (E622); I11 (the integrator's PR grant, kept by R2).
- Placement pins the ticket lists as "checked and kept" (`test/e491-*`, `test/e568-*`, `test/e557-*`, `test/e226-*`, `test/e492-*`, `test/e438-*`, and the kept lines of e178a, e285, e292, e329, e443a, e482, e486): no task edits them; if one turns red after the build it is a finding for the integrator, not an edit outside the allowed paths.

## Dependencies / Prerequisites
- E616 merged (lane base `0ba074c2`, wave 17 of `specs/fanout-e601-e622.md`); E605/E606 already put `## Integrator dispatch` with the `Integrator regeneration` row in `content/skill-qa-engineer.md:56-62` and the `Integrator merge review` row in `content/skill-code-reviewer.md:88-94`; every edit site above verified present by quoted text at that base.
- No `design/<feature>.md` (mode = no-design): Visual Structural Assertions omitted; Scope Decision Gate not armed.
- Resource Audit: the ticket's only references are tracked repo files (`docs/discussions/2026-12-17-post-split-process-review.md` R2, R36–R40, R42, R95, R98) read at the cut; no URL, design source or external ticket system. `external_refs` empty.
- Shared generated file (manifest wave 17): `docs/agent-map.md` is owned by this lane only (e617 owns `test/context-budget.test.mjs` and the hook goldens; this lane touches neither). No compose golden holds integrator SOP text.
- Sequencing: qa-engineer writes the new S1–S7 test and all re-pins first, deletes `test/e288-integrator-stage0.test.mjs`, and lists every test red before the build in `qa_reports/expected-red_e620-integrator-post-split.txt`. sr-engineer then edits only `content/skill-integrator.md`, `docs/lane-protocol.md`, `docs/agent-map.md` and `CHANGELOG.md`; a test that stays red after the build returns to qa-engineer, never a test edit by sr-engineer.
- S8 and S9 are command verifications (no new test): S8 is T-E620-06's proof, S9 is the full suite at T-E620-06 and at review.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E620-01 | qa-engineer: write S1–S7 as automated tests in a new `test/e620-integrator-post-split.test.mjs` (S3 composes the integrator prompt and reads the code-reviewer and qa-engineer cores); red before the build | none | 1 | `test/e620-*.test.mjs` |
| T-E620-02 | qa-engineer: Stage 0 pins — delete `test/e288-integrator-stage0.test.mjs`; drop AC-E328-1/2 Stage 0 pins and re-pin the 5c-5 head (change 9) in e329; drop the three Stage 0 PM rows in e410; re-pin `STAGE2_PREFIX` to change 4's Stage 2 sentence in e423 and e443a | T-E620-01 | 5 | `test/e288-integrator-stage0.test.mjs`, `test/e329-integrator-sop-followups.test.mjs`, `test/e410-task-alias-content-tail.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e443a-integrator-sop.test.mjs` |
| T-E620-03 | qa-engineer: re-pin e285 ("(stages 1–3)", change 10), e486 (change 9), e178a (changes 3 and 13), e292 (change 3), e286 (change 13) | T-E620-02 | 5 | `test/e285-integrator-session-handoff.test.mjs`, `test/e486-insertion-lane.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e292-integrator-sop.test.mjs`, `test/e286-integrator-trust-and-git.test.mjs` |
| T-E620-04 | qa-engineer: re-pin e447 (change 3), e416 (change 7), e549 with S3a (change 8), e482 `STEP4_RULES` and e499 `INT_STEP4` (change 14); write `qa_reports/expected-red_e620-integrator-post-split.txt` | T-E620-03 | 5 | `test/e447-served-text.test.mjs`, `test/e416-filing-bar.test.mjs`, `test/e549-cite-prs-remove-reports.test.mjs`, `test/e482-integrator-test-impact.test.mjs`, `test/e499-batch-rebaseline.test.mjs` |
| T-E620-05 | sr-engineer: ticket changes 1–14 in the integrator SOP, every site located by quoted text | T-E620-04 | 1 | `content/skill-integrator.md` |
| T-E620-06 | sr-engineer: change 15 in the lane protocol (S8 command exits 0); CHANGELOG `[Unreleased]` entry; re-cite the map's integrator citations, `npm run agent-map`, `npm run check:agent-map` exit 0; `npm run build`; full suite green with no test edit (S9) | T-E620-05 | 3 | `docs/lane-protocol.md`, `CHANGELOG.md`, `docs/agent-map.md` |
