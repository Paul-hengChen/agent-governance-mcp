# e629-agent-map-citations

## Problem Statement

`docs/agent-map.md` cites files by line number, and its checker (`npm run check:agent-map`) only checks that a cited
file exists and that the cited line is not past its end, so a citation that drifts to the wrong line passes. Some
citations were already off by one before the 2026-12-20 documentation sweep, and the sweep's waves 1 and 2 (E624 to
E628) changed the line counts of several cited files. The human ruled (discussion
`docs/discussions/2026-12-20-doc-staleness-sweep.md`, R20, R21) that this ticket runs last, re-points every drifted
citation to the line that now holds the cited text, and deletes the Rulings index line about the release commit
deleting the release gate's own spec (agc no longer governs releases, per the index's R7 line).

## User Stories

- As an agent reading the architecture map before stating how agc works, I want each `path:N` citation to land on
  the text it names, so that I read the right line instead of a blank or a neighbouring one.
- As a maintainer, I want the Rulings index to list only rulings agc still enforces, so that the map does not
  describe a release process agc no longer governs.

## Acceptance Criteria

Ticket: docs/tickets/E629.md

Scenarios: S1, S2, S3, S4 (the ticket file is the contract; each carries its own verification line, run verbatim
from the worktree root).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no string is introduced or changed; only line numbers inside existing citations change, and one Rulings index line is deleted (`docs/tickets/E629.md` S3) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Edit scope

All edits are in `docs/agent-map.md`, outside the generated blocks (`<!-- agent-map:generated:* -->` …
`<!-- /agent-map:generated -->`). Method (ticket Context): for each citation, take the text it cited at the commit
before the sweep's first wave (manifest base `e82d03c0`, `git show e82d03c0:<path>`) and cite the line that holds
that text now; when the sweep changed that text, cite the line holding its replacement. Only the line number(s) in
the backticked citation change; no map wording changes.

Survey of the current tree (PM, 2026-12-21; sr-engineer re-runs it, the numbers below are a sizing aid, not the
contract):

1. **Drifted by the sweep** (text at the cited line differs between `e82d03c0` and now):
   - map line 117: `docs/ticket-format.md:267` (base text `| done | \`status: done\` |`).
   - map line 141: `docs/config.md:20` (base text ``## `.current/.config.json` ``; now line 21, S2).
   - map lines 177, 217: `CLAUDE.md:211` (base text `  pull-request workflow is governed by Constitution §6 and the`).
   - map line 218: `CLAUDE.md:216` (base text `Governance context is **invocation-scoped**: …`; now blank, S1).
2. **Wrong already at base** (named in the ticket Context; re-pointed to the text the map entry names):
   - `content/skill-qa-engineer.md:27` (blank, S1), `:51` and `:46` (map lines 131, 149); the hand-off step
     `7. **Hand off to sr-engineer**` is now line 50 (S2).
   - `tools/handoff-orchestrator.ts:276` (map line 130; `export const UPDATE_STATE_GATE_PIPELINE` is now 277, S2) and
     `:150` (map line 169; `const LEASE_TTL_MIN` is now 151, S2).
   - `tools/transitions.ts:316` (map lines 130, 190; blank, S1).
   - `tools/handoff-parse.ts:611` (map line 140; blank, S1).
3. **Text changed in place, citation still right** — `docs/lane-protocol.md:119` and `content/skill-integrator.md:102`
   (map line 200): the sweep replaced `sr-engineer` with `qa-engineer` on the same line, so the line holds the
   replacement and the citation stays.
4. **Rulings index** — delete the line
   `The release commit deletes the release gate's own spec — docs/discussions/2026-12-11-delete-specs-at-finish.md R15`
   (S3). No other index line changes.
5. **Generated blocks** — run `npm run agent-map` after the edits; it is expected to report no change to the
   generated blocks (the manifest records that E626 changed only comments in `tools/role.ts`). If it rewrites a
   generated block, keep the generator's output; if `check:agent-map` reports the blocks stale for a reason outside
   this lane's paths, stop and report (manifest note on line 26).
6. **`dist/`** — not affected (the map is not compiled); `npm run build` yields no `dist/` diff.

Every other citation whose cited line still holds its base text is out of scope (ticket: "citations whose cited
line is still right").

## Out of Scope

- Rewording any map entry; adding or removing citations; editing a generated block by hand.
- Every file other than `docs/agent-map.md`, including the cited files themselves, `scripts/check-agent-map.mjs`
  (making the checker compare text is not this ticket), `content/**`, `test/**`, `specs/fanout-*.md`,
  `docs/backlog.md`, `CHANGELOG.md`.
- Historical line citations of the map inside `docs/discussions/**` (records, not live references).

## Dependencies / Prerequisites

- E624–E628 merged into `main` (waves 1 and 2, PR #436 and #439); this lane starts from `main` `975b6c90`.
- No question batch: the only references are in-repo (ticket, discussion record, manifest); no external reference
  and no design file (`design:` empty), so `external_refs` is omitted and Visual Structural Assertions are omitted.
- No new test: every scenario is a command in the ticket file run against `docs/agent-map.md`; `test/**` is outside
  this lane's paths. qa-engineer records `qa_reports/no-new-test_e629-agent-map-citations.txt`.
- Expected red at cut time (PM survey 2026-12-21): S1 exits 1 (six blank-line citations), S2 fails (config 20 vs
  21, pipeline 276 vs 277, TTL 150 vs 151, qa hand-off 51 vs 50), S3 fails (count 1); S4 exits 0 today and must stay
  0.

Scenario coverage: S1 → T-E629-01, T-E629-02; S2 → T-E629-01, T-E629-02; S3 → T-E629-01, T-E629-02;
S4 → T-E629-01, T-E629-02.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E629-01 | qa-engineer: S1–S4 are command-verified doc scenarios, no new test (`test/**` outside lane); record `qa_reports/no-new-test_e629-agent-map-citations.txt` naming the four ticket commands and the expected-red set (S1, S2, S3 red; S4 green) | none | 0 | — |
| T-E629-02 | sr-engineer: re-point every drifted citation in `docs/agent-map.md` per Edit scope 1–2 (method: base `e82d03c0` text → current line), delete the R15 release-spec Rulings index line, run `npm run agent-map` (generated blocks by the generator only); S1–S4 commands exit 0, no `dist/` diff | T-E629-01 | 1 | `docs/agent-map.md` |
