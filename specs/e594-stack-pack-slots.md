# e594-stack-pack-slots

## Problem Statement
The sr-engineer, qa-engineer and code-reviewer SOPs hard-code one toolchain (TypeScript type/lint commands, web
injection examples, CSS-literal geometry reads, a Playwright / kitchen-sink render check, `npm test`-style runners,
coverage and headless suite runs). An agent on a project with another toolchain, such as a SwiftUI client, gets no
guidance and guesses. This ticket turns the toolchain-specific method text into ten named slots that a per-stack
pack fills at compose time, with today's text as the `default` pack so nothing changes when no stack is chosen.

## User Stories
- As an adopter with a non-web stack, I want `defaultStack` in `.current/.config.json` to swap the toolchain method in the three build/judge SOPs, so that agents follow my stack's commands instead of guessing.
- As an adopter, I want a `.current/stack-<name>.md` pack to replace or add a pack without forking whole SOP files, so that only the method text differs while the rules stay shared.
- As an agc maintainer, I want the served SOPs byte-for-byte unchanged when no stack is chosen, so that existing adopters see no difference.

## Acceptance Criteria
Ticket: docs/tickets/E594.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10 (and any appended under the ticket's `## Added during build`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| stack.warning | `Warning: stack <name> has no pack (built-in or in .current/); the stack-specific steps below use stack-neutral text.` where `<name>` is the configured value written as a JSON string literal (`JSON.stringify`) | authored-here — ticket change 5 / R13 require one warning line naming the stack; JSON quoting keeps any value (S7's `a/../../x`) on one line |
| stack.neutral.geometry-read | `      - **Read method:** read the root container's declared width, height, outer margins and stage type from the implementation's source and compare those numbers with the `` `## Layout / Canvas` `` values.` (six leading spaces) | authored-here — R6 stack-neutral sentence; indentation matches the bullets it replaces |
| stack.neutral.render-self-check | `build the widget in an isolated view and render it (with the project's existing render harness` | authored-here — R6; the slot ends inside the parenthesis that the kept rule `— reuse it, don't add infra you won't keep)` closes |
| stack.neutral.build-check | `the project's type checker and linter.` | authored-here — R6 |
| stack.neutral.security-checks | `   - No injection vectors in the inputs this stack handles.` (three leading spaces) | authored-here — R6/R10; indentation matches the kept bullets |
| stack.neutral.test-runner | `the project's test command` | authored-here — R6 |
| stack.neutral.coverage | `when the project's coverage tool measures it` | authored-here — R6 |
| stack.neutral.suite-run | `with no human interaction` | authored-here — R6 |
| config.defaultStack | `defaultStack` (key name; `docs/config.md` row and section prose written by sr-engineer) | ticket change 4 / R12 |

`references` has no neutral sentence (R23): unfilled = empty.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The ticket field `stack:` and ticket-over-config precedence (E595); the Apple pack (E596); architect / release-engineer slots (E597); aws pack (E598).
- Text outside the ten slots, including the step-6 heading's "verify all three before handoff" count (a pack that adds `security-checks` bullets leaves that count as is; ticket change 1 keeps text outside slots unchanged) and the qa-engineer visual-check line naming a kitchen-sink route.
- Copying `.current/stack-*.md` into lanes at `agc feature start` (E595, R20).

## Dependencies / Prerequisites
None blocking. No `design/` file (mode = no-design; Visual Structural Assertions omitted). No external references
(Resource Audit: the ticket, the discussion record and the manifest cite only repository paths).

Architect hop: skipped. The ticket leaves the pack marker syntax to the builder; it is settled below under
*Interface Contracts* as an interface detail (no option offered to a human), so qa-engineer can write fixtures
against it and sr-engineer builds to it. The PM decisions are recorded in the ticket's
`## Decisions made during the work`.

## Interface Contracts
Decided at the cut; qa-engineer and sr-engineer follow them exactly.

1. **Slot token**: `{{STACK:<slot>}}`, slot names `[a-z0-9-]+`. Placement in the SOP source (each token replaces
   exactly the default text below, so expanding with the `default` pack restores today's bytes):

   | role | slot | where the token stands | `default` value |
   |---|---|---|---|
   | sr-engineer | `geometry-read` | alone on its own line at column 0, replacing both `Read method` bullet lines (today `:19-20`) | the two bullet lines verbatim, with their six-space indent, joined by one newline |
   | sr-engineer | `render-self-check` | inline in the Scoped Render Self-Check sentence, after `you MUST see your own output before handoff: ` and before ` — reuse it, don't add infra you won't keep)` | ``build the widget in the isolation harness (`/dev/kitchen-sink` or a story route), render it (existing playwright/headless harness`` |
   | sr-engineer | `references` | end of step 4's line (today `:30`), directly after `goes out by step 4c.` | empty |
   | sr-engineer | `build-check` | inline: `5. Run type/lint: {{STACK:build-check}} ZERO errors required.` | ``` `npx tsc --noEmit` / `mypy .` / `cargo check`.``` |
   | sr-engineer | `security-checks` | alone on its own line at column 0, replacing the injection bullet line (today `:38`) | `   - No obvious injection vectors (SQL, command, XSS, path traversal).` |
   | qa-engineer | `references` | end of step 3's line (today `:33`), directly after `they are decided, not open.` | empty |
   | qa-engineer | `test-runner` | inline: `   - **CI Runnability**: {{STACK:test-runner}} runs headlessly with zero human interaction. …` | ``` `npm test` / `pytest` / `cargo test` ``` |
   | code-reviewer | `references` | end of step 3's line (today `:71`), directly after `stand in as the scenarios.` | empty |
   | code-reviewer | `coverage` | inline: `Coverage: ≥ 80% line coverage on new/modified files {{STACK:coverage}}; say so when it cannot.` | `when tooling measures it` |
   | code-reviewer | `suite-run` | inline: `6. **Run the full suite** {{STACK:suite-run}}, to completion within this turn; …` | `headlessly` |

2. **Pack file**: Markdown. A line `## <role>` (`sr-engineer`, `qa-engineer`, `code-reviewer`) opens a role
   section, ending at the next `## ` line. Inside it a line `### <slot>` opens a slot; its value is every line up
   to the next line starting with `### ` or `## ` (or end of file), with leading and trailing blank lines
   removed and the remaining lines kept verbatim (indentation included), joined by `\n`. A `### <slot>` heading
   with nothing under it fills the slot with the empty string. A slot whose heading is absent is unfilled. The
   first heading of a duplicated slot wins; headings for unknown slots are ignored; text before the first
   `## <role>` line is free prose. Packs must not write gate codes in backticks (`test/e434-reviewer-visual.test.mjs:729`).
3. **Expansion**: one non-recursive pass over the composed skill text, after partial expansion and before
   frontmatter parsing, in both `buildPromptForRole` (`prompts/build.ts`) and `switchRole` (`tools/role.ts`).
   Filled slot → its value verbatim, except a non-empty `references` value is inserted with one leading space
   added by the composer. Unfilled slot → the neutral sentence (Copy table), except `references` → empty. A token
   naming no known slot → `[ERROR: unknown stack slot '<slot>']` (mirrors the partial expander). Text without any
   `{{STACK:` token is returned unchanged and no config or pack is read for it.
4. **Stack resolution**: `defaultStack` from `loadConfig` (kept only when it is a string), else `default`. A name
   not matching `^[a-z0-9][a-z0-9-]*$` is not found and no file is read for it. Otherwise the pack is
   `.current/stack-<name>.md` when it exists, else `content/stack-<name>.md` (the same loader as skill
   overrides); neither exists → not found.
5. **Not found**: every slot is unfilled (neutral sentences, empty `references`) and the role SOP part starts with
   the `stack.warning` line followed by `\n` — in `buildPromptForRole` the first line after the constitution's
   `---` separator, in `switchRole` the first line of the `sop` field. The warning is added only when the SOP
   text contained at least one slot token (a whole-file skill override without tokens takes no pack and gets no
   warning).
6. **Module**: `prompts/stack-manifest.ts` holds the slot registry per role, the neutral sentences, the pack
   parser, the name check, the expander and the warning text; it stays fs-free (loaders injected, like
   `prompts/partials-manifest.ts`). `tools/config.ts` adds `defaultStack?: string` to `WorkspaceConfig`.

## Tasks
| task | role | what | files (≤ 5) | scenarios |
|---|---|---|---|---|
| T-E594-01 | qa-engineer | Freeze today's served SOP text for the three roles (both paths, install root as `<agc install>`, no state block) as fixtures, then write the S1 and S8 tests | `test/e594-stack-pack.test.mjs`, `test/fixtures/e594/*` (3 fixture files) | S1, S8 |
| T-E594-02 | qa-engineer | Pack fixtures (all ten slots; all but `coverage`; all but `references`; a workspace `stack-default.md` with marker `build-check`; root `x.md`) and the S2–S7, S10 tests through both paths | `test/e594-stack-pack.test.mjs`, `test/fixtures/e594/*` | S2, S3, S4, S5, S6, S7, S10 |
| T-E594-03 | qa-engineer | Add the stack-expansion step to the tests that recompute served skill text | `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs` | S1 (re-baseline) |
| T-E594-04 | qa-engineer | Re-baseline the probe's other reds (e499 line-72 match, e118 and e557 code-reviewer byte caps) to exactly what the change produces; write `qa_reports/expected-red_e594-stack-pack-slots.txt` and `qa_reports/tests_e594-stack-pack-slots.md` | `test/e499-batch-rebaseline.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs`, `test/e557-short-review-report.test.mjs` | S1 (re-baseline) |
| T-E594-05 | sr-engineer | `prompts/stack-manifest.ts` (registry, neutral sentences, parser, name check, expander, warning) and `defaultStack` in `tools/config.ts` | `prompts/stack-manifest.ts`, `tools/config.ts` | S3, S4, S7, S10 |
| T-E594-06 | sr-engineer | Put the ten tokens into the three SOPs and write `content/stack-default.md` with today's text | `content/skill-sr-engineer.md`, `content/skill-qa-engineer.md`, `content/skill-code-reviewer.md`, `content/stack-default.md` | S1, S6 |
| T-E594-07 | sr-engineer | Wire expansion and the warning into both render paths; `npm run build` | `prompts/build.ts`, `tools/role.ts`, `dist/prompts/*`, `dist/tools/*` | S1, S2, S4, S5, S8 |
| T-E594-08 | sr-engineer | `docs/config.md` key row + `defaultStack` section (incl. whole-file override takes no pack), `CLAUDE.md` layout lines, `scripts/measure-context-cost.mjs` expands with the default pack, `npm run agent-map` | `docs/config.md`, `CLAUDE.md`, `scripts/measure-context-cost.mjs`, `docs/agent-map.md` | S9 |

Chain: pm → qa-engineer (T-E594-01..04, writes the tests and the expected-red manifest first) → sr-engineer
(T-E594-05..08) → code-reviewer (judges, runs S9's command, writes PASS). Gate Summary: no option choice, no
needs-human-ruling item.

Release bookkeeping (version, CHANGELOG, `docs/backlog.md`) is release-engineer's / the integrator's, not cut here.

## Probe
Run 2026-12-15 on a throwaway prototype of the *Interface Contracts* (a detached scratch worktree of `8ea7111c`
outside the repo, removed afterwards; nothing committed): `node scripts/test-lock.mjs -- npm test`.
Baseline at `8ea7111c`: 5414 tests, 0 fail. Prototype: 5414 tests, 6 fail; S1 byte-equality of the three SOPs
(both paths, no config) held on the prototype. Expected-red tests, file by file (all in the lane's owned set;
none in the forbidden set; no re-baseline outside the ticket's allowed paths, so no `## Added during build`
scenario is needed):

| file | test | why red | task |
|---|---|---|---|
| `test/skill-manifest.test.mjs` | `t-e51-switchRole-uses-the-shared-pass: sop is byte-identical to applyTextTransforms(body, {fullDetail:false}) over the same composed input` | recomputes the SOP without the stack step | T-E594-03 |
| `test/e469-install-path.test.mjs` | `S1: every registered role prompt (chain and lite, design and non-design, fullDetail both ways) holds no <agc install>; every site names this checkout` | `rawComposed` has no stack step | T-E594-03 |
| `test/e478-switch-role-install.test.mjs` | `S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout` | `rawSop` has no stack step | T-E594-03 |
| `test/e499-batch-rebaseline.test.mjs` | `S5 — The code reviewer checks the three conditions: step 4 ends with cr.rebaseline and step 4a follows it directly` | compares code-reviewer line 72 whole; the Coverage sentence now holds `{{STACK:coverage}}` | T-E594-04 |
| `test/e118-reviewer-ac-completeness.test.mjs` | `AC7 - token discipline: file grows by at most 5115 bytes over BASE (9525 bytes)` | raw `content/skill-code-reviewer.md` grows (prototype: 14663 bytes vs cap 14640): the `references` and `suite-run` tokens are longer than the text they replace | T-E594-04 |
| `test/e557-short-review-report.test.mjs` | `S6: content/skill-code-reviewer.md is smaller than before this ticket, at or under its lowered byte cap` | same raw growth | T-E594-04 |

Plus every new test in `test/e594-*.test.mjs` (T-E594-01, T-E594-02), red until T-E594-05..07. Tests the ticket
surveyed that stayed green on the prototype: `test/context-budget.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`,
`test/e20-e21-crash-resilience.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs`, `test/e434-reviewer-visual.test.mjs`,
`test/e433-test-first-rules.test.mjs`, `test/e556-fields-schema.test.mjs`, `test/e380-qa-suite-result-sop.test.mjs`,
`test/e391-prompt-audit-stale-facts.test.mjs`, `test/phase-0-5-sop.test.mjs`; `npm run check:agent-map` exit 0 on
the prototype (sr-engineer still regenerates the map in T-E594-08, the `geometry-read` token shortens
`content/skill-sr-engineer.md` by one line). The byte caps that measure raw files (e118, e557) are re-baselined to the
measured size, the assertion kind unchanged.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E594 | Stack packs: ten `{{STACK:<slot>}}` slots in the sr-engineer, qa-engineer and code-reviewer SOPs, `content/stack-default.md` with today's text, workspace `.current/stack-<name>.md` packs, `defaultStack` config key, neutral sentences and the not-found warning, expanded in both render paths (tasks T-E594-01..08) | none | ~20 (plus `dist/`) | `prompts/build.ts`, `prompts/stack-manifest.ts`, `tools/role.ts`, `tools/config.ts`, `content/stack-default.md`, `content/skill-sr-engineer.md`, `content/skill-qa-engineer.md`, `content/skill-code-reviewer.md`, `docs/config.md`, `docs/agent-map.md`, `CLAUDE.md`, `scripts/measure-context-cost.mjs`, `dist/prompts/*`, `dist/tools/*`, `test/e594-*.test.mjs`, `test/fixtures/e594/*`, `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/e499-batch-rebaseline.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs`, `test/e557-short-review-report.test.mjs` | — |
