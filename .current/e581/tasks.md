<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E581-01 [P2] E581 S1, S2 (specs/e581-fanout-cat-file-batch.md): qa-engineer writes test/e581-fanout-cat-file-batch.test.mjs (S1 expected red; S2 golden captured from the pre-change build) | depends_on: none
- [ ] T-E581-02 [P2] E581 S1, S2 (specs/e581-fanout-cat-file-batch.md): sr-engineer reads ticket files through at most one git cat-file --batch per revision (branch, merge-base) in tools/fanout-manifest.ts and rebuilds dist/tools/fanout-manifest.{js,js.map,d.ts,d.ts.map} | depends_on: T-E581-01
