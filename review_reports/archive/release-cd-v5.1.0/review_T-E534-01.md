# Review — T-E534-01

covers: T-E534-01, T-E534-02, T-E534-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Batched round for feature `e534-docs-claude-contributing` (ticket `docs/tickets/E534.md`): T-E534-01 (qa: S1/S2 commands recorded, no `test/` change per R11), T-E534-02 (`CLAUDE.md` rewrite outside the adapter block), T-E534-03 (`CONTRIBUTING.md` rewrite).
- Build commit bd61a434 touches only `CLAUDE.md` and `CONTRIBUTING.md`; the remaining diff vs `d79f7275` is lane bookkeeping (`.current/e534/**`, `specs/e534-*.md`, `qa_reports/*e534*`). Allowed paths respected.
- S1 exit 0, S2 exit 0 (verbatim), `node bin/agc-init.mjs check` exit 0. S3 is device-or-person: pending human acceptance on the pull request.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — the ticket's S1 command exits 0; the `agc-adapter` block is byte-identical to `fd387d58:CLAUDE.md` (CLAUDE.md:246-260).
- S2 — implemented — the ticket's S2 command exits 0 (it exited 1 on the base, per `qa_reports/tests_e534-docs-claude-contributing.md`).
- S3 — device-or-person, pending human acceptance (the human reads both files on the PR). Not verifiable by the judge.

Known-error list, item by item (verified on the rewritten files, beyond what S2 greps):
- CLAUDE `TEAMWORK_SERVER_ROOT` as the override — fixed: CLAUDE.md:236-237 names `AGC_SERVER_ROOT`, with `TEAMWORK_SERVER_ROOT` and `SDD_SERVER_ROOT` as aliases in that order; matches `bin/agent-governance-context.mjs:15-19`.
- CLAUDE `docs/backlog.md` as `prd_path` — fixed: CLAUDE.md:143 calls it the backlog only.
- CLAUDE manual adapter-stamp bump — fixed: CLAUDE.md:163-166; matches `scripts/release.mjs` step7d (stamp rewrite then `agc check`), which runs in the `prepare` phase (`scripts/release.mjs:1614`).
- CLAUDE version tags and dated decision notes — gone (grep of the text outside the adapter block for `vN.`, ticket ids, `R<n>`, dates, "since", "no longer", "legacy", "previously" finds only the real file name `test/e35-pipeline-order.test.mjs`).
- CONTRIBUTING flat `.current/handoff.md` — gone; lines 3, 134, 238 name `.current/<lane>/handoff.md`.
- CONTRIBUTING pass count at an old version — gone (line 16 states no count).
- CONTRIBUTING "twelve" tools — line 134 says 13; `TOOL_REGISTRY.length` = 13 in `dist/tools/registry.js`.
- CONTRIBUTING test-first overlay — gone; line 52 says "ALLOWED_TRANSITIONS + round / hop / return caps".
- CONTRIBUTING golden hand recipe — replaced with `node scripts/capture-constitution-golden.mjs` (lines 160-168). Claims checked against the script: it regenerates the fixtures from `content/`, monoliths use the manifests the tests use, prints per-fixture byte size (`:184-187`), exits 1 on an uncovered fixture (`:189-195`).
- CONTRIBUTING stale byte sizes — replaced by a measuring command (lines 181-188); I ran it verbatim: exit 0, four sizes printed. `composeConstitution(opts: { chain, design })` is exported from `prompts/build.ts:63`.
- CONTRIBUTING check-version "two places" — line 22 names five (package.json, index.ts Server(), dist/index.js Server(), package-lock root, CHANGELOG heading) plus an advisory tag check; matches `scripts/check-version.mjs`.
- CONTRIBUTING "server does not touch git" — line 240: tools never write git, some read it; matches `tools/lane-registry.ts`.
- CONTRIBUTING half-complete `tools/` listing — lines 36-58 group by prefix plus a named remainder; I compared against `ls tools/*.ts`: every file is covered. CLAUDE.md:60-109 lists every `tools/*.ts` (fanout-*/comment-* by pattern); also complete.
- CONTRIBUTING history at :5, :121-132, :214-224 — gone (the dated hook decision, the E104 incident narrative and the A9 refactor history are removed; the third-party-asset rule keeps its reasoning without dates or ids).

## Correctness
Spot-checks against code (all true):
- 15 prompts (`PROMPT_REGISTRY.length` = 15, names match CLAUDE.md:8-11); 13 tools; 17 pipeline steps (`UPDATE_STATE_GATE_PIPELINE.length` = 17).
- Caps CLAUDE.md:78-79 `REVIEW_ROUND_CAP=4, VISUAL_ROUND_CAP=6, HOP_CAP=14, SR_RETURN_CAP=2` match `tools/transitions.ts:392,397,407,413`.
- Pre-flight guarded tools (CLAUDE.md:242-243, CONTRIBUTING.md:246): `tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_add_task`, `tw_sync` — exactly the `enforcePreFlight` callers (`tools/handoff-orchestrator.ts:1253`, `tools/tasks.ts:71,93,104,110`, `tools/sync.ts:97`).
- `npm test` description (pretest build, `scripts/test-lock.mjs` wrapper) and `prebuild` -> `check:version` match `package.json` scripts.
- Constitution tag table (CONTRIBUTING.md:172-177) matches `CONSTITUTION_SEGMENTS` in `prompts/constitution-manifest.ts:19-33`.
- Every named path exists: the five tests cited, both monolith fixtures, `.github/workflows/release.yml` (runs `scripts/release.mjs`), `docs/dependency-advisories.md`, `docs/release-cd.md`, `docs/schema-versions.md`, `docs/install.md`, `prompts/text-transforms.ts`, `prompts/install-root.ts`, the three `lib/` files, `content/skill-reviewer-visual.md`, `research/assets/` in `.gitignore`.
- Tests (T-E534-01): S1 and S2 are verification commands fixed verbatim by the ticket; no `test/` file was expected (R11). The qa report shows S1 is non-vacuous (removing a marker fails it) and S2 was red on the base. No test defect.

Findings:
- recommended — CONTRIBUTING.md:3 "`tasks.md` sits at the root": a root `tasks.md` exists, but it is an index (`tasks_role: index`); the `tw_*` ledger is `.current/<lane>/tasks.md` (`tools/tasks-file.ts:99`, `tools/lane-paths.ts:41`). True as stated but could mislead a contributor about where task writes land. Not on the known-error list and not a regression vs base; does not block.

## Quality
No required findings. Both docs read as current-state descriptions; duplication between the two guides (layers, writer rules, "does NOT do", pre-flight) is intentional and consistent in wording and facts.

## Architecture
No architecture spec for this feature; docs-only change, no code layering affected. `content/**`, `templates/**`, `AGENTS.md`, `README.md` untouched (R8, R21).

## Security
No findings. Information hygiene (Constitution §6): no absolute paths, usernames or hostnames in either file; the clone URL is a placeholder (CONTRIBUTING.md:12). `agc check` hygiene advisory raised nothing on the diff.

## Performance
Not applicable — documentation only; no code path changed.

## Verdict
APPROVED — S1/S2 pass verbatim, every known-error item is fixed, all spot-checked counts, paths and commands are true against the code, and scope stays within the allowed paths; S3 remains pending human acceptance.
