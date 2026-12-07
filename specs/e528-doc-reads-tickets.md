# e528-doc-reads-tickets

## Problem Statement
Eight test files read repository documents (git-tracked `.md` files outside `content/`, `templates/` and
`test/fixtures/`): `docs/ticket-format.md`, `docs/lane-protocol.md`, `docs/config.md`, `docs/install.md` and the
E511 ticket files. They pin wording, structure, hashes or feed a document's example to the checker, so editing a
document turns the suite red. The human ruled (R11, R12, R14, R20 in
`docs/discussions/2026-12-07-install-pins-e521.md`) that no test reads a document and that document-equals-code
checks go with nothing in their place. This feature deletes those assertions from the owned test files, keeps every
assertion that reads no document byte-unchanged, and repoints the three `docs/tickets/E513.md` Verification lines
that name a changed test.

## User Stories
- As a maintainer editing a document, I want no test to read it, so that a wording change cannot turn the suite red.
- As the named-test check, I want every Verification line naming a test to name a test that exists, so that `check-scenario-tests.mjs --run` stays green.

## Acceptance Criteria
Ticket: docs/tickets/E528.md

Scenarios: S1, S2, S3.

### Survey (re-checked on this branch, base `735d77ea`)
`scripts/check-doc-reads.mjs` exists (E522). It scans statically and reports reads (`readFileSync`/`readFile`,
helpers reaching them, `git show`/`git archive`, `.md`-filtered `readdirSync`) whose target resolves to a document.
Exit 1 lists each file and its documents; exit 0 means none. On each owned file before the change (all exit 1):

| file | documents the checker reports |
|---|---|
| `test/e422-ticket-format-doc.test.mjs` | docs/ticket-format.md |
| `test/e425-stop-ticket-batch.test.mjs` | docs/lane-protocol.md, docs/ticket-format.md |
| `test/e426-ticket-scenarios-fixed.test.mjs` | docs/ticket-format.md |
| `test/e427-ticket-format-doc.test.mjs` | docs/ticket-format.md |
| `test/e428-tracker-mirror.test.mjs` | docs/config.md, docs/ticket-format.md |
| `test/e455-ticket-checker-strict.test.mjs` | docs/config.md, docs/ticket-format.md |
| `test/e513-ticket-rules.test.mjs` | docs/ticket-format.md |
| `test/e513-trial.test.mjs` | docs/install.md |

The checker misses two reads that the ticket's rule still covers (both confirmed by probe): e426 AC9 reads
`docs/ticket-format.md` through a path held in an object key, and e513-ticket-rules S12 reads
`docs/tickets/E511a.md`–`E511f.md` through a template path. Both are listed below.

### Reading rule applied (the ticket's *How to change them*, and S2; same rule as lane e523)
- An **assertion reads a document** when any value it asserts on, or any value in its message, is derived from
  document text, or when it checks the outcome of a command run over a document (R20). Such an assertion is deleted.
- An assertion whose operands come only from code, `dist/`, `content/**`, `templates/**`, temp fixtures or constants
  in the test file **stays byte-unchanged** (S2), even when the rest of its test goes. Cases decided by this are
  marked **[S2-literal]**.
- A test left with no assertion is deleted; a file left with no test is deleted (e427). A constant, helper or import
  left unused is deleted. A title that describes a document check it no longer makes is replaced with the exact title
  given below; other titles stay. Header/section comments that describe a deleted read are trimmed (comments only).
- **No fake-file replacement (R11)**: every read here is a wording/structure/hash pin or a document-equals-code check
  (R12), including the three that feed the doc's example ticket to the checker (e422, e426 AC8, e455 AC8), which the
  ticket names for deletion. No behaviour test takes a document as its input.

### Per-file changes (qa-engineer, T-E528-01)

**`test/e422-ticket-format-doc.test.mjs`** (keeps 2 tests)
- Delete the 14 tests that read `DOC`: every `AC8 …`/`AC8 and AC3 …` test from `AC8 every field the parser exports has its own row in the field table` through `AC8 the example is generic: no tracker link, no local path, and it shows an added-during-build scenario`.
- Keep unchanged: `AC8 templates/ticket.md, written to a temp file, passes the checker with exit 0` and `AC8 the template carries every required field name and ends with an empty Added during build section` (they read `templates/ticket.md`).
- Delete `DOC`, `section`, `EXPLANATIONS`, `EXAMPLE`, and the imports `FORBIDDEN_FIELD_NAMES`, `TICKET_STATUSES`, `parseTicketFile`. `TICKET_FIELDS`, `TMP`, `after`, `runChecker` stay.
- Header comment: replace with a description of what remains (`templates/ticket.md` passes the checker and carries every required field); no mention of `docs/ticket-format.md`. File name unchanged.

**`test/e427-ticket-format-doc.test.mjs`** — its only test (`AC16 …`) reads `docs/ticket-format.md` throughout: **delete the file** (`git rm`). No done ticket names it.

**`test/e425-stop-ticket-batch.test.mjs`**
- Delete tests `AC1` (all `LANE`/`LANE_LINES`), `AC6` (all `TICKET_FORMAT`), `AC16` (all `TICKET_FORMAT`).
- `AC5`: delete the doc half (the `// Doc half` comment, `paras`, `i`, the three assertions on `paras`/`statusSection`, `statusSection`). Checker half unchanged. Retitle to exactly: `AC5: the fixed stop wordings pass check-tickets`.
- `AC8`: delete the `assert.ok(LANE.includes(...), "lane protocol (C-LP2) requires the reason to name the blocking path")` assertion. **[S2-literal]** `assert.ok(C["C-LP2"].includes(...), "spec literal sanity")` stays. Title unchanged (names no document).
- `AC10`: delete `bullet` and its three assertions. Retitle to exactly: `AC10: a device-or-person ticket is listed under awaiting manual verification with its check`.
- `AC14` stays unchanged (only `existsSync` and a `SHIPPED_DOCS` constant; reads `content/**`).
- Delete `LANE`, `LANE_LINES`, `TICKET_FORMAT` and the FROZEN COPY entries `C-LP1`, `C-LP3`, `C-TF1`, `C-TF2`, `C-TF3`, `C-TF4` (now unused). `C-LP2` stays (AC8). `read`, `count`, `norm`, `cells`, `block`, `nonBlank` stay (AC3/AC4/AC13/AC14). Trim the header and re-pin comments of clauses about the deleted entries / doc checks only.

**`test/e426-ticket-scenarios-fixed.test.mjs`**
- Delete test `AC8` (all `TICKET_DOC`).
- `AC9`: delete the `"docs/ticket-format.md": ["C-TF1", "C-TF2"],` entry from `ADDED` (its `raw.includes` assertions read the document, and the C-TF1/C-TF2 hygiene iterations go with it). Every assertion line in the loop stays byte-unchanged. Title unchanged.
- Delete `TICKET_DOC`, `docSection`, the C entries `C-TF1`, `C-TF2` and the `// Item (5) …` comment above them. `TMP`, `after`, `runChecker` stay (AC10). Trim the `// AC8 (ruled item (5) -> option (a))` banner.

**`test/e428-tracker-mirror.test.mjs`** (doc halves go, content halves and constant sanity checks stay)
- Delete `TF_FILE`, `BASE_TF_WHERE`, `BASE_TF_H2`, `BASE_TF_SOURCE_ROW`, `OLD_TF_CHILD`, the `[TF_FILE]` entry of `BASE` with its two re-pin comments (the whole-file hash). `C_TF1`, `bulletsOf`, `TF_B`, `TF_MAP_B`, `MAP_ONE_ROW`, `MAP_EXAMPLE` stay (constant sanity checks and AC5 behaviour use them).
- `AC2`: delete `doc`, `doc.includes(TF_B[1])`, `!doc.includes(OLD_TF_CHILD)`, `count(doc, MAP_ONE_ROW)`. Sanity asserts on `TF_B[1]`/`TF_MAP_B[2]` stay. Title unchanged.
- `AC3`: delete `assert.ok(read(TF_FILE).includes(TF_B[5]), …)`. Title unchanged.
- `AC4`: delete `doc`, `doc.includes(TF_B[2])` and the `| \`source\` |` row assertion. Retitle to exactly: `AC4: the Ticket files bullet carries C-SW1 in place of the old one-item sentence; e423 fragments kept; C-TF1 bullet 3`.
- `AC5 (format text)`: delete everything except **[S2-literal]** `assert.equal(TF_B.length, 6, "sanity: intro + six bullets");` (and its WHY comment trimmed). Retitle to exactly: `AC5 (format text): the C-TF1 copy is an intro and six bullets`.
- `AC5 (behaviour)` unchanged.
- `AC7`: delete `doc` and `doc.includes(TF_B[4])`. Title unchanged.
- `AC8`: delete `const doc = read(TF_FILE)`; remove the `fmt` parameter from `sourceWrites` and its `assert.ok(fmt.includes(RULE.offDefault), …)` line, and drop `doc` from the `sourceWrites(text, doc, ticket, map)` call (now `sourceWrites(text, ticket, map)`; the deepEqual is otherwise unchanged); delete `doc.includes(TF_MAP_B[0])` and `doc.includes(TF_B[4])`; remove `"docs/config.md"` from the no-config-key loop (`tools/config.ts`, `dist/tools/config.js` stay). Title unchanged.
- `AC10`, `AC11`: delete the `read(TF_FILE).includes(…)` assertion. Titles unchanged.
- `AC12`: remove `TF_FILE` from the scanned list. Delete `let scanned`, `scanned++` and `assert.ok(scanned > 20, …)`: its operand counted document lines (probe: 10 without them), so it read a document; the per-file `added.length > 0` guard still blocks a vacuous pass. Retitle to exactly: `AC12: every added or changed line in the three files holds no URL, repo-only path, bare ticket id, version label, quoted error code or vendor name`.
- Header comment: drop the ticket format from the hash-base sentence.

**`test/e455-ticket-checker-strict.test.mjs`**
- Delete the six `AC8 …` tests and the two `AC9 …` tests (lines ~512–589), with `DOC`, `docSection`, `EXPLANATIONS`, `sentences`, `paragraphs`, `CONFIG_DOC`, `bullet` and the `// ---------- AC8/AC9 ----------` banners. AC1–AC7 unchanged. Header comment: drop "AC9"/"the format doc states" only where it describes the deleted reads.

**`test/e513-ticket-rules.test.mjs`**
- Delete test `S11` and `TF_NO_RM_PARA`.
- `S12`: delete the per-ticket reads of `docs/tickets/E511*.md` (`text`, `verifications` and the three assertions on them), `files`, the `check-tickets` run over them and its assertion (R20), and the `node(ROOT, argv.slice(1), …)` run with its exit-0 assertion (runs `agc trial` over `docs/lane-protocol.md`). **[S2-literal]** Keep `commands` built from the constants (`commands.push([id, s1Line(tests).slice("- Verification: command ".length)])` per `E511_TESTS` entry) and the two `words()` assertions (`argv[0] === "node"`, quoting) unchanged. Delete `SUITE_LINE`. `SERVED`, `s1Line`, `words`, `E511_TESTS`, `CHECK_TICKETS` (S10) stay. Retitle to exactly: `S12: each rewritten E511 S1 command parses as the shell would — node first, the trial line and the trial section kept whole`.
- Header comment: drop "the ticket format document states that rule" and the S12 run sentence.

**`test/e513-trial.test.mjs`**
- `S8`: delete from `const doc = fs.readFileSync(…docs/install.md…)` to the end of the test body; trim "and the install guide" from the WHY comment. Comment-header and usage-text halves unchanged. Retitle to exactly: `S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line`.

### Ticket Verification lines (sr-engineer, T-E528-02; R14)
Only these lines of `docs/tickets/E513.md` change.

- Line 139 (S8 stays, new title): `- Verification: test test/e513-trial.test.mjs — S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line`
- Line 161 (S11 deleted): becomes `- Verification: automated test`, then, before the blank line and `### S12` heading, a blank line and `Its named test was removed by E528 because it read a document.`
- Line 168 (S12 stays, new title): `- Verification: test test/e513-ticket-rules.test.mjs — S12: each rewritten E511 S1 command parses as the shell would — node first, the trial line and the trial section kept whole`

No other done ticket names a changed test (`grep -rlnE "Verification: test test/(e422|e425|e426|e427|e428|e455|e513)" docs/tickets/` finds only E513).
Then sr-engineer runs S1, S2 and S3's commands; all exit 0.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| title.e425-ac5 | `AC5: the fixed stop wordings pass check-tickets` | authored-here — old title minus the ticket-format clause |
| title.e425-ac10 | `AC10: a device-or-person ticket is listed under awaiting manual verification with its check` | authored-here — old title minus the lane-protocol clause |
| title.e428-ac4 | `AC4: the Ticket files bullet carries C-SW1 in place of the old one-item sentence; e423 fragments kept; C-TF1 bullet 3` | authored-here — old title minus the source-row clause |
| title.e428-ac5 | `AC5 (format text): the C-TF1 copy is an intro and six bullets` | authored-here — retitle rule of docs/tickets/E528.md |
| title.e428-ac12 | `AC12: every added or changed line in the three files holds no URL, repo-only path, bare ticket id, version label, quoted error code or vendor name` | authored-here — four files become three |
| title.e513-s12 | `S12: each rewritten E511 S1 command parses as the shell would — node first, the trial line and the trial section kept whole` | authored-here — retitle rule of docs/tickets/E528.md |
| title.e513-s8 | `S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line` | authored-here — old title minus the docs/install.md clause |
| e513.removed | `Its named test was removed by E528 because it read a document.` | docs/tickets/E528.md *How to change them* (R14) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

Tasks: T-E528-01 (qa-engineer: the 8 test files), T-E528-02 (sr-engineer: the three E513 Verification lines + S1–S3 validation, depends on T-E528-01).

## Out of Scope
- Rewriting any document (E532–E537); `docs/tickets/E528.md` beyond its `status`, Verification, `## Open question`, `## Decisions made during the work` and `## Added during build` parts.
- Stale tests unrelated to documents, and wording-lock tests on `content/**` or code (R15).
- The test that runs the check over all of `test/` (E538).
- Renaming any test file.

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is on this branch's base (`735d77ea`).
- No design file; mode no-design. Resource Audit: the ticket cites only repo paths; no external references.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E528 | Delete document-reading assertions from the 8 owned test files (e427 deleted whole; keep non-document assertions unchanged; 7 exact retitles), repoint the E513 S8/S11/S12 Verification lines | E522 | 9 | `test/e422-ticket-format-doc.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs`, `test/e427-ticket-format-doc.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e455-ticket-checker-strict.test.mjs`, `test/e513-ticket-rules.test.mjs`, `test/e513-trial.test.mjs`, `docs/tickets/E513.md` | — |
