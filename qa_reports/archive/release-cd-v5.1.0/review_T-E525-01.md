# Judge report — T-E525-01 (e525-doc-reads-install-scans)

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e525-doc-reads-install-scans.txt` has no entries (comments only). The run of the seven owned files had 0 actual reds (135/135). The full `npm test` run had 0 reds (see the AC Execution Log). No differences to disposition.

## AC Execution Log
- S1 — command node -e "…scripts/check-doc-reads.mjs over the seven owned files…" (ticket Verification line, verbatim) — exit 0 — pass
- S2 — command node -e "…node --test over the seven owned files…" (ticket Verification line, verbatim) — exit 0; tests 135, pass 135, fail 0 — pass

Negative control for S1: `git show main:test/e504-hyphen-ticket-id.test.mjs` copied into a temp test file and run through `scripts/check-doc-reads.mjs` exits 1 (`docs/install.md`). The temp file was removed and the tree is clean.
S2 second half (assertions that read no document are byte-unchanged): confirmed from `git diff main...HEAD -- test/`. Every `+` line is a header comment, and no surviving `test(` block is touched.
- full suite — npm test — exit 0; tests 5358, pass 5355, fail 0, skipped 3 — pass
## 2026-12-07T05:46:04.250Z — PASS — by code-reviewer

suite-result: 5355/5358 passed (server-recorded from qa_suite_result; command: npm test)

APPROVED. The diff deletes exactly the 11 tests the ticket lists: lifecycle AC27/AC28, e234 AC16/AC17, e258b AC14 (both AC14b tests kept), e259 AC27, e444 AC15, e447 AC12/AC20, e504 S6. The only other removals are their sole-use constants and import (e259 installPara/configRow/scannedExtensions; e447 sectionLines/DOC_*/KNOWLEDGE_FINISH_*). Every helper still used elsewhere is kept. In test/, the only added lines are nine header-comment lines. The spec allows header comments that describe only a deleted test to go, so these are in scope. Leftover range labels (AC1-AC29 and similar) are spec references; optional finding, no change needed. Every surviving test is byte-unchanged, and no surviving title names a document. Edits are confined to the seven owned files plus lane bookkeeping. S1 verbatim exit 0; negative control on main's e504 file exits 1. S2 verbatim exit 0, 135/135. Full npm test exit 0: 5355 pass, 0 fail, 3 skipped, of 5358. Expected-red manifest empty, 0 reds.

