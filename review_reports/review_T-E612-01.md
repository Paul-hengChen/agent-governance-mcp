# Review — T-E612-01

covers: T-E612-01, T-E612-02, T-E612-03, T-E612-04, T-E612-05, T-E612-06, T-E612-07, T-E612-08, T-E612-09, T-E612-10, T-E612-11, T-E612-12, T-E612-13, T-E612-14, T-E612-15, T-E612-16, T-E612-17, T-E612-18, T-E612-19, T-E612-20, T-E612-21, T-E612-22, T-E612-23, T-E612-24

## Round 1 — APPROVED — by code-reviewer

## Summary
E612 deletes design-auditor: its SOP, prompt and template, the role from every enum and from `PROMPT_REGISTRY` (14 prompts), every transition edge into it except the two pm-only exit keys, three gates (`SOURCE_CREDIBILITY_UNVERIFIED`, `BASELINE_MANIFEST_MISSING`, `BASELINE_PROVENANCE_INCOMPLETE`, giving 27 gates and a 15-step pipeline) and `pass_budget`. It also rewrites the content and docs that named the role. 143 files are touched across d9c15366..fec720c4.

## AC Completeness
AC S1 — implemented — tools/registry.ts (prompt entry, role/next_role/dispatch_pins enums), tools/role.ts, tools/fanout-manifest.ts PIN_ROLES; the three files are deleted
AC S2 — implemented — tools/transitions.ts (the design-auditor:In_Progress and design-auditor:Blocked keys lead only to pm; isAgent no longer accepts the role)
AC S3 — implemented — gates/registry.ts (27 entries), gates/visual.ts (helpers removed), tools/handoff-orchestrator.ts (source-credibility step removed, BASELINE codes out of PASS_VISUAL_SUBGATES)
AC S4 — implemented — content/ and templates/ hold only content/constitution-rationale.md:154 and :247 (grep re-run by the reviewer)
AC S5 — implemented — the full suite passes (qa_suite_result)
AC S6 — implemented — test/fixtures/e607/expected-core.md and test/e607-pm-core.test.mjs (88 lines)
AC S7 — implemented — test/e606-code-reviewer-core.test.mjs RV_CODES no longer holds the BASELINE codes
(S8 is in the ticket's `## Added during build` but not in the spec's AC list: test/e426-ticket-scenarios-fixed.test.mjs AC3 expects 88 lines and passes.)

## Correctness
recommended — test/e606-code-reviewer-core.test.mjs:373 — S7 says "every other code and check is unchanged", but qa also flipped the placeholder check ":98 row kept (E612 deletes it)" into an assertion that the three Source-manifest rows are gone. The flip is what change 6 calls for, and the file is inside the allowed paths through `test/e60[2-9]-*.test.mjs`, so it needs no re-baseline exception. Only the S7 sentence is inaccurate; the test is sound.
optional — test/e612-delete-design-auditor.test.mjs (S3 hop) — the build-hop assertion would also pass on base, because a design with no `## Source` section left the old gate dormant. The scenario fixes that fixture, so this is not a test defect. The registry, ALL_GATE_CODES and pipeline assertions in the same test do discriminate.
optional — specs/e612-delete-design-auditor.md — the AC list stops at S7; S8 (added during build) is not listed there.

## Quality
recommended — gates/registry.ts:321,355 — both hints name `docs/design-format.md` without the `<agc install>/` prefix that content/skill-spec-workshop.md:32 uses, so an adopter may look for it in their own workspace. This is the ticket's verbatim change 4 text (spec Copy hint.visual-*), and the file ships in every install (package.json has no `files` allowlist). The e448 AC20 exemption is narrow: that exact path, on exactly those two codes. It is therefore not a defect of this diff; a later ticket could add the prefix.
optional — tools/registry.ts:908 — `"architect",` in the next_role JSON enum is over-indented.
optional — test/e612-delete-design-auditor.test.mjs:1 — `agc check — comments` flags an 8-line header (limit 7). It is kept: it carries the scenario map and the WHY. The other comment warnings on touched files were already there, or are edits to comment blocks that already existed.
optional — `fanout.mjs check` lists test/e608-drop-design-link.test.mjs as OUT. That is a false positive: the file is inside `test/e60[2-9]-*.test.mjs`, and the checker's bracket-glob limitation is recorded in the ticket's Decisions.
optional — tools/handoff-parse.ts parseDispatchPins — an old handoff with a `design-auditor` pin drops that key on read, because it filters on NEXT_ROLE_VALUES. A carried-forward map therefore never meets the strict zod keys. This behaviour already existed and is correct, but no test pins it.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario S1–S8 passes. The content matches test/fixtures/e612/content-changes.patch byte for byte. The scope is within the allowed paths, lane bookkeeping and the named re-baselines. S8's re-baseline of e426 meets all three batch-lane conditions: wave 11 has one lane, the file is not named in a forbidden cell, and it is not a shared generated file. Ticket-file edits are limited to Decisions, Verification lines and Added during build. No finding blocks.

Notes: line coverage is not measured by this repo's tooling. sr-engineer and code-reviewer both ran on opus, so same-model bias is possible.
