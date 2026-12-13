# Tests — e573-capture-stand-in (T-E573-01)

Test-file placement: brief's `Test-file placement` line (new file `test/e573-capture-stand-in.test.mjs`, pre-authorized). `test/e90-golden-capture-completeness.test.mjs` left unchanged.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e573-capture-stand-in.test.mjs | S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical |
| S1 (command, judge runs) | — | `npm run build && node scripts/capture-constitution-golden.mjs && git diff --exit-code -- test/fixtures/compose-golden/` |
| S2 | test/e573-capture-stand-in.test.mjs | S2: a capture run through a symlinked checkout writes <AGC_INSTALL_ROOT> where the root was and no absolute path of the checkout |

S1 decision: the ticket's verification is a command and stays the judge's to run (it mutates tracked files if red, so it cannot run in the suite). An automated scratch-copy mirror was added because it is free: it reads the same single capture run S2 uses (one `before` hook) and compares the 12 recaptured fixtures byte for byte with the committed goldens. It does not replace the command: the command also covers the real checkout path (primary or lane worktree) that the scratch copy only stands in for.

## Open Interface Details

- Scratch layout: `<tmp>/checkout-real` holds copies of `dist/`, `content/`, `bin/`, `scripts/capture-constitution-golden.mjs`, `package.json`, the committed `test/fixtures/compose-golden/*` (so the script's E90 completeness guard holds and S1 has a baseline), and a `node_modules` symlink to this checkout's real `node_modules` (same convention as test/e469-install-path.test.mjs S2). `<tmp>/checkout-link` is the test's own symlink to it; the script is run as `node <link>/scripts/capture-constitution-golden.mjs` with cwd = the link.
- Forbidden spellings asserted absent from every fixture: the copy's realpath, the link path, and both as spelled through the unresolved `os.tmpdir()` (macOS `/var` → `/private/var`).
- "Stand-in where the root was": per fixture, the count of `<AGC_INSTALL_ROOT>` must equal the committed golden's count (1 in each build-full-*.txt, 0 elsewhere). Asserting by count against the committed golden, not a hard-coded file list, keeps the test resident-safe as goldens move.
- `AGC_DEFAULT_SKILL` is removed from the child env so the hook-lite capture gets its default variant regardless of the runner's environment.
- Cleanup: one `after` with `fs.rmSync(TMP, { recursive, force })`; the real goldens are never opened for writing.

## Red Reasons

- S2: red — the script writes the composed text raw, so the four build-full-*.txt fixtures hold the copy's realpath (an absolute OS temp-dir path ending in `checkout-real`) in the Manifest-tier line.
- S1: red — the same four build-full-*.txt recaptures differ from the committed goldens; the other eight are byte-identical (confirms the change is confined to the install-root fill).

## Notes

- Ticket `Verification:` line for S2 not rewritten to `test <path> — <title>`: the brief limits this hop's writes to the test file and `qa_reports/*e573*`. Coordinator/sr-engineer may update `docs/tickets/E573.md` S2 to `Verification: test test/e573-capture-stand-in.test.mjs — S2: a capture run through a symlinked checkout writes <AGC_INSTALL_ROOT> where the root was and no absolute path of the checkout`.
- CI runnability: headless, no human interaction; needs a built `dist/` (pretest builds) and symlink support (Linux/macOS).
- Regression run: e90 and compose-equivalence unchanged (green); `git status test/fixtures` clean after the run. Full suite left to the coordinator per brief.
