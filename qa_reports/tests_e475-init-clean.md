# Tests — e475-init-clean (qa-engineer, 2026-11-30)

Placement: new file `test/e475-init-clean.test.mjs` — dispatch brief's `Test-file placement` line (creation pre-authorized); no existing test file covers a server read after `agc init`.

## Scenario → Test Map

| scenario | test file | exact test name | state now |
|---|---|---|---|
| S1 | test/e475-init-clean.test.mjs | S1 — The first read leaves no change: after agc init + commit, the server's first reads leave git status --porcelain empty | red (expected) |
| S2 | test/e475-init-clean.test.mjs | S2 — Init on an existing workspace changes nothing new: re-running agc init leaves tasks.md and every file under .current/ byte-identical | green (behaviour exists today; must stay green) |

## Open Interface Details

- Harness: the real stdio server `dist/index.js` spawned per read sequence (one fresh process = an agent's first session), MCP `initialize` then `tools/call`; init run as the CLI `node bin/agc-init.mjs init --artifacts=<mode>`. Public interfaces only; no `dist/` import.
- S1 read sequence (spec's recorded interpretation): first a server session calling `tw_get_state` alone, assert `git status --porcelain --untracked-files=all` empty; then a fresh session calling `tw_get_state`, `tw_detect_drift`, `tw_get_next_task`, assert empty again. Run for `--artifacts=repo` (where the defect shows) and `--artifacts=local` (guard that the default stays clean). Scaffold committed with `git add -A` before reading.
- S2: snapshot = `tasks.md` + every file under `.current/` (path set and bytes). Cases: (a) re-init on a workspace made by `agc init`, both `repo` and `local`; (b) a pre-E475 workspace — real init, then `tasks.md` rewound to the v1 template and the `_primary` trio removed — re-init with `--artifacts=repo` must not add the trio nor touch `tasks.md`.
- S2 asserts no exact trio bytes; the S1 server read is the arbiter of "the layout the server expects" (the spec's byte table is sr-engineer's guide, not pinned here).

## Red Reasons

- S1: on a fresh committed `--artifacts=repo` workspace, the first `tw_detect_drift` runs the E125a `_primary` forward migration, leaving ` M tasks.md`, `?? .current/_primary/tasks.md`, `?? .current/tasks-index-receipt.json` — `bin/agc-init.mjs` does not yet scaffold the post-migration layout. (`tw_get_state`-only assertion is already green; the failure is the Pre-Flight sequence assertion.)

## Run

- `node --test test/e475-init-clean.test.mjs`: 1 pass (S2), 1 fail (S1, expected red).
- Full suite `node --test test/*.test.mjs`: 5013 tests, 5009 pass, 1 fail (the S1 test above, on the manifest), 3 skipped. No other test changed state.
- CI runnability: headless, no human interaction; uses tmp git repos under `os.tmpdir()`, cleaned in `after`. Needs a built `dist/` (as `npm test`'s prebuild provides).
