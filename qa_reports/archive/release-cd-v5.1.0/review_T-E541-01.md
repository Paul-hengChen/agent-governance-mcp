# Judge report — T-E541-01, T-E541-02 (e541-extensionless-root-path)

covers: T-E541-01, T-E541-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff

Manifest: `qa_reports/expected-red_e541-extensionless-root-path.txt` (6 entries). Actual reds in the full suite at HEAD: none.

- `S1 — waves reports OWNED_OUTSIDE_ALLOWED …` — scenario test, now green — built (red at base `8936553e`, confirmed by negative control).
- `S2 — check --cut accepts a cut touching an owned tracked root Dockerfile …` — scenario test, now green — built (red at base).
- `S3 — check does not report an owned tracked root Dockerfile … out of bounds` — scenario test, now green — built (red at base).
- `S6 — a forbidden cell listing a tracked root Dockerfile …` — scenario test, now green — built (red at base).
- `S5 — \`.\`, \`..\` and a non-ASCII span stay CUT_TOUCHES_MALFORMED_PATH …` — scenario test (parent), now green — built (red at base via its Copy subtest).
- `S5 … > the refusal carries the Copy / Strings cut.malformed.notPathToken text` — scenario test, now green — built (red at base).
- Actual reds off the manifest: none. (S4 and the other S5 subtests were green at base by design and remain green.)

## AC Execution Log

- S1 — test test/e541-extensionless-root-path.test.mjs — S1 — waves reports OWNED_OUTSIDE_ALLOWED for an owned tracked root Dockerfile outside the allowed paths — ok — pass
- S2 — test test/e541-extensionless-root-path.test.mjs — S2 — check --cut accepts a cut touching an owned tracked root Dockerfile and counts it in bounds — ok — pass
- S3 — test test/e541-extensionless-root-path.test.mjs — S3 — check does not report an owned tracked root Dockerfile changed on the lane branch as out of bounds — ok — pass
- S4 — test test/e541-extensionless-root-path.test.mjs — S4 — PROMPT_REGISTRY, an untracked LICENSE and a tracked directory scripts stay prose in owned cells and cuts (4 subtests) — ok — pass
- S6 — test test/e541-extensionless-root-path.test.mjs — S6 — a forbidden cell listing a tracked root Dockerfile puts it in the lane's forbidden set — ok — pass
- S5 — test test/e541-extensionless-root-path.test.mjs — S5 — `.`, `..` and a non-ASCII span stay CUT_TOUCHES_MALFORMED_PATH in and outside a git working tree (3 subtests) — ok — pass

Commands: `node scripts/test-lock.mjs -- npm test` (5248 pass / 3 skipped / 0 fail of 5251, exit 0); `node --test test/e500-cut-rebaseline.test.mjs test/e296-manifest-tier.test.mjs test/e541-extensionless-root-path.test.mjs` (55/55).
## 2026-12-07T11:30:41.813Z — PASS — by code-reviewer

suite-result: 5248/5251 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S6 each pinned by a CLI test; negative control at base 8936553e reproduces exactly the expected-red manifest (S1,S2,S3,S6,S5+Copy subtest), and a directory-leak mutation of trackedRootFiles is caught by S4's cut subtest. Implementation: optional trailing rootFiles on isPathToken/pathTokens/ownedPathTokens/parseManifest/validateManifest/parseCutSection/checkCut, byte-identical without it; conductor.ts/lane-launch.ts untouched; check --cut runs git ls-files only with a .git entry and a bare candidate (shim-pinned); lazy gate in check/waves is output-neutral (isBareRootCandidate is exactly the set where rootFiles can change isPathToken) and inside spec. Copy cut.malformed.notPathToken verbatim. Scope check exit 0 (16 files, 0 OUT); dist matches fresh build; npm audit high exit 0. Recommended: S4 check subtest fixture (laneRepo) tracks no scripts/ dir. Optional: test header 11 lines; ticket status:/Verification: lines left for the integrator.

