# e566-e567-release-spec

## Problem Statement
A release gate runs as an ordinary feature whose spec is `specs/<active_feature>.md` (for example
`specs/release-cd-v5.1.0.md`), committed in the release gate's pull request and never read after the release,
so release specs pile up under `specs/`. The release script's `prepare` phase already removes the root report
files in Step 7a, and those removals land in the release commit. Rulings R15 and R22
(`docs/discussions/2026-12-11-delete-specs-at-finish.md`) add the release's own tracked spec to that removal,
named from the handoff's `active_feature`, while step 8a-3 keeps working and an untracked spec is handled as
today.

## User Stories
- As a maintainer releasing agc, I want the release commit to delete the release gate's own spec, so that
  `specs/` does not keep a file nobody reads after the release.
- As a release operator, I want the dry run to list that removal with the report removals, so that I see the
  whole change before a real run.
- As a reader of the release runbook, I want the SOP and `docs/release-cd.md` to name the removal, so that the
  documented Step 7a matches what the script does.

## Acceptance Criteria
Ticket: docs/tickets/E567.md

Scenarios: S1, S2, S3, S4, S5, S6; `## Added during build`: S7, S8, S9 (qa-engineer, sr return 1), S10 (planner, after
code-reviewer round 1), S11, S12, S13 (planner, human ruling of 2026-12-12, fan-out manifest Decisions row 13).

S1–S5 and the `content/skill-release-engineer.md` half of S6 are covered by the new
`test/e567-release-spec-removal.test.mjs` (file name fixed at the cut; qa-engineer names the tests). S6 is a
command scenario (human ruling, fan-out manifest Decisions row 8), run verbatim by code-reviewer: it runs that
test file and then a `node -e` check that `docs/release-cd.md` line 10 is the `prepare` row and names the root
report files and the release's `own spec`. The test file never reads `docs/release-cd.md` or any other tracked
`.md` outside `content/`, `templates/`, `test/fixtures/` (`scripts/check-doc-reads.mjs`).

Behaviour fixed by the ticket Context (for sr-engineer; scenarios are the contract):
- Step 7a (`step7a`, `scripts/release.mjs:405-432`) also removes `specs/<active_feature>.md` when it is
  tracked, with `active_feature` taken from `ctx.state` (loaded by `preInputs`, `:304-316`, already checked by
  `safeSegment`), never built from the version. Its removal is staged in 7a with the reports (literal pathspec)
  and joins `ctx.removedReports` (`:431`), so step 8a-1 treats it as already staged (`:620-625`) and dry run
  reports it like the reports. When the file exists on disk but is untracked, 7a leaves it alone and
  `planNamedPaths` (`:594-598`) adds it to the release commit as today (R22).
- Step 8a-3 (`step8aSpecs`, `:789-799`): a spec in 7a's removal set counts as present for `specExists`
  (`:795`), so a removed release spec never yields `SPEC_UNCLASSIFIABLE` (exit 33).
- `step7a`'s source keeps the `test/release-staging.test.mjs:1164-1306` constraints: no `"ls-tree"`, `HEAD~1`,
  `"show"`, `process.env`, shell or derived codes; 7a stays before 7b and 8a-stage.

Behaviour added after code-reviewer round 1 and the human ruling of 2026-12-12 (S10–S13; scenarios are the contract):
- S10 — a re-run after a stop that follows Step 7a: the first run's staged removal hides the spec from
  `git ls-files` and from disk. `step7a` also reads
  `git diff --cached --name-only -z --diff-filter=D -- :(literal)specs/<active_feature>.md`; a hit is Step 7a's own
  earlier removal and counts as removed by this run (`ctx.removedSpec` and `ctx.removedReports`), with no second
  `git add --update` for it (a removal staged twice fails on newer git). Still no `ls-tree`, `HEAD~1`, `show`,
  `process.env` or shell in `step7a`; the `headIsReleaseCommit` skip (S7) is unchanged.
- S11 — when step 8a-3 stops `SPEC_REQUIRE` and the spec it names is `ctx.removedSpec`, the stop detail is the
  `release.specRequire.removedSpec` string below in place of the stage-and-re-run text; every other
  `SPEC_REQUIRE` stop keeps the current text. `classifySpecCheck` and its exported text stay byte-identical
  (pinned by `test/release-staging.test.mjs`); the swap happens in `step8aSpecs`. S8's stop itself is unchanged:
  7a's removal counts as present, never as in the range.
- S12 — no new code path beyond S10/S11: a committed edit puts the spec in `<prev-tag>..HEAD`, so 8a-3 passes and
  Step 7a removes the spec in the release commit as in S1.
- S13 — re-baseline of one expected string in `test/e394-release-script.test.mjs` to the S11 text for
  `specs/feat.md`; nothing else in that test changes.

Verified at the cut (pm, 2026-12-12), with the three Copy / Strings edits below applied to scratch copies of
`content/skill-release-engineer.md` and `docs/release-cd.md` and reverted afterwards:
- Every test file that names the release-engineer SOP, `docs/release-cd.md`, the served prompts or the compose
  pipeline (175 files, including `test/e394-release-sop.test.mjs`, `test/e166-template-defers-staging.test.mjs`,
  `test/render-structure.test.mjs`): 2727 tests, 2725 pass, 0 fail, 2 skipped.
- `npm run check:agent-map` exit 0 and `scripts/check-md-tables.mjs` exit 0 (line positions unchanged:
  `docs/agent-map.md:203` still cites `docs/release-cd.md:10`).
- The S6 `node -e` half exits 1 on the current tree and 0 with the edit.
- No compose golden or `test/context-budget.test.mjs` cap contains these lines; `scripts/` and `content/` are
  not compiled, so no `dist/` change. The new text cites no repo-only path (`specs/<active_feature>.md` is the
  generic spec path).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.artifacts.removal | `removal of every file directly under \`qa_reports/\` and \`review_reports/\` (subfolders untouched) and of the release's own spec \`specs/<active_feature>.md\` when tracked;` (replaces `removal of every file directly under \`qa_reports/\` and \`review_reports/\` (subfolders untouched);` on `content/skill-release-engineer.md:29`, same line) | authored-here — meaning fixed by docs/tickets/E567.md Context and S5/S6 (R15, R22) |
| sop.step12.prepare | `12. Prepare (removal of the root report files and the release's own spec, drift baseline,` (replaces `12. Prepare (removal of the root report files, drift baseline,` at the start of `content/skill-release-engineer.md:48`; rest of the line unchanged) | authored-here — docs/tickets/E567.md Context; keeps the `12. Prepare (` prefix pinned by test/e166-template-defers-staging.test.mjs and test/render-structure.test.mjs |
| release.specRequire.removedSpec | `Release commit incomplete: ${spec} is absent from the release range <prev-tag>..HEAD. Step 7a removes this spec, so staging an edit to it is not enough: commit a change to ${spec} on the release branch, then re-run.` (`${spec}` = `specs/<active_feature>.md`; the stop detail of `SPEC_REQUIRE` only when the named spec is the one Step 7a removed; the first sentence is the existing `specRequireText` sentence unchanged) | authored-here — wording of the human ruling (a), fan-out manifest Decisions row 13 ("commit 一次 `specs/<active_feature>.md` 的修改……再重跑，只 stage 仍不夠"); no `amend` (pinned by test/e394-release-script.test.mjs) |
| runbook.prepare.row | `\| \`prepare\` \| 12 \| removes the root report files and the release's own spec, runs the bookkeeping checks, commits, pushes and opens the release pull request \|` (the whole of `docs/release-cd.md:10`) | authored-here — docs/tickets/E567.md S6; the S6 command checks `root report files` and `own spec` on line 10 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Earlier release specs (separate cleanup, R4); projects without the release script.
- The handoff's `prd_path`, which keeps naming the removed file until the next write.
- `docs/agent-map.md` (E569); `npm run check:agent-map` must stay exit 0.
- `test/e166-template-defers-staging.test.mjs`, `test/render-structure.test.mjs`, `test/e538-no-doc-reads.test.mjs`,
  `scripts/check-doc-reads.mjs`, `test/context-budget.test.mjs` (forbidden; must stay unchanged and green).

## Dependencies / Prerequisites
E567 depends on no other ticket (E566 and E568 are done in this lane). Human ruling (fan-out manifest
`specs/fanout-delete-specs-at-finish.md`, Decisions row 8, 2026-12-12) split S6; recorded in the ticket's
`## Decisions made during the work` and applied to S6's `Verification:` line only. Test ownership
(Constitution §2): qa-engineer writes `test/e567-release-spec-removal.test.mjs` first and lists its reds in
`qa_reports/expected-red_e566-e567-release-spec.txt`; it may adjust `test/e548-release-removes-reports.test.mjs`,
`test/e394-release-script.test.mjs`, `test/release-staging.test.mjs`, `test/e394-release-sop.test.mjs`,
`test/e405-release-runner.test.mjs`, `test/e463-release-gh-checks.test.mjs` only if one turns red because of
this change (none is known to). sr-engineer never writes under `test/`. Task size: at most 3 files per task.
Scenario to task: S1 → T-E567-01, T-E567-02; S2 → T-E567-01, T-E567-02; S3 → T-E567-01, T-E567-02;
S4 → T-E567-01, T-E567-02; S5 → T-E567-01, T-E567-02; S6 → T-E567-01, T-E567-03; S7, S8, S9 → T-E567-01,
T-E567-02 (sr return 1); S10, S11, S12, S13 → T-E567-04, T-E567-05.
No design file (mode = no-design). Resource Audit: the ticket names only repo paths, commit `27914d2f` and the
discussion record; zero external references. Human rulings: S6 split (Decisions row 8); the SPEC_REQUIRE remedy
for the release's own spec, option (a) (Decisions row 13, 2026-12-12); S7's 8a-3 skip on a re-run was not ruled
and stays as built. No open question for the human. T-E567-01..03 stay as cut: their commits (bd661248,
bc8da202, befb7705, babe2e93, 70d69981) implement S1–S9 per code-reviewer round 1; the round-1 findings are
S10 and the S8 remedy, cut as T-E567-04/05. After that PASS, lane CI on a newer git (the integrator's return of
2026-12-12) failed S10, S11 and S12 on re-run: Step 7a's earlier removal of the root reports was already staged,
step 8a-1 did not count it, and `git add --update -- qa_reports/` matched no tracked file. Implementation-only
defect, cut as T-E567-06; the tests and their expected values stay as written.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E567-01 | qa-engineer (S1–S5, S6 SOP half): add `test/e567-release-spec-removal.test.mjs` — release fixtures (as in `test/e548-release-removes-reports.test.mjs`) for S1 (tracked `specs/release-cd-v1.2.4.md` deleted in the release commit with a `qa_reports/` report), S2 (8a-3 passes, no `SPEC_UNCLASSIFIABLE`), S3 (`active_feature` `release-cd-v1.2.4-r2` at version 1.2.4), S4 (dry-run plan lists the spec removal, nothing changed), S5 (untracked spec: 7a removes reports only, the commit adds the spec, 8a-3 passes), and S6's SOP half (`content/skill-release-engineer.md` Step 7a removal line and step 12 name the release's own spec; step 12 keeps the `12. Prepare (` prefix); never read `docs/release-cd.md`; list the reds in `qa_reports/expected-red_e566-e567-release-spec.txt` | none | 1 | `test/e567-release-spec-removal.test.mjs` | — |
| T-E567-02 | sr-engineer (S1–S5): in `scripts/release.mjs` step 7a also remove and stage the tracked `specs/<active_feature>.md` and add it to `ctx.removedReports`; step 8a-3 counts a spec in that set as present; untracked spec unchanged; keep the `test/release-staging.test.mjs` source constraints on `step7a`; T-E567-01 reds for S1–S5 turn green, existing release tests stay green | T-E567-01 | 1 | `scripts/release.mjs` | — |
| T-E567-03 | sr-engineer (S6): apply the three Copy / Strings edits in place — `content/skill-release-engineer.md:29` and `:48`, `docs/release-cd.md:10` — no line added or removed; the S6 command, `npm run check:agent-map` and `test/e394-release-sop.test.mjs` stay green | T-E567-01 | 2 | `content/skill-release-engineer.md`, `docs/release-cd.md` | — |
| T-E567-04 | qa-engineer (S10–S13): in `test/e567-release-spec-removal.test.mjs` add S10 (S1 fixture; first `prepare` stops after 7a, e.g. `BOOKKEEPING_CHECK` exit 23; fix the cause; re-run exits 0 and the release commit deletes the spec with the report, no `SPEC_UNCLASSIFIABLE`), S11 (S8 fixture; first run and a plain re-run each stop 32 with the `release.specRequire.removedSpec` text, no commit, no `amend`), S12 (S11 first run, then restore the spec from HEAD, edit, commit on the release branch; re-run exits 0, release commit deletes the spec with the report); S13 re-baseline of the one expected string in `test/e394-release-script.test.mjs` (AC-S6 REQUIRE remedy test) to the S11 text for `specs/feat.md`; list the reds in `qa_reports/expected-red_e566-e567-release-spec.txt` | none | 2 | `test/e567-release-spec-removal.test.mjs`, `test/e394-release-script.test.mjs` | — |
| T-E567-05 | sr-engineer (S10, S11): in `scripts/release.mjs` `step7a` counts its own earlier staged removal of the spec (`git diff --cached --name-only -z --diff-filter=D -- :(literal)<spec>`) as removed by this run, with no second `git add --update`; `step8aSpecs` swaps in the `release.specRequire.removedSpec` text when the `SPEC_REQUIRE` stop names `ctx.removedSpec`; `classifySpecCheck` unchanged; keep the `test/release-staging.test.mjs` source constraints on `step7a`; T-E567-04 reds turn green, S1–S9 and existing release tests stay green | T-E567-04 | 1 | `scripts/release.mjs` | — |
| T-E567-06 | sr-engineer (S10, S11, S12 on newer git): in `scripts/release.mjs` `step7a` counts its own earlier staged removals of root report files (`git diff --cached --name-only -z --diff-filter=D` over `qa_reports/` and `review_reports/`, root files only) in `ctx.removedReports`, as it does for the spec, so step 8a-1 never passes `git add --update` a pathspec that matches no tracked file; no test or expected value changes; keep the `test/release-staging.test.mjs` source constraints on `step7a`; S1–S13 and existing release tests stay green | T-E567-05 | 1 | `scripts/release.mjs` | — |
