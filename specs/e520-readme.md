# e520-readme

## Problem Statement

`README.md` still introduces the tool as it was in v3.x / v4: an old status line and suite count, an old tool
count, a comparison table, version-history sentences and two hook setup blocks. The flow the tool runs today
(spec-workshop rulings, ticket files, lanes in worktrees, conductor and integrator, the test-first chain) is not
described. The repository is public, so the README is the first thing a visitor reads. Rulings R1–R22 in
`docs/discussions/2026-12-07-readme-v5.1.0.md` fix what the new README says; this spec cuts that work into tasks.
No ruling is reopened.

## User Stories

- As a first-time GitHub visitor, I want the first 30 lines to tell me what the tool is, what it solves and how a
  feature goes from an idea to a merged pull request, so that I can decide whether it fits before reading setup.
- As a maintainer, I want the README to describe only the current tool, so that it does not drift into version
  history.
- As a Claude Code user who wants the token budget, I want the PostToolUse usage hook setup in `docs/install.md`,
  so that the README stays an introduction and the setup still has one home.
- As a maintainer, I want no test to compare README wording, so that rewriting the README does not break the suite.

## Acceptance Criteria

Ticket: docs/tickets/E520.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8. The ticket's `## Added during build` section is empty at cut time.
S1 is `device-or-person` (the human reads the README on the pushed lane branch); S2–S8 each carry a one-off
command verification. No new test is written (R19).

Scenario → task map:

| scenario | implementing task(s) | verifying command (run by code-reviewer) |
|---|---|---|
| S1 | T-E520-02, T-E520-03 | human reads README.md (batch rule: lane stops `stopped — awaiting manual verification` after PASS) |
| S2 | T-E520-02, T-E520-03 | S2 verification line |
| S3 | T-E520-03 (install line with `#v5.0.0`) | S3 verification line |
| S4 | T-E520-04 (moved section), T-E520-03 (README token-budget pointer line) | S4 verification line |
| S5 | T-E520-04 | S5 verification line |
| S6 | T-E520-01 | S6 verification line |
| S7 | T-E520-01 (suite stays green after the deletions), T-E520-04 (final full suite) | `npm test` |
| S8 | T-E520-01 (e481 S7 title and `docs/tickets/E481.md:133` change together) | `node scripts/check-scenario-tests.mjs --run` |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| install.postToolUse.heading | `## PostToolUse usage hook (Claude Code only, opt-in)` | docs/tickets/E520.md S4; ruling R22 |
| install.postToolUse.body | the body of `README.md`'s current `### PostToolUse usage hook (Claude Code only, opt-in)` section, word for word (prose, JSON block, closing sentence) | ruling R22 |
| readme.install.pin | the install command line keeps the `#v5.0.0` pin unchanged | docs/tickets/E520.md S3; ruling R5 |
| readme.* (all other README text) | new English prose; exact wording is sr-engineer's, within R1, R2, R4–R7, R9–R12, R14, R20, R21 and the constraints below; accepted by the human under S1 | authored-here — the rulings fix content, not words (R19: README quality is accepted by the human reading it) |
| e481.S7.title | the e481 S7 test title with `README.md` removed from its file list; `docs/tickets/E481.md:133` names the same title byte for byte. Exact wording: qa-engineer's | docs/tickets/E520.md Context (R13, R18); authored-here — the ticket fixes the change, not the words |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Build constraints (binding for qa-engineer and sr-engineer; no architect hop)

1. **qa-engineer (T-E520-01)** deletes only what R13 / R17 name and keeps every other assertion of the same tests:
   `test/subagent-templates.test.mjs:288-324` (banner and two whole tests, through the `});` on `:324`);
   `test/e433-test-first-rules.test.mjs:548`, `:552`, `:554-560` and the then unused `COPY.readmeQaRow` /
   `COPY.readmeCrRow` (`:80-81`); `test/e434-reviewer-visual.test.mjs:777-781` and the then unused
   `COPY.readmeRvRow` (`:76-77`); `test/e481-ticket-reviewer.test.mjs:508`, `:541`, `:548`, `:556`. Each test whose
   title names the README drops it from the title. `docs/tickets/E481.md:133` changes to the renamed e481 S7 title in
   the same commit (R18). qa-engineer also writes `qa_reports/expected-red_e520-readme.txt`; no test is expected to
   go red (the scenarios are commands, and deleting assertions turns nothing red), so the file states
   `no expected red` explicitly.
2. **sr-engineer does not edit the four test files or `docs/tickets/E481.md`** (Constitution §2, test ownership).
3. **README constraints** (T-E520-02, T-E520-03): zero `####` headings (`test/e446-doc-writer-close.test.mjs:100`);
   the first README line that pins `#v<version>` is the install command (`scripts/release.mjs:934`) and pins
   `#v5.0.0`, never `#v5.1.0`; any `<n>-step`, `<n> steps`, `<n> entries`, `<n> gate definitions` or `<n> gates`
   written in digits states the live number (17 pipeline steps, 33 gates) or is written another way
   (`test/e457-doc-numbers.test.mjs`); no word `SessionStart` anywhere (R10, R21); no `"PostToolUse"` JSON block;
   no `v3.x.y` version, no `1692`, no `vs. alternatives`, `Spec Kit` or `OpenSpec`; no prose version number or
   test count, no status line (R5); one install-section line about the optional token budget hook that links
   `docs/install.md` (R14, S4); no absolute path, user name or internal URL (the README is public); English only,
   no link to a Chinese version (R8).
4. **README content order** (R1, R6, R7, R11, R12, R20): opening (first 30 lines: what it is, what it solves, idea to
   merged pull request) → idea-to-merge flow diagram naming the role at each step and the human decision points
   (spec-workshop with ticket-reviewer, one human approval → fan-out manifest → conductor opens a fresh integrator
   per wave → each lane runs pm → qa-engineer → sr-engineer → code-reviewer in its own worktree → integrator merges
   the lanes into one pull request → next wave; `teamwork-lite` for small solo edits) → the five key points (a) as
   R20 words it, (b)–(e) as R7 → how the server enforces it (the old three-layer material, rewritten, R9) →
   where-it-runs table (R11) → install and setup → Limits (R12) → links. Written from a new angle (R9).
5. **`docs/install.md` (T-E520-04)**: append after the current last section (`## Upgrade / pin a version`) a `---`
   line, then the PostToolUse section word for word with its heading raised from `###` to `##` (R22). No other
   change to `docs/install.md`, including its own install pins; the moved text adds no `All <n> registered prompts`
   phrase. The section is copied from the base README before or regardless of the README rewrite (take it from
   `git show HEAD:README.md` if T-E520-03 already removed it).
6. **Delete** `research/agent-governance-mcp-introduction-zh.md` (R8; `git grep` shows no reference outside the
   discussion record, the ticket and the manifest, which are not links to read).

## Planning grep (test impact)

The only tests reading the real `README.md` are the four in constraint 1 and `test/e457-doc-numbers.test.mjs`
(kept; constraint 3). The other `README.md` hits under `test/` write scratch fixtures. The tests reading
`docs/install.md` (listed in the ticket's *Constraints*) match substrings or named sections, none the file end,
so the appended section cannot break them. `docs/tickets/E481.md:133` is the only done-ticket line naming an
edited test title (S8).

## PM probe (full suite on base HEAD)

`node scripts/test-lock.mjs -- npm test` on `ea4fd00f`: exit 0; tests 5360, pass 5357, fail 0, cancelled 0,
skipped 3. No red test in any file: none of the named README readers is red, and there is no new finding.

## Out of Scope

- The CHANGELOG entry for v5.1.0 and any release bookkeeping (release-engineer / the release cut).
- The wider stale-test audit (R15).
- A Chinese introduction (R8, a later discussion).
- `content/coord-06-host-token.md` and every other `content/**` file.
- Any other content of `docs/install.md`, including its own install pins.
- Reopening any ruling R1–R22.

## Dependencies / Prerequisites

None. Wave 1 (the only wave) of `specs/fanout-readme-v5.1.0.md`, lane e520, no `depends on`. No design file
(mode = no-design), so Visual Structural Assertions are omitted. No external reference needs fetching: the ticket's
references are repo paths. No question was batched: the rulings and the ticket's Context settle every scenario;
README wording is the human's S1 acceptance (R19).

## Tasks

- [ ] T-E520-01 [P0] qa-engineer: delete the README assertions of R13/R17 in the four test files (constraint 1), drop README from their titles, update `docs/tickets/E481.md:133` to the renamed e481 S7 title (R18), write `qa_reports/expected-red_e520-readme.txt` stating `no expected red`; the four files and the full suite green (S6, S7, S8) | depends_on: none
- [ ] T-E520-02 [P0] sr-engineer: README.md part 1 — replace the old top of the README (status line, intro, comparison, history sentences, old "How it works") with the opening, the idea-to-merge flow diagram, the five key points and the server-enforcement section (constraints 3, 4; S1, S2) | depends_on: T-E520-01
- [ ] T-E520-03 [P0] sr-engineer: README.md part 2 — replace the rest with the where-it-runs table, install and setup (install line keeps `#v5.0.0`, one token-budget line linking `docs/install.md`, no hook blocks, no SessionStart), roles and models, Limits (R12) and links (constraints 3, 4; S1, S2, S3, S4) | depends_on: T-E520-02
- [ ] T-E520-04 [P0] sr-engineer: move the PostToolUse section word for word to the end of `docs/install.md` after a `---`, heading raised to `##` (R14, R22); delete `research/agent-governance-mcp-introduction-zh.md` (R8); run S2–S6 commands, `node scripts/check-scenario-tests.mjs --run` and the full suite green (S4, S5, S7) | depends_on: T-E520-03

Size: T-E520-01 edits five files with deletions only (well under 300 lines). The README rewrite would replace
the whole 240-line file with a new one of similar length, so it is split in two tasks on the one file at the
"how the server enforces it" boundary: T-E520-02 writes the top (opening through enforcement, about 120–150
lines), T-E520-03 the rest (about 100–150 lines); each stays under 300 written lines. T-E520-04 adds about 35
lines to `docs/install.md` and removes one file with `git rm` (no lines written).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E520 | README rewritten from a new angle around the idea-to-merge flow (R1, R5, R6, R7, R9–R12, R14, R20, R21), install pin kept at `#v5.0.0`; PostToolUse section moved word for word to the end of `docs/install.md` as `##` (R22); Chinese introduction deleted (R8); README-wording assertions deleted from four tests and `docs/tickets/E481.md:133` follows the renamed e481 S7 title (R13, R17, R18) (S1–S8) | — | 8 | `README.md`, `docs/install.md`, `research/agent-governance-mcp-introduction-zh.md`, `test/subagent-templates.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `docs/tickets/E481.md` | — |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered. One ticket in one lane.
- Scope Decision: `single-feature` — one ticket, one README rewrite plus its two companion moves.
- Resource Audit: no external reference to fetch (only repo paths and the public repo URL already in the README).
- Question Batch / Ambiguity: none — rulings R1–R22 settle every scenario.
- Option choices: none. Needs-human-ruling items: none.
- S1 is `device-or-person`: after code-reviewer PASS the lane stops `stopped — awaiting manual verification` and the
  human reads the pushed lane branch's README (manifest scope-cut cell).

## Amendment 1 (human ruling, 2026-12-07)

The human ruled, before accepting S1, that the README does not introduce `doc-writer` or `release-engineer` (recorded
in the ticket's `## Decisions made during the work`). One more task, README only:

| task | role | change |
|---|---|---|
| T-E520-05 | sr-engineer | `README.md`: delete the sentence "After PASS, `doc-writer` updates the docs and `release-engineer` packages a release when you ask for one." and the roles-table row for `doc-writer`, `release-engineer`; nothing else changes, the templates line included. qa-engineer confirms no test changes (R19: no new test); S2–S8 rerun. |

Gate Summary: no option choice, no needs-human-ruling item (the ruling is made); files touched stay inside the cut
row (`README.md`).
