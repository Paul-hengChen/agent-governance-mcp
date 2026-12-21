<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E640-01 [P1] qa-engineer: apply E640 per-file actions to e435, e438, e440, e441, e443b-config-ancestry; drop orphans; node --test each | depends_on: none
- [ ] T-E640-02 [P1] qa-engineer: apply E640 per-file actions to e443b-served-text, e443b-window, e445 (BASE_SOP removal, S4), e448, e449; drop orphans; node --test each | depends_on: none
- [ ] T-E640-03 [P1] qa-engineer: apply E640 per-file actions to e453, e465, e466 (:132 compare with PROMPT_REGISTRY.length, keep :118, S3), e476, e481; drop orphans; node --test each | depends_on: none
- [ ] T-E640-04 [P1] qa-engineer: apply E640 per-file actions to e489, e492, e497, e498, e499; drop orphans; node --test each | depends_on: none
- [ ] T-E640-05 [P1] qa-engineer: apply E640 per-file actions to e509, e516, e517 (keep S3 :100), e543, e557 (leave :290 bundle cap untouched); drop orphans; node --test each | depends_on: none
- [ ] T-E640-06 [P1] qa-engineer: apply E640 per-file actions to e562, e591, e592, e607; drop orphans; node --test each; then run command scenarios S2–S4 across all owned files | depends_on: T-E640-01, T-E640-02, T-E640-03, T-E640-04, T-E640-05
- [ ] T-E640-07 [P2] sr-engineer: confirm nothing to build (test-only ticket), run npm test (S1) | depends_on: T-E640-01, T-E640-02, T-E640-03, T-E640-04, T-E640-05, T-E640-06
