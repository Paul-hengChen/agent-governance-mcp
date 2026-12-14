# Tests — e587-shipped-pointers (T-E587-01)

Placement branch: dispatch brief `Test-file placement` line — modify the three existing files only; no new test file.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | — (command) | judge runs the ticket's `git grep` command verbatim |
| S2 | test/e394-release-sop.test.mjs | E587 S2: AC-P8 no sha, no version, no history pointer — the release SOP ends on the last Escalation Routes row |
| S2 (re-pin) | test/feature-lease.test.mjs | E17-S2 [E394 re-pin AC-P10, E587 re-pin S2]: the release SOP no longer points at specs/release-sop-history.md |
| S3 | test/e439-rationale-fenced-stories.test.mjs | E587 S3: the design-auditor and pm rationale stories keep their text without the research/ citation, and site 8's figma-baselines fence is gone |
| S3 (re-pin) | test/e439-rationale-fenced-stories.test.mjs | AC-E439-1 / AC-E439-2 site 6, site 7 (story strings without citation) |
| S3 (re-pin) | test/e439-rationale-fenced-stories.test.mjs | AC-E439-1/2 site 8 [E587 re-pin]: skill-design-auditor.md's figma-baselines fence is gone and the rule it followed still stands |
| S3 (re-pin) | test/e439-rationale-fenced-stories.test.mjs | AC-E439-3: the block-style fence (site 3) and site 8's fence-free rule line do not glue the next line onto the rule in the dispatch bundle |
| S4 | — (command) | judge runs the ticket's `node -e` command verbatim after `npm run build` |

Ticket Verification lines: not edited. `docs/tickets/E587.md` is outside this lane's owned paths
(`specs/fanout-specs-research-cleanup.md` e587 row), so the S2/S3 `Verification: automated test` lines stay as cut.
The scenario test titles carry `E587 S2` / `E587 S3` so the integrator can set
`Verification: test <file> — <title>` from the map above if wanted.

## Open Interface Details

- AC-P8 renamed to start `E587 S2:` (scenario-id naming); the no-sha / no-version assertions are unchanged.
- S2 "last line": asserted as the SOP's last line after `trimEnd`, starting `| host-killed phase at the \`fix_try\` cap |`, equal to the last line of `## Escalation Routes`, and the file ending with that row plus exactly one `\n` (spec E1).
- Site 8 removed from the `SITES` table (no story is left to fence); replaced by a dedicated site-8 test.
- AC-E439-3 site 8 now also asserts the line shape in source (no fence between rule and next bullet), not only in the dispatch bundle.

## Red Reasons

- e394 `E587 S2: AC-P8 …` — E1 not built: the history pointer is still the last line.
- feature-lease `E17-S2 …` — E1 not built: the SOP still names `specs/release-sop-history.md`.
- e439 AC-E439-1/2 site 6 — E3 not built: fence text still starts with the `research/…` §四#7 citation, so the citation-free story is not a substring.
- e439 AC-E439-1/2 site 7 — E4 not built: fence still ends `lack of it (see research/… §四#2).`.
- e439 site 8 [E587 re-pin] — E5 not built: `research/figma-baselines.md` fence still present.
- e439 AC-E439-3 — E5 not built: source has the fence line between the rule and the next bullet.
- e439 `E587 S3: …` — E3–E6 not built.

Probe: E1, E3–E6 applied to a scratch `git archive HEAD` copy with these tests: all three files green (28/28, 60/60, 23/23). Here: 1 + 1 + 7 = 9 red, exactly the manifest; every other test in the three files green.

CI runnability: plain `node --test`, headless.
