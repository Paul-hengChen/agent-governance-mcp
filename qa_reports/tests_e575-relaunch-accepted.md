# Tests — e575-relaunch-accepted (qa-engineer)

Ticket: docs/tickets/E575.md (S1–S6). Spec: specs/e575-relaunch-accepted.md (Copy / Strings frozen verbatim).
Placement: dispatch brief's `Test-file placement` line — created `test/e575-relaunch-accepted.test.mjs` (pre-authorized);
re-baselined `test/e550-relaunch-after-sendback.test.mjs` (REF.stopped) and `test/e465-config.test.mjs` (HEADER_RELAUNCH).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e575-relaunch-accepted.test.mjs | S1 — an accepted ticket's lane is relaunched |
| S2 | test/e575-relaunch-accepted.test.mjs | S2 — the acceptance prefix is a whole id followed by a colon or a space |
| S3 | test/e575-relaunch-accepted.test.mjs | S3 — no acceptance row, no relaunch |
| S4 | test/e575-relaunch-accepted.test.mjs | S4 — another stopped ticket keeps the refusal |
| S5 | test/e575-relaunch-accepted.test.mjs | S5 — the integrator SOP names the acceptance relaunch |
| S6 | command (code-reviewer runs it): `grep -n '待人工驗收' docs/lane-protocol.md \| grep -q -- '--relaunch'`; plus frozen-literal test `S6 — the lane protocol names the acceptance relaunch` (green at write time: it checks the spec's literal, not the document — tests never read documents) |
| regression | test/e550-relaunch-after-sendback.test.mjs | relaunch refusal 5: a lane with a stopped ticket (REF.stopped → e575.ref-stopped) |
| regression | test/e465-config.test.mjs | S7: the launcher's usage line and script header name --wake-weekly and --close-finished (HEADER_RELAUNCH → e575.header-relaunch; ordering asserts unchanged) |

Guards left unchanged and green: test/e550-rules-text, test/e552-rules-text, test/e425-stop-ticket-batch.
Floors (wc -l, check:agent-map) are for code-reviewer; not tested here.

## Open Interface Details

- Prompt = `renderPrompt(m, lane, { batch: true, base: <recorded baseSha>, primary })` (no `skipTickets`, as the e550
  relaunch renders), one blank line, then e575.accept-paragraph. Reason: spec says "render with `rec.baseSha`" beside the
  relaunch path, and names no ticket filtering.
- `${tickets}` in e575.accept-paragraph joined like e575.out-accepted (`, ` in 票 order); `${manifestAbs}` = real path of
  the primary's manifest (as the e552 ruling paragraph).
- Record marker field name is NOT pinned; only its effect is asserted (record `running` after the old final report was
  polled; the new lane report finishes it, exit 0).
- S4 also covers a lane where the question-stopped ticket has its own `驗收` row: still refused (its stop is not
  `awaiting manual verification`), per the spec's "every stopped ticket is exactly `stopped — awaiting manual verification`".
- S3 also covers a `type: reply` to the last report: still the stopped refusal.

## Red Reasons

- S1 — relaunch() has no acceptance branch: refused with the old refRelaunchStopped text.
- S2 — same: the colon and space rows are refused; (third case would also mismatch on the old refusal text).
- S3 — refRelaunchStopped still reads the old text (e575.ref-stopped).
- S4 — refRelaunchStopped still reads the old text (e575.ref-stopped).
- S5 — content/skill-integrator.md has no e575.sop-accept paragraph.
- e550 relaunch refusal 5 — re-baselined to e575.ref-stopped; code still has the old text.
- e465 S7 header — re-baselined to e575.header-relaunch; scripts/lane-launch.mjs:7 still the e550 text.

S6 frozen-literal test is green at write time (it pins the spec literal); the document is checked by the S6 command.
CI runnability: all tests headless (stand-in driver / fake clock), `node --test` only.
