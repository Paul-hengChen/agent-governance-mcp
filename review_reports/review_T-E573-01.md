# Review — T-E573-01

## Summary
The compose golden capture script now replaces the checkout root and its realpath (longest first) with `<AGC_INSTALL_ROOT>` inside `writeFixture` before every write. A new test file covers S1 (scratch-copy mirror) and S2 (symlinked checkout). The change touches 2 code files plus the ticket's S2 `Verification:` line.

## AC Completeness
S1 — implemented — scripts/capture-constitution-golden.mjs:42-58. The ticket command exits 0 in this lane worktree.
S2 — implemented — scripts/capture-constitution-golden.mjs:46 (`[ROOT, realpathSync(ROOT)]`, longest first); test/e573-capture-stand-in.test.mjs:80.

## Correctness
ok

## Quality
optional — scripts/capture-constitution-golden.mjs:42-49 — the helper is copied from test/compose-equivalence.test.mjs:27-32 instead of shared. The ticket's scope keeps the equivalence test out of reach, so copying it is the right call for this change.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — Both scenarios are met and verified, scope is clean (fanout check: 0 out of bounds), and the BUILD_MODES / captureHook / writeFixture shapes are kept.

### Judge notes
- Every fixture write goes through `writeFixture` (:59). The only other `writeFileSync` (:84) writes the temporary design file in the scratch workspace, not a fixture. The hook captures (:156) and the monolith captures (:169, :180) also route through `writeFixture`.
- Test: S2 asserts that no spelling of the copy's path appears (realpath, link, and both forms through the unresolved `os.tmpdir()`). It also checks that each fixture's stand-in count equals the committed golden's count, so a stand-in written in the wrong place would fail it. S1 compares the 12 recaptured fixtures byte for byte. The scratch directory is removed with `fs.rmSync` on a computed path, with no shell rm (§6). The test never writes the committed goldens: `git status` stayed clean after the suite run.
- The named test in the S2 `Verification:` line matches the test title in the file exactly. Editing that line is ticket bookkeeping the fanout check allows.
- Comments: the new script comment is 3 lines and states why (§6 comment discipline). The test header's WHY block is within the existing convention.
- Same-model note: sr-engineer and code-reviewer are both pinned to opus, so this review may share sr-engineer's blind spots.
