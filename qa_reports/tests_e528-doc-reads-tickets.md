# Tests — e528-doc-reads-tickets (T-E528-01)

Ticket: docs/tickets/E528.md. Spec: specs/e528-doc-reads-tickets.md. Commit: `042a8709`.

Test-file placement: the brief's `Test-file placement` line was the branch acted on — the 8 owned test files only,
no new test file. Every E528 scenario is a `command` scenario, so no new test is written and no ticket
Verification line is edited by this hop; the work is the spec's per-file deletions and retitles.

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 — the owned test files read no document | command (judge runs it) | none — `scripts/check-doc-reads.mjs` over the surviving owned files; exit 0 at `042a8709` |
| S2 — every assertion that read no document still runs and passes | command (judge runs it) + diff review | none — `node --test` over the 7 surviving owned files: 73 tests, 73 pass, exit 0 |
| S3 — the done tickets still pass their checks | command (judge runs it) | none — red until T-E528-02 (see `qa_reports/expected-red_e528-doc-reads-tickets.txt`) |

### Per-file changes

- `test/e422-ticket-format-doc.test.mjs`: 14 `DOC` tests deleted; the two `templates/ticket.md` tests kept
  byte-unchanged. `DOC`, `section`, `EXPLANATIONS`, `EXAMPLE` and the imports `FORBIDDEN_FIELD_NAMES`,
  `TICKET_STATUSES`, `parseTicketFile` deleted. Header replaced (template passes the checker and carries every
  required field).
  Round-1 rework (code-reviewer R1): the imports `FORBIDDEN_FIELD_NAMES`, `TICKET_STATUSES` restored, and the three
  code-only assertions (base `735d77ea` lines 75, 83, 88-90) restored byte-unchanged in two tests whose titles name
  no document: `AC8 the parser exports three status forms` (was `AC8 the three status forms are explained and a bare
  stopped is said to be invalid`) and `AC8 and AC3 the parser forbids at least seven field names, including the
  governance names` (was `AC8 and AC3 the doc lists every forbidden field name the parser exports, as list items`).
  Title choice: the original titles minus their document wording, as the reviewer suggested and as the spec did for
  e425 AC8 / e428 AC5. `parseTicketFile` stays out of the import (nothing uses it).
- `test/e427-ticket-format-doc.test.mjs`: deleted (`git rm`).
- `test/e425-stop-ticket-batch.test.mjs`: AC1, AC6, AC16 deleted. AC5 doc half deleted, retitled. AC8 `LANE`
  assertion deleted; `C["C-LP2"]` spec-literal sanity kept [S2-literal]. AC10 `bullet` + three assertions deleted,
  retitled. AC14 unchanged. `LANE`, `LANE_LINES`, `TICKET_FORMAT`, FROZEN `C-LP1`, `C-LP3`, `C-TF1`..`C-TF4`
  deleted (the `C-CR` line kept byte-identical, trailing comma included). Header clause on docs/lane-protocol.md §3
  and the E499 re-pin's C-TF2 clause trimmed.
- `test/e426-ticket-scenarios-fixed.test.mjs`: AC8 deleted; AC9 loses the `docs/ticket-format.md` entry of
  `ADDED` (loop lines unchanged). `TICKET_DOC`, `docSection`, `C-TF1`, `C-TF2`, the `// Item (5)` comment and the
  AC8 banner deleted. `TMP`, `after`, `runChecker` kept.
- `test/e428-tracker-mirror.test.mjs`: `TF_FILE`, `BASE_TF_WHERE`, `BASE_TF_H2`, `BASE_TF_SOURCE_ROW`,
  `OLD_TF_CHILD`, the `[TF_FILE]` hash entry and its two re-pin comments deleted. Doc assertions deleted in AC2,
  AC3, AC4, AC5 (format text), AC7, AC8, AC10, AC11. AC8: `sourceWrites(integ, ticket, map)` (no `fmt`, no
  `offDefault` assertion), `docs/config.md` out of the no-config-key loop. AC12: `TF_FILE` out of the scan;
  `scanned` counter and its `> 20` assertion deleted. AC4, AC5 (format text), AC12 retitled. Header hash-base
  sentence no longer names the ticket format.
- `test/e455-ticket-checker-strict.test.mjs`: the six AC8 and two AC9 tests, with `DOC`, `docSection`,
  `EXPLANATIONS`, `sentences`, `paragraphs`, `CONFIG_DOC`, `bullet` and the banners, deleted. Header `AC1-AC9`
  → `AC1-AC7`.
- `test/e513-ticket-rules.test.mjs`: S11 and `TF_NO_RM_PARA` deleted. S12: E511 ticket reads, `files`,
  `check-tickets` run, `agc trial` runs, `SUITE_LINE` and the `{ timeout: 900000 }` option deleted; `commands`
  built from `s1Line(tests)` and the two `words()` assertions kept byte-unchanged [S2-literal]; retitled.
  Header no longer says the format document states the rule or that S12 runs the commands.
- `test/e513-trial.test.mjs`: S8 from the `docs/install.md` read to the end of the test deleted; WHY comment
  drops "and the install guide"; retitled.

### Retitles (exact, from the spec's Copy / Strings)

- e425 AC5: `AC5: the fixed stop wordings pass check-tickets`
- e425 AC10: `AC10: a device-or-person ticket is listed under awaiting manual verification with its check`
- e428 AC4: `AC4: the Ticket files bullet carries C-SW1 in place of the old one-item sentence; e423 fragments kept; C-TF1 bullet 3`
- e428 AC5: `AC5 (format text): the C-TF1 copy is an intro and six bullets`
- e428 AC12: `AC12: every added or changed line in the three files holds no URL, repo-only path, bare ticket id, version label, quoted error code or vendor name`
- e513 S12: `S12: each rewritten E511 S1 command parses as the shell would — node first, the trial line and the trial section kept whole`
- e513 S8: `S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line`

## Open Interface Details

- e428 AC5 (format text) "WHY comment trimmed": the old WHY described only the doc placement and the map example,
  both deleted; replaced by one line saying the other tests index the six C-TF1 bullets by position.
- e455 header: kept the WHY sentence "every rule the format doc states must be enforced" — it motivates the
  checker tests (AC1–AC7), not a deleted read; only `AC1-AC9` → `AC1-AC7` changed.
- e513-ticket-rules S12: dropped the test's `{ timeout: 900000 }` option — it existed only for the deleted
  `agc trial` runs; no assertion changed.

## Red Reasons

- None: T-E528-01 writes no red test. S1 exit 0, S2 73/73 pass.
- S3 (command) is red until T-E528-02 repoints `docs/tickets/E513.md` lines 139, 161, 168 (old S8/S12 titles,
  deleted S11) — see the manifest.

CI runnability: the 7 surviving files run headlessly under `node --test`, no interaction.
