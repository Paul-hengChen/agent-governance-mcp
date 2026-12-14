# e587-shipped-pointers

## Problem Statement
`content/**` ships to every adopter, and the `tw_index_prd` argument error is shown to every user, yet seven
lines in them name concrete files under this repository's `specs/` and `research/` folders
(`specs/release-sop-history.md` and four `research/*.md` files). An adopter's repository has none of these
files, and E586 (wave 2) deletes them here too, so every pointer leads nowhere. Ruling R6 of
`docs/discussions/2026-12-14-specs-research-cleanup.md` deletes the pointers and keeps the text around them.

## User Stories
- As an adopter's agent reading a shipped SOP, I want no pointer to a file my repository does not have, so that I do not spend a tool call looking for it.
- As a user who passes an unknown `embedding_model`, I want the error to tell me what is allowed and how to ask for more, without naming a file I cannot open.
- As a maintainer of this repository, I want the tests that pinned the old pointers to pin the new text, so that a pointer cannot come back unnoticed.

## Acceptance Criteria
Ticket: docs/tickets/E587.md

Scenarios: S1, S2, S3, S4. (`## Added during build` is empty at the cut.)

Chain (v5, batch lane): qa-engineer moves the pins first and writes
`qa_reports/expected-red_e587-shipped-pointers.txt` (if nothing is expected red, the file says so); sr-engineer
makes the edits below and never edits qa's tests; code-reviewer judges, runs S1 and S4's commands verbatim, writes
PASS and `tw_complete_task`. No scenario needs a device or a person.

### Edits (exact; every other byte unchanged)

| # | file:line | before (substring) | after |
|---|---|---|---|
| E1 | `content/skill-release-engineer.md:107-108` | the blank line 107 and the line ``Incident history, backtests and the reasons behind these rules: `specs/release-sop-history.md`.`` | both lines removed; the file ends with the Escalation Routes row whose situation cell is ``host-killed phase at the `fix_try` cap``, followed by one `\n` (S2's "last line is the last row of the table") |
| E2 | `content/constitution-rationale.md:12-14` | ``> Primary sources: `research/visual-fidelity-retrospective-2026-06-05.md` `` / ``> (the false-PASS retrospective), `research/process-retrospective.md` (the Language-step`` / ``> token/cost retrospective), and the inline `<!-- rationale -->` notes already in`` | one line ``> Primary source: the inline `<!-- rationale -->` notes already in``; line 15 (``> `content/const-*.md` and the skill files.``) unchanged |
| E3 | `content/skill-design-auditor.md:27` | ``<!-- rationale:start --> (`research/mode-feature-process-retrospective.md` §四#7: toggle ON had two Figma variants`` | ``<!-- rationale:start --> (toggle ON had two Figma variants`` (rest of the fence unchanged) |
| E4 | `content/skill-design-auditor.md:55` | ``P1 was reopened for lack of it (see `research/mode-feature-process-retrospective.md` §四#2).<!-- rationale:end -->`` | ``P1 was reopened for lack of it.<!-- rationale:end -->`` |
| E5 | `content/skill-design-auditor.md:62` | the whole line ``<!-- rationale:start -->(Method and rationale: `research/figma-baselines.md`.)<!-- rationale:end -->`` | line removed; line 61 (`Record the resulting node-id list …`) is followed directly by the `   - **Server-enforced at PASS` bullet |
| E6 | `content/skill-pm.md:104` | ``(a layered-geometry root cause<!-- origin:start -->; see `research/process-retrospective.md`<!-- origin:end -->).`` | ``(a layered-geometry root cause).`` |
| E7 | `tools/registry.ts:676` | ``RCE chain — see research/xenova-reachability.md).",`` | ``RCE chain).",`` |
| E8 | `tools/registry.ts:651` (comment) | ``// Xenova-org-hosted models are trusted; see research/xenova-reachability.md.`` | ``// Xenova-org-hosted models are trusted.`` |

E8 is required by S4's own verification command, not a widening: tsc keeps comments (no `removeComments` in
`tsconfig.json`), so this comment compiles to `dist/tools/registry.js:574` and S4's
`!s.includes('research/xenova')` fails while it stays. `tools/registry.ts` is in the ticket's allowed paths, the
edit is inside one line, and the comment names a `research/` file (R5 covers only comments that point at
`specs/`). The ticket's Out of Scope (comments pointing at specs) is untouched.

Line-number invariants (agent map citations): `content/skill-design-auditor.md` 1–30, `content/skill-pm.md`
1–97, `content/skill-release-engineer.md` 1–52 and `tools/registry.ts` 1–676 keep their line numbers. E3, E6, E7,
E8 edit inside a line; E1, E4/E5 and E2 remove or edit lines only after those ranges (or in a file the map does not
cite). `npm run check:agent-map` exits 0; `docs/agent-map.md` is not touched and `npm run agent-map` is not run.

### Test pins that move (qa-engineer)
- `test/e394-release-sop.test.mjs:303-309` AC-P8 — no line names `release-sop-history`; the last line of the SOP (after `trimEnd`) is the `host-killed phase at the \`fix_try\` cap` row (S2). The no-sha / no-version assertions stay.
- `test/feature-lease.test.mjs:1366-1371` E17-S2 — re-pin to the absence of `specs/release-sop-history.md` in the SOP (S2).
- `test/e439-rationale-fenced-stories.test.mjs:41-50` — sites 6 and 7 carry the story without the citation (E3, E4 text); site 8 becomes an assertion that the figma-baselines fence and `research/figma-baselines.md` are gone and that line 61's `Empty-shell guard … selected node.` rule still stands (S3). AC-E439-3 at `:106-109` keeps the site-8 line-shape assertion (`…selected node.\n   - **Server-enforced at PASS`), now with no fence in between; its comment is updated.
- New S3 assertion for `content/skill-pm.md`: the Geometric-Density rationale fence still holds `layered geometry defects mask each other` and `(a layered-geometry root cause).`, and no `research/` in it (S3).
- `test/e437-repo-only-paths.test.mjs` asserts absence only: unchanged (forbidden path).

### PM probe (2026-12-14)
E1–E8 applied to a scratch copy of HEAD `1e05b74f` (`git archive`, edits by script, never in this worktree), then
`npm test` there (exit 1, 8 reds, listed below). S1 and S4's commands on the probe copy: both exit 0;
`npm run check:agent-map` exit 0.

PM probe reds (full suite on the scratch copy with E1–E8 and no test change: 5392 tests, 8 fail, all in this lane's owned test files; no forbidden file red): `test/e394-release-sop.test.mjs` AC-P8; `test/feature-lease.test.mjs` E17-S2; `test/e439-rationale-fenced-stories.test.mjs` AC-E439-1 and AC-E439-2 for sites 6, 7 and 8 (6 tests). After the build, only `dist/tools/registry.js` and `dist/tools/registry.js.map` changed; `npm run check:agent-map` exit 0.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| registry.embedding_model.error | `embedding_model must be one of: <allowlist>. Open an issue to request additions (the allowlist guards against the protobufjs RCE chain).` | `docs/tickets/E587.md` Context (`tools/registry.ts:676` bullet: the clause goes, the rest stays) |
| rationale.primary-source | `> Primary source: the inline \`<!-- rationale -->\` notes already in` | `docs/tickets/E587.md` Context (`constitution-rationale.md:12-13` bullet); `Primary source` singular authored-here — one source remains |
| auditor.site6.story | `(toggle ON had two Figma variants but was compressed into one, producing an incorrect implementation)` | `docs/tickets/E587.md` Context (`skill-design-auditor.md:27` bullet) |
| auditor.site7.story | `P2 was saved by this behaviour; P1 was reopened for lack of it.` | `docs/tickets/E587.md` Context (`skill-design-auditor.md:55` bullet) |
| pm.geometric-density.story | `(a layered-geometry root cause).` | `docs/tickets/E587.md` Context (`skill-pm.md:104` bullet) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Placeholder paths such as `specs/<feature>.md` and `research/<topic>.md` (they describe current role outputs).
- Code and test comments that point at `specs/` (R5), e.g. `test/e130-lane-default.test.mjs:242`, `test/render-structure.test.mjs:128,199`, `test/e439-rationale-fenced-stories.test.mjs:10`.
- Deleting the `specs/` and `research/` files themselves (E586, wave 2); `docs/` pointers (E588).
- `docs/agent-map.md`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs` (content only shrinks; caps are upper bounds), `test/e437-repo-only-paths.test.mjs`.
- Release bookkeeping (version, CHANGELOG, `docs/backlog.md` done-mark): integrator / release, not this lane.

## Dependencies / Prerequisites
- None blocking; wave 1, no `depends_on`. Fan-out manifest `specs/fanout-specs-research-cleanup.md` (e587 row), base `fda5797e`; this branch is at `1e05b74f` (manifest commit on top).
- No design file; Visual Structural Assertions omitted (mode = no-design).
- External references: none (the ticket and ruling are in-repo).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E587-01 | qa-engineer: S2, S3 — move the pins: e394 AC-P8 (no history pointer, last line is the Escalation Routes row), feature-lease E17-S2 (pointer absent), e439 sites 6/7 story text without citation, site 8 → fence and `research/figma-baselines.md` absent with the rule intact, AC-E439-3 site-8 line shape with no fence, plus a skill-pm Geometric-Density story assertion; write `qa_reports/expected-red_e587-shipped-pointers.txt` | none | 3 | `test/e394-release-sop.test.mjs`, `test/feature-lease.test.mjs`, `test/e439-rationale-fenced-stories.test.mjs` | — |
| T-E587-02 | sr-engineer: S1, S2, S3 — edits E1–E6 in the four content files, every other byte unchanged; map-cited line ranges do not move; run S1's command (exit 0) and the three moved test files green | T-E587-01 | 4 | `content/skill-release-engineer.md`, `content/constitution-rationale.md`, `content/skill-design-auditor.md`, `content/skill-pm.md` | — |
| T-E587-03 | sr-engineer: S1 (closing), S4 — edits E7 and E8 in `tools/registry.ts` (lines 1–676 do not move), `npm run build` (only `dist/tools/registry.js` and `.js.map` change), S4's command exit 0, `npm run check:agent-map` exit 0 (never `npm run agent-map`: the map is a forbidden file; the integrator checks it after merge), full suite green via `node scripts/test-lock.mjs -- npm test` with a clean tree | T-E587-02 | 3 | `tools/registry.ts`, `dist/tools/registry.js`, `dist/tools/registry.js.map` | — |
