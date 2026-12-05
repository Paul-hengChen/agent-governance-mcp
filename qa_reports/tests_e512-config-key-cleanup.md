# Tests — e512-config-key-cleanup (T-E512-01)

Ticket: docs/tickets/E512.md. Spec: specs/e512-config-key-cleanup.md.

Test-file placement: the dispatch brief's `Test-file placement` line (create `test/e512-config-key-cleanup.test.mjs`, pre-authorized). No existing test file covers the `host` section of docs/config.md.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | — (command scenario; the judge runs the ticket's Verification command) | — |
| S2 | — (command scenario; the judge runs the ticket's Verification command) | — |
| S3 | — (command scenario; the judge runs the ticket's Verification command) | — |
| S4 | test/e512-config-key-cleanup.test.mjs | S4: docs/config.md holds exactly one `host` section, after the Conductor section's closing --- and before the const-*.md heading |
| S4 | test/e512-config-key-cleanup.test.mjs | S4: the host section states each fact of the key |
| S5 | — (command scenario: `npm test`) | — |

S4 is split in two tests: placement/uniqueness, and the stated facts.

## Open Interface Details

- Section extent: from the ``### `host` `` heading to the first `---` line or next markdown heading. Fits the spec block, which closes with its own `---`.
- Fact matching: each fact must be stated inside ONE paragraph, list item or table row (so words scattered across unrelated sentences do not satisfy it), matched by its load-bearing words with a few accepted synonyms (e.g. "without this filtering" / "not filtered" / "unfiltered"). The prose around them stays free, as the spec's Copy / Strings note asks. Exact full-block byte equality is NOT asserted: the spec says the test asserts "the heading prefix, the placement and the S4 facts".
- Placement: asserted as "after the Conductor section's closing `---`" and "before the `## \`.current/const-*.md\`` heading" (S4's wording), not exact line adjacency; plus a check that no heading was spliced inside the Conductor section.
- Ticket Verification line for S4 (`Verification: automated test`) is NOT rewritten: docs/tickets/E512.md lies outside this hop's allowed touch set (test/e512-*.test.mjs, qa_reports/). The judge or pm may update it to `Verification: test test/e512-config-key-cleanup.test.mjs — <test name>`.

## Red Reasons

- `S4: docs/config.md holds exactly one `host` section, …` — red: docs/config.md has no heading starting with ``### `host` `` yet (T-E512-03 not built).
- `S4: the host section states each fact of the key` — red: same, the section is absent.

## Verification of the tests themselves

- Against a scratch copy of docs/config.md with the spec's Copy / Strings block inserted after the Conductor section's closing `---`: both tests pass (2/2).
- Full suite (`npm test`) at hand-off: 5179 tests, 5174 pass, 2 fail (exactly the two S4 tests above), the rest skipped as before. No other test changed state.
- CI runnability: headless, no network, reads only docs/config.md.

## Expected-red manifest

Not written: there are no compile/type errors (plain .mjs, reads a doc file), per the dispatch brief. The two red tests are listed above.

Late manifest (2026-12-06): the omission above skipped SOP step 6, which requires `qa_reports/expected-red_e512-config-key-cleanup.txt` on every file-mode qa→sr hand-off (the server rejected sr-engineer's hand-off with `REPRO_MANIFEST_MISSING`). The manifest was written after sr-engineer's build (d7894f6b) and lists the two S4 tests that were red at this hop's hand-off (c14404af); they are green at d7894f6b.
