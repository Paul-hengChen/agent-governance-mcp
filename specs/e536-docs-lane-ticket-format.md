# e536-docs-lane-ticket-format

## Problem Statement
The generic lane rulebook (`docs/lane-protocol.md`), this repository's lane addendum (`docs/lane-protocol-addendum.md`) and the ticket format (`docs/ticket-format.md`) still carry history and stale facts: the rulebook cites "release SOP 7a" (the release-engineer SOP now has steps 1–17 and archives evidence in step 12), speaks of a "v2 root", and tells history by ticket id; the addendum carries ticket-id history and an old wave's pass count; the ticket format gives the usage of `scripts/check-scenario-tests.mjs` without its `--run` mode and does not state the rule that a test never reads a document. Agents read all three documents (lane prompts tell lanes to read the rulebook whole, served role text cites its sections by number), so they must describe the current tool only, keep their section numbers, and the generic rulebook must name no path or command that exists only in this repository.

## User Stories
- As a lane session in any adopter repository, I want the generic lane rulebook to describe the current tool with no repo-only paths and no history, so that I follow rules that hold for the code I run.
- As a lane session in this repository, I want the addendum to list only facts that hold today, under the section numbers of the generic sections they fill, so that I call the right commands.
- As a ticket author or test author, I want the ticket format to state that a test never reads a document and how to check it, and to give the full usage of the scenario-test checker, so that new tests do not pin document text again.
- As the human ruling on the batch, I want to read the three documents in the pull request and accept them, so that the rewrite is accepted by a person (R18).

## Acceptance Criteria
Ticket: docs/tickets/E536.md

Scenarios: S1, S2, S3, S4.

- S1, S2, S3: each scenario's own `Verification: command ...` line in the ticket file is the check. It is run verbatim from the worktree root; it passes on exit 0.
- S4: `device-or-person` — no automated check. After code-reviewer PASS the lane sets the ticket `status:` to `stopped — awaiting manual verification`, commits, and says so in the lane report; the integrator does not merge until the human accepts (lane rulebook §3 *批次 lane*, *待人工驗收*; R18).

No scenario is added under `## Added during build` at the cut: the PM probe (below) found no red test to re-baseline, and no case the scenarios miss.

## How the scenarios are covered (test strategy)
Ruling R11/R13: no test reads a document (a git-tracked `.md` file outside `content/`, `templates/` and `test/fixtures/`). These three documents are documents. Therefore:

- **No new test file under `test/`** for this ticket. qa-engineer writes no test that reads any of the three documents (or any other document). A test file this ticket created would itself have to pass `node scripts/check-doc-reads.mjs <file>` with exit 0; none is expected.
- **S1–S3 are one-off command checks**: the ticket's own Verification commands, run verbatim from the worktree root. qa-engineer runs them before the build (all three exit 1 at base `d79f7275`, confirmed by PM: S1 reports `7a`; S2 exits 1 because `check-doc-reads.mjs` is not named; S3 reports the old pass count `2417/2417`), records them as the expected-red set in `qa_reports/expected-red_e536-docs-lane-ticket-format.txt` (one entry per scenario: the scenario id and its command, marked as ticket-command checks rather than test names), and maps S1–S4 to their checks in `qa_reports/tests_e536-docs-lane-ticket-format.md`. code-reviewer re-runs the same three commands verbatim at review and requires exit 0 for each.
- **`scripts/check-scenario-tests.mjs --run` does not cover command scenarios.** Read of the script: `--run` runs `test/*.test.mjs` through `node --test` with the sibling reporter, then checks only the `Verification: test <file> — <title>` scenarios of `done` tickets (`scripts/check-scenario-tests.mjs:4-10,125`); a `command` verification is out of its scope, and E536 is not `done` during the build. It is not used as the S1–S3 check. No script in `scripts/` executes ticket `command` lines; running them by hand is the check.
- **S4 gets no automated test.**
- **Full suite**: `node scripts/test-lock.mjs -- npm test` must stay green after the change (run after commit, clean working tree). The change is docs-only, and `node scripts/check-doc-reads.mjs test/*.test.mjs` reports no test reading any of the three documents at base, so no red is expected.

## Rewrite requirements (for sr-engineer)
Common to all three files:
- Describe only the current tool: no "since vX", no "after Exxx", no history told by ticket id (R27). A ticket id may still appear where it is a format example (e.g. `T-E178A-01`, `E900`), not as history.
- Every concrete fact (command, path, step, script behaviour, CI trigger, test name) is checked against the current code before it stays; a fact that no longer holds is corrected or removed. Cite no line numbers of other files.
- Keep each file's language (both rulebooks Chinese, ticket format English).
- Section numbers §1–§7 of the generic rulebook and of the addendum keep their current meanings; the batch lane stays the `### 批次 lane` subsection of §3. The rulebook headings keep the form `## <n>. <title>` (S1 parses `^## (\d)\.`); the addendum headings keep the form `## §<n> <title>` (S3 parses `^§[1-7]\b`).
- Rewriting from scratch is allowed (R6); rules are not changed in meaning, only stated for the current tool.

`docs/lane-protocol.md` (generic; ships to every adopter):
- Names none of `dist/`, `test/`, `node bin/agc-init.mjs`, `npm run`, `7a` anywhere (S1 is a substring check: also avoid these inside other words, sha examples or paths). The generic call form `node <agc 安裝位置>/bin/agc-init.mjs` stays allowed (it does not contain `node bin/agc-init.mjs`).
- Known errors to remove: "release SOP 7a" / "release 7a" (lines 48, 50 at base); "v2 root" (line 51); ticket-id history at lines 42, 45, 46, 51, 54, 73 at base (`E125a`, `E383`, `E388`, `E385`, `E295`, `E175(d)`, `E179`, `E125c`). The rationale for ticket-prefixed task ids and ticket ids in commit titles stays, stated without a release-step number (the release-engineer SOP archives the evidence; `git log -i --grep <票號>` recovers a closed lane's task rows).
- Section citations served role text depends on stay valid: §3 and its batch-lane subsection, §5 the mailbox (rule 2 cut pre-review, rule 3 watching), §6 the report format, §7 the mid-wave base fix.

`docs/lane-protocol-addendum.md` (this repository):
- Every `##` heading is `§<n> …` with the number of the generic section it fills; no pass count of an old wave (no `\d{3,}/\d{3,}`), no ticket-id history (base lines 20-22, 34, 38: `E125a`, `Wave 5 的 E174 ... 2417/2417`, `E229`, `E298`, `E238`).
- Claims PM found suspect and sr-engineer must verify against the code: §3 "只看已追蹤檔案的檢查" example (the real-tree `check-md-tables` test was deleted under R20 — name a current instance or state the rule without one); §5 "`check:bookkeeping` 也透過測試檔在 `npm test` 裡" (the real-backlog bookkeeping test was deleted under R20); §3 receipt description; §5 flake list (named tests must still exist).
- Stays a separate file (R17).

`docs/ticket-format.md`:
- States the rule that a test never reads a document — a file tracked by git whose name ends in `.md`, outside `content/` and `templates/`; files under `test/fixtures/` are test input, not documents (R11, R28, matching `scripts/check-doc-reads.mjs`) — and that `node scripts/check-doc-reads.mjs <test file>...` checks it (exit 0: no named file reads a document; 1: one stdout line per offending file; 2: no file named or a file cannot be read) (R13, R23). Placement: the general rule where test verification is described, the command in *Checking with this repository's tooling* (sr-engineer decides the exact wording).
- Gives the full usage of `scripts/check-scenario-tests.mjs`: `(--results <file> [--adapter <module>] | --run) [--tickets <dir>]`, with `--run` described as the script does it (runs `test/*.test.mjs` under the working directory through `node --test` with the default reporter into a temporary file it removes, then checks that file as `--results` does).
- The `## Example ticket` block still passes `scripts/check-tickets.mjs` (S2 extracts the first fenced block after `## Example ticket`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | docs-only rewrite; the documents' prose is the deliverable, accepted by the human under S4; no product string changes |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `content/**`, `templates/**` (R8), README (R21), code, any other document, other lanes' ticket files, `specs/fanout-*.md`, `NEW-TICKETS.md`, `package.json`, `package-lock.json`, `CHANGELOG.md`.
- Merging the addendum into the rulebook (R17); renumbering sections; changing the language of either rulebook.
- A guard test over the whole `test/` tree (that is E538); any new test that reads a document.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer after PASS.

## Dependencies / Prerequisites
- Ticket depends on E523–E531 (all merged on `main` at base `d79f7275`; `node scripts/check-doc-reads.mjs test/*.test.mjs` reports no reader of the three documents).
- Batch lane (lane rulebook §3 *批次 lane*): no typed human approval; the cut is approved only by the Constitution §3.1 manifest tier after the integrator's mailbox pre-review; otherwise the ticket stops.
- PM probe: `node scripts/test-lock.mjs -- npm test` at base `d79f7275` (clean tree): 5234 tests, 5231 pass, 0 fail, 3 skipped, exit 0. No red test, so no re-baseline scenario and no forbidden-file red.
- No design file (mode = no-design): Visual Structural Assertions omitted. No external references in the ticket (Resource Audit: zero hits that need fetching; all references are repository paths).
- Questions: none.

## Tasks

Gate Summary: Visual State-Count Split — n/a (no design). Geometric-Density Split — n/a. Parallel-Lane Cut — no (one lane, one ticket). Scope Decision — `single-feature`. Resource Audit — zero external refs. Question Batch — none. Ambiguity — none. Cut-Approval — batch lane, manifest tier only (coordinator attests).

Tasks (lane ledger `.current/e536/tasks.md`):
- T-E536-01 [P0] qa-engineer: S1–S3 expected-red manifest + scenario→check map; no new test file; S4 no automated test | depends_on: none
- T-E536-02 [P0] sr-engineer: rewrite `docs/lane-protocol.md` (S1, S4) | depends_on: T-E536-01
- T-E536-03 [P0] sr-engineer: rewrite `docs/lane-protocol-addendum.md` (S3, S4) | depends_on: T-E536-01
- T-E536-04 [P0] sr-engineer: rewrite `docs/ticket-format.md` (S2, S4) | depends_on: T-E536-01

Scenario → task: S1 → T-E536-01, T-E536-02; S2 → T-E536-01, T-E536-04; S3 → T-E536-01, T-E536-03; S4 → T-E536-02, T-E536-03, T-E536-04 (human acceptance after PASS).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E536 | Rewrite the generic lane rulebook, its repo addendum and the ticket format to describe only the current tool (no history, no repo-only paths in the rulebook, section numbers kept); ticket format gains the no-document-read rule naming `scripts/check-doc-reads.mjs` and the `--run` usage of `scripts/check-scenario-tests.mjs`; S1–S3 checked by the ticket's commands, S4 by the human | E523, E524, E525, E526, E527, E528, E529, E530, E531 | 3 | `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/ticket-format.md` | — |
