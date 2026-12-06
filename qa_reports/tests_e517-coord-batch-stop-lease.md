# Test report — e517-coord-batch-stop-lease (qa-engineer, T-E517-01, T-E517-02)

Test-file placement: dispatch brief's `Test-file placement` line (new `test/e517-coord-batch-stop-lease.test.mjs`, pre-authorized), plus the spec's baseline edits.

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e517-coord-batch-stop-lease.test.mjs | E517 S1: the served coordinator SOP names the batch-stop exception — the teamwork prompt's Feature-Scope Gate paragraph holds coord.lease-batch-stop exactly once and the old parenthesis nowhere |
| S2 | test/skill-manifest.test.mjs (existing, unchanged) | t-golden-byte-identity (AC1/AC5): composeSkill("skill-coordinator.md", {taskTool:true}) === frozen golden monolith, byte-for-byte |
| S3 (structure) | test/e517-coord-batch-stop-lease.test.mjs | E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size, one E517 history line |
| S3 (command) | judge runs | `npm run build && node --test test/context-budget.test.mjs test/skill-manifest.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/feature-lease.test.mjs`, plus `git diff 21999284..HEAD -- test/context-budget.test.mjs test/fixtures/compose-golden/` (only the teamwork cap title/assertion + one E517 history line; only `skill-coordinator-monolith.txt` among goldens) |

## Baselines (T-E517-02)
- Scratch tree: `git archive HEAD` under the OS temp dir, Copy string applied to `content/coord-03-core-fallback.md`, `npm run build`, `node scripts/capture-constitution-golden.mjs`; removed with Node `fs.rmSync`.
- Measured teamwork bundle: 20177 ~tok (probe 20177). Cap title and assertion set to 20177, zero headroom, one `// E517 re-baseline:` history line.
- Goldens changed by capture: the four `build-full-*` (install-root expansion only; not copied back) and `skill-coordinator-monolith.txt` (one line: the Feature-Scope Gate parenthesis; copied back). The other seven byte-identical.

## Open Interface Details
- S3's "no other cap / no other golden changed" half is not in a test: `test/render-structure.test.mjs` T-E77-02 forbids `git log` / `git show` / pinned-sha refs in any test/ file, and pinning other caps' values would break resident-test hygiene. It is left to the judge's diff command above (S3 is a `command` scenario). A first version read history and tripped T-E77-02; fixed in commit eabddf94.
- Ticket Verification line for S1: now set in `docs/tickets/E517.md` (commit 2b3e977f) to `test test/e517-coord-batch-stop-lease.test.mjs — E517 S1: ...` (the full test name above).
- S1 lease-paragraph selector (sr return #1, commit 8a5f3a95): the label `**Feature-Scope Gate**` alone matches two served lines (coord-03:11, the lease paragraph, and the untouched coord-07:6, SOP step 4). The selector now takes the line holding both the label and `` `FEATURE_LEASE_HELD` ``; the assertions are unchanged (exactly one such line, holding coord.lease-batch-stop once).

## Red Reasons
- E517 S1: coord-03 line 11 still holds the old parenthesis (sr-engineer's T-E517-03 not done).
- E517 S3: cap 20177 vs measured 20161 on unedited content.
- skill-manifest t-golden-byte-identity: golden re-captured with the new sentence; composed skill still has the old one.
- e516 S5: teamwork cap 20177 != measured 20161 (file unchanged; green after the edit).

## Run (after commit eabddf94, clean tree)
- `node scripts/test-lock.mjs -- npm test`: tests 5345, pass 5338, fail 4, skipped 3. The 4 failures are exactly the manifest entries; nothing else red. Headless, no interaction.
- `node --test test/e234-hygiene-scan.test.mjs`: pass 20, fail 0.
- `git diff --stat 21999284..HEAD -- test/`: only context-budget.test.mjs, e517 test, skill-coordinator-monolith.txt.

## Run (sr return #1, after commit 8a5f3a95 on top of T-E517-03 3b4c3816)
- `node --test test/e517-coord-batch-stop-lease.test.mjs`: tests 2, pass 2, fail 0.
- `node scripts/test-lock.mjs -- npm test`: tests 5345, pass 5342, fail 0, skipped 3. All four manifest entries now green. Headless.
