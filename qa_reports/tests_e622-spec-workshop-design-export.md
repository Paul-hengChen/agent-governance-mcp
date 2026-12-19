# Tests — e622-spec-workshop-design-export (docs/tickets/E622.md)

Test-file placement: the dispatch brief's `Test-file placement` line (new `test/e622-spec-workshop.test.mjs`,
`test/e622-ticket-reviewer-docs.test.mjs`, `test/e622-feature-start-design.test.mjs`; the listed pins re-pinned in
place). No fixture files were needed: the feature-start tests build their repositories in `os.tmpdir()`.

Post-change values (the e428 sha256, the e462 / e445 / e516 / e559 frozen text, the e562 line numbers and count, the
AC21 cap) were derived from a scratch copy of the worktree (outside the repository) with the ticket's quoted text of
changes 1, 2, 4–12 and 16 applied to `content/skill-spec-workshop.md`, `content/skill-ticket-reviewer.md`,
`docs/config.md` and the change-16 sentence of `docs/agent-map.md`. Every test listed below was run there and is
green; nothing under `content/**` or `docs/**` was edited in the worktree except the Verification lines of
`docs/tickets/E622.md`.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e622-spec-workshop.test.mjs | S1: the composed spec-workshop prompt holds the hand-off bullet, the stale-documents sentence, the design done condition, fallback, conflict and dispatch sentences, the short form, the two Outputs bullets after the design-file bullet and both commit-bullet replacements |
| S2 | test/e622-spec-workshop.test.mjs | S2: the spec-workshop SOP cites no repository-only path, names no design tool by product name, and quotes no gate code |
| S3 | test/e622-ticket-reviewer-docs.test.mjs | S3: tw_switch_role and the ticket-reviewer prompt both hold the design read list then the fresh-session sentence, and exactly seven checks with checks 2, 5 and 6 reworded and 1, 3, 4 and 7 unchanged |
| S4 | — (stopped) | no test: it would read `docs/config.md`, which *Tests never read documents* forbids; see `## Stop` |
| S5 | test/e622-feature-start-design.test.mjs | S5: agc feature start exits 1, names the open ticket and its design file on the first line, and creates nothing when the design file is not in the base commit (subtests: absent; present only as an uncommitted file) |
| S6 | test/e622-feature-start-design.test.mjs | S6: agc feature start creates the lane with unchanged output when the design file is on the base, the ticket is done, the ticket says design: ignored, or knowledge is local (four subtests) |
| S7 | — (command) | judge runs: `npm run check:agent-map && grep -qF '**Design files on the base.**' docs/install.md && grep -qF '**Design defect**' docs/agent-map.md && grep -qF 'the assets into `design/<name>/assets/`' docs/agent-map.md` |
| S8 | — (command) | judge runs: `node scripts/test-lock.mjs -- npm test` |
| S9 | test/e622-feature-start-design.test.mjs | S9: agc feature start creates the lane and prints exactly one warning naming a ticket file it cannot parse at the base |
| S10 | test/e622-ticket-reviewer-docs.test.mjs | S10: the served ticket-reviewer and spec-workshop SOPs hold no two-round limit; the reviewer SOP says there is no round limit and spec-workshop step 5 asks for approval only after close (the `docs/agent-map.md` part is stopped, see `## Stop`) |

S10 is one test (one test per scenario), in `test/e622-ticket-reviewer-docs.test.mjs`; the task list had split its
spec-workshop part into T-E622-01's file.

Re-pinned existing tests (T-E622-04..06), test names unchanged except AC21, whose title carries its cap and must
match the assertion (`test/e516-spec-workshop-git-grant.test.mjs` S5 `capOf` checks both):

| file | what moved |
|---|---|
| test/e423-spec-workshop.test.mjs | AC10: done condition (change 4), design-tool conflict sentence (change 5) |
| test/e428-tracker-mirror.test.mjs | `BASE_SW_OUTPUTS_LAST` (change 10); spec-workshop base sha256 `59d94562…` → `4a2ad0cc186fb0b33f89bdc24e27a976d19cf23f018c6071d6c4f9db6787daad` |
| test/e445-spec-workshop-questioning.test.mjs | `BASE_SOP` step 1 (change 1), short form (7), Outputs (8, 9, 10); `B.done` (4), `B.figma` (5) |
| test/e462-stale-comments-wording.test.mjs | `COPY.swDone` (change 4); `FROZEN_SW_SOP` step 1, 2, 5, short form, Outputs lines (changes 1, 2, 4–10, 16), step 5 still opening with the pre-E462 done sentence |
| test/e480-spec-workshop-sourcing.test.mjs | S2 step-2 tail (change 2), `shortRest` (7), `s5Anchor` (5) |
| test/e481-ticket-reviewer.test.mjs | header comment; `SOP_COPY` read line, checks 2/5/6, rounds sentence; `S4.readOnly`, `S4.checks`; `S5.rulingAndRounds`; `SW.dispatch`, `SW.close`, `SW.next`, `SW.shortForm` |
| test/e497-raw-text-tests.test.mjs | S1 step 2 line (change 2) |
| test/e516-spec-workshop-git-grant.test.mjs | `SW_OUTPUTS_LAST` (change 10); `BEFORE_OUTPUTS` gains the two bullets of changes 8 and 9 |
| test/e559-premise-check.test.mjs | `CHECK6`; `BASE_SOP` read line, checks 2/5/6, rounds sentence |
| test/e562-agent-map-index.test.mjs | spec-workshop placement lines 18/19 → 19/20; spec-workshop line count 45 → 48 (ticket-reviewer stays 42) |
| test/context-budget.test.mjs | AC21 cap 2526 → 3339 (measured on the scratch copy, zero headroom); title updated with it |

## Open Interface Details

- **S5 message shape**: the test asserts the first stderr line contains `E700` and `design/demo.md` and that stderr
  contains `— nothing created`; it does not pin a prefix (such as `agc feature start: `), so the builder may keep
  the command's existing `FeatureError` prefix. Reason: the ticket fixes only the first line's content and the ending.
- **S9 `<base>` in the warning**: the test pins `warning: docs/tickets/E701.md at ` as the start and
  ` could not be parsed; its design file was not checked` as the end, leaving `<base>` open (the `--base` value or
  the resolved commit). Reason: the ticket's string table writes `<base>` without saying which.
- **S9 "cannot be parsed"**: the fixture's field block is invalid YAML (`title: [unclosed`), which every reading of
  "cannot be parsed" covers; the valid fixture ticket parses with zero problems under `parseTicketFile`, so an
  implementation that skips any ticket with parse problems still prints nothing in S6.
- **S5/S6/S9 slug**: `e702-demo-lane` while the ticket is `E700`, so the tests require the check to cover every open
  ticket, not only the lane's own (change 13).
- **S6 knowledge-local variant**: writes `{"artifacts": "local", "knowledge": "local"}` to the untracked
  `.current/.config.json`; its stderr is not asserted (the existing knowledge seeding may warn), only that no line
  of the design-file check appears.
- **Primary `node_modules`**: each scratch repo gets an empty `node_modules` directory so `start`'s
  no-node_modules warning stays off stderr (the e205 / e291 precedent).
- **S2 product names**: the scan rejects Figma, Sketch, Penpot, Adobe XD, Framer, Zeplin, InVision, Balsamiq and
  Axure as whole words.

## Red Reasons

- e622-spec-workshop S1: step 1 has no hand-off bullet (change 1 not built).
- e622-spec-workshop S2: line 21 names Figma (change 5 not built).
- e622-ticket-reviewer-docs S3: the read list lacks the design source and design file (change 11 not built).
- e622-ticket-reviewer-docs S10: the ticket-reviewer SOP still says "at most two rounds" (change 16 not built).
- e622-feature-start-design S5 (and both subtests): `start` exits 0 and creates the lane (change 13 not built).
- e622-feature-start-design S9: stderr is empty, no warning line (change 13 not built).
- e423 AC10: the SOP holds the old done condition.
- e428 AC1, AC12: the SOP with the Copy taken out hashes to the old base, not the re-pinned one.
- e445 AC1, AC9, AC10: short form, done sentence and step 1 / Outputs differ from the re-pinned base.
- e462 AC6 (both): step 5 opens with the old sw.done; the SOP lines differ from the re-pinned frozen copy.
- e480 S2, S3, S5: no stale-documents sentence, old short form, Figma anchor.
- e481 S1, S2, S4, S5: the ticket-reviewer SOP lacks the change-11 read list, checks and the change-16 sentence.
- e481 S6: spec-workshop step 5 lacks the change-6 dispatch sentence.
- e497 S1: step 2 lacks the stale-documents sentence.
- e516 S3, S4: the last Outputs bullet is the old one; S5: the AC21 cap (3339) is not the measured size (2526).
- e559 S4: the ticket-reviewer SOP differs from the re-pinned frozen base.
- e562 S6, S7: spec-workshop steps 2 and 3 are still on lines 18 and 19 and the file has 45 lines.

## Already green before the build

- e622-feature-start-design S6 (all four subtests): `start` has no design-file check, so every variant already
  creates the lane with unchanged output; the test guards that the new check passes them through.
- context-budget AC21: the raised cap (3339) is above today's size (2526); e516 S5 holds it to zero headroom.

## Notes for the judge

- `docs/tickets/E481.md` (done, history per R103) cites the e481 S5 title "caps rounds at two" verbatim and the
  scenario-test check reads done tickets, so that title is kept; its assertion now pins the no-limit sentence.
- In the scratch copy, the only red among the 53 test files that read either SOP, `docs/config.md` or the agent map
  was e612 AC16, which needs a `.git` the scratch copy did not have; it is green in the worktree.

## Stop

The ticket is stopped (`docs/tickets/E622.md` status line and `## Open question`): S4 and the `docs/agent-map.md`
part of S10 are `automated test` scenarios, but agc's `docs/ticket-format.md` *Tests never read documents* forbids a
test from reading `docs/config.md` or `docs/agent-map.md`. The first full run (`node scripts/test-lock.mjs -- npm test`,
33 red) showed `test/e538-no-doc-reads.test.mjs` S1 red on the S4/S10 test as first written; both reads were taken
out and `node scripts/check-doc-reads.mjs test/*.test.mjs` now exits 0. The S4 assertions as written (key-table
rows, heading, three-column value table, both Who-reads bullets) were green on the scratch copy with change 12
applied; the open question proposes them as a `command` verification.
