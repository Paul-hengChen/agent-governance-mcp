# e517-coord-batch-stop-lease

## Problem Statement
The Feature-Scope Gate paragraph of the coordinator SOP (`content/coord-03-core-fallback.md:11`) says the incumbent
feature holds the lease while it is non-terminal and that `Blocked` counts as held. Since E509 the server frees the
lease for a batch stop: a `Blocked` handoff whose `blocking_reason` starts with `stopped — ` holds no lease
(`gates/feature-lease.ts`, `gates/registry.ts:255`). A coordinator reading the SOP waits on a lease that is already
free. This feature adds the batch-stop exception to that parenthesis, worded as the gate registry words it, and moves
the two baselines that measure the coordinator SOP (the compose golden and the teamwork bundle cap).

## User Stories
- As a coordinator reading the served SOP, I want the Feature-Scope Gate paragraph to name the batch-stop exception,
  so that I start the next feature instead of waiting on a lease the server no longer holds.
- As a maintainer, I want the coordinator bundle cap and compose golden moved by the measured amount only, so that
  the budget keeps zero headroom and the golden still pins the whole composed SOP.

## Acceptance Criteria
Ticket: docs/tickets/E517.md

Scenarios: S1, S2, S3 (the ticket's `## Added during build` section is empty at the cut; no re-baseline outside the
allowed paths was found, so none is added).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| coord.lease-batch-stop | ``(`status != PASS`; `Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `))`` (replaces ``(`status != PASS`; `Blocked` counts as held)`` in line 11 of `content/coord-03-core-fallback.md`; the rest of line 11 is unchanged) | docs/tickets/E517.md, *Copy / Strings* (ruling R1 of docs/discussions/2026-12-06-wave8-followups.md) |

The ticket file is the byte-exact source; copy the string from it, not from this table. The dash in `stopped — ` is
U+2014 followed by one space.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The gate's behaviour (`gates/feature-lease.ts`, `gates/registry.ts`), any other coordinator fragment, the
  constitution (ticket *Context*).
- Any `dist/` change: `content/*.md` is read at run time; `npm run build` is run only so the capture script imports a
  current `dist/`.
- The four `build-full-*` goldens: the capture script rewrites them with the install root expanded, so they show a
  one-line diff on every capture. They must be restored to the committed bytes (the `<AGC_INSTALL_ROOT>` stand-in);
  the new sentence is not in them (probe: the only diff in them is the install-root expansion).
- `test/feature-lease.test.mjs:455-464` (S5 of E1): not written; the edit keeps the heading, `` `FEATURE_LEASE_HELD` ``,
  `30-min TTL` and `separate git worktree` (probe: green).
- `test/e516-spec-workshop-git-grant.test.mjs`: forbidden and not written; its S5 (`:270`) turns green once the cap
  moves.

## Dependencies / Prerequisites
None blocking (manifest row e517: depends on nothing, wave 1). No `design/` file: mode = no-design, so Visual
Structural Assertions are omitted and the Scope Decision Gate is not armed (scope_decision recorded anyway).

Resource audit: the ticket and ruling R1 cite only repository paths; no URL, design file or tracker item. No
`external_refs`.

### Line numbers verified on this base (21999284)
- `content/coord-03-core-fallback.md:11`: holds ``(`status != PASS`; `Blocked` counts as held)`` exactly once.
- `test/context-budget.test.mjs:633` (title `≤ 20161 ~tok`) and `:670` (`assert.ok(bundle <= 20161, …)`); history
  comment lines `:649-669`, last one the E499 re-baseline.
- `test/skill-manifest.test.mjs:102` (t-golden-byte-identity).
- `test/e516-spec-workshop-git-grant.test.mjs:270` (S5: every cap in its list equals the measured size).
- `test/feature-lease.test.mjs:455-464`.

### PM probe (full suite, Copy string applied to a git clone of 21999284 in a scratch dir)
`node scripts/test-lock.mjs -- npm test`: 5343 tests, 5337 pass, 3 skipped, 3 red. All three are readers in the
ticket's test-impact list; no newly found reader; no forbidden file needs an edit.

| red test (file) | reader in the ticket's list? |
|---|---|
| `test/context-budget.test.mjs` AC8/AC-P2-7 teamwork coordinator bundle (`:633`/`:670`): measured 20177 ~tok against cap 20161 | yes |
| `test/skill-manifest.test.mjs` t-golden-byte-identity (`:102`) against `skill-coordinator-monolith.txt` | yes |
| `test/e516-spec-workshop-git-grant.test.mjs` S5 (`:270`): runs the context-budget measurement against the caps; green once the cap moves, file unchanged | yes |

Probe measurement (chars/4 estimator): teamwork bundle 20177 ~tok, +16 over 20161. Golden capture in the same
scratch (`npm run build && node scripts/capture-constitution-golden.mjs`): `skill-coordinator-monolith.txt` moves by
exactly one line (the Feature-Scope Gate line); the four `build-full-*` goldens show only the install-root expansion
(restore them); the other seven are byte-identical.

### Sequencing (test ownership, Constitution §2)
Both baselines (the golden fixture and the cap) are test files, so qa-engineer owns them, and they are written
before sr-engineer's content edit (v5 test-first). qa-engineer measures on a scratch copy of the lane tree with the
Copy string applied (`agc trial` or a git clone under `$TMPDIR`, removed with `agc trial` or Node `fs.rmSync`),
captures the golden there and copies only `skill-coordinator-monolith.txt` back, and sets the cap to the measured
value. If sr-engineer's edit is not byte-exact, the golden and the cap both go red, which is the intended check. No
second qa hop after sr-engineer is needed.

Expected-red manifest `qa_reports/expected-red_e517-coord-batch-stop-lease.txt` (red on the lane tree after the qa
tasks, green after T-E517-03): the new `test/e517-*.test.mjs` S1 tests;
`test/skill-manifest.test.mjs` t-golden-byte-identity; `test/e516-spec-workshop-git-grant.test.mjs` S5 (the moved
cap no longer equals the pre-edit measure). The teamwork cap test in `test/context-budget.test.mjs` stays green on
both sides (20161 ≤ 20177 before, equal after).

### Test-writing notes (for qa-engineer)
- S1 in a new `test/e517-*.test.mjs`, named so `scripts/check-scenario-tests.mjs` finds the scenario. Check the
  `teamwork` prompt as the server composes it (`buildPromptForRole` from `dist/prompts/build.js`, or the composed
  coordinator skill) holds the parenthesis exactly once and no `` `Blocked` counts as held) ``. Do not pin a line
  number, a cap value or a whole-golden hash (later lanes re-baseline the same files).
- S3: a check that the title and assertion of the teamwork bundle test name the same cap, that the cap equals the
  measured size, and that one history comment line names E517 (format of `:649-669`, e.g.
  `// E517 re-baseline: coord.lease-batch-stop, the coord-03 Feature-Scope Gate names the batch-stop exception (no constitution change), +16 ~tok (measured 20177); was 20161, zero headroom.`).
  Re-measure on the final tree; the measured value wins over the probe.
- The history comment and the new tests must not contain an absolute home or temp path.

### Lane notes (from the manifest's *交給 lane 的 PM*)
- v5 chain: qa-engineer → sr-engineer → code-reviewer (PASS, `tw_complete_task`); no architect (one content file,
  no module or data model). Do not set a `chain_path` field.
- Full suite always as `node scripts/test-lock.mjs -- npm test`, after commit with no untracked files.
- `content/**` ships to every adopter: the new text cites no repo-only path and no bare ticket id (the Copy string
  holds none).
- Cut pre-review mail: `type: proposal`, `re: cut e517`; report every hop to the mailbox.
- No `git commit --amend`; before handing off, grep evidence files for absolute paths (home, system temp) and run
  `node --test test/e234-hygiene-scan.test.mjs` on the final HEAD; run `node scripts/lane-status.mjs --lanes e517`
  and check the last PASS evidence `covers:` lists every completed task id.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E517-01 | qa-engineer: write S1 (served coordinator SOP holds the parenthesis once, old form absent) and the S3 structure check (title = assertion = measured cap, one E517 history line) as new tests in `test/e517-*.test.mjs`; write the expected-red manifest | none | 2 | `test/e517-*.test.mjs` | — |
| T-E517-02 | qa-engineer (S2, S3 baselines): on a scratch copy with the Copy string applied, build, capture goldens and copy back only `skill-coordinator-monolith.txt`; set the teamwork bundle cap title (`:633`) and assertion (`:670`) to the measured size (probe 20177) with one E517 history comment line; no other cap or golden changes | T-E517-01 | 2 | `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` | — |
| T-E517-03 | sr-engineer (S1, S2, S3): replace the parenthesis in line 11 of `content/coord-03-core-fallback.md` with coord.lease-batch-stop byte for byte; `npm run build`; no test or golden edit; run the S3 command (which includes S2's `test/skill-manifest.test.mjs`) and the full suite | T-E517-02 | 1 | `content/coord-03-core-fallback.md` | — |

## Gate Summary

| gate | result |
|---|---|
| Visual State-Count Split | not triggered (no design file) |
| Geometric-Density Split | not triggered (non-design) |
| Parallel-Lane Cut | not triggered: one content line plus the two baselines it moves; serial within this lane |
| Scope Decision | single-feature (recorded on the routing write; gate not armed, mode no-design) |
| Resource Audit | zero external references |
| Question Batch | no-op: the ticket, ruling R1 and the probe settle wording, cap and golden; the test-ownership sequencing is decided above |
| Ambiguity | none |
| Cut-Approval | manifest tier (batch lane, approval cell empty); `cut_approved` is not set by PM; the coordinator writes it after the integrator's cut pre-review |
| Manifest-Tier Self-Attestation | no option choice, no needs-human-ruling item |
