# e631-coordinator-token-reads

## Problem Statement
`content/coord-06-host-token.md` sends the coordinator to subagent transcripts (`agent-*.jsonl`) in two places: the cost retrospective (line 3) reads "the workspace's" files, and the token budget brake (line 7) hand-sums them while the usage hook's `.current/<lane>/usage.jsonl` is absent. Claude Code never writes those transcripts in the workspace, so both reads find nothing. The human ruled (`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md`, R1, R2) that the brake's fallback goes, that the retrospective reads the hook's sidecar first and Claude Code's own transcripts second, and (R5, R6) that the over-wide guide lines and two review leftovers in the same files are fixed here.

## User Stories
- As a coordinator, I want the brake to say it does not run without the usage hook, so that I do not look for transcripts that are not in the workspace.
- As a person who reviews a feature's cost, I want the retrospective to name the two sources that exist, in order, so that the figures come from real records.
- As a reader of the guides, I want them to describe the same behaviour as the coordinator's instructions, so that I know what I lose by not wiring the hook.

## Acceptance Criteria
Ticket: docs/tickets/E631.md

- S1 — The brake has no fallback
- S2 — The retrospective reads the sidecar first
- S3 — The guides drop the fallback
- S4 — The edited paragraphs are wrapped
- S5 — The role-guide definition names its roles
- S6 — The agent map cites the whole qa-engineer record step
- S7 — Build and suite stay green

`## Added during build` is empty: every test this change turns red compares a file the ticket already allows (see *Tests this change moves*).

## Copy / Strings
The texts below are final. qa-engineer re-baselines to them before the build; sr-engineer writes them verbatim. Every dash is U+2014 with single spaces, every arrow U+2192, the ellipsis U+2026.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| coord06.retrospective | block A: the whole of line 3 | docs/tickets/E631.md S2; discussion record R2; `counted once per message.id`: decision D1 |
| coord06.brake | block B: the whole of line 7 | docs/tickets/E631.md S1; discussion record R1 |
| install.usage-hook | block C: old lines 498-505 become these ten lines | docs/tickets/E631.md S3, S4; R1, R5 |
| arming.step1 | block D: old lines 18-20 | docs/tickets/E631.md S4; R5 |
| arming.effect-verify | block E: old lines 25-35 | docs/tickets/E631.md S3, S4; R1, R5 |
| config.role-guide | block F: old line 17 | docs/tickets/E631.md S5; R6 |
| config.budget-check | block G: in old line 138, everything before ` This instruction is one of`; the rest of the line stays | docs/tickets/E631.md S3; R1 |
| map.qa-reports | block H: in line 131, the opening `Writers:` clause up to the first `;` | docs/tickets/E631.md S6; R6; decision D2 |
| map.usage-jsonl | block I: the whole of line 137 | docs/tickets/E631.md S6; decision D3 |
| map.qa-engineer | block J: in line 149, the `Produces:` sentence | docs/tickets/E631.md S6; R6; decision D2 |
| cap.teamwork | block K: the title and assertion of the teamwork bundle test | docs/tickets/E631.md S7; measured |

Block A — `content/coord-06-host-token.md:3`:

```text
WHEN doing a retrospective or post-feature cost review → you MAY read the usage hook's `.current/<lane>/usage.jsonl` (archived copies under `.current/history/` included) or, when there is none, the subagent transcripts (`agent-*.jsonl`, counted once per `message.id`) in Claude Code's own projects directory (read-only, no script or MCP tool needed); if you do, attribute cost from the four `usage.*` numbers on each entry — `usage.input_tokens`, `usage.output_tokens`, `usage.cache_read_input_tokens`, `usage.cache_creation_input_tokens` — and never from `subagent_tokens` alone (its denominator conflates cached and fresh input).
```

Block B — `content/coord-06-host-token.md:7`:

```text
Opt-in cost-side circuit breaker beside the count-side caps (the `hop` cap, per-skill round caps). WHEN `.current/.config.json` sets `tokenBudgetPerFeature` to a positive finite number → DO, after each completed `Task(subagent_type=<role>, …)` dispatch, compute the feature-scoped running total: sum the four `usage.*` fields over every line of the current lane's `.current/<lane>/usage.jsonl` whose `feature` equals the active feature (written per dispatch by the opt-in SubagentStop hook `<agc install>/bin/agent-governance-usage-hook.mjs`; wiring: `<agc install>/docs/install.md`). The sidecar is the durable ledger — recompute from it, never keep an in-memory total as the source of truth or persist totals to `handoff.md` or a tool argument; while it is absent (hook not wired), the brake does not run → ELSE (key absent, file absent, or invalid value) the brake is disabled and no budget check occurs.
```

Lines 1, 2, 4, 5, 6, 8 and 9 of the fragment do not change, so the brake stays on line 7. The same two replacements, and nothing else, go into `test/fixtures/compose-golden/skill-coordinator-monolith.txt` (43527 to 43646 bytes); `scripts/capture-constitution-golden.mjs` produces the same file once the fragment is edited. The new text names no path that exists only in this repository: `.current/<lane>/usage.jsonl` and `.current/history/` exist in every adopter's workspace, and `<agc install>` is filled at serve time.

Block C — `docs/install.md`, *SubagentStop usage hook*, first paragraph:

```text
Durable token-usage accounting for the coordinator's Token Budget Brake: when a subagent finishes,
the hook sums the token counts in that subagent's transcript and appends one usage record to the
current lane's `.current/<lane>/usage.jsonl` sidecar, which the coordinator sums per feature instead
of relying on in-memory model arithmetic.
**Opt-in twice over**: the hook only writes when (a) it is wired in `settings.json` as below, AND
(b) the workspace's `.current/.config.json` sets `tokenBudgetPerFeature` to a positive finite
number — otherwise it is a silent no-op (no file, no accounting). Not wiring it is fully
supported: without the hook the brake does not run.
See [docs/arming.md](arming.md#1-token-usage-sidecar-usagejsonl--tokenbudgetperfeature) for how to
verify it is live.
```

Block D — `docs/arming.md`, section 1, step 1 from its second line:

```text
   `SubagentStop` hook with no matcher in `~/.claude/settings.json`. The exact JSON block is in
   the [SubagentStop usage hook](install.md#subagentstop-usage-hook-claude-code-only-opt-in)
   section at the end of `docs/install.md`. Register it in at most ONE settings file.
```

Block E — `docs/arming.md`, section 1, *Effect* and *Verify it's live*:

```text
**Effect**: when each subagent finishes, one JSON record (timestamp, active feature,
dispatched subagent type, and the four token fields `input_tokens`, `output_tokens`,
`cache_read_input_tokens`, `cache_creation_input_tokens`, summed from the subagent's transcript) is
appended to the current lane's `.current/<lane>/usage.jsonl`. The coordinator sums it per feature
and stops for human confirmation once the total reaches 80% of `tokenBudgetPerFeature`. Either step
missing (the hook or the key) means a silent no-op: no file, no accounting, and the brake does not
run. The hook always exits 0 and never changes the dispatch's result.

**Verify it's live**: dispatch any subagent via `Agent` (older name `Task`), then check that
`.current/<lane>/usage.jsonl` exists and gained a line whose `feature` matches the active feature.
No file after a dispatch means one of the two steps is missing.
```

Block F — `docs/config.md:17`:

```text
- **Role guide**: your own craft for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` or `architect`, an Agent Skills `SKILL.md` that the `roleGuides` key names; the server serves it after the core SOP.
```

Block G — `docs/config.md:138`, from the start of the item:

```text
- **The budget check (the coordinator).** After each completed subagent dispatch, the coordinator adds up the four token counts of every `usage.jsonl` line for the active feature and, at 80% of the budget or more, stops routing and reports the total, the budget and the percentage to the human. Without the hook there is no `usage.jsonl` and this check, the token brake, does not run.
```

Block H — `docs/agent-map.md:131`:

```text
- **`qa_reports/*`**. Writers: qa-engineer, `tests_<feature>.md`, `expected-red_<feature>.txt` (`content/skill-qa-engineer.md:44-46`), `no-new-test_<feature>.txt` (`content/skill-qa-engineer.md:47`);
```

Block I — `docs/agent-map.md:137`:

```text
  - `usage.jsonl`: token usage from the opt-in SubagentStop hook (`bin/agent-governance-usage-hook.mjs:169`); read by the coordinator's token brake (`content/coord-06-host-token.md:7`) and cost retrospective (`content/coord-06-host-token.md:3`); `tools/usage-accounting.ts:62` is a library reader, not wired to a tool.
```

Block J — `docs/agent-map.md:149`:

```text
Produces: tests, tests report, expected-red (`content/skill-qa-engineer.md:44-46`) or no-new-test record (`content/skill-qa-engineer.md:47`).
```

`docs/agent-map.md:141` already cites the brake as `content/coord-06-host-token.md:7`; the line does not move, so that entry is not edited.

Block K — `test/context-budget.test.mjs:656` and `:708`:

```text
test("AC8/AC-P2-7: teamwork coordinator bundle (design-arm, both strips) is at/below the floor (≤ 20047 ~tok)", () => {
  assert.ok(bundle <= 20047, `teamwork stripped bundle (${bundle} ~tok) must be ≤ 20047 (AC8 design-arm floor, E631 re-baseline: the coord-06 token reads, no constitution change, +30 ~tok, measured 20047; was 20017, zero headroom)`);
```

## Decisions
No option is left for a human. Each is also one line in the ticket's `## Decisions made during the work`.

- **D1 — transcripts are counted once per `message.id`.** R2 makes the transcripts the retrospective's second source, but line 3 goes on to say "on each entry". A transcript repeats one reply's usage on several lines, so a per-line sum over-counts. The usage hook already counts once per `message.id` (`bin/agent-governance-usage-hook.mjs`, ruling R26 of `docs/discussions/2026-12-20-doc-staleness-sweep.md`); the parenthesis in block A says the same thing. No new rule.
- **D2 — the map cites `:44-46` and also `:47`.** S6 asks for `content/skill-qa-engineer.md:44-46`, and the ticket's Context says that range covers all three files. On this base it does not: `:44` is the step heading, `:45` the test report, `:46` the expected-red record, `:47` the no-new-test record (the file is unchanged since the ticket was cut). Both entries therefore cite `:44-46` as S6 says, and add `content/skill-qa-engineer.md:47` next to the no-new-test record. S6 holds as written, its verification command passes, and no scenario is edited.
- **D3 — the map's `usage.jsonl` entry gains its second reader.** This ticket makes the retrospective read `usage.jsonl`, so the entry that lists the file's readers names it, citing line 3.
- **D4 — the two stale comments are deleted, not reworded.** `test/usage-accounting.test.mjs:519-520` and `:690-693` explain the no-zero-line rule by the deleted fallback. Constitution §6 says code carries no comments; the test titles (`t-hook-no-usage-anywhere-all-zeros`, `E628 S6: no usage found means no line`) already state the behaviour. The reason that still holds (an all-zeros line would make `usage.jsonl` exist and read as zero spend) goes in qa-engineer's commit message. Other comments in that file stay (backlog E691).
- **D5 — the cap goes up by 30.** The teamwork bundle measures 20047 with blocks A and B (20017 today): R2 adds more text than R1 removes. The history goes in the assertion message, as E643 did; no comment line is added. The existing history comments stay, because `test/e517-coord-batch-stop-lease.test.mjs` S3 requires the one that names E517.
- **D6 — line width is counted in bytes.** `length` in macOS `awk` counts bytes, in some other `awk`s characters; blocks C, D and E are at most 100 bytes a line, so S4 prints nothing with either.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Tests this change moves
Measured on scratch copies of this base (`agc trial`, full suite three times: unchanged, qa-engineer's edits only, all edits).

Red after T-E631-01 and green again after T-E631-02, so these four are the expected-red manifest:
- `test/skill-manifest.test.mjs` — `t-golden-byte-identity (AC1/AC5): composeSkill("skill-coordinator.md", {taskTool:true}) === frozen golden monolith, byte-for-byte`: the golden holds the new text, the fragment the old one.
- `test/e573-capture-stand-in.test.mjs` — `S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical`: a capture of the old fragment differs from the new golden.
- `test/e517-coord-batch-stop-lease.test.mjs` — `E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size, one E517 history line`: the cap is 20047, the old text measures 20017.
- `test/e516-spec-workshop-git-grant.test.mjs` — `S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes`: same cause.

With every edit in, no test is red that is green on the unchanged copy. No test file outside this lane's owned set needs an edit, so the re-baseline exception of `docs/lane-protocol.md` §3 is not used and `## Added during build` stays empty. The compose golden and `test/context-budget.test.mjs` are shared generated files; the manifest gives both to this lane for wave 2.

Readers checked that stay green without an edit:
- `test/e408-core-task-alias-tail.test.mjs` — the fragment keeps its `Task(subagent_type=<role>, …)` line.
- `test/e618-coordinator-post-split.test.mjs` — pins the hook parenthesis (`HOOK`), byte-identical in block B, and forbids `README` in the brake section.
- `test/subagent-templates.test.mjs` and `test/skill-manifest.test.mjs` — pin the two section headings, unchanged; `test/e425-stop-ticket-batch.test.mjs` pins the brake's Escalation Routes row, in another fragment.
- `test/e562-agent-map-index.test.mjs` S8 — reads the map's section index; blocks H to J keep every line in place.
- `test/lane-paths.test.mjs` — scans the hook script, not the texts changed here.
- The three guides: `test/e538-no-doc-reads.test.mjs` forbids a test from reading a tracked document, and none does; S3 to S6 are therefore commands.

## Verification commands on this base
Each command of the ticket was run as written with `bash -c`, on this base and on a scratch copy with every block applied.

| scenario | on this base | with the blocks applied |
|---|---|---|
| S1 | exit 1 | exit 0 |
| S2 | exit 1 | exit 0 |
| S3 | exit 1, 3 lines | exit 0, no output |
| S4 | 6 lines printed | nothing printed |
| S5 | exit 1, 1 line | exit 0 |
| S6 | exit 1, 2 lines | exit 0 |
| S7 | build passes; the suite was run on scratch copies | build passes; no red test that the unchanged copy does not have |

A scratch copy has no `.git`, so eight tests that ask git for the tracked files fail there with and without the change (in `test/e178a-integrator-role.test.mjs`, `test/release-staging.test.mjs`, `test/e538-no-doc-reads.test.mjs`); they pass in the lane worktree. S7 as written is run in the worktree by sr-engineer and code-reviewer.

## Chain
v5 chain, `dispatch_mode` feature: pm → qa-engineer → sr-engineer → code-reviewer. No architect: text edits in one prompt fragment, three guides and the map; no data model, no API.
- qa-engineer writes no new test: S1–S7 are `command` scenarios. It applies blocks A and B to the compose golden, block K to `test/context-budget.test.mjs`, deletes the two comments of D4, writes `qa_reports/expected-red_e631-coordinator-token-reads.txt` with the red tests listed above and `qa_reports/tests_e631-coordinator-token-reads.md`. It does not edit `content/**` or `docs/**`.
- sr-engineer applies blocks A–J, runs S1–S7's commands, and does not edit qa-engineer's files. No `dist/` change is expected.
- code-reviewer runs every scenario's command and judges.
- To try an edit and discard it, use `node bin/agc-init.mjs trial`; never `git checkout --`.

## Out of Scope
- The usage hook itself and its first-line-per-`message.id` rule (R3), and `docs/agent-map.md:137`'s citation of the hook's line, which E633 re-points.
- Any other sentence of the three guides, including `docs/config.md`'s opening line for `tokenBudgetPerFeature`.
- The over-wide lines of `docs/install.md` outside the usage-hook section and of `docs/arming.md` outside section 1.
- The other comments of the two test files (backlog E691).
- Every file outside the lane's owned set, including `docs/backlog.md`, `CHANGELOG.md`, `specs/fanout-*.md`, other `content/**` and other `test/**`.

## Dependencies / Prerequisites
E643 is merged into this base (Constitution §6 "Code carries no comments"; teamwork bundle cap 20017 at `test/context-budget.test.mjs:708`). Wave 2 of `specs/fanout-e631-e692.md`; E633 and E645 wait for this lane. No external references (Resource Audit: the ticket names only tracked repository paths and the discussion records). No `design/<feature>.md`, mode no-design, so Visual Structural Assertions are omitted.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E631-01 | qa-engineer: re-baseline the coordinator compose golden to blocks A and B and the teamwork bundle cap to block K, delete the two stale brake comments (D4), write the expected-red manifest and the test report (S7) | none | 3 | `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs`, `test/usage-accounting.test.mjs` |
| T-E631-02 | sr-engineer: write blocks A and B into the coordinator token fragment, nothing else in it (S1, S2) | T-E631-01 | 1 | `content/coord-06-host-token.md` |
| T-E631-03 | sr-engineer: write blocks C to G into the install, arming and config guides (S3, S4, S5) | T-E631-01 | 3 | `docs/install.md`, `docs/arming.md`, `docs/config.md` |
| T-E631-04 | sr-engineer: write blocks H to J into the agent map, then run every scenario's command, build and full suite last (S6, S7) | T-E631-02, T-E631-03 | 1 | `docs/agent-map.md` |
