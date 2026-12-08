# Review — T-E474-01 (e472-question-relay)

covers: T-E474-01, T-E474-02, T-E474-03, T-E474-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- E474 question relay: integrator SOP *Output* line gains the in-place `sop.output.question` sentence (S1); `tools/conductor.ts` adds `CONDUCTOR_OUT.waiting` + `findQuestions` and prints one waiting line per `type: question` message at index >= `reportFloor` on `conductorCheck`'s alive branch (S2); conductor SOP Loop step 2 gains the in-place `sop.watch.question` sentence (S3).
- Scope: E474 commits 71994434..HEAD touch only E474's allowed paths plus lane bookkeeping (`specs/e472-question-relay.md`, `.current/e472/**`, `qa_reports/`, `docs/tickets/E474.md` Verification lines). The `docs/tickets/E476.md` / `specs/fanout-conductor-s9.md` deltas in the range arrive via the main merge 3dc91d81 (PR #233 ruling), not E474 work; 0975e136 / 9e19e613 are the stop/resume pair, net only E474/E476 bookkeeping.
- Re-pins as ruled: `test/e428-tracker-mirror.test.mjs` changes only `BASE[IN_FILE].sha` + its re-pin comment; `test/fixtures/e466/skill-conductor.expected.md` follows the new SOP byte for byte; no `test/e466-*.test.mjs` file changed.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — content/skill-integrator.md:267 (verbatim `sop.output.question` after the anchor; 269 lines kept)
S2 — implemented — tools/conductor.ts:59 (`CONDUCTOR_OUT.waiting`), :193-203 (`findQuestions`), :411-413 (alive-branch loop)
S3 — implemented — content/skill-conductor.md:15 (verbatim `sop.watch.question` after the anchor; 41 lines kept)

## Correctness
No required findings.
- Tests: one test per scenario in `test/e474-question-relay.test.mjs`, each titled exactly as the ticket's Verification line names it (step 4a holds). S1/S3 read the composed prompts (install root filled) and the raw files, with exact-string checks; S2 uses `deepEqual` on the full stdout list against the spec's example line, plus control (no question → `[OK]` only), read-only bytes, repeat, whitespace collapse + index fallback for a missing `seq`, a pre-`reportFloor` question ignored, and no waiting line once the window is gone. Assertions would fail on a wrong result.
- `findQuestions` matches the build contract: trimmed `type` header, `index >= floor` (with `Math.max(0, floor)`), file order, `seq` header trimmed else 1-based index, body whitespace collapsed, `—` on empty.
- The SOP send command is valid against `scripts/mailbox-watch.mjs`: `question` is in `MESSAGE_TYPES`, `--from integrator` is accepted, and `--re "question"` is a short topic kept verbatim by `normalizeRe`.
- recommended: the integrator sentence puts the question inside `--body "<the question>"`; a question holding a double quote or `$` needs shell escaping by the integrator. Report-only, same shape as the existing wave-done send line.

## Quality
No findings. Naming follows the neighbouring `CONDUCTOR_OUT` lines and `findWaveDoneReport`.
Comment check (5d), `agc check — comments` warnings touching the diff, both kept:
- `test/e474-question-relay.test.mjs:1` long-block 13 lines — kept: the WHY header mapping S1–S3 is the same convention the lane's already-PASSed e472/e473 test headers use.
- `test/e428-tracker-mirror.test.mjs` re-pin history block — kept: the re-pin comment line is required verbatim by the spec's re-pin ruling.
`findQuestions` carries a one-line doc comment; no other comment added.

## Architecture
No architecture spec for this feature. The change stays inside `tools/conductor.ts` (core), reuses `parseMailboxMessages` / `conductorPaths`, and `scripts/conductor.mjs` is untouched. `dist/tools/conductor.*` matches a fresh `npm run build` (no diff after rebuild); `tsc --noEmit` 0 errors; no `any`.

## Security
No findings. `check` only reads the mailbox and prints the collapsed body to stdout; no shell, path or state write from message content. Served SOP text: no bare ticket id, no repo-only path (`<agc install>/scripts/mailbox-watch.mjs` install form), no `scripts/conductor.mjs` in the integrator SOP. Evidence files carry no absolute local paths.

## Performance
No findings. One extra synchronous read + parse of `to-lane.md` per `check` on the alive branch; linear in message count.

## Verdict
APPROVED — S1–S3 implemented verbatim per the spec Copy and build contract, tests are tight, suite green with no off-manifest red.
