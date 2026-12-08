# Review — T-E511A-01 (e511a-conductor-sop-pins)

## Round 1 — APPROVED — by code-reviewer

Scope of this report: `test/e474-question-relay.test.mjs`, `test/e476-origin-main-reads.test.mjs` (and the
fixture deletion that landed in this task's commit, judged under T-E511A-04). Base: `git diff origin/main...HEAD`
(merge-base `501035a5`). Ticket `docs/tickets/E511a.md`, spec `specs/e511a-conductor-sop-pins.md`.

## Summary
- e474: the `INTEGRATOR_SOP_LINES = 269` / `CONDUCTOR_SOP_LINES = 41` constants and their two line-count asserts (S1, S3) are deleted; every other assertion is unchanged.
- e476 S3: the conductor line-count assert is deleted; `lines[9] === SOP_LINE_10` (frozen whole line) becomes a lookup of the one line starting with `TOOL_CALLS_HEAD` that must contain `SOP_ANCHOR + " " + SOP_READS`; the composed-prompt check is rewritten the same way with the install path filled.
- No title in either file named a removed pin, so `docs/tickets/E474.md` and `docs/tickets/E476.md` are correctly untouched.
- S1 (trial edit at top and end of all three served files) passes on HEAD and turns 7 tests red on the merge-base, so the pins really are gone; S2 reverse check below; S3 full suite green.
- Verdict: APPROVED.

## AC Completeness
- AC S1 — implemented — S1 command exit 0, 25/25 on `git archive HEAD` (base `501035a5` with the same trial: 7 fail, incl. e474 S1/S3 and e476 S3).
- AC S2 — implemented — `## Reverse check` below; every rewritten assertion fails first when its rule sentence is removed.
- AC S3 — implemented — full suite with the scenario-results reporter and `check-scenario-tests.mjs`, exit 0 (see judge report `qa_reports/review_T-E511A-01.md`).

## Correctness
No required findings.
- test/e476-origin-main-reads.test.mjs:182-184 — the lookup asserts exactly one Tool calls line and that it holds the anchor, one space, then sop.reads; that is the E476 S3 rule ("appended in place on the Tool calls line, after the anchor") without the whole-line freeze. The `appears once` assert (:185) is kept.
- test/e476-origin-main-reads.test.mjs:197-199 — the composed check finds the served Tool calls line by `fillInstallRoot(TOOL_CALLS_HEAD)`; correct, since the head contains `<agc install>`.
- test/e474-question-relay.test.mjs:198, :205 still use `endsWith` on the anchor line (the rule text ends its line). Not in the ticket's pin table and not a line-count / index / frozen-before pin; S1 passes with it. No finding.

## Quality
No findings. The new constant `TOOL_CALLS_HEAD` carries a one-line comment saying why it exists; naming matches the file.

## Architecture
No architecture spec for this feature; test-only change, no layering change.

## Security
No findings. Test files only; no new input crosses a trust boundary, no secrets.

## Performance
No findings. One `split("\n").filter` over a 41-line file per test; no regression.

## Verdict
APPROVED — the line-count and fixed-index pins are gone, and each rewritten assertion still fails when its rule sentence is removed.

## Reverse check

Each row ran in a fresh scratch copy (`git archive HEAD` under `$TMPDIR`, never the worktree), with the sentence
deleted from the served file and only the named test run (`--test-name-pattern`). "First failing assertion" is
the first assert message the run reported.

| assertion (file:line) | deleted sentence (served file) | failing test | first failing assertion |
|---|---|---|---|
| e476 :184 Tool calls line holds anchor + sop.reads | `**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`.` (content/skill-conductor.md) | `S3: the composed conductor prompt and the SOP file say the manifest and .current/.config.json are read only through conductor.mjs, from origin/main, never from the working tree` | sop.reads sits on the Tool calls line, after the anchor and one space |
| e476 :184 (same) | `` `<target>` is the run's target branch: … `open` prints it and refuses when the fetch fails or the manifest is not there.`` (content/skill-conductor.md) | same S3 | sop.reads sits on the Tool calls line, after the anchor and one space |
| e476 :184 (relocation, not deletion) | `**Where it reads**: …` moved off the Tool calls line into its own paragraph | same S3 | sop.reads sits on the Tool calls line, after the anchor and one space |
| e474 :198 (unchanged assert; file only lost its line-count pin) | sop.watch.question, the `A \`type: question\` message …` rule (content/skill-conductor.md) | `S3 — The conductor SOP notifies the human: on a waiting-for-answer line the conductor notifies the human with the window id and the question, and does not answer the question itself` | the raw Loop step 2 line ends with the anchor, one space, then sop.watch.question verbatim |
| e474 :81 (unchanged assert; file only lost its line-count pin) | sop.output.question (content/skill-integrator.md) | `S1 — The integrator also sends its question to the conductor: …` | the raw SOP's Output bullet carries sop.output.question verbatim, after the anchor and one space, ending the line |

Harness: a throwaway script in the session scratchpad; raw output kept in the judge report.
