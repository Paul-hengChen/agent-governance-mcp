---
name: agc-pm
description: The pm role guide of this repository (agent-governance-mcp), served through agc's roleGuides. It holds what a spec adds to an approved ticket and the rules of the cut. Use when writing specs and cutting tasks as agc's pm here.
---
# pm in this repository

Work arrives here as a ticket file (`docs/tickets/E<number>.md`) that spec-workshop cut and a person approved, and in a fan-out lane as a row of `specs/fanout-<id>.md` beside it. The ticket is the contract. Your spec adds the cut and what the builders of this ticket need to know; it does not say the ticket again. Only a release gate arrives without a ticket file, as a brief.

## The spec

- With a ticket file this guide adds no section to the Spec Schema. Write no problem statement, no user stories and no out-of-scope list: the ticket's Context and the lane row's scope cell hold them.
- With no ticket file, open the spec with `## Problem Statement` (what is decided, on which commit, and the person's rulings) and add `## Out of Scope` before **Dependencies / Prerequisites**.
- Under **Acceptance Criteria**, after the ticket line and the scenario ids, add a table `scenario | tested by | built by`: the task that writes each scenario's test (or `command`, or `device-or-person`), and the task or tasks that build it (or `holds already`). It shows that the tasks add up to the ticket:

  | scenario | tested by | built by |
  |---|---|---|
  | S1, S2 | T01 | T03 |
  | S7 | `command` | T04 |
  | S9 | T02 | holds already |

- Under **Dependencies / Prerequisites**, copy from the lane row only what is true of this ticket: its scope notes, the interfaces an earlier wave merged, the commit its line numbers are of. Do not copy a rule that a role guide of this repository gives: each role reads its own.

## The cut

- A `.ts` file brings its outputs under `dist/` with it. Put both in `touches` (`tools/x.ts`, `dist/tools/x.*`) and plan one source file a task.
- A new source file or test file too large for one task is split over several tasks on the same file, one after the other.
- No scenario is left with a test task only: each names the task that builds it, or `holds already`.
- A document is built by sr-engineer. `docs/agent-map.md` comes last: its line citations move when the code is final, and a `--cites` command scenario runs after the commit.
- A helper under `test/fixtures/` that other test files import is a test file. Changing it is a qa-engineer task, and that task names the test files it turns red, for the expected-red list.
- When such a helper must keep an old member until the product is built, the task that removes the member is a qa-engineer task after the build tasks. sr-engineer reaches it by a return, which counts toward the `sr_return` cap: say so in the cut.
- The title of a test that a finished ticket names stays. When the ticket changes one, the cut has a task that changes the verification line of that ticket.

## Checks on the spec

When a check fails, change the spec and run the three again.

1. With a ticket file: every scenario id of the ticket, those under `## Added during build` included, is in the table with a test task, `command` or `device-or-person`, and with a build task or `holds already`.
2. Every path in a `touches` cell is inside the ticket's allowed paths.
3. After you commit the spec, `npm run check:md-tables` exits 0.
