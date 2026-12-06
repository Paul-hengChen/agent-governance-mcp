# Review — T-E520-01

covers: T-E520-01, T-E520-02, T-E520-03, T-E520-04

## Round 1 — APPROVED — by code-reviewer

Base `ea4fd00f`, head `38765372`. Inputs: `git diff ea4fd00f...HEAD`, `docs/tickets/E520.md` (S1–S8),
`specs/e520-readme.md`, rulings `docs/discussions/2026-12-07-readme-v5.1.0.md` (R1–R22, not reopened),
`qa_reports/expected-red_e520-readme.txt`, `qa_reports/tests_e520-readme.md`.

## Summary
- T-E520-01 (qa-engineer): README-wording assertions deleted from four test files, exactly the ranges R13 / R17
  name; titles drop the README; `docs/tickets/E481.md:133` follows the renamed e481 S7 title (R18).
- T-E520-02 / -03 (sr-engineer): `README.md` rewritten (189 lines) around the idea-to-merge flow: opening, flow
  diagram, five key points, enforcement layers, where-it-runs table, install, roles, Limits, links.
- T-E520-04 (sr-engineer): PostToolUse section moved to the end of `docs/install.md` word for word with its
  heading raised to `##`; `research/agent-governance-mcp-introduction-zh.md` deleted.
- S2–S8 commands all exit 0; full suite green under the test lock. S1 is device-or-person and stays with the human.
- Verdict: APPROVED; one recommended note (e433 AC10 title wording).

## AC Completeness
Scenarios S1–S8 stand as the acceptance criteria (spec: `Ticket: docs/tickets/E520.md`).
- S1 — implemented (human acceptance pending) — README.md:1-26 opening, :30-60 diagram, :66-86 five points, :106-113 where-it-runs, :167-178 Limits; device-or-person, not accepted here
- S2 — implemented — README.md (no hit for the S2 pattern)
- S3 — implemented — README.md:120 install line pins `#v5.0.0`
- S4 — implemented — docs/install.md:415-445; README.md:143
- S5 — implemented — file removed in 38765372
- S6 — implemented — four test files hold no `README`
- S7 — implemented — full suite green
- S8 — implemented — named-test check green

## Correctness
Tests (T-E520-01):
- `test/subagent-templates.test.mjs`: removes only the banner and the two whole README tests (base :288-324).
- `test/e433-test-first-rules.test.mjs`: removes the `readme` read, the README chain line, the qa / cr row checks,
  the pin-sentence block and the unused `COPY.readmeQaRow` / `COPY.readmeCrRow`. The architecture chain line,
  intent tree, `qa(opus)` / no `qa(sonnet)` and every release-cd assertion are kept.
- `test/e434-reviewer-visual.test.mjs`: removes the README tier-row block and `COPY.readmeRvRow`; the docs/config.md
  and eval-bundle assertions are kept; the title drops the two README-only clauses.
- `test/e481-ticket-reviewer.test.mjs`: removes the README read, the role-row check and the README template-count and
  single-file-count entries; the CLAUDE.md / CONTRIBUTING.md / architecture / install.md assertions are kept. The S7
  title and `docs/tickets/E481.md:133` match byte for byte (S8 green).
- No leftover reference to the deleted COPY keys (grep).
- [recommended] `test/e433-test-first-rules.test.mjs:545` — the AC10 title still says `qa opus row and pin sentence`.
  The `qa opus row` part is still backed by the `qa(opus)` check on docs/architecture.md, but no assertion checks a
  pin sentence any more (that check was README-only and was deleted). R13 fixes only that the README leaves the
  title, and qa recorded the choice as an open interface detail; no done ticket names this title, so trimming
  `and pin sentence` later costs nothing. Not blocking: the title overclaims coverage but changes no behaviour and
  matches the ruling's literal scope; the wider stale-test audit (R15) is the home for it.

README facts checked against tracked source:
- 15 prompts and the names used (`teamwork`, `teamwork-lite`, `pm`, `qa-engineer`, `code-reviewer`, `spec-workshop`,
  `integrator`, `conductor`, `ticket-reviewer` …) = `PROMPT_REGISTRY` (15); 13 `tw_*` tools = `TOOL_REGISTRY` (13);
  `17-step` = `UPDATE_STATE_GATE_PIPELINE.length` (17), so `test/e457-doc-numbers.test.mjs` holds; zero `####`.
- Flow: spec-workshop asks in batches, ticket-reviewer challenges, one approval, record + tickets committed
  (`content/skill-spec-workshop.md:20-34`); integrator writes the fan-out manifest, renders one prompt per lane or
  runs the launcher, merges on an integration branch and opens one pull request (`content/skill-integrator.md:27-30,94,107`);
  conductor opens a fresh integrator per wave and a new manifest always needs the human (`content/skill-conductor.md:23`);
  insertion lane opening and classification is the human's (`content/skill-integrator.md:129`).
- Point (a) carries R20's four examples; (b)–(e) match R7; (c) carries the lock as one sentence.
- Where-it-runs (R11): automated waves Claude Code + iTerm2 + macOS; HTTP/SQLite for shared state matches
  `docs/http-mode.md:3`.
- Limits (R12): all six items present; the `agent_id` line matches `tools/transitions.ts:467` (unknown id rejected).
- `agc init` creates `tasks.md` and defaults to `--artifacts=local` (`bin/agc-init.mjs:882`, `docs/install.md:133-147`).
- R2 / R4 / R5 / R8 / R10 / R21: no version-history sentence, no comparison, no prose version or test count, no
  status line, no Chinese link, no `SessionStart`.

## Quality
- sr-engineer's own decisions, judged: dropping the Author footer is consistent with information hygiene (the GitHub
  owner remains only where the install command needs it) — accepted. Role table without model tiers: no ruling
  requires tiers, point (e) states per-role models and tiers drift — accepted. Token-budget line reworded so the
  word and the `docs/install.md` link share line 143 (S4 greps per line) — accepted.
- The prose is new structure and wording (R9); S1 acceptance is the human's.

## Architecture
No architecture spec (no architect hop). `docs/install.md` move: compared with `ea4fd00f:README.md:198-229`, heading
raised `###` → `##`; body byte-identical; placed after `## Upgrade / pin a version` and a `---`; the diff to
`docs/install.md` is additions only (32 lines), no other line changed, no `All <n> registered prompts` phrase added.

## Security
No code change. README and moved section hold no absolute path, user name, internal URL or secret (grep);
`node --test test/e234-hygiene-scan.test.mjs` 20/20 pass on HEAD.

## Performance
No runtime code changed; no performance impact.

## Verdict
APPROVED — every command scenario passes and the test deletions are exactly the ruled ranges; one recommended
title note does not block.
