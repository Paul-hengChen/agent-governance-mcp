# e521-install-pins

## Problem Statement
`docs/install.md` pins `#v4.0.0` in its ten install commands and prose lines while `package.json` and the README pins are at 5.0.0. The release script's bump step (`bumpVersionFiles` in `scripts/release.mjs`) rewrites only the README pins, and the check before `prepare` reads only `README.md`, so the install guide falls one release further behind every release. The release-engineer SOP names only the README pins, so the manual fallback has the same gap.

## User Stories
- As an adopter following the install guide, I want its commands to pin the current release, so that I install the version the README and CHANGELOG describe.
- As the release engineer, I want the bump step and the check before `prepare` to cover the install guide, so that the guide and the README move together and a release with a stale guide stops before it ships.

## Acceptance Criteria
Ticket: docs/tickets/E521.md

Scenarios: S1, S2, S3, S4, S5, S6 (the ticket file is the contract; no `## Added during build` scenario at cut time).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| stop.bump-install | `docs/install.md has no #v<old> install pin` (the `VERSION_INCOHERENT` detail from the bump) | authored-here — mirrors the existing README detail `README.md has no #v<old> install pin`; the ticket (S3) fixes only the class and that it names `docs/install.md` |
| stop.prepare-install-missing | `docs/install.md has no #v<X.Y.Z> install pin` | authored-here — mirrors `README.md has no #v${v} install pin` (S4 fixes class + file name) |
| stop.prepare-install-stale | `docs/install.md still pins #<prevTag>` | authored-here — mirrors `README.md still pins #${prevTag}` (S5 fixes class + file + `#v1.2.3`) |
| sop.artifact-pins | Artifact list names `docs/install.md` next to `README.md` as `#vX.Y.Z` install pins only | ticket E521 S6, ruling R5 |
| sop.step7-pins | step 7 names `docs/install.md` next to the README `#v<old>` → `#vX.Y.Z` pins | ticket E521 S6, ruling R5 |

Exact wording of the three stop details and the two SOP lines is an interface detail left to qa-engineer / sr-engineer within the scenario constraints above.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any other wording in `docs/install.md` (rewritten by E532 in wave 3).
- The release-commit staging lists (`docs/` is already stageable) and the release-notes install line (still taken from `README.md`).
- `package.json`, `package-lock.json`, `CHANGELOG.md` and every file outside the lane row's owned cell.
- Release bookkeeping (version bump, CHANGELOG entry, backlog done-mark): release-engineer / integrator, post-PASS.
- No new test reads `docs/install.md` or any other repo document: S1 is proven by the ticket's own command (run by code-reviewer), in line with the wave-2/3 direction (R10, R11) that tests do not read documents.

## Dependencies / Prerequisites
- Rulings R2–R5 of `docs/discussions/2026-12-07-install-pins-e521.md` (not reopened).
- Fan-out manifest `specs/fanout-install-pins-e521.md`, lane row e521 (wave 1, no dependency). `content/skill-release-engineer.md` is a shared generated input; only this lane touches it in wave 1. The SOP must stay ≤ 15000 bytes (`test/e394-release-sop.test.mjs`) and carry no version literal; no compose golden and no `test/context-budget.test.mjs` cap holds it.
- Resource audit: no external reference (no URL, Figma, JIRA or ticket outside the repo) in the ticket or the rulings — `external_refs` omitted.
- Chain: v5 — qa-engineer writes/updates tests first and writes `qa_reports/expected-red_e521-install-pins.txt`; sr-engineer implements without touching qa's tests; code-reviewer judges, runs the S1 command, writes PASS and completes the tasks. No architect hop: one script function, one pre-check and two doc edits, no new module or data model.
- No visual design: Visual Structural Assertions omitted (no `design/e521-install-pins.md`, mode = no-design).

## Red-test probe
Run 2026-12-07. Base tree (`3b36863d`, this worktree): `node scripts/test-lock.mjs -- npm test` → 5358 tests, 5355 pass, 0 fail, 3 skipped, exit 0.

After-change probe: a `git archive` scratch copy of the base with a draft of the change (the ten pins → `#v5.0.0`; `bumpVersionFiles` takes and rewrites `installText` and stops without a pin; `stepBumps` writes `docs/install.md`; `prePrepare` checks the install pins; SOP lines 27 and 43 name `docs/install.md`, SOP 14715 bytes) and no test edits, full `node --test test/*.test.mjs` → 62 fail, every one in an owned file:

| file | red tests | cause |
|---|---|---|
| `test/e394-release-sop.test.mjs` | 1 — `L:E67a README install pins only` | matches the two SOP lines word for word (R5); T-E521-03 re-pins it |
| `test/e405-release-runner.test.mjs` | 18 — `AC-R5 pure bump helpers…` (the unit test at the `bumpVersionFiles` call), and every test that runs `start`: AC-R1, AC-R2 (×2), AC-R3, AC-R4, `AC-R5 bumps…` (holds the whole-list status compare), AC-R6, AC-R7, AC-R8, AC-R14 (×2), AC-E1 (×2), AC-R11 (×2), AC-R13, AC-R10 | the template writes no `docs/install.md`, so the bump stops `VERSION_INCOHERENT`; the unit test passes no `installText`. T-E521-01 fixes the template and the unit test |
| `test/e394-release-script.test.mjs` | 35 — every test whose fixture reaches `prepare` past the pre-5 checks (AC-R10, AC-S1 ×2, AC-S2 ×2, AC-S3, AC-S5, AC-S6 ×3, AC-S7 ×5, AC-S9, L:E9, L:E14/E78/E80, L:E163, L:E297, L:E125c, L:E53, L:E60, L:E65, L:E71b ×2, L:E45/E46, L:E49, L:E50, E406 AC-E406-1/2/3/6/7, AC-S1 (E435)) | the template and `workTree` write no `docs/install.md`; T-E521-02 adds it |
| `test/e463-release-gh-checks.test.mjs` | 8 — E463-AC2 ×2, E463-AC3 ×2, E463-AC4 ×3, E463-AC5 | same fixture cause; T-E521-02 adds the file |

No file outside the owned cell went red; no forbidden-cell file, no compose golden, no `test/context-budget.test.mjs` cap. `test/e432-judge-report-checks.test.mjs` stays green (its fixtures stop before the new checks), as the manifest's reader test said. The probe run reported 11 skips against the base's 3; the extra skips are environment guards in the non-lane scratch copy, not reds. The 61 fixture reds are the manifest's "release fixtures" note at full width: they share one cause (no `docs/install.md` in the fixture) and clear with the fixture edits, not with per-test changes.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E521-01 | qa-engineer: S2, S3 in `test/e405-release-runner.test.mjs` — the release-runner template writes `docs/install.md` pinning the README version; the `bumpVersionFiles` unit test passes `installText` (whole-token `#v1.2.3` moves, `#v1.2.30` / `#v1.2.3.1` stay; no install pin → `VERSION_INCOHERENT` naming `docs/install.md`); the `start` whole-list status compare adds `docs/install.md`; a `start` with no `#v1.2.3` install pin stops `VERSION_INCOHERENT` naming `docs/install.md` and leaves none of the bumped files written | none | 1 | `test/e405-release-runner.test.mjs` | — |
| T-E521-02 | qa-engineer: S4, S5 in `test/e394-release-script.test.mjs` — fixture template and `workTree` write `docs/install.md` pinning the same version as the README; `prepare` with no `#v1.2.4` install pin stops `VERSION_INCOHERENT` naming `docs/install.md`; `prepare` with a leftover `#v1.2.3` install pin after tag `v1.2.3` stops `VERSION_INCOHERENT` naming `docs/install.md` and `#v1.2.3`; `test/e463-release-gh-checks.test.mjs` fixture template and `workTree` write `docs/install.md` the same way (no new assertion) | none | 2 | `test/e394-release-script.test.mjs`, `test/e463-release-gh-checks.test.mjs` | — |
| T-E521-03 | qa-engineer: S6 — re-pin `L:E67a` in `test/e394-release-sop.test.mjs` so the Artifact list and step 7 each name `docs/install.md` next to `README.md` as `#vX.Y.Z` install pins; write `qa_reports/expected-red_e521-install-pins.txt` listing every test red on the base tree plus the S1 command | T-E521-01, T-E521-02 | 1 | `test/e394-release-sop.test.mjs` | — |
| T-E521-04 | sr-engineer: S1 — the ten `#v4.0.0` pins in `docs/install.md` (the two prose lines included) become `#v5.0.0`; no other wording changes | T-E521-03 | 1 | `docs/install.md` | — |
| T-E521-05 | sr-engineer: S2–S5 — `bumpVersionFiles` takes the install-guide text, stops `VERSION_INCOHERENT` naming `docs/install.md` before any write when it has no whole-token `#v<old>` pin, and returns it rewritten; `stepBumps` reads and writes `docs/install.md`; `prePrepare` requires `#vX.Y.Z` in `docs/install.md` and no pin of the previous tag | T-E521-03 | 1 | `scripts/release.mjs` | — |
| T-E521-06 | sr-engineer: S6 — `content/skill-release-engineer.md` Artifact list and step 7 name `docs/install.md` next to `README.md`; SOP stays ≤ 15000 bytes with no version literal | T-E521-03 | 1 | `content/skill-release-engineer.md` | — |

## Scenario → task map
Each task is within the `task_size` budget (≤ 5 files / 300 lines). Each scenario has a test task and an implementation task: S1 → T-E521-03 (expected-red entry; the proof is the ticket command, no document-reading test) + T-E521-04; S2, S3 → T-E521-01 + T-E521-05; S4, S5 → T-E521-02 + T-E521-05; S6 → T-E521-03 + T-E521-06.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest; this lane is one ticket, serial inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — every behaviour is fixed by S1–S6 and rulings R2–R5; stop-detail wording is an interface detail for qa-engineer.
- Cut-Approval: batch lane, manifest tier; this cut has no option for the human to choose and no needs-human-ruling item.
