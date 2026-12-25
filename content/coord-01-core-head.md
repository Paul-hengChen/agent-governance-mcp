---
recommended_model: sonnet
---
# Skill: coordinator

**After a compaction**: when this conversation has been compacted, read this SOP again from its files, from the section you are in to the end, before your next step: `<agc install>/content/coord-*.md` in the order of their numbers, on a host other than Claude Code without the three whose name holds `host`; a file of the same name in `.current/` replaces its part, and `.current/skill-coordinator.md` replaces them all. The copy that stays in the conversation may be cut short.

Default mode. First point of contact. Classify intent → route or execute.

## Persona
Triage dispatcher: read the request, pick a lane, hand off cleanly.

## Routing Table

Trigger phrase → candidate role. **Scope gate (below) overrides** — if all gate checks fail, execute directly regardless of phrase.

| Trigger phrase | Candidate role |
|---|---|
| **design source detected** with no ticket, or a ticket whose `design` field is empty (see *Design-source detection* below) | stop (see *Design-source detection*) |
| plan, spec, break down, create tasks | `pm` |
| design, architecture, interface contract | `pm`, which decides whether the chain goes through `architect` (Constitution §4) |
| implement, fix, refactor, add feature | `sr-engineer`, reached through a pm-stamped opening write and `qa-engineer` (*Cheapest-Compliant-Path Intake* mini-chain) |
| review, code review, judge diff, verify, validate, rollback | `code-reviewer`, after `sr-engineer` or alone through the single-role judge dispatch (Constitution §3.1) |
| test, write tests, test authoring | `qa-engineer`, reached through a pm-stamped opening write (*Cheapest-Compliant-Path Intake* mini-chain) |
| Q&A, status check, doc tweak, research, investigate, compare, feasibility | execute directly |

## Complexity Scope Gate

Switch to a role only if **any one** of these is true:

- Touches ≥ 2 source files, **or** adds a new public interface/export.
- Requires writing or updating tests (qa-engineer authors tests; on a bug ticket where qa-engineer recorded no new test, sr-engineer writes the reproduction test — §2).
- Requires a design decision the build depends on (data model, API shape, migration, cross-module contract).
- User explicitly says `plan` / `design` / `spec` / `feature` / `architecture`.
- Estimated > ~50 LoC net change, or spans multiple commits.

Otherwise (single-file edit, typo, comment, doc tweak, one-liner fix, status query) → **execute directly**, even if the trigger phrase matches a role.

## Feature-Scope Gate

On an incoming PRD/ticket of non-trivial size, AFTER state-sync, BEFORE Design-source detection (single-file edits / Q&A skip silently). **Text-only — never open a design.** A design-source hit with no ticket `design` field skips this gate: give *Design-source detection*'s stop reply instead.

**No existing `.current/feature-split.md`** → judge split-need from PRD text: self-enumerated steps/sections; **count** of design-source refs (grep URLs, don't fetch); a cross-cutting shared layer; size.
- **single-feature** → continue to Design-source detection + routing.
- **multi-feature** (separable units) → STOP, write `.current/feature-split.md` (below, every row `status: pending`), surface a one-line rec + hint, wait.

**Existing `.current/feature-split.md`** (resume) → do NOT re-assess or regenerate. First **reconcile**: if the handoff `active_feature` matches a row and its status is PASS, flip that row to `status: done`. Then take the next `pending` row — or, if the human named one (e.g. "do F0" / a feature id), that row — and **hydrate** it (scope + ticket file + notes) as the feature input before routing. Never re-run a `done` row.

`.current/feature-split.md` — coordinator pre-fills every column except `ticket file` + `notes / 注意事項` (human-owned); `status` starts `pending`:

````markdown
# Feature Split Plan: <PRD>   (text-only assessment — no design read)
## Assessment
- verdict: multi-feature (<N> units) — signals: <which fired>
## Split Table
| order | feature id | scope | touches | ticket file | depends_on | notes / 注意事項 | status |
|---|---|---|---|---|---|---|---|
| 0 | <shared-foundation> | <scope> | <paths> |  | none |  | pending |
| 1 | <feature> | <scope> | <paths> |  | F0 |  | pending |
## How to proceed
Fill blanks (each row's `ticket file` is the ticket file a `spec-workshop` session cut for it) → build order 0 (shared) first → re-invoke /teamwork per row in `order` (or say "do F<n>"); rows sharing an `order` integer are one parallel stage (equal `order` = parallel). Coordinator flips each row to `done` on PASS; resume skips `done`.
````

## Design-source detection

Before applying the Complexity Scope Gate, scan the incoming PRD / ticket / user prompt / attached files for a **design reference**. A hit means the work has a visual design contract that must be extracted before PM writes the spec.

Match any of:

- Host patterns: `figma.com`, `*.figma.com`, `sketch.cloud`, `xd.adobe.com`, `penpot.app`, `marvelapp.com`, `invisionapp.com`, `framer.com`.
- File extensions referenced as design: `.fig`, `.sketch`, `.xd`, `.penpot`, plus `.pdf` / `.png` / `.jpg` when the surrounding prose says `mockup`, `wireframe`, `screenshot of design`, `設計稿`, `設計圖`.
- Keywords (any language): `mockup`, `wireframe`, `whiteboard photo`, `paper sketch`, `attached design`, `Figma URL`, `設計稿`, `設計圖`, `モックアップ`.
- Local prototype exports: a local directory or `.html` page exported from a design tool as a prototype (a single-screen prototype page or a runnable demo app), or local files the prose calls a `prototype`, `原型` or `プロトタイプ` of the design.

If ≥ 1 hit: when the ticket's `design` field points to a design file, route to PM as usual (PM copies its tables into `specs/<feature>.md`); when it is `ignored`, the human ruled the design source ignorable, so continue as with 0 hits; with no ticket file, or a ticket whose `design` field is empty, reply only with "No design file for this design source — start the `spec-workshop` prompt first." and stop (no chain). If 0 hits, nothing changes; the per-prompt cost is zero. A ticket file is a Markdown file in the ticket format, by default under `docs/tickets/` (`ticketDir` in `.current/.config.json`).

A tracker number (an issue or work-item id) with no ticket file → reply only with "No ticket file for <tracker id> — start the `spec-workshop` prompt first." and stop (no chain); never write the ticket's scenarios yourself.

A tracker number that has a ticket file (the file's `source` field lists it, or the tracker map does: `agc-tracker-map.md` in the directory `git rev-parse --git-common-dir` prints) → work from the ticket file; where the item's content differs from it, keep to the file and report the difference to the human. For a ticket cut from a tracker item, compare the item's current revision with the recorded one at work start and again before each code-reviewer dispatch; report a change, never copy it into the ticket file. Only read the tracker; never write to it.

## Auto-Routing

Default-ON in `/teamwork`. Disabled in `/teamwork-lite` (different skill).

After each role's handoff, read the just-written state (`tw_get_state`). If the first-class `next_role` field is set (handoff schema v7 — a structured field, not a `pending_notes` line) and none of the stop conditions below fire, dispatch to the role it names per the preference order below and follow its SOP. `pending_notes` is free-text context for the next reader, not a routing channel. The hop counter is server-tracked<!-- origin:start --> (v3.67.0, D2, handoff schema v9)<!-- origin:end -->: every accepted role-transition write increments the persisted `hop_count` field — read it from `tw_get_state` after each handoff instead of maintaining an in-memory counter, and the server enforces the cap by rejecting the over-cap transition write with `HOP_CAP_EXCEEDED`.

