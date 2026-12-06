# Tests — e500-rebaseline-unowned (T-E500-01)

Ticket: docs/tickets/E500.md. Spec: specs/e500-rebaseline-unowned.md.
Test-file placement: the dispatch brief's `Test-file placement` line was acted on (new files under
`test/e500-*.test.mjs`, pre-authorized); fixtures are inline and written to temp dirs, none under `test/fixtures/`.
No existing test file was edited.

## Scenario → Test Map

| scenario | test file | exact test name | now |
|---|---|---|---|
| S1 | test/e500-check-rebaseline.test.mjs | S1 — check lets a named, unowned test through | red |
| S2 | test/e500-check-rebaseline.test.mjs | S2 — check lets a fixture named in a Then line through too | red |
| S3 | test/e500-check-rebaseline.test.mjs | S3 — check reports the test out of bounds when another lane of the same wave owns it | green (guard) |
| S4 | test/e500-check-rebaseline.test.mjs | S4 — check reports the test out of bounds when the manifest has no wave column and another lane owns it | green (guard) |
| S5 | test/e500-check-rebaseline.test.mjs | S5 — check reports the test out of bounds when the forbidden cell names it exactly | green (guard) |
| S6 | test/e500-check-rebaseline.test.mjs | S6 — check reports the test out of bounds with no added scenario or only a partial match | green (guard) |
| S7 | test/e500-check-rebaseline.test.mjs | S7 — check reports the test out of bounds when it is named only outside this lane's added scenarios | green (guard) |
| S8 | test/e500-cut-rebaseline.test.mjs | S8 — check --cut lets a named, unowned test through outside a linked worktree and runs no git | red |
| S9 | test/e500-cut-rebaseline.test.mjs | S9 — check --cut inside a lane's linked worktree lets the named test through as outside a worktree | red |
| S10 | test/e500-cut-rebaseline.test.mjs | S10 — check --cut reports the test outside the owned set when another same-wave lane owns it or the forbidden cell names it | green (guard) |
| S11 | test/e500-check-rebaseline.test.mjs | S11 — check never treats a ticket file or a manifest as a re-baseline | green (guard) |
| S12 | test/e500-cut-rebaseline.test.mjs | S12 — check --cut reports exactly as today with a glob touches token or a failed ticket lookup | green (guard) |
| S13 | test/e500-cut-rebaseline.test.mjs | S13 — check --cut with no .git entry above the spec reports the test outside the owned set as today | green (guard) |
| S14 | — (command scenario, no test) | judge runs the ticket's `Verification: command` line | green at base |

The negative scenarios (S3–S7, S10–S13) describe behaviour that exists today, so their tests are green now by
design: they guard the exception's limits once it is built. Each one checks that the lane's ticket file parses
(the `implicit ticket-file bookkeeping` line is printed for `check`, `parseTicketFile` has no problems for
`check --cut`), so none of them can pass because a fixture ticket failed to parse. Paired with the red S1/S2/S8/S9,
they rule out both a do-nothing build and an accept-everything build.

S14 at base (`9b7f1be3` + PM commit `0dd3f6bf`, before any build): the nine listed suites ran 111/111 green;
`node --test test/e503-*.test.mjs` ran 8/8 green. None of them was edited.

The ticket's 13 `Verification: automated test` lines now name the tests above (`Verification: test <file> — <title>`);
`node scripts/check-tickets.mjs docs/tickets/E500.md` still reports 0 problems.

## Open Interface Details

- **Order of several out.rebaseline lines** (S2): not pinned. The tests check that the set of lines is right and,
  for `check`, that they form one block directly after the ticket-bookkeeping line. Reason: the ticket gives the
  position, not the order; the changed-path order (sorted) is the natural choice, but pinning it adds nothing the
  ticket decided.
- **Placement for `check --cut`**: the test asserts the out.rebaseline line is the last non-empty stdout line
  (Copy / Strings: "after all of its other lines").
- **Summary line with a re-baseline**: `check` keeps `<n> file(s) changed` (the re-baselined file still counts as
  changed) and its `out of bounds` count leaves it out; `check --cut` keeps `2 token(s)` and counts
  `0 out of bounds`. Reason: the ticket says only that the out-of-bounds count does not include the path.
- **"As today" for S12**: compared byte for byte (stdout, stderr, exit code) with the same manifest and spec bytes
  checked in a temp dir with no `.git` entry and no ticket file. S13 is itself the no-`.git` case, so it pins
  today's OUT line, summary line and exit code literally instead.
- **S8 "runs no git"**: the test/e447-mode-off.test.mjs pattern — a `git` shim first on PATH logs every
  invocation; the log must stay empty. The temp repo's `.git` directory is created before the shim is installed.
- **S9**: two cases — a tracked lane (`git worktree add`, manifest copy identical to the primary's) and a
  knowledge-local lane seeded by `agc feature start` (ticket file, spec and manifest are untracked seeded copies).
  Neither may print MANIFEST_CHANGED.
- **S11 "the fan-out manifest"**: the manifest being checked is the repo's own `specs/fanout-e500-fixture.md`
  (branch version), passed to `check` by its path in the repo, and the added scenario names it in an `And` line.
- **S12 glob case**: the added scenario names both `test/x.test.mjs` and the glob `test/x*.test.mjs` itself, so
  the test fails if a build lets a glob token through by text equality.
- **S7 case 1**: the `## Scenarios` scenario that names the path is the same on main and the branch, so the
  ticket file itself is not changed and only `test/x.test.mjs` is in question.

## Red Reasons

- `test/e500-check-rebaseline.test.mjs` S1: `check` prints `OUT  test/x.test.mjs  (禁止: test/**)` and exits 1;
  no re-baseline exception is built yet.
- `test/e500-check-rebaseline.test.mjs` S2: same, for `test/x.test.mjs` and `test/fixtures/x.expected.md`.
- `test/e500-cut-rebaseline.test.mjs` S8: `check --cut` prints ``OUT  `test/x.test.mjs`  (T-TL-01)  (禁止: test/**)``
  and exits 1; it does not read the lane's ticket file yet.
- `test/e500-cut-rebaseline.test.mjs` S9 (both cases): same as S8, inside a linked worktree.

## CI Runnability

Both files run headless under `npm test` (temp dirs only, cleaned in `after`); the S9 seeded case runs
`bin/agc-init.mjs feature start` against a temp primary, as test/e447-cut-reseed.test.mjs does.

## Full suite (`npm test`, after writing these tests)

5269 tests: 5260 pass, 6 fail, 3 skipped. The 6 failures are exactly the manifest's entries (S1, S2, S8, S9 at top
level plus S9's two subtests); every other test is as it was. `npm test`'s prebuild left `dist/` unchanged.
