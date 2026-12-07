# e533-docs-config

## Problem Statement

`docs/config.md` is the reference for every `.current/.config.json` key, the `.current/` override files and the
environment variables. It still carries version history ("Changed in v3.44.0", "Since v3.1.0", "pre-v3.85.0",
"pre-E22", the `skill-qa-visual` rename note, "since 2026-07-15, backlog E19", "pre-v3.13"), four loader keys
(`taskPattern`, `taskPaths`, `driftBaselineIds`, `tokenBudgetPerFeature`) have no section of their own, the per-role
override list omits four shipped role files, and the environment-variable table omits `AGC_SERVER_ROOT`. Rulings R6
and R24–R27 of `docs/discussions/2026-12-07-install-pins-e521.md` say the living documents describe only the tool as it
is now. This spec cuts the rewrite into one task. No ruling is reopened.

## User Stories

- As a workspace owner, I want every config key the loader reads to have its own section, so that I can look any key
  up by name.
- As a workspace owner, I want the override list and the environment-variable table to be complete, so that I know
  every file and variable I can set.
- As a maintainer, I want the reference to describe only the current tool, so that it does not drift into version
  history.

## Acceptance Criteria

Ticket: docs/tickets/E533.md

Scenarios: S1, S2, S3. The ticket's `## Added during build` section is empty at cut time. S1 and S2 each carry a
one-shot command verification; S3 is `device-or-person` (the human reads `docs/config.md` on the pull request or the
pushed lane branch; batch rule: after code-reviewer PASS the lane stops `stopped — awaiting manual verification`, R18).

Scenario → task map:

| scenario | implementing task | verifying command (run by code-reviewer) |
|---|---|---|
| S1 | T-E533-01 | S1 verification line, verbatim from the ticket |
| S2 | T-E533-01 | S2 verification line, verbatim from the ticket |
| S3 | T-E533-01 | human reads `docs/config.md` in full (device-or-person) |

### What qa-engineer records (no test file)

Per R11 and R13 no test reads `docs/config.md`, so this ticket adds **no test file**. The verification is the two
one-shot commands. qa-engineer's hop:

1. Run the S1 and S2 verification commands verbatim on the base commit (before any change to `docs/config.md`) and
   record both in `qa_reports/expected-red_e533-docs-config.txt`: the exact command, its exit code (expected `1`) and
   the printed array. PM probe on base `d79f7275`:
   - S1 → exit 1, missing `taskPattern`, `taskPaths`, `driftBaselineIds`, `tokenBudgetPerFeature`.
   - S2 → exit 1, missing `skill-integrator.md`, `skill-conductor.md`, `skill-spec-workshop.md`,
     `skill-ticket-reviewer.md`, `AGC_SERVER_ROOT`, plus `version label` and `skill-qa-visual`.
2. State in the same file that the expected-red set is these two commands, not test names, and that both must exit
   `0` after T-E533-01. No entry in any `test/` file is added or changed.
3. Write no test, edit no file under `test/`, and do not edit `docs/config.md`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| config.key.headings | each loader key's heading starts with the key name in backticks: `taskPattern`, `taskPaths`, `driftBaselineIds`, `tokenBudgetPerFeature`, `host`, `cutApprovalAutoTier`, `staleDispatchNotifyFile`, `artifacts`, `knowledge`, `nodeModulesLinks`, `laneProtocolAddendum`, `sisterRepos`, `ticketDir`, `laneLaunchLimit`, `waveDoneAt`, `prHost`, `prAutoMerge` | docs/tickets/E533.md S1; `tools/config.ts:48-115` |
| config.anchor.headings | these five headings stay byte for byte (inbound anchors in `docs/arming.md:52,68,77` and `docs/install.md:135,184,200`, which this lane may not edit): `` `cutApprovalAutoTier` — cut-approval auto-tier threshold (opt-in)``, `` `staleDispatchNotifyFile` — stale-dispatch watch-file emit (opt-in)``, `` `artifacts` — git posture for governance runtime artifacts``, `` `knowledge` — keep knowledge files out of git too (optional)``, `` `prHost` — pull-request host (optional)`` | authored-here — keeps the existing inbound links working; the heading level may change, the text may not |
| config.* (all other text) | new English prose; exact wording is sr-engineer's, within R6, R24–R27 and the build constraints below; accepted by the human under S3 | authored-here — the rulings fix content, not words |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Build constraints (binding for sr-engineer; no architect hop)

Every factual claim is checked against the current code, not the ticket's line numbers (those are from `fd387d58`).
PM verified on `d79f7275`:

1. **Keys** (`tools/config.ts:47-116`, `WorkspaceConfig`): the 17 keys of S1. `taskPattern` and `taskPaths` lose
   their shared table and get one section each. `driftBaselineIds` (string array) and `tokenBudgetPerFeature`
   (number) get a section each; describe what reads them from the code (grep their consumers under `tools/`), not
   from memory. `docs/arming.md` may be read for meaning but not edited.
2. **Constitution override** (`.current/const-*.md`): describe the per-fragment override as it works now; drop the
   "Changed in v3.44.0" callout. Saying that `.current/constitution.md` is read by nothing is allowed as a current
   fact, without the version. Any count (fragments, gates) states the live number from `prompts/constitution-manifest.ts`
   and `gates/registry.ts`, or is written without a number.
3. **Per-role override list** (`loadContent()`, `prompts/build.ts:43-55`; `tw_switch_role` reads the same
   `.current/<file>` first, `tools/role.ts:63-72`): list every `content/skill-*.md` that ships — `skill-architect.md`,
   `skill-code-reviewer.md`, `skill-conductor.md`, `skill-coordinator-lite.md`, `skill-design-auditor.md`,
   `skill-doc-writer.md`, `skill-integrator.md`, `skill-pm.md`, `skill-qa-engineer.md`, `skill-release-engineer.md`,
   `skill-researcher.md`, `skill-reviewer-visual.md`, `skill-spec-workshop.md`, `skill-sr-engineer.md`,
   `skill-ticket-reviewer.md` — plus `skill-coordinator.md` (valid override key, no shipped file; composed from
   `content/coord-*.md` otherwise). Remove the `skill-qa-visual` rename paragraph and the "Since v3.1.0 (commit …)"
   callout.
4. **Environment variables**: `AGC_SERVER_ROOT` wins over `TEAMWORK_SERVER_ROOT`, then `SDD_SERVER_ROOT`
   (`bin/agent-governance-context.mjs:15-18`). The `AGC_AUTO_ROUTE` row says the coordinator agent reads it from the
   shell per the served SOP (`content/coord-07-core-sop.md:3`), not server code, and drops "pre-v3.13". Keep the other
   rows only after confirming each variable is still read (`AGC_DEFAULT_SKILL`, `TW_AUTH_TOKEN`,
   `TW_ALLOWED_ORIGINS`, `AGC_HYGIENE_KEYWORDS`).
5. **No history** (R27): no "since vX", "changed in", "pre-vX", "pre-E<n>", rename, upgrade or "after upgrading" note,
   no history told by ticket id (e.g. "E22", "E5 risk note", "backlog E19"), no commit SHA, no date of a past change.
   The per-key "No schema version change … no migration exists" bullets describe a past change and go; a current fact
   ("the config file carries `schema_version`") may stay. S2's regex forbids any `v3.<n>` / `v4.<n>` string.
6. **No link to `docs/migration-v5.md`** (R16; E537 deletes it). Links to other existing docs stay valid paths.
7. **Public document**: no absolute path, user name or internal URL. English only.
8. Only `docs/config.md` changes. Any other file needing a change (for example a broken inbound anchor) is reported
   as a new finding, not fixed.

## Planning grep (test impact)

`node scripts/check-doc-reads.mjs test/*.test.mjs` passes on `main` after wave 2 (manifest Decisions), so no test
reads `docs/config.md`; the rewrite cannot turn a test red. No golden, compose snapshot or context-budget cap reads
`docs/**`.

## Out of Scope

- `content/**`, `templates/**` (R8), `README.md`, and every other document, including `docs/arming.md` and
  `docs/install.md`.
- `docs/migration-v5.md` deletion (E537).
- Any code change in `tools/config.ts` or elsewhere; any new test (R11, R13).
- Release bookkeeping (CHANGELOG, version, backlog done-mark): release-engineer / integrator.

## Dependencies / Prerequisites

- Depends on E523–E531 (wave 2), merged to `main` at `d79f7275` (manifest Decisions); no wait needed.
- No external reference: the requirement documents name only repository paths (Resource Audit: zero hits).
- No design file; mode = no-design. Scope: single feature, one task.

## Gate Summary

| gate | outcome |
|---|---|
| Visual State-Count Split | not triggered — no design |
| Geometric-Density Split Gate | not triggered — non-design |
| Parallel-Lane Cut | not triggered — one file, one task; the lane itself is the fan-out unit |
| Scope Decision Gate | `scope_decision: single-feature` recorded on the routing write |
| Resource Audit Gate | zero external references; `external_refs` omitted |
| Source-Credibility Gate | not applicable — no design file |
| Question Batch Gate | no-op — zero clarifications; the rulings and the ticket decide all content |
| Ambiguity Gate | not triggered |
| Cut-Approval Gate | batch lane: manifest tier (approval column blank); PM does not set `cut_approved` |
| Manifest-Tier Self-Attestation | `check --cut` run; no option choice, no needs-human-ruling item |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E533-01 | sr-engineer: rewrite `docs/config.md` per R6, R24–R27 and the build constraints above, so S1 and S2 exit 0 and the document is ready for the human read (S3) | none | 1 | `docs/config.md` | — |
