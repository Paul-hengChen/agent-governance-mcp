# Tests — e472-integrator-merge (T-E472-01)

Ticket: docs/tickets/E472.md (S1, S2). Spec: specs/e472-integrator-merge.md @ 638a2c28, Copy / Strings `sop.s6-step3.old`, `sop.s6-step3.new`.

Test-file placement: no existing test covers Stage 6 step 3 of the integrator SOP; acted on the dispatch brief's `Test-file placement` line (create `test/e472-integrator-merge.test.mjs`, pre-authorized).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e472-integrator-merge.test.mjs | S1: under waveDoneAt pr-open the composed integrator prompt opens the pull request, runs no gh pr merge --auto, hands the merge to the human, and reports wave-done once the pull request is open |
| S2 | test/e472-integrator-merge.test.mjs | S2: a 'Pull request is in clean status' refusal of gh pr merge --auto --merge is retried once after the checks start; a second refusal stops and tells the human with no other merge command |
| S1, S2 (task-row pins) | test/e472-integrator-merge.test.mjs | S1, S2 in-place: content/skill-integrator.md replaces the old step 3 on the same line, keeps 269 lines, and the new line carries no bare ticket id |

S1 and S2 read the composed prompt: `buildPromptForRole(entry.skillFile, entry.description, <temp ws>)` with the `integrator` entry of `PROMPT_REGISTRY` (as test/e178a-integrator-role.test.mjs AC17 builds it), then the single `3. \`gh pr create\`` line inside `## Stage 6`. The pins test reads `content/skill-integrator.md` (old line gone, new line once as a whole line in `## Stage 6`, 269 lines) and checks the old line is gone from the composed prompt too.

## Open Interface Details

- Copy strings are frozen inline in the test (constants `OLD_STEP3`, `NEW_STEP3`) rather than in a `test/fixtures/e472/` file: the brief allows only `test/e472-*.test.mjs` to be created.
- The task-row pins live in a third test titled with both scenario ids, so each scenario test stays one-per-scenario.
- Sanity check: with `sop.s6-step3.old` replaced by `sop.s6-step3.new` in a scratch copy of `content/` (repo untouched), all three tests pass — the reds are due to the missing edit only.

## Red Reasons

- S1 — Stage 6 step 3 is still `sop.s6-step3.old` (unconditional auto-merge, no `pr-open` branch); byte-equality with `sop.s6-step3.new` fails.
- S2 — no clean-status refusal rule on Stage 6 step 3 yet; byte-equality with `sop.s6-step3.new` fails.
- S1, S2 in-place — `sop.s6-step3.old` still present in `content/skill-integrator.md`, `sop.s6-step3.new` absent.

## Regression

`node scripts/test-lock.mjs -- npm test` → exit 1; `# tests 5059`, `# pass 5053`, `# fail 3`, `# skipped 3`. The 3 failures are exactly the 3 tests above (the PM base probe was 5056 / 5053 pass / 0 fail / 3 skipped), so every other test is as it was. Build gate: `tsc` clean (prebuild), no compile errors anywhere.

## CI Runnability

`node --test test/e472-integrator-merge.test.mjs` is headless; it reads `dist/` (built by `npm test`'s prebuild).

## E428 base-hash re-pin (resume after batch-lane stop)

Human ruling (fan-out manifest Decisions, merged at 763e4f2a) allows `test/e428-tracker-mirror.test.mjs` for one edit only: re-pin `BASE[IN_FILE].sha`, the cut-base hash of `content/skill-integrator.md`. E472 changes Stage 6 step 3 in place, so the e428 AC6/AC12 whole-file pin (base = current file with C-IN1 removed) moved.

- Recomputed from the current HEAD (includes the main merge) through the test's own revert path: `89bc41fcc8d90df22279a7ffcb9571ef4f89c014caed1126c716bbd753bb2a50` → `fa3ce3bdda6e429d37f907f44679d55bfc98e91674961022146dc1b8ae6e8279` (matches the value sr-engineer reported).
- `git diff origin/main -- content/skill-integrator.md`: one line changed, Stage 6 step 3, so the move comes only from this ticket's edit.
- Edit follows the existing re-pin comment pattern (E443a/E443b/E466): a two-line `Re-pinned by E472` comment naming the old hash. No other assertion was touched.
- `node --test test/e428-tracker-mirror.test.mjs`: 13 pass / 0 fail (before the re-pin: 11 pass / 2 fail, both the IN_FILE hash pin).
