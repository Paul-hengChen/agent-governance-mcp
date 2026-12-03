# Tests — e489-pr-host (qa-engineer, T-E489-01..03)

Ticket: `docs/tickets/E489.md` (S1–S11). Spec: `specs/e489-pr-host.md`. Test-file placement branch acted on:
the dispatch brief's `Test-file placement` line (new `test/e489-*.test.mjs` pre-authorized, plus the named
re-pins); one new file, `test/e489-pr-host.test.mjs`.

## Base Suite (before any test change)

`node scripts/test-lock.mjs -- npm test` on a clean tree at the cut commit `5f3b2855` (lane base `81468290` + cut docs),
under the shared test lock (waited for the sibling lane's run): **5092/5094 passed, 0 failed, 2 skipped, 0 cancelled,
exit 0**. No pre-existing red on the base.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e489-pr-host.test.mjs | S1: the prHost config key wins over a dev.azure.com origin — host github, source config |
| S2 | test/e489-pr-host.test.mjs | S2: GitHub https and scp-like origins resolve to github from origin, origin host github.com |
| S3 | test/e489-pr-host.test.mjs | S3: dev.azure.com https, ssh.dev.azure.com scp-like and <org>.visualstudio.com origins resolve to azure-devops from origin |
| S4 | test/e489-pr-host.test.mjs | S4: no origin remote resolves to none; an origin on gitlab.example.com resolves to unknown with that origin host |
| S5 | test/e489-pr-host.test.mjs | S5: loadConfig surfaces prHost azure-devops, drops bitbucket and adds no prHost when absent; config schema_version stays 2 |
| S6 | test/e489-pr-host.test.mjs | S6: agc init without --pr-host reports what it detected on stdout and writes no prHost key |
| S7 | test/e489-pr-host.test.mjs | S7: agc init --pr-host=azure-devops records the key; --pr-host=bitbucket exits 2 with init.bad-value before writing anything |
| S8 | test/e489-pr-host.test.mjs | S8: agc pr-host prints pr-host.config / .origin / .none / .unknown, exits 0 and writes nothing |
| S9 | test/e489-pr-host.test.mjs | S9: docs/config.md has a prHost section right after the waveDoneAt closing ---; CLAUDE.md lists tools/pr-host.ts after tools/conductor.ts and has 251 lines |
| S10 | (command) | `npm test` exits 0 — run by the judge; no test. Re-pins below. |
| S11 | test/e489-pr-host.test.mjs | S11: agc init --pr-host=github on a fresh repo creates a config holding prHost github and schema_version 2 |

Copy / Strings and interface rows (not scenarios, same file):

| row | exact test name |
|---|---|
| host table (ssh://, vs-ssh, local path, file://) | Copy host table: ssh:// GitHub, vs-ssh.visualstudio.com, a local path and a file:// URL |
| hint.not-set | Copy hint.not-set: prHostNotSetHint(host, originHost) is the exact sentence E490 prints |
| usage.init / usage.pr-host | Copy usage.init / usage.pr-host: the usage text names --pr-host and the pr-host subcommand |
| missing module | Interface: agc pr-host exits 1 naming dist/tools/pr-host.js when the module cannot be loaded |

S10 re-pins (pinned values only; test logic unchanged; titles carrying the pinned number updated with it):

| file | test | change |
|---|---|---|
| test/e447-init-knowledge.test.mjs | Copy e447.usage-init / e447.usage-feature: … | init usage line gains ` [--pr-host=github\|azure-devops\|none]` (the ticket's exact line) |
| test/e436-stale-handoff-paths.test.mjs | AC1: CLAUDE.md lines 13/221 name the primary path, lines 44/64/196 the lane path | `cl[219]/cl[220]` → `cl[220]/cl[221]`, `cl[194]` → `cl[195]` (1-based 220/221 → 221/222, 195 → 196); 13, 44, 64 unchanged |
| test/e432-judge-report-checks.test.mjs | AC14 (E435): … CLAUDE.md 251 lines | 250 → 251 |
| test/e481-ticket-reviewer.test.mjs | S7: CLAUDE.md, README.md, … | 250 → 251 |
| test/e443b-served-text.test.mjs | A2-25: CLAUDE.md keeps 251 lines … | 250 → 251 |
| test/e395-claude-md-tail.test.mjs | AC-E395-5 | no edit: green on the base (no `tools/pr-host.ts` yet) and green once sr-engineer adds the module with its Layout row; it goes red only if the module lands without the row |

## Open Interface Details

1. **git seam** — `resolvePrHost(primary, config, git)` takes the existing `GitRunner` shape exported by
   `tools/lane-launch.ts` and already carried by `ConductorDeps.git`: `(args: string[], cwd: string) => { status: number; stdout: string; stderr: string }`.
   Reason: E490's conductor already holds a `GitRunner` in its deps, so it passes that unchanged; no second seam shape.
   The resolver calls it exactly once as `git(["remote", "get-url", "origin"], primary)` (the ticket's host table is
   defined on `git remote get-url origin`), trims the trailing newline of `stdout`, and treats any non-zero `status`
   as "no origin remote" → `none`. The test fake answers only that call (any other call returns status 1).
2. **`config` argument** — the `WorkspaceConfig` object `loadConfig` returns (tests pass `{ prHost: "github" }` and `{}`);
   `config.prHost` set → `{ host: config.prHost, source: "config" }`.
3. **`originHost`** — the URL's host part with any user-info (`org@`) removed: `dev.azure.com`, `ssh.dev.azure.com`,
   `org.visualstudio.com`, `vs-ssh.visualstudio.com`, `github.com`, `gitlab.example.com`; `local path` for a local
   path or a `file://` URL. Present on every `source: "origin"` result except `none` (tests do not assert it there).
4. **Exports of `tools/pr-host.ts`** (tests import `dist/tools/pr-host.js`):
   - `resolvePrHost(primary, config, git)` → `{ host, source, originHost? }` (ticket-fixed).
   - `prHostFromOriginUrl(url: string)` → `{ host: "github" | "azure-devops" | "unknown"; originHost: string }` — the host
     table, for a caller that already holds the URL. Exact shape: `deepEqual` to `{ host, originHost }` (no other keys).
   - `prHostNotSetHint(host: string, originHost: string)` → the `hint.not-set` sentence.
5. **`agc pr-host` when `dist/tools/pr-host.js` cannot be loaded** — exit 1, nothing on stdout, stderr starting
   `agc pr-host: ` and naming `dist/tools/pr-host.js`. Reason: mirrors `agc init: <message>` / exit 1 for a runtime
   failure; exit 2 is reserved for usage errors in this script. The test runs a sandbox copy of the script with no
   `dist/` at all, so the `pr-host` path must try `dist/tools/pr-host.js` before any other `dist/` module it needs
   (or read the config raw, as `bin/agc-init.mjs` does for `knowledge`), so the message names that file.
6. **`agc pr-host` output** — exactly one line on stdout (the `pr-host.*` string + `\n`), exit 0, no file written
   (the read-only claim is checked by a tree snapshot before/after, `.git/info/exclude` and `.git/config` included).
7. **`init.bad-value`** — printed on stderr through the existing usage-error path (`FeatureError` exit 2); the test
   checks the exact message is on stderr and a before/after snapshot is identical (existing config and fresh repo).
8. **init.* channel** — S6 also checks the `init.detected` text is not on stderr and, for the no-origin case, that
   git's own error text (`No such remote` / `fatal:`) never reaches stderr (build contract: the probe never writes
   to stderr). S8 checks the same for `agc pr-host`.

## Red Reasons

| test | why red now |
|---|---|
| S1, S2, S3, S4, Copy host table, Copy hint.not-set | `dist/tools/pr-host.js` does not exist (module not found) |
| S5 | `loadConfig` has no `prHost` filter: `az.prHost` is undefined |
| S6 | `agc init` prints no `init.*` line (no origin probe) |
| S7 | `--pr-host` is ignored: no key recorded, no `init.recorded`; `--pr-host=bitbucket` exits 0 |
| S11 | `--pr-host` is ignored on the new-config template path: no `prHost` key |
| S8 | no `pr-host` subcommand: falls to the default usage case, exit 2 |
| Interface: missing module | no `pr-host` subcommand: exit 2 instead of 1 |
| Copy usage | the usage text lacks the `--pr-host` init line and the `pr-host` line |
| S9 | no `prHost` section in `docs/config.md`; no `tools/pr-host.ts` row; CLAUDE.md still 250 lines |
| e447 usage re-pin | usage line has no `[--pr-host=…]` yet |
| e436 AC1 | CLAUDE.md row not added; pinned lines are one line above the re-pinned indexes |
| e432 AC14, e481 S7, e443b A2-25 | CLAUDE.md still 250 lines |

## Post-change Run

`node scripts/test-lock.mjs -- npm test` with the new and re-pinned tests (before commit, same tree as the commit):
**5087/5108 passed, 19 failed, 2 skipped, 0 cancelled, exit 1**. 5108 = base 5094 + 14 new tests. The 19 failing
titles equal the 19 entries of `qa_reports/expected-red_e489-pr-host.txt` exactly (sorted diff empty); every other
test is as it was on the base (5092 passed there, 5087 + 5 re-pinned now red = 5092). Build gate: `npm run build`
(prebuild) succeeded; no compile error anywhere — the new test imports `dist/tools/pr-host.js` lazily, so the
module-not-found is a per-test failure, not a load failure.

## Notes

- Azure DevOps https origins are assembled from parts in the test (`"https" + ":" + "//" + … + "dev.azure.com" + …`),
  never a literal URL on that host. Scratch repos are created under `os.tmpdir()` and removed in `after()`.
- CI runnability: headless, no human interaction; needs only `git` and `node` (same as the existing init tests).
- No ticket scenario was added under `## Added during build`. Each tested scenario's `Verification:` line in
  `docs/tickets/E489.md` now names its test (`node scripts/check-tickets.mjs docs/tickets/E489.md`: 0 problems).
- Touched files alone (`node --test` on the new file, the five re-pinned files and e395): 78 tests, 59 pass, 19 fail —
  exactly the 19 manifest entries (14 in `test/e489-pr-host.test.mjs`, 5 re-pins); e395 green.
