# Schema Versioning — Author's Guide

How the persisted artifacts are versioned, how the runner upgrades them, and how
to ship a new version.

## What gets versioned

Four persisted artifacts, each with its own `SchemaKind`:

| Kind      | Location                       | Where `schema_version` lives                | Current |
| --------- | ------------------------------ | ------------------------------------------- | ------- |
| `handoff` | `.current/<lane>/handoff.md` (see *Lane layout* below) | YAML frontmatter key `schema_version: N`    | 18 |
| `tasks`   | `.current/<lane>/tasks.md` (the live ledger); root `tasks.md` (if present) is a v2 index read-only to `tw_*` | Leading HTML comment `<!-- schema_version: N -->` | 2 |
| `sqlite`  | The HTTP-mode database file    | `schema_meta(kind='sqlite').version` row    | 2 |
| `config`  | `.current/.config.json`        | JSON top-level key `"schema_version": N`    | 2 |

The single source of truth for the current version is `CURRENT_VERSIONS` in
`schema/versions.ts`. Bumping a kind there is the only edit to the runner
itself when shipping a new version.

## Version history

The tables below are history. Each row records one step of the migration chain
the runner still runs (vN−1 → vN), in the words used when that version shipped.
A fact inside a row may no longer be current: for example the v9 row's
`HOP_CAP = 10` (the cap is now 14), the v12 row's `qa_round` /
`qa_rounds_total` (dropped in v17), and the v3 / v12 rows' `visual_round` /
`visual_rounds_total` (dropped in v18). For current behaviour read the code and
`docs/architecture.md`, not these rows.

### Tasks version history

| Version | Change | Migration |
| ------- | ------ | --------- |
| v1 | (baseline; pre-versioning task lists had no sentinel) | v0→v1 stamps version (v0 is legacy task lists with no sentinel comment) |
| v2 | lane-local ledgers (e125a): splits root `tasks.md` into a v2 read-only index + `.current/<lane>/tasks.md` ledger per lane | v1→v2 stamp-only, body untouched. The MEANING of v2 is load-bearing: a v2 file at a legacy path (root `tasks.md`, or taskPaths-resolved location) is a read-only index, never written by `tw_*` tools; a v1 file there is an unmigrated ledger. The root index carries an HTML comment notice (`<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->`) and a small receipt file (`.current/tasks-index-receipt.json`, the SHA-256 of the root body as the migration left it). Lane-local ledgers at `.current/<lane>/tasks.md` are always v2 and are the exclusive read/write targets for `tw_*` tools. Exception: a git-ignored `.current/<lane>/` path skips the migration and keeps the legacy file as the ledger (option A), so a git-local `.current/` team workspace avoids creating lane files. |

### Handoff version history

| Version | Change | Migration |
| ------- | ------ | --------- |
| v2 | adds `review_round` counter | v1→v2 stamps version + seeds `review_round: 0` |
| v3 | adds `visual_round` counter | v2→v3 stamps version + seeds `visual_round: 0` |
| v4 | adds optional `scope_decision` attestation | v3→v4 stamp-only, seeds nothing (absence === no attestation) |
| v5 | adds optional `cut_approved?: boolean` (pm-cut-approval-gate) | v4→v5 stamp-only, seeds nothing — **absence === unapproved**; a defaulted `false` would redundantly materialize absence and a defaulted `true` would be a false attestation, so nothing is seeded. Mirrors v3→v4 exactly. |
| v6 | adds optional `external_refs?: ExternalRef[]` ledger (b8-external-ref-ledger) | v5→v6 stamp-only, seeds nothing — **absence === zero external refs found === non-blocking** (inverse polarity to `cut_approved`); seeding `[]` would redundantly materialize absence. |
| v7 | adds optional `next_role` / `resume_of` / `review_verdict` protocol fields (c9-protocol-fields) | v6→v7 stamp-only, seeds nothing — **absence === no routing signal recorded**; a synthesized default would fabricate a directive. Legacy `next_role:` / `resume_of:` / `review:` pending_notes token lines are left byte-verbatim and NOT extracted (they become inert prose). |
| v8 | adds optional `dispatch_pins?: Partial<Record<AgentName, string>>` map (c14-dispatch-pins) | v7→v8 stamp-only, seeds nothing — **absence === no pins recorded**; a synthesized default would fabricate a human directive. Legacy `dispatch_pins: <role>=<model>` pending_notes lines (C8-era convention) are left byte-verbatim and NOT extracted (they become inert prose). REPLACE-wholesale when provided; feature-scoped carry-forward when omitted, NO PM-re-entry re-arm (the `external_refs` algorithm). |
| v9 | adds `hop_count` counter (d2-server-brake-accounting) — feature-scoped role-transition counter, computed server-side by `computeNewRound`, enforced by the `HOP_CAP_EXCEEDED` override in `validateTransition` (HOP_CAP = 10); resets ONLY on `active_feature` change, NOT on PM re-entry (DR-6) | v8→v9 stamps version + **seeds `hop_count: 0`** — the `review_round`/`visual_round` counter precedent, NOT the stamp-only attestation precedent (DR-3: a 0 count is the true pre-feature value, not a fabricated attestation). |
| v10 | adds optional `dispatched_at?: string` stamp (d5-server-side-stale-dispatch-detection) — server-stamped companion to `next_role`, transient/write-scoped, file-mode-only | v9→v10 stamp-only, seeds nothing — **absence === no dispatch in flight** (the `next_role` absence-is-signal precedent, NOT `hop_count`'s seed-0). |
| v11 | adds optional `dispatch_mode?: "feature" \| "bugfix"` classification (e2-bugfix-repro-gate) — PM marks bugfix-mode tickets at cut time; `"bugfix"` arms the file-mode repro-first gate (`REPRO_MANIFEST_MISSING`) on the sr-engineer → code-reviewer fix-phase edge and makes QA's Phase 0.5 expected-red disposition load-bearing; feature-scoped carry-forward (the `dispatch_pins` algorithm, but scalar), NO PM-re-entry re-arm, file-mode-only | v10→v11 stamp-only, seeds nothing — **absence === "feature" (the default dispatch mode)**; seeding `"feature"` would redundantly materialize absence. Mirrors the v9→v10 template. |
| v12 | adds `qa_rounds_total` / `review_rounds_total` / `visual_rounds_total` cumulative counters (e8-success-telemetry) — feature-scoped mirrors of the per-cycle `qa_round`/`review_round`/`visual_round`: each ticks in lock-step with its cycle counter's FAIL branch in `computeNewRound`, but resets ONLY on `active_feature` change (hop_count's reset rule — NOT on QA PASS, NOT on PM re-entry). Consumed by the release-time `metrics.jsonl` emit; file-mode-only (DR-1 — the emit keys on `next_role`, which SQLite never persists), sqlite stays v2 | v11→v12 stamps version + **seeds all three to `0`** — the `hop_count` v8→v9 counter precedent, NOT the stamp-only attestation precedent (a 0 count is the true pre-feature value; AC8 — stale rows migrate in with all three = 0). |
| v13 | adds optional `evidence_schema?: number` pin (e23-evidence-schema-versioning D1) — server-stamped, NEVER client-supplied: the orchestrator stamps `EVIDENCE_SCHEMA_CURRENT` on the first accepted write of a new `active_feature`; pins which evidence-heading-match convention (v1 exact-anchored H2, v2 normalized-contains) the `qa_reports/*.md` gate predicates run under for the life of the feature, so a mid-flight tightening of the conventions can never retroactively invalidate crash-era artifacts (the 104447-F0 incident class); feature-scoped carry-forward (the `dispatch_mode` scalar algorithm), NO PM-re-entry re-arm, file-mode-only | v12→v13 stamp-only, seeds nothing — **absence === pre-E23 feature, gets the v2 normalized-contains default at the gates** (D2 fallback: v2 is a strict superset of v1, an absent pin can only newly ACCEPT, never newly reject); seeding `EVIDENCE_SCHEMA_CURRENT` would fabricate a dispatch-time attestation the feature never received. Mirrors the v9→v10 / v10→v11 stamp-only template. |
| v14 | adds optional `cut_approved_source?: string` provenance attestation (e114-cut-approval-inheritance) — client-settable companion to `cut_approved`: the writer records `"inherited:<parent-feature>"` when this workspace's `cut_approved: true` was NOT witnessed in this workspace's own conversation turn but carried forward from a parent feature's human approval; preserves the audit property `cut_approved` exists to provide instead of quietly voiding it across workspace/lane boundaries. Feature-scoped carry-forward (the `dispatch_mode` scalar algorithm, NOT `cut_approved`'s PM-re-entry re-arm — inheritance is a stable fact about the lane, not a per-cut approval), NO PM-re-entry re-arm, file-mode-only. Recording-only: does NOT satisfy `CUT_APPROVAL_REQUIRED` or any other gate by itself (out of scope — see spec) | v13→v14 stamp-only, seeds nothing — **absence === non-inherited** (the safe direction: an old handoff with no such field must never be read as claiming inheritance); closest precedent v4→v5 (`cut_approved`), closest mechanical precedent v10→v11 (`dispatch_mode`). |
| v15 | adds optional `dispatch_mechanism?: "task" \| "switch_role" \| "inline"` and `dispatch_mechanism_tier?: string` per-hop attestation fields (e123a-lane-layout-migration, E99 option (i)) — how the acting role was dispatched and the model tier it self-reports, so a pin-vs-actual mismatch is visible in the record (nothing compares it automatically). TRANSIENT, the `next_role`/`review_verdict` per-hop lifetime: absent on any write that omits them, never carried forward. The durable per-hop history is the append-only `.current/<lane>/dispatch.jsonl` sidecar, not the handoff. Recording-only (no gate reads them), file-mode-only (`SqliteHandoffStorage.writeState` ignores them) | v14→v15 stamp-only, seeds nothing — **absence === not attested for this hop**: a historical payload has no hop in flight whose mechanism could truthfully be claimed, so any seeded value would fabricate an attestation. Mirrors the v9→v10 `dispatched_at` / v12→v13 `evidence_schema` stamp-only template. |
| v16 | adds optional `chain_path?: "test-first"` marker and `sr_return_count?: number` counter (E431, the server half of the test-first chain, where qa-engineer writes the scenario tests before sr-engineer builds and code-reviewer judges). `chain_path` puts a feature on the test-first chain: set on a pm write or on the pm/architect → qa-engineer entry write, permanent for the feature (carried across writes that omit it, never cleared, dropped on `active_feature` change, NOT re-armed on PM re-entry). `sr_return_count` counts sr-engineer → qa-engineer returns on such a feature; it resets on `(pm, In_Progress)` and on `active_feature` change and is capped by `SR_RETURN_CAP_EXCEEDED` (SR_RETURN_CAP = 2). File-mode-only (`SqliteHandoffStorage.writeState` ignores both; the SQLite schema stays at 2) | v15→v16 stamp-only, seeds nothing — **absence of `chain_path` === the old chain** (every pre-v16 feature entered by it) and **absence of `sr_return_count` === 0** (a historical feature has never made a test-first return); seeding either would fabricate state. Mirrors the v14→v15 stamp-only template. |
| v17 | drops `chain_path`, `qa_round` and `qa_rounds_total` (E435, one chain). Every feature runs `pm → [architect] → qa-engineer → sr-engineer → code-reviewer`, and code-reviewer is the judge, so the marker has nothing to mark and qa-engineer never writes FAIL (no qa round to count). A `chain_path` sent by an old client is stripped at the tool boundary. `sr_return_count` stays and its cap now applies to every file-mode feature. File-mode-only; the SQLite schema stays at 2 (its `qa_round` column is left in place, unread) | v16→v17 drops the three keys and stamps 17, seeds nothing — no other field depends on them. |
| v18 | drops `visual_round` and `visual_rounds_total` (E591). Since E435 no write reaches `(qa-engineer, FAIL)`, the only state that ticked the visual round, so both stayed 0 and the `VISUAL_ROUND_EXCEEDED` cap could never fire; the cap, its gate code and the metrics field `visual_rounds` go with them. `computeNewRound` keeps its positional `prev_visual_round` slot and the writers keep their `visualRound` slot, both ignored. File-mode-only; the SQLite schema stays at 2 (its `visual_round` column is left in place, unread and no longer written) | v17→v18 drops the two keys and stamps 18, seeds nothing — the v16→v17 template. |

### Evidence-schema pin values

The `evidence_schema` pin (handoff v13) is not a persisted-shape version: it
names the revision of the judge-report conventions a feature is judged under,
and it moves without a handoff schema bump (`gates/evidence-schema.ts`). The
server stamps `EVIDENCE_SCHEMA_CURRENT` on a new feature's first accepted
write; a feature in flight keeps the pin it was stamped with.

| Pin | Rules |
| --- | ----- |
| 1 | `qa_reports/*.md` evidence headings match exactly (anchored H2) |
| 2 | headings match normalized-contains (also the default for an absent pin) |
| 3 | v2, plus every `accepted` Region Diff surface must be named in `## Allowed Differences` |
| 4 (current) | v3, plus, in file mode, a code-reviewer PASS must carry `qa_suite_result.exit_code` and `.failed` (`MISSING_EVIDENCE`), no row in `expected_red_diff.still_red` and either a clean run or every failure listed in `expected_red_diff.red_off_manifest`, which must be empty when `dispatch_mode` is `bugfix` (`REVIEW_VERDICT_STATUS_MISMATCH`), an `expected_red_diff` whose `manifest_entries` equals the manifest's entry count when the manifest exists (`EXPECTED_RED_DIFF_MISSING`), and an `ac_execution_log` when the spec arms the AC Execution Log check (`AC_EXECUTION_LOG_MISSING`). The server writes the judge-report sections from those fields under every pin. |

### Config version history

| Version | Change | Migration |
| ------- | ------ | --------- |
| v1 | (baseline; pre-versioning configs had no `schema_version` key) | v0→v1 stamps version, seeds nothing |
| v2 | adds optional `artifacts?: "local" \| "repo"` key (e106-init-artifacts-flag) — the adopter's declared git posture for governance runtime artifacts (`.current/`, `tasks.md`, `qa_reports/`, `review_reports/`), written by `agc init --artifacts=local\|repo`; `local` keeps them out of git via the shared `.git/info/exclude`, `repo` tracks them. Surfaced as `WorkspaceConfig.artifacts` by `loadConfig` (only the two exact strings pass; anything else reads as absent, never throws) and compared against the repo's actual exclude/tracked state by `agc check` (advisory only) | v1→v2 stamp-only, seeds nothing — **absence === undeclared, NOT `"local"`**: `agc check` prints an "artifacts undeclared" advisory for an absent key, and seeding a value would fabricate a declaration the adopter never made. The `local` default applies only at `agc init` time, and only when no artifact path is already tracked. Mirrors the handoff v9→v10 stamp-only template. |

### SQLite version history

| Version | Change | Migration |
| ------- | ------ | --------- |
| v1 | (baseline; the initial tables `handoff_state`, `tasks`, `reports`, `prd_chunks` come from the bootstrap `CREATE TABLE IF NOT EXISTS` block in `tools/storage-sqlite.ts`) | v0→v1 no DDL; stamps the `schema_meta` row at 1 |
| v2 | adds the `review_round` column to `handoff_state` and the `code_review_reports` table (with its `(workspace_path, task_id, verdict)` index) | v1→v2 adds the column if missing, creates the table and index if missing, and stamps 2 in the same transaction |

## How `prd_path` is stored

In file mode, `prd_path` is stored in the handoff frontmatter relative to
`workspace_path` (POSIX separators) and resolved back to an absolute path when
the handoff is parsed. A value that resolves outside `workspace_path` is
dropped as absent. This is not versioned: absolute vs relative is
self-describing (`path.isAbsolute`), so an absolute value is still read
unchanged. The SQLite `prd_path` columns hold absolute paths: the database is
never committed, so there is nothing to protect.

## Lane layout

The per-workspace governance files live in a lane directory, `.current/<lane>/`.
This is a location, not a `schema_version`. The file set is the `LANE_FILES`
registry in `tools/lane-paths.ts`, nine files:

| File | Required | Flat counterpart in `.current/` |
| ---- | -------- | ------------------------------- |
| `handoff.md` | yes | yes |
| `telemetry.jsonl` | no | yes |
| `metrics.jsonl` | no | yes |
| `usage.jsonl` | no | yes |
| `dispatch.jsonl` | no | yes |
| `pending-tickets.md` | no | yes |
| `tasks.md` | no | no |
| `base-sha` | no | yes |
| `knowledge-seed.json` | no | no |

Every file inside `.current/<lane>/` must be registered there. The handoff lock
is `.current/<lane>/.handoff.lock`, one per lane, so writers in different lanes
never contend. The lane comes from the checked-out branch
(`resolveCurrentLane`): `feat/<id>-…` → `<id>` lowercased, anything else
(`main`, `integ/*`, `fix/*`, detached HEAD) → `_primary`. `.current/.config.json`,
`exemptions.json` and `feature-split.md` stay at the top level.

- **Migrate-on-read**: the first `readHandoffState` in a workspace that still holds any
  flat `LANE_FILES` entry moves them into the current lane's directory under the
  per-lane lock. An interrupted move is completed on the next read. The version
  migration runs on the moved file as usual.
- **Refuse-loud on dual presence**: if both `.current/handoff.md` and
  `.current/<lane>/handoff.md` exist, the read throws `HANDOFF_LAYOUT_CONFLICT`
  instead of picking one. Resolve by hand; never delete either file blind.
- **No downgrade path**: nothing moves lane files back to the flat layout.
  A server that predates the lane layout, pointed at a migrated workspace, finds no flat
  `handoff.md`. It then sees the workspace as unstarted: it does not read the lane
  file, and it does not error.

## What the SQLite schema holds

The SQLite `handoff_state` table holds only these columns: `workspace_path`,
`active_feature`, `status`, `last_updated`, `blocking_reason`, `last_agent`,
`completed`, `pending`, `prd_path`, the counters `qa_round`, `review_round`,
`visual_round` and `hop_count`, and `scope_decision` / `scope_decision_why`
(`tools/storage-sqlite.ts`). The `qa_round` and `visual_round` columns are left
in place and not read; neither is written (each takes its default 0). Every other handoff field (for example `cut_approved`, `external_refs`,
`next_role`, `dispatch_pins`, `dispatch_mode`, `evidence_schema`,
`sr_return_count`, the cumulative totals) lives in the file-mode frontmatter
only. The gates that use them either read the incoming write arguments or run
in file mode only, with two exceptions: without `sr_return_count` the
sr-return cap never fires, and without `evidence_schema` a visual report is
checked by the rules of pin 2.

A column can be added without a version bump: the storage constructor runs an
idempotent `addColumnIfMissing` ALTER for each additive `DEFAULT` column before
`runSqliteMigrations()`. A version bump (a `STEPS` entry) is needed only when
the column and the `schema_meta` row must change together.

## Tasks v2 index and the `_primary` forward migration

The `tw_*` tools that change tasks (`tw_add_task`, `tw_complete_task`,
`tw_rollback_task`, `tw_void_task`, `tw_sync`) read and write **only**
`.current/<lane>/tasks.md`, the lane-local ledger. Once the forward migration
has run, they never write the root `tasks.md`; it is a read-only index at
schema v2.

**v2 index shape:**
- **Line 1 (sentinel):** `<!-- schema_version: 2 -->`. A server whose tasks
  version is below 2 refuses the file (refuse-loud on a future version), so it
  cannot treat the index as a ledger.
- **Line 2 (notice comment):** the exact string the code writes, an inert HTML
  comment hidden by Markdown renderers:
  `<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->`
- **Body:** the original task list body, kept byte for byte (it may contain
  `## ` section headings and checkboxes of closed lanes).

**The `_primary` forward migration** runs lazily on first task-list access
(`ensureTasksMigrated`) when:
- the current lane resolves to `_primary` (no git, or on `main` / a non-feature branch);
- the root `tasks.md` is at schema v1 or v0;
- the `.current/<lane>/` path is not git-ignored (see option A below).

It then:
1. **copies** the root `tasks.md` body into `.current/_primary/tasks.md` (stamped v2).
   A root `## Closed Lanes` section is left out of that copy and stays in the
   index only; a body without one is copied verbatim;
2. **re-stamps** the root file with the v2 sentinel and the index notice;
3. **writes** `.current/tasks-index-receipt.json` with `{bodySha256}`, the SHA-256 of
   the normalized root body as the migration left it.

**Copy, not move, for `_primary`:** the root body stays in place as the index.
After the forward run the only edits to it are the ones
`agc feature finish --shipped` makes (it removes a closed lane's markers and
appends a Closed Lanes pointer); the receipt hash ignores those edits. Nothing
is lost: every section except `## Closed Lanes` is also in the ledger, and
`## Closed Lanes` stays in the index.

**Feat lanes:** each lane's own `## <id>-*` sections are **moved** into
`.current/<lane>/tasks.md` and replaced in the root by a marker comment, written
exactly as
`<!-- tasks_moved: lane=<id> run=<n> of=<N> sections=<count> -> .current/<lane>/tasks.md (E125a) -->`.
The root sentinel stays v1 in feat lanes. With no matching sections the forward
migration does nothing.

**Receipt:** the forward migration writes `.current/tasks-index-receipt.json`
for `_primary` only. It records the hash of the root body as the migration left
it; no tool or CLI reads it.

### Option A: git-ignored lane path

If `.current/<lane>/` is git-ignored in a workspace (for example a team repo
that keeps `.current/` local-only) and `.current/<lane>/tasks.md` does not exist,
the forward migration is skipped:
- the legacy file stays the ledger, and no `.current/<lane>/tasks.md` is split
  off it;
- no receipt is written;
- a one-line advisory gives the reason, exactly as the code prints it:
  `tasks ledger: <lanePath> is git-ignored in this workspace — lane-local migration skipped; <legacyPath> remains the tw_* ledger (E125a option A)`

In a lane worktree a legacy file counts only when git does not track it. When the
worktree has no such file, the ledger is `.current/<lane>/tasks.md` although the
path is ignored, and no advisory is printed; so the lane's rows never go into a
tracked team file.

The checks run the read-only `git check-ignore -q` and, in a lane worktree,
`git ls-files --error-unmatch` (no git writes). Whether a workspace uses
lane-local ledgers or option A is transparent to the `tw_*` calls: both route
through `resolveTasksLedgerPath`.

## Authoring a v(N) → v(N+1) migration

The framework is closed-for-modification, open-for-extension. Adding a new
version means touching exactly two places:

1. **Register the step** in the kind's migrations module:
   - `schema/migrations-handoff.ts` — `Migration<Record<string, unknown>, Record<string, unknown>>`
   - `schema/migrations-tasks.ts` — `Migration<TasksPayload, TasksPayload>`
   - `schema/migrations-config.ts` — `Migration<Record<string, unknown>, Record<string, unknown>>`
   - `schema/migrations-sqlite.ts` — append a `SqliteMigrationStep` to `STEPS`
2. **Bump** `CURRENT_VERSIONS.<kind>` in `schema/versions.ts` to `N+1`.

That's it. No edits to `tw_get_state`, `tw_update_state`, drift detection, or
any tool dispatcher are required.

### File-backed kinds (handoff / tasks / config)

```ts
// schema/migrations-<kind>.ts
import { CURRENT_VERSIONS, registerMigration } from "./versions.js";

registerMigration<TFrom, TTo>({
  kind: "<kind>",
  from: N,        // MUST be the previous CURRENT
  to: N + 1,      // MUST be from + 1 (runner enforces adjacency)
  up: (input) => {
    // Pure transform. Throw to abort the read; the caller will NOT write
    // the artifact back, so a thrown step is safe.
    return { ...input, /* new field, renamed field, etc. */ };
  },
});

void CURRENT_VERSIONS.<kind>; // grep anchor
```

### SQLite

```ts
// schema/migrations-sqlite.ts — append to STEPS
{
  from: N,
  to: N + 1,
  up: (db) => {
    // DDL only. The runner wraps this in a transaction together with the
    // schema_meta UPDATE, so partial DDL crashes don't bump the version.
    db.exec(`ALTER TABLE handoff_state ADD COLUMN new_field TEXT`);
  },
}
```

## Lazy migrate-on-read

A stale artifact is migrated in memory every time it is read, until a write-back
stores the upgraded version; after that, reads find it current. Who writes it
back differs per kind:

- **handoff**: `readHandoffState` (the `tw_get_state` read) migrates and, when a
  step was applied, writes the healed state back through `writeHandoffState`
  (which takes the handoff lock). The write-back is best effort: a failure,
  including a freshness error because another writer already healed it, is
  ignored, since the returned state is already current. `parseHandoff` migrates
  in memory only and never writes.
- **tasks**: `parseTasks` migrates in memory. `getNextTaskFromFile`
  (`tw_get_next_task`) writes the upgraded file back with `atomicWrite`
  (tmp + rename), best effort and without a file lock.
- **config**: `loadConfig` writes the upgraded JSON back with
  `atomicWriteConfig` (tmp + rename), best effort and without a file lock.
- **sqlite**: `runSqliteMigrations()` runs when the SQLite storage is
  constructed, one transaction per step, before any tool handler can touch a
  row.

## Refuse-loud on future versions

If `peekVersion(raw) > CURRENT_VERSIONS[kind]`, the runner throws. No silent
field-stripping, no best-effort downgrade. The error message includes the
on-disk version and the server's max, enough for the user to know whether to
upgrade the server or migrate by hand. For `config`, `loadConfig` catches the
refusal and reports it as a config error (the file is ignored and defaults
apply), so it does not block `tw_get_state`. `tw_detect_drift` reports a
handoff, tasks or config file whose version is greater than the server's; an
older one is not reported, because the read upgrades it.

## Constraints to honour

- **Drops are explicit**: most steps add a field or only stamp the version. A
  step may drop fields: v16→v17 drops `chain_path`, `qa_round` and
  `qa_rounds_total`, and v17→v18 drops `visual_round` and
  `visual_rounds_total`, which nothing reads any more. After the write-back the
  dropped values are gone, and there is no reverse step.
- **Adjacent integers only**: `to === from + 1`. Multi-step jumps are
  composed by the runner, not encoded inside a single migration.
- **Pure for file kinds**: no I/O inside `up()`. The caller owns reading
  and writing the artifact.
- **No cross-artifact transactions**: each kind migrates independently.
  Coordinated bumps across all four artifacts are out of scope.

## Test fixtures

QA fixtures live under `test/`:

- `test/schema-versions.test.mjs` — runner unit tests. `_clearRegistryForTests`
  resets the migration registry; only these tests call it.
- `test/handoff-versioning.test.mjs`, `test/tasks-versioning.test.mjs`,
  `test/sqlite-versioning.test.mjs`, `test/config-versioning.test.mjs`
  — per-kind integration tests. All four import the compiled output from `dist/`,
  so run `npm run build` (or plain `npm test`, which prebuilds) before them.

When you add a v(N+1) migration, add at least:

1. A migrate-on-read fixture (stale v(N) input → upgraded v(N+1) output).
2. A future-version refuse-loud fixture (v(N+2) input → throws).
3. A round-trip write-back fixture (parse stale → re-read → applied=[]).
