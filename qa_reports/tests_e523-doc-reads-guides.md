# Test report: e523-doc-reads-guides (T-E523-01, qa-engineer)

Spec: `specs/e523-doc-reads-guides.md`. Ticket: `docs/tickets/E523.md` (S1, S2, S3).
This task deletes test assertions; it adds no test. Test-file placement branch: the dispatch brief's
`Test-file placement` line (edit the 11 owned files in place; no new test file, no file deleted).

## Scenario → Test Map

| scenario | how it is checked |
|---|---|
| S1 | command: `node scripts/check-doc-reads.mjs <file>` on each of the 11 owned files, exit 0 (results below) |
| S2 | command: `node --test <the 11 files>`, all pass (results below); the kept assertions are byte-unchanged in `git diff` (only deleted lines, the retitles and header/section comment trims change) |
| S3 | command, sr-engineer's T-E523-02 (`check-scenario-tests.mjs --run` after the E481/E489 Verification lines change) |

No scenario gets a new test: S1–S3 are command scenarios over the edited files.

## Per-file changes

- `test/e114-cut-approval-inheritance.test.mjs`: deleted test `AC7` (docs/schema-versions.md rows) and its banner comment. No retitle.
- `test/e178a-integrator-role.test.mjs`: deleted tests `AC5` (CLAUDE.md / AGENTS.md prompt counts), `AC11 (E435)` and `AC14` (docs/lane-protocol.md); in `AC15` deleted the E511e comment, `lpLines`, `firstH2` and the three docs/lane-protocol.md assertions (every `FANOUT_MANIFEST_TS` assertion and the provenance-comment block unchanged). Deleted constants `LANE_PROTOCOL`, `CLAUDE_MD`, `AGENTS_MD`; header drops "docs,". No retitle.
- `test/e391-prompt-audit-stale-facts.test.mjs`: deleted tests `AC-G2-03`, `AC-G2-13`, `AC-G2-15`, `AC-G2-24` and `changed CLAUDE.md sections add no literal gate-definition or pass counts` (with its comment); deleted `has`, `claude`, `section`. Header now "Reads only content/**".
- `test/e393-builder-judge-core.test.mjs`: in `AC-B11` deleted the CLAUDE.md line read, its length assertion and the byte-identical compare. Retitled to `AC-B11: the adapter template has one Subagent-dispatch line naming §3 builder != judge and no §3.2`.
- `test/e395-claude-md-tail.test.mjs`: deleted tests `AC-E395-1`, `-2`, `-4`, `-6`, `-7 (E435)`, `-8 (E435)`; in `AC-E395-5` kept only `files` + `assert.ok(files.length > 0)` (unchanged). Deleted `CLAUDE`, `count`, `NEW_ROWS`, `layoutLines`, `E435_EXEC_PROFILE`, `execProfileBullet` and the E435 comment. Header is one line: keeps only the tools/ listing check. Retitled to `AC-E395-5: tools/ holds at least one .ts module`.
- `test/e432-judge-report-checks.test.mjs`: in `AC14 (E435)` deleted the three CLAUDE.md line-count lines. Retitled to `AC14 (E435): registry 33, pipeline 17 (base names and order, step 9 renamed), evidence schema 3 (E452), handoff 17, sqlite 2`.
- `test/e436-stale-handoff-paths.test.mjs`: deleted the three `AC1` tests and `CLAUDE`, `cl`; header drops the CLAUDE.md clause. `AC2` tests unchanged.
- `test/e457-doc-numbers.test.mjs`: deleted tests `AC13`, `AC14`; in `AC15` deleted the five-docs block; deleted `read`, `has`, `COPY`, `DOCS` and the `fs` import; header trimmed. Retitled to `AC15: the doc-number checker reports mutated numbers and passes correct, § and dotted numbers`.
- `test/e481-ticket-reviewer.test.mjs`: in `S7` kept the three registry/disk counts and their assertions unchanged, deleted everything from `const CLAUDE = read("CLAUDE.md")` to the end of the body; WHY comment trimmed to the registry/disk part; section banner now "S7 — Registry and on-disk counts". Deleted `WORDS`, `allCaptures`. Header (S7) and "Doc lines are found …" sentence updated per spec. Retitled to `S7: the registry holds 15 prompts, with 13 subagent templates and 15 single-file role SOPs on disk`.
- `test/e443b-served-text.test.mjs`: deleted test `A2-25`; in `A2-21` kept only the `BARE_TICKET_RE` loop (unchanged). Deleted COPY `addTools`, `claudeRow`, `claudePromptsRow`. Header drops A2-25 and the A2-21 read description; served strings line drops docs/lane-protocol.md. Retitled to `A2-21: the §1 step 1 and §3 batch-lane launcher strings carry no bare ticket id`.
- `test/e489-pr-host.test.mjs`: deleted test `S9` and its `Docs (T-E489-03): S9.` banner. No retitle.

No file deleted; no file left without a test. No R11 fake-file replacement needed (spec).

## S1 result

`node scripts/check-doc-reads.mjs <file>`, run once per file: all 11 exit 0.

## S2 result

`node --test test/e114-cut-approval-inheritance.test.mjs test/e178a-integrator-role.test.mjs test/e391-prompt-audit-stale-facts.test.mjs test/e393-builder-judge-core.test.mjs test/e395-claude-md-tail.test.mjs test/e432-judge-report-checks.test.mjs test/e436-stale-handoff-paths.test.mjs test/e457-doc-numbers.test.mjs test/e481-ticket-reviewer.test.mjs test/e443b-served-text.test.mjs test/e489-pr-host.test.mjs`: tests 105, pass 105, fail 0.

## Open Interface Details

None.

## Red Reasons

None: no test is red. No expected-red file is written; nothing is left for sr-engineer to make green.
sr-engineer's T-E523-02 is the two ticket Verification lines (E481 S7, E489 S9) and the S3 check.
