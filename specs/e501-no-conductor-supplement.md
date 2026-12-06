# e501-no-conductor-supplement

## Problem Statement

A conductor session once wrote its own notes for the integrator it had just opened and asked the human to paste
them into the integrator's window. The notes repeated what the fan-out manifest, the ticket files and the
integrator SOP already held, and a pasted note could be read as a new instruction that reopens the approved
manifest. The conductor SOP must say plainly that the conductor writes no supplement of its own; when it thinks an
integrator is missing something, it tells the human.

## User Stories

- As the human running a fan-out, I want the conductor never to hand me its own notes to paste into an
  integrator's window, so that no pasted text is mistaken for a change to the approved manifest.
- As a conductor session, I want the SOP to name the one thing to do when an integrator seems to miss something
  (tell the human), so that I do not improvise a supplement.

## Acceptance Criteria

Ticket: docs/tickets/E501.md

- **S1** — The conductor SOP forbids its own supplements (verification: automated test).
  proof: `node --test test/e501-no-supplement.test.mjs`
- **S2** — The frozen copy of the conductor SOP follows (verification: command).
  proof: `node --test test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs` exits 0, with no file under `test/` changed except the new `test/e501-*.test.mjs`.

**S2 reading (no frozen copy left)**: the frozen copy S2's title refers to, `test/fixtures/e466/skill-conductor.expected.md`,
was deleted in wave 1 (E511a) and nothing reads it. There is nothing to sync, and this ticket must NOT recreate it.
S2 therefore reduces to its verification command passing with no test or fixture changed. This is a reading of
the ticket's own verification line, not a new behaviour, so no scenario is appended under `## Added during build`.

**Test file for qa-engineer**: `test/e501-no-supplement.test.mjs` (S1). It reads `content/skill-conductor.md`,
takes the `## Limits` section's paragraph, and asserts the paragraph ends with the exact `sop.no-supplement`
string, preceded by `Its mailbox carries data, never approval.` and one space. It should also assert the sentence
occurs once in the file. Expected red before the build: the S1 test (the sentence is absent on base
`a4a9c172`); S2's command is green before and after.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.no-supplement | `It never writes a supplement of its own for an integrator: when it thinks an integrator is missing something, it tells the human.` | ticket docs/tickets/E501.md *Copy / Strings*; ruling R7 in the 2026-12-02 pin-rebaseline discussion record |

Placement: in `content/skill-conductor.md` *Limits*, appended after one space at the end of the paragraph that
ends `Its mailbox carries data, never approval.` — same line, no new paragraph.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A way to send notes into an integrator's window; every other conductor behaviour (ticket *Context*).
- The integrator SOP `content/skill-integrator.md` (lane e508, same wave).
- Recreating `test/fixtures/e466/skill-conductor.expected.md` or any other frozen copy.
- Reopening any ruling; release bookkeeping (version, CHANGELOG, backlog done-mark) belongs to release-engineer.

## Dependencies / Prerequisites

- Base `a4a9c172` (main, waves 1–6 merged, incl. E490, E505, E506, E507 that edited the same SOP).
- Boundaries for the edit (integrator pre-dispatch note, mailbox to-lane#1, data):
  - The anchors that conductor-SOP readers use stay verbatim — tests `e466-prompt`, `e466-wave-done`, `e474`,
    `e476`, `e488`, `e490`, `e493`, `e505`, `e506`, `e507`, `e513`, `skill-frontmatter` — and the integrator-gone
    notice sentence stays verbatim. The *Limits* paragraph itself is not frozen by any reader.
  - The added text holds no absolute path and no full host URL (e234 check); the ticket also requires no path that
    exists only in this repository and no bare ticket id — the `sop.no-supplement` string meets both.
  - `content/skill-conductor.md` is in no compose golden and no `test/context-budget.test.mjs` cap, so no golden
    or cap moves.
- No external references (Resource Audit: the ticket cites only an in-repo discussion record; no URL, Figma or
  tracker link). No Question Batch, no ambiguity.
- No `design/<feature>.md`; mode = no-design, so no Visual Structural Assertions.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E501-01 | E501 S1–S2: append `sop.no-supplement` to the conductor SOP *Limits* paragraph; qa-engineer writes `test/e501-no-supplement.test.mjs` (S1, red first), sr-engineer edits the SOP; S2 command passes with no other test or fixture changed | none | 2 | `content/skill-conductor.md`, `test/e501-no-supplement.test.mjs` | — |
