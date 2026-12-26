# Follow-ups of the project review, run 2: the pm step, the constitution by role, served schema and project file, big files, small defects

Spec-workshop run, started 2026-12-26. Source: a scope draft the human named in this session,
`docs/drafts/2026-12-25-project-review-followups.md` (untracked, in the primary checkout only; run 1, Q17): its items A2
to A8 and B3, B6, B8, B9. This record keeps the draft's item numbers and repeats every fact and figure it relies on,
because a lane cannot read the draft. The draft's proposals are its author's opinions, not rulings; every fact below was
checked again for this record. Not in this run: A1, A9, A10, A11, B2 and B5 (run 1, E718–E721,
`docs/discussions/2026-12-25-review-followups-run-1.md`, whose rulings Q1–Q17 this run takes as given); B1 and B4 (fixed
by E717 and E713); B7 and C1 to C7 (a later discussion).

State on 2026-12-26: the wave of E718–E721 is running and the primary checkout is on `integ/e718-e721` @ `d75cae5a`,
whose tree differs from `main` @ `57a03fff` only in the two fan-out manifests (`git diff --stat 57a03fff d75cae5a`).
Until that wave has merged, this run commits nothing, changes no tracked file, writes only this record and cuts no
ticket. Line numbers are those of `d75cae5a`. The wave changes `content/skill-integrator.md`,
`content/coord-01-core-head.md`, `content/skill-ticket-reviewer.md`, `docs/lane-protocol.md`, `docs/config.md`,
`docs/agent-map.md`, `docs/install.md`, `tools/lane-launch.ts`, `tools/conductor.ts`, `tools/config.ts`,
`tools/lane-status.ts`, `scripts/mailbox-watch.mjs` and `test/context-budget.test.mjs` (the owned sets of
`specs/fanout-e718-e721.md`): a fact from one of these is cited by name, not by line, and A4, A6 and the sizes of A3 are
surveyed after the merge.

The wave merged on 2026-12-26 (pull request #510): `main` @ `1130a1d3`, whose tree is that of the integration branch
at `5079c336` (`git diff --stat 5079c336 main` prints nothing). What was surveyed after the merge cites `1130a1d3`: A4,
A6, the usage of that wave, the trial of A12 and the launch options. Of the files cited by line before the merge, the
wave changed only `docs/install.md`, and its two cited lines did not move (`sed -n '387p;417p' docs/install.md`).

Figures marked *transcripts* come from Claude Code's session records (version 2.1.358) on the machine that ran the
sessions, not from this repository, by the method of run 1's record: one request is one assistant message id, counted
once; the context of a request is its input, cache-read and cache-write tokens together. They leave out the requests
that compact a conversation. Prices are the list prices in run 1's record. `tw_get_state` was not called in this run:
the state came with the prompt, this role writes no state, and a read can write a migrated file
(`tools/tasks-file.ts:191`).

## Survey

### What a lane's contexts carry (new; it bears on A3, A5 and A7)

The eight lanes of the run of E710–E717 (*transcripts*; the totals are those of run 1's record):

| context | count | requests | cache-read, thousand tokens |
|---|---:|---:|---:|
| lane main session (the coordinator) | 8 | 221 | 34,130 |
| pm subagent | 8 | 126 | 15,318 |
| qa-engineer subagent | 9 | 158 | 16,623 |
| sr-engineer subagent | 9 | 165 | 19,313 |
| code-reviewer subagent | 9 | 198 | 30,961 |
| all | 43 | 868 | 116,345 |

The first request of a lane subagent, before it has called any tool (sr-engineer of lane e712, 39,829 tokens;
*transcripts*, from the record's own list of what was sent):

| part | characters |
|---|---:|
| 9 built-in tool definitions | 15,911 |
| 7 tool definitions of one connector of the user's own Claude Code setup | 19,021 |
| the names of 273 tools whose definitions are loaded on demand (13 of them agc's) | 11,256 |
| the listing of 41 skills (8 of them this repository's) | 20,936 |
| `CLAUDE.md` of the worktree, with its wrapper | 18,677 |
| the user's auto-memory index for this repository, with its wrapper | 7,678 |
| git status, attribution note, system prompt | 3,656 |
| the dispatch brief | 3,210 |
| all | 100,345 |

- That is 2.52 characters per token. The connector's tools, the tool names, the skill listing and the memory index are
  58,891 characters, 59% of the first request; they come from the user's Claude Code setup, not from agc. Read again
  in each of the 868 requests of the eight lanes, they are about 20 million cache-read tokens, 17% of the lanes' 116,345
  thousand (estimate: a main session's share was not measured apart). The memory index was 8,518 bytes on 2026-12-26.
- Of the 79 subagent records written since 2026-12-24 in the primary checkout and the lanes e709 to e717, 76 carry
  `CLAUDE.md` and the memory index (all but three of a web-fetch agent) and 75 the skill listing (*transcripts*). So the
  draft's open point under A7 is settled: a subagent and a lane's session load `CLAUDE.md`.
- What the eight lanes used of it, in all 43 contexts (*transcripts*): of the connectors only agc's server, 380 calls,
  and no tool of another one; of the 41 skills four, the role guides `agc-pm`, `agc-qa-engineer`, `agc-sr-engineer`
  and `agc-code-reviewer`, 35 invocations, because a role is told to load its guide with the host's Skill tool
  (`prompts/role-guide.ts:32`). So the tools and names of the other connectors are unused, and the skill listing cannot
  be turned off whole.
- Start options of `claude` that bear on this (`claude --help`, 2.1.358): `--strict-mcp-config` with `--mcp-config`,
  `--disable-slash-commands` ("Disable all skills and commands"), `--setting-sources`, `--bare`. What each does to a
  lane's window, whose start message is a prompt of agc's MCP server and whose role guides are skills, was not tried.
- What the Claude Code documentation names for each part (read on 2026-12-26 by a subagent, nothing tried): the
  setting `disableClaudeAiConnectors` for the account's connectors; `enableArtifact: false` or
  `CLAUDE_CODE_DISABLE_ARTIFACT=1` for the built-in artifacts server, which `--strict-mcp-config` keeps;
  `--strict-mcp-config` with `--mcp-config` for the servers of the user, the project and the plugins; `skillOverrides`
  per skill, `disableBundledSkills`, `syncClaudeAiSkills` and `syncClaudeAiPlugins` for the skill listing;
  `autoMemoryEnabled: false` or `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` for the memory index. Not usable here: `--bare`
  (hooks do not run), `--setting-sources` without `user` (it drops the subagent templates in `~/.claude/agents/`),
  `--disable-slash-commands` (what it does to an MCP prompt is not documented). A subagent inherits the servers and
  the skill listing of its session. The launcher already passes a settings object to every window it opens
  (`tools/lane-launch.ts`, `launchCommand`), so the settings among these would be keys of that object.
- The draft has no item for this; Q8 of this record makes it A12.

**The trial of Q8, 2026-12-26** (Claude Code 2.1.358, in the primary checkout on `1130a1d3`). Interactive sessions
under a pseudo-terminal (`expect`), model `haiku`, read from their session records. The settings tried, as one
`--settings` object: `"disableClaudeAiConnectors": true`, `"enableArtifact": false`, `"autoMemoryEnabled": false`,
`"disableBundledSkills": true`, `"syncClaudeAiSkills": false`, `"syncClaudeAiPlugins": false`.

| | plain | with the six settings |
| --- | ---: | ---: |
| first request of the window, tokens | 53,762 | 36,786 |
| first request of a `general-purpose` subagent, tokens | 39,735 | 19,233 |
| names of deferred tools in the window | 284 (11,601 characters) | 81 (2,548) |
| of them: the account's connectors, the artifacts server | 169, 35 | 0, 0 |
| instructions of the servers, characters | 10,600 | 3,614 |
| skill listing | 42 entries, 21,484 characters | 9 entries, 1,816 |
| memory index, characters | 3,833 | none |
| `CLAUDE.md`, characters | 19,317 | 19,317 |

- The window's figures are of a session with one message, the subagent's of a second pair of sessions that also carried
  `"permissions": {"denyInsteadOfPrompting": true}`, loaded the skill `agc-research` with the Skill tool and started the
  subagent. Both worked with the settings.
- What stays with the settings (the first event of `claude -p --output-format stream-json --verbose` with the same
  object): agc's server and its 13 tools, its 11 prompts as slash commands, the 8 skills of this repository, the 16
  subagent types. Tools 83 to 41, servers 71 to 3, skills 43 to 10.
- One key at a time, in that print mode (one request, 40,036 tokens plain): the connectors 3,773 tokens, the memory
  2,774. Print mode sends neither the skill listing nor the artifacts server, so their share shows only in the
  interactive figures.
- Applied to the wave of E718–E721 (the table of *The wave of E718–E721, measured*): 20.5 thousand tokens on each of
  the 324 requests of the subagents and 17.0 thousand on each of the 238 of the windows are 10.7 million tokens of
  cache-read, 12% of the wave's, 2.14 USD; the cache writes of 19 subagent contexts and 6 windows, 2.77 USD. About
  4.9 USD of 52.16 USD (9%). An estimate from four trial sessions, not from a run.
- The windows of that wave used nothing that the settings remove (*transcripts*): the integrator's called Bash 151
  times, Monitor 16, TaskStop 6, agc's server 4, ToolSearch 2; the conductor's Bash 19, Monitor 7, ToolSearch 2,
  PushNotification 1; the lanes as listed above.
- Not tried: a lane that the launcher opens with these settings, through a whole ticket.
- Where the settings could go. The launcher passes one settings object to each window (`tools/lane-launch.ts:701`)
  and takes the model and the effort of a window from the config key `launchOptions` (`docs/config.md:402`), which
  ignores a field it does not define (`docs/config.md:425`). An adopter's windows may need a connector or a bundled
  skill, for example for tracker items (`content/skill-integrator.md`, *Tracker items*), so the choice of settings
  belongs in each workspace's config, not in the launcher.

### A2 — a ticket with a ticket file takes the mini-chain, without pm

- The coordinator's intake already has a chain without pm's spec, for a backlog row with no ticket file:
  "the backlog row itself as the spec, skipping the PM spec and ARCH: open with a pm-stamped write"
  (`content/coord-07-core-sop.md:10`). The same line shuts out a ticket with a ticket file: "pm writes its spec, and the
  spec's `Ticket:` line is what the per-scenario check at PASS reads."
- That check finds the ticket only through the spec: `evaluateTicketAcceptance` reads `specs/<feature>.md` and takes the
  ticket paths from its `Ticket:` lines (`gates/ac-execution.ts:250-259`, `:186-202`); with no spec it is not armed
  (`:252-257`).
- Two rulings stand, not one. R99 of `docs/discussions/2026-12-09-stop-producing-artifacts.md` (2026-12-10) paused E553,
  "feature specs are no longer produced; the ticket named in the handoff is the contract". R1 of
  `docs/discussions/2026-12-14-abandon-e553-e555.md` (2026-12-14) then abandoned it: the ticket's status is "stopped —
  abandoned by the human on 2026-12-14, will not be resumed" (`docs/tickets/E553.md`), and feature specs keep being
  produced. The draft names only R99; the map's index line still says "paused" (`docs/agent-map.md`, *Rulings index*,
  first line).
- Why R99 paused it, in the figures of its own row (the spec has been deleted since, `0785f187`): in
  `specs/e552-resume-ruled-ticket.md` (25,699 bytes; its ticket 12,754) the ticket pointer was a
  small part; "the mechanism pm fixes at the cut", the verbatim string table (6,350), the pm probe (2,177), the cut table
  (2,470) and the dependencies (1,698) "are pm's own work, and E553 names no place for the mechanism or the probe".
- The draft's first step is R7 of that record again (a handoff field that names the ticket), and its second step needs
  what E553 needed: its ticket lists 41 allowed paths besides `dist/**` and `test/**` (`docs/tickets/E553.md`,
  front matter).
- What pm wrote for a small ticket: `specs/e709-short-form-waves.md` (`git show 40223c48:specs/e709-short-form-waves.md`,
  9,308 bytes): Design 4,519, Copy / Strings 2,192, Cut 809, Acceptance Criteria 115 (the pointer), the other six
  sections 1,648.
- What pm's cut added, by the integrator's pre-review rows of the eleven cuts reviewed so far. In the eight lanes of
  E710–E717, whose tickets came with an approved patch: no scenario; the spec of e717 records two differences from its
  patch (`git show 57a03fff:specs/fanout-e710-e717.md`, lines 128-145). In the three lanes of the running wave, whose
  tickets have no patch: e718 scenario S10 (five test files that compare the whole launch command) and the rule that
  the kind of window decides the deny list; e719 scenario S14 and the format of the watch's message line; e721 nothing
  (`specs/fanout-e718-e721.md`, *Decisions*). The scenarios S8 and S9 of E711 came after its cut, during the build
  (line 105 of the first manifest).
- Who reads the spec after pm: qa-engineer does not, with a ticket file (`content/skill-qa-engineer.md:28`); sr-engineer
  reads spec and ticket (`content/skill-sr-engineer.md:17`); code-reviewer reads it for AC Completeness and the copy
  audit, and already logs `AC Completeness: SKIP` when there is no spec (`content/skill-code-reviewer.md:11`, `:21`,
  `:74`).
- What a fan-out lane takes from the spec: pm's self-attestation runs `fanout.mjs check --cut … specs/<feature>.md`
  (`content/skill-pm.md:67`), which fails without a `## Cut` section (`tools/fanout-manifest.ts:2254-2261`); the manifest
  tier of the Cut-Approval Gate rests on that check, on pm's Gate Summary line and on the integrator's pre-review of the
  cut (`content/const-08-chain-31-mid.md:3`, conditions 3, 4 and 6); the integrator's status watch arms the pre-review
  on the spec file (`tools/lane-status.ts`, `specs/${feature}.md`). In a batch lane a cut that the manifest tier does not
  approve stops its ticket (`content/const-08-chain-31-mid.md:4`).
- Size: the pm subagents are 15,318 of the lanes' 116,345 thousand cache-read tokens, 13.2%, in 126 requests (table
  above); at list prices 12.9 USD of a run of 155 to 178 USD, and 6.4 USD at Sonnet 5.6 prices for the same tokens
  (run 1's record). Without pm the task cut, the cut table and the opening write move to the lane's main session, the
  longest-lived context of the lane.
- pm's pin is not a rule: manifests have pinned pm to `opus` since 2026-10-19 by taking over the pins of the manifest
  before (run 1's record; `specs/fanout-e718-e721.md`, *Decisions*, second row), while pm's SOP and template say
  `sonnet` (`content/skill-pm.md:2`, `templates/claude-code-agents/pm.md:3`).

### A3 — the constitution composed by role (the principle)

- The constitution is 15 fragments with four tags (`prompts/constitution-manifest.ts:8-24`), composed by two flags,
  chain and design (`prompts/build.ts:67-72`, `:373-391`). Ten prompts get 34,226 characters, `teamwork-lite` 21,430
  (measured from `dist/` at `d75cae5a`).
- Q1 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` (2026-12-24): "Does every agc prompt call
  send the whole constitution, with no omission? Yes." It replaced C11, which left the constitution out of a later send
  to save tokens; after that, sessions and role subagents had worked with no constitution at all (the record's survey).
  The same record, *Settled while cutting*: "Each prompt sends the constitution of its own mode; `teamwork-lite` still
  has no chain sections." So a composition by mode stands beside Q1; one by role would be new.
- The draft's first candidate, `content/const-08-chain-31-mid.md` (10,190 bytes), is not all for the roles before the
  build. Lines 1 to 5 (Cut-Approval Gate, Auto-Tier, Manifest tier, Batch lane, Local knowledge files: 5,645 bytes) are
  acted on by the coordinator, pm and the integrator. Lines 6 to 11 (4,545 bytes) hold rules that qa-engineer,
  sr-engineer and code-reviewer act on: the Non-Judge Completed-Tasks Gate (`:8`), QA Completion-Evidence (`:7`), the
  judge's verdict rule (`:10`), the Amend-Resume Edge (`:9`).
- Size, for qa-engineer, sr-engineer and code-reviewer in the eight lanes: 453 requests after their `tw_switch_role`
  call (*transcripts*). Without lines 1 to 5 (about 2.1 thousand tokens) they read 965 thousand cache-read tokens less,
  0.8% of the lanes' 116,345 thousand; without the whole fragment 1.5%; with the draft's own estimate of 5 thousand
  tokens per context 1.9%. At list prices under 1 USD of the run.
- code-reviewer's step 5c cites "pm's cut-approving `pm:In_Progress` write" (`content/skill-code-reviewer.md:76`),
  which lines 1 to 3 of that fragment define.
- spec-workshop and ticket-reviewer check that "the chain's roles can carry out every ticket under the constitution
  and their SOPs" (`content/skill-spec-workshop.md:22`; Q3 of the same record), so they need the sections the other
  roles act on.
- A dispatched subagent gets the constitution through `tw_switch_role` and nothing else. The shipped subagent templates
  and the dispatch brief tell it to call that tool and follow what it returns
  (`templates/claude-code-agents/sr-engineer.md:9`; `content/coord-02-host-dispatch.md`, *Dispatch Brief Template*). The
  block that `agc init` writes into the project file is a pointer with no rules, the introduction holds none, and the
  SessionStart hook is optional and exists only in Claude Code (`docs/install.md:387`, `:417`); whether it fires in a
  subagent was not checked. Before Q2 of that record, 8 of 160 subagents that loaded a role this way ever had the git
  rule of section 6 in their context (the record's survey, `:22-23`). A composition by role keeps this channel and
  changes only how much it carries.
- Which rules only the text carries (`docs/agent-map.md`, *Rule enforcement*): test ownership, the role's own build
  run, git operations, information hygiene, the watermark, the separate context of the judge. The server rejects a
  wrong write, whatever the role has read, for routing, the caps, the evidence at PASS and who may write PASS.
- What it would change: the manifest and three delivery paths (`prompts/build.ts`, `tools/role.ts`,
  `bin/agent-governance-context.mjs`), the compose goldens, `test/context-budget.test.mjs`, the override files
  `.current/const-*.md`. Role SOPs cite the constitution by section: qa-engineer §2 and §3, sr-engineer §2 and §3,
  code-reviewer §3 and §3.1, pm §1, §3 and §3.1 (`grep -o -E 'Constitution §[0-9.]+'` over the four files).

### A5 — the schema of `tw_update_state`

- The 13 tool schemas are 24,002 characters, `tw_update_state` 16,717 of them, with 26 fields; the field descriptions
  alone are 11,981 characters. The largest fields: `qa_suite_result` 2,023, `expected_red_diff` 1,865, `dispatch_pins`
  1,627, `ac_execution_log` 1,139, `dispatch_mode` 986, `lease_override` 816, `external_refs` 797,
  `cut_approved_source` 786 (measured from `dist/` at `d75cae5a`; the server sends `inputSchema` as written,
  `index.ts:110-112`).
- The draft's open point on hosts: Claude Code loads the schema on demand, and in a lane every context demands it. All
  43 contexts of the eight lanes selected `tw_update_state` through the tool search and called it, the 35 subagents in
  their first request; since 2026-12-17 none of 458 contexts called it without (*transcripts*).
- What it costs once loaded: a search that selects `tw_get_state`, `tw_detect_drift`, `tw_switch_role` and
  `tw_update_state` adds 13,069 to 13,446 tokens to a lane subagent's context (13 subagents; 12,647 to 12,779 in 5 of
  the primary checkout), one that selects only `tw_get_state` and `tw_switch_role` 5,958 (median of 20 ticket-reviewer
  subagents). The difference gives about 6.8 thousand tokens for `tw_update_state`, 2.5 characters per token (estimate:
  the two selections were measured in different kinds of subagent).
- Over the 868 requests of the eight lanes that is about 5.9 million cache-read tokens, 5% of the lanes' total
  (estimate). Each 10% cut from the schema is about 0.5% of a lane.
- Tests that read a field's description: `test/e713-served-texts.test.mjs:58`, `test/e150-completed-tasks-carry-forward.test.mjs:454`,
  `test/e161-qa-suite-result.test.mjs:343`, `test/dispatch-pins.test.mjs:778`; ten test files read
  `tools/registry.ts` as text (`grep -l 'tools/registry\.ts' test/*.mjs`). The full list comes from a trial run on a
  copy, at the cut.
- E713 brought the descriptions in line with the code; a shorter text must keep those corrections.
- What a description holds, by the longest, `qa_suite_result` (1,404 characters): the shape and its limits; who writes
  it and when; which write is rejected with which code; what the server then writes into which report file; how SQLite
  differs; that it is not stored. The rules of that field are stated outside the schema too: three lines of
  `content/skill-code-reviewer.md`, and `content/const-06-chain-31-head.md`, `docs/architecture.md` and
  `docs/agent-map.md` name it (`grep -c`).
- The text as tried on 2026-12-26 (a clone of `main` @ `1130a1d3`) changes 14 of the 26 descriptions. As the server sends
  them (`JSON.stringify` of name, description and `inputSchema` of each entry of the built registry, what `index.ts:110-112`
  returns), `tw_update_state` goes from 16,717 to 13,431 characters (3,286 fewer, 20%), the 13 tools from 24,002 to 20,716,
  and the field descriptions alone from 11,981 to 8,705. By the estimate above that is about 1% of a lane.
- The 9,500 named in Q5 was an estimate made before any text was written. A first draft came to 11,469 and failed six
  tests that hold sentences of these descriptions: `test/e150-completed-tasks-carry-forward.test.mjs` (AC20, the whole
  description of `completed_tasks`), `test/e161-qa-suite-result.test.mjs` (AC-E161-9), `test/e556-fields-schema.test.mjs`
  (S1), `test/e713-served-texts.test.mjs` (S2 and S3) and `test/e308-single-source-tier-enum.test.mjs` (E308-AC6, a
  sentence of `dispatch_pins` read from `tools/registry.ts`). E713 put most of those sentences there on 2026-12-25, each
  checked against the code. The text as tried keeps every held sentence word for word, so no existing test changes: the
  full suite passes with it. What is left above the first draft is those sentences and three descriptions that stay as
  they are (`completed_tasks`, `agent_id` and, but for its schema version, `dispatch_mode`).
- Not shortened: the structure of the schema (types, limits, enums and the descriptions of nested fields), about 4,700
  characters with the tool's own description, and the 12 descriptions that already hold only what a caller needs.
- What leaves the descriptions goes to a new section of `docs/architecture.md`, *What the server does with the fields of
  `tw_update_state`*: the line and the headings the server writes into a judge report, where a field is kept and when it is
  dropped, the handoff schema version that brought a field and the note convention it replaced, how SQLite differs, and
  what `tw_get_state` reports about a stored pin.

### A7 — this repository's `CLAUDE.md`

- 19,560 bytes; `## Layout` is 7,872 of them, `## What this repo is` 2,589, `## Dev workflow when editing this repo`
  2,344 (`awk` over the H2 sections).
- Every context in this repository carries it, subagents included (the survey above): 18,677 characters with the
  wrapper, about 7.4 thousand tokens in each request. `## Layout` alone is about 3.1 thousand tokens: over the 868
  requests of the eight lanes 2.7 million cache-read tokens, 2.3% of the lanes (estimate). The integrator's and the
  conductor's windows and the ticket-reviewer subagents carry the file too; their share was not measured.
- It concerns only work on agc itself: an adopter's `CLAUDE.md` holds the block that `agc init` writes from
  `templates/agent-adapters/claude.md`.
- `docs/architecture.md` and `docs/agent-map.md` already describe single source files
  (`grep -l -F 'lane-paths.ts' docs/*.md`).
- The three tests the draft suspected do not read this section: their "Layout" is the `## Layout / Canvas` of a design
  file (`test/e431-test-first-server-path.test.mjs:316`, `test/e592-fold-lease-scope-codes.test.mjs:18`,
  `test/e607-pm-core.test.mjs:278`). 23 test files name `CLAUDE.md`; which of them read this repository's file is found
  by a trial run at the cut.
- The map cites the file by line three times: `CLAUDE.md:226` twice and `CLAUDE.md:233-247`
  (`grep -o 'CLAUDE\.md:[0-9-]*' docs/agent-map.md`). A shorter Layout moves those lines.
- The last two sections of the file are the block of `agc init`; B3 changes its watermark line.

### A8 — the finished part of three big files

- `docs/backlog.md`: 1,368,806 bytes, 2,113 lines, 216 of them over 2,000 characters and 37 over 5,000. One table of 772
  rows is 1,273,058 bytes: 613 rows marked DONE (1,114,612 bytes), 98 CLOSED, 56 with another closing mark, 5 open
  (E420, E718–E721; 2,899 bytes). From line 858 on, 59 `##` sections of older tickets, 90,659 bytes (subagent survey,
  2026-12-26).
- Four programs need the finished rows in that one file. Id allocation takes the highest id of every row
  (`extractMaxBacklogId`, `tools/lane-ticket-allocation.ts:442-451`). `findAppliedProvenance` (`:455`) looks for the
  rows a lane filed, so that a second `agc feature finish` does not file a finding twice. `check-bookkeeping` refuses a
  duplicate id and a new id that is not above the highest of the base (`scripts/check-bookkeeping.mjs:231-275`). The
  release script of this repository's own skill wants one row for each released ticket.
- `CHANGELOG.md`: 633,683 bytes, 205 version headings. `scripts/check-version.mjs` reads the first heading only; the
  release script reads `## [Unreleased]` and the entry of the version it releases (subagent survey).
- Root `tasks.md`: 110,198 bytes, no open row; `agc feature finish` appends its `## Closed Lanes` lines (subagent
  survey), and the metrics writer reads its task ids (`tools/metrics.ts:41`). The served text names the root file
  once, as "a history index PM never writes" (`content/skill-pm.md:11`; `grep -n -F` for the name over `content/`).
- Nobody reads these files whole. Since 2026-12-17, 1,202 tool calls of this repository's sessions name
  `docs/backlog.md`; their results are 4.46 million characters, counting everything else the same commands printed, and
  the four largest are a `git diff` or `cat` of several files together. 219 calls name `CHANGELOG.md` (0.73 million
  characters) (*transcripts*). What part of that is long backlog rows was not measured.

### B3 — the adapter's watermark rule in a session without a role

- The block of `agc init` says "Watermark: required on every reply, in the format of Constitution §1's watermark table"
  (`templates/agent-adapters/claude.md:16`; "Watermark: required. End every chat response with a role watermark …" in
  `templates/agent-adapters/antigravity.md:12` and `templates/agent-adapters/codex.md:12`), and this repository's copies
  say the same (`CLAUDE.md:286`, `AGENTS.md:12`, `.antigravityrules:12`).
- Since E708 a session that has started no prompt gets only the introduction, which "holds no rules"
  (`content/server-introduction.md`): it has no role and has not read the constitution's section 1.
- Two tests hold the sentence: `test/e617-hook-install-root.test.mjs` and `test/e707-stage-prompts-in-project-file.test.mjs`
  (`grep -l 'required on every reply' test/*.mjs`).
- `agc check` compares the `agc-version` stamp of the three files with the installed version (`CLAUDE.md:181`). `agc
  init` rewrites its block in `CLAUDE.md` and never an `AGENTS.md` or `.antigravityrules` that exists
  (`bin/agc-init.mjs:16-17`, `:688-692`). For those two the step of every upgrade applies (`docs/install.md:483`): `agc
  check` reports the file as stale and exits 1 until the adopter deletes it and runs `agc init` again, or copies the
  changed lines from the template. Tried by the reviewer of this record: `agc init` from the unchanged tree and then
  from the changed one printed `Updated: CLAUDE.md` and `Skipped (already exists)` for the other two, and only
  `CLAUDE.md` had the new line. As first written, this point said that `agc init` brings a changed line to a project,
  for all three files; the reason in the row of Q9 repeats it, and Q17 corrects it.

### B6 — the dependency audit, and issue #504

- `.github/workflows/ci.yml` has no audit step: install, build, test, scenario tests, agent map, comments.
- The constitution asks every role that builds to run the audit after the build
  (`content/const-15-core-tail.md:11`), and a HIGH or CRITICAL finding stops the role unless the workspace's advisory
  record holds a disposition for it.
- In the eight lanes 34 shell calls ran `npm audit`, 2 to 8 in a lane: sr-engineer 12, code-reviewer 12, qa-engineer 9,
  pm 1. 18 of them ran it in the same call as a build or a test run, 12 beside other calls of the same request, and 4
  were alone in their request. The requests that followed those 4 read 653 thousand cache-read tokens, 0.6% of the
  lanes' 116,345 thousand (*transcripts*). So the audit that each role runs costs next to nothing; the draft's reason
  for changing the rule does not hold.
- At a release the audit runs with the dispositions: the release script of this repository's own skill runs
  `npm audit --audit-level=high --json` and stops on a finding that `docs/dependency-advisories.md` does not hold
  (`.claude/skills/agc-release-engineer/scripts/release.mjs:1017-1048`). No workflow under `.github/workflows/` runs
  an audit (`grep -n -i 'npm audit' .github/workflows/*.yml`).
- Plain `npm audit --audit-level=high` exits 0 on a checkout today (`specs/fanout-e718-e721.md`, *派工前核對*). It does
  not read the advisory record: a finding with a recorded disposition and no fix would turn such a CI step red.
- Issue #504 (open): a complete `npx` install gets `sharp` 0.32.6 and six high findings, because the `overrides` of
  `package.json:50-54` do not reach it; they come with the optional `@xenova/transformers`, which only `tools/rag.ts`
  loads, in HTTP mode. Its direction: replace that package with `@huggingface/transformers`, after three checks (the
  `quantized` option at `tools/rag.ts:127`, whether new vectors compare with stored ones, the size of the install).
- Files: B6 changes `.github/workflows/ci.yml` and, if the rule changes, `content/const-15-core-tail.md` with its pins.
  #504 changes `package.json`, `package-lock.json`, `tools/rag.ts`, `dist/tools/rag.*`, the RAG tests and two sections
  of `docs/dependency-advisories.md` (`:262-300`). They share a file only if B6 also writes into
  `docs/dependency-advisories.md`. A CI audit of the checkout does not see the six findings of #504.

### B8 — step numbers with gaps

- `content/skill-sr-engineer.md:21-22`: step 5 is followed by step 7. `content/skill-qa-engineer.md:31-36`: the
  sub-steps of step 4 are a, b, c, e, g, h.
- The gaps are pinned by tests of done tickets: "no step 6" (`test/e603-sr-engineer-core.test.mjs:116`), and the same
  test compares the whole sr-engineer file with a kept text (`:131`); "step 4e", "step 4g", "(step 6)", "before step 7"
  (`test/e605-qa-engineer-core.test.mjs:32-37`, `:182-207`); "sub-step h", "step 4h"
  (`test/e426-ticket-scenarios-fixed.test.mjs:35`, `:104`); steps 4a, 4b, 4c and 3b of sr-engineer
  (`test/e20-e21-crash-resilience.test.mjs:38-117`, `test/e453-served-text-v5.test.mjs:173-221`).
- Outside the two files, one SOP cites their steps by number: "qa-engineer's step 4g" and "its step 4c"
  (`content/skill-architect.md:23`). Nothing cites a missing number: `grep -rn -E 'step 4d|step 4f'` over `content`,
  `docs/*.md` and `templates` prints nothing, and no line there names a step 6 of sr-engineer.

### B9 — the model hint of the SessionStart hook

- `MODEL_TIERS` has four values (`tools/skill-frontmatter.ts:3`); the hook's label table has three
  (`bin/agent-governance-context.mjs:86`), and its line prints `(tier ${MODEL_TIER_LABEL[…]})` (`:176`), so `fable`
  prints "tier undefined". The hook's own fallback parser also knows three (`:98`).
- The other two readers print no tier: "Recommended model for this role: <name>." (`prompts/build.ts:447-449`,
  `tools/role.ts:76-80`).
- The hook serves one of two SOPs, the coordinator's or coordinator-lite's (`:104-108`), both `sonnet` as shipped
  (the front matter of `content/coord-01-core-head.md`, `content/skill-coordinator-lite.md:2`). It reads an override file
  first (`:32-36`), so an override with `recommended_model: fable` reaches the line.
- The fallback parser cannot run (found on 2026-12-26). The hook loads `dist/tools/handoff-parse.js` before it parses the
  SOP and leaves when that fails (`bin/agent-governance-context.mjs:122-158`), and that module imports `MODEL_TIERS` from
  `dist/tools/skill-frontmatter.js` (`tools/handoff-parse.ts:8`), the module the fallback stands in for. Tried on a copy of
  the install without that file: the hook printed its "misconfigured" text and never reached the parser. With the whole
  install it printed the hint for `sonnet`, and for an SOP of the workspace that recommends `fable`.
- No test reads the hint line: the full suite passes with the line changed.

### The wave of E718–E721, measured

Surveyed after the merge, on `main` @ `1130a1d3`. One wave, four lanes;
`node scripts/usage-report.mjs --since 2026-12-26T01:55:00 --until 2026-12-26T03:32:00` (local time), priced at the
list prices of run 1's record (per million tokens, Opus 5.6: input 4 USD, cache write 5 or 8, cache read 0.20,
output 20; Sonnet 5.6 half of each). Every window and subagent ran on `claude-opus-5-6`.

| part | contexts | requests | cache-read, millions | USD | USD at Sonnet 5.6 prices |
| --- | ---: | ---: | ---: | ---: | ---: |
| conductor window | 1 | 23 | 1.91 | 1.07 | 0.54 |
| integrator window | 1 | 108, and 1 that compacts | 30.32 | 9.96 | 4.98 |
| lane main sessions (the coordinator) | 4 | 106 | 15.68 | 9.74 | 4.87 |
| pm | 4 | 58 | 7.14 | 6.28 | 3.14 |
| qa-engineer | 5 | 105 | 14.57 | 11.37 | 5.69 |
| sr-engineer | 5 | 70 | 7.53 | 6.16 | 3.08 |
| code-reviewer | 5 | 91 | 11.14 | 7.58 | 3.79 |
| all | 25 | 562 | 88.29 | 52.16 | |

The first request of the integrator's window held 92,160 tokens and its largest 359,203; a lane's main session went
from about 84,500 to between 172,591 and 199,800. The sessions of spec-workshop and its ticket reviewers are not in
the table.

### A4 — the SOPs of the coordinator and the integrator read by stage

- Sizes in characters (`node -e` over the files). `content/skill-integrator.md`: 69,073 in 281 lines. Its six stages
  are 52,515 (Stage 1 6,301; Stage 2 1,866; Stage 3 5,100; Stage 4 10,685; Stage 5 14,896; Stage 6 13,667); *Tracker
  items*, *Unattended mode*, *Rotation* and *Take-over* are 4,463; the sections the draft would keep in the prompt are
  the remaining 12,095. The coordinator's seven fragments are 44,690: `coord-01` 7,906, `coord-02` 6,795, `coord-03`
  21,731, `coord-04` 1,010, `coord-05` 1,860, `coord-06` 1,988, `coord-07` 3,400. The `teamwork` prompt with its
  constitution is 84,489 (the cap of `test/context-budget.test.mjs`, which is the measured size since run 1's Q15).
- Since E719 both SOPs open with the rule of run 1's Q12: after a compaction, read the SOP again from its file, from
  the stage or section you are in to its end (`content/skill-integrator.md:5`, `content/coord-01-core-head.md:6`).
- The most that reading by stage could save for the integrator. The stage text is about 20 thousand tokens (2.6
  characters per token). If no request of the window above carried any of it, 108 requests would read 2.2 million
  tokens less: 7% of the window's cache-read, 0.44 USD, and 0.16 USD of cache write once. The real figure is lower,
  because the text of a stage stays in the context from the moment it is read until a compaction.
- The most it could save for the coordinator. In `content/coord-03-core-fallback.md` the paragraphs other than
  *Escalation Routes*, *Stop conditions*, the two on dispatch attestation and the *Cut-approval gate writer
  obligation* are 14,228 characters. With one line left for each of the 16 (an estimate of 100 characters a line),
  that is 4.8 thousand tokens a request: over the 106 requests of the four main sessions, 0.5 million tokens, 0.10 USD
  of cache-read and 0.15 USD of cache write.
- Together at most 0.85 USD of the 52.16 USD of that wave, 1.6%.
- What it would change. `content/skill-integrator.md` and `content/coord-03-core-fallback.md` become several files
  that an agent reads when it enters a stage. 55 test files read the first and 24 the second
  (`grep -l -F` over `test/*.test.mjs`). The override of a SOP by a `.current/` copy (`docs/config.md:677`) and the
  rule of Q12 name one file a role today and would have to name each part. A part that an agent does not read is a
  rule that is not there, and no gate sees the difference (`docs/agent-map.md`, *Rule enforcement*).
- What moves the integrator's cost is the growth of its context, from 92 to 359 thousand tokens above. E719 changed
  what wakes that window (run 1, Q10 and Q11), and no wave has run with that change yet.

### A6 — repeated statements and migration text

- The draft's counts hold on `1130a1d3`, in the 15 constitution fragments, the 7 coordinator fragments and the SOPs of
  pm, architect, qa-engineer, sr-engineer and code-reviewer, case ignored (`node -e` over the 27 files):
  `review_round` 17, `sr_return` 18, `cut_approved` 17, "first-class" 13, a note on file mode or SQLite 11,
  builder ≠ judge 7, "counts once in `review_round`" 4, "schema v<n>" 7, "legacy" 5, "inert" 5.
- Most of these are a name used where a rule needs it, which the constitution asks for: its *Limits* table is the one
  definition, and "body text … references these by **name**" (`content/const-01-core-head.md:9`).
- The migration text that is served: 13 sentences in 7 files hold "legacy", "inert" or "schema v<n>", 1,971
  characters together. The migration words in them are a parenthesis or a clause each, such as "(handoff schema v7)"
  and "legacy `resume_of:` … lines are inert": a few hundred characters of the 41,145 of the chain constitution
  and of the SOPs.
- `content/` has five lines over 2,000 bytes: `content/skill-integrator.md:92` (3,805), `:79` (3,192) and `:204`
  (2,956), `content/skill-spec-workshop.md:22` (2,855) and `content/coord-02-host-dispatch.md:1` (2,082). Cutting a
  line into several removes no character.
- What a clean-up would change: each of these files is read by tests that match its text, the composed prompts are
  compared whole, and `content/**` goes to every adopter.

The sizes of A3 were to wait for the merge too; Q2 of this record makes them unnecessary.

### The launch options of this repository

- E718 added the config key `launchOptions` (`docs/config.md:402`): the model and the effort of the windows that the
  lane launcher and the conductor open. The conductor reads it from `origin/main` here, because this workspace sets
  `"artifacts": "repo"` (`docs/config.md:427`, `.current/.config.json`), so a value counts once it is on `main`. A
  window that the human opens does not read it (`docs/config.md:428`).
- This repository sets no value yet (`.current/.config.json`). Run 1 ruled the key and left its values to the human
  (run 1, Q2, Q8, Q9); its session advised `sonnet` for the lane and conductor windows and `opus` for the integrator's,
  effort `high` for all three.
- By the table above, for that wave: the four main sessions of the lanes 9.74 USD, 4.87 USD at Sonnet 5.6 prices; the
  conductor 1.07 and 0.54; the integrator 9.96.
- Not measured: no lane, integrator or conductor window has run on a model other than Opus here (run 1's record,
  *Not taken*), and the conductor's SOP recommends `opus` (`content/skill-conductor.md:2`), the coordinator's
  `sonnet` (`content/coord-01-core-head.md:2`).
- The SOP of spec-workshop says that this role writes no `.current/` file. On 2026-12-26 the human asked this session
  to set the key; the change is listed in the approval table, as its own commit of this run's pull request.

### The changes as tried, 2026-12-26

Made in a clone of `main` @ `1130a1d3`, where the full suite passes unchanged (5,424 tests). The launcher change of Q15
was tried before its ruling, to learn which tests it touches; it leaves the patch if the answer is no.

- **Together:** A5, A7, B3, B9 and the `settings` field of Q15 change 13 files outside `test/` and `dist/` and three under
  `test/`, two of them new. With all of it the full suite passes: 5,434 tests, none failing. `check:agent-map`,
  `check:no-comments` and `scripts/check-doc-reads.mjs` on the new test files exit 0, and `npm run agent-map` changes nothing.
- **The new tests:** ten, in `test/e722-served-texts.test.mjs` and `test/e722-launch-settings.test.mjs`. On the unchanged
  clone eight fail; the two that pass before and after hold what the change must keep (a description still names its
  rejection codes; a window without `settings` starts as today).
- **Existing tests:** one changes, `test/e617-hook-install-root.test.mjs`, which compares the watermark line of each
  adapter template with the line it expects. No test reads the hook's hint line, the block of `## Layout` or the section of
  `launchOptions` in `docs/config.md`.
- **A7:** `CLAUDE.md` goes from 19,560 to 13,601 bytes and from 288 to 213 lines; the block of `## Layout` from 97 lines to
  20. `docs/architecture.md` goes from 34,044 to 46,403 bytes: it gets the file list as it is and the section on the
  fields of `tw_update_state`. The map cites `CLAUDE.md` by line three times (`docs/agent-map.md:177`, `:219`, `:220`); the
  lines move from 226 to 151 and from 233-247 to 158-172.
- **B3, the sentences as tried.** Claude template and this repository's `CLAUDE.md`: "- Watermark: required on every reply
  once you act in an agc role, in the format of Constitution §1's watermark table: `— @<role> (<tier>)` only when a parent
  dispatch pinned your model, otherwise `— @<role>` with no tier. With no agc role, write none." The other two templates,
  `AGENTS.md` and `.antigravityrules`: "- Watermark: required once you act in an agc role. End every chat response with a
  role watermark in the format of Constitution §1's watermark table: `— @<role> (<tier>)` only when a parent dispatch pinned
  your model, otherwise `— @<role>` with no tier. With no agc role, write none." Each replaces its line in place, so no
  line moves.
- **Q15 as tried, first.** `parseLaunchOptions` (`tools/config.ts:148-170`) took `settings` when it was an object, left
  out `permissions` and named it, and named a `settings` that was not an object; any other key went on as written.
  *A settings value that Claude Code cannot use* below shows why that was not kept.
- **Q15 as tried, second.** The parser took six keys, each `true` or `false`:
  `disableClaudeAiConnectors`, `enableArtifact`, `autoMemoryEnabled`, `disableBundledSkills`, `syncClaudeAiSkills`,
  `syncClaudeAiPlugins`. Every other key, `permissions` among them, and every other value is left out and named as
  `launchOptions.<kind>.settings.<key>`; a key that is not letters, digits, `_` and `-`, or is longer than 64 characters,
  is named `a key of launchOptions.<kind>.settings`, without its text, because the line goes to a terminal and to the
  conductor. `launchCommand` (`tools/lane-launch.ts:699-704`) puts the keys before its own `permissions`, so that agc's
  always count; it changes one line in place. `tools/conductor.ts` does not change: it hands the options of a kind to the
  same function (`:320-324`). `tools/config.ts` grows by 19 lines, which moves the map's five citations into it (405 to
  424, 426 to 445, 430 to 449, 453 to 472). With this version the full suite passed again, 5,434 tests, and of the five
  tests of `test/e722-launch-settings.test.mjs` four failed on the unchanged clone.
- **Q15 as tried, third (the patches hold this one).** The same parser with four keys: `syncClaudeAiSkills` and
  `syncClaudeAiPlugins` are no longer among them, for what *The two keys that change more than their window* below
  found, and the test of the left-out keys now holds that the two are left out and named. The list of keys is one line
  of `tools/config.ts`, so no line moves against the second version. With it the full suite passes, 5,434 tests, and
  the patches made from it give the same tree on a fresh clone.
- **Each of the six keys alone** (print mode as below, the first event): `disableBundledSkills` takes 17 skills out of
  the list, those that come with Claude Code; `syncClaudeAiSkills: false` the 13 of the account; `autoMemoryEnabled:
  false` the memory path; `syncClaudeAiPlugins: false` the two plugins synced from the account (three runs of three).
  The connectors are the second row of the table below; the artifact tools show only in an interactive window (the
  trial of Q8).
- **What a window keeps with the six keys of the trial:** the session still lists `PushNotification`, `Monitor`,
  `TaskStop`, `ToolSearch`, `Skill` and the 13 agc tools, and the servers configured on the machine itself stay (the init
  event of `claude -p --output-format stream-json --verbose`, with and without the keys: 83 and 41 tools).
- **The patches apply cleanly.** Both were applied to a fresh clone of `1130a1d3` with `patch --no-backup-if-mismatch -p1`
  and the clone was built: its tree equals the one the patches were made from (`diff -r`, `dist/` included). Done again
  for the second version of Q15.
- **The hunks of the map** are written with one line of context, so that the lines this run adds to its *Rulings index*
  are not part of them. Tried: on a clone with a commit that changes the first two lines of the index and adds six at
  its end, both patches apply with no offset and no fuzz, and `check-no-comments.mjs --cites` against that commit and
  `check:agent-map` exit 0.

### A settings value that Claude Code cannot use (found on 2026-12-26, while Q15 was explained)

Claude Code 2.1.358, in the primary checkout: `claude -p --model haiku --output-format stream-json --verbose` with the
`--settings` of each row, read from the first event. A deny rule for the tool `WebSearch` is the marker: while the rule
counts, the tool is not listed.

| `--settings` | servers | `WebSearch` listed |
| --- | ---: | --- |
| `{}` | 71 | yes |
| `{"disableClaudeAiConnectors":true}` | 3 | yes |
| the same and a key that does not exist | 3 | yes |
| `{"permissions":{"deny":["WebSearch"]}}` | 71 | no |
| `{"autoMemoryEnabled":"no","disableClaudeAiConnectors":true}` | 71 | yes |
| `{"autoMemoryEnabled":"no","permissions":{"deny":["WebSearch"]}}` | 71 | yes |
| two `--settings` options: `disableClaudeAiConnectors`, then the deny rule | 71 | no |
| two `--settings` options: the deny rule, then the object of the fifth row | 71 | yes |
| the six keys of the trial of Q8, and `permissions` with the deny rule | 3 | no |
| the six keys with the other value each, and the same `permissions` | 71 | no |

- A key that Claude Code does not know is ignored, and the rest of the object counts.
- One value of the wrong type, here a string where a boolean belongs, and the whole object is dropped, `permissions`
  included. The command exits 0 and prints nothing on standard error.
- The three runs whose object was dropped (rows five, six and eight) also started with 28 skills, not 43: without the
  13 skills of the account and the two plugins synced from it. The run after each of the first two started with all 43.
- An object of the wrong type that is not the last option changes nothing: with `{"autoMemoryEnabled":"no"}` first and
  `{"disableClaudeAiConnectors":true}` last, the run had 3 servers and all its skills (not a row of the table).
- Of two `--settings` options only the last counts, so the settings of agc and those of the workspace cannot go in two.
- The six keys of the trial, each with `true` or with `false`, leave the object valid.
- An interactive window with the object of the sixth row (under `expect`, as in the trial of Q8; no bypass option): its
  session record lists the 169 tools of the account's connectors, so the object was dropped there too, and its first
  message is not the text that was typed but Claude Code's own "Help me fix these Claude Code settings issues", which
  quotes `autoMemoryEnabled: Expected boolean, but received string`. The typed line is not in the session record;
  presumably it went to what Claude Code shows at the start, whose screen was not kept. That session ran three commands
  that only read (`ls`, `cat`, `grep`) and changed no file.
- The launcher types a window's start message in the same way (`tools/lane-launch.ts:1606-1611`, `write text`).
- So with the field as first tried, which passes on any key, one mistyped value in `.current/.config.json` would open
  every window of that kind without agc's deny rules and without `denyInsteadOfPrompting`, and its start message could
  go to that notice. The bypass mode is an option of the command, not a setting, so it would stay (not tried).
- What closes it: `settings` takes only keys that agc names, each `true` or `false`, and agc leaves out and names every
  other key and every other value. Then nothing a workspace writes can make the object invalid. A later Claude Code
  that changed the type of one of these keys would bring the fault back for a workspace that sets that key.

### The two keys that change more than their window (found on 2026-12-26, when the human asked what each key does)

The same print-mode runs, one after the other, with a listing of the folders that Claude Code keeps in step with the
account before and after each run: `~/.claude/plugins/synced/` and `~/.claude/skills/synced/`, which hold one folder for
the account, and `~/.claude/skills/.trash/`. Every window on the machine shares them. Eight runs at 12:38, in this
order:

| run | at its start | on disk after it |
| --- | --- | --- |
| no key | 2 plugins of the account, 13 skills of the account | time stamps |
| no key | 2 plugins, 13 skills | time stamps |
| `syncClaudeAiPlugins: false` | 0 plugins, 15 skills | the skills folder gets two new folders, those of the two plugins, and a manifest with other content |
| no key | 2 plugins, 13 skills | the two folders move to the trash; the manifest of the skills changes again |
| no key | 2 plugins, 13 skills | time stamps |
| `syncClaudeAiSkills: false` | 2 plugins, 0 skills | the manifest of the plugins is written again with other content, and the mark of the last complete sync of the plugins is gone |
| no key | 0 plugins, 15 skills | both plugin folders are made again, both manifests change, and the two skill folders come back |
| no key | 2 plugins, 13 skills | the two folders move to the trash again; the manifest of the skills changes |

- What is kept of this, outside the repository: the listing of these eight runs as the session printed it, the first
  event of every other run named here, and the dates of the folders in the trash (pairs at 12:23, 12:30, 12:32, 12:38
  and 12:39). The sequence was not run again for the review: a run with one of the two keys is what changes the
  shared folders.
- So a window that starts with one of the two keys rewrites what the account's sync keeps on the machine. A run
  without either key that followed one started without the account's plugins twice: the seventh run above, and a run
  with `enableArtifact: false` alone at 12:23 that followed `syncClaudeAiSkills: false` and then
  `syncClaudeAiPlugins: false`. It started with everything three times: the fourth run above, a run at 12:30 after
  `syncClaudeAiPlugins: false` alone, and the run after all six keys at 12:18, which named the two keys with `true`.
  So the next window can start without the plugins; it does not always. The trials of this day left about ten folders in that trash; the plugins and skills
  are all listed again in the runs since.
- The other four keys, each alone, with a wider listing (the top of `~/.claude/`, its `plugins/`, `skills/`, `state/` and
  `cache/`, the memory folder of this project, and the user's `~/.claude.json`): a run with a key changes the same
  files as a run without one (two signature files, one time stamp of the settings, the mark of the last complete sync,
  at times the list of plugin sources and the user's file), and each run without a key that
  follows starts with 2 plugins, 13 skills of the account, 43 skills, 71 servers and the memory. `enableArtifact` shows
  nothing in print mode, which loads no artifacts server. The listing goes one level deep in each folder, so a change
  further down would not show in it; what a following window starts with is the check that counts. Run twice: at
  12:40, and again at 13:02 for the review, then also with the four keys together (25 skills, 3 servers, no memory, the
  2 plugins and 13 skills of the account still there; the run after it as every other). The listing of both is kept,
  outside the repository.
- What the memory holds for a window that agc opens. The memory is not a tool that a role calls, so the counts of tool
  calls above say nothing about it. On the machine of the trials it holds 46 notes for this repository: 13 with the
  human's feedback on how to work, and 33 on the state of earlier work, some of which hold a working rule as well.
    - Two of the 13 concern a role in such a window, and the SOPs hold both: that under a conductor the integrator
      finishes its wave and reports it, and the conductor closes the windows (`content/skill-integrator.md:92`,
      `content/skill-conductor.md:16-19`), and that every brief for qa-engineer asks for the list of red tests
      (`content/coord-02-host-dispatch.md:11`). The other eleven concern sessions that the human opens: the language
      of replies, how questions are put, how a ticket is cut, what research may cost.
    - Of the 33, one holds a rule for a lane that no SOP, guide or skill of this repository states (found by the
      reviewer of this record): `package-lock.json` is written only with npm 10, because a newer npm adds fields that
      the npm of the release workflow drops, and the real release then stops with `LOCKFILE_DRIFT`. The release guide
      explains the code, not the rule (`.claude/skills/agc-release-engineer/references/release-cd.md:98`); the machine
      of the trials has npm 12 (`npm --version`). It matters to a lane that changes dependencies, which E722 does not.
    - Two more were looked up and are covered: to run the citation check after lines move (every ticket that moves
      lines spells the command, as S15 of E722 does), and the order of closing a wave's windows
      (`content/skill-integrator.md:197`). The 33 were not all checked one by one.
    - So a window without the memory loses at least one working rule that only the memory holds, and it writes
      nothing into the memory that the human's own sessions read. As first written, this point said that no rule is
      lost; that was checked against the feedback notes only. Q18 rules on it for this repository.
- An interactive window with the four keys, and one without a key opened right after it (under `expect`, as in the
  trial of Q8): the first request is 40,297 tokens with the four, 53,884 without, and was 36,786 with the six. With the
  four the skill listing has 24 entries and 12,464 characters, of 42 and 20,417 (the entry lines alone): it keeps the 13 skills of the account
  (9,515 characters) and the two of the plugins (1,132). The tools that load on demand go from 285 names to 80. The
  window without a key had all 42 entries and 285 names, so the window before it had changed nothing for it.
- Of the 68 servers of the account's connectors, 65 are not signed in (`needs-auth` in the first event).
- The estimate for the wave of E718–E721 with four keys, made as for the six above: the windows save 13.6 thousand
  tokens a request, and a subagent about 16.3 thousand (the 20.5 thousand measured with the six, less the 15 skill
  entries, at 2.52 characters a token; not measured). That is 8.5 million tokens of cache-read, 1.70 USD, and about 2.2 USD
  of cache writes: about 3.9 USD of 52.16 USD (7.5%), against about 4.9 USD with the six. With the three keys that Q18
  has this repository set, the memory stays, 2.8 thousand tokens a request (the print-mode figure of the trial of Q8):
  6.9 million tokens of cache-read, 1.39 USD, and about 1.8 USD of cache writes, about 3.2 USD (6%).
- So the parser takes four keys, and it leaves out and names the two sync keys like any other key.

### Earlier rulings this run touches

- Feature specs keep being produced (`docs/discussions/2026-12-09-stop-producing-artifacts.md` R99;
  `docs/discussions/2026-12-14-abandon-e553-e555.md` R1): A2.
- Every prompt and `tw_switch_role` send the whole constitution
  (`docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` Q1, Q2): A3.
- The server's introduction holds no rules, and the SessionStart hook stays optional
  (`docs/discussions/2026-12-24-agc-introduces-itself.md:39-42`): B3, B9.
- The budget test counts characters, each upper cap the measured size (run 1, Q13 and Q15): A3, A4, A6.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-26 | A2: does a ticket with a ticket file keep the pm step and the feature spec that pm writes? | Yes. A2 is not taken: R99 of `docs/discussions/2026-12-09-stop-producing-artifacts.md` and R1 of `docs/discussions/2026-12-14-abandon-e553-e555.md` stand. pm's model changes instead: from the next fan-out manifest on its dispatch pin is `sonnet`, the model its SOP recommends (`content/skill-pm.md:2`); this ruling changes no other pin. Whether the pm step is dropped is left to a later discussion, recorded as issue #509. | — |
| Q2 | 2026-12-26 | A3: do every prompt and `tw_switch_role` keep sending the whole constitution of their mode, with no composition by role? | Yes. Q1 and Q2 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` stand and A3 is not taken. `tw_switch_role` is the only channel that brings the rules to a subagent, in any repository that uses agc; a composition by role would keep the channel, save 0.8 to 1.9% of a lane's cache-read tokens, and need a judgement, for each role and at each change of a rule, of what the role never uses. The sizes of A3 are not surveyed after the merge. | — |
| Q3 | 2026-12-26 | B6 and issue #504: does #504 stay out of this run? | Yes. The two change no common file unless B6 writes into `docs/dependency-advisories.md`; #504 has three checks of its own to make first, and it stays an open issue. | — |
| Q4 | 2026-12-26 | A8: do `docs/backlog.md`, `CHANGELOG.md` and the root `tasks.md` stay as they are? | Yes. A8 is not taken: four programs need the finished rows in the one backlog file, nobody reads the files whole, and what the long rows cost could not be measured. | — |
| Q5 | 2026-12-26 | A5: is each field description of `tw_update_state` cut to what a caller needs to fill the field? | Yes. A description keeps who writes the field, its shape and limits, and which code rejects a wrong value. What the server does with the value, the differences between modes and the history move to `docs/architecture.md`. The tool is not split; names, types and validation do not change. The aim is about 9,500 characters for the schema, from 16,717; the exact text is written as a patch after the merge, and the ticket's cap is the size measured on that patch. | — |
| Q6 | 2026-12-26 | A7: does `## Layout` of this repository's `CLAUDE.md` become a short list? | Yes. It keeps one line for each directory and the lines that say where a tool and a gate are added; the file-by-file text moves to `docs/architecture.md`. The other sections stay. The aim is about 13,000 bytes for the file, from 19,560; the exact text is written as a patch after the merge. | — |
| Q7 | 2026-12-26 | B6: do the audit rule of the constitution and the CI workflow stay as they are? | Yes. B6 is not taken: the audits of the roles cost about 0.6% of a lane's cache-read tokens, a plain `npm audit` in CI cannot read the recorded dispositions, and the release script already checks them. | — |
| Q8 | 2026-12-26 | New item A12: does what the host adds to every context of a lane become an item of this run? | Yes, in two steps. (1) The memory index is cut at once; it lies outside this repository and needs no ticket. Done on 2026-12-26: 8,518 to 3,859 bytes, each old line moved into its own memory file. (2) After the wave of E718–E721 has merged, the start options are tried. The aim is a lane window that loads only agc's connector and this repository's skills and still starts and runs its roles. The details are asked with the result of the trial; nothing of the launcher changes before that. | — |
| Q9 | 2026-12-26 | B3: does the watermark line of the adapter block apply only once the session has a role? | Yes. The three templates and this repository's three copies say that the watermark is written once the session has an agc role, and that a session without a role writes none. The exact sentence is approved with the ticket. The change needs no version of its own: an adopter gets the line with the next `agc init`. | — |
| Q10 | 2026-12-26 | B8: do the step numbers of the sr-engineer and qa-engineer SOPs stay as they are? | Yes. B8 is not taken: the gaps are removed steps that tests of done tickets pin, nothing cites a missing number, and new numbers would break the references that exist. | — |
| Q11 | 2026-12-26 | B9: does the SessionStart hook print the model hint in the sentence of the other two readers? | Yes: `Recommended model for this role: <name>.`, with no tier label, and the hook's fallback parser accepts the four names of `MODEL_TIERS`. | — |
| Q12 | 2026-12-26 | The launch options of this repository: which values, and how do they reach `main`? (Not a question of this role: the human asked this session to set the key.) | `lane`: model `sonnet`, effort `high`. `integrator`: `opus`, `high`. `conductor`: `sonnet`, `high`. These are the values that run 1's session advised, shown to the human again on 2026-12-26. The change to `.current/.config.json` is a commit of its own in this run's pull request and has its own row in the approval table, because the SOP of spec-workshop has this role write no `.current/` file. The first conductor window, which the human opens, needs `--model` and `--effort` typed. | — |
| Q13 | 2026-12-26 | A4: are the SOPs of the coordinator and the integrator left as they are, not read by stage? | Yes. A4 is not taken: reading by stage could save at most 0.85 USD of the 52.16 USD of the measured wave (1.6%), 55 test files read the integrator's SOP and 24 the coordinator's fragment, and a part that an agent does not read is a rule that is not there. The rule of run 1's Q12, to read the SOP again after a compaction, stands as E719 shipped it. | — |
| Q14 | 2026-12-26 | A6: is the clean-up of repeated statements and migration text not taken? | Yes. A6 is not taken: most repeats are a limit used by name where a rule needs it, the migration words are a few hundred characters in 13 sentences, and each of these files is read by tests that match its text and goes to every adopter. | — |
| Q15 | 2026-12-26 | A12: does each kind of window in `launchOptions` get an optional `settings` object, and which keys does it take? | Yes, with four keys, each `true` or `false`: `disableClaudeAiConnectors`, `enableArtifact`, `autoMemoryEnabled` and `disableBundledSkills`. agc adds the ones a workspace names to the settings it hands the window, beside its own `permissions`. Every other key, `permissions`, `syncClaudeAiSkills` and `syncClaudeAiPlugins` among them, and every value that is not `true` or `false` is left out and named on standard error. agc itself sets none. This repository sets the four for its three kinds of window, in the config commit of Q12. The question was put three times that day: with any key taken; with six keys, after *A settings value that Claude Code cannot use*; with four, after *The two keys that change more than their window*. The human asked for an explanation twice and agreed to the third form. | — |
| Q16 | 2026-12-26 | The cut: does everything this run takes go into one ticket, in one lane and one wave? | Yes: E722 holds A5, A7, B3 and B9, and the `settings` field of Q15 if that question is answered yes. Two tickets could not run side by side, because A5, A7 and B3 share `CLAUDE.md` and `docs/architecture.md` and both A7 and the launcher change move lines that `docs/agent-map.md` cites; a second ticket would be a second chain in the same lane or a second wave. | — |
| Q17 | 2026-12-26 | B3: the reason in the row of Q9 holds for `CLAUDE.md` only; does Q9 stand? | Yes. Q9 stands as ruled, and its reason is corrected: `agc init` brings the line to `CLAUDE.md`; an `AGENTS.md` or `.antigravityrules` that exists gets it by the step that every upgrade already asks for (`docs/install.md:483`). Nothing is added to the ticket. | the reason of Q9 |
| Q18 | 2026-12-26 | A12: one working rule for a lane is only in the memory; does this repository leave the memory on for now? | Yes. This repository sets three keys for its three kinds of window: `disableClaudeAiConnectors`, `enableArtifact` and `disableBundledSkills`. `autoMemoryEnabled` is not set. Issue #511 holds the work of moving the rules that only the memory holds into the repository; after it the fourth key can be set. The ticket does not change: agc takes the four keys. | of Q15, that this repository sets the four |

**How Q1 reaches a manifest.** The integrator writes the dispatch pins and starts from the latest manifest
(`content/skill-integrator.md`, the step *Write the manifest*), which pins pm to `opus` (`specs/fanout-e718-e721.md`,
*Dispatch pins*). So the wave table of this record carries the line that the next manifest pins `pm=sonnet`. The
running wave keeps its approved manifest. Issue #509 names what to measure from then on: how many cuts the pre-review
closes at the first try, how many scenarios pm adds, and pm's share of a lane's tokens.

**What Q1 was decided on.** The recommendation to keep pm rested mostly on the cost of the change: the three
mechanisms that read the spec, the 41 allowed paths of E553 and the two rulings. pm's own worth is one thing, the read
of the code as it is when the lane starts, and the evidence for it is thin: of eleven cuts, the eight with an approved
patch gained no scenario and cost 12.9 USD, and two of the three without a patch gained one each. The human asked for
that distinction before ruling, and asked for the issue.

## Not taken

- A2, the chain without pm for a ticket that has a ticket file (Q1): pm stays and its model changes; issue #509 holds
  the later discussion.
- A3, the constitution composed by role (Q2).
- A8, moving the finished part of the three big files elsewhere (Q4).
- Issue #504 is not folded into B6 (Q3).
- B6, an audit step in CI and a narrower audit rule in the constitution (Q7).
- B8, new step numbers for the two SOPs (Q10).
- A4, the SOPs of the coordinator and the integrator read by stage (Q13).
- A6, a clean-up of repeated statements and migration text (Q14).
- Of A12, the keys `syncClaudeAiSkills` and `syncClaudeAiPlugins` (Q15).

**A correction that rides with this run's commit.** The first line of the map's *Rulings index* still says that the
plan to stop producing specs is paused; R1 of 2026-12-14 abandoned it. The line is corrected in the commit of this run
(announced to the human on 2026-12-26, who did not object). The second line says the same of `tasks.md` and `tw_sync`,
and the same R1 replaces it (`docs/discussions/2026-12-14-abandon-e553-e555.md:9`); it is corrected with the first, and
the index gets a line for R1.

## Open questions

None: Q1 to Q18 are answered. Q15 was asked three times on 2026-12-26; its row in *Rulings* says how it changed. Q17
and Q18 were asked after the review of the ticket, which found the facts they correct.

Told to the human while the questions were asked, and listed again with the request for approval, which covers them:

- A5 comes to 13,431 characters, not the 9,500 that Q5 named as its aim (*A5* above says why).
- B9: the fallback parser that Q11 widens cannot run (*B9* above). The patch widens it as ruled; deleting it instead is
  the human's to ask for.
- The sentences of B3 and the block of A7 as tried.
- The trials of Q15 made Claude Code fetch the two plugins of the account again several times and left about ten
  folders in its own trash under `~/.claude/skills/`; nothing was lost (*The two keys that change more than their
  window*). An interactive trial window with an unusable settings value started Claude Code's own dialogue for fixing
  settings; it ran three commands that only read.
- With `autoMemoryEnabled: false` a window that agc opens no longer reads the notes of the human's Claude Code memory
  for this repository (*The two keys that change more than their window*, its point on the memory). Said to the human
  on 2026-12-26, since the explanation of Q15 had named the memory only by its size: first that no rule is lost, then,
  after the review, that one rule on the lockfile is only in the memory (Q18).

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E722 | the field descriptions of `tw_update_state` say what a caller needs to fill a field; `## Layout` of `CLAUDE.md` lists directories; the watermark line of the adapter block starts with a role; the SessionStart hook names the model as the role prompts do; a kind of window can start without four things of Claude Code that it does not use | Q5, Q6, Q9, Q11, Q15, Q16 |

Q1 reaches the wave through the dispatch pins under *Waves*. The first step of Q8 is done and its second is Q15. Q12 is
the config commit of the approval table, with the three keys of Q18; issue #511 holds what Q18 leaves for later. Q17
corrects the reason of Q9. Q2, Q3, Q4, Q7, Q10, Q13 and Q14 take nothing in.

## Ready patches

The change of E722 was made in a clone of `1130a1d3` and tried before the cut (*The changes as tried* above). The
patches are in `docs/discussions/2026-12-26-review-followups-run-2/`:

| ticket | outside `test/` | under `test/` | left out, made by a command |
|---|---|---|---|
| E722 | `E722.diff` (13 files) | `E722-tests.diff` (one test file changed, two new) | `dist/`: `npm run build` writes it |

- Apply one from the repository root: `patch --no-backup-if-mismatch -p1 < <file>`. Without the option, macOS leaves a
  copy named `<file>.orig` when a line has moved. `patch` is an editor's tool, not a git operation; it leaves the change
  uncommitted.
- No role applies both files: qa-engineer applies `E722-tests.diff` and does not read the other, and sr-engineer applies
  `E722.diff` and does not change qa-engineer's tests.
- With only `E722-tests.diff` applied, nine tests fail: the eight new ones of S1, S3, S6, S7, S9, S11, S12 and S13, and
  the test of `test/e617-hook-install-root.test.mjs` that holds the adapter lines (S16). The new tests of S2 and S10 pass
  before and after.
- sr-engineer deletes the folder in the last build commit (S17). The patches stay in the history, in the commit that
  added this record.

Checked before the approval, on scratch clones: the two patches give the tree they were made from, `dist/` included
after the build; the full suite passes on that tree (5,434 tests); and both apply, with no offset, on a commit that
already holds the lines this run adds to the map's *Rulings index*.

The commit of this run was rehearsed on a fresh clone with the steps of `.github/workflows/ci.yml`. With the record,
the ticket, the patches, the backlog row and the map lines alone: the build, the suite (5,424 tests pass), the check
of the scenario tests, `check:agent-map`, `check:no-comments`, `check:bookkeeping`, `check:md-tables` and
`check:tickets` pass. With both patches applied and built on top: the suite passes (5,434 tests), `npm run agent-map`
changes nothing, the same checks and `agc check` pass, and `npm audit --audit-level=high` exits 0. Run twice: on the
patches as first made, and again after the review changed the text of the config guide, then also with the command
scenarios of the ticket (S4, S5, S8, S14 and S15 exit 0 on the built tree, S15 and S17 after the folder is removed).

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E722 | — |

Dispatch pins of the manifest of this wave (Q1): `pm=sonnet`; `architect=opus`, `qa-engineer=opus`,
`sr-engineer=opus` and `code-reviewer=opus`, as in `specs/fanout-e718-e721.md`.

One ticket in one lane (Q16). The lane owns `docs/agent-map.md`, because the change moves lines that the map cites.

## Review

2026-12-26, ticket-reviewer as a subagent, in the full steps, 3 rounds, 8 challenges (2 blocking, 6 advice), all closed.
Round 3 replied `close`. Each was checked again by spec-workshop before the change.

- Blocking, closed by a change: the config guide and the ticket said that Claude Code says nothing when it drops a
  settings object. That holds for a run with `-p`; a window started on Claude Code's own request to fix the settings.
  The guide, the Context and the command of S14 now say so.
- Blocking, closed by a change and by the human (Q17): the ticket, the point on B3 and the reason of Q9 said that `agc
  init` brings the new watermark line to an adopter. It never rewrites an `AGENTS.md` or `.antigravityrules` that
  exists. The ticket and B3 are corrected, and Q17 keeps Q9 with the corrected reason.
- Advice, closed by changes: a window after one with a sync key can start without the account's plugins, not always
  (the guide, the ticket and the record name each run now); the three runs with a dropped object also started without
  the account's skills and plugins; the listings of the folder watch were not kept (recovered from what the session
  printed, and run again for the four keys); S2 counted 13 fields where 14 descriptions name a code (its Given now
  says which 13); the estimate for four keys did not fit the three that this repository sets (a figure for three is
  added).
- Advice, closed by a change and by the human (Q18): the record said that a window without the memory loses no rule.
  The reviewer found one that only the memory holds, the lockfile written with npm 10. The point is rewritten, and
  Q18 leaves the memory on here until issue #511 is done.
- The reviewer ran the tests of the three changed test files and the command scenarios on a clone of its own, and read
  the full-suite runs of this record's rehearsal. It started no Claude Code session, so it took the trial runs from
  their kept outputs and the *transcripts* figures as this record states them; it did not count again the figures of
  the lanes E710 to E717, the calls of `npm audit` or the character sums of A4.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-26 | human | The ticket file E722, the wave table (wave 1: E722, no dependency) with the dispatch pins under it, the rulings Q1–Q18, and the points listed under *Open questions* as told to the human. The request for approval said which rulings were taken as recommended (Q2 to Q11 and Q13 to Q18), that Q1 carries the human's own addition (issue #509), that Q12 was the human's request and that Q15 was agreed in its third form, and asked the human to confirm the rulings as their own; the human answered with the approval. | this spec-workshop session ("核准") |
| 2026-12-26 | human | The config commit of Q12 and Q18: `launchOptions` in `.current/.config.json`, with lane `sonnet` and `high`, integrator `opus` and `high`, conductor `sonnet` and `high`, and for each kind the settings `disableClaudeAiConnectors`, `enableArtifact` and `disableBundledSkills`. It is the one exception in this run to the rule that spec-workshop writes no `.current/` file, and a commit of its own. The settings count once E722 is merged; the code before it takes the model and the effort and ignores the rest. | this spec-workshop session (asked for with "順便請你幫我設定 launchOptions"; approved with "核准") |
