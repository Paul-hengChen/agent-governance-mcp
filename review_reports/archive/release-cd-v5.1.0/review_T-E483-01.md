# Review — T-E483-01

covers: T-E483-01, T-E483-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- T-E483-01 (qa-engineer): new `test/e483-quoted-test-names.test.mjs` with one test per ticket scenario S1–S3, plus fixtures `test/fixtures/e483/quoted-names.mjs` (the five named tests) and `test/fixtures/e483/done-ticket.md` (a valid done ticket naming the quoted test).
- T-E483-02 (sr-engineer): `scripts/scenario-results-node.mjs` gains `testName(element)`, which turns each `&quot;` back into `"` after the existing single decode, used for the `testcase` name and the nested `testsuite` name only (ruling R1).
- Scope: every changed file sits inside the ticket's allowed paths or lane bookkeeping; the two e427 tests are unchanged and green.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — scripts/scenario-results-node.mjs:93-95, :107, :112; test S1 in test/e483-quoted-test-names.test.mjs:62
- S2 — implemented — single decode untouched (scripts/scenario-results-node.mjs:28-36, :81); test S2 at test/e483-quoted-test-names.test.mjs:71
- S3 — implemented — end-to-end via scripts/check-scenario-tests.mjs default adapter; test S3 at test/e483-quoted-test-names.test.mjs:79

## Correctness
Tests vs scenarios:
- S1: the real Node junit reporter runs the fixture (`--test-reporter=./scripts/scenario-results-node.mjs`), `readResults` reads it, and the test asserts each of the three exact titles is present plus no title keeps `&quot;`. Fails on the base code (titles hold `&quot;`), as the expected-red manifest records.
- S2: asserts the exact titles `a 'single' <lt> >gt & amp` and `plain &amp; literal`. The second title is the double-decode guard: a second full decode would yield `plain & literal` and fail it. Green on base by design (ticket says so).
- S3: copies the done-ticket fixture (precondition-checked as valid via `parseTicketFile` and naming the quoted title), runs the real reporter, runs the checker with its default adapter, asserts exit 0 and the exact ok summary line. Accepted the open interface detail in `qa_reports/tests_e483-quoted-test-names.md` (the checker prints no per-test line on success).
- Assertions are on the public interface (`readResults`, the checker CLI), exact-string, and not loose. Verification lines are `automated test`, so step 4a's named-test check does not apply.

Implementation:
- R1 asks for the `&quot;` → `"` step on the `testcase` name and the `testsuite` name a nested title is built from; `testName` is applied at exactly those two sites (scripts/scenario-results-node.mjs:107, :112) and `attrs.name` is read nowhere else (grep). `classname` and all other attributes keep the single decode.
- The single decode in `parseXml` is unchanged, so `&amp;amp;` still reads back as `&amp;` (S2). The known limitation (a literal `&quot;` in a name reads back as `"`) is the ruled-by-design limitation.
- No findings.

## Quality
No findings. `testName` is small, named for what it returns, and replaces two `?? ""` reads with one helper. The added comment (scripts/scenario-results-node.mjs:92) states why the extra step exists in one line; no `agc check — comments` concern. Test file follows the e427 test conventions (real reporter, `cleanEnv`, temp dir cleaned in `after`).

## Architecture
No architecture spec for this feature. The change stays inside `readResults`' collector, as the ticket and spec prescribe; `scripts/check-scenario-tests.mjs` and CI config are untouched (out of scope per spec).

## Security
No findings. No new input crosses a trust boundary; a fixed-string `replaceAll` on parsed attribute text; no secrets.

## Performance
No findings. One linear `replaceAll` per name attribute; no hot path, no complexity change.

## Verdict
APPROVED — tests cover S1–S3 exactly through the real reporter and the checker, and the fix applies R1 to exactly the two `name` sites with the single decode otherwise unchanged.

- optional: the ticket's `Verification:` lines say `automated test`; once a later ticket may edit `docs/tickets/**`, rewriting them to `test test/e483-quoted-test-names.test.mjs — <title>` (titles listed in `qa_reports/tests_e483-quoted-test-names.md`) would let the CI scenario check pin them.
- optional: Node 20 was not run locally; CI's matrix covers it.
