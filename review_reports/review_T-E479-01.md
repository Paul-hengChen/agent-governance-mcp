# Review — T-E479-01

covers: T-E479-01, T-E479-02, T-E479-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- `check` (tools/fanout-manifest.ts `ticketWithoutBookkeeping`) now strips `## Decisions made during the work` like `## Open question`: from its heading to the next `## ` heading or the end of the file. `ticketBookkeepingLine` names five parts. dist was rebuilt, and a fresh `npm run build` leaves the tree clean.
- `docs/lane-protocol.md` changes one line, the §3 own-ticket-file bullet. It is byte-equal to the spec string `lp.ownTicketFile`.
- `test/e471-ticket-bookkeeping.test.mjs` was rewritten in place to add E479 S1–S4. The only ticket-file change is the four `Verification:` lines, which count as implicit bookkeeping.
- Scope matches the fan-out row: the diff does not touch `tools/fanout-waves.ts`, `scripts/**` or `docs/ticket-format.md`. The `implicit lane bookkeeping:` line is unchanged. The diff adds no absolute local paths, and the served text (`docs/lane-protocol.md`) gains no bare ticket id.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — tools/fanout-manifest.ts:2228-2236 (Decisions heading sets `inWritableSection`; cleared at the next `## ` heading)
S2 — implemented — same span: the section ends at the next `## ` heading, so a line outside it is compared as ordinary content
S3 — implemented — tools/fanout-manifest.ts:2172-2173 (printed line equals `check.ticketBookkeeping`)
S4 — implemented — docs/lane-protocol.md:49 (byte-equal to `lp.ownTicketFile`)

## Correctness
No findings.
- Tests: every scenario has one named test, and its full title matches the ticket's Verification line (step 4a checked). The assertions are tight. S1 asserts exit 0 and no OUT for the ticket file, covering five variants (add, edit, remove, end of file, all five parts). S2 asserts exit 1 and OUT for the ticket file, with a `## Context` edit and with a Then line directly after the section. S3 asserts byte equality and that the line is printed directly after the byte-identical implicit line, once. S4 asserts byte equality with `lp.ownTicketFile` and checks for 五 (not 四) and for 越界.
- Negative control: I copied the tree outside the worktree and restored base `dist/tools/fanout-manifest.js`. E471 S1/S2/S5 and E479 S1/S3 fail there, so the tests detect the missing behaviour. E479 S4 is green there only because the doc change was in the copy. S2 subtest (b) would catch a wrong "section runs to end of file" implementation.
- Edge cases I checked: Decisions directly followed by `## Added during build` (the `break` runs before the section check); a `### ` subheading inside the section (still stripped, because only `## ` ends the section); Decisions directly after Open question (the heading check runs first).

## Quality
- recommended — tools/fanout-manifest.ts:2215: one doc-comment line is 138 characters, while the block wraps its other lines at about 80. Re-wrap it when this function is next edited.
- recommended — test/e471-ticket-bookkeeping.test.mjs:1-17: `agc check — comments` flags this as a long block (17 lines, limit 7). The block was already 13 lines at base, so the warning predates this change. Kept: it is the file's test header and states WHY the boundary exists. Trimming it to point at the specs is optional.
- optional — the E471 S6 title still says "names the four parts". This is intentional: the title stays byte-identical to docs/tickets/E471.md's Verification line, and its assertions still hold.

## Architecture
There is no architecture spec, and the spec states that no architect hop is needed. Layering is unchanged: one predicate and one output helper in the existing module.

## Security
No findings. The change is string comparison only. It adds no new input path, no shell construction and no secrets.

## Performance
No findings. The single-pass line scan is unchanged, and the extra cost is one string comparison per line.

## Verdict
APPROVED — S1–S4 are implemented and tested with tight assertions, the scope matches the fan-out row, and the full suite is green.

Suite: `node scripts/test-lock.mjs -- npm test` on 6a57119b, clean tree: 5063/5066 pass, 0 fail, 3 skipped. `node scripts/fanout.mjs check specs/fanout-conductor-s9.md e479 --base origin/main`: exit 0, 0 out of bounds. Possible same-model bias: the builder and the judge were both pinned to opus.
