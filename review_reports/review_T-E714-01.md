# Review — T-E714-01

covers: T-E714-01, T-E714-02, T-E714-03, T-E714-04, T-E714-05, T-E714-06, T-E714-07, T-E714-08, T-E714-09, T-E714-10, T-E714-11, T-E714-12, T-E714-13

## Summary
Corrects sentences in 16 files under `content/` so that they state what the server and the tools do, with one test per scenario, moved pins, size limits and golden files; no code change, `dist/` untouched.

## AC Completeness
S1 — implemented — content/const-06-chain-31-head.md:9; checked against tools/handoff-orchestrator.ts:628-668 and gates/qa-review.ts (`hasPassEvidenceInFile` counts only a server-recorded PASS)
S2 — implemented — content/const-06-chain-31-head.md:9, content/skill-code-reviewer.md:14, content/skill-reviewer-visual.md:6; checked against `encodeEvidenceId` in tools/evidence-file.ts
S3 — implemented — content/const-05-core-standards.md:19, content/skill-code-reviewer.md:84; checked against `uncleanRunReason`, tools/handoff-orchestrator.ts:180
S4 — implemented — content/const-08-chain-31-mid.md:7; checked against `handleCompleteTask`, tools/tasks.ts:56
S5 — implemented — content/const-07-design-chain-gates.md:2-3, content/const-13-design-chain-s4.md:2, content/constitution-rationale.md:66-81, content/skill-reviewer-visual.md:94; checked against gates/visual.ts and tools/handoff-orchestrator.ts:673-771
S6 — implemented — content/const-10-chain-31-tail.md:2, content/const-05-core-standards.md:7; the only reader of the exemption file is tools/handoff-parse.ts, no gate
S7 — implemented — content/const-15-core-tail.md:51 and :54, content/const-05-core-standards.md:19; checked against bin/agc-init.mjs:16-17 and :66, prompts/build.ts
S8 — implemented — content/coord-03-core-fallback.md:14, :29, :43; checked against tools/fanout-manifest.ts:2437-2462
S9 — implemented — content/constitution-rationale.md:6-8; one fragment line names the file, content/const-08-chain-31-mid.md:1
S10 — implemented — content/skill-conductor.md:10 and :14; checked against tools/conductor.ts:235-271, :473-535, :685-728
S11 — implemented — content/skill-pm.md:47, content/skill-architect.md:34
S12 — implemented — content/skill-integrator.md:79, :92, :204; checked against tools/fanout-handoff.ts:172 and tools/fanout-manifest.ts:1013; `fanout.mjs validate` on a copy without the two header fields exits 0, as the text says
S13 — implemented — content/skill-integrator.md:76, :146, :180, :205, content/skill-code-reviewer.md:94
S14 — implemented — content/skill-integrator.md:204 and :207; every sentence there that leaves the merge to the human asks for a merge commit
S15 — implemented — content/skill-integrator.md:92 and :199; checked against `dependencyMet` and `workLanded` in tools/lane-launch.ts
S16 — implemented — content/skill-integrator.md:62, :64, :88, :211; `gh run list --commit` with an 8-character sha returned no run, with the full sha it returned one; the push trigger in .github/workflows/ci.yml names no `docs/` branch
S17 — implemented — content/server-introduction.md:12

## Correctness
optional — content/const-06-chain-31-head.md:9 — "In file mode" is a little wider than the server: it asks for `exit_code` and `failed` only on a feature pinned at evidence schema 4. Every new feature gets that pin and the extra fields are accepted on an older one, so following the sentence never causes a rejection. The same holds for the unlisted `accepted` surface, checked from schema 3 on (content/const-07-design-chain-gates.md:3).
recommended — content/const-07-design-chain-gates.md:3 — the older condition "when the design declares `## Visual Structural Assertions`" leaves out that the server validates the report's sections and rows only when the mode is not `no-design` and not empty (tools/handoff-orchestrator.ts:730). This diff did not introduce it; the new sentence says only that the reports are required, which is true. A report written to the full schema also passes.
optional — test/e714-served-rules.test.mjs, S16 — no test covers that a push to a `docs/` branch starts no run; the served sentence is conditional, and the workflow file confirms the starting situation for this repository.
optional — test/e714-served-rules.test.mjs, S10 — that two parts of `wave-done` use the manifest in this checkout is checked in the text only; confirmed by reading tools/conductor.ts:685, :705 and :727-728.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every changed sentence agrees with the code, and putting back the old wording of any changed sentence, one line at a time in a scratch copy, turned a scenario test red; the only lines that did not are parts of sentences wrapped over several lines in the rationale, whose other lines do.
