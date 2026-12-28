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
npm test        # builds first, then runs every test/*.test.mjs suite; needs tmux
```

- **tmux**: `npm test` needs tmux installed (`brew install tmux`, or `sudo apt-get install tmux`), because the suite opens real tmux sessions, on sockets of its own. Without tmux those tests fail with `tmux is not installed`; none is skipped.
- **Adding a tool or prompt is ONE entry** in `tools/registry.ts` (`TOOL_REGISTRY` / `PROMPT_REGISTRY`). `index.ts` iterates those registries. Use the `defineTool()` helper: it takes `{ name, description, inputSchema, zodSchema, handler }` and wires argument validation for you; implement the handler in `tools/`.
  - `tools/registry.ts` must stay under `tools/`: `test/error-code-contract.test.mjs` globs that directory.
- **Adding a gate**: declare it in `gates/registry.ts` (`GATE_REGISTRY`: error code, producer, envelope, trigger edge, arm condition, clearing artifact, static hint, documented-in-prose flag `documentedInProse`), implement the predicate under `gates/`, and add the step to `UPDATE_STATE_GATE_PIPELINE` in `tools/handoff-orchestrator.ts`. Step order is asserted by `test/e35-pipeline-order.test.mjs`.
- **Agent map**: after a change in the tool, prompt or gate registry, in `ROLE_SKILL_MAP` (`tools/role.ts`), in the pipeline steps or in the fragment lists (`prompts/constitution-manifest.ts`, `prompts/skill-manifest.ts`), run `npm run build`, then `npm run agent-map`. It rewrites the generated blocks of `docs/agent-map.md`; `check:agent-map` (in `pretest` and CI) fails while one of them is stale.
- **Version parity**: `dist/` is committed. `scripts/check-version.mjs` (run by `prebuild`, or `npm run check:version`) checks that five places carry the same version: `package.json`, the `Server()` literal in `index.ts`, the `Server()` literal in `dist/index.js`, the root version in `package-lock.json`, and the latest `## [x.y.z]` heading in `CHANGELOG.md`. A matching git tag is checked too, but only as an advisory.
- **No comments in code**: `npm run check:no-comments` fails on any comment in a source file or in a script under `test/`. `npm test` runs it before the suites, and CI runs it as a step of its own. A reason the code cannot show becomes a test that fails when the constraint breaks; failing that, it goes in the commit message (Constitution §6 *Comment discipline*).
- **Built output**: `dist/` is committed, so it has to be the output of a build of the same commit. `npm run check:dist`, run after `npm run build`, fails when a tracked file under `dist/` differs from the build or is gone, when the build left a file there that git does not track, or when a tracked file there has no source. CI runs it as a step of its own.
- **Tables in documents**: `npm run check:md-tables` fails on a malformed table in a tracked `.md` file. It reads tracked files only, so commit before you run it. CI runs it as a step of its own.
- **Adapter stamps**: `agc check` (`node bin/agc-init.mjs check`) must exit 0. It compares the `agc-version` stamps in `CLAUDE.md`, `AGENTS.md` and `.antigravityrules` against the installed version.
- **Dependency audit**: `npm audit --audit-level=high` runs at the build gate, for every role that runs a build (Constitution §6). A HIGH/CRITICAL advisory blocks the build unless `docs/dependency-advisories.md` already carries a disposition for it. That file is the only sanctioned way past a finding, never an inline PR-description waiver.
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
  comment-*.ts            #   added-comment scan (an `agc check` advisory)
  evidence-*.ts           #   judge-report resolver + parsers, archive-aware lookup
  rag*.ts                 #   PRD chunking + embeddings (SQLite mode)
  transitions.ts          #   ALLOWED_TRANSITIONS + round / hop / return caps
  everything else         #   one file per concern: config, conductor, drift,
                          #     sync, role, skill-frontmatter, exemptions,
                          #     stale-notify, telemetry, metrics, gate-stats,
                          #     usage-accounting, dispatch-log, feature-rollup,
                          #     hygiene-scan, join-precondition,
                          #     merge-invariants, pr-host, ticket-file, trial,
                          #     unattended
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
  build.ts                #   buildPromptForRole() — every served prompt goes through it
  text-transforms.ts      #   stripOriginTags / stripRationale
  constitution-manifest.ts#   ordered const-*.md segments + includeSegment()
  skill-manifest.ts       #   coordinator coord-*.md segments (host-tagged)
  partials-manifest.ts    #   shared prompt partials
  install-root.ts         #   the agc install named in served SOP text
  role-guide.ts           #   composeRoleSop() — core SOP + the workspace's role guide
  coordinator.ts, coordinator-lite.ts, <role>.ts
                          #   build<Role>Prompt() wrappers the server does not
                          #     call; the name, description and SOP of a served
                          #     prompt are set in PROMPT_REGISTRY
content/
  const-*.md              #   the constitution — 15 ordered fragments,
                          #     composed per dispatch mode (no single
                          #     constitution file exists)
  constitution-rationale.md #  non-normative "why" companion
  coord-*.md              #   coordinator SOP fragments
  skill-*.md              #   per-role SOPs
  partial-*.md            #   shared prompt partials
  server-introduction.md  #   what agc is; sent to a client on connect (stdio)
bin/                      # agc-init.mjs (the `agc` CLI), SessionStart hook
                          #   helper, SubagentStop usage hook
scripts/                  # version / ticket / bookkeeping / agent-map / comment
                          #   checks, fan-out, lane and conductor scripts,
                          #   golden capture, test lock
templates/
  agent-adapters/         #   CLAUDE.md / AGENTS.md / .antigravityrules stubs
  claude-code-agents/     #   model-pinned Claude Code subagent templates
  ticket.md               #   the ticket-file template
test/                     # node --test suites + eval/ harness
dist/                     # compiled JS (committed for npx remote usage)
specs/                    # fan-out manifests; a lane's specs until
                          #   `agc feature finish` deletes them
docs/                     # user-facing docs, backlog, tickets, discussion records
.claude/skills/           # this repo's role guides (roleGuides) and its own skills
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

1. **Prompts** — `index.ts` serves every `PROMPT_REGISTRY` entry through `prompts/build.ts`, which composes the constitution from `content/const-*.md` (15 fragments, selected per dispatch mode by `prompts/constitution-manifest.ts`), adds the role SOP, applies the text-transform passes to both, and adds the live handoff state last (in SQLite mode, passages of an indexed PRD can follow it). 11 prompts are registered in `PROMPT_REGISTRY`.
2. **Tools** — 13 `tw_*` tools declared in `tools/registry.ts`. They read and write `.current/<lane>/handoff.md`, the task list, and (HTTP/SQLite mode) PRD-derived RAG chunks.
3. **Guards + gates** — a `tw_update_state` call passes the pre-flight check in `guards/session.ts`, then the 15-step `UPDATE_STATE_GATE_PIPELINE` in `tools/handoff-orchestrator.ts` with predicates under `gates/`, and then writes. In file mode the write takes the O_EXCL lock (`guards/file-lock.ts`) and makes the mtime freshness check (`guards/session.ts`).

File-mode writers (`writeHandoffState` in `tools/handoff-write.ts`, the task writers in `tools/tasks-file.ts`) MUST:
1. Acquire `withFileLock` on a sibling `.lock` path.
2. Call `verifyFreshness` against the session snapshot.
3. Write via tmp file + `fs.renameSync` (atomic publish).
4. Call `refreshSnapshotFor` so later same-session writes don't trip.

The pre-flight check (`enforcePreFlight`) is in-memory per process. The freshness check and the file lock are what give cross-process safety.

---

## Reading the constitution

There is **no single constitution file**. Assembly is additive: a fragment ships when its tag's predicate holds for the dispatch mode, and the other fragments never load. So "what does role X receive?" is answered by which files got concatenated. Pick by what you are doing:

**Read the whole thing.** `cat content/const-*.md` prints all 15 fragments in order. A composed full-text copy of the coordinator SOP is committed:

```
test/fixtures/compose-golden/skill-coordinator-monolith.txt # all coord-*.md fragments
```

It is a **golden test fixture, not the source of truth**. `test/skill-manifest.test.mjs` asserts it stays byte-identical to the live composition; the other fixtures in that directory pin the composed prompt per dispatch mode and the SessionStart hook output (`test/compose-equivalence.test.mjs`). They cannot silently go stale, but **editing any fragment turns those tests red until you re-baseline the golden**. That is expected and deliberate: every constitution wording change becomes an explicit, reviewable diff.

Re-baseline with the capture script, never by hand-editing a fixture:

```bash
npm run build
node scripts/capture-constitution-golden.mjs
git diff --stat test/fixtures/compose-golden/   # review the wording diff before committing
```

The script regenerates every fixture in `test/fixtures/compose-golden/` from the current `content/` sources (`skill-coordinator-monolith.txt` uses the same composition `test/skill-manifest.test.mjs` computes), prints each fixture's size, and exits non-zero if the directory holds a fixture it does not produce. Run with no fragment edits pending, it changes nothing. Expect to re-baseline the context-budget caps in `test/context-budget.test.mjs` too when a fragment grows.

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

`content/constitution-rationale.md` holds the non-normative "why" behind §1/§3.1/§3.2/§5/§6/§7. Read it when a rule's intent isn't obvious from its text.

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
- Its `tw_*` tools never write to git (no commit, branch, push or pull request). Some read it, e.g. `git worktree list` for the lane registry. The commit / pull-request workflow is governed by Constitution §6 and the integrator SOP.

---

## Pre-Flight Protocol (the one rule that matters)

Working in any agent-governance-managed workspace — including this repo — the agent's first action MUST be `tw_get_state`. Without it, `tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_add_task` and `tw_sync` are blocked server-side. This is enforced; you cannot bypass it from the client.
