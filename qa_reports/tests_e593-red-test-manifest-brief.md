# Tests — e593-red-test-manifest-brief (T-E593-01)

Ticket: docs/tickets/E593.md. Spec: specs/e593-red-test-manifest-brief.md.

## Test-file placement

Branch (a) of Constitution §2 *Conditional test writing*: the dispatch brief named `test/e593-red-test-manifest-brief.test.mjs`, creation pre-authorized. No existing test file covers the `Red-test manifest` line, so the file was created.

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | automated | `test/e593-red-test-manifest-brief.test.mjs` — `E593 S1: the template carries the manifest line — a `Red-test manifest:` line in the Dispatch Brief Template fence names both qa_reports files and delete-only tickets` |
| S2 | automated | `test/e593-red-test-manifest-brief.test.mjs` — `E593 S2: the line is for qa-engineer dispatches only — the prose sentence after the fence that names the `Red-test manifest` line contains `ONLY when` and `qa-engineer`` |
| S3 | command (judge runs) | `node --test test/context-budget.test.mjs`. The cap is re-baselined in T-E593-03, after T-E593-02. No new test. |
| S4 | command (judge runs) | `node --test test/e453-served-text-v5.test.mjs test/skill-manifest.test.mjs`. The golden is regenerated in T-E593-03. No new test. |

## Open Interface Details

- Surface under test: the `teamwork` prompt as `buildPromptForRole` serves it, from a temp workspace whose `.current/.config.json` declares `host: "claude-code"`. coord-02 is a `host:claude-code` segment, so without that config the served prompt has no Dispatch Brief Template.
- Fence location: the first four-backtick fence after `**Dispatch Brief Template**`. "Prose after the fence" means the paragraph right after the closing fence, up to the next blank line. That paragraph already holds the `cut_approved` and `Test-file placement` rules.
- S1 also checks that exactly one `Red-test manifest:` line exists and that it sits directly after the `Test-file placement:` line. This placement is a fixed constraint in the spec (Dependencies, scope-cut cell).
- S1 matches `delete-only` case-insensitively and matches the two file names as literal text, `<feature>` included. All other wording is left to the builder.
- S2 splits the paragraph into sentences on `. ` (the same splitter e43 uses). It requires one sentence that names `Red-test manifest` and contains both `ONLY when` and `qa-engineer`.

## Red Reasons

- E593 S1: the served Dispatch Brief Template fence has no line starting `Red-test manifest:` (found 0). coord-02 has not been edited yet (T-E593-02).
- E593 S2: no sentence in the prose after the fence names `Red-test manifest` yet (T-E593-02).

## Positive control

In a scratch copy (dist, content and test, with node_modules linked), a `Red-test manifest:` line was added after `Test-file placement:` with both file names and "delete-only tickets included". The sentence "The `Red-test manifest` line is likewise target-conditional — included ONLY when the dispatch target is `qa-engineer`." was added to the paragraph after the fence. With both edits, S1 and S2 pass (2/2). The copy is outside the repo and was not committed.

## Regression

`npm test`: 5405 tests, 5400 pass, 2 fail, 3 skipped, exit 1. The only failures are E593 S1 and E593 S2, and both are on the manifest. Every other test is unchanged and still passes. The suite runs headlessly (CI-runnable).

## Notes for the chain

- Ticket verification lines were NOT updated. SOP step 6 asks for `Verification: test <path> — <title>` on S1 and S2, but `docs/tickets/E593.md` is outside this hop's owned paths. Someone who owns the ticket (pm, coordinator or integrator) should replace S1's and S2's `Verification: automated test` with the test names in the map above, otherwise `scripts/check-scenario-tests.mjs` cannot link them.
- T-E593-03 (regenerate the golden and re-baseline the teamwork cap) is a later qa hop. This hop did not touch the golden or test/context-budget.test.mjs. Once T-E593-02 lands, the PM probe expects these to go red until T-E593-03: context-budget AC8, skill-manifest t-golden-byte-identity, E517 S3 and E516 S5.

## T-E593-03 — golden regen and exact teamwork cap (qa-engineer, after the T-E593-02 return)

- Test-file placement: the dispatch brief limited this hop to `test/context-budget.test.mjs` and `test/fixtures/compose-golden/skill-coordinator-monolith.txt`. Both files already exist, so they were edited in place. No new test file was created.
- Golden: `npm run build`, then `node scripts/capture-constitution-golden.mjs`. The script rewrites all 12 fixtures. Only `skill-coordinator-monolith.txt` changed (2 insertions, 1 deletion). The other 11 come out byte-identical (`git status` clean for them).
- Cap: the teamwork bundle, measured as the test measures it (design-arm constitution + SEP + claude-code coordinator body, both strips, chars/4), is 20213 ~tok, the same figure sr-engineer reported. The test title and the assertion both say 20213. One `// E593 re-baseline:` history line was added after the E574 line (+79, was 20134). The `// E517 re-baseline:` line was not touched. No other cap moved.
- Manifest: no entry was removed. The context-budget entry now carries the test's new title (`≤ 20213`). A comment records that this hop turns the four T-E593-02 re-baseline entries green.
- Targeted run: `node --test test/context-budget.test.mjs test/skill-manifest.test.mjs test/e517-coord-batch-stop-lease.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/e453-served-text-v5.test.mjs test/e593-red-test-manifest-brief.test.mjs` gives 112/112 pass, 0 fail. E517 S3 and E516 S5 pass without edits, because they re-measure the bundle and read the cap.
- S3 / S4 (command scenarios, judge runs): both commands are green at this commit.
