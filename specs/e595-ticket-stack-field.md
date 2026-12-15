# e595-ticket-stack-field

## Problem Statement
E594 lets the `defaultStack` config key pick one stack pack for a whole workspace. A repository that holds, for
example, a Python server and a SwiftUI client needs a different stack per ticket (ruling R3: one ticket, one
stack; a ticket that would mix two is split). This ticket adds an optional `stack:` field to the ticket file, has
the ticket checker refuse a stack with no pack or a bad name, makes the active ticket's `stack:` win over
`defaultStack` on both SOP render paths, and has `agc feature start` copy the primary's workspace packs into a new
lane under the same condition as `.current/.config.json`.

## User Stories
- As an adopter with a mixed-stack repository, I want to write `stack: <name>` in a ticket file, so that the build and judge SOPs for that ticket carry that stack's method text.
- As a ticket writer, I want the ticket checker to report a `stack:` value that has no pack or is not a stack name, so that a typo is caught before a lane starts.
- As an integrator, I want a new lane to get the primary's `.current/stack-*.md` packs when `.current/` is git-ignored, so that the lane composes the same SOPs as the primary.

## Acceptance Criteria
Ticket: docs/tickets/E595.md

Scenarios: S1, S2, S3, S4, S5, S6, S7 (and any appended under the ticket's `## Added during build`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| check.stack-name | `stack <JSON-quoted value> is not a stack name (lower-case letters, digits and -, first a letter or digit)` | authored-here — mirrors the name rule wording of `docs/config.md` `defaultStack`; the value is JSON-quoted like E594's warning so any value stays on one line |
| check.stack-no-pack | `stack <JSON-quoted value> has no pack (no .current/stack-<value>.md in the workspace, no content/stack-<value>.md in the agc install)` | authored-here — names both places the ticket's change 2 lists; `<value>` in the paths is the plain value (only a value that passed the name rule reaches this check) |
| start.stack-copied | `agc feature start — copied .current/stack-<name>.md from the primary checkout (a snapshot; later changes there do not reach this lane)` | authored-here — same shape as the existing `.current/.config.json` copy line (`bin/agc-init.mjs`), per R20 "in the same way" |
| start.stack-copy-failed | `agc feature start — warning: could not copy .current/stack-<name>.md into the lane (<error message>) — the lane uses the built-in pack until it is copied by hand` | authored-here — same shape as the existing config copy-failure warning |
| tpl.stack-comment | `- stack: leave empty to use the workspace's defaultStack; otherwise the name of a stack pack (built in, or .current/stack-<name>.md).` | authored-here — template comment line in the style of the other field notes |
| doc.ticket-format-row | field `stack`, required `no`, what to write: "Leave it out or empty to use the workspace's `defaultStack`. Otherwise the name of the stack pack whose text fills the stack-specific steps of the build and judge guides for this ticket: lower-case letters, digits and `-`, first a letter or digit. The checker refuses a name with no pack, built in or in the workspace's `.current/`. One ticket, one stack: split a ticket that would need two." | authored-here — field-table row in the style of the `source` row; content from the ticket's change 1–2 and R3 |
| doc.config-ticket-wins | "- **A ticket's stack wins.** When the active ticket (the ticket file whose `id` matches the ticket id at the start of `active_feature`) has a `stack:` field, its stack is used instead of `defaultStack`; with no such field, no such ticket, or a ticket file that cannot be parsed, `defaultStack` applies." | authored-here — ticket change 4 |
| doc.config-new-lanes | "- **New lanes.** `agc feature start` copies the primary checkout's `.current/stack-*.md` files into a new lane under the same condition as `.current/.config.json`: only when the lane's `.current/` is git-ignored, and never over an existing file. A later edit in the primary reaches an existing lane only by hand." | authored-here — ticket change 5 / R20 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Pack content (E596 apple pack, E598 aws pack); the E594 slots and expansion rules.
- Slots for architect and release-engineer (E597).
- Re-syncing a pack edited in the primary into an existing lane (by hand only, documented).
- Any `content/**` change.

## Dependencies / Prerequisites
- E594 merged (`main` at `87b24766` holds `prompts/stack-manifest.ts`, `content/stack-default.md`, `defaultStack`).
- No `design/` file (mode = no-design; Visual Structural Assertions omitted). Resource Audit: the ticket, the
  discussion record and the manifest cite only repository paths; zero external references.
- Question Batch: none. Every open choice is an interface detail settled below under *Decisions* (no option offered
  to a human, no needs-human-ruling item).

## Decisions
Made at the cut by the PM; qa-engineer and sr-engineer follow them exactly.

- **D1 — no architect hop.** Three small, independent changes (ticket parser/checker, a stack-name lookup wired
  into the two existing E594 call sites, one copy loop in `agc feature start`); no new data model, no
  cross-cutting API. Interfaces are pinned below.
- **D2 — field.** `TICKET_FIELDS` gains `{ name: "stack", required: false, kind: "stack" }` as the last entry
  (after `source`); `TicketFieldKind` gains `"stack"`. Empty or absent = no stack (passes). A non-text value
  reports the existing `field "stack" must be text`.
- **D3 — name rule in the parser.** `parseTicketFile` reports `check.stack-name` when the trimmed value fails
  `isStackName` (`prompts/stack-manifest.ts`), and still sets `fields.stack` to the trimmed text, so the compose
  path receives the ticket's value and E594's not-found warning names it (a ticket that has a `stack:` field
  always decides the stack, as change 3 says).
- **D4 — pack check in the CLI.** `runCheckTicketsCli` (which has the workspace: its `cwd`, the directory it
  resolves the ticket directory from) reports `check.stack-no-pack` for a value that passed the name rule when
  neither `<cwd>/.current/stack-<value>.md` nor `<agc install>/content/stack-<value>.md` exists. The install's
  `content/` is located from `tools/ticket-file.ts`'s own module path the same way `prompts/build.ts` locates
  `CONTENT_DIR` (no import of `prompts/build.ts`, to avoid a build ↔ ticket-file import cycle). No file is read
  for a bad name. Both problems count toward exit code 1. `scripts/check-tickets.mjs` is unchanged.
- **D5 — the active-ticket lookup.** New export in `prompts/build.ts`, next to `loadStackPack`:
  `resolveTicketStack(workspacePath: string, activeFeature: string | undefined): string | undefined`. The ticket
  id is `resolveLaneName(activeFeature)` from `tools/lane-paths.ts` (unchanged; `LEGACY_LANE` = no id → undefined).
  It scans the `.md` files of `resolveTicketDir(workspacePath)` (`tools/config.ts`, unchanged) in sorted order
  with the checker's README exclusion, parses each with `parseTicketFile`, and takes the first whose `fields.id`,
  lowercased, equals the id; it returns that file's non-empty `fields.stack`, else undefined. No matching file, a
  missing directory, a read error, or a file whose field block does not parse (no `id` in `fields`) → undefined.
  Never throws. In a `knowledge: local` lane `resolveTicketDir(<lane worktree>)` already is the seeded copy, so no
  special case. **Placement is load-bearing:** `prompts/build.ts` already imports `tools/lane-paths.ts`, while a
  lane-paths import or a new export in `tools/ticket-file.ts` turns two forbidden tests red
  (`test/lane-paths.test.mjs` CALLERS2 importer allow-list, `test/e424-per-scenario-acceptance.test.mjs` AC11
  export shape) — see *Probe*. `tools/ticket-file.ts` therefore gains no runtime export and no lane-paths import
  (it may import `isStackName` / `stackPackFile` from `prompts/stack-manifest.ts`).
- **D6 — wiring.** Both render paths change only the `stackName` callback of their `expandStack` call:
  `resolveTicketStack(workspacePath, <active_feature>) ?? loadConfig(workspacePath).defaultStack`.
  `prompts/build.ts` passes the `state?.active_feature` it already parsed; `tools/role.ts` imports
  `resolveTicketStack` from `prompts/build.js` (it already imports `loadStackPack` from there) and reads
  `active_feature` inside the callback via `getActiveStorage().parse(workspacePath)` (any error → undefined), so a
  SOP without a slot token still reads nothing. Unchanged: name check, pack loading, warning (E594).
- **D7 — lane copy.** In `agc feature start`, right after the `.current/.config.json` copy block: for each regular
  file in the primary's `.current/` whose name matches `^stack-.*\.md$`, in sorted order, copy it into the lane's
  `.current/` with `COPYFILE_EXCL` only when the lane has no file at that path and
  `git check-ignore -q -- .current/<name>` in the lane exits 0; print `start.stack-copied` per copied file; a
  copy error other than `EEXIST` prints `start.stack-copy-failed` and does not abort. No primary `.current/` or no
  matching file → nothing printed.
- **D8 — docs.** `docs/ticket-format.md` field table gets `doc.ticket-format-row` after the `source` row;
  `templates/ticket.md` gets an empty `stack:` line after `source:` and `tpl.stack-comment` after the `source`
  note; `docs/config.md` `defaultStack` section gets `doc.config-ticket-wins` and `doc.config-new-lanes` as its
  last two Semantics bullets, and its key-table row keeps its text. `npm run check:md-tables` and
  `npm run check:agent-map` exit 0; when the map's cited lines move, sr-engineer runs `npm run agent-map` and
  commits the result.

## Tasks
| task | role | what | files (≤ 5) | scenarios |
|---|---|---|---|---|
| T-E595-01 | qa-engineer | Checker and template tests: S4, S5 (both values, problem lines name the value, exit 1), S6; re-baseline the e422 field-list pin to nine names with `source` and `stack` optional; write `qa_reports/expected-red_e595-ticket-stack-field.txt` | `test/e595-ticket-stack-field.test.mjs`, `test/e422-ticket-file.test.mjs` | S4, S5, S6 |
| T-E595-02 | qa-engineer | Compose and lane-copy tests: S1 (three SOPs, both paths), S2, S3 (all three fallback cases), S7 (ignored and not-ignored lane) in temp-dir fixtures built at runtime | `test/e595-ticket-stack-field.test.mjs` (or a second `test/e595-*.test.mjs`) | S1, S2, S3, S7 |
| T-E595-03 | sr-engineer | `stack` field, name-rule problem, CLI pack check (D2–D4); template line and comment; field-table row | `tools/ticket-file.ts`, `templates/ticket.md`, `docs/ticket-format.md` | S4, S5, S6 |
| T-E595-06 | sr-engineer | `resolveTicketStack` in `prompts/build.ts` (D5) and the two `stackName` callbacks (D6); `npm run build`; `npm run agent-map` if `check:agent-map` fails | `prompts/build.ts`, `tools/role.ts`, `dist/prompts/*`, `dist/tools/*`, `docs/agent-map.md` | S1, S2, S3 |
| T-E595-05 | sr-engineer | Lane copy of `.current/stack-*.md` (D7); `docs/config.md` bullets (D8); `check:md-tables` exit 0 | `bin/agc-init.mjs`, `docs/config.md` | S7 |

Chain (v5): pm → qa-engineer (T-E595-01, -02; tests and the expected-red manifest first) → sr-engineer
(T-E595-03, -05, -06; does not edit qa's tests) → code-reviewer (judges, runs S6's command
`node scripts/check-tickets.mjs templates/ticket.md`, writes PASS, `tw_complete_task`). Architect: no (D1).
Gate Summary: no option choice, no needs-human-ruling item. Release bookkeeping (version, CHANGELOG,
`docs/backlog.md`) is the integrator's / release-engineer's, not cut here.

## Probe
Run 2026-12-15, `npm run build` then `node scripts/test-lock.mjs -- npm test`.

- **Baseline** (this lane at `87b24766`, unchanged): 5423 tests, 5420 pass, 0 fail, 3 skipped, exit 0.
- **Prototype 1** (a detached scratch worktree of `87b24766` outside the repo, removed afterwards; nothing
  committed), with `resolveTicketStack` in `tools/ticket-file.ts`: 3 fail: `test/e422-ticket-file.test.mjs`
  (owned) plus two forbidden files: `test/e424-per-scenario-acceptance.test.mjs` (AC11, export shape of
  `tools/ticket-file.ts`) and `test/lane-paths.test.mjs` (CALLERS2, lane-paths importer allow-list). That placement
  was dropped, not re-baselined (forbidden files): D5 moves the lookup to `prompts/build.ts`.
- **Prototype 2** (the *Decisions* as written, D2–D8): 5423 tests, 5419 pass, **1 fail**, 3 skipped.
  `npm run check:agent-map` and `npm run check:md-tables` exit 0; the S2 lookup (`fixture-b` over `defaultStack`
  `fixture-a`), the no-id fallback and S6 (template with empty `stack:` exits 0) held in a smoke run.

Expected-red tests, file by file (all in the owned set; none in the forbidden set; no re-baseline outside the
ticket's allowed paths, so no `## Added during build` scenario is needed):

| file | test | why red | task |
|---|---|---|---|
| `test/e422-ticket-file.test.mjs` | `AC1 the exported field list names the eight documented fields and only source is optional` | `TICKET_FIELDS` gains `stack` (nine names, `source` and `stack` optional), as the ticket's test impact says | T-E595-01 |

Plus every new test in `test/e595-*.test.mjs` (T-E595-01, -02), red until T-E595-03, -05, -06.
`test/e422-ticket-format-doc.test.mjs` stays green (empty optional `stack:` in the template passes the checker).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E595 | Ticket field `stack:` picks the stack pack per ticket: field in `TICKET_FIELDS`, template and format doc; checker reports a stack with no pack or a bad name; the active ticket's `stack:` wins over `defaultStack` on both render paths; `agc feature start` copies `.current/stack-*.md` like `.current/.config.json` (tasks T-E595-01..03, -05, -06; T-E595-04 voided) | E594 | ~10 (plus `dist/`) | `tools/ticket-file.ts`, `templates/ticket.md`, `docs/ticket-format.md`, `prompts/build.ts`, `tools/role.ts`, `bin/agc-init.mjs`, `docs/config.md`, `docs/agent-map.md`, `dist/prompts/*`, `dist/tools/*`, `test/e595-*.test.mjs`, `test/e422-ticket-file.test.mjs` | — |
