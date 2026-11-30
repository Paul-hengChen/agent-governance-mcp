# Review — T-E469-01

covers: T-E469-01, T-E469-02, T-E469-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- `prompts/build.ts` replaces `<agc install>` with the serving install root (`path.dirname(CONTENT_DIR)`) in the composed constitution and skill, after the text transforms; the handoff state block is not substituted.
- `tools/fanout-manifest.ts`: with the key unset, `render` swaps `LANE_PROTOCOL_POINTER` (through `replaceLanePointer`, template kept on no single match) for the same sentence naming `<install>/docs/lane-protocol.md`; with the key set, `<generic>` is always absolute (the same-checkout relative shortcut is gone).
- Tests: new `test/e469-install-path.test.mjs` (S1–S5) and stand-in re-pins in 10 owned tests; 4 `build-full-*` goldens moved only `<agc install>` -> `<AGC_INSTALL_ROOT>`; `docs/config.md` describes both key states.
- Diff stays inside the ticket's allowed paths plus lane bookkeeping and the e469 spec / qa reports; no forbidden file touched.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — prompts/build.ts:45-50, :481, :511; test S1 green
S2 — implemented — INSTALL_ROOT derived from the module location (prompts/build.ts:45); test S2 green on a temp copy
S3 — implemented — tools/fanout-manifest.ts:193, :1837-1841, :1867; test S3 green (temp install, install = primary, install without the file, CLI)
S4 — implemented — tools/fanout-manifest.ts:1691-1694; test S4 green (temp install, install = primary, CLI)
S5 — implemented — the 4 goldens hold `<AGC_INSTALL_ROOT>`; test S5 green

## Correctness
- Tests: each scenario has one named test in the file its Verification line names, and the full titles match. Negative control (run in a copy of `origin/main` outside the worktree with the new test file): S1–S4 fail on the old code. S5 passes on the old code by design, because it guards the goldens; after a local path was injected into one golden in the copy, S5 fails. The assertions are tight: S1 maps the root back to the placeholder and requires byte equality with the raw composed constitution and skill.
- Re-pins only add the stand-in normalisation, and none of them loosens an assertion. `e289` AC-E289-8 accepts either spelling of a symlinked install root (as given or realpath). That is a disjunction, but both forms are absolute and the relative form is asserted absent. Acceptable.
- `e343` stays green and unedited: `LANE_PROTOCOL_POINTER`, `replaceLanePointer` and the two-layer guard are unchanged; with the key unset, a template that holds the pointer 0 or 2 times renders unchanged and raises no `LANE_PROTOCOL_ABSENT`.
- No findings.

## Quality
- `recommended` — prompts/build.ts:502-510: the existing comment still calls `tools/role.ts switchRole()` "the mirror call site", but that site now differs (no placeholder fill). Spec *Out of Scope* covers this and it is logged as `E469-NEW-1` in `.current/e469/pending-tickets.md`. A clause saying so would keep the comment accurate.
- `agc check — comments` warnings touching the diff: prompts/build.ts:502 long-block (9 lines; this diff adds 2 lines to an existing 7-line block). Kept: the 2 lines state the state-block exclusion, which is a WHY. `test/e469-install-path.test.mjs:1` long-block (13-line header). Kept: it is the test file's contract and stand-in convention, and the re-pinned tests point to it. `test/context-budget.test.mjs` high-ratio was already present and this diff adds 2 comment lines. None of these blocks approval.

## Architecture
No architecture spec. The spec named `PROJECT_ROOT`; the code uses `path.dirname(CONTENT_DIR)`. That is the same directory in the checkout and in the compiled `dist/` layout, and it names the install root rather than `dist/`, so it is a sound refinement. `composeConstitution` is unchanged, so the monolith goldens do not move. No new error code, gate or server write.

## Security
No findings. The install root comes from `import.meta.url`, not from input. The absolute path is written only into served or rendered text; no tracked file holds a local path or username (`git diff origin/main...HEAD` was grepped for `/Users/` and the username, with no hits).

## Performance
No findings. One `split/join` per composed prompt and one `replaceLanePointer` per render.

## Verdict
APPROVED — all five scenarios are built and tested (S1–S4 confirmed red on the old code), the full suite is green with 0 fail, `dist/` matches a fresh build, and the forbidden files and seams are untouched.

### Process observation (not a code defect)
pm (spec *Probe*) and qa reported reverting temporary `dist/` probes with `git checkout`, which Constitution §6 forbids. No residue: after `npm test` prebuild the tree shows only the lane `.current/e469/` handoff/dispatch writes, there are no untracked files, and the committed `dist/` equals the fresh build.
