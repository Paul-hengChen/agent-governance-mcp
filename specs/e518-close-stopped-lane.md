# e518-close-stopped-lane

## Problem Statement

`node scripts/lane-launch.mjs <manifest> --close-finished` skips a finished lane when any of its tickets reads
`stopped — …` in the lane worktree, and prints nothing for it. After a person verifies a `device-or-person`
scenario, the integrator marks the ticket `done` on the integration branch only, so the worktree copy keeps reading
`stopped — awaiting manual verification` and the lane's window stays open until the human closes it by hand (wave 8
of `specs/fanout-merged-waves.md`, lane e515). E518 makes the close pass read the same tickets on the manifest's
integration branch (or, under `"knowledge": "local"`, in the primary checkout) and close the window only when every
one of the lane's tickets reads `done` there; any lane it keeps because a ticket is stopped prints one line.

## User Stories

- As the human running a fan-out, I want `--close-finished` to close a stopped lane's window once its tickets are
  marked done on the integration branch, so that I do not close it by hand before `agc feature finish`.
- As the human, I want a line for each lane the pass keeps because a ticket is stopped, so that a window left open
  is explained instead of silent.
- As an adopter with `"knowledge": "local"`, I want the same rule to read the primary checkout's ticket files, so
  that the behaviour matches where my tickets live.

## Acceptance Criteria

Ticket: docs/tickets/E518.md

S1, S2, S3, S4, S5, S6, S7, S8.

S1–S6 and S8 are `Verification: automated test`; S7 is `Verification: command npm run build && node --test
test/e465-window.test.mjs test/e468-close-window.test.mjs test/e465-config.test.mjs test/e507-iterm-timeout.test.mjs
test/e515-handover.test.mjs test/e466-wave-done.test.mjs`. No `device-or-person` scenario.

## Design decisions (no architect hop; binding on qa-engineer and sr-engineer)

Recorded under the batch lane rule (the role decides and records; each follows from a ruling R2–R9 of
`docs/discussions/2026-12-06-wave8-followups.md`; none is an option for the human).

1. **One module.** All behaviour lands in `tools/lane-launch.ts` (rebuilt into `dist/tools/lane-launch.*`), in the
   close pass (`LaneLauncher.close`, `tools/lane-launch.ts:651-662`). `scripts/lane-launch.mjs`, the conductor and
   the integrator SOP do not change. `integrationBranchOf` may be imported from `./fanout-handoff.js` (no import
   cycle: `tools/fanout-handoff.ts` does not import `lane-launch`), or the manifest's base line parsed the same way.
2. **When the second read runs.** Only for a lane that today would be skipped: status `finished`, window not
   recorded closed, worktree present, and at least one worktree ticket `stopped — …`. A lane with no stopped ticket,
   or whose worktree is gone, is closed exactly as today (no second read, no `kept` line).
3. **Close condition (R9).** The window is closed only when every one of the lane's ticket ids reads exactly `done`
   on the second read. `not started`, `stopped — …`, any other status, a missing id, an unreadable ref or file, or a
   manifest with no `integration branch:` line keeps the window and prints `kept <lane> — ticket stopped` on
   standard output (`deps.out`). The run still exits 0.
4. **Which ref (R5).** The local branch `<name>` is read first; `origin/<name>` is read only when the local branch
   does not exist. No `git fetch`. A local branch that exists but reads `not started`, stopped, or lacks the id does
   not fall through to `origin` — it keeps the window (S5 second case, S8).
5. **How a ticket is found on a ref.** The same rule as `laneTicketStatuses` (`tools/lane-launch.ts:300-311`):
   every `.md` file except `readme.md` in the ticket directory (`ticketDirRel`, resolved from the primary) is parsed
   with `parseTicketFile` and matched by its `id` field, not by file name. Git reads go through `deps.git`
   (`GitRunner`) in the primary — e.g. `git ls-tree --name-only <ref> -- <dir>/` and `git cat-file blob
   <ref>:<path>` (precedent `tools/conductor.ts:310-320`); the exact git argv is sr-engineer's choice.
6. **Local knowledge (R6).** When `.current/.config.json` sets `"knowledge": "local"`, the second read is the primary
   checkout's ticket directory (`laneTicketStatuses(primary, ticketDirRel, ids)`), and the manifest's integration
   branch is not consulted; the decision 3 condition applies unchanged.
7. **Ordering.** On a close, the existing path runs unchanged (`closeWindow` → record `windowClosed: true` → print
   `closed <lane> — window <id>`, or `not closed …`). On a keep, the window gets no input and the record is not
   changed.

## Test-impact check (PM probe on HEAD `21999284`)

Full suite `node scripts/test-lock.mjs -- npm test` after `npm run build` in the worktree (build exit 0): 5339/5343
pass, 1 fail, 3 skipped. Red tests per file:

| file | test | kind |
|---|---|---|
| `test/e326-empty-branch-run-poll.test.mjs:159` | `E326 AC-E326-3: lenient, [] throughout a small budget -> polls, then the same WARN, exit 0` (`assert.ok(calls(f) >= 2)`) | new finding, not a ticket reader: a timing-sensitive poll test, red under full-suite load (other lanes' suites ran at the same time), green alone (`node --test test/e326-empty-branch-run-poll.test.mjs`: 7/7). E518 does not touch the file or the code it covers; not a stop condition, no change in this lane. |

No ticket reader is red. Readers named by the ticket (`test/e465-window.test.mjs:110-140`,
`test/e468-close-window.test.mjs:303-325`) check the close-pass output with `includes` / `some` and their stopped
lanes stay stopped on every branch, so the new `kept` line leaves them green; the conductor injects its own
`closeFinished` (`tools/conductor.ts:1001`), so `test/e515-handover.test.mjs:183`, `:198` never see the line;
`test/e465-config.test.mjs:46` and `test/e473-close-before-finish.test.mjs:47` pin unchanged text. Known gap left by
R8 (ticket *Context*): both of those pins stay as they are and stay green.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.kept | `kept <lane> — ticket stopped` (stdout; em dash with a space on each side) | docs/tickets/E518.md Copy / Strings |
| out.closed | `closed <lane> — window <id>` (existing, unchanged) | docs/tickets/E518.md S1 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The integrator SOP (`content/skill-integrator.md`, R8) and its pin `test/e473-close-before-finish.test.mjs:47`.
- The conductor (`tools/conductor.ts`) and its injected `closeFinished`.
- Any change to which lanes count as finished, to `scripts/lane-launch.mjs`, or to its comment pinned by
  `test/e465-config.test.mjs:46`.
- Fetching the integration branch from `origin`.
- Reopening any ruling R1–R10 of `docs/discussions/2026-12-06-wave8-followups.md`.
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark): integrator / release-engineer, post-PASS.

## Dependencies / Prerequisites

- No ticket dependency (`depends on: []`); base `21999284` (fan-out manifest `specs/fanout-wave8-followups.md`, wave 1).
- No `design/e518-close-stopped-lane.md`: mode = no-design; Visual Structural Assertions omitted.
- Resource Audit: zero external references in the ticket or the discussion record (no URL, design file or tracker link).
- PM probe: recorded under *Test-impact check* above (full suite on
  this worktree after `npm run build`).

## Gate Summary

- Visual State-Count / Geometric-Density split: not triggered (no design).
- Parallel-Lane Cut: not triggered (one lane, serial).
- Scope Decision: `single-feature`.
- Resource Audit: zero external refs.
- Question Batch / Ambiguity: none; every open detail is decided above under the batch lane rule from R2–R9.
- manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E518-01 | qa-engineer: write `test/e518-branch-read.test.mjs` — S1 (done on local branch closes), S2 (done only on origin closes), S3 (still stopped keeps), S4 (one of two still stopped keeps), S8 (`not started` on the branch keeps), over the e443b stand-ins with a real temp git primary; fixtures under `test/fixtures/e518/`; record `qa_reports/expected-red_e518-close-stopped-lane.txt` | none | 2 | `test/e518-branch-read.test.mjs`, `test/fixtures/e518/*` | — |
| T-E518-02 | qa-engineer: write `test/e518-unreadable-local.test.mjs` — S5 (three cases: no branch local or origin; branch without the id; manifest without `integration branch:`; each keeps, prints the `kept` line, exits 0) and S6 (`"knowledge": "local"`: primary copy `done` closes; `not started` or stopped keeps with the `kept` line); add both to the expected-red list | T-E518-01 | 2 | `test/e518-unreadable-local.test.mjs`, `test/fixtures/e518/*` | — |
| T-E518-03 | sr-engineer: implement the integration-branch second read in the close pass (decisions 1–5, 7) — local then `origin/<name>`, ticket matched by `id`, close only when all read `done`, else print `kept <lane> — ticket stopped`; covers S1, S2, S3, S4, S5, S8; rebuild `dist/` | T-E518-01, T-E518-02 | 4 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` | — |
| T-E518-04 | sr-engineer: implement the `"knowledge": "local"` branch of the second read (decision 6) for S6, rebuild `dist/`, and run the S7 command green (existing launcher and conductor suites) | T-E518-03 | 4 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` | — |
