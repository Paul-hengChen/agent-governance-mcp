# e643-constitution-6-code-carries

## Problem Statement
Constitution §6 *Comment discipline* (`content/const-15-core-tail.md`, the bullet at lines 31-36) lets code carry WHAT/WHY comments, and code-reviewer's step 5d (`content/skill-code-reviewer.md:77`) only applies that bullet to added comments. The human ruled (discussion record `docs/discussions/2026-12-21-repo-comment-cleanup.md`, R5 replacing R4, and R12) that code carries no comments outside three exceptions, a WHY the code cannot show becomes a failing-on-break test or else the commit message, and code-reviewer sends back every added comment outside the exceptions, recording why when it keeps an outside-facing API doc comment.

## User Stories
- As an agent reading adopter code, I want code free of comments whose form and accuracy vary, so that I learn the code from the code.
- As a code-reviewer, I want step 5d to say every added comment outside the exceptions goes back, so that the rule is enforced at review.

## Acceptance Criteria
Ticket: docs/tickets/E643.md

- S1 — The constitution says no comments
- S2 — Code-reviewer sends added comments back
- S3 — Build and suite stay green

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| const6.comment-discipline | the five-line bullet below, replacing the whole current six-line bullet (`- **Comment discipline**: Comments say WHAT and WHY ...` through `... is sent back.`) | docs/tickets/E643.md S1; discussion record R5 |
| reviewer.5d | the one-line step 5d below, replacing the current line 77 | docs/tickets/E643.md S2; discussion record R5, R12 |

`const6.comment-discipline` (391 bytes with the trailing newline; the current bullet is 533):

```
- **Comment discipline**: Code carries no comments, except directives a tool reads (shebang,
  compiler or linter directives, build tags), legally required license headers, and doc
  comments of an API published to outside consumers that a doc generator reads. A WHY the code
  cannot show becomes a test that fails when the constraint breaks; failing that, it goes in
  the commit message.
```

`reviewer.5d` (234 bytes with the trailing newline, the same as the current line 77, so `content/skill-code-reviewer.md` stays exactly 16466 bytes):

```
5d. **Comment check**: Send back every comment the diff adds outside the Comment discipline exceptions, `agc check — comments` warnings included; a kept outside-facing API doc comment carries a one-line reason in the review report.
```

The dash in `agc check — comments` is U+2014 with single spaces, as today. Both texts cite no path at all, so nothing in them exists only in this repository; the bullet carries none of the tokens `test/e258a-comment-rule.test.mjs` AC4 forbids (`tw_`, `gate`, `PASS`, `E258`, `T-E`, `qa_reports`, `.current`, `review_reports`, a bare AC id).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Size constraint (stop condition)
`content/skill-code-reviewer.md` is 16466 bytes and must not exceed 16466 bytes after the change: `test/e118-reviewer-ac-completeness.test.mjs:286` (lane e638) and `test/e557-short-review-report.test.mjs:290` (lane e640) cap it there and are not owned by this lane. The step 5d rewrite above is size-neutral (234 bytes for 234 bytes). Only step 5d's line changes in that file; if a change to its wording is needed, trim inside step 5d only. If the file would exceed 16466 bytes, stop and report; never edit those two tests.

## Pins, goldens and caps this change moves
All within the ticket's allowed paths:
- `test/e258a-comment-rule.test.mjs` — the clause tests AC2 (WHAT/WHY, function body, `##` heading, doc-comment summary) are rewritten to the new clauses (no comments; the three exceptions; WHY to a test, else the commit message); AC5's reviewer-line assertions move to the new 5d text (sent back outside the exceptions; kept API doc comment with a one-line reason). The byte-exact `agc check — comments` prefix test, the single-bullet, position, ≤ 6 lines, AC4 jargon and control-character tests stay.
- `test/fixtures/compose-golden/*.txt` — the 11 goldens that carry the bullet (`build-{full,lite}-{design,nondesign}{,-fd}.txt`, `constitution-monolith.txt`, `hook-full.txt`, `hook-lite.txt`); `skill-coordinator-monolith.txt` does not carry it and does not move.
- `test/fixtures/e606/expected-core.md` — the step 5d line (the file stays 16466 bytes).
- `test/context-budget.test.mjs` — the zero-headroom caps at `:215` (lean always-on 6277), `:649` (stripped constitution 9624), `:708` (teamwork stripped bundle 20052), `:1058` (non-design constitution 7935) are re-baselined to the measured sizes (they go down: the bullet shrinks by 142 bytes).
- `test/e556-fields-schema.test.mjs:311` — the 16466-byte cap stays as is (size-neutral); touched only if a re-baseline is needed.
- `test/e516-spec-workshop-git-grant.test.mjs:294` S5, `test/e517-coord-batch-stop-lease.test.mjs` S3 and `test/e573-capture-stand-in.test.mjs` S1 (not owned) compare against those caps and goldens and pass once they are re-baselined; they are not edited.

## Chain
v5 chain, `dispatch_mode` feature: pm → qa-engineer → sr-engineer → code-reviewer.
- qa-engineer writes S1 and S2 into `test/e258a-comment-rule.test.mjs`, re-baselines the goldens, `test/fixtures/e606/expected-core.md` and the context-budget caps to the exact texts above (a scratch copy via `node bin/agc-init.mjs trial` may be used to measure; never `git checkout --`), and writes `qa_reports/expected-red_e643-constitution-6-code-carries.txt` listing the tests red until sr-engineer's edit lands.
- sr-engineer edits the two content files to the exact texts above, runs `npm run build` and `npm test`, does not edit qa's tests.
- code-reviewer judges, runs S3's `npm test`, writes PASS.
- New code and tests carry no comments (the new §6).

## Out of Scope
- The `agc check` comment scan (E644) and its documentation (E645).
- This repository's source comments (E647–E688).
- Any file outside the lane's owned set, including `docs/agent-map.md`, `docs/backlog.md`, `CHANGELOG.md`, other `content/**` and other `test/**`.

## Dependencies / Prerequisites
None. Wave 1 of `specs/fanout-e631-e692.md`; E631 waits for this lane. No external references (Resource Audit: the ticket names only tracked repo paths and the discussion record; no URL, design source or outside ticket system). No `design/<feature>.md`, mode no-design, so Visual Structural Assertions are omitted.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E643 | Constitution §6 says code carries no comments, and code-reviewer sends every added comment back | — | 16 | `content/const-15-core-tail.md`, `content/skill-code-reviewer.md`, `test/e258a-comment-rule.test.mjs`, `test/context-budget.test.mjs`, `test/fixtures/compose-golden/*.txt`, `test/fixtures/e606/expected-core.md` |
