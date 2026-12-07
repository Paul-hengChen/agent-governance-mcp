# Tests — e530-doc-reads-release-b (T-E530-01)

Ticket: `docs/tickets/E530.md`. Spec: `specs/e530-doc-reads-release-b.md`. Deletion-only feature: no new test, no red test.
Test commit: `c68c2629` (`test(e530): E530 T-E530-01 — drop document reads from release-b tests`).

## Scenario → Test Map

| scenario | verification | covered by |
|---|---|---|
| S1 — the owned test files read no document | command (`scripts/check-doc-reads.mjs` over the 12 files) | no test; the judge runs the command. Result here: exit 0 |
| S2 — every non-document assertion still runs and passes | command (`node --test` over the 12 files) + diff review | no test; the judge runs the command and reviews the diff. Result here: exit 0, 402/402 |

Both scenarios are `command` verifications, so no scenario test was written and no `Verification:` line was edited.

## Test-file placement

Dispatch brief branch: "edit in place; no new test file; delete a file only if it is left with no test". Every file keeps at least one test, so no file is deleted and no file is created.

## Per-file changes

Counts are static top-level `test(` calls (before → after). Runtime totals: 420 → 402 (runtime is 2 higher than the static sum because two files generate one extra test each; the deleted tests are all static).

| file | before → after | deleted tests | retitled | removed sole-use symbols |
|---|---|---|---|---|
| `test/release-staging.test.mjs` | 85 → 85 | none (26 single `assert.ok(HISTORY.includes(…))` lines + the AC4 `for (const old of …)` loop removed from 23 tests) | C13-AC5, D10-AC1/AC2, E53, E7-AC2 (exact spec titles) | `HISTORY`; header comment trimmed; AC4 comment → `// SOP: both stop classes are Escalation rows.` |
| `test/feature-lease.test.mjs` | 61 → 60 | `S2 [E394 re-pin AC-P10]: the history keeps the note that FEATURE_LEASE_HELD …` | S1, S3, S8, E13-AC6, E17-S2 (E9A-S1, E17-S4 titles unchanged) | `readReleaseHistory` + its comment; local `hist`, `m`, `noteMatch`, `noteBlock`, `ruleMatch`, `afterRule`, `fenceMatch`, `fenceBody` |
| `test/e394-release-script.test.mjs` | 68 → 68 | none | AC-R10 → `AC-R10 exit table: 42 distinct codes and ids, none exits 0, rows frozen, runner phases start and record (AC-S2)` | `ARCH`, `ARCH405`, `archRows`, `archRows405`; local `want`, `e394`, WHY comment |
| `test/e405-release-docs.test.mjs` | 5 → 1 | `AC-D1 (E435) release-cd sections, …`, `AC-D2 (E435) the PRECONDITION_NOT_PASS row …`, `AC-D4 CONTRIBUTING names the release workflow once`, `AC-D1 the doc agrees with the workflow file …` | AC-D2 → `AC-D2 the runner-only classes are the 11 codes 60–64 and 70–75` | `DOC`, `CONTRIB`, `RELEASE_CD_63/69/95` + comment, `section`, `tableRows`, `fs` import; header rewritten per spec, WHY paragraph removed |
| `test/e463-release-gh-checks.test.mjs` | 21 → 20 | `E463-AC6 docs/release-cd.md Manual fallback states doc.lookup_retry verbatim, after doc.gh_min` | E464-AC1 → `E464-AC1 MIN_GH_VERSION is 2.40.0` | `DOC`, `manualFallback`; local `section`, `named` |
| `test/e248-relative-mailbox-header.test.mjs` | 9 → 8 | `AC9 format spec rows synced` (+ its banner) | — | `__filename`, `ROOT`, `fileURLToPath` import; header AC1-AC9 → AC1-AC8 |
| `test/pixel-perfect-design-coverage.test.mjs` | 6 → 5 | `AC-6: v3.8.1 release entry is preserved in CHANGELOG (regression guard)` | — | header AC-1..AC-6/t6 → AC-1..AC-5/t5 |
| `test/pixel-perfect-visual-compare.test.mjs` | 8 → 7 | `AC-7: v3.8.2 release entry is preserved in CHANGELOG (regression guard)` | — | header AC-1..AC-7/t7; t8 → AC-1..AC-6/t6; t7 |
| `test/qa-visual-skill-split.test.mjs` | 9 → 8 | `AC-7: [3.13.0] CHANGELOG entry preserved (history-append-only regression guard)` | — | header AC-1..AC-7 → AC-1..AC-6 |
| `test/baseline-manifest-gate.test.mjs` | 43 → 39 | the four `AC-10: CHANGELOG.md …` tests (+ banner) | — | header AC-1..AC-10 → AC-1..AC-9, "AC-9/AC-10 version and CHANGELOG checks" → "AC-9 version checks" |
| `test/pixel-gate-attestation.test.mjs` | 52 → 48 | the four `AC-9: CHANGELOG.md …` tests (+ banner) | — | — |
| `test/visual-evidence-gate.test.mjs` | 51 → 51 | none | AC-4 → `AC-4: SCOPE_DECISION_REQUIRED hint in tools/handoff-orchestrator.ts carries the expected text verbatim` | local `specMd`, the `(1)` comment and assertion; WHY comment trimmed to the impl half |

Totals: 18 tests deleted, 13 retitled, 0 files deleted, 0 files created. [S2-literal] keeps per the spec: feature-lease E17-S2 `skill.includes("\`specs/release-sop-history.md\`")` (operand is `content/`); e394 AC-R10 Set/frozen/RUNNER_PHASES assertions; e405 AC-D2 `want` length + codes; e463 E464-AC1 `MIN_GH_VERSION`; visual-evidence-gate AC-4 `assembled` assertions (messages byte-unchanged).

Left untouched by design: `test/fixtures/e463/doc-paragraphs.json` is now unused (outside allowed paths; follow-up for the coordinator). The comment in feature-lease above `relayHardRule` that names `specs/release-sop-history.md` is not a read and the spec does not list it.

## Open Interface Details

None: every retitle and comment trim is fixed by the spec's Copy / Strings table and per-file list.

## Red Reasons

None. Deletion-only: there is no new or updated scenario test, so the expected-red list is empty.

## Runs

- Baseline (HEAD `98ad1e15`, before edits): `node --test` over the 12 files — 420 tests, 420 pass.
- S1 (after commit `c68c2629`): `node scripts/check-doc-reads.mjs <12 files>` via the ticket command — exit 0, no output.
- S2 (after commit `c68c2629`): ticket command — exit 0; `# tests 402`, `# pass 402`, `# fail 0`.
- `npm run build`: exit 0; `git status` shows no `dist/` change.
- CI runnability: both commands headless, no interaction.
