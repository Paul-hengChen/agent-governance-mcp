# Gate Retro Procedure

The gate retro is the periodic human review that finds gates whose rules no
longer earn their cost and proposes them for retirement. A maintainer runs it
about every five releases. It is analysis only: it changes no code and no rule.
Retiring a rule is an ordinary ticket afterwards.

## Inputs

**Gate-fire telemetry.** For every `tw_update_state` rejection that carries an
error code, and for every input-schema rejection of any `tw_*` tool whose
message starts with a registered gate code (`tools/telemetry.ts`,
`tools/registry.ts`), the server appends one JSON line to the
writing lane's `.current/<lane>/telemetry.jsonl`. The line is best effort: a
failed append never changes the tool's answer. Each line has exactly five
keys:

```json
{"ts":"2026-07-10T12:00:00.000Z","gate":"orchestrator","error_code":"CUT_APPROVAL_REQUIRED","agent_id":"sr-engineer","feature":"my-feature"}
```

The `gate` key is the code's producer in `gates/registry.ts`:

| `gate` value | where the rejection is raised |
|---|---|
| `validateTransition` | the role-transition check |
| `orchestrator` | a step of the `tw_update_state` gate pipeline (`tools/handoff-orchestrator.ts`) |
| `tool-boundary` | the input-schema check in `tools/registry.ts`, before the pipeline runs |
| `unknown` | the code was not in `GATE_REGISTRY` when it was written (a gate added or removed during the window): investigate it, do not count it |

**Success metrics.** At the judge's PASS write the server appends one JSON
line per finished feature to `.current/<lane>/metrics.jsonl`
(`tools/metrics.ts`): `ts` (when the line was written), `feature`, `tickets`,
`review_rounds`, `hops`, `one_pass` and `version` (the `package.json` version at
that moment). No line is written in a workspace without a root `tasks.md`.
`version` is the `package.json` version at the moment of that PASS write —
the version the work was built on, not a release it shipped in; it is `null`
when `package.json` cannot be read. Lines
written before E615 name it `released_version`; it is read as their `version`.
Older lines may also carry `visual_rounds` (retired by E591); it is ignored.

**The tool.** `tw_gate_stats` (`tools/gate-stats.ts`) reads both sidecars and
returns, in one read-only call:

- `fired`: per-code fire counts, ranked, with per-feature and per-agent
  breakdowns;
- `zero_fire`: every registry code with no fire;
- `unregistered`: codes in the sidecar that today's registry does not know
  (a renamed code counts under its new name instead: a
  `NON_QA_COMPLETED_TASKS_REJECTED` line counts as
  `NON_JUDGE_COMPLETED_TASKS_REJECTED`; a retired code stays here);
- `prose_behavioral`: rules that have no gate and so no telemetry (`fires:
  null`, which means "not measured", never "dead"); they are judged by
  sampling transcripts, not by this procedure;
- `metrics`: the success-metrics summary (one-pass rate, mean review rounds,
  mean hops).

It reads every copy of each sidecar in this workspace's `.current/` tree (live
lanes, closed lanes under `.current/history/`, and a flat pre-lane file) and
skips a copy whose bytes are identical to or a prefix of another, so a lane
merged back to `main` is not counted twice. Its counts are lifetime counts, not
a window. It does not read sibling worktrees.

## Procedure

1. **Read the sidecars.** Call `tw_gate_stats`. Without the server, read the
   current lane's `.current/<lane>/telemetry.jsonl` directly; it is
   append-only JSONL, and a rare unparseable line from concurrent writes is
   skipped. That file is one lane's copy only.

2. **Count fires per error code.** Take `fired` and `zero_fire` from
   `tw_gate_stats`. Fallback for the current lane only:

   ```bash
   jq -r .error_code .current/<lane>/telemetry.jsonl | sort | uniq -c | sort -rn
   jq -r '[.error_code, .feature] | @tsv' .current/<lane>/telemetry.jsonl | sort | uniq -c | sort -rn
   ```

   Do not glob these over `.current/*/telemetry.jsonl` for totals: a glob does
   not skip duplicate copies and counts merged-back lanes twice.

3. **Rank by fire count.** A gate that fires often is doing work; its rule
   text earns its cost. A gate that rarely fires deserves a closer look.

4. **Flag zero-fire gates.** A `GATE_REGISTRY` code with no fire across the
   last N shipped features is a retirement candidate. N defaults to 5. Raise
   it for gates on rare edges (a round-cap gate fires only on a looping
   feature); lower it when the window spans many features. The shipped
   features of the window are the `feature` values of the `metrics.jsonl`
   records in it, cross-checked against `CHANGELOG.md`. `tw_gate_stats`
   counts are lifetime, so window them yourself.

5. **Judge each zero-fire gate; a human decides.** A flag is a prompt for a
   human, never an automatic deletion. Put each zero-fire gate in one of three
   categories:
   - **deters**: the rule is followed so well the gate never needs to fire;
     keep it;
   - **unexercised**: the gate's edge never came up in the window (for
     example the visual gates when no feature had a design source); keep it
     and look again next retro;
   - **candidate**: neither of the above; propose retirement.

   For a candidate, list the `content/*.md` files whose rule text names the code
   (the backticks are part of the pattern):

   ```bash
   grep -l '`<ERROR_CODE>`' content/*.md
   ```

   Weigh whether that text still earns its cost. The retirement itself (rule text
   edit and gate removal) is an ordinary ticket, not part of this procedure.

## Reading the success metrics

`tw_gate_stats` returns the summary in its `metrics` block, with duplicate
records on the same `(feature, version)` key dropped. Without the
server:

```bash
node scripts/summarize-metrics.mjs                               # the current lane's metrics.jsonl
node scripts/summarize-metrics.mjs .current/<lane>/metrics.jsonl # another lane's copy
```

It prints a per-feature table, the one-pass rate and the mean rounds and hops.
With no argument it reads `.current/<lane>/metrics.jsonl`
(`.current/_primary/metrics.jsonl` on the primary checkout), then a flat
`.current/metrics.jsonl`, and exits non-zero naming each path it tried when
none exists. A file with no valid records prints `no metrics yet`. The script
does not skip duplicates; for totals across lanes use `tw_gate_stats`.

The round column counts rework, not rounds run: `review_rounds` grows by one
for each code-reviewer `CHANGES_REQUESTED`.

A feature approved on its first review reads `review_rounds: 0`, the same as a
feature never reviewed; that is correct, not an off-by-one, and the record is
not to be corrected. `one_pass: true` means zero review rework.

## Caveats

- **Rejections only.** Successful writes are not recorded, so the counts are
  raw fire counts with no denominator, never firing rates.
- **No rotation.** Nothing trims `telemetry.jsonl` or `metrics.jsonl`. They
  are observability sidecars, never governed state; truncate or delete them
  when they grow large.

## Retro log and retired-rule ledger

- **Retro log:** each run writes one file, `docs/retro-<date>-gate-fire.md`,
  with the counts it read, each zero-fire gate's category and the
  candidates it proposes.
- **Retired-rule ledger:** each retirement that lands adds a row here.

| date | code or rule retired | evidence | removal commit |
|---|---|---|---|
| 2026-11-19 | `STAMP_PROVENANCE_SUSPECT` | E419: the stamp-provenance gate was retired | `27e1f219` |
| 2026-11-19 | `BOOKKEEPING_WRITE_INVALID_FEATURE_CHANGE` | E419: the bookkeeping-write attestation was retired | `ceb31357` |
| 2026-11-24 | `QA_ROUND_EXCEEDED` | E435: the qa round cap was removed | `e7636c18` |
| 2026-11-24 | `REVIEWER_COMPLETED_TASKS_REJECTED` | E435: replaced by `NON_JUDGE_COMPLETED_TASKS_REJECTED` | `7f6314c5` |
| 2026-12-14 | `VISUAL_ROUND_EXCEEDED` | E591: the visual round counter was retired | `e60b2418` |
| 2026-12-14 | `LEASE_OVERRIDE_AUDIT_MISSING` | E592: folded into `FEATURE_LEASE_HELD` | `ebd5b3b4` |
| 2026-12-14 | `SCOPE_DECISION_REQUIRED` | E592: folded into `CUT_APPROVAL_REQUIRED` | `ebd5b3b4` |
| 2026-12-19 | `SOURCE_CREDIBILITY_UNVERIFIED` | E612: deleted with design-auditor | `6e9ed712` |
| 2026-12-19 | `BASELINE_MANIFEST_MISSING` | E612: deleted with design-auditor | `6e9ed712` |
| 2026-12-19 | `BASELINE_PROVENANCE_INCOMPLETE` | E612: deleted with design-auditor | `6e9ed712` |
