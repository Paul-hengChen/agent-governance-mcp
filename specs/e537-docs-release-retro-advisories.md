# e537-docs-release-retro-advisories

## Problem Statement
Three living documents describe an older tool. `docs/release-cd.md` tells the first automated release in the future
tense, `docs/gate-retro-procedure.md` counts a qa rework family that no longer exists, misses the `tool-boundary`
gate producer and has the coordinator run the retro, and `docs/dependency-advisories.md` cites old line numbers, an
old handoff path and an old SDK version inside round-by-round history. `.github/workflows/release.yml:4` still says the
run starts from "the qa PASS write". `docs/migration-v5.md` guides 4.x users who do not exist, and the server's
rejection texts point at it. The human ruled (R6, R16, R18, R24–R27 of
`docs/discussions/2026-12-07-install-pins-e521.md`) that these documents describe the current tool only, the
migration guide is deleted and the hint sentence that names it is removed.

## User Stories
- As a maintainer cutting a release, I want `docs/release-cd.md` and the workflow comment to state the current facts, so that I follow the code-reviewer PASS gate and not a retired one.
- As the release engineer running the gate retro, I want `docs/gate-retro-procedure.md` to name me, the two rework families and all three gate producers, so that the retro counts the right things.
- As a maintainer disposing of an advisory, I want `docs/dependency-advisories.md` to give each advisory's current decision and re-review trigger with correct references, so that I can act without reading history.
- As an agent whose write is rejected, I want the rejection hint to name only the current chain, so that I am not sent to a deleted guide.

## Acceptance Criteria
Ticket: docs/tickets/E537.md

Scenarios: S1, S2, S3, S4.

S1 is proved by the behaviour tests qa-engineer updates (T-E537-01); S2 and S3 by the ticket's verification commands
run verbatim from the lane root; S4 is device-or-person (the human reads the three documents on the pull request) and
has no build task: after code-reviewer PASS the lane stops at `stopped — awaiting manual verification` (R18).

### Known errors re-checked on this branch (base `d79f7275`, after wave 2)
The ticket's list was taken at `fd387d58`. Current line refs:

| ticket claim | current location | status |
|---|---|---|
| `docs/release-cd.md:38` future tense ("the release that ships this workflow (v4.19.0)") | `docs/release-cd.md:38` | present |
| `release.yml:4` "the qa PASS write" | `.github/workflows/release.yml:4` | present |
| release gates on code-reviewer PASS (`scripts/release.mjs:307`) | `scripts/release.mjs:307` (`RELEASE_JUDGE = "code-reviewer"`), used at `:312-313`, `:1256-1270` | confirmed |
| retro: qa/review/visual families at `:95`, `:119-120`, `:124` | `docs/gate-retro-procedure.md:95` ("qa/review/visual rework rounds"), `:119` ("only a QA FAIL, …"), `:124` ("all three families") | present |
| two families (`tools/metrics.ts:11-12,19-24`; `tools/gate-stats.ts:103-105`) | `tools/metrics.ts:11-15,20-23`; `tools/gate-stats.ts:103-104` | confirmed |
| retro omits `tool-boundary` at `:86-87` | `docs/gate-retro-procedure.md:86-87`; producer at `gates/registry.ts:49` | present |
| retro run by coordinator at `:131-134` | `docs/gate-retro-procedure.md:130-134` (`:133` "the coordinator may run the retro"); SOP: `content/skill-release-engineer.md:52` | present |
| next-retro dates at old versions `:137-145` | `docs/gate-retro-procedure.md:136-146` (`v3.82.0`, `v3.87`, `v3.92` at `:138`, `:144`) | present |
| advisories cite `tools/handoff-parse.ts:175` and flat handoff path at `:40,52` | `docs/dependency-advisories.md:40,52`; `yaml.load` is at `tools/handoff-parse.ts:156` and `:418` (and `tools/drift.ts:238`); handoff lives at `.current/<lane>/handoff.md` | present |
| `tools/storage-sqlite.ts:820` at `:92` | `docs/dependency-advisories.md:92`; `embedText` call is at `tools/storage-sqlite.ts:991` | present |
| SDK 1.29.0 at `:83`, `:202` | `docs/dependency-advisories.md:59,75,83,138,146,185,202`; lockfile `package-lock.json:1045` has `1.32.1` | present (more lines than the ticket names; S3 requires none) |
| "all six … under the SDK" at `:202` | `docs/dependency-advisories.md:202`; `npm ls`: `esbuild@0.27.7` via `tsx@4.21.0` (dev), `protobufjs@7.6.4` via `@xenova/transformers` → `onnxruntime-web` → `onnx-proto@4.0.4` | present |
| `MIGRATION_HINT` at `tools/transitions.ts:157-158`, appended at `:169`, `:349`, `:370-374` | same lines | confirmed |
| test pins | `test/e32-e33-gate-hardening.test.mjs:25`; `test/e151-resume-of-rejection-hint.test.mjs:33,90`; `test/e431-test-first-server-path.test.mjs:5,45,226,555`; `test/e432-judge-report-checks.test.mjs:552`; `test/e435-remove-old-path.test.mjs:4,36-37,118,127,151-180,288-291`; `test/e462-stale-comments-wording.test.mjs:68-69,320`; `test/qa-flow.test.mjs:60,79,94,207,792,1397,1563`; `test/e453-served-text-v5.test.mjs`: no hint check left after wave 2 | updated by T-E537-01 |

### Readers outside the allowed paths (checked; none blocks)
- No test outside the allowed paths reads `docs/migration-v5.md`, `docs/release-cd.md`, `docs/gate-retro-procedure.md`
  or `docs/dependency-advisories.md` from disk, or asserts the `MIGRATION_HINT` text. The only on-disk read of
  `docs/migration-v5.md` is `test/e435-remove-old-path.test.mjs:288-291` (AC8 "the v5 migration guide file exists"),
  inside the allowed paths; T-E537-01 inverts it to "does not exist".
- `test/e405-release-runner.test.mjs` writes its own fixture `docs/dependency-advisories.md` in a temp dir; it does not
  read the real file. `test/e463-release-gh-checks.test.mjs:418` and `scripts/gh-compat.mjs:38` quote the text
  "see docs/release-cd.md, Manual fallback" (a path and section name, not document content).
- `scripts/release.mjs:1427-1462` reads the real `docs/dependency-advisories.md` at release time and needs every
  advisory id it records as a whole token (S3 covers this).
- `test/e434-reviewer-visual.test.mjs:121,781` pins a digest of `tools/transitions.ts`, but over the closed range
  ending at `LANE_END_SHA`; the live edit does not touch it (trial run below confirms).
- Code that names the documents by path and section, which the rewrite must keep true (no edit there — out of scope):
  `scripts/gh-compat.mjs:38` → `docs/release-cd.md` keeps a section headed **Manual fallback**;
  `content/skill-release-engineer.md:34` → `docs/release-cd.md` keeps describing the automated path the SOP is the
  fallback for; `test/release-staging.test.mjs:977`, `test/e394-release-sop.test.mjs:128` (comments) →
  `docs/release-cd.md` keeps the runner-only exit classes (codes 60–64, 70–75);
  `tools/gate-stats.ts:383` → `docs/gate-retro-procedure.md` keeps a **step 5** that is where zero-fire gates are
  judged/categorized before any retirement; `tools/gate-stats.ts:37` → the procedure keeps the rule that an
  `unknown` gate value is investigated, not counted; `tools/registry.ts:1099` → the procedure stays the rule-retirement
  retro; `content/skill-release-engineer.md:37,100`, `content/const-15-core-tail.md:11` → the advisory record stays at
  `docs/dependency-advisories.md`.
- Links to `docs/migration-v5.md` remain in `docs/architecture.md:249` and `docs/schema-versions.md:50`; lane e535
  (same wave) owns and removes them (E535 S-criterion "neither document links to migration-v5"). `CHANGELOG.md:33`,
  `docs/backlog.md`, `docs/v4.0.0-new-tickets.md`, `specs/**`, reports and `.current/history/**` keep theirs (R6, history).

### Trial (scratch copy of this branch, `MIGRATION_HINT` removed, `docs/migration-v5.md` deleted)
- `npm run build`: exit 0; `dist/` changes only in `dist/tools/transitions.js`, `.js.map`, `.d.ts`, `.d.ts.map`
  (the `.d.ts` changes because the exported `MIGRATION_HINT` goes). A rebuild of the unchanged branch changes no
  `dist/` file.
- Full suite (`node --test test/*.test.mjs`, tests unchanged): 5234 tests, 5196 pass, 28 fail, 10 skipped. All 28
  failures are in allowed test files: `test/qa-flow.test.mjs` 10, `test/e431-test-first-server-path.test.mjs` 8,
  `test/e435-remove-old-path.test.mjs` 6, `test/e32-e33-gate-hardening.test.mjs` 1,
  `test/e151-resume-of-rejection-hint.test.mjs` 1, `test/e432-judge-report-checks.test.mjs` 1 (`:568`, AC11
  reviewerToQaClosed), `test/e462-stale-comments-wording.test.mjs` 1 (AC1 kept text). `test/e453-served-text-v5.test.mjs`
  has none (it stays in the cut's `touches` only because the ticket lists it; T-E537-01 leaves it unchanged unless a
  hint check turns up). No test outside the allowed paths goes red.

### Rules for the rewrite (from the ticket and rulings)
- **S1 (T-E537-01, T-E537-02)**: delete the `MIGRATION_HINT` constant and every `+ MIGRATION_HINT` / conditional
  append (`:169`, `:349`, `:370-374`); every other part of each rejection text stays byte-identical (the
  `requireJudge` text, `QA_PASS_REFINE_MESSAGE` up to `never writes PASS.`, `PM_TO_SR_HINT`, `REVIEWER_TO_QA_HINT`,
  `QA_JUDGE_HINT`). `REMOVED_OLD_PATH_STEPS` keeps its five rows and keys. The two comments that name
  `MIGRATION_HINT` (`:156`, `:363`) are reworded so they no longer name it. Delete `docs/migration-v5.md`. Rebuild
  `dist/` with `npm run build` only.
- Tests: every expected string drops the sentence; every "names docs/migration-v5.md" assertion becomes "does not name
  `docs/migration-v5.md` or `pre-v5 chain`"; `T.MIGRATION_HINT` equality becomes `T.MIGRATION_HINT === undefined`;
  e435 AC8 becomes "`docs/migration-v5.md` does not exist"; e462's frozen `MIGRATION_HINT` line pin is removed (the
  line is gone by ruling) and its visual-cap pin keeps passing. Titles and header comments that describe the hint are
  reworded to match.
- **S2, S3 (T-E537-03, T-E537-04)**: describe only the current tool — no "since vX", no `v3.`/`v4.` label, no history
  told by ticket id (R27). Documents may be rewritten from scratch (R6). The new `release.yml` comment says the run
  starts from the code-reviewer PASS write and carries no URL and no personal path
  (`test/e405-release-workflow.test.mjs:242`); only the comment changes in that file.
- `docs/gate-retro-procedure.md`: two rework families (review, visual) with `one_pass` = zero rework in both; producer
  values `validateTransition`, `orchestrator`, `tool-boundary`; the release engineer runs the retro about every five
  releases (matches `content/skill-release-engineer.md:52`); no next-retro date at a version; keep the retro-log and
  retired-rule ledger as the mechanism, without the dated run history.
- `docs/dependency-advisories.md`: one entry per advisory with its current decision and re-review trigger; every
  `GHSA-…` id of the file at `fd387d58` stays as a whole token; correct references (`tools/handoff-parse.ts:156`,
  `:418`, `tools/drift.ts:238`, `.current/<lane>/handoff.md`, `tools/storage-sqlite.ts:991`, SDK `1.32.1`); the
  residual group names the right paths (esbuild via dev dependency `tsx`; protobufjs via `onnx-proto`); dated
  round-by-round history goes. No `1.29.0` anywhere.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| hint.removed | ` If this feature started on the pre-v5 chain, docs/migration-v5.md says how to finish or restart it.` (removed, not replaced) | docs/tickets/E537.md Context; R16 |
| docs.* | the rewritten prose of `docs/release-cd.md`, `docs/gate-retro-procedure.md`, `docs/dependency-advisories.md` and the `release.yml:4` comment | authored-here — the ticket and R6/R25–R27 fix the facts, not the wording; the human accepts the wording in S4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `CHANGELOG.md` (its `:33` link stays, R6), README (R21), `content/**`, `templates/**` (R8), history records
  (`docs/backlog.md`, `docs/discussions/`, `docs/tickets/` other than this ticket's lane-bookkeeping parts, `specs/`
  other than this spec, reports) (R6, R7).
- `docs/architecture.md`, `docs/schema-versions.md` links to the migration guide (lane e535).
- Any code outside `tools/transitions.ts`; any `dist/` file other than `dist/tools/transitions.*`.
- Release bookkeeping (version bump, CHANGELOG entry, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
- Wave 2 (E523–E531) merged to `main` (`d79f7275`); no test reads the three documents (R11). Confirmed above.
- Batch lane (`docs/lane-protocol.md` §3 *批次 lane*): no typed human approval wait; S4 is accepted by the human on
  the pull request after code-reviewer PASS.
- No Question Batch: zero clarifications. No external references needing fetch (GHSA links in the advisory record are
  identifiers kept verbatim, not inputs to this work).
- Visual Structural Assertions omitted: no `design/<feature>.md`, mode = no-design.

### Task breakdown (lane ledger `.current/e537/tasks.md`)

| id | desc | depends_on | est. files | touches | design-link |
| --- | --- | --- | --- | --- | --- |
| T-E537-01 | qa-engineer: update the S1 behaviour tests — hint sentence gone from every expected rejection text, "names migration-v5" assertions inverted, `MIGRATION_HINT` undefined, e435 AC8 asserts the guide is absent, e462 hint-line pin removed (red until T-E537-02) | none | 8 | `test/e32-e33-gate-hardening.test.mjs`, `test/e151-resume-of-rejection-hint.test.mjs`, `test/e431-test-first-server-path.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/qa-flow.test.mjs` | — |
| T-E537-02 | sr-engineer: S1 — remove `MIGRATION_HINT` and every append in `tools/transitions.ts` (other rejection text byte-identical), delete `docs/migration-v5.md`, `npm run build` | T-E537-01 | 6 | `tools/transitions.ts`, `docs/migration-v5.md`, `dist/tools/transitions.js`, `dist/tools/transitions.js.map`, `dist/tools/transitions.d.ts`, `dist/tools/transitions.d.ts.map` | — |
| T-E537-03 | sr-engineer: S2 — rewrite `docs/release-cd.md` and `docs/gate-retro-procedure.md` to the current tool; `release.yml:4` comment names the code-reviewer PASS write | T-E537-01 | 3 | `docs/release-cd.md`, `docs/gate-retro-procedure.md`, `.github/workflows/release.yml` | — |
| T-E537-04 | sr-engineer: S3 — rewrite `docs/dependency-advisories.md`: every GHSA id kept with decision + re-review trigger, current refs, no 1.29.0, no dated history | T-E537-01 | 1 | `docs/dependency-advisories.md` | — |

S4 has no task: device-or-person acceptance on the pull request after code-reviewer PASS.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E537 | Delete `docs/migration-v5.md` and drop `MIGRATION_HINT` from every rejection text (tests follow, `dist/tools/transitions.*` rebuilt); rewrite `docs/release-cd.md`, `docs/gate-retro-procedure.md` and `docs/dependency-advisories.md` to the current tool; `release.yml:4` comment names the code-reviewer PASS write; S4 human acceptance after code-reviewer PASS | E523, E524, E525, E526, E527, E528, E529, E530, E531 | 18 | `docs/release-cd.md`, `docs/gate-retro-procedure.md`, `docs/dependency-advisories.md`, `.github/workflows/release.yml`, `docs/migration-v5.md`, `tools/transitions.ts`, `dist/tools/transitions.js`, `dist/tools/transitions.js.map`, `dist/tools/transitions.d.ts`, `dist/tools/transitions.d.ts.map`, `test/e32-e33-gate-hardening.test.mjs`, `test/e151-resume-of-rejection-hint.test.mjs`, `test/e431-test-first-server-path.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/qa-flow.test.mjs` | — |
