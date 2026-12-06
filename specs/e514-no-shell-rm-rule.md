# e514-no-shell-rm-rule

## Problem Statement
A shell `rm` or `rmdir` whose target is command-substitution output or a variable makes some agent hosts stop and
ask a human even with permissions bypassed, and no allow rule or hook approval lifts the stop; an unattended lane
then has the command refused after a timeout. The `agc trial` command (shipped with E513) gives a way to run a
command on a scratch copy and remove it without a shell `rm`, but nothing in the constitution tells every role to
avoid the pattern in commands it composes itself. This feature adds one bullet to Constitution section 6 so the
rule reaches every role on every dispatch arm, written once.

## User Stories
- As an agent running unattended in a lane, I want the constitution to forbid a shell `rm` on a computed path, so that I never compose a command that stalls on a human prompt.
- As a maintainer, I want the rule to live in exactly one content fragment, so that it cannot drift between copies.

## Acceptance Criteria
Ticket: docs/tickets/E514.md

Scenarios: S1, S2, S3, S4. The ticket file is the contract; no scenario is added at the cut.

| scenario | task(s) | proof |
|---|---|---|
| S1 — section 6 carries the rule | T-E514-01a (test), T-E514-02 (bullet) | `node --test test/e514-*.test.mjs` |
| S2 — the rule ships on every dispatch arm | T-E514-01a (test), T-E514-02 (bullet) | `node --test test/e514-*.test.mjs` |
| S3 — the rule is written once | T-E514-01a (test), T-E514-02 (bullet) | `node --test test/e514-*.test.mjs` |
| S4 — full suite passes, done tickets' named tests found | T-E514-01b (goldens + caps), T-E514-02 | `node scripts/check-scenario-tests.mjs --run` (the ticket's own verification line) |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| const6.computed-path-rm | `**Computed-path rm**: no role runs or writes a shell `rm` or `rmdir` whose target is command-substitution output or a variable (e.g. `rm -rf "$d"` after `d=$(mktemp -d)`), inside `bash -c` / `sh -c` or not: some hosts stop for a human on it even with permissions bypassed. Remove a scratch copy through `agc trial` or the language's own file API (`fs.rmSync`, `shutil.rmtree`).` (preceded by `- ` at column 0) | docs/tickets/E514.md S1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Restating the rule in any role SOP (discussion ruling R10).
- Any tool change; `agc trial` itself belongs to E513.
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt` — it does not compose section 6 and stays byte-identical.
- Editing `test/e516-spec-workshop-git-grant.test.mjs` or any other test outside the lane's owned paths.

## Dependencies / Prerequisites
- E513 and E516 are merged on this lane's base (wave 4 of `specs/fanout-merged-waves.md`; lane `e514` owns the compose goldens and `test/context-budget.test.mjs` for this wave).
- No design file; mode = no-design. Visual Structural Assertions omitted.
- Integrator pre-dispatch constraints (carry into every hop):
  1. `test/e516-spec-workshop-git-grant.test.mjs` S5 reads each of the four context-budget caps by test title and requires title number == asserted number == measured size. Set each raised cap EXACTLY to its measured value in both the title and the assertion (verifier's rough figures: 6222 / 9689 / 20153 / 7777 — re-measure, do not copy), and record each raise in the file's bump history. Do not edit the e516 test.
  2. `scripts/capture-constitution-golden.mjs` writes the checkout's absolute path into the `build-*` goldens; replace it with `<AGC_INSTALL_ROOT>` in each regenerated golden, or compose-equivalence and the e469 install-path S5 test fail.
  3. `test/fixtures/compose-golden/skill-coordinator-monolith.txt` stays byte-identical.
  4. The bullet goes after the `**Tool-internal ops**` sub-bullet and directly before `- **Information hygiene**` (pinned by `test/e231-info-hygiene-rule.test.mjs`); `**Generic citation**` stays directly before `**Comment discipline**` with nothing between that and section 7 (`test/e258a-comment-rule.test.mjs`). Find pins by assertion text, not line number; `test/e492-stage6-any-host.test.mjs` pins a section 6 line — check it still holds.
  5. Keep context-budget titles in sync with caps (`test/e269-budget-title-sync`).
  6. No absolute paths or full host URLs in new text; `content/**` ships to every adopter, so the bullet cites no repo-only path.
- Expected-red: T-E514-01a's S1–S3 tests and T-E514-01b's regenerated goldens / raised caps are red until T-E514-02 lands the bullet; qa-engineer lists them in `qa_reports/expected-red_e514-no-shell-rm-rule.txt`. qa-engineer computes the goldens and caps from the ticket's verbatim bullet text (e.g. on a scratch copy through `agc trial`) without writing `content/const-15-core-tail.md`.
- Stop conditions (batch lane, no human ruling): any test outside the owned paths needs editing to stay green → `status: Blocked` with the test name; S1 text cannot be placed without breaking a pin in note 4 → `status: Blocked`.

- Cut amendment: amended at integrator cut pre-review: the original T-E514-01 (13 files, over the `task_size` budget) is voided and split into T-E514-01a (tests) and T-E514-01b (goldens and caps), following the wave 2 e516 precedent. T-E514-01b stays over the file count because the eleven goldens are one mechanical regeneration from a single script run, with no hand-written logic.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E514-01a | qa-engineer: write S1–S3 as tests in `test/e514-*.test.mjs` (expected-red) and list them in the expected-red manifest | none | 1 | `test/e514-*.test.mjs` | — |
| T-E514-01b | qa-engineer: regenerate the eleven compose goldens for the new bullet (`<AGC_INSTALL_ROOT>` placeholder) and re-measure the four context-budget caps (title == assertion == measured, bump history); add them to the expected-red manifest | T-E514-01a | 12 | `test/fixtures/compose-golden/build-full-design-fd.txt`、`test/fixtures/compose-golden/build-full-design.txt`、`test/fixtures/compose-golden/build-full-nondesign-fd.txt`、`test/fixtures/compose-golden/build-full-nondesign.txt`、`test/fixtures/compose-golden/build-lite-design-fd.txt`、`test/fixtures/compose-golden/build-lite-design.txt`、`test/fixtures/compose-golden/build-lite-nondesign-fd.txt`、`test/fixtures/compose-golden/build-lite-nondesign.txt`、`test/fixtures/compose-golden/constitution-monolith.txt`、`test/fixtures/compose-golden/hook-full.txt`、`test/fixtures/compose-golden/hook-lite.txt`、`test/context-budget.test.mjs` | — |
| T-E514-02 | sr-engineer: add the `**Computed-path rm**` top-level bullet to section 6 of `content/const-15-core-tail.md`, after `**Tool-internal ops**`, before `**Information hygiene**`, text verbatim from S1 | T-E514-01a, T-E514-01b | 1 | `content/const-15-core-tail.md` | — |
