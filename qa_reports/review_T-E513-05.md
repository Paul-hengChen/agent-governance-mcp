# Review — T-E513-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-06T03:18:29.746Z — PASS — by code-reviewer

suite-result: 5242/5245 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E513 PASS. S1-S12 each have a ticket-named test that drives the public CLI with byte-exact or exit-code assertions. Negative controls run through agc trial itself turned S3/S4 (finally rmSync removed) and S10 (rule removed) red. The scope against merge-base 6d197e09 sits entirely in allowed paths and the e513 owned column. The E513.md edits are the allowed-paths addition (human Decisions row), Open question/Decisions and the Verification names. The integrator constraints hold (e455 green, init/pr-host usage byte-identical, CLAUDE.md row after pr-host), the e428 old hash is kept in a comment, the build gives no dist diff, there is no shell rm and no `any`. All Copy strings are byte-exact. All 20 expected-red entries are green, with no red off the manifest. S13 --run exit 0 (183 named tests in 43 done tickets after status done). Recommended: --run decides exit only from named tests, which meets S9 as written; S13's 'no test fails' was verified by the full suite. The E511 full-suite lines no longer catch un-named reds (the old && did), a possible pm follow-up. Separately, insideCopy does not resolve committed directory symlinks. Optional: three long file-header comments (kept); repeated value options are rejected with usage but undocumented. No required findings.

