# e486-e495-same-wave-deps

Ticket E495, lane e486 (third of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S6) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Ruling R18 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, cited in the ticket's Context, and the manifest's Decisions are not reopened here. Built on the tree as E494 left it (HEAD `c100abdd`).

## Problem Statement

Three places disagree on a `相依` entry naming a lane of the same `波次`: the integrator SOP's Stage 1 step 6 allows it (`each in the same or an earlier wave`), `fanout.mjs validate` allows it (it refuses only an edge into a later wave, `DEPS_LATER_WAVE`), and the lane launcher refuses the whole manifest (`sameWaveDependencies` in `tools/lane-launch.ts`). A manifest the SOP produced and `validate` passed is approved by the human at Stage 2 and then refused at Stage 3, and fixing it needs the human again. E495 makes the first two agree with the third: the SOP allows only earlier waves, and `validate` refuses a same-wave entry with the new row error `DEPS_SAME_WAVE`. The launcher keeps its own refusal as the last guard and, without any change to it, now also reports the validation error.

## User Stories

- As an integrator writing a manifest at Stage 1, I want the SOP to say a lane depends only on lanes of an earlier wave, so that I never write a dependency the launcher will refuse.
- As an integrator running `fanout.mjs validate`, I want a same-wave `相依` entry refused with a code naming the lane and the wave, so that the mistake is caught before the human approves the manifest.
- As a human approving a manifest at Stage 2, I want a manifest that validated to also launch, so that I am not asked to approve a changed manifest after Stage 3 refuses it.

## Acceptance Criteria

Ticket: docs/tickets/E495.md

Scenarios: S1, S2, S3, S4, S5, S6. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| code | `DEPS_SAME_WAVE`, reported after the existing 相依 checks of the same row. | docs/tickets/E495.md Copy / Strings, `code` |
| message | `相依 cell names "<lane>", which is in the same wave (<n>)` | docs/tickets/E495.md Copy / Strings, `message` |
| sop.deps | in `content/skill-integrator.md` line 94, `each in the same or an earlier wave` becomes `each in an earlier wave — a lane never depends on a lane of its own wave`; the rest of the line is unchanged and the code is not quoted in the SOP. | docs/tickets/E495.md Copy / Strings, `sop.deps` |

Placement (from the ticket and the code, not new copy):

- `code` / `message`: a new `FANOUT_CODES` entry `depsSameWave: "DEPS_SAME_WAVE"` in `tools/fanout-manifest.ts`, raised by `waveRowErrors` once per same-wave entry, after the self, unknown-lane and later-wave checks of that row (the ticket's "after the existing 相依 checks"). Like `DEPS_LATER_WAVE`, it is skipped when either wave is itself in error, and it is reported through the row's `rowErr`, so the line reads `lane <id> (section "…" line N): 相依 cell names "<lane>", which is in the same wave (<n>)`. Only a Lanes table with the `波次` column runs `waveRowErrors`, so S3 holds by construction.
- `sop.deps`: the phrase occurs once in `content/skill-integrator.md` (Stage 1 step 6, line 94 at HEAD `c100abdd`; E486 and E494 did not touch that line). In-line replacement, no newline: the file stays 269 lines.

Adopter portability (content/** ships to every adopter): `sop.deps` cites no path, no bare ticket id, no host command, no repo-only name, and quotes no error code (the ticket: "the code is not quoted in the SOP"; `test/e443a-integrator-sop.test.mjs` A1-8 also asserts the SOP's set of backtick-quoted codes is unchanged). Checked in the PM probe; no problem found.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Ticket order inside one lane (keeps using the order of the `票` cell) — the ticket's own Out of scope.
- The lane launcher `tools/lane-launch.ts`, `scripts/**` and `dist/tools/lane-launch.*` (forbidden to this lane): its same-wave refusal stays as it is, as the last guard. S4 is met without touching it (see *S4 launcher finding*).
- Any other `FANOUT_CODES` code, message or check order; the `waves` comparison (`fanout.mjs waves`) and its codes.
- The integrator SOP's Stage 2 exception text (`it may add dependencies: a later wave, an extra 相依 entry, …`): not in the ticket's Copy; an extra `相依` entry to a same-wave lane is now simply refused by `validate`, which that text already makes a precondition of the pass.
- Compose goldens, `test/context-budget.test.mjs` (the integrator SOP is in neither; the probe shows neither moves), any other `content/**` file.
- `test/e292-integrator-sop.test.mjs` and `test/e443a-wave-compare.test.mjs`: in the ticket's allowed paths, but the probe shows neither needs a change (e292's step 6 assertions check the line's start and end, which `sop.deps` does not touch; the wave-compare reds are fixed by the fixture change alone). They stay untouched unless qa's own S1–S4 tests choose to live there (they go in `test/e495-*.test.mjs`).
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- In-lane dependency: E494 (PASS, `review_reports/review_T-E494-01.md`, commit `c100abdd`); base = HEAD `c100abdd`.
- Chain: qa-engineer writes the S1–S5 tests, the S6 fixture changes and re-pins, and `qa_reports/expected-red_e486-e495-same-wave-deps.txt` first; sr-engineer implements without editing qa's tests; code-reviewer judges. **No architect hop**: one new row check next to four existing ones in one function of one module, one new code constant, one in-line SOP phrase; no new module, data model or cross-cutting API (`Manifest` / `DispatchableLane` shapes unchanged).
- **Implementation constraint from S4 (sr-engineer)**: a row whose only `波次` / `相依` problems are `DEPS_SAME_WAVE` stays in `manifest.dispatchable` with its `wave` and `depLanes` set (the row still gets the error, so `validate` exits 2 — S1 as amended by the human's ruling (option a) — and `render` / `check` still refuse that lane through `lookupLane`'s row-scoped errors). Any other wave or 相依 error keeps dropping the row exactly as today. Reason: the launcher's `sameWaveDependencies` reads `dispatchable[].wave` / `depLanes`; dropping the row (the `DEPS_LATER_WAVE` behaviour) removes the pair lines S4 requires. Proven in the probe both ways (see *S4 launcher finding*). This is the only implementation that meets S4 without editing a forbidden file; it is not an option for the human.
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270). `test/e410-task-alias-content-tail.test.mjs`, `test/e473-close-before-finish.test.mjs`, `test/e474-question-relay.test.mjs`, `test/e430-mailbox-outside-lane.test.mjs` pin it and are forbidden; the edit is in-line. Confirmed in the probe (269 after the edit).
- **S6 fixture changes and re-pins (qa-engineer), each re-pinned literal with a one-line history comment in the style of the existing ones; assertions change only where named**:
  1. `test/fixtures/e443a/manifest-compare.md`: lane `lb` (相依 `la`) moves to wave 2 and lane `lc` (相依 `la`) to wave 3, so `lc`'s two-step reach (`lc → lb → la`, set by A1-4) points to an earlier wave too. Probe applied exactly this; e443a-wave-compare 0 fail with no test change. qa may pick another assignment that keeps every dependency earlier-wave and the wave-compare tests green, and updates the fixture's prose line if it says otherwise.
  2. `test/fixtures/e443a/manifest-waves.md`: lane `ld` (相依 `la、lc`, `lc` in wave 2) moves to wave 3 and lane `le` (相依 `lb，ld`) to wave 4; the prose line "names lanes of the same or an earlier wave" becomes "names lanes of an earlier wave".
  3. `test/e443a-wave-columns.test.mjs`: A1-1's expected parse map follows item 2 (`ld: { wave: 3, … }`, `le: { wave: 4, … }`); history comment naming E495.
  4. `test/e443a-integrator-sop.test.mjs`: `SOP_STAGE1_WAVES` (line 22) takes `sop.deps` in place of `each in the same or an earlier wave` (the rest of the literal unchanged); history comment naming E495.
  5. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` becomes the sha256 of the post-E495 file with that test's own `C_IN1` block removed (what `baseOf(IN_FILE)` computes); comment `// Re-pinned by E495 (specs/e486-e495-same-wave-deps.md): the base now includes that ticket's Stage 1 step 6 earlier-wave dependency phrase; was 65beb859a1d622fe637ba462fa383bfef09822eda537a76e37201c7cf2660733.` (wording may vary; must name E495 and the old sha). Probe value: `652d0bb186a05e1db7d7bd12e249c6798c580c46020eb08148c85918e1466bd0`; qa recomputes it from the ticket's Copy rather than trusting this line.
  6. `test/e443b-scheduling.test.mjs` A2-22 (S4): the assertion `!h.err.some((l) => l.includes("does not validate"))` ("same-wave dependencies are valid manifest format") is now false by ruling R18; it becomes a positive assertion that a refusal line names the `DEPS_SAME_WAVE` validation error, the two `refusedSameWave` pair assertions stay as they are; history comment naming E495. (qa may instead put S4's test in `test/e495-*.test.mjs` and only flip this assertion here.)
- **Test titles**: when qa replaces S1–S5's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&` (they do not survive the CI named-tests round trip; precedent E498 Amendment 1 / E481). S6 keeps `Verification: command npm test`.
- **Expected-red manifest**: the new S1–S5 tests are red until T-E495-02; the re-pinned or flipped tests (items 3–6 above) turn red when changed and green with the build; the fixture changes alone (items 1–2) leave the suite green before the build. qa lists every red it leaves.
- **Interface details left to qa-engineer**: the new test file name(s) under `test/e495-*.test.mjs`; how S1/S2 run `fanout.mjs validate` (the real script on a temp manifest, as `e443a-wave-columns` does); the S1 lane and wave values; how S5 reads "Stage 1 step 6".
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` and `specs/fanout-post-v5-w8.md` (in-repo, context only; R18 is summarized in the ticket and not reopened) — no external reference to fetch.

### S4 launcher finding (no stop)

`manifestRefusals` in `tools/lane-launch.ts` already calls `validateManifest(text)` and pushes one `the manifest does not validate: <code> <message>` line per error **before** its own same-wave pair lines (`refusedSameWave`). So after the change the launcher's output names `DEPS_SAME_WAVE` with no change to `tools/lane-launch.ts`. The pair lines need the dependent row to stay in `dispatchable` (constraint above). Probe, both ways, on `test/e443b-scheduling.test.mjs` A2-22 with the flip from item 6: row kept → 1 pass; row dropped like `DEPS_LATER_WAVE` → the `lane t2 depends on t1 in the same wave 1` assertion fails. S4 is met inside the ticket's allowed paths; no batch-lane stop.

### PM probe (2026-12-03)

Scratch clone of the lane worktree at HEAD `c100abdd` (outside the repo, node_modules linked). Applied `sop.deps` in-line and a minimal `DEPS_SAME_WAVE` check (row kept dispatchable when it is the only wave problem), `npm run build` (dist diff: the four `dist/tools/fanout-manifest.*` files only), then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md` after the edit: 269 lines; diff = 1 line changed (94).
- Suite: 5148 tests, 5109 pass, 37 fail (11 top-level tests plus their subtests), 2 skipped, exit 1. Every red file is in E495's allowed paths; none newly found outside them:
  1. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) sits after …` (`baseOf(IN_FILE)` sha: expected `65beb859…0733`, actual `652d0bb1…6bd0`). Named in the ticket (S6, re-pinned SOP literals).
  2. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files holds no URL, …` (same sha). Named in the ticket (S6).
  3. `test/e443a-integrator-sop.test.mjs` — `A1-8: integrator SOP carries SOP_STAGE1_WAVES on Stage 1 step 6 …`. Named in the ticket (S6, re-pinned SOP literals).
  4. `test/e443a-wave-columns.test.mjs` — `A1-1: a Lanes table with 波次 (shapes 3 and 4) validates, …` (subtests `validate exits 0 …`, `parseManifest gives each lane its wave and depLanes …`: `manifest-waves.md`'s `ld` depends on same-wave `lc`). Named in the ticket (S6 fixture).
  5. `test/e443a-wave-columns.test.mjs` — `A1-2: a bad 波次 or 相依 cell exits 2 with exactly one lane-attributed row error …` (all 13 subtests: the base fixture now carries a second row error). Named in the ticket (S6 fixture).
  6. `test/e443a-wave-compare.test.mjs` — `A1-4` (subtests `B serialised after A through 相依 …`, `C reaches A's lane in two 相依 steps …`), `A1-5` (`C's lane does not reach A's lane through 相依`), `A1-6` (`ticket TD added`, `ticket TA listed in two lanes`), `A1-7` (four subtests), `smoke: waves input errors exit 2 …` (two subtests): `manifest-compare.md`'s `lb` depends on same-wave `la`. Named in the ticket (S6 fixture).
  7. `test/e443b-scheduling.test.mjs` — `A2-22: a 相依 cell naming a lane of the same 波次 refuses the run, …` (`same-wave dependencies are valid manifest format`). Named in the ticket (S4).
- Not red: `test/e292-integrator-sop.test.mjs` (named in allowed paths, needs no change), compose goldens, `test/compose-equivalence.test.mjs`, `test/context-budget.test.mjs`, the line-count pins (e410, e473, e474, e430), any forbidden file, and `test/e443a-wave-columns.test.mjs`'s baseline check of every committed `specs/fanout-*.md` (none has a same-wave entry; `validate` over each in the probe reported no `DEPS_SAME_WAVE`).
- With items 1–6 of *S6 fixture changes and re-pins* also applied: e443a-wave-columns, e443a-wave-compare, e443a-integrator-sop, e443b-scheduling and e292 ran 94 tests, 94 pass; e428 ran 13, 13 pass. Full-suite rerun with them (`node scripts/test-lock.mjs -- npm test`): 5148 tests, 5146 pass, 0 fail, 2 skipped, exit 0 — S6 is reachable inside the allowed paths.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E495 | `fanout.mjs validate` refuses a `相依` entry naming a lane of the same `波次` with row error `DEPS_SAME_WAVE` (after the existing 相依 checks; row stays dispatchable so the launcher still names each pair); integrator SOP Stage 1 step 6 allows only earlier waves (`sop.deps`, in-line, 269 lines kept); the two `test/fixtures/e443a/` manifests move their dependent lanes to later waves; new S1–S5 tests; re-pin e428 `IN_FILE` sha, e443a `SOP_STAGE1_WAVES`, e443a-wave-columns A1-1 waves, flip e443b A2-22's validation assertion, each with a history comment (S1–S6) | E494 | 10 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*`, `content/skill-integrator.md`, `test/e495-*.test.mjs`, `test/fixtures/e443a/manifest-compare.md`, `test/fixtures/e443a/manifest-waves.md`, `test/e443a-wave-columns.test.mjs`, `test/e443a-integrator-sop.test.mjs`, `test/e443b-scheduling.test.mjs`, `test/e428-tracker-mirror.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E495-01 | qa-engineer | S1–S5 tests, S6 fixtures and re-pins | `test/e495-*.test.mjs` (new), `test/fixtures/e443a/manifest-compare.md`, `test/fixtures/e443a/manifest-waves.md`, `test/e443a-wave-columns.test.mjs` (A1-1 waves + comment), `test/e443a-integrator-sop.test.mjs` (`SOP_STAGE1_WAVES` + comment), `test/e443b-scheduling.test.mjs` (A2-22 flip + comment), `test/e428-tracker-mirror.test.mjs` (`IN_FILE` sha + comment), `qa_reports/expected-red_e486-e495-same-wave-deps.txt`, ticket `Verification:` lines S1–S5 |
| T-E495-02 | sr-engineer | S1–S6 | `tools/fanout-manifest.ts` (`DEPS_SAME_WAVE` in `FANOUT_CODES` and `waveRowErrors`; row kept dispatchable when it is the only wave problem), `dist/tools/fanout-manifest.*` (`npm run build`), `content/skill-integrator.md` (`sop.deps` in-line, 269 lines); full suite exits 0 |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, serial third in the lane.
- Scope Decision: `single-feature` (one validate check, its SOP phrase and their pins).
- Resource Audit: zero external references to fetch.
- Architect: not needed — one new check next to four existing ones in one function; no module, data model or API change.
- Question Batch / Ambiguity: none open; the Copy, placement and pins are fixed by the ticket. The keep-dispatchable constraint is forced by S4 and the forbidden launcher file, not a choice; the fixture wave values are a test interface detail left to qa.
- S4 launcher finding: met without editing `tools/lane-launch.ts` (validation already runs before its same-wave refusal); no stop.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
