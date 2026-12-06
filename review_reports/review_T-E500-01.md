# Review — T-E500-01, T-E500-02 (e500-rebaseline-unowned)

covers: T-E500-01, T-E500-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- T-E500-01 (qa-engineer, a48cc1af): two new suites, `test/e500-check-rebaseline.test.mjs` (S1–S7, S11) and `test/e500-cut-rebaseline.test.mjs` (S8–S10, S12, S13), plus the ticket's Verification lines naming each test.
- T-E500-02 (sr-engineer, d00123b2): `tools/fanout-manifest.ts` + rebuilt `dist/tools/fanout-manifest.*` add a shared `isRebaseline` rule used by `check` (branch ticket text) and `check --cut` (working-tree ticket text found via the nearest `.git` entry, raw config read, no git).
- The diff stays inside the ticket's allowed paths; `fanout.mjs check specs/fanout-merged-waves.md e500` exits 0 (14 changed, 0 out of bounds).
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/fanout-manifest.ts `checkLane` re-baseline branch + `rebaselineLine` after `ticketBookkeepingLine`; test S1 green.
- S2 — implemented — `lineNames` backtick-span equality over the Then line; test S2 green.
- S3 — implemented — `isRebaseline` other-owner check, same-wave condition; test S3 green.
- S4 — implemented — `o.wave === undefined || lane.wave === undefined` counts the owner; test S4 green.
- S5 — implemented — `!lane.forbiddenTokens.includes(p)` (exact token only); test S5 green.
- S6 — implemented — word equality after stripping surrounding backticks, no substring; test S6 (3 subtests) green.
- S7 — implemented — only `## Added during build` `###` scenarios of the lane's own ticket files are read (`addedScenarioLines`, `ownTicketFiles` / `ticketIds(lane.ticket)`); test S7 green.
- S8 — implemented — `workingTreeRebaselineContext` via `findGitEntry` + `rawTicketDir` + `lookupTicketFiles(root, [id], dir)`; git shim log empty; test S8 green.
- S9 — implemented — `findGitEntry` accepts the linked worktree's `.git` file; both subtests green, no MANIFEST_CHANGED.
- S10 — implemented — same `isRebaseline` predicate at the cut; test S10 green.
- S11 — implemented — ticket-dir prefix, checked manifest (`opts.manifestFile`, realpath-relative) and `specs/fanout-*.md` exclusions; test S11 green.
- S12 — implemented — `!isGlobToken(token)` guard; failed lookup (`!found.ok`) adds no scenario; byte-identical-to-today assertions green.
- S13 — implemented — no `.git` entry returns `NO_REBASELINE`; test S13 green.
- S14 — implemented — nine suites 111/111 green; `test/e503-*` 8/8 green.

## Correctness
No required findings.

Tests (T-E500-01): every scenario S1–S13 has a test on the public CLI (`scripts/fanout.mjs`), titled with the scenario id and matching the ticket's `Verification: test` lines verbatim (step 4a checked for all 13). The positive tests (S1, S2, S8, S9) were red at base (expected-red manifest) and now green; the negative tests each carry a fixture-sanity assertion that the ticket parsed, so a do-nothing and an accept-everything build are both caught. S12 compares stdout/stderr/exit byte-for-byte with a no-`.git` "today" run — a strong assertion. S8 proves "runs no git" with a PATH shim.

Implementation (T-E500-02), checked against the ticket's Context rule:
- R15 naming: `lineNames` (tools/fanout-manifest.ts, re-baseline section) = backtick-span equality OR whitespace word equality after stripping surrounding backticks. Lines kept: heading, Given/When/Then/And, `Added:`, `Verification:` (`ADDED_SCENARIO_LINE_RE`). Matches the rule exactly.
- Same-wave owner via `matchesGlob` over other lanes' `ownedTokens` — the same matching the lane's own owned set uses. Matches R11.
- Forbidden: exact token only (`includes`). Matches R3.
- Exclusions: ticket-dir prefix, checked manifest, `specs/fanout-*.md`, glob `touches` tokens (cut only). Matches.
- `check --cut`: `findGitEntry` (stat only), raw `.current/.config.json` read, `lookupTicketFiles` with an explicit dir (no `loadConfig`), failed/duplicate lookup → no scenario. `runCheckCut` comment rewritten (R10).
- Output: `check` prints the lines right after the ticket-bookkeeping line; `check --cut` appends them after `PROSE_NOTE`, the last line. Not counted in the out-of-bounds count or exit code.

Recommended (non-blocking):
- R11's "other-wave owner does not count" branch has no scenario/test: an implementation that ignored waves entirely would pass S3/S4. I ran it ad hoc (S3 fixture with lb moved to 波次 2): `check` prints `re-baseline (named by an added scenario): test/x.test.mjs` — behaviour is correct. A future ticket could add the scenario.
- `check --cut` with a multi-id 票 cell skips only the failing id's lookup and still reads the others. The ticket's "a ticket lookup that fails … behaves as today" reads naturally per lookup; S12 (single id) is covered either way.

## Quality
No required findings. Names (`isRebaseline`, `RebaselineContext`, `rebaselineLine`) fit the module. `checkCut` stays pure (context injected as an optional 5th parameter with a `NO_REBASELINE` default); `lookupTicketFiles` gains an optional third parameter, backward-compatible. Added comments are short and state contracts (step 5d: none is narrative or excessive).

`rawTicketDir` vs config.ts `isUsableTicketDir` (sr-engineer flagged): the copy rejects empty/whitespace, `~`, POSIX-absolute, `.` and `..`-leading values, as config.ts does; it does not reject Windows-absolute / drive forms (`C:\…`, `\\host`). On such a value config.ts falls back to `docs/tickets`, while `rawTicketDir` resolves a non-existent `<root>/C:/…` directory → no ticket found → no scenario → report as today. The divergence is fail-closed (it can only drop a re-baseline, never let an extra path through) and only reachable with a config value that is already unusable. Acceptable. Optional: export `isUsableTicketDir` from config.ts in a later ticket and reuse it.

## Architecture
No architecture spec (architect skipped, single module). Layering is unchanged: `checkCut` remains pure, all fs reads for the cut live in `runCheckCut`'s new `workingTreeRebaselineContext`; `check`'s branch reads reuse the existing `fileAt` / `ownTicketFiles` path. Fits the spec's "where the code lives" section.

## Security
No findings. New inputs are repo files and the local config, read-only; the JSON parse is in try/catch; ticket-dir values are normalised and confined to relative paths; no new process spawn (`check --cut` verified git-free by S8's shim). The exception is narrow by design (own added scenarios only, exact naming, exclusions for ticket files and manifests), so a lane cannot launder its scope edits through it.

## Performance
No findings. Context for `check` is built lazily, once, only when an unowned path is met. Per path the scan is O(scenario lines × words), trivially small. `check --cut` adds one directory walk and one ticket-dir read per ticket id.

## Verdict
APPROVED — tests cover S1–S14 with assertions that fail without the change, and the implementation matches the ticket's rule, exclusions and copy exactly; full suite 5266/5269 pass, 0 fail, 3 skipped.
