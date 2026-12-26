# Review — T-E722-01

covers: T-E722-01, T-E722-02, T-E722-03, T-E722-04, T-E722-05, T-E722-06, T-E722-07

## Summary
Shorter field descriptions of `tw_update_state`, a `settings` field in `launchOptions`, a directory list in `CLAUDE.md`, the watermark line and the hook's model hint (32 files against the base); scope is S1 to S17 of ticket E722.

## AC Completeness
S1 — implemented — tools/registry.ts:559-726; 13,431 characters as served, 16,717 at the base
S2 — implemented — tools/registry.ts:559-726; every code a description named at the base is still in it
S3 — implemented — tools/registry.ts:559-726
S4 — implemented — docs/architecture.md:141-157
S5 — implemented — CLAUDE.md:57-82, docs/architecture.md:406; the moved list is byte-identical to the 97 lines at the base
S6 — implemented — templates/agent-adapters/claude.md:16, templates/agent-adapters/codex.md:12, templates/agent-adapters/antigravity.md:12
S7 — implemented — bin/agent-governance-context.mjs:173-175
S8 — implemented — CLAUDE.md:211, AGENTS.md:12, .antigravityrules:12
S9 — implemented — tools/config.ts:171-184, tools/lane-launch.ts:701; its test is loose, see Correctness
S10 — implemented — tools/config.ts:171, tools/lane-launch.ts:701; its test is loose, see Correctness
S11 — implemented — tools/config.ts:176-181, tools/lane-launch.ts:701
S12 — implemented — tools/config.ts:173
S13 — implemented — tools/config.ts:178-179
S14 — implemented — docs/config.md:402-440, docs/config.md:603
S15 — implemented — docs/agent-map.md; the eight moved citations give the same lines as at the base
S16 — implemented — test/e617-hook-install-root.test.mjs:56-59
S17 — implemented — the patch folder is not tracked, the record is

## Correctness
required — test/e722-launch-settings.test.mjs — test defect: no scenario and no test covers a settings key longer than 64 characters. The ticket's Context decides it (such a key is named without its text), `docs/config.md:436` promises it and `tools/config.ts:66` builds it. With the limit taken out of the built parser in a scratch copy (`{1,64}` replaced by `+`), all five tests of the file still pass. Append a scenario under `## Added during build` with its `Added:` and verification lines, and test both sides of the limit: a key of 64 allowed characters is named with its text, one of 65 as `a key of launchOptions.<kind>.settings`.
required — test/e722-launch-settings.test.mjs:48, test/e722-launch-settings.test.mjs:54 — test defect: S9 and S10 say that nothing is written to standard error, but both tests look only at the lines that hold `launchOptions` (`optionLines`, line 10). With one more line written to standard error each time the conductor opens a window, in a scratch copy, both tests still pass. Compare the whole `err` of each window with the empty list in these two tests; tried in a scratch copy, that passes with the code as built.
recommended — test/e722-served-texts.test.mjs:92 — the second loop of the S7 test takes `AGC_DEFAULT_SKILL` from the environment: with `AGC_DEFAULT_SKILL=full` exported the test fails although the hook is right. Pass `lite` there. One earlier test of the hook, in `test/compose-equivalence.test.mjs`, depends on the variable in the same way.

No defect was found in the implementation. The parser was also tried with the keys `__proto__`, `constructor`, `toString` and one with a line break: none reaches the command, and each is named on standard error as the guide says. Apart from descriptions, the schema of all 13 tools is identical to the base; 14 of the 26 descriptions of `tw_update_state` differ, as the ticket says.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the implementation meets S1 to S17, but one behaviour that the ticket decides has no test and two tests would pass on a result that their scenarios rule out.

Notes: sr-engineer and this review ran on the same model tier, so shared blind spots are possible. Line coverage of the whole suite was not measured; the lines added to `tools/config.ts` and `tools/lane-launch.ts` are run by the tests of S9 to S13.

## Round 2 — APPROVED — by code-reviewer

### Summary
Since round 1 only two test files, the ticket (S18 under *Added during build*) and the test author's report changed; no source, template, `dist/` or `content/` file did. The whole diff against the base was read again.

### Findings of round 1
- Length limit of a settings key: closed. S18 is in the ticket with its `Added:` and verification lines, and `test/e722-launch-settings.test.mjs:113` tests both sides of the limit. In a scratch copy of the build the test fails with the limit removed, set to 63 and set to 65.
- S9 and S10 on standard error: closed. `test/e722-launch-settings.test.mjs:48` and `:54` compare the whole of it with the empty list. With one more line written by the launcher or by the conductor, in a scratch copy, both fail.
- S7 and the shell's `AGC_DEFAULT_SKILL`: closed. With `AGC_DEFAULT_SKILL=full` exported, all tests of `test/e722-served-texts.test.mjs` pass.

### AC Completeness
S1 to S17 — implemented — at the places round 1 lists; checked again: 13,431 characters as served, 14 of 26 descriptions of `tw_update_state` changed and nothing else in the schemas of the 13 tools, the moved file list identical to the base, `CLAUDE.md` unchanged outside `## Layout` and the watermark line.
S18 — implemented — tools/config.ts:66, tools/config.ts:179

### Correctness
optional — test/e722-launch-settings.test.mjs:80 — the S11 test reads only the lines of standard error that hold `launchOptions`, so the text of a key with a space or an escape sequence on some other line would pass it. S18 compares the whole of standard error for a key that takes the same branch of the parser, so the behaviour is held.

Eight more changes to the built parser and command builder were tried in scratch copies (any key kept, any value kept, keys not named, keys named with their text, `permissions` of the caller first, and others); each makes at least one test of S9 to S18 fail.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — S1 to S18 are implemented and held by a test or a command, and every finding of round 1 is closed.

Notes: sr-engineer and this review ran on the same model tier, so shared blind spots are possible. Line coverage was measured with a part of the suite only (the launcher, conductor and config tests): 81 % of `config.js`, 76 % of `lane-launch.js`, 87 % of `registry.js` under `dist/tools/`; every line this change adds to the first two is run.
