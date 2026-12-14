# e578-agent-map-citations

## Problem Statement
`docs/agent-map.md` cites `file:line` locations in files that tickets E572–E577 changed. Those merges moved
lines (for example `content/skill-integrator.md` old `:188` is now `:190`, and `tools/lane-launch.ts` shifted
throughout), and they changed behaviour that some map sentences describe: `--relaunch` now reopens a lane whose
`awaiting manual verification` tickets the human accepted (E575), a `--relaunch` / `--resume-ruled` made while
another run of the same manifest is running is queued instead of refused (E577), and `fanout check` reads a
lane's own ticket file from the branch and names the reason when it does not parse (E572).
`npm run check:agent-map` checks only that a cited line exists, so a shifted citation passes without notice
(ruling R11, `docs/discussions/2026-12-12-wave1-observations.md`).

## User Stories
- As a reader of the agent map, I want every citation into a file E572–E577 changed to point at the content it
  describes as merged, so that following a citation lands on the cited rule or code.
- As a reader of the agent map, I want no sentence to contradict the merged relaunch, queue and ticket-reader
  behaviour, so that the map stays a reliable description of how agc works.

## Acceptance Criteria
Ticket: docs/tickets/E578.md

- S1 — Citations match the merged code (device-or-person; the ticket stops at `awaiting manual verification`
  after code-reviewer PASS, per `docs/lane-protocol.md` §3 *待人工驗收*).
- S2 — Every citation resolves and the map stays under its cap (command; code-reviewer runs the ticket's
  Verification line verbatim).

### Work set (planner's inventory, for sr-engineer and code-reviewer)
Files E572–E577 changed, from the five `--no-ff` merges on `integ/wave1-observations` that reached `main`
(first-parent merges `9649ed25` = PR #352 and `a13e1bc6` = PR #353), each diffed against its first parent:

| merge | ticket | changed files a map citation can name |
|---|---|---|
| `8472f887` | E575 | `content/skill-integrator.md`, `docs/lane-protocol.md`, `scripts/lane-launch.mjs`, `tools/lane-launch.ts`, `docs/tickets/E575.md`, its spec and tests |
| `32d87185` | E572 | `tools/fanout-manifest.ts`, `docs/tickets/E572.md`, its spec and test |
| `3afa2cfb` | E573 | `scripts/capture-constitution-golden.mjs`, `docs/tickets/E573.md`, its spec and test |
| `63db187b` | E576 | `docs/lane-protocol-addendum.md`, `docs/tickets/E576.md`, its spec |
| `6bbbba02` | E574 + E577 | `content/const-15-core-tail.md`, `content/skill-integrator.md`, `docs/lane-protocol.md`, `tools/lane-launch.ts`, `docs/tickets/E574.md`, `docs/tickets/E577.md`, specs, tests and compose goldens |

Citations found into that set outside the generated blocks (69 backticked `path:N` spans on map lines 128–237,
counted at base `a13e1bc6`): `content/skill-integrator.md` (lines 128, 130, 170, 186, 214, 216, 218, 220, 221,
222, 224, 229, 230, 233, 237), `docs/lane-protocol.md` (129, 216, 218, 220, 221, 222, 230),
`tools/lane-launch.ts` (129, 130, 153, 170, 186, 214, 216, 224, 228, 231, 232), `tools/fanout-manifest.ts`
(130, 137, 228), `content/const-15-core-tail.md` (191, 193, 194). sr-engineer re-derives the list at build time
(any citation form, including a bare `:N` continuation after a path) and re-points each one to the line or range
holding the same content in the merged file. A citation whose content still sits at the cited line stays as is.

Sentences to check against the merged behaviour (change one only where the merged behaviour makes it wrong):
- Lane lifecycle, *Resume* (map line 216): "only a question stop with a `人類` ruling row" — E575 added the
  acceptance relaunch (`--relaunch` after a `驗收 <id>` row) and E577 queues a request made while a run of the
  same manifest holds the lock.
- Lane lifecycle worked case and invariants (map lines 224, 231–233): batch-stop finish, wave opening and the
  stopped-lane rule, against E575 / E577 changes in `tools/lane-launch.ts`.
- Manifest and spec readers (map lines 130, 137): `check --cut` and the lane's own ticket-file reader, against
  E572 (ticket read from the branch, unparsed ticket named).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; the change is to documentation citations and descriptive sentences only |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The Rulings index lines (map section `## Rulings index`, including the R5 / R8 lines for this record).
- Every other map sentence and citation, including citations into files E572–E577 did not change (for example
  `bin/agc-init.mjs`), and the `--abandoned`, manifest Instance and release 7a sentences (ticket E579, a later
  session of this lane).
- The generated blocks (`<!-- agent-map:generated:… -->`); E572–E577 changed no registry they are built from.
- E570, E571.
- Any file other than `docs/agent-map.md` (and lane bookkeeping). No test file: `test/**` is in this lane's
  禁止 column.

## Dependencies / Prerequisites
- Base `a13e1bc6` holds E572–E577 (merges listed above). Verified with `git log --first-parent main`.
- `docs/agent-map.md` is a shared generated artifact (`docs/lane-protocol-addendum.md` §2); wave 3 gives it to
  lane e578 only (manifest *所有權重劃*), so this lane may edit it.
- Map size at base: 48,129 bytes (cap 102,400).
- No external references (Resource Audit: no URL, Figma, mockup or outside ticket link in the ticket or the
  ruling).
- No design file; mode = no-design (Visual Structural Assertions omitted).
- Chain: pm → qa-engineer → sr-engineer → code-reviewer. qa-engineer is the required build entry
  (`tools/transitions.ts`: `pm:In_Progress` has no sr-engineer edge). Neither scenario names a test: S2 is
  verified by its command, S1 by a person. qa-engineer writes no test and records that (no test file may be
  created or edited in this lane). Feature mode, not bugfix: no reproduction manifest.
- After code-reviewer PASS the ticket goes to `stopped — awaiting manual verification` (S1 is
  device-or-person); the integrator does not merge until the human accepts.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E578-01 | qa-engineer: confirm S1 (device-or-person) and S2 (command) need no test; record no new test; check S2's command runs | none | 0 | — | — |
| T-E578-02 | sr-engineer: re-point every map citation into a file E572–E577 changed to the merged line; fix only sentences the merged relaunch / queue / ticket-reader behaviour makes wrong; S2 command exits 0 | T-E578-01 | 1 | `docs/agent-map.md` | — |
