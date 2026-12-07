# Contributing

This repo is itself an agent-governance-managed workspace: it dogfoods its own server. The handoff state lives in `.current/<lane>/handoff.md` (`.current/_primary/` for the primary checkout, `.current/<lane>/` in a lane worktree), and the task list is `.current/<lane>/tasks.md`, beside the handoff (`.current/_primary/tasks.md` for the primary checkout). The root `tasks.md` is only an index that the `tw_*` tools never write; it gets one pointer line under `## Closed Lanes` when a lane closes. With these files in place, governance applies here the same as in any other managed workspace. Run the constitution against your own changes; the governance regressions you catch are the ones users would have hit.

Governance context is **invocation-scoped**: invoke the `teamwork` prompt (full coordinator) or `teamwork-lite` (solo mode) and it loads the constitution, the role SOP and the live state. The SessionStart hook is opt-in and **not registered by default**; read [docs/install.md](docs/install.md) before wiring it.

---

## Dev workflow

```bash
git clone <this repository's URL>
cd agent-governance-mcp
npm install
npm run build   # tsc -> dist/. REQUIRED before commit (dist/ is shipped for npx)
npm test        # builds first, then runs every test/*.test.mjs suite
```

- **Adding a tool or prompt is ONE entry** in `tools/registry.ts` (`TOOL_REGISTRY` / `PROMPT_REGISTRY`). `index.ts` iterates those registries. Use the `defineTool()` helper: it takes `{ name, description, inputSchema, zodSchema, handler }` and wires argument validation for you; implement the handler in `tools/`.
  - `tools/registry.ts` must stay under `tools/`: `test/error-code-contract.test.mjs` globs that directory.
- **Adding a gate**: declare it in `gates/registry.ts` (`GATE_REGISTRY`: error code, owning role, exemptions), implement the predicate under `gates/`, and add the step to `UPDATE_STATE_GATE_PIPELINE` in `tools/handoff-orchestrator.ts`. Step order is asserted by `test/e35-pipeline-order.test.mjs`.
- **Version parity**: `dist/` is committed. `scripts/check-version.mjs` (run by `prebuild`, or `npm run check:version`) checks that five places carry the same version: `package.json`, the `Server()` literal in `index.ts`, the `Server()` literal in `dist/index.js`, the root version in `package-lock.json`, and the latest `## [x.y.z]` heading in `CHANGELOG.md`. A matching git tag is checked too, but only as an advisory.
- **Adapter stamps**: `agc check` (`node bin/agc-init.mjs check`) must exit 0. It compares the `agc-version` stamps in `CLAUDE.md`, `AGENTS.md` and `.antigravityrules` against the installed version. The release script (`scripts/release.mjs`, prepare phase) rewrites the three stamps and runs `agc check`; you do not bump them by hand.
- **Dependency audit**: `npm audit --audit-level=high` runs at the build gate, for every role that runs a build, not only the release step (Constitution §6). A HIGH/CRITICAL advisory blocks the build unless `docs/dependency-advisories.md` already carries a disposition for it. That file is the only sanctioned way past a finding, never an inline PR-description waiver.
- **Releases** run on GitHub Actions: the `Release` workflow (`.github/workflows/release.yml`) runs `scripts/release.mjs`. See [docs/release-cd.md](docs/release-cd.md); the release-engineer SOP is the manual fallback.
- **Line-number citations**: cite by symbol or anchor (function name, heading, gate id) rather than by line number wherever prose merely points at a concept. Line numbers drift as files change, and a stale one misleads more than it helps. A line-number citation stays acceptable only where a reviewer needs it to verify a specific claim; re-verify it the next time that paragraph is reviewed.

---

## Project layout

```
index.ts                  # MCP server entry: wiring only — iterates
                          #   TOOL_REGISTRY / PROMPT_REGISTRY, resolves the
                          #   workspace path, picks a transport
tools/                    # tool handlers and the code behind the scripts,
                          #   grouped by file-name prefix:
  registry.ts             #   TOOL_REGISTRY + PROMPT_REGISTRY — add tools HERE
  handoff*.ts             #   handoff state: orchestrator (tw_get_state /
                          #     tw_update_state + UPDATE_STATE_GATE_PIPELINE),
                          #     parse, write (atomic publish), types, barrel
  tasks*.ts               #   task list: storage delegator, markdown backend,
                          #     root -> lane-local tasks.md migration
  storage*.ts             #   HandoffStorage interface + SQLite adapter (HTTP mode)
  lane-*.ts               #   lanes: lane-paths (the .current/<lane>/ filenames),
                          #     registry (`git worktree list`), status, migrate,
                          #     ticket allocation, launch
  fanout-*.ts             #   fan-out manifest, waves, wave handoff section
  comment-*.ts            #   comment-length scan (an `agc check` advisory)
  evidence-*.ts           #   QA evidence write/check + archive-aware lookup
  rag*.ts                 #   PRD chunking + embeddings (SQLite mode)
  transitions.ts          #   ALLOWED_TRANSITIONS + round / hop / return caps
  everything else         #   one file per concern: config, conductor, drift,
                          #     sync, role, skill-frontmatter, exemptions,
                          #     stale-notify, telemetry, metrics, gate-stats,
                          #     usage-accounting, dispatch-log, feature-rollup,
                          #     hygiene-scan, join-precondition,
                          #     merge-invariants, pr-host, ticket-file, trial
gates/
  registry.ts             #   GATE_REGISTRY — one definition per gate
  pipeline.ts             #   runUpdateStatePipeline() step runner
  <gate>.ts               #   one module per gate predicate
schema/
  versions.ts             #   current schema versions + migration registries
  migrations-*.ts         #   lazy migrate-on-read runners
transport/http.ts         # Streamable HTTP + auth/origin guard
guards/
  session.ts              #   per-(process, workspace) read snapshot (pre-flight)
  file-lock.ts            #   cross-process O_EXCL lock + stale-PID detection
lib/                      # small shared helpers (render boundary, watermark
                          #   check, tsconfig source dirs)
prompts/
  build.ts                #   buildPromptForRole() — every role prompt calls this
  text-transforms.ts      #   stripOriginTags / stripRationale
  constitution-manifest.ts#   ordered const-*.md segments + includeSegment()
  skill-manifest.ts       #   coordinator coord-*.md segments (host-tagged)
  partials-manifest.ts    #   shared prompt partials
  install-root.ts         #   the agc install named in served SOP text
  coordinator.ts          #   prompt id "teamwork"
  coordinator-lite.ts     #   prompt id "teamwork-lite"
  <role>.ts               #   one file per other role prompt
content/
  const-*.md              #   the constitution — 15 ordered fragments,
                          #     composed per dispatch mode (no single
                          #     constitution file exists)
  constitution-rationale.md #  non-normative "why" companion
  coord-*.md              #   coordinator SOP fragments
  skill-*.md              #   per-role SOPs
  partial-*.md            #   shared prompt partials
bin/                      # agc-init.mjs (the `agc` CLI), SessionStart hook
                          #   helper, PostToolUse usage hook
scripts/                  # release, version / ticket / bookkeeping checks,
                          #   fan-out and lane scripts, golden capture,
                          #   test lock
templates/
  agent-adapters/         #   CLAUDE.md / AGENTS.md / .antigravityrules stubs
  claude-code-agents/     #   model-pinned Claude Code subagent templates
test/                     # node --test suites + eval/ harness
dist/                     # compiled JS (committed for npx remote usage)
specs/                    # feature specs and design docs
docs/                     # user-facing docs, backlog, tickets
research/                 # research reports
```

---

## Third-party assets are never committed

Binary design sources — design frames, mockups, screenshots, `.fig` / `.sketch` /
`.xd` exports — belonging to a client or any third party are **workspace-local and
never committed**, whatever the repo's current visibility. `research/assets/` is
gitignored for exactly this reason: put them there (or outside the repo entirely)
and reference them in prose by description, not by checked-in file.

Design **keys and URLs count as assets too**. A Figma file key identifies a
client's private file and does not belong in a tracked document.
Constitution §6's **Information hygiene** rule generalizes this section from design
files to everything an agent writes — comments, specs, reports, commit messages, PR
bodies, and the CHANGELOG.

Why this is a rule and not a preference: deleting a committed file from the working
tree does not remove it. The blob stays reachable in history, and the only fix is a
history rewrite plus a force-push, which Constitution §6 forbids agents to run and
which GitHub does not fully honour anyway (old blobs stay reachable by their
original SHAs). The cheap moment to get this right is before `git add`; there is no
cheap moment afterwards. If it does happen, make the repository private **before**
removing the files, so the cleanup does not advertise which paths to fetch.

---

## Three layers, where each lives

1. **Prompts** — thin wrappers around `prompts/build.ts`, which composes the constitution from `content/const-*.md` (15 fragments, selected per dispatch mode by `prompts/constitution-manifest.ts`), adds the role SOP and live handoff state, then applies the text-transform passes. 15 prompts are registered in `PROMPT_REGISTRY`.
2. **Tools** — 13 `tw_*` tools declared in `tools/registry.ts`. They read and write `.current/<lane>/handoff.md`, the task list, and (HTTP/SQLite mode) PRD-derived RAG chunks.
3. **Guards + gates** — `guards/session.ts` (pre-flight check) and `guards/file-lock.ts` (O_EXCL lock + mtime freshness), then the 17-step `UPDATE_STATE_GATE_PIPELINE` in `tools/handoff-orchestrator.ts` with predicates under `gates/`.

File-mode writers (`writeHandoffState` in `tools/handoff-write.ts`, the task writers in `tools/tasks-file.ts`) MUST:
1. Acquire `withFileLock` on a sibling `.lock` path.
2. Call `verifyFreshness` against the session snapshot.
3. Write via tmp file + `fs.renameSync` (atomic publish).
4. Call `refreshSnapshotFor` so later same-session writes don't trip.

The pre-flight check (`enforcePreFlight`) is in-memory per process. The freshness check and the file lock are what give cross-process safety.

---

## Reading the constitution

There is **no single constitution file**. Assembly is additive: a fragment ships when its tag's predicate holds for the dispatch mode, and the other fragments never load. So "what does role X receive?" is answered by which files got concatenated. Pick by what you are doing:

**Read the whole thing.** A composed full-text copy is committed:

```
test/fixtures/compose-golden/constitution-monolith.txt      # all 15 fragments
test/fixtures/compose-golden/skill-coordinator-monolith.txt # all coord-*.md fragments
```

These are **golden test fixtures, not the source of truth**. `test/compose-equivalence.test.mjs` and `test/skill-manifest.test.mjs` assert they stay byte-identical to the live composition; the other fixtures in that directory pin the composed prompt per dispatch mode and the SessionStart hook output. They cannot silently go stale, but **editing any fragment turns those tests red until you re-baseline the golden**. That is expected and deliberate: every constitution wording change becomes an explicit, reviewable diff.

Re-baseline with the capture script, never by hand-editing a fixture:

```bash
npm run build
node scripts/capture-constitution-golden.mjs
git diff --stat test/fixtures/compose-golden/   # review the wording diff before committing
```

The script regenerates every fixture in `test/fixtures/compose-golden/` from the current `content/` sources (the two monoliths use the same composition the two tests compute), prints each fixture's size, and exits non-zero if the directory holds a fixture it does not produce. Run with no fragment edits pending, it changes nothing. Expect to re-baseline the context-budget caps in `test/context-budget.test.mjs` too when a fragment grows.

**Edit it.** The 15 `content/const-*.md` fragments are the source. Document order is the order in `CONSTITUTION_SEGMENTS` (`prompts/constitution-manifest.ts`), which the filename number prefixes mirror, so `cat content/const-*.md` reads correctly. Each fragment carries one tag:

| tag | fragments | ships when |
|---|---|---|
| `core` | 01, 03, 05, 15 | always |
| `design` | 02, 04 | design-armed feature |
| `chain` | 06, 08, 10, 12, 14 | non-lite dispatch |
| `chain-design` | 07, 09, 11, 13 | both |

**See what one role actually receives.** Composition varies per dispatch mode. Measure the composed size of each mode:

```bash
npm run build
node --input-type=module -e '
import { composeConstitution } from "./dist/prompts/build.js";
for (const chain of [true, false]) for (const design of [true, false])
  console.log({ chain, design }, Buffer.byteLength(composeConstitution({ chain, design })), "bytes");
'
```

or print one mode's text:

```bash
node --input-type=module -e '
import { composeConstitution } from "./dist/prompts/build.js";
process.stdout.write(composeConstitution({ chain: false, design: false }));
' | less
```

That is the composed text **before** the transform passes. What an agent really gets has also been through `stripOriginTags` (always) and `stripRationale` (unless `fullDetail`); to see the true final bundle, invoke the role prompt itself.

`content/constitution-rationale.md` holds the non-normative "why" behind §1/§3.1/§3.2/§5/§7. Read it when a rule's intent isn't obvious from its text.

---

## Schema versions

All four persisted artifacts (`handoff.md`, `tasks.md`, the SQLite DB, `.config.json`) carry a `schema_version`. Older files are lazily migrated on first read.

Shipping a new schema version: see [docs/schema-versions.md](docs/schema-versions.md) for the upgrade-authoring checklist.

---

## Testing

```bash
npm test          # pretest builds, then node --test test/*.test.mjs under scripts/test-lock.mjs
npm run eval      # behavioural eval harness (test/eval/)
```

`scripts/test-lock.mjs` serializes full-suite runs across every worktree of the repo, so a run may wait for another lane's run to finish.

Smoke-test patterns:

```bash
# Boot test
node -e "..."  # spawn dist/index.js, send initialize, expect "online" on stderr

# YAML round-trip (catches handoff parsing regressions)
node --input-type=module -e "import { writeHandoffState, parseHandoff } from './dist/tools/handoff.js'; ..."
```

`test/` holds the `node --test` suites covering guards, transitions and round caps, every gate in `GATE_REGISTRY`, drift and sync, schema migrations, prompt composition and context budget, the agc adapters, and RAG. New behaviour needs a test; bug fixes need a regression test.

---

## What this server does NOT do

- It does NOT force agents to follow the constitution — it only puts it in context. An agent ignoring tool calls cannot be stopped from editing `.current/<lane>/handoff.md` directly. `tw_detect_drift` surfaces this on the next session.
- It is NOT cross-machine. The file lock is local-fs only.
- Its `tw_*` tools never write to git (no commit, branch, push or pull request). Some read it, e.g. `git worktree list` for the lane registry. The commit / pull-request workflow is governed by Constitution §6 and the release-engineer / integrator SOPs.

---

## Pre-Flight Protocol (the one rule that matters)

Working in any agent-governance-managed workspace — including this repo — the agent's first action MUST be `tw_get_state`. Without it, `tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_add_task` and `tw_sync` are blocked server-side. This is enforced; you cannot bypass it from the client.
