# Tests — e472-origin-main-reads (ticket E476, T-E476-01)

Test-file placement: dispatch brief's `Test-file placement` line (creation of `test/e476-origin-main-reads.test.mjs` pre-authorized); no existing file covers origin/main reads. No `test/fixtures/e476/**` needed.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e476-origin-main-reads.test.mjs | S1: on a checked-out branch whose manifest and .current/.config.json differ from origin/main, wave-done takes the wave list and waveDoneAt from origin/main and opens the next wave's integrator |
| S2 | test/e476-origin-main-reads.test.mjs | S2: open --manifest of a manifest that exists in the working tree but not on origin/main is refused naming the path, and no window opens |
| S3 | test/e476-origin-main-reads.test.mjs | S3: the composed conductor prompt and the SOP file say the manifest and .current/.config.json are read only through conductor.mjs, from origin/main, never from the working tree |
| S4 | test/e476-origin-main-reads.test.mjs | S4: with waveDoneAt pr-open in the working tree and no .current/.config.json on origin/main, wave-done uses the default merged, reports the open pull request unmet and keeps the integrator open |

Fixture moves (human ruling 2026-11-30, integrator-confirmed):
- `test/fixtures/e466/harness.mjs` `makeEnv` only: after the last commit, a bare `<dir>/origin.git`, `git remote add origin`, `git push -q origin main`. Verified green on the unbuilt code before any other change: `node --test test/e466-*.test.mjs test/e474-*.test.mjs` → 14/14 pass.
- `test/fixtures/e466/skill-conductor.expected.md`: re-pinned from a scratch copy of `content/skill-conductor.md` with `sop.reads` appended to line 10 after the anchor and one space (41 lines kept; inserted text has no bare ticket id and no `Task` word). `content/**` not edited. `test/e466-prompt.test.mjs` S2 is red until T-E476-04 (listed in the manifest).

Design notes for the judge:
- S1 and S4 move `origin/main` from a second clone AFTER the primary's last fetch (the wave-1 `open`), so the primary's local `origin/main` ref is stale: an implementation that reads `origin/main` without fetching decides wrong and stays red.
- S1 checks the wave list and `waveDoneAt` together: the branch has a one-wave manifest and `merged`; origin/main has two waves and `pr-open`. Reading either from the working tree fails the test (unmet pull request, or all-waves-done instead of the wave-2 integrator).
- S2 sub-cases: untracked working-tree manifest; committed locally but not pushed; control after push (opens, state key primary-relative); security smoke: manifest outside the primary (`../outside.md`); failed fetch (origin removed) → `refusedFetch` with git's first stderr line.

## Open Interface Details

- The outside-primary key printed in the refusal is the `toPrimaryKey` result (`../outside.md`), per the Build contract ("A key outside the primary (starting `..`) … → `<key> is not on origin/main`").
- Failed-fetch `why`: asserted equal to the first stderr line of `git fetch -q origin main` in the same primary (spec: first line of git's stderr). The `exit <status>` fallback for empty stderr is not exercised (not reachable with real git here).
- Refusal assertions use `deepEqual(err, [line])`: the refusal is the only stderr line (no usage line follows; exit 1, not 2).

## Red Reasons

- S1: `wave-done` reads `waveDoneAt` from the working-tree config (`merged`) → `wave 1 not done — pull request #42 is OPEN, waveDoneAt merged needs MERGED`, exit 1 (T-E476-03).
- S2: `open --manifest` reads the working-tree manifest and opens a window (exit 0); no fetch, no origin/main check (T-E476-02).
- S3: `content/skill-conductor.md` line 10 lacks `sop.reads` (T-E476-04).
- S4: `wave-done` takes `pr-open` from the working-tree config → exit 0 and the integrator closed, instead of the default `merged` (T-E476-03).
- test/e466-prompt.test.mjs S2: fixture re-pinned with `sop.reads`, SOP file not yet changed (T-E476-04).

## Not automated

None — every scenario has a test. CI runnability: headless; needs only `git` (local bare remote, no network).
