# e566-e568-integrator-manifests

## Problem Statement
A fan-out manifest `specs/fanout-<feature>.md` is read until its last wave is confirmed done and never after,
but nothing ever deletes it, so closed manifests pile up under `specs/`. It cannot be deleted at its own
last-wave close (the conductor and Stage 6 still read it then). The next safe moment is when the integrator
writes the next manifest at Stage 1 step 6 of `content/skill-integrator.md`: by then the earlier feature's
conductor has finished with it, and its pending human decisions already went into that wave's final report
(ruling R14, `docs/discussions/2026-12-11-delete-specs-at-finish.md`).

## User Stories
- As an integrator starting a fan-out, I want Stage 1 to tell me to delete the closed manifests in the same
  commit as the new one, so that `specs/` holds only manifests still in use.
- As an integrator in a `"knowledge": "local"` workspace, I want to be told to delete the closed manifests from
  the primary checkout's `specs/`, so that the untracked manifests are cleaned up too.

## Acceptance Criteria
Ticket: docs/tickets/E568.md

Scenarios: S1, S2, S3. No `## Added during build` scenario at the cut.

S1 and S2 are covered by a new `test/e568-*.test.mjs` (qa-engineer names it) reading the served integrator
prompt's `## Stage 1` section (and the content file's Stage 1 step 6). S3 is a command scenario, run verbatim by
code-reviewer: `node --test test/e329-integrator-sop-followups.test.mjs test/e486-insertion-lane.test.mjs test/e285-integrator-session-handoff.test.mjs`.

Verified at the cut (pm, 2026-12-12), with the sentence below applied to a scratch edit of
`content/skill-integrator.md` and reverted afterwards:
- Slot: Stage 1 step 6, right after `start from the latest \`specs/fanout-*.md\`; do not hand-invent a layout.`
  (one space, same line) and before `Branch naming`. This keeps every existing pin: `test/e491-target-branch.test.mjs`
  (branch-naming sentence directly followed by the target line), `test/e443a-integrator-sop.test.mjs:64` and
  `test/e292-integrator-sop.test.mjs:91-99` (step 6 ends with the sister-repo sentence then the wave block),
  `test/e495-same-wave-deps.test.mjs:55-59` (step 6 anchors), `test/e482-integrator-test-impact.test.mjs:114`
  (six steps). No line is added, so no `file:line` reference in `docs/agent-map.md` moves.
- The integrator tests in the allowed paths, plus `test/e486-insertion-lane.test.mjs`,
  `test/e285-integrator-session-handoff.test.mjs`, `test/e226-integrator-sop-portable.test.mjs`,
  `test/e355-integrator-generic-wording.test.mjs` and `test/e437-repo-only-paths.test.mjs`: 124/124 pass with
  the scratch edit. Full-suite probe (`node scripts/test-lock.mjs -- npm test`) with the scratch edit: exit 0,
  5335 tests, 5332 pass, 0 fail, 3 skipped — no red test to list.
- `content/**` is not compiled (`dist/` has no `content/`); no `dist/` change.
- The sentence cites no repo-only path (`specs/fanout-*.md` and `specs/` are adopter paths the SOP already uses).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| integrator.stage1.step6.close-old | `In the same commit that writes the new manifest, after that copy, delete every other \`specs/fanout-*.md\` on the target branch whose status line reads \`狀態：已結案\`, and keep a manifest whose status line names a next wave; with \`"knowledge": "local"\`, delete the closed ones from the primary checkout's \`specs/\` instead.` | authored-here — meaning fixed by docs/tickets/E568.md Context and S1/S2 (ruling R14); `狀態：已結案` is the line `isManifestClosed` accepts |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The manifests on `main` today (separate cleanup, R4).
- The conductor, the launcher, `scripts/fanout.mjs`.
- Stage 6 of `content/skill-integrator.md` (unchanged).
- `docs/agent-map.md` (E569); `npm run check:agent-map` must stay exit 0.
- `test/e486-insertion-lane.test.mjs`, `test/e285-integrator-session-handoff.test.mjs`,
  `test/context-budget.test.mjs` (forbidden; must stay unchanged and green).

## Dependencies / Prerequisites
E568 does not depend on E567 (batch stop) or E566 (done). Test ownership (Constitution §2): qa-engineer writes
`test/e568-*.test.mjs` first and lists its reds in `qa_reports/expected-red_e566-e568-integrator-manifests.txt`;
sr-engineer never writes under `test/`. No existing test needs a re-baseline (probe above), so no
`## Added during build` scenario. Task size: each task touches at most 2 files. Scenario to task: S1 → T-E568-01,
T-E568-02; S2 → T-E568-01, T-E568-02; S3 → T-E568-02.
No design file (mode = no-design). Resource Audit: the ticket names only repo paths and the discussion record;
zero external references. No question for the human.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E568-01 | qa-engineer (S1, S2): add `test/e568-*.test.mjs` reading the served integrator prompt's `## Stage 1` (and the content file's step 6): it says to delete, in the commit that writes the new manifest, every other `specs/fanout-*.md` on the target branch whose status line reads `狀態：已結案`, keeps a manifest whose status line names a next wave, and with `"knowledge": "local"` deletes the closed ones from the primary checkout's `specs/`; the sentence sits after "do not hand-invent a layout."; list the reds in `qa_reports/expected-red_e566-e568-integrator-manifests.txt` | none | 1 | `test/e568-*.test.mjs` | — |
| T-E568-02 | sr-engineer (S1–S3): insert the Copy / Strings sentence into `content/skill-integrator.md` Stage 1 step 6 right after "do not hand-invent a layout." (one space, same line, no new line); Stage 6 unchanged; T-E568-01 reds turn green; the S3 command, `npm run check:agent-map` and the existing integrator tests stay green; no `dist/` change | T-E568-01 | 1 | `content/skill-integrator.md` | — |
