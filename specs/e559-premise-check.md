# e559-premise-check

## Problem Statement
The ticket reviewer's first check confirms that each cited `file:line` matches its source, so a ticket that cites a
correct rule line and still draws a wrong conclusion from it passes review (the discussion record's Background,
case 1). E559 adds a seventh item to the *Checks* list of the ticket-reviewer SOP: confirm each claim about what an
artifact contains, who reads it, or what a process can or cannot do against a real instance or the enforcing code,
and treat a depended-on claim that the instance contradicts or nothing can confirm as a blocking challenge. Served
text and tests only: no server code, no gate.

## User Stories
- As a human approving a spec-workshop run, I want the ticket reviewer to check premises against real files, so
  that a ticket built on a misread rule is challenged before approval.
- As an adopter of agc, I want the new check worded generically, so that it applies to my project without naming
  files of the agc repository.

## Acceptance Criteria
Ticket: docs/tickets/E559.md

Scenarios: S1, S2, S3, S4.

## Copy / Strings

Served text (`content/**` ships to every adopter: no repo-only path, no ticket id, no `/` inside a code span).
sr-engineer writes these exactly; qa-engineer pins them.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| tr.opening | `Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check seven things:` | ticket E559 Context ("The opening sentence's count changes from six to seven"); replaces the same line ending `six things:` |
| tr.check7 | `7. Every claim the record or a ticket makes about what an artifact contains, who reads it, or what a process can or cannot do holds for a real instance: open an existing file of that kind, or the code that enforces the rule, and confirm the claim against it, not only against the rule text it cites. A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.` | ticket E559 Context, second paragraph, and ruling R3 of the discussion record; authored-here only as to sentence form |

Placement: tr.check7 is a new line directly after the line `6. No internal URL or codename.`, before the blank
line that precedes `## Blocking and closing`. Every other byte of `content/skill-ticket-reviewer.md` stays as it is
on the cut base (S4).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The other six checks (check 3 included), the *Blocking and closing* rules, the rest of the ticket-reviewer SOP.
- The spec-workshop SOP; the architecture-map pointer in `CLAUDE.md` (E560).
- `test/e497-raw-text-tests.test.mjs` (pins check 3 by its line start, unchanged), compose goldens,
  `test/context-budget.test.mjs` (no ticket-reviewer cap), `content/const-*.md`, `dist/**`, `package*.json`,
  `CHANGELOG.md`.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer, post-PASS.

## Dependencies / Prerequisites
- Ruling R3 of `docs/discussions/2026-12-10-agent-architecture-map.md` stands; not reopened. Scope is the fan-out
  manifest's e559 row (`specs/fanout-agent-architecture-map.md`), batch lane, manifest-tier cut approval.
- No `design/e559-premise-check.md`: mode = no-design; no Visual Structural Assertions.
- Resource Audit: the ticket, the record and the manifest are in-repo; no external reference.
- Premises confirmed against the files (PM probe, cut base `a418a0d7`):
  - `content/skill-ticket-reviewer.md:16` holds `Then check six things:` and lines 18–23 hold checks 1–6.
  - `test/e481-ticket-reviewer.test.mjs` pins the whole file (`SOP_COPY`, line 74; asserted at line 418), the
    opening sentence (lines 90 and 138, `S4.why`), and the exact numbered list (`S4.checks`, asserted at line 427,
    message "exactly the six checks"). The S4 test title (line 414) contains `checks six things`; line 9 and
    line 416 are comments naming six.
  - `docs/tickets/E481.md:91` is the S4 verification line quoting that title verbatim; it must change in the same
    commit as any title rename (done-ticket CI scenario check).
  - `test/e497-raw-text-tests.test.mjs:138` finds check 3 by the line start `3. Redo the test-impact check`: does
    not move.
  - Other tests that name the ticket reviewer (`test/e423-*`, `test/e466-*`, `test/e434-*`, `test/e453-*`,
    `test/e483-*`, `test/e428-*`, `test/e462-*`, `test/skill-frontmatter.test.mjs`, `test/subagent-templates.test.mjs`,
    `test/e478-*`, `test/e178a-*`, `test/e392-*`, `test/context-budget.test.mjs`) read the registry, file names,
    template or other SOPs, not the *Checks* text (grep on the cut base).
- e481's `scanServedText` content-wide rules apply to the new file; tr.check7 has no code span, no path, no id.
- Full-suite probe on the cut base (`node scripts/test-lock.mjs -- npm test`): exit 0, 5311 tests, 5308 pass, 0 fail (3 skipped); no red test, so no re-baseline scenario under `## Added during build`.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E559-01 | qa-engineer: tests for S1–S4 in a new e559 test file (S4 compares the SOP against its cut-base text with only tr.opening and tr.check7 changed); re-pin e481 `SOP_COPY`, `S4.why`, `S4.checks` (seven items) and rename the S4 title and messages from six to seven, updating the matching verification line of the done ticket E481 in the same commit; expected-red manifest | none | 3 | `test/e481-ticket-reviewer.test.mjs`, `test/e559-*.test.mjs`, `docs/tickets/E481.md` | — |
| T-E559-02 | sr-engineer: S1, S2 — change the opening line to tr.opening and add tr.check7 as item 7, exactly as in *Copy / Strings* | T-E559-01 | 1 | `content/skill-ticket-reviewer.md` | — |
| T-E559-03 | sr-engineer: S3, S4 — confirm the edit is generic (no code-span `/`, no ticket id, no banned token) and that the rest of the file is byte-identical to the cut base; run the e481, e497 and e559 suites and the full suite green | T-E559-02 | 1 | `content/skill-ticket-reviewer.md` | — |
