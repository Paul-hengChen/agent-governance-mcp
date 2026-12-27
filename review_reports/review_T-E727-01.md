# Review — T-E727-01

covers: T-E727-01, T-E727-02, T-E727-03, T-E727-04, T-E727-05, T-E727-06

## Summary
Adds a tmux implementation of the five window actions in `tools/window-tmux.ts`, its tests on real tmux, the step `Install tmux` in both workflows and two document lines. No defect was found in the driver; two behaviours that the ticket decides have no test that fails when they break. Of 44 wrong variants of the built driver 36 turned a test red and 8 did not (the judge report says 43 and 35, a miscount).

## AC Completeness
S1 — implemented — tools/window-tmux.ts:64-73
S2 — implemented — tools/window-tmux.ts:41-47, tools/window-tmux.ts:81
S3 — implemented — tools/window-tmux.ts:21, tools/window-tmux.ts:52
S4 — implemented — tools/window-tmux.ts:75-80
S5 — implemented — tools/window-tmux.ts:78
S6 — implemented — tools/window-tmux.ts:79
S7 — implemented — tools/window-tmux.ts:74
S8 — implemented — tools/window-tmux.ts:32, tools/window-tmux.ts:81
S9 — implemented — tools/window-tmux.ts:20, tools/window-tmux.ts:28
S10 — implemented — tools/window-tmux.ts:41-47, tools/window-tmux.ts:59-60
S11 — implemented — tools/window-tmux.ts:82
S12 — implemented — tools/window-tmux.ts:51
S13 — implemented — tools/window-tmux.ts:63-83
S14 — implemented — test/e727-tmux-driver.test.mjs:69
S15 — implemented — .github/workflows/ci.yml:33, .github/workflows/release.yml:98
S16 — implemented — CONTRIBUTING.md:19, docs/architecture.md:451
S17 — implemented — test/e427-ci-wiring.test.mjs:23
S18 — implemented — test/e405-release-workflow.test.mjs:205
S19 — implemented — tools/window-tmux.ts:69
S20 — implemented — tools/window-tmux.ts:70
S21 — implemented — tools/window-tmux.ts:50-53
S22 — implemented — tools/window-tmux.ts:67
S23 — implemented — tools/window-tmux.ts:41-47
S24 — implemented — tools/window-tmux.ts:74
S25 — implemented — tools/window-tmux.ts:70
S26 to S31 (added to the ticket after the spec) — implemented — tools/window-tmux.ts:4, tools/window-tmux.ts:21-24, tools/window-tmux.ts:50-51

## Correctness
required — tools/window-tmux.ts:77 — test defect: no test types a text that is the name of a tmux key. With `-l` taken out of `send-keys`, all 26 tests stay green, but on real tmux the texts `Enter`, `Up`, `C-c` and `Space` then arrive as a carriage return, an escape sequence, an interrupt and a blank. The ticket decides that a text arrives byte for byte. The driver as built delivers all four as text. Needed: an added scenario and its test with such texts (`Enter` and `C-c` at least).
required — tools/window-tmux.ts:66-67 — test defect: the last shell and the missing home directory have no test. The ticket decides `/bin/sh` last, when the caller has no `SHELL` and the account gives none; with `|| "/bin/sh"` taken out every test stays green. The same holds for the home directory of the account, for `/`, and for the `try` around the account lookup, which extend "in the caller's home directory" to a caller without `HOME`. The test report says that a test cannot make an account without a shell, but it can: replace `os.userInfo` with `mock.method` and call `syncBuiltinESMExports()`, as `test/e209-test-lock-publish.test.mjs` and `test/e312-read-path-race.test.mjs` do for other built-in functions. Tried that way, the driver answers `/bin/sh` for an account without a shell and for one that cannot be read, and opens in the account's home directory, then in `/`. Needed: an added scenario and its test for an account without a shell, an account that cannot be read, and a caller without `HOME`.
recommended — test/e727-tmux-driver.test.mjs:316 — no refused id has something before `agc-`: with the `^` of the form taken out, S9 stays green. An id such as `xagc-3f9c12ab` closes it.
recommended — tools/window-tmux.ts:42 — the ticket ties the three answers for "gone" to exit status 1; with that check taken out every test stays green. tmux itself gives no such case, so nothing goes wrong today.
optional — tools/window-tmux.ts:69 — a home directory or a `SHELL` whose name ends with `;` cuts the tmux command there, and `open` then fails with an error. Only the command and the texts are guarded.
optional — test/e727-tmux-driver.test.mjs:330 — the case of a tmux that cannot be found accepts any error; the code `ENOENT` would say which.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the driver needs no change that this review found, but typing a text literally and the fallbacks of the shell and the home directory can break without a red test.

## Round 2 — APPROVED — by code-reviewer

### Summary
Since round 1 the scenarios S32, S33 and S34 and their three tests were added; the driver, its built files and the tests of round 1 are unchanged. Both required findings of round 1 are closed. Of 21 wrong variants of the built driver tried in this round 19 turned a test red; the other two are the two recommended findings below. The citation check of `docs/agent-map.md` still names lines 184 and 185 alone, and line 174 is moved by the same workflow step; the integrator corrects all three after the merge, within the same pull request, and this lane may not edit that file, so they are no finding here.

### AC Completeness
S1 to S31 — implemented — as in round 1, the driver is unchanged
S32 — implemented — tools/window-tmux.ts:77
S33 — implemented — tools/window-tmux.ts:36-38, tools/window-tmux.ts:67
S34 — implemented — tools/window-tmux.ts:36-38, tools/window-tmux.ts:52, tools/window-tmux.ts:66

### Correctness
Closed: a text that is the name of a tmux key. Without `-l` for every text, for `Enter` alone, and with `0x41` sent as a key code, S32 is red and no other test.
Closed: the last shell and the missing home directory. Each fallback taken out, an empty value of the account kept, the driver's own `SHELL` or `HOME` taken, a `HOME` added to the call, and an account that cannot be read not caught: S33 or S34 is red each time.
recommended — test/e727-tmux-driver.test.mjs:331 — still open from round 1: no refused id has something before `agc-`; without the `^` of the form every test stays green.
recommended — tools/window-tmux.ts:42 — still open from round 1: without the check of exit status 1 every test stays green. tmux itself gives no such case.
optional — tools/window-tmux.ts:69 — still open from round 1: a home directory or a `SHELL` whose name ends with `;` cuts the tmux command there.
optional — test/e727-tmux-driver.test.mjs:345 — still open from round 1: the case of a tmux that cannot be found accepts any error; the code `ENOENT` would say which.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — every scenario is implemented and has a test that fails when its outcome is wrong, and no required finding is open.
