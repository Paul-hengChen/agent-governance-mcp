# tests — e484-cross-spawn (T-E484-01)

**no new test file — verified by commands.**

Scenarios: the Acceptance Criteria AC1–AC5 of `specs/e484-cross-spawn.md` (no ticket file; scope is the `docs/backlog.md` E484 row).

Test-file placement branch (Constitution §2 *Conditional test writing*, qa SOP 4a): the dispatch brief's `Test-file placement` line — `test/**` is forbidden to this lane (`specs/fanout-e480.md` Lanes row e484). No existing test covers any AC, and every AC is a command scenario, so no test file was added or modified; the no-new-test record is `qa_reports/no-new-test_e484-cross-spawn.txt` (qa SOP step 6).

Base tree for the runs below: `feat/e484-cross-spawn` @ `c193b595` (dispatch base `c2e720a4` + the cut commit, which touches only `specs/` and `.current/`). Run 2026-12-01 from the worktree root. `node_modules` is the symlink to primary's (not refreshed; no `npm ci` / `npm install` run).

## Scenario → Test Map

| AC | kind | proof command (verbatim from spec) | expected after build | base result | base output |
|---|---|---|---|---|---|
| AC1 | command | `node -e 'const p=require("./package-lock.json").packages["node_modules/cross-spawn"];console.log(p.version,p.resolved)'` | `7.1.2 https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz` | **red** | `7.0.6 https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.0.6.tgz` |
| AC2 | command | `git diff c2e720a4 --stat -- package.json package-lock.json`; `git diff c2e720a4 -U0 -- package-lock.json \| grep '^@@'` | only `package-lock.json \| 6 +++---` and `1 file changed, 3 insertions(+), 3 deletions(-)`; one hunk at line 1474 | **red** | both print nothing (no lockfile delta yet) |
| AC3 | command | `npm audit --audit-level=high >/dev/null; echo "exit=$?"; npm audit --json \| node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).metadata.vulnerabilities)))'` | `exit=0` and `{"info":0,"low":1,"moderate":6,"high":0,"critical":0,"total":7}` | **red** | `exit=1` and `{"info":0,"low":1,"moderate":6,"high":0,"critical":1,"total":8}` |
| AC4 | command | `node -e 'const t=require("fs").readFileSync("docs/dependency-advisories.md","utf8");const i=t.indexOf("### 10. cross-spawn — command injection on Windows when spawning batch files");const j=t.indexOf("## Rejected options");const s=t.slice(i,j);const need=["GHSA-ghv9-86vm-4v8m","**Dependency path**","**Reachability","**Decision**: **upgrade**","npm update cross-spawn --package-lock-only","7.0.6 → 7.1.2","**Verified**","**Re-review trigger**"];console.log(i>t.indexOf("### 9. body-parser")&&i<j, need.filter(n=>!s.includes(n)), t.includes("## HIGH advisories (10 packages,"), t.includes("`cross-spawn` added 2026-12-01 — see §10)"), t.includes("**2026-12-01 — post-E484 totals; the group stays deliberately undecided.**"))'` | `true [] true true true` | **red** | `false [ all 8 needles missing ] false false false` |
| AC5 | command | `node scripts/test-lock.mjs -- npm test` | exit 0 with `# fail 0` (after commit, clean tree) | **green** | exit 0; `# tests 5094`, `# pass 5091`, `# skipped 3`, `# fail 0` (matches the PM probe); tree clean afterwards apart from `.current/e484/` |

All five ACs are command scenarios: code-reviewer runs each proof command on the built branch. AC5 must be run after the sr-engineer commits, on a clean tree.

## Open Interface Details

None. Every AC carries its exact proof command and expected output in the spec; nothing was left for qa-engineer to decide.

## Red Reasons

No test file exists, so no red test. The command scenarios that are red on the base, and why:
- AC1 — lockfile still locks `cross-spawn@7.0.6`; T-E484-02 (`npm update cross-spawn --package-lock-only`) not done yet.
- AC2 — no `package-lock.json` delta against `c2e720a4` yet; T-E484-02 not done.
- AC3 — `cross-spawn@7.0.6` matches GHSA-ghv9-86vm-4v8m (critical), so `npm audit --audit-level=high` exits 1; cleared by T-E484-02.
- AC4 — `docs/dependency-advisories.md` has no §10, the HIGH heading still counts 9 packages, no 2026-12-01 residual paragraph; T-E484-03 not done.
- AC5 — green on the base (regression check); must stay green after T-E484-02/03.

## Expected-red manifest — not written

`qa_reports/expected-red_e484-cross-spawn.txt` is not written. Per the qa-engineer SOP step 6, that manifest lists red **test files** (`<test file> | <test name>`) and, under the build gate, test files allowed to fail to compile; this lane adds no test file, so it would have no entries. The SOP's prescribed record for this case is the no-new-test file, written instead: `qa_reports/no-new-test_e484-cross-spawn.txt` (one line per AC, naming the proof command and why there is no test file). The chain is not `dispatch_mode: "bugfix"`, and either file satisfies the `REPRO_MANIFEST_MISSING` check on the sr-engineer → code-reviewer hand-off. The cut row T-E484-01 mentions the expected-red file; this deviation from the cut's wording is deliberate and recorded here.

## CI Runnability

AC5 (`npm test`) is headless. AC3 needs network access to the npm registry advisory feed, which is why it is a command scenario and not a resident test.
