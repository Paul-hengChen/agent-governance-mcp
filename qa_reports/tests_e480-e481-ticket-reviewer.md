# Tests — e480-e481-ticket-reviewer (ticket E481)

Author: qa-engineer, 2026-11-30. Ticket `docs/tickets/E481.md`, spec `specs/e480-e481-ticket-reviewer.md`.
Test-file placement: the dispatch brief's `Test-file placement` line (create `test/e481-ticket-reviewer.test.mjs`,
pre-authorized); re-pins in the existing reader tests the spec names.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e481-ticket-reviewer.test.mjs | S1: ticket-reviewer is the fifteenth and last prompt, every earlier prompt keeps its order, and its message holds the constitution and the ticket-reviewer SOP |
| S2 | test/e481-ticket-reviewer.test.mjs | S2: tw_switch_role("ticket-reviewer") returns the ticket-reviewer SOP with recommended model opus, every earlier role is still accepted, and the role stays outside the routing chain |
| S3 | test/e481-ticket-reviewer.test.mjs | S3: templates/claude-code-agents/ticket-reviewer.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role("ticket-reviewer") |
| S4 | test/e481-ticket-reviewer.test.mjs | S4: the served ticket-reviewer SOP reads only sources, asks why each ticket is cut so, checks six things, writes nothing, never approves, and asks for a fresh session |
| S5 | test/e481-ticket-reviewer.test.mjs | S5: the served SOP blocks only on lane-stopping challenges, closes each by fix, re-run evidence or the human's ruling, caps rounds at two, and replies close only when none is open |
| S6 | test/e481-ticket-reviewer.test.mjs | S6: served spec-workshop step 5 dispatches the ticket reviewer before approval (full and short form), with the no-subagent fallback, fix and ruling handling, the close rule and the review record line |
| S7 | test/e481-ticket-reviewer.test.mjs | S7: CLAUDE.md, README.md, docs/architecture.md, docs/install.md and CONTRIBUTING.md count 15 prompts, 13 templates and 15 single-file role SOPs, and list ticket-reviewer |

S7's last bullet ("every count, line-position and served-text test passes") is the full-suite command
`node scripts/test-lock.mjs -- npm test`, run by sr-engineer (T-E481-10) and the judge.

What each test reads (served behaviour):
- S1: `PROMPT_REGISTRY` from `dist/tools/registry.js`, then one stdio server session (`prompts/list` and
  `prompts/get ticket-reviewer`); plus the shape of `prompts/ticket-reviewer.ts` (tr.prompt.ts, as e466 S1 checks
  `prompts/conductor.ts`).
- S2: `tw_switch_role` through its `TOOL_REGISTRY` entry (`run`), for `ticket-reviewer` and each of the ten
  earlier roles; the JSON Schema enum (earlier ten in order, `ticket-reviewer` last); `tools/transitions.ts`, the
  `tw_update_state` `next_role` enum and `dispatch_pins` keys exclude it.
- S3: the template file, byte-equal to the spec Copy (9 lines), plus the named checks.
- S4 / S5: the SOP file byte-equal to the spec Copy; then each scenario sentence in both the `tw_switch_role` SOP
  and the composed `ticket-reviewer` prompt (install root stood in, E469 convention); the six checks are exactly
  the numbered lines of `## Checks`; three close ways exactly; whole-SOP served-text scan (repo-only paths per
  e423 AC11, bare ticket id, URL, `Task` alias per e410, backtick-quoted gate code).
- S6: composed `spec-workshop` prompt: anchor + four sentences + Figma sentence as one run in step 5, accept-all
  sentence still last, each sentence served once and scanned, short form byte-identical to E480's, six steps.
- S7: doc lines found by content (regexes), every count compared with `PROMPT_REGISTRY.length` (15), the
  template files on disk (13) and the `content/skill-*.md` files (15); prompt lists include `ticket-reviewer`;
  docs/install.md has one bullet per registered prompt; CLAUDE.md stays 250 lines and carries the Q19 separate
  sentence.

## Re-pins (each with a one-line history comment naming E481)

| file | test | change |
|---|---|---|
| test/e178a-integrator-role.test.mjs | AC3 | 15 entries; `[13]` conductor; `.at(-1)` ticket-reviewer |
| test/e178a-integrator-role.test.mjs | AC5 | `15 registered role prompts` / `Fifteen prompts are registered`; `the other thirteen`; `` `ticket-reviewer` `` listed; stale regex adds 14 / Fourteen |
| test/e178a-integrator-role.test.mjs | AC17 | **not in the spec's list**: AC17 reads `test/skill-frontmatter.test.mjs` source and pins `files.length, 14`; re-pinned to 15 together with skill-frontmatter (same file, in allowed paths). The PM probe missed it because the probe did not re-pin skill-frontmatter. |
| test/e423-spec-workshop.test.mjs | AC1 | 15 entries; `[14]` ticket-reviewer |
| test/e466-prompt.test.mjs | S1 | fifteen prompts (registry and `prompts/list`); `.at(-1)` ticket-reviewer; still rejects `conductor` |
| test/e392-subagent-templates.test.mjs | AC4 | 11-value enum including ticket-reviewer |
| test/e453-served-text-v5.test.mjs | AC27 | `BASE_TOOL_SHAPE` `tw_switch_role` enum adds `"ticket-reviewer"` last |
| test/e434-reviewer-visual.test.mjs | AC1 | 13 templates |
| test/skill-frontmatter.test.mjs | skill-file count | 15 |
| test/subagent-templates.test.mjs | AC1 et al. | `EXPECTED_ROLES` + `ROLE_TO_SKILL` add ticket-reviewer |
| test/e478-switch-role-install.test.mjs | S1 (optional) | `ROLES` adds `"ticket-reviewer": "skill-ticket-reviewer.md"` |
| test/context-budget.test.mjs | AC21 | cap 1946 → 2122 (green now; holds the built SOP at zero headroom) |
| test/e428-tracker-mirror.test.mjs | AC1, AC12 via `baseOf(SW_FILE)` | sha `918c33cb…` → `c56929550497864bd43d2ba789585e0307dab06405a29bce4ec0b19d2114d2d8` |
| test/e462-stale-comments-wording.test.mjs | AC6 | `FROZEN_SW_SOP` step 5 line holds the four S6 sentences |

Measured values (Copy applied temporarily, then restored byte for byte; restored SOP sha256
`20a5c10c37e73f8ba909df5cd05f5f463ed17f77f0076ce7ba92434029568a33` = HEAD; temp files deleted, docs restored from
scratch copies): spec-workshop stripped body 2122 ~tok; e428 base sha `c5692955…d2d8`. Both match the PM probe.
With the SOP, template, step 5 sentences and the doc-edit table applied, S3, S4 (composed path), S5 (composed
path), S6 and S7 (registry count forced to 15) passed, and the re-pinned context-budget, e428, e462, e178a AC5 /
AC17, subagent-templates, e434, skill-frontmatter, e443b, e436, e410, e445, e480, e269, e292 were green. The
S1/S2 and `tw_switch_role` halves of S4/S5 need the registry/role build and could not be probed without editing
source.

## Open Interface Details

- Test file name: `test/e481-ticket-reviewer.test.mjs` (spec: qa-engineer names it).
- S1 also checks the `prompts/ticket-reviewer.ts` header and `buildTicketReviewerPrompt` signature from the
  spec's tr.prompt.ts row (same precedent as e466 S1).
- S2 "still accepted" is checked through the tool entry for all ten earlier roles, and the JSON Schema enum is
  pinned as the ten earlier roles in order plus `ticket-reviewer` last (tr.enum: appended after `coordinator`).
  The zod enum is observed through `run()`: accepts ticket-reviewer, rejects an unknown role.
- S2 "not a routing-chain role" (ticket Context) is checked as: `tools/transitions.ts` does not name it, and it
  is absent from `tw_update_state` `next_role` enum and `dispatch_pins` keys (spec: no change to those).
- S3 and S4 compare the template and SOP files byte for byte with the spec Copy (the spec says the Copy blocks
  are the files byte for byte), then the scenario properties on served text.
- S6's short-form clause is covered by the dispatch sentence naming "the full steps and the short form alike"
  (placement contract; integrator accepted); the short form itself is asserted byte-identical.
- S7 accepts a count either as a digit or as its English word where the line uses a word (CLAUDE.md
  `Fifteen prompts are registered`, README `fifteen single-file roles`).

## Red Reasons

- test/e481-ticket-reviewer.test.mjs S1: PROMPT_REGISTRY has 14 entries; no ticket-reviewer prompt or prompts/ticket-reviewer.ts.
- test/e481-ticket-reviewer.test.mjs S2: tw_switch_role rejects "ticket-reviewer" (not in the zod enum).
- test/e481-ticket-reviewer.test.mjs S3: templates/claude-code-agents/ticket-reviewer.md does not exist.
- test/e481-ticket-reviewer.test.mjs S4: content/skill-ticket-reviewer.md does not exist.
- test/e481-ticket-reviewer.test.mjs S5: tw_switch_role rejects "ticket-reviewer"; SOP not written.
- test/e481-ticket-reviewer.test.mjs S6: step 5 lacks the four sentences.
- test/e481-ticket-reviewer.test.mjs S7: registry has 14 prompts; docs say 14 / 12 / 14 (and 13 / 11 in CONTRIBUTING.md).
- test/e178a-integrator-role.test.mjs AC3: 14 entries, tail is conductor.
- test/e178a-integrator-role.test.mjs AC5: CLAUDE.md says 14 / Fourteen / the other twelve, no ticket-reviewer.
- test/e392-subagent-templates.test.mjs AC4: enum has 10 values.
- test/e423-spec-workshop.test.mjs AC1: 14 entries.
- test/e428-tracker-mirror.test.mjs AC1, AC12: SOP base still hashes to 918c33cb… (no step 5 sentences).
- test/e434-reviewer-visual.test.mjs AC1: 12 templates on disk.
- test/e453-served-text-v5.test.mjs AC27: tw_switch_role enum lacks ticket-reviewer.
- test/e462-stale-comments-wording.test.mjs AC6: SOP step 5 lacks the four sentences FROZEN_SW_SOP now holds.
- test/e466-prompt.test.mjs S1: 14 prompts, conductor last.
- test/e478-switch-role-install.test.mjs S1: switchRole("ticket-reviewer") not accepted / no SOP.
- test/skill-frontmatter.test.mjs (skill-file count): 14 skill files.
- test/subagent-templates.test.mjs (9 tests, see manifest): ticket-reviewer template and SOP missing.

Manifest: `qa_reports/expected-red_e480-e481-ticket-reviewer.txt` (28 entries). No compile/type errors: the
suite is plain `.mjs`. CI runnability: headless, no human interaction (stdio server spawned and killed in-test).

## Full suite

Run after commit `00dbcfc0`, clean tree, no untracked files: `node scripts/test-lock.mjs -- npm test` → exit 1;
`# tests 5093`, `# pass 5062`, `# fail 28`, `# skipped 3`. The 28 failing test names equal the 28 manifest entries
exactly (sorted diff empty); no other test went red. `test/e480-*.test.mjs` untouched and green.
