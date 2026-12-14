# Tests — e581-fanout-cat-file-batch (T-E581-01)

Placement: new file `test/e581-fanout-cat-file-batch.test.mjs` (dispatch brief's `Test-file placement` line; spec names the same file).

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e581-fanout-cat-file-batch.test.mjs | S1 — One batch process, no per-file git show |
| S2 | test/e581-fanout-cat-file-batch.test.mjs | S2 — Output unchanged |

## Open Interface Details
- "A `cat-file --batch` invocation" = a logged git call whose subcommand is `cat-file` and which carries `--batch` or `--batch=<format>`. `--batch-check` / `--batch-command` are not counted (they are other options); the total must be <= 2 (argv names no revision, so per-revision is checked as a total over the two revisions read).
- "`show <rev>:<file>`" = a `show` call with any non-option argument of the form `<x>:<y>`.
- S1 also asserts exit 1 and `OUT  docs/tickets/TL.md`, to prove the run reached the merge-base comparison (otherwise "no show" could pass vacuously).
- S2 golden captured at HEAD a248cf509692df176bcbecc0a70392c5eeb7ef16 (pre-change build). Fixed GIT_AUTHOR_*/GIT_COMMITTER_* identity and dates; temp-dir prefix normalized to `<TMP>` (the observed output prints neither the temp path nor a commit id).
- S2 fixture: base = TL, TO, TM + 18 fillers; branch = TL changed beyond bookkeeping, TO, TN (added) + 18 fillers; 票 cell `TL、TM、TN`. TN reaches the merge-base read as absent (`undefined`); TM (deleted on the branch) is not an own ticket on the branch and prints a plain OUT line.

## Red Reasons
- S1: red now — `fileAt()` spawns `git show <rev>:<file>` per file (23 calls logged, 0 cat-file).
- S2: green now and must stay green (golden from the pre-change build); not on the manifest.

CI runnability: headless; uses only node, git and /bin/sh under os.tmpdir(); temp dirs removed with fs.rmSync.
