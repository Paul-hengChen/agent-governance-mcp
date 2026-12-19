# Tests — e617-hook-install-root (T-E617-01)

Placement: dispatch brief `Test-file placement` line (new `test/e617-hook-install-root.test.mjs` pre-authorized; edit `test/compose-equivalence.test.mjs`; re-baseline `test/fixtures/compose-golden/hook-full.txt`). No `test/fixtures/e617/` needed.

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e617-hook-install-root.test.mjs | E617 S1: the full-mode hook injects no <agc install> and names this checkout's absolute scripts/fanout.mjs in Manifest-tier condition (3) |
| S2 | test/compose-equivalence.test.mjs | compose-equivalence: SessionStart hook (AGC_DEFAULT_SKILL=full) is byte-identical to pre-refactor golden hook-full.txt |
| S2 | test/compose-equivalence.test.mjs | compose-equivalence: SessionStart hook (lite/default env) is byte-identical to pre-refactor golden hook-lite.txt |
| S3 | test/e617-hook-install-root.test.mjs | E617 S3: each adapter template has exactly one - Watermark: line, the one change 3 gives, and no (<model-tier>) or (<model>) |
| S4 | — (command scenario, judge runs the ticket's grep) | — |
| S5 | — (command scenario, judge runs `node scripts/test-lock.mjs -- npm test`) | — |

## Open Interface Details
- S1 accepts either spelling of the install root (the path the test reached the checkout by, or its realpath), since `fillInstallRoot` derives the root from the compiled module's location and Node may resolve symlinks; same normalization as `standInInstallRoot`.
- S1 splits `additionalContext` on `\n---\n` as `test/compose-equivalence.test.mjs` does: part 1 = constitution, parts 2+ = coordinator text and state. Besides "no `<agc install>`", it asserts parts 2+ name the install root, so a hook that dropped the coordinator text (or its placeholders) cannot pass vacuously.
- S1 condition (3) is matched as the literal `` (3) `node <root>/scripts/fanout.mjs check --cut `` prefix.
- S2 hook-full asserts `<AGC_INSTALL_ROOT>` occurs exactly once in `hook-full.txt` (scenario Then clause); hook-lite asserts no raw `<agc install>` only.
- S3 compares the whole `- Watermark:` line byte-for-byte with the ticket's change-3 text (wrapped ticket lines joined with one space).

## Red Reasons
- compose-equivalence hook-full: golden now holds `<AGC_INSTALL_ROOT>`, hook still emits raw `<agc install>` (T-E617-02).
- e573 S2: scratch-copy capture of hook-full writes 0 stand-ins, committed golden has 1 (T-E617-02). Not edited.
- e573 S1: recaptured hook-full.txt differs from the re-baselined golden (T-E617-02). Not edited.
- E617 S1: hook does not run `fillInstallRoot` on constitution / coordinator text (T-E617-02).
- E617 S3: templates still carry the old watermark lines (T-E617-03).

Not red: compose-equivalence hook-lite (stand-in is a no-op on lite; golden unchanged) — stays green, as the ticket expects.

## Regression run
`npm test`: 5245 tests, 5238 pass, 5 fail — exactly the 5 manifest entries. `npm run build` 0 errors; `npm audit --audit-level=high` exit 0 (moderate/low only).
