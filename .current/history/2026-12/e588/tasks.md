<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E588-01 [P0] qa-engineer: no new test file (S1-S4 are ticket command verifications; test/** forbidden); write qa_reports/expected-red_e588-doc-git-show.txt with zero entries and a # line stating no expected reds; record the testing decision in qa_reports/ | depends_on: none
- [x] T-E588-02 [P0] sr-engineer: rewrite docs/agent-map.md lines 138-140 to git show 8b5ab4ed/6dc9abe9/8f308947 citations per spec Copy / Strings map.138-140, line count and positions unchanged (S1, S2; verify S1 command + npm run check:agent-map) | depends_on: T-E588-01
- [x] T-E588-03 [P0] sr-engineer: delete spec pointers and reword sentences in docs/architecture.md (254, 285), docs/qa-flow-enforcement-architecture.md (5, 193, 588, 748-749), docs/schema-versions.md (4-5) per spec Copy / Strings; keep architecture.md:280 specs/PRD.md (S3, S4; verify S3 command + npm run build) | depends_on: T-E588-01
