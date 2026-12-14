# Review — T-E578-01

covers: T-E578-01, T-E578-02

## Summary
Re-points the `docs/agent-map.md` citations into files E572–E577 changed to the merged lines and rewrites one sentence, the Lane lifecycle Resume clause (map line 216). Doc-only: +12/−12 in `docs/agent-map.md`. qa-engineer added no test (S1 needs a person, S2 is a command).

## AC Completeness
S1 — implemented — the judge re-derived every citation independently. The citation set comes from the changed files of merges 8472f887, 32d87185, 3afa2cfb, 63db187b and 6bbbba02, each against its first parent. Each cited line range in the pre-wave map (66d6216c) was compared with the range the HEAD map cites. The result is 72 citations into the set (69 path spans, with 67,70 / 12,18 / 90,657 split): 25 moved and 47 unchanged. Every moved range holds the same text at HEAD, with two expected exceptions: `tools/lane-launch.ts:446-449` now includes the new `AWAITING_VERIFICATION` status constant, and `content/skill-integrator.md:85-208` is a whole-section range. No citation into the set was left at a shifted line. No citation into the other changed files (tickets, specs, tests, dist, `scripts/lane-launch.mjs`, `scripts/capture-constitution-golden.mjs`, `docs/lane-protocol-addendum.md`) exists in the map. Four unchanged citations point at lines that were edited in place but still hold the cited rule: `const-15-core-tail.md:12`, `lane-protocol.md:68`, `lane-protocol.md:69` and `skill-integrator.md:167`. The final sign-off for S1 stays with the human (device-or-person).
S2 — implemented — the verbatim command exits 0; the map is 48,522 bytes against a 102,400-byte cap.

## Correctness
ok — the new Resume sentence matches the merged code and rules. `tools/lane-launch.ts:902-910` takes the acceptance branch only when every stopped ticket is `stopped — awaiting manual verification` and `acceptanceRows` finds a `人類` row `驗收 <id>` (followed by `：` or a space) for each of them. The session then sets those tickets to `done` and reports (`docs/lane-protocol.md:69`, `content/skill-integrator.md:169`). `enqueueOrRefuse` (`tools/lane-launch.ts:1116-1131`) queues `--relaunch` and `--resume-ruled` only for a run of the same manifest. Removing "only" fixes the contradiction with E575. No other map sentence is contradicted: the line 214 refusals are unchanged at 397-406, the `check --cut` readers on lines 130 and 137 make no claim about the ticket-file reader, and the line 224 worked case and the line 231–233 invariants match their moved code byte for byte.
optional — docs/agent-map.md:216 — the Resume clause does not name the pre-existing send-back `--relaunch` (`content/skill-integrator.md:165`). It is outside this ticket's R11 scope and is no longer contradicted, because "only" is gone.

## Quality
optional — commit 2e5d74c2 message — it says "23 moved, 49 unchanged"; the re-derived count is 25 / 47. This does not affect the map, and committed history is left as is.

## Architecture
ok — scope is `docs/agent-map.md` plus lane bookkeeping and PM / qa artifacts (`git diff --stat a13e1bc6...HEAD`). Every changed hunk falls within map lines 129–233. The Rulings index, the generated blocks and the E579 sentences are untouched.

## Security
ok — Constitution §6 hygiene: the new text uses repo-relative citations only, names no ticket ids or personal details, and contains no secrets.

## Performance
ok — documentation only.

## Verdict
APPROVED — every citation into the changed files resolves to its merged content, the one rewritten sentence matches the merged behaviour, and S2 passes.
