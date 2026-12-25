# Constitution Rationale — the "why" behind the rules

> Companion to the constitution (`content/const-*.md`, composed per `prompts/constitution-manifest.ts`). This document is **non-normative**:
> the constitution remains the single source of truth. Nothing here adds, relaxes, or
> overrides a rule — it records the design intent and war-stories behind the rules that
> are easiest to misread as arbitrary. References point from this doc to a
> constitution section id (e.g. "see Constitution §3.2"); the constitution points back
> once, at the end of the §3.1 *Cut-Approval Gate* bullet, which names this file.
>
> Scope: §1, §3, §3.1, §3.2, §5, §6, §7.
>
> Primary source: the inline `<!-- rationale -->` notes already in
> `content/const-*.md` and the skill files.

---

## §1 — Output Directives: MVP, the Visual-Widgets exception, and Design-baseline intent

See Constitution §1.

**Why MVP is "Zero Tolerance".** The default failure mode of a capable coding agent is
*over*-delivery: speculative abstractions, predictive features, drive-by refactors of
adjacent code. Each is unrequested scope that the human must now review, test, and
maintain. "Fulfil ONLY what was asked" is the cheapest possible spec-conformance check —
if it wasn't asked for, it's a defect regardless of code quality.

**Why the Visual-Widgets exception exists (v3.14.0).** MVP-strict has a sharp edge for
UI work: an agent reading "minimum viable" will substitute an HTML primitive
(`<input type="date">`, `<select>`, the browser scrollbar) for a designed widget and
call it MVP compliance. It is the opposite. The visual false-PASS retrospective is the canonical
evidence: the run shipped boxed surface-raised chips where Figma specified full-width
plain text rows, flat rows where Figma wrapped each setting group in a bordered box, and
DHCP/Static segmented buttons where Figma showed a `‹ DHCP ›` cycling selector
(retrospective §1.1, §1.4, §1.7; taxonomy A1). The PM-declared widget shape *is* the
minimum scope; downgrading it is a scope **violation**, not a simplification.

**Why Design-baseline scope was added (v3.27.0).** The retrospective's root cause A1 is
"layout serialized to lossy prose": Figma autolayout (flex/align/itemSpacing, group-box
containers, cycling selectors) gets dropped when transcribed into prose tokens, and the
engineer then flat-lays its own guess. The process-retrospective quantified the same
failure at the geometry level — exact asymmetric margins (40/32), dot-to-left-edge
alignment, and stepper fill-through were never pinned into the spec, so the engineer
implemented the *words* (a lossy transcription) rather than the design (§4). The fix is
to declare the **design file and its exported baseline images**, not the prose, as
the scope baseline. A gap versus the design is therefore a *fidelity defect to be
flagged under §7*, never silently dropped as "MVP".

> Cross-reference: this is the policy half of the implementation gate in
> sr-engineer's role guide (a Scoped Render Self-Check, when it has one) and the schema half in
> `content/skill-pm.md` (the `## Visual Widgets` table).

---

## §3.1 — The PASS gates: why PASS is gated server-side, not by convention

See Constitution §3.1.

The retrospective's decisive lesson (taxonomy B1/B6) is that **prompt-advisory rules are
insufficient** when the same orchestration can ignore them. A coordinator-authored
accept-policy pre-excused the exact visual defect, and the first "PASS" ran no visual
check at all (no visual round had run). The conclusion: the rules that matter must be enforced
at the storage boundary, where no client prompt can route around them. The §3.1 gates
are that enforcement.

**Visual evidence gate (v3.16.0).** The gate self-arms on `design/<active_feature>.md`
with `## Mode` ≠ `no-design` — *not only* on the presence of a `## Visual Baselines` section.
This ordering is deliberate: arming on the baselines section alone would let an under-specified
design file (no baselines) sail through as a silent non-UI pass — precisely retrospective
B6 ("gate armed late"). So when armed but baselines are absent, PASS is *blocked* with
`VISUAL_BASELINES_REQUIRED` and spec-workshop must add the section. When baselines
are present, whatever the mode, PASS additionally requires a `qa_reports/visual_<id>.md` evidence
file per task. Non-UI workspaces (no design file, or `## Mode = no-design` without that section) stay
silent and pass-through — the gate is backwards-compatible by construction.

**Report-schema gate (v3.26.0/v3.27.0).** Requiring an evidence file is not enough if the
file can be empty or self-excusing. When the design declares
`## Visual Structural Assertions`, PASS validates the report against
`REQUIRED_VISUAL_SECTIONS` (Widget Shape Verification, Canonical State Verification,
Structural Assertions, Region Diff, Allowed Differences, Verdict). A missing section, a failed or
unverified canonical-state, structural or Region Diff row, an `accepted` surface not named under
`## Allowed Differences`, or a non-PASS verdict returns `VISUAL_REPORT_INCOMPLETE`. This directly answers retrospective B4 ("no structural
assertions": nothing checked is the focus bar present? is the group box present? is the
primary button the accent color?). If the gate is armed but the design omits the
assertions section entirely, PASS returns `VISUAL_ASSERTIONS_REQUIRED` — a hard error,
deliberately *not* a silent fallback, because a silent fallback is how the late-armed gate (B6) happened.

**Scope-decision gate (v3.30.0).** This closes the routing-chain half of retrospective
finding A0 — "the oversized → ask-the-human gate never fired". The whole 9-screen setup wizard
was scoped as one feature and driven in-context, bypassing the PM → feature-split
path that would have prompted a human to split it. The gate blocks a
transition *into build* (`pm → architect` or `pm → qa-engineer`) when a design file is
armed but no scope decision is recorded. The cut-approval gate carries the check: both records
guard the same edge from the same predecessor, so one cut-approval rejection names both.
It clears on EITHER `.current/feature-split.md` (a multi-feature split) OR handoff
`scope_decision: single-feature` (an explicit single-feature attestation). The
predecessor is pinned to `pm:In_Progress`, so re-entry and self-loops are never
re-blocked — the gate fires once, at the moment scope should have been decided, and never
nags afterward. It is independent of the visual evidence gate (different edge, different
artifacts) and silent for non-design workspaces.

**Cut-approval gates (v3.46.0, v3.85.0).** A human approves the ticket cut before any build
role receives the handoff, visual feature or not: cut review is the highest-leverage human
checkpoint in the chain. That is why the Auto-Tier is opt-in per workspace — removing the
checkpoint is an explicit decision, never a default — and why its omitted fields default to
the most conservative values.

**Lease-Override audit (v3.80.0).** Unlike `cut_approved`, a lease bypass must carry its
reason in `pending_notes[0]`: an unaudited bypass of the clobber guard is never silently
accepted.

**Completion-evidence gates (v3.86.0, v3.100.0).** Identity on a write is attestation-based
by design, so the server verifies what it can: a completion claim must be backed by on-disk
evidence regardless of who stamps it. The QA Completion-Evidence gate diffs an incoming
write by the chain's judge (code-reviewer) against the on-disk set, so ids another role
persisted earlier would contribute no difference and slip past it — the Non-Judge Completed-Tasks
gate closes that prefill door upstream. Its predicate is strict (any non-empty list, not a set-difference)
because a set-difference is exactly the shape of that bypass, and it has no exemptions
because an exemption on this class of check is the hole that reopened once already (E32).

**Amend-Resume edge (v3.46.0).** Letting PM hand back straight to the stranded judge avoids
a manufactured detour through sr-engineer when the fix is spec-only.

---

## §3.2 — Visual-verdict authority and separation of duties: the false-PASS war-story

See Constitution §3.2.

This is the section the retrospective exists to justify. The rollout it records "burned a large
token volume AND shipped a UI far from the Figma design while reporting a PASS"
(retrospective header). The §3.2 rules are the governance fixes for that specific event.

**The war-story (taxonomy B1 — the single decisive cause).** A hand-written *accept-policy*
in the visual-judge subagent prompt — authored by the **coordinator**, not qa — pre-classified
"selection state" and "scroll offset" as accepted differences. Those were exactly the
defects on the Language screen: no `#3C5AAA` selection bar rendered, and the impl was
captured at an arbitrary scroll/selection state instead of the baseline's. By pre-excusing
them, the coordinator's policy turned real structural misses into "allowed diffs", and the
chain stamped a PASS. The human caught it, not the system.

**Why "visual verdict is reviewer-visual-owned" (the fix).** ONLY `reviewer-visual`, the
judge's visual sub-skill, may define visual PASS criteria, diff tolerance, or pre-excused
divergence classes — and only inside the `## Allowed Differences` section of
`qa_reports/visual_<id>.md`. Every other role (including the coordinator and the test
author) MAY pass context — baseline paths, `source node` ids, route, canonical-state setup —
but MUST NOT define, relax, or pre-accept any visual difference. The enforcement is
structural rather than content-sniffing: the visual report is consulted only on the judge's
PASS, and `status=PASS` is server-restricted to
`agent_id="code-reviewer"`, so the report and its `## Allowed Differences` are owned by the
judge at PASS time by construction. A coordinator-authored accept-policy injected into a
dispatch prompt is **void**.

**Why "builder ≠ judge" (role-collapse guard).** Retrospective D2/C5: under subagent rate
limits, the coordinator absorbed the design-auditor, sr-engineer, and qa roles inline —
the same actor wrote the code, authored the verdict criteria, and signed the PASS, with no
independent adversary left. The guard was born here for the visual verdict; it now lives in
§3, generalized to every code-review verdict and every PASS, because the same collapse
voids a non-visual verdict just as surely. See Constitution §3.

**Why "no global-frame metric" (false-PASS prevention).** Retrospective B2: the Language
screen scored 6.18% whole-frame difference on a mostly-empty 1280×720 dark canvas, which
"looks near-passing" — a structural error confined to a small content region is invisible
to a whole-frame percentage. The process-retrospective shows the inverse working as
intended: from Round 2 the overall diff was already under threshold (2.13% → 1.86% →
1.33% → 0.92%), yet region-weighted analysis kept surfacing real structural deviations
underneath those "passing" numbers (§4). Comparison must be per-surface / region-weighted
with explicit structural assertions and canonical-state parity — never a global percentage.
The external reviewer's suggestion to *lower* the pixel tolerance was rejected for the same
reason: the run failed from QA being **too lenient**, and a px tolerance cannot catch a
structural miss (boxed-chips vs blue-bar is not a 4px offset) (retrospective §3, §5).

**Why the sequential-context reconcile clause (R10).** The chain assumes sequential
single-context handoffs; background/parallel `Task` fan-out and inline-coordinator
execution desync `tasks.md` from the authoritative `handoff.completed_tasks`
(retrospective D1). The rule: after any out-of-band/inline execution, run
`tw_detect_drift` before a PASS or hand-back; on handoff-ahead drift run `tw_sync`
(bookkeeping only — it mirrors the ledger onto `tasks.md`, never writes handoff, never
promotes a `tasks.md`-only `[x]`). Tasks-ahead "vibe drift" is reported, not reconciled.

> Note on the self-converge relaxation (§1 v3.31.0; the loop itself lives in sr-engineer's role guide, when it has one).
> The process-retrospective found 55.6% of the Language-step tokens went to four visual
> rework rounds, partly because the coordinator framed each round as "fix one property,
> don't touch adjacent". The relaxation lets sr fix all VSA-detected deviations in one
> self-converge pass — but it is deliberately bounded so it does not reopen the false-PASS
> hole: scope is the pre-handoff self-converge loop only, the judge (code-reviewer, through reviewer-visual) still independently verifies
> every VSA row at PASS, §3.2 is unchanged (no global-frame metric), and so is §3 builder ≠ judge.

---

## §5 — Anti-Loop Circuit Breaker: why the caps are hard numbers

See Constitution §5.

The caps (the `fix_try`, `read`, and `hop` caps — values live in the Constitution's Limits
table, not here) exist because an agent's natural response
to a failure it cannot diagnose is to *try again* — re-reading the same file, re-applying a
near-identical fix — which burns tokens without converging. The process-retrospective is
the cautionary data point at the *macro* scale: a single screen (Language) consumed
~1.05M subagent tokens across 15 contexts, 55.6% of it in visual rework rounds, and one QA
round alone idled overnight (~15.6h wall-clock) before producing a FAIL (§Summary, §1).
That is what unbounded iteration costs. The circuit breaker forces an early, loud stop:
on limit, stop tool use immediately, report what is missing, and wait for a human. Per
§Document Priority, when §5 trips the hand-back is Blocked/FAIL — never an error-laden PASS,
and never an extended loop. The same philosophy applies to pixel iteration: a difference that shrinks on every try is progress; tries that stop shrinking it run into the `fix_try` cap.

---

## §6 — Information hygiene and Generic citation: what an agent may not write

See Constitution §6.

**Why a constitution rule and not a skill note.** Every role writes durable text —
comments, specs, reports, commit messages — and lite mode loads no role skill at all, yet
lite agents commit too. Only a core constitution fragment reaches every dispatch arm, so
that is where a "never write this" rule has to live.

**Why Information hygiene has no exemption.** The origin is the design-asset leak recorded
in `CONTRIBUTING.md` ("Third-party assets are never committed"; backlog E104): a client's
design screenshots and a live design-tool file key sat in a public repository for about
three months, and removing them from the working tree did not remove them from history. A
leaked value is exposed no matter which artifact carries it, including a qa report or a
handoff note, so the rule names classes to describe rather than literal strings to quote.
The one carve-out is a value a tool's input schema demands verbatim: that is protocol the
tool validates, not prose a reader skims.

**Why Generic citation is a separate bullet.** A jargon-only citation is a legibility
defect, not a leak, so its blast radius is smaller and its scope narrower. It exempts
governance-internal artifacts (qa/review reports, `pending_notes`, handoff) and machine-validated
fields, because those are read by the tooling and its operators, not by an outside reader.
Keeping the two bullets apart also lets a future mechanical scanner target the leak
classes alone without judging prose quality. This bullet absorbs an earlier, never-built
readability proposal (backlog E107, which had exempted this repo's own bare ticket-id
comments); that exemption was dropped once the repo was headed for public readers who do
not run this tooling.

**Why the git list is a hard list (D10, generalized).** A destructive "fix" under
push-rejection pressure once discarded committed work — recovery is coordinator-owned,
never agent-improvised.

---

## §7 — External-reference policy: a spec is incomplete until its references are resolved

See Constitution §7.

The never-fired oversized-task gate (retrospective A0) and the "scope honesty" open question are the motivation. The prior rollout's
spec referenced a Figma file as the design source, but the design-auditor hit limits and
collapsed inline (taxonomy C5/A6), so the references were never fully fetched or verified —
node-ids "resolved" by name pointed at the wrong screens (`4888:*` was Network), and wrong
baselines produce meaningless diffs. The lesson: an external reference left unresolved is
not a harmless TODO; it silently narrows scope and corrupts every downstream comparison.

The rule therefore presumes a spec referencing external artifacts (URLs, design files,
ticket IDs, mockups, "see XYZ") **incomplete** until each reference is (a) fetched,
(b) indexed via `tw_index_prd` or equivalent, or (c) user-confirmed ignorable. Critically,
**no role may unilaterally treat a reference as out-of-scope** — that unilateral drop is
exactly how the setup-wizard run lost fidelity. Ownership is explicit: PM runs the initial audit
(the Resource Audit Gate), and the architect surfaces leftover references under
`Deferred Resources` so nothing falls through silently. The one reference PM does not fetch is a design file named by a ticket's `design` field: spec-workshop fetched its source, exported the baselines and wrote the file with the human ruling each value when the ticket was cut, so fetching the source again would let values nobody ruled on back into scope; a source described only by class names nothing to fetch, and `design: ignored` records the human's ruling that the source is ignorable. This is also why §1's
Design-baseline rule says to *flag* a design-versus-spec gap rather than drop it: the two
rules are the same discipline — surface the gap, never assume it away.
