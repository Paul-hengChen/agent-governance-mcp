# Tests — e625-architecture-guides (T-E625-01)

Placement: dispatch brief `Test-file placement` line — modified the four existing files only; no new test file.

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | command scenario (ticket verification line) — no test; judge runs it |
| S2 | command scenario — no test |
| S3 | command scenario — no test |
| S4 | test/check-version.test.mjs — CTS-1..CTS-11 (fixture writes docs/architecture.md; CTS-11 pins `mirror spec not found at docs/architecture.md.` and bans `qa-flow-enforcement-architecture`); test/e539-dockerfile-sources.test.mjs — `S1 — The builder stage copies everything \`npm run build\` reads` (POSTBUILD_SPEC = docs/architecture.md) |
| S5 | command scenario — no test |
| S6 | command scenario — no test |
| S7 | test/e262-architect-hop-order.test.mjs — `E625 S7: after the second pre-review qa-engineer starts, not sr-engineer` (plus re-baselined AC-E262-1 / AC-E262-3); test/e178a-integrator-role.test.mjs — `AC10: SOP execution stage — mailbox + cut pre-review formalized` |
| S8 | command scenario — no test |
| S9 | command scenario — no test |
| S10 | command scenario — no test |
| S11 | command scenario (T-E625-06, R22 amendment) — no test; judge runs the ticket's verification command |

## Open Interface Details

- S7 wording: the spec fixes no exact text. The tests pin the unchanged clauses verbatim (the (1)-(2)-(3) order clause up to "for the human's ruling", and the manifest-tier clause up to "with no `needs human ruling` item", plus "without presenting the Open Questions"), require the bullet to name qa-engineer both in step (3) and in the manifest-tier sentence, and to contain no "sr-engineer". sr-engineer's exact phrasing (e.g. "before qa-engineer starts" / "lets qa-engineer start") is free.
- The W2 constant in test/e262 (a copy of the lane-protocol line, asserted only against itself) was left as is: it reads no file and S6 is a command scenario.
- CTS-11 replaced the old `specs/` ban with a ban of `qa-flow-enforcement-architecture` anywhere in stderr (covers both retired locations).
- Ticket `Verification: automated test` lines (S4, S7) not rewritten: the brief limits edits to the four test files.

## Red Reasons

- CTS-1..CTS-8, CTS-10: script still reads docs/qa-flow-enforcement-architecture.md; fixture writes docs/architecture.md → exits "mirror spec not found".
- CTS-11: missing-mirror message still names the retired path.
- CTS-9 stays green (dist missing is checked first; path-independent).
- e539 S1: Dockerfile still COPYs the retired file, not docs/architecture.md.
- e262 E625 S7 and e178a AC10: content/skill-integrator.md bullet still says sr-engineer starts.
- AC-E262-1 and AC-E262-3 stay green: they pin only clauses that do not change.

## Round 2 — S11 (T-E625-06, R22 amendment)

- S11 is a command scenario: no test written, no manifest entry (brief: no new test file this round).
- Red before build: the S11 verification command exits 1 at this commit — `docs/tickets/E563.md` has 12 lines naming `qa-flow-enforcement-architecture` and still has `### S4` (line 64).
- Manifest state at this commit: after the T-E625-01..05 build, all 13 manifest entries are green (4 files, 40/40 pass); entries kept unchanged for code-reviewer's Expected-Red Diff.
