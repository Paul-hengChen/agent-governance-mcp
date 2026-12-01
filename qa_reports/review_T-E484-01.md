# Judge report — T-E484-01

covers: T-E484-01, T-E484-02, T-E484-03

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Expected-Red Diff: skipped (no manifest). No `qa_reports/expected-red_e484-cross-spawn.txt` exists: the lane adds no test file (`qa_reports/no-new-test_e484-cross-spawn.txt`). Actual suite reds: none (`# fail 0`), so there is no red off a manifest.

## AC Execution Log
- AC1 — `node -e 'const p=require("./package-lock.json").packages["node_modules/cross-spawn"];console.log(p.version,p.resolved)'` — `7.1.2 https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz` — pass
- AC2 — `git diff c2e720a4 --stat -- package.json package-lock.json`; `git diff c2e720a4 -U0 -- package-lock.json | grep '^@@'` — `package-lock.json | 6 +++---`, `1 file changed, 3 insertions(+), 3 deletions(-)`, `@@ -1474,3 +1474,3 @@` — pass
- AC3 — `npm audit --audit-level=high >/dev/null; echo "exit=$?"; npm audit --json | node -e '…metadata.vulnerabilities…'` — `exit=0`, `{"info":0,"low":1,"moderate":6,"high":0,"critical":0,"total":7}` — pass
- AC4 — `node -e '…indexOf("### 10. cross-spawn — …")…'` (verbatim spec proof) — `true [] true true true` — pass
- AC5 — `node scripts/test-lock.mjs -- npm test` (HEAD dadead66, only `.current/e484` state-tool bookkeeping uncommitted) — exit 0; `# tests 5094`, `# pass 5091`, `# skipped 3`, `# fail 0` — pass
