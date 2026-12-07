# e543-coord-lease-pm-path-rule

## Problem Statement
The Feature-Scope Gate paragraph of the coordinator SOP (`content/coord-03-core-fallback.md:11`) lists what frees
the feature lease: `status=PASS` and a batch stop. The server also frees it on the release-engineer closing write
(`isReleaseClosingWrite` in `gates/feature-lease.ts:33-45`, called at `:56-58`): `last_agent === "release-engineer"`,
`status === "In_Progress"`, and `next_role === "pm"` or a first `pending_notes` entry matching `/^Released v/`. A
coordinator reading the paragraph waits up to the 30-minute TTL on a lease that is already free. Separately, the PM
SOP's Cut bullet (`content/skill-pm.md:35`) says a `touches` span is a path when it contains `/` or ends in an
extension; E541 (same wave) adds the case of a span with neither that names a tracked root file. This feature adds
both sentences and moves the baselines that pin or measure the two texts.

## User Stories
- As a coordinator reading the served SOP, I want the Feature-Scope Gate paragraph to name the release closing write,
  so that I start the next feature instead of waiting out the TTL on a lease the server already freed.
- As a PM writing a fan-out cut, I want the Cut bullet to state the extensionless root-file case, so that my
  `touches` cells tokenize the way the fan-out check does after E541.
- As a maintainer, I want the pinned constants, the compose golden and the two caps moved by the measured amount
  only, so that every baseline still pins the whole text with zero headroom.

## Acceptance Criteria
Ticket: docs/tickets/E543.md

Scenarios: S1, S2, S3. The ticket's `## Added during build` section is empty at the cut. Every test the probe found
red is inside the ticket's allowed paths, except `test/e516-spec-workshop-git-grant.test.mjs` S5, which turns green
again once the caps move, with the file unchanged. No re-baseline outside the allowed paths, so no scenario is added.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| coord.lease-release-close | ``; a release-engineer closing write also frees the lease (`last_agent=release-engineer`, `status=In_Progress`, and `next_role=pm` or a first `pending_notes` entry starting `Released v`)`` | authored-here: docs/tickets/E543.md S1 field conditions, checked against `gates/feature-lease.ts:33-45`; scope set by the integrator (fan-out row e543) |
| coord.lease-paren (whole new parenthesis = new `NEW_PAREN`) | ``(`status != PASS`; `Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `); a release-engineer closing write also frees the lease (`last_agent=release-engineer`, `status=In_Progress`, and `next_role=pm` or a first `pending_notes` entry starting `Released v`))`` | authored-here: the old parenthesis (the current `NEW_PAREN` in `test/e517-coord-batch-stop-lease.test.mjs:35`) with coord.lease-release-close inserted after the batch-stop exception's closing `)`, before the parenthesis's own closing `)` |
| pm.cut-path-root | ``; a span with neither is also a path when the repository tracks a root file of exactly that name`` | authored-here: docs/tickets/E543.md S3 / ruling R12, worded as the ticket's Context words it |
| pm.cut-path-paren (whole new parenthesis) | ``(a span is a path when it contains `/` or ends in an extension; a span with neither is also a path when the repository tracks a root file of exactly that name)`` | authored-here: replaces ``(a span is a path when it contains `/` or ends in an extension)`` in line 35 of `content/skill-pm.md`; the rest of the line is unchanged |

Byte notes: the dash in `stopped — ` is U+2014 followed by one space (unchanged text). Neither added string holds a
repository path or a ticket id (`content/**` ships to every adopter). `In_Progress`, `Released v` and the other field
values are in backticks exactly as written above.

New `PM_CUT_BEFORE` (`test/e499-batch-rebaseline.test.mjs:59-60`): the current constant with ``(a span is a path when
it contains `/` or ends in an extension)`` replaced by pm.cut-path-paren; nothing else changes. Line count of
`content/skill-pm.md` stays as it is (same-line edit), so `PM_LINES_BEFORE` does not move.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Gate behaviour (`gates/feature-lease.ts`, read only), the fan-out tools (E541), `content/skill-release-engineer.md`,
  any other coordinator fragment, the constitution.
- Any `dist/` change: `content/*.md` is read at run time; `npm run build` runs only so tests and the capture script
  import a current `dist/`.
- The four `build-full-*` goldens: the capture script rewrites them with the install root expanded (probe: their only
  diff is that one-line expansion in the Manifest tier line). Restore them to the committed bytes; the new sentences
  are not in them. The other goldens are byte-identical after capture.
- `test/feature-lease.test.mjs`, `test/e130-lane-default.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`: not
  written; they match strings the edit keeps (heading, `FEATURE_LEASE_HELD`, `30-min TTL`, `separate git worktree`,
  `(E1)`). Probe: green.
- `test/e516-spec-workshop-git-grant.test.mjs` (forbidden, not written): its S5 (`:270`) measures the teamwork cap and
  runs the context-budget suite; red on the edit alone, green once the caps move.

## Dependencies / Prerequisites
None blocking (manifest row e543: no dependency, wave 1). No `design/` file: mode = no-design, so Visual Structural
Assertions are omitted and the Scope Decision Gate is not armed (`scope_decision` recorded anyway).

Resource audit: the ticket and the manifest cite only repository paths and one discussion file in the repo; no URL,
design file or tracker item. No `external_refs`.

### Field conditions checked against the gate (read only)
`gates/feature-lease.ts:33-45`: `state.last_agent === "release-engineer" && state.status === "In_Progress" &&
(state.next_role === "pm" || /^Released v/.test(state.pending_notes?.[0] ?? ""))`; `:56-58`: `isFeatureLeaseHeld`
returns false when it holds. coord.lease-release-close states exactly these three conditions.

### Line numbers verified on this base (8936553e)
- `content/coord-03-core-fallback.md:11`: holds the current parenthesis (= current `NEW_PAREN`) exactly once.
- `content/skill-pm.md:35`: the Cut bullet; holds ``(a span is a path when it contains `/` or ends in an extension)`` once.
- `test/e517-coord-batch-stop-lease.test.mjs:35` (`NEW_PAREN`); `test/e499-batch-rebaseline.test.mjs:59-60`
  (`PM_CUT_BEFORE`).
- `test/context-budget.test.mjs:488` (skill-pm title `≤ 5265 cap`, assertion below it, history comments with the
  E350 line first) and `:671` (teamwork `assert.ok(bundle <= 20177, …)`, title `≤ 20177 ~tok`, last history line E517).
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt:137`.

### PM probe
Baseline, lane tree at 8936553e, `node scripts/test-lock.mjs -- npm test`: 5238 tests, 5235 pass, 3 skipped, 0 fail,
exit 0.

Edit probe: both Copy strings applied to `git archive HEAD` in a scratch dir (made a git repo, lane `node_modules`
linked), `npm test`: 5238 tests, 5221 pass, 10 skipped (scratch-environment skips), 7 fail. Every red test, per file:

| file | red test | in allowed paths? | fix |
|---|---|---|---|
| `test/context-budget.test.mjs` | AC1/AC2 skill-pm stripped token count (measured 5289 vs cap 5265) | yes | cap → measured, one E543 history line |
| `test/context-budget.test.mjs` | AC8/AC-P2-7 teamwork coordinator bundle (measured 20223 vs cap 20177) | yes | cap → measured, one E543 history line |
| `test/e499-batch-rebaseline.test.mjs` | S4 (Cut bullet = `PM_CUT_BEFORE` + pm.rebaseline) | yes | re-baseline `PM_CUT_BEFORE` |
| `test/e517-coord-batch-stop-lease.test.mjs` | E517 S1 (`NEW_PAREN` count) | yes | re-baseline `NEW_PAREN` |
| `test/e517-coord-batch-stop-lease.test.mjs` | E517 S3 (cap = measured) | yes | green once the teamwork cap moves; file keeps its one E517 history check |
| `test/skill-manifest.test.mjs` | t-golden-byte-identity vs `skill-coordinator-monolith.txt` | golden yes, test file unchanged | regenerate the golden |
| `test/e516-spec-workshop-git-grant.test.mjs` | S5 (teamwork cap = measured; context-budget suite passes) | no (forbidden) | none: green once the caps move, file unchanged |

No forbidden file needs an edit, so the wording stands. Probe measurement (chars/4): skill-pm 5289 ~tok (+24),
teamwork bundle 20223 ~tok (+46). Golden capture in the same scratch (`npm run build && node
scripts/capture-constitution-golden.mjs`): `skill-coordinator-monolith.txt` moves by exactly one line (the
Feature-Scope Gate line); the four `build-full-*` goldens show only the install-root expansion; the rest are
byte-identical.

### Sequencing (test ownership, Constitution §2)
The golden, the two caps and the two pinned constants are test files, so qa-engineer owns them and writes them before
sr-engineer's content edits (v5 test-first), from the verbatim Copy strings above. qa-engineer measures on a scratch
copy of the lane tree with both Copy strings applied (`git archive` or a clone under `$TMPDIR`, removed with Node
`fs.rmSync`), captures the golden there and copies back only `skill-coordinator-monolith.txt`, and sets both caps to
the measured values. If sr-engineer's edit is not byte-exact, the golden, the caps and the pinned constants go red,
which is the intended check. No second qa hop after sr-engineer.

Expected-red manifest `qa_reports/expected-red_e543-coord-lease-pm-path-rule.txt` (red on the lane tree after the qa
tasks, green after T-E543-03 and T-E543-04):
- `test/e543-*.test.mjs`: the new S1, S2, S3 tests.
- `test/e517-coord-batch-stop-lease.test.mjs`: E517 S1 (new `NEW_PAREN` not yet served) and E517 S3 (cap 20223 ≠
  measured 20177).
- `test/e499-batch-rebaseline.test.mjs`: S4.
- `test/skill-manifest.test.mjs`: t-golden-byte-identity.
- `test/e516-spec-workshop-git-grant.test.mjs`: S5 (teamwork cap ≠ pre-edit measure).
The two cap tests in `test/context-budget.test.mjs` stay green on both sides (`≤`: measured is lower before the edit,
equal after).

### Test-writing notes (for qa-engineer)
- S1, S2 in a new `test/e543-*.test.mjs`, named so `scripts/check-scenario-tests.mjs` finds each scenario. Use the
  `teamwork` prompt as the server composes it (`buildPromptForRole` from `dist/prompts/build.js`, as E517's
  `servedTeamwork()` does). S1: the Feature-Scope Gate lease paragraph (the line holding both `**Feature-Scope Gate**`
  and `` `FEATURE_LEASE_HELD` ``) holds coord.lease-release-close, still holds the batch-stop exception, `PASS`,
  `FEATURE_LEASE_HELD`, `30-min TTL`, `separate git worktree`; the added clause holds no `/`-path token and no
  `E<digits>` ticket id. S2: coord.lease-release-close occurs exactly once in the served prompt, inside that line.
- S3: the `pm` prompt as the server composes it; its Cut bullet still holds ``a span is a path when it contains `/`
  or ends in an extension``, holds pm.cut-path-root, and the added words hold no repository path and no ticket id.
- Do not pin a line number, a cap value or a whole-golden hash in the new tests (later lanes re-baseline the same
  files).
- Cap history lines, format of the existing ones, e.g.
  `// E543 re-baseline: coord.lease-release-close, the coord-03 Feature-Scope Gate names the release closing write (no constitution change), +46 ~tok (measured 20223); was 20177, zero headroom.`
  and
  `// E543 re-baseline: pm.cut-path-root, the Cut bullet names the extensionless tracked root file case, +24 ~tok (measured 5289); was 5265, zero headroom.`
  Update each test's title cap and assertion message to the same number. Re-measure on the final tree; the measured
  value wins over the probe. Keep exactly one `E517 re-baseline:` line (E517 S3 checks it).
- The history comments, the new tests and the evidence files hold no absolute home or temp path.

### Lane notes (from the manifest's *交給 lane 的 PM*)
- v5 chain: qa-engineer → sr-engineer → code-reviewer (PASS, `tw_complete_task`); no architect (two content lines, no
  module or data model). Do not set a `chain_path` field.
- Full suite always as `node scripts/test-lock.mjs -- npm test`.
- Cut pre-review mail: `type: proposal`, `re: cut e543` (sent by the coordinator); report every hop to the mailbox.
- No `git commit --amend`; before handing off, grep evidence files for absolute paths (home, system temp); run
  `node scripts/lane-status.mjs --lanes e543` and check the last PASS evidence `covers:` lists every completed task id.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E543-01 | qa-engineer (S1, S2, S3): write the three scenarios as new tests in `test/e543-*.test.mjs` against the served `teamwork` and `pm` prompts; write the expected-red manifest | none | 1 | `test/e543-*.test.mjs` | — |
| T-E543-02 | qa-engineer (re-baselines): set `NEW_PAREN` to coord.lease-paren and `PM_CUT_BEFORE` per Copy / Strings; on a scratch copy with both Copy strings applied, build, capture, copy back only `skill-coordinator-monolith.txt`; set the teamwork bundle cap (probe 20223) and the skill-pm cap (probe 5289) to the measured sizes, title and assertion, one E543 history line each; no other cap or golden changes | T-E543-01 | 4 | `test/e517-coord-batch-stop-lease.test.mjs`, `test/e499-batch-rebaseline.test.mjs`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` | — |
| T-E543-03 | sr-engineer (S1, S2): insert coord.lease-release-close byte for byte into line 11 of `content/coord-03-core-fallback.md` (after the batch-stop exception's `)`, before the parenthesis's closing `)`); `npm run build`; no test or golden edit | T-E543-02 | 1 | `content/coord-03-core-fallback.md` | — |
| T-E543-04 | sr-engineer (S3): insert pm.cut-path-root byte for byte into line 35 of `content/skill-pm.md` (before the closing `)` of the span parenthesis); no test edit; run the full suite | T-E543-03 | 1 | `content/skill-pm.md` | — |

## Gate Summary

| gate | result |
|---|---|
| Visual State-Count Split | not triggered (no design file) |
| Geometric-Density Split | not triggered (non-design) |
| Parallel-Lane Cut | not triggered: two content lines plus the baselines they move; serial within this lane |
| Scope Decision | single-feature (recorded on the routing write; gate not armed, mode no-design) |
| Resource Audit | zero external references |
| Question Batch | no-op: the ticket, the integrator's scope cell and the probe settle wording, caps and golden; test ownership sequencing is decided above |
| Ambiguity | none |
| Cut-Approval | manifest tier (batch lane, approval cell empty); PM does not set `cut_approved`; the coordinator writes it after the integrator's cut pre-review |
| Manifest-Tier Self-Attestation | no option choice, no needs-human-ruling item |
