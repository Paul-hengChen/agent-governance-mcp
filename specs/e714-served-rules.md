# e714-served-rules

## Problem Statement

The constitution, the coordinator's fragments and the role SOPs reach every agent, and some of their sentences do not say
what the server and the tools do: which evidence a PASS needs, how a report's file name is built from a task id, which
write needs `agent_id`, who applies the build exemptions, how the header of a first fan-out manifest looks. An agent that
follows such a sentence is rejected, or does the wrong thing without a rejection. The texts are corrected; no tool changes.

## User Stories

- As an agent in a role, I want the rules I am given to match what the server accepts, so that my writes pass the first time.
- As an integrator in a new workspace, I want the SOP to say how a first manifest starts, so that the tools can read it.
- As a person whose repository keeps agc's files local, I want the SOPs to say what stays on the primary checkout and what is deleted with the worktree.

## Acceptance Criteria

Ticket: docs/tickets/E714.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17.

No scenario was added at this cut: every test that turns red because of the new texts is in the ticket's allowed paths.

## Design

### The change is ready

| file | who applies it | with task |
|---|---|---|
| `docs/discussions/2026-12-25-doc-check-and-readme-highlights/E714-tests.diff` | qa-engineer | T-E714-01 |
| `docs/discussions/2026-12-25-doc-check-and-readme-highlights/E714.diff` | sr-engineer | T-E714-10 |

- From the root of the worktree: `patch --no-backup-if-mismatch -p1 < <file>`. Never `git apply`. Each file is applied once,
  whole, with the first task of its role; each later task checks its own files against the scenarios and commits them.
- No role applies both files. qa-engineer does not open `E714.diff`; sr-engineer edits no test.
- The words were checked against the code one by one and are approved with the ticket. Start from them. Change one only for
  a reason that the review can check, and write the reason under `## Decisions made during the work` in the ticket file.
- A changed word moves the golden files, the size limits and the pins that hold it. Those are qa-engineer's, so sr-engineer
  returns such a case instead of editing a test.

### Where each scenario is built and tested

| scenario | text | built in | tested in |
|---|---|---|---|
| S1 | `content/const-06-chain-31-head.md` | T-E714-10 | T-E714-01 |
| S2 | `content/const-06-chain-31-head.md`, `content/skill-code-reviewer.md`, `content/skill-reviewer-visual.md` | T-E714-10, T-E714-12 | T-E714-01 |
| S3 | `content/const-05-core-standards.md`, `content/skill-code-reviewer.md` | T-E714-10, T-E714-12 | T-E714-01 |
| S4 | `content/const-08-chain-31-mid.md` | T-E714-10 | T-E714-01 |
| S5 | `content/const-07-design-chain-gates.md`, `content/const-13-design-chain-s4.md`, `content/constitution-rationale.md`, `content/skill-reviewer-visual.md` | T-E714-10, T-E714-11, T-E714-12 | T-E714-01 |
| S6 | `content/const-05-core-standards.md`, `content/const-10-chain-31-tail.md` | T-E714-10 | T-E714-01 |
| S7 | `content/const-05-core-standards.md`, `content/const-15-core-tail.md` | T-E714-10, T-E714-11 | T-E714-01 |
| S8 | `content/coord-03-core-fallback.md` | T-E714-11 | T-E714-01 |
| S9 | `content/constitution-rationale.md` | T-E714-11 | T-E714-02 |
| S10 | `content/skill-conductor.md` | T-E714-12 | T-E714-02 |
| S11 | `content/skill-pm.md`, `content/skill-architect.md` | T-E714-12 | T-E714-02 |
| S12, S14, S15, S16 | `content/skill-integrator.md` | T-E714-13 | T-E714-02 |
| S13 | `content/skill-integrator.md`, `content/skill-code-reviewer.md` | T-E714-12, T-E714-13 | T-E714-02 |
| S17 | `content/server-introduction.md` | T-E714-11 | T-E714-02 |

### Size of the tasks

A task is at most 5 files and 300 lines. The constitution defines that limit for a sr-engineer task; this run's manifest
asks it of every task and has no exception for this ticket, so the qa-engineer tasks keep to it too. The new test file has
401 lines, so two tasks share it: T-E714-01 checks lines 1–228 (the helpers and S1–S8), T-E714-02 lines 229–401 (S10–S17).
The patch creates the file whole, so the commit of T-E714-01 holds all of it, and T-E714-02 commits only what it
corrects there, together with the test of S9. The order inside a role is the order of the ids.

### Tests

- One new file, `test/e714-served-rules.test.mjs`, for every scenario but S9, whose test goes into
  `test/compose-equivalence.test.mjs`. The creation of the new file is authorized here.
- Pins, size limits, the copies under `test/fixtures/` and the golden files are in the patch. qa-engineer does not run
  `scripts/capture-constitution-golden.mjs`: before the texts are in, it would write the old texts back.
- qa-engineer writes `qa_reports/expected-red_e714-served-rules.txt` from a run after T-E714-09, not from this paragraph.
  The trial below gives 60 red tests: the 16 of the new file, the test of S9, 37 more in files the patch edits, and six in
  files that nobody edits, because they compare the texts with a copy, a golden file or a size limit:

| file | red test |
|---|---|
| `test/e516-spec-workshop-git-grant.test.mjs` | S5, the context caps |
| `test/e517-coord-batch-stop-lease.test.mjs` | E517 S3 |
| `test/e573-capture-stand-in.test.mjs` | S1, a capture on a scratch copy |
| `test/e607-pm-core.test.mjs` | E607 S1 |
| `test/e609-architect-core.test.mjs` | E609 S1 |
| `test/skill-manifest.test.mjs` | t-golden-byte-identity |

  These six belong in the list too, and turn green with the texts.
- The ticket's `Verification: automated test` lines get the file and the title of their test, as the ticket format says.
- T-E714-10 puts every text into the working tree, so the tests turn green there at once. As commits, the lane is green only
  from the commit of T-E714-13 on.

### Checks after the texts are in (T-E714-13)

| check | expected |
|---|---|
| `npm run build` and `npm audit --audit-level=high` | exit 0, and no change under `dist/`, which holds none of these texts |
| `node scripts/capture-constitution-golden.mjs` | changes no file under `test/fixtures/compose-golden/` |
| `git diff --numstat 92989e50 -- content/` | for each of the 16 files, as many lines added as deleted: no file under `content/` changes its line count, so no citation of `docs/agent-map.md` moves |
| `npm run check:no-comments` | exit 0 |
| `npm run check:agent-map` | exit 0 |
| `node scripts/fanout.mjs check specs/fanout-e710-e717.md e714 --base origin/main` | exit 0 |
| the full suite, as `docs/lane-protocol-addendum.md` §3 gives it: `npm run pretest`, then the run under `scripts/test-lock.mjs` with its two reporters, then `node scripts/check-scenario-tests.mjs --results <file>` | no failed test; the checker exits 0. code-reviewer runs this sequence before PASS, on committed files |

### Tried

On a scratch copy of `2e4db85a`, made with `agc trial`, both files applied without a reject, an offset or a leftover copy. The
test files that mention `content`, `compose`, `skill` or `prompt` ran twice, 4,327 tests each time:

- With the tests patch alone, 66 failed: the 60 above, and six that need a git checkout, which the scratch copy is not
  (`test/e178a-integrator-role.test.mjs`, `test/e522-check-doc-reads.test.mjs`, `test/release-staging.test.mjs`). These three
  files pass in the worktree.
- With both patches only those six failed. One test was skipped, because it needs a commit that the copy did not have.
- `scripts/capture-constitution-golden.mjs` changed no golden file, no file under `content/` changed its line count, and
  `scripts/check-no-comments.mjs` and `scripts/check-agent-map.mjs` exited 0.

The whole suite did not run in this trial. The record says that it passed with all patches of the run together.

### No architecture step

Texts only: no interface, no data model, no code. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| served.rules | the added lines of `docs/discussions/2026-12-25-doc-check-and-readme-highlights/E714.diff`, character for character; the ticket asks to name the file here instead of copying its texts | ticket E714, Context |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- What the integrator does under `"waveDoneAt": "pr-open"` with a conductor (ruling R10).
- The names of the evidence files in other documents, which say `<task-id>` as the constitution does.
- Server and `agc` code, `dist/`, `docs/`, `README.md`, `CLAUDE.md`, `templates/`, and every file of `content/` and `test/` that *Cut* does not name.
- `docs/backlog.md` and `CHANGELOG.md`: the integrator's.

## Dependencies / Prerequisites

None: the ticket depends on no other, and no lane of the wave shares a file with this one. No question is open, and there is
no external reference. Visual Structural Assertions omitted: no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E714-01 | qa-engineer: apply the tests patch whole; check the new test file, lines 1–228: helpers and S1–S8 | none | 1 | `test/e714-served-rules.test.mjs` |
| T-E714-02 | qa-engineer: check the new test file, lines 229–401: S10–S17; and the test of S9 | T-E714-01 | 2 | `test/e714-served-rules.test.mjs`, `test/compose-equivalence.test.mjs` |
| T-E714-03 | qa-engineer: the size limits and the pins of the constitution and the coordinator (S5, S7, S8) | T-E714-01 | 5 | `test/context-budget.test.mjs`, `test/e130-lane-default.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e604-core-sop-wins.test.mjs` |
| T-E714-04 | qa-engineer: the pins and the copies of the code-reviewer, pm and architect SOPs (S2, S3, S11, S13) | T-E714-01 | 5 | `test/e556-fields-schema.test.mjs`, `test/e606-code-reviewer-core.test.mjs`, `test/fixtures/e606/expected-core.md`, `test/fixtures/e607/expected-core.md`, `test/fixtures/e609/expected-core.md` |
| T-E714-05 | qa-engineer: the pins of the integrator SOP, first part (S12, S13, S15, S16) | T-E714-01 | 5 | `test/e226-integrator-sop-portable.test.mjs`, `test/e292-integrator-sop.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e447-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs` |
| T-E714-06 | qa-engineer: the pins of the integrator SOP, second part (S12, S14, S15) | T-E714-01 | 5 | `test/e472-integrator-merge.test.mjs`, `test/e492-stage6-any-host.test.mjs`, `test/e494-launcher-refusal.test.mjs`, `test/e508-fresh-session.test.mjs`, `test/e568-close-old-manifests.test.mjs` |
| T-E714-07 | qa-engineer: the pins of the abandoned lane and the conductor SOP, and the golden files of the hook and the coordinator (S5, S7, S8, S10, S15) | T-E714-01 | 5 | `test/e620-integrator-post-split.test.mjs`, `test/e700-sop.test.mjs`, `test/fixtures/compose-golden/hook-full.txt`, `test/fixtures/compose-golden/hook-lite.txt`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt` |
| T-E714-08 | qa-engineer: the golden files of the full constitution (S1–S7) | T-E714-01 | 4 | `test/fixtures/compose-golden/build-full-design-fd.txt`, `test/fixtures/compose-golden/build-full-design.txt`, `test/fixtures/compose-golden/build-full-nondesign-fd.txt`, `test/fixtures/compose-golden/build-full-nondesign.txt` |
| T-E714-09 | qa-engineer: the golden files of the lite constitution (S3, S6, S7); then the expected-red list from a run | T-E714-02, T-E714-03, T-E714-04, T-E714-05, T-E714-06, T-E714-07, T-E714-08 | 4 | `test/fixtures/compose-golden/build-lite-design-fd.txt`, `test/fixtures/compose-golden/build-lite-design.txt`, `test/fixtures/compose-golden/build-lite-nondesign-fd.txt`, `test/fixtures/compose-golden/build-lite-nondesign.txt` |
| T-E714-10 | sr-engineer: apply the text patch whole; the constitution's standards and gates (S1–S7) | T-E714-09 | 5 | `content/const-05-core-standards.md`, `content/const-06-chain-31-head.md`, `content/const-07-design-chain-gates.md`, `content/const-08-chain-31-mid.md`, `content/const-10-chain-31-tail.md` |
| T-E714-11 | sr-engineer: §4, the document order, the rationale, the coordinator and the introduction (S5, S7, S8, S9, S17) | T-E714-10 | 5 | `content/const-13-design-chain-s4.md`, `content/const-15-core-tail.md`, `content/constitution-rationale.md`, `content/coord-03-core-fallback.md`, `content/server-introduction.md` |
| T-E714-12 | sr-engineer: the SOPs of architect, pm, code-reviewer, reviewer-visual and conductor (S2, S3, S5, S10, S11, S13) | T-E714-10 | 5 | `content/skill-architect.md`, `content/skill-pm.md`, `content/skill-code-reviewer.md`, `content/skill-reviewer-visual.md`, `content/skill-conductor.md` |
| T-E714-13 | sr-engineer: the integrator SOP (S12–S16); then the checks under *Checks after the texts are in* | T-E714-11, T-E714-12 | 1 | `content/skill-integrator.md` |
