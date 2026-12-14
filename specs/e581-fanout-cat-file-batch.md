# e581-fanout-cat-file-batch

## Problem Statement
`fanout check` reads each lane ticket file at a revision through `fileAt()` (`tools/fanout-manifest.ts:2421-2427`),
which spawns one `git show <rev>:<file>` child process per file. Once every ticket file was read (E572), this
repository's `check` went from about 0.3 s to about 2.6 s (`specs/fanout-wave1-observations.md:124`). The reads
must go through at most one `git cat-file --batch` process per revision read, with byte-identical results for a
present file and the same "absent" result for a file missing at the revision, so that nothing `check` prints or
decides changes.

## User Stories
- As an integrator, I want `fanout check` to read a lane's ticket files with one git process per revision, so that
  checking a lane in a repository with many ticket files stays fast.
- As a lane maintainer, I want `check`'s stdout, stderr and exit status unchanged by the speed-up, so that no
  verdict moves.

## Acceptance Criteria
Ticket: docs/tickets/E581.md

- S1 — One batch process, no per-file git show
- S2 — Output unchanged

Both carry their own `Verification: automated test` line in the ticket file. Tests: one per scenario, in the new
file `test/e581-fanout-cat-file-batch.test.mjs` (placement decided here, as the ticket asks).

### Call sites the cut covers (read before building)
All four `fileAt()` callers in `tools/fanout-manifest.ts`; no other caller exists:

| call site | revision | files |
|---|---|---|
| `ownTicketFiles` loop, `:2387` | lane branch | every top-level ticket `*.md` in the branch's ticket dir (`branchTicketDirFiles`) |
| `ticketChangeIsBookkeeping`, `:2476` (`after`) | lane branch | one own ticket file changed on the branch |
| `branchRebaselineContext`, `:2586` | lane branch | the lane's own ticket files |
| `ticketChangeIsBookkeeping`, `:2475` (`before`) | merge-base of `<base>` and the branch (`:2470-2474`) | each own ticket file in the diff that is not covered by an owned token; this list is known only after the branch side is parsed (`ownTicketFiles` → `:2281` loop) |

Two-revision read: the branch side is read first (one batch for the `:2387` listing; `:2476` and `:2586` read
only files that listing already holds, so they must be served from that same read, not a second branch process).
The merge-base side is read once, in one batch, for every own ticket file the `:2273-2290` loop will pass to
`ticketChangeIsBookkeeping`, which means collecting those files before the loop decides them. A revision with no
file to read spawns no batch process.

### Behaviour-preservation constraints (sr-engineer, judged by S2)
- A present file's text equals the bytes `git show <rev>:<file>` printed (decoded as UTF-8 after slicing the blob
  by its byte size from the `<oid> <type> <size>` header, not by character count).
- A file absent at the revision reads as absent (`undefined`), as the `catch` in `fileAt()` returns now;
  `cat-file --batch` reports it as `<rev>:<path> missing`.
- A path `cat-file --batch` cannot carry on its line-based stdin (one holding a line feed; this repo's minimum
  git, 2.39, has no `--batch -z`) must still read as before; how is an interface choice left to sr-engineer (for
  example by blob id from the `ls-tree` listing). This does not appear in S1's fixture.
- A batch process that cannot start or fails reads every file of that revision as absent, as a failing
  `git show` does now.
- No change to `check`'s other git calls (branch listing, `diff`, `ls-tree`, `merge-base`, `rev-parse`) beyond
  where the merge-base is computed; no change to any message, code or exit status.

### How qa-engineer writes the tests
- Public interface only: `node scripts/fanout.mjs check <manifest> <lane> --base main --repo <dir>` against
  throwaway git repos under `os.tmpdir()`, built in the style of `test/e572-own-ticket-unparsed.test.mjs`
  (reading `test/fixtures/e471/**` read-only is allowed; no new fixture path outside the owned test file).
- S1: the fixture lane branch holds 20 ticket files in its ticket dir and one own ticket changed beyond its
  bookkeeping parts (so the merge-base side is read). A `git` stand-in script written into a temp dir first on
  `PATH` appends its argv to a log and execs the real git (resolved before `PATH` is changed). Assert: the log
  holds at most two `cat-file` invocations carrying `--batch` (argv names no revision; the branch and the
  merge-base each get at most one) and no `show` invocation whose argument has the `<rev>:<file>` form.
  Expected red before the change (today the log holds one `show` per file).
- S2 golden capture (chosen method): qa-engineer writes S2 before sr-engineer changes any code, runs it against
  the pre-change build (this branch's HEAD at qa time, recorded by SHA in a test comment), and embeds the observed
  stdout, stderr and exit status as literal constants in the test file. Variable parts are normalized identically
  on capture and on every run: the temp directory prefix is replaced by a fixed placeholder, and commits are made
  with fixed author/committer identity and dates so object ids are stable (or ids are normalized when printed).
  The fixture: S1's lane plus one own ticket file present at the base and deleted on the branch, and one own
  ticket file added on the branch (the lane's 票 cell names three or more tickets, as `MANIFEST_TWO` in
  `test/e572-own-ticket-unparsed.test.mjs` names two). S2 is green before and after the change; it is not on the
  expected-red manifest.
- Expected-red manifest `qa_reports/expected-red_e581-fanout-cat-file-batch.txt`: the S1 test only.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces or changes no user-facing string (ticket: no change to what `check` prints) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to what `check` prints or decides.
- `check`'s other git calls (branch listing, diff).
- `check --cut` (reads the working tree, no git).
- `docs/agent-map.md` citations (E584, wave 2).

## Dependencies / Prerequisites
- E578 (done). Rulings R1, R5, R9 of `docs/discussions/2026-12-14-wave1-review-followups.md`.
- No `design/e581-fanout-cat-file-batch.md`: mode = no-design; Visual Structural Assertions omitted.
- External references: none (the ticket cites only repository paths).
- Route: qa-engineer (one module, no new data model, no cross-cutting API → no architect). Dispatch mode: feature.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E581-01 | E581 S1, S2: qa-engineer writes `test/e581-fanout-cat-file-batch.test.mjs` (S1 expected red; S2 golden captured from the pre-change build) | none | 1 | `test/e581-fanout-cat-file-batch.test.mjs` | — |
| T-E581-02 | E581 S1, S2: sr-engineer reads ticket files through at most one `git cat-file --batch` per revision (branch, merge-base) in `tools/fanout-manifest.ts` and rebuilds its `dist/` output | T-E581-01 | 5 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.js`, `dist/tools/fanout-manifest.js.map`, `dist/tools/fanout-manifest.d.ts`, `dist/tools/fanout-manifest.d.ts.map` | — |
