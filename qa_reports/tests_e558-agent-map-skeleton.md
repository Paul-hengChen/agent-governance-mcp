# Tests — e558-agent-map-skeleton (T-E558-01, T-E558-02, T-E558-03)

Placement: the dispatch brief's `Test-file placement` line (new `test/e558-agent-map-generator.test.mjs`, `test/e558-check-agent-map.test.mjs`, `test/e558-wiring.test.mjs`, `test/fixtures/e558/**`; pin move in `test/e427-ci-wiring.test.mjs`; pre-authorized).

## Scenario → Test Map

| scenario | test file | test name (starts with) |
|---|---|---|
| S1 | test/e558-agent-map-generator.test.mjs | `S1 — the generator fills every block from the registries: …` |
| S2 | test/e558-agent-map-generator.test.mjs | `S2 — the generator leaves hand-written text alone: …` |
| S3 | test/e558-agent-map-generator.test.mjs | `S3 — generated blocks hold no …` |
| S4 | test/e558-check-agent-map.test.mjs | `S4 — a stale generated block fails the check: …` |
| S5 | test/e558-check-agent-map.test.mjs | `S5 — a broken citation fails the check: …` |
| S6 | test/e558-check-agent-map.test.mjs | `S6 — a bad rulings index line fails the check: …` |
| S7 | test/e558-check-agent-map.test.mjs | `S7 — an oversized map fails the check: …` |
| S8 | test/e558-wiring.test.mjs | `S8 — the check runs before tests and in CI, not at build: …`; plus the moved pin in test/e427-ci-wiring.test.mjs `AC14 ci.yml keeps job test on [20, 22], …` |
| S9 | — (command) | judge runs `npm run build && npm run check:agent-map` |
| S10 | — (command) | judge runs the two `grep -q` lines on docs/lane-protocol-addendum.md |

Shared helpers: `test/fixtures/e558/stand-in.mjs` (expected block lines derived from the `dist/` registry exports, stand-in map builder, marker parsing, byte-exact padding, script runners). Stand-in discussion records: `test/fixtures/e558/discussions/2026-01-01-alpha.md` (escaped `\|` in cells, rows R1–R3) and `2026-01-02-beta.md` (R1 plus two `—` rows), copied into a temp `--root` per test.

## Open Interface Details

- Block line formats (spec: qa-engineer's to pin). Each generated block holds one line per entry, in registry order; blank lines inside a block and trailing whitespace are ignored:
  - `tools`: `- <tool name>`
  - `prompts`: `- <prompt id> — <skillFile> — tw_switch_role: yes|no`; `yes` iff `skillFile` is a value of the exported `ROLE_SKILL_MAP`.
  - `gates`: `- <errorCode> — <producer> — <armCondition>` (registry text verbatim, no backticks).
  - `pipeline`: `- <step name> — <code>, <code>, …`
  - `composition`: four lines `- constitution chain=<bool> design=<bool>: <fragment>, …` in order (false,false) (false,true) (true,false) (true,true), then for each `SKILL_SEGMENTS` key in order two lines `- <skill file> host=claude-code: …` (`hostCapabilitiesFor("claude-code")`) and `- <skill file> host=other: …` (`hostCapabilitiesFor(undefined)`, the lean profile). Reason: the four flag combinations and the two capability profiles are all the inputs the two predicates take; `other` names "any host but claude-code", which is what the code does.
- Generated block = the text between `<!-- agent-map:generated:<name> -->` and the next `<!-- /agent-map:generated -->`; the generator rewrites only that text and keeps the marker lines.
- Rulings index: the lines under a `## Rulings index` heading (matched case-insensitively), up to the next heading; in the stand-ins it is the last section. Each non-blank line is an index line. The generator's create-if-missing heading for this part must use this wording so E560's lines are checked.
- stderr wording: one line per problem. A stale block's line names the block (`gates`) and `npm run agent-map`. A citation problem's line quotes the citation (`missing/nope.ts:3`). A rulings problem's line quotes the line's trailing `docs/discussions/<file>.md <id>` verbatim. The size line names the size and the cap (`40961`/`40,961` and `40960`/`40,960` both accepted).
- Citations: `` `path:N` ``, `` `path:N-M` ``, `` `path:N,M` `` resolved against `--root`; line N of an N-line file (trailing newline) is in range.
- A citation inside a generated block is not checked: the hand-edited block is reported once, as stale, and no second line reports the citation (S5 asserts exactly one stderr line, naming `tools`).
- Size cap inclusive: 40,960 bytes passes, 40,961 fails.
- `--map` is given as an absolute path inside the temp `--root`; scripts run with cwd = the temp root, so neither default is used and `dist/` must be found next to the script.
- `package.json` scripts pinned: `agent-map` = `node scripts/agent-map.mjs`, `check:agent-map` = `node scripts/check-agent-map.mjs`, `pretest` = `npm run build && npm run check:agent-map`, `postbuild` = `npm run check:transitions-sync` (frozen).
- e427 pin move: at most one step may follow "Check ticket scenario tests", and only exactly `{name: Check agent map, if: ${{ !cancelled() }}, run: npm run check:agent-map}`. e427 stays green before and after the build; e558-wiring S8 is the one that requires the step.
- Ticket `Verification:` lines were not rewritten to name the tests: `docs/tickets/E558.md` is outside the ticket's allowed paths.

## Red Reasons

- S1 — `dist/tools/role.js` does not export `ROLE_SKILL_MAP` (the expectation needs it); `scripts/agent-map.mjs` does not exist.
- S2, S3 — `scripts/agent-map.mjs` does not exist (module not found, generator exit 1).
- S4 — no `ROLE_SKILL_MAP` export; generator and checker do not exist.
- S5, S6, S7 — generator (and checker) do not exist; each fails at the generate step of its baseline.
- S8 — `package.json` lacks the two scripts and the new `pretest`; ci.yml has no `Check agent map` step.
- e427 AC14 — green now and after the build (pin allows the step, does not require it).

Full suite on this tree (`node scripts/test-lock.mjs -- npm test`): exit 1; 5308 pass, 8 fail, 3 skipped, 0 cancelled — the 8 fails are exactly the manifest's 8 entries; no other test changed.

Simulation: a throwaway generator and checker written to the pins above, `export` added to a scratch copy of `dist/tools/role.js`, plus the S8 package.json / ci.yml edits, in a scratch copy of the tree → S1–S8 and e427 AC14 pass; the five forbidden pins (e408, e446, e178a, e423, e466) stay green with the export.

CI runnability: headless, no interaction; temp directories under `os.tmpdir()` are removed after each test.
