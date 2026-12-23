# Review — T-E697-01

covers: T-E697-01, T-E697-02, T-E697-03, T-E697-04, T-E697-05, T-E697-06

## Summary
spec-workshop loads through `tw_switch_role` and has a subagent template; both SOPs point to the new `docs/unattended-mode.md`, section *An agent ruling*; the documents that list the roles follow (34 files, base 92278e3d, round 1).

## AC Completeness
S1 — implemented — tools/role.ts:26, tools/registry.ts:420, tools/registry.ts:923; test/e697-spec-workshop-subagent.test.mjs
S2 — implemented — templates/claude-code-agents/spec-workshop.md:3
S3 — implemented — docs/unattended-mode.md:13-136, content/skill-spec-workshop.md:48; clause by clause below
S4 — implemented — docs/unattended-mode.md:138-157, content/skill-ticket-reviewer.md:40-42; clause by clause below
S5 — implemented — docs/unattended-mode.md:159-166
S6 — implemented — CLAUDE.md:37-40, docs/agent-map.md:145, docs/agent-map.md:155, docs/agent-map.md:157, docs/architecture.md:142-144, docs/config.md:60, docs/install.md:450
S7 — implemented — docs/unattended-mode.md:168-170
S8 — implemented — docs/unattended-mode.md:43-45

The document read against each Then (line numbers of docs/unattended-mode.md):

| scenario | clause | met | where |
|---|---|---|---|
| S3 | what the subagent receives | yes | 15-16 |
| S3 | asks the human nothing; returns one ruling | yes | 18, 20 |
| S3 | both row shapes, part by part | yes | 43-45, 48-57, 67-69 |
| S3 | a decision is understood without the question | yes | 63-65, `改回：` included |
| S3 | when `改前：` and `改後：` are due | yes | 59-61 |
| S3 | tickets written as copies outside the checkout | yes | 22-23 |
| S3 | by the ticket format, with the search for affected tests | yes | 103-108 |
| S3 | a ticket that does not resume on its row gets the decision in its file | yes | 110-112 |
| S3 | giving up a ticket: what becomes of its dependents | yes | 84-86 |
| S3 | giving up in a started lane with a ticket not given up, a finished one included: what is asked, which status | yes | 88-95 |
| S3 | what it may rule on | yes | 25-31 |
| S3 | every class returned to the human | yes | 118-130, all eleven of the *Context* |
| S3 | the one answer on a dependency finding and at the hop cap | yes | 132-136 |
| S3 | a ticket from a human's reply adds no ruling | yes | 33-35 |
| S3 | no line number, no ticket id | yes | whole file |
| S3 | the SOP names the file, says when, and names the one exception | yes | content/skill-spec-workshop.md:48 |
| S4 | what the reviewer receives; not told the recommendation | yes | 140-141 |
| S4 | challenges go back to the agent that ruled | yes | 146-147 |
| S4 | an answer kept for the human blocks, the two allowed answers do not | yes | 154-155 |
| S4 | missing due `改前：` and `改後：` blocks; so does a decision not understood without the question | yes | 156, 157 |
| S4 | a fifth reply other than `close` leaves it to the human | yes | 149-150 |
| S4 | what it checks in a ticket from a human's reply | yes | 143-144 |
| S4 | the SOP names the file and when; a ticket cut keeps no round limit | yes | content/skill-ticket-reviewer.md:36, content/skill-ticket-reviewer.md:42 |
| S5 | three conditions; doubt blocks | yes | 161-164, 166 |
| S7 | closes only with the cause of every mismatch; an unknown cause blocks | yes | 168-170 |

The rest of the ticket's *Context* on this section is there too: the row is a `代理` row (39), `validate` cannot tell when the pair is due (60), the integrator writes the given-up status after the lane (98-99), "whatever its reasons" (154), scripts path once at the start (3-4).

Wording beyond the *Context*:

- `改前：` reads `無` for an added ticket (60-61): accepted. The pair is due for an added ticket and no part may be empty; `readAgentDecision` accepts the row.
- A gap in a human's reply is named, not filled (34-35): accepted. It follows from "it adds none of its own"; E700 rule 4 makes such a gap a question of its own.
- A lane not started, or wholly given up, drops the ticket with no change to that ticket's file (97-98): accepted. It is the other half of the *Context* rule and matches E700 rule 4 and the record.
- The give-up rules hold for a human's reply (98): accepted, as in E700 rule 4 and the record; one wording finding under Correctness.
- What `validate` refuses (71-78): checked with nine trial rows against `readAgentDecision`; the file and the code agree.

## Correctness
recommended — docs/unattended-mode.md:98 — "All of this also holds when a human's reply gives the ticket up" also covers "says what becomes of each ticket that depends on" it (84). When the reply does not say that, lines 34-35 (add no ruling, name the gap) must win; a few words here would exclude the other reading. Not blocking: 34-35 states the rule, and E700 rule 4 has the integrator ask it as a question.
optional — docs/unattended-mode.md:61 — says what `改前：` reads for an added ticket, not what `改後：` reads for a removed one.
optional — docs/unattended-mode.md:106 — the *Ticket files* bullet it points to also asks for a backlog line; line 22 forbids that write, and the integrator adds the line (E700 rule 4).

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario S1 to S8 is met, the expected-red tests are green, and no finding blocks.
