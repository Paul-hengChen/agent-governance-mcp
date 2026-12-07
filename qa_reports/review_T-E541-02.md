# Review — T-E541-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-07T11:30:41.813Z — PASS — by code-reviewer

suite-result: 5248/5251 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S6 each pinned by a CLI test; negative control at base 8936553e reproduces exactly the expected-red manifest (S1,S2,S3,S6,S5+Copy subtest), and a directory-leak mutation of trackedRootFiles is caught by S4's cut subtest. Implementation: optional trailing rootFiles on isPathToken/pathTokens/ownedPathTokens/parseManifest/validateManifest/parseCutSection/checkCut, byte-identical without it; conductor.ts/lane-launch.ts untouched; check --cut runs git ls-files only with a .git entry and a bare candidate (shim-pinned); lazy gate in check/waves is output-neutral (isBareRootCandidate is exactly the set where rootFiles can change isPathToken) and inside spec. Copy cut.malformed.notPathToken verbatim. Scope check exit 0 (16 files, 0 OUT); dist matches fresh build; npm audit high exit 0. Recommended: S4 check subtest fixture (laneRepo) tracks no scripts/ dir. Optional: test header 11 lines; ticket status:/Verification: lines left for the integrator.

