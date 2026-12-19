# e610-post-split-wording

## Problem Statement
After the role splits (E601–E616), the Constitution, its rationale, the coordinator SOP and coordinator-lite still
name qa as the judge, cite agc's own files as if every adopter had them, call the design source "Figma" instead of
the design file, give a stale §1 final-reply example, list an incomplete pre-flight tool set, keep lite as a
Cut-Approval writer, give the `docs/*` namespace GitHub-only commands, never say that a ticket's design file counts as
fetched, and run the Feature-Scope Gate before the spec-workshop stop. The stack-pack fan-out manifest still reads
as open although its last wave was ruled out. E610 fixes the wording (12 changes) with one compose-golden
regeneration.

## User Stories
- As an adopter's agent, I want the served Constitution and coordinator text to name code-reviewer as the judge, agc's own files as agc's, and the design file as the baseline, so that I follow the post-split process instead of a stale one.
- As a coordinator, I want a design-source hit with no ticket `design` field to skip the Feature-Scope Gate, so that the spec-workshop stop comes first.
- As an integrator, I want `specs/fanout-e594-e596.md` closed, so that no one reopens wave 3 (E596).

## Acceptance Criteria
Ticket: docs/tickets/E610.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9 (the ticket file has no `## Added during build` scenarios at the cut).

### Edit sites (located by quoted text at the lane base `dfdec6fe`, after E604/E611/E612/E613/E615/E616)
Every edit stays on its line: no line is added or removed in any `content/**` file. Replacement texts are the
ticket's, verbatim.

| change | file | located by (current text) | edit |
|---|---|---|---|
| 1a | `content/const-04-design-surgical.md` (`:2`) | "(b) the QA gate still independently verifies every VSA row at PASS (§3.1 visual report schema gate); (c) §3 builder ≠ judge and §3.2 still hold (sr fixes, qa judges)." | ticket change 1 replacement |
| 1b | `content/constitution-rationale.md` (`:185`) | "QA still independently verifies" | "the judge (code-reviewer, through reviewer-visual) still independently verifies" |
| 2a | `content/const-05-core-standards.md` (`:14`) | "(`tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_add_task`, `tw_sync`)" | insert `tw_void_task` after `tw_rollback_task` |
| 2b | `const-05` (`:8`) | "- **Test strategy** (qa-engineer): unit for …" | drop " (qa-engineer)" |
| 2c | `const-05` (`:19`) | "(schema v7, c9-protocol-fields)" | "(handoff schema v7)" |
| 3a | `content/const-15-core-tail.md` (`:11`) | "(the agent-governance-mcp repo's own instance: `docs/dependency-advisories.md`)" | "(a tracked file the workspace keeps for this; this rule names no path for it)" |
| 3b | `const-15` (`:16`) | "in the role `docs/lane-protocol.md` assigns" | "in the role agc's `docs/lane-protocol.md` assigns" |
| 3c | `content/const-08-chain-31-mid.md` (`:1`) | line ends "Why these §3.1 gates exist: `content/constitution-rationale.md`." | "… exist: agc's `content/constitution-rationale.md`." |
| 3d | `const-08` (`:2`, `:5`) | "(`docs/config.md`)" (twice) | "(agc's `docs/config.md`)" |
| 4 | `const-15` (`:15`) | "One namespace sits beside it: … `git switch main`, … `gh pr create` and `gh pr merge --auto --merge`, when the owning SOP says; …" | the sentence quoted in ticket change 4; the integrator clause before it unchanged |
| 5 | `const-08` (`:1`) | "(lite, full non-subagent, `tw_switch_role` fallback)" | "(full non-subagent, `tw_switch_role` fallback)" |
| 6a | `content/const-02-design-mvp.md` (`:3`) | "the canonical design (Figma node or equivalent) is the scope baseline" | "the design file and its exported baseline images are the scope baseline" |
| 6b | `const-02` (`:4`) | "MUST be sourced via export (e.g., `download_figma_images`), not redrawn by hand; …" | body after the origin tag = ticket change 6 sentence |
| 6c | `constitution-rationale.md` (`:44`) | "to declare the **canonical design** (the Figma node or equivalent), not the prose, as" | "to declare the **design file and its exported baseline images**, not the prose, as" |
| 7 | `content/const-11-design-chain-32.md` (`:7`), `content/coord-05-core-visual-drift.md` (`:6`), `constitution-rationale.md` (`:145`) | "baseline paths, Figma node ids, route" | "baseline paths, `source node` ids, route" |
| 8a | `const-15` (`:46`) | line ending "architect surfaces leftover refs in `Deferred Resources`." | append the three sentences of ticket change 8 |
| 8b | `content/coord-03-core-fallback.md` (`:35`) | "PM resolves each ref (fetch / index / user-confirm-ignorable) and re-writes the ledger" | ticket change 8 replacement |
| 8c | `constitution-rationale.md` (`:259`) | "`Deferred Resources` so nothing falls through silently. This is also why §1's" | insert the ticket change 8 rationale sentence after "silently." on the same line |
| 9a | `content/coord-01-core-head.md` (`:39`) | "**Text-only — never open a design.**" | append the ticket change 9 sentence after it |
| 9b | `content/coord-07-core-sop.md` (`:6`) | "4. **Feature-Scope Gate** (incoming PRD/ticket only; text-only): judge single vs multi-feature." | ticket change 9 step-4 text, then the current text from "**Multi** →" |
| 10 | `content/skill-coordinator-lite.md` (`:35`) | "- **\"Fix the visual / make it match Figma\"** …" | the whole line = ticket change 10 text |
| 11 | `specs/fanout-e594-e596.md` (`:5`, `## 接手步驟`, `## Decisions`) | status line; `## 接手步驟` from its heading up to `## Decisions` | status line, closing-form section and one Decisions row per ticket change 11; `<日期>` = the edit date (YYYY-MM-DD). The closing-form section holds the heading and exactly the four sub-items with the ticket's bodies (the generator note line and the old 查證/待人類決定 bullets go); `### 已結案` keeps the two existing wave 1 and wave 2 lines verbatim, then the ticket's wave-3 line |
| 12 | `content/const-01-core-head.md` (`:26`) | "(e.g. `Done. Tasks in tasks.md.`)" | "(e.g. `Done. Spec in specs/<feature>.md, tasks in the lane ledger.`)" |

Kept, not edited: `const-05:9` (C5), the PR grant of `const-15` (C10), the rationale's history records (C13),
`gates/registry.ts:185`.

## Copy / Strings
Served prompt text the feature changes. Source (c): the ticket reference.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| const04.selfconverge.bc | "(b) the judge, code-reviewer through reviewer-visual, still independently verifies every VSA row at PASS (§3.1 visual report schema gate); (c) §3 builder ≠ judge and §3.2 still hold (sr-engineer fixes, code-reviewer judges)." | docs/tickets/E610.md change 1 |
| rationale.selfconverge | "the judge (code-reviewer, through reviewer-visual) still independently verifies" | E610 change 1 |
| const05.preflight.list | "(`tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_add_task`, `tw_sync`)" | E610 change 2 |
| const05.teststrategy | "- **Test strategy**: unit for pure logic, integration for I/O boundaries. Mock only external dependencies." | E610 change 2 |
| const05.escalation.schema | "(handoff schema v7)" | E610 change 2 |
| const15.depaudit.paren | "(a tracked file the workspace keeps for this; this rule names no path for it)" | E610 change 3 |
| const15.toolinternal | "in the role agc's `docs/lane-protocol.md` assigns" | E610 change 3 |
| const08.rationale.cite | "Why these §3.1 gates exist: agc's `content/constitution-rationale.md`." | E610 change 3 |
| const08.config.cite | "(agc's `docs/config.md`)" | E610 change 3 |
| const15.docs.namespace | "One namespace sits beside it: the coordinator, limited to `docs/*`, shares `git switch -c`, `git switch <target>`, `git branch -d` (its own merged branches only), and the commands that open a pull request and arm its auto-merge on the workspace's pull-request host (`agc pr-host`), when the owning SOP says; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list." | E610 change 4 |
| const08.cut.writer | "the PM itself in same-context dispatch (full non-subagent, `tw_switch_role` fallback)" | E610 change 5 |
| const02.baseline | "the design file and its exported baseline images are the scope baseline" | E610 change 6 |
| const02.assets | "design-sourced raster/vector assets (icons, logos, illustrations) MUST come from the files the design file's Asset manifest lists, exported to `design/<name>/assets/` when the ticket was cut, not redrawn by hand; hand-authored approximation of a design asset is a **fidelity defect**." | E610 change 6 |
| rationale.baseline | "to declare the **design file and its exported baseline images**, not the prose, as the scope baseline" | E610 change 6 |
| visual.context.ids | "baseline paths, `source node` ids, route" | E610 change 7 |
| const15.extref.design | "A design file named by the ticket's `design` field was fetched when the ticket was cut: PM does not fetch its source again and records `{ref: \"design/<name>.md\", state: \"fetched\"}`. A source the ticket or its design file describes by class is not an external reference. A ticket whose `design` field is `ignored` carries a source the human ruled ignorable: PM records it as `user-confirmed-ignorable`, its `ref` only the class description (for example `design source (ruled ignorable, <ticket id>)`)." | E610 change 8 |
| coord03.extrefs.row | "PM resolves each ref (fetch / index / user-confirm-ignorable; a design file named by the ticket's `design` field counts as fetched, Constitution §7) and re-writes the ledger" | E610 change 8 |
| rationale.extref.design | "The one reference PM does not fetch is a design file named by a ticket's `design` field: spec-workshop fetched its source, exported the baselines and wrote the file with the human ruling each value when the ticket was cut, so fetching the source again would let values nobody ruled on back into scope; a source described only by class names nothing to fetch, and `design: ignored` records the human's ruling that the source is ignorable." | E610 change 8 |
| coord01.fsg.skip | "A design-source hit with no ticket `design` field skips this gate: give *Design-source detection*'s stop reply instead." | E610 change 9 |
| coord07.step4 | "4. **Feature-Scope Gate** (incoming PRD/ticket only; text-only): a design-source hit (*Design-source detection*) with no ticket `design` field skips this step — give that section's stop reply and stop. Otherwise judge single vs multi-feature." | E610 change 9 |
| lite.visual.example | the full line quoted in ticket change 10 | E610 change 10 |
| manifest.e594.status | "**狀態：已結案 <日期>。第 1 波（E594）經 PR #386、第 2 波（E595）經 PR #387 進 `main`，其後由 E601 移除；第 3 波（E596）人類裁定不做（stack pack 移除，`docs/discussions/2026-12-16-stack-pack-portability.md` R4、R12），未建 lane。**" | E610 change 11 |
| const01.terse.example | "(e.g. `Done. Spec in specs/<feature>.md, tasks in the lane ledger.`)" | E610 change 12 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- C5, C10, C11–C13 (C11/C12 are E617); the `git worktree remove` / `git update-ref -d` namespace clean-up (R39).
- `content/skill-pm.md`, reviewer-visual and architect parts of W8f/R48 (E606, E607, E609).
- `gates/registry.ts:185` hint (R96); the multi-feature split (R9).
- The stack-pack manifest's Lanes table and earlier Decisions rows.

## Dependencies / Prerequisites
- E616 merged (lane base `dfdec6fe`); all edit sites verified present by quoted text at that base.
- No `design/<feature>.md` (mode = no-design): Visual Structural Assertions omitted; Scope Decision Gate not armed.
- Resource Audit: the ticket's only references are tracked repo files (`docs/discussions/2026-12-17-post-split-process-review.md`
  R1–R3, R5, R19, R38, R48, R50, R56, R75, R78, R83, R84, R86, R96; `docs/discussions/2026-12-16-stack-pack-portability.md`
  R4, R12), read at the cut; no URL, design source or external ticket system. `external_refs` empty.
- Shared generated files (manifest `specs/fanout-e601-e622.md`, wave 16): `test/fixtures/compose-golden/**` and
  `test/context-budget.test.mjs` are owned by this lane only. Golden regeneration is ONE run of
  `npm run build && node scripts/capture-constitution-golden.mjs` on the content as the ticket specifies it.
- Sequencing: qa-engineer (T-E610-01, T-E610-05..T-E610-11) applies the ticket's content text in a scratch copy (`agc trial` or
  an equivalent throw-away copy outside the worktree) to regenerate the goldens and measure the moved
  context-budget caps, writes those into the worktree, and lists every test red before the build in
  `qa_reports/expected-red_e610-post-split-wording.txt`. sr-engineer then edits only content and the manifest; if a
  regenerated golden or a measured cap does not match sr-engineer's build byte-for-byte, sr-engineer returns to
  qa-engineer instead of editing a test file.
- Cut amendment: amended 2026-12-19 (integrator cut review, task_size ≤ 5 files): T-E610-02 and T-E610-03 voided and replaced by T-E610-05..11 (qa) and T-E610-12..14 (sr); T-E610-04 now depends on T-E610-11. Golden regeneration is still ONE regeneration (R5): T-E610-05 runs it once and T-E610-06/07 copy their files from that same output.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E610-01 | qa-engineer: write S1–S8 as automated tests in a new `test/e610-post-split-wording.test.mjs`; red before the build | none | 1 | `test/e610-*.test.mjs` |
| T-E610-05 | qa-engineer: the single golden regeneration run on the ticket text applied in a scratch copy (output kept for T-E610-06/07); copy in the 4 build-lite goldens | T-E610-01 | 4 | `test/fixtures/compose-golden/build-lite-design.txt`, `test/fixtures/compose-golden/build-lite-design-fd.txt`, `test/fixtures/compose-golden/build-lite-nondesign.txt`, `test/fixtures/compose-golden/build-lite-nondesign-fd.txt` |
| T-E610-06 | qa-engineer: copy in the 4 build-full goldens from T-E610-05's run | T-E610-05 | 4 | `test/fixtures/compose-golden/build-full-design.txt`, `test/fixtures/compose-golden/build-full-design-fd.txt`, `test/fixtures/compose-golden/build-full-nondesign.txt`, `test/fixtures/compose-golden/build-full-nondesign-fd.txt` |
| T-E610-07 | qa-engineer: copy in the two hook goldens and both monolith goldens from T-E610-05's run | T-E610-06 | 4 | `test/fixtures/compose-golden/hook-lite.txt`, `test/fixtures/compose-golden/hook-full.txt`, `test/fixtures/compose-golden/constitution-monolith.txt`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt` |
| T-E610-08 | qa-engineer: re-pin the Design-baseline scope sentinel and move the zero-headroom caps by the amount measured in the scratch copy | T-E610-07 | 1 | `test/context-budget.test.mjs` |
| T-E610-09 | qa-engineer: re-pin e425 (CUT_LINE, External-refs row), e428 (coord-01 sha), e447 (C-C08K), e449 (§7 line), e178a (Tool-internal ops, namespace sentence) | T-E610-08 | 5 | `test/e425-stop-ticket-batch.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e447-served-text.test.mjs`, `test/e449-verify-before-asserting.test.mjs`, `test/e178a-integrator-role.test.mjs` |
| T-E610-10 | qa-engineer: re-pin the namespace-sentence pins of e297, e492, e516 as needed; feature-scope-gate only if its cap moves | T-E610-09 | 4 | `test/e297-main-protected-sop.test.mjs`, `test/e492-stage6-any-host.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/feature-scope-gate.test.mjs` |
| T-E610-11 | qa-engineer: re-pin the E604/E611/E612/E613/E615 pins of edited lines; write `qa_reports/expected-red_e610-post-split-wording.txt` (every test red before the build) | T-E610-10 | 5 | `test/e604-*.test.mjs`, `test/e611-*.test.mjs`, `test/e612-*.test.mjs`, `test/e613-*.test.mjs`, `test/e615-*.test.mjs` |
| T-E610-12 | sr-engineer: changes 1a, 2a–2c, 3c, 3d, 5, 6a, 6b, 12 (no line added or removed) | T-E610-11 | 5 | `content/const-01-core-head.md`, `content/const-02-design-mvp.md`, `content/const-04-design-surgical.md`, `content/const-05-core-standards.md`, `content/const-08-chain-31-mid.md` |
| T-E610-13 | sr-engineer: changes 1b, 3a, 3b, 4, 6c, 7 (const-11 and rationale), 8a, 8c (no line added or removed) | T-E610-12 | 3 | `content/const-11-design-chain-32.md`, `content/const-15-core-tail.md`, `content/constitution-rationale.md` |
| T-E610-14 | sr-engineer: changes 7 (coord-05), 8b, 9a, 9b, 10 (no line added or removed); `npm run build`; full suite green with no test edit | T-E610-13 | 5 | `content/coord-01-core-head.md`, `content/coord-03-core-fallback.md`, `content/coord-05-core-visual-drift.md`, `content/coord-07-core-sop.md`, `content/skill-coordinator-lite.md` |
| T-E610-04 | sr-engineer: close `specs/fanout-e594-e596.md` per ticket change 11 (status line, closing-form 接手步驟 section, one Decisions row); S8 command exits 0 | T-E610-11 | 1 | `specs/fanout-e594-e596.md` |
