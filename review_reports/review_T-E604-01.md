# Review — T-E604-01

covers: T-E604-01, T-E604-02, T-E604-03, T-E604-04, T-E604-05

## Round 1 — APPROVED — by code-reviewer

## Summary
E604 (diff 75b3c64b...HEAD): adds the invariant `Role guide:` line to the coord-02 Dispatch Brief Template, re-ranks the const-15 Document Priority line (core SOP, then role guide), drops the const-04 / rationale pointers to removed sr-engineer text, adds the install.md "Upgrading to 6.0.0" section and an architecture.md template note, and re-baselines 12 goldens and 4 caps plus the design-only saving floor; the new test is test/e604-core-sop-wins.test.mjs.

## AC Completeness
S1 — implemented — content/coord-02-host-dispatch.md:14, byte-exact to change point 1, directly after the dispatch_mechanism line, above the blank line and `Assignment:`
S2 — implemented — content/const-15-core-tail.md:50 byte-exact to change point 2, conflict rule kept at :51; content/const-04-design-surgical.md:2 byte-exact to change point 4, rest of line unchanged; constitution-rationale.md:49 and :180 no longer name content/skill-sr-engineer.md
S3 — implemented — docs/install.md:475-488 (upgrade steps, subagent precedence, `skills:` fact, the three host-loading costs); docs/architecture.md:256 (same facts for templates); docs/config.md:513 and :590 (already on base from E602: sr-engineer named, `.current/skill-sr-engineer.md` not read). Command verification exits 0
S4 — implemented — full suite 5422/5424 pass, 0 fail, 2 skipped, exit 0; check-scenario-tests exit 0

## Correctness
ok. S1 and S2 tests assert the exact ticket text byte for byte at the public composition interface (buildPromptForRole, the SessionStart hook, fragment concatenation), so they fail on a wrong result. S5/S6/S7 are re-baselines inside allowed paths (fixtures, goldens and caps); the goldens differ from base only in the Document Priority line, the const-04 line (design goldens, hook-lite, hook-full, constitution-monolith) and the coordinator-monolith brief line (word diff checked). Caps match the ticket's numbers (6252, 9690, 20222, 7788, saving 1902), and each carries one E604 history line.

## Quality
optional — docs/install.md:486 — "listing it there loads it twice" goes beyond the ruled fact (the skill "need not be listed"), and docs/architecture.md:256 turns it into "Do not list". Both match the ticket's intent but state more than the ruling.
optional — docs/config.md:583 — the list of droppable `.current/skill-<role>.md` files still names `.current/skill-sr-engineer.md`; line :590 corrects it. This predates E604 (E602) and the diff leaves it unchanged.
Comment check: the comments added in test/e604-core-sop-wins.test.mjs and the cap history lines follow the file's existing conventions; none needs trimming.

## Architecture
ok. The change is content and docs only; no layering change. docs/agent-map.md needed no refresh (check:agent-map exit 0).

## Security
ok

## Performance
ok. The composed prompts move by -1 ~tok (lean, design arm) and +45 ~tok (coordinator bundle); no code path changed.

## Verdict
APPROVED — all seven scenarios pass, the content edits are byte-exact to change points 1, 2 and 4, the goldens move only in the named lines, and every changed file is in the allowed paths or is lane bookkeeping.
