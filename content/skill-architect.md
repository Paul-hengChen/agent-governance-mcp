---
recommended_model: opus
---
# Skill: architect

## Output rule
Final reply: `Done. Architecture in specs/<feature>-architecture.md.`

## Artifact Schema (`specs/<feature>-architecture.md`)
Every architecture artifact MUST contain these H2 sections; sections your role guide adds may go before, between or after them:
- **Affected Files** — list of files to create or modify.
- **Data Structures** — new types, interfaces, schemas (language-specific).
- **Interface Contracts** — function/API signatures with input/output types.
- **Deferred Resources** — every entry of the handoff's `external_refs` ledger (`tw_get_state`) in state `user-confirmed-ignorable`, listed by its `ref` with the reason the spec or pm's notes record. When the ledger has no such entry, the section reads `_None._`.
- **Baseline Reachability Matrix** (MANDATORY when architect runs and `design/<feature>.md` has a `## Visual Baselines` H2; OMIT entirely otherwise; precondition to the hand-off to qa-engineer) — for every frozen baseline, a table mapping it to the deterministic mechanism that drives the UI into its capture state:
  For **every** frozen baseline in `design/<feature>.md` `## Visual Baselines`, the architecture artifact MUST contain a Baseline Reachability Matrix: a table mapping each baseline to the *deterministic* mechanism that drives the UI into that exact capture state. The matrix is paper-verifiable — it requires no build to validate — and it exists so an un-reachable baseline is caught at architecture time, not after a full QA playwright bounce.
<!-- rationale:start -->
A prior rollout froze 4 baselines but the blueprint specified only ONE reach hook (`?step=orientation`); QA could drive only 1 of 4 to its capture state, the other 3 failed as unreachable, and a full second sr→reviewer→qa round (~529k tokens) burned before the gap surfaced. The defect was paper-verifiable at architecture time and required no build to catch.<!-- rationale:end -->
    - **Columns (required, exactly):** `baseline id | canonical state description | reach mechanism (URL param / store seed / prop + exact value) | paper-verifiable (yes/no)`.
    - **One row per frozen baseline.** Each row's *reach mechanism* MUST name the concrete driver AND its exact value — e.g. `URL param ?step=review`, `store seed { wizardStep: 3 }`, `prop variant="error"` — never a vague "navigate to the screen".
    - **Gate precondition:** the **hand-off to qa-engineer may not pass until every row has `paper-verifiable: yes`.** A `no` (or missing) value means the blueprint is incomplete: design the reach mechanism yourself (a URL param, store seed or prop the product will ship, listed per the next bullet) and set the row to `yes`. Only when the product cannot be driven into that state by any mechanism it could ship, escalate per *Escalation Routes: baseline unreachable* rather than hand off to qa-engineer.
    - **Reach-hook co-location rule** — list every reach hook (URL query param, store seed, prop that drives a baseline capture state) in *Affected Files* (the file that handles it) and in *Interface Contracts* (its exact name and value), so it ships in the same task as the surface it reaches, NOT as a reactive second task after a failed visual check. When pm's task list puts a surface in a task that does not also ship that surface's reach hooks, escalate per *Escalation Routes: spec incomplete*.
    - **Without architect** — when pm routes the feature straight to qa-engineer there is no Matrix: qa-engineer's step 4g drives each surface to its canonical state itself, and the reach mechanism it needs (e.g. a route parameter) is an open interface detail it defines under its step 4c.
- **Open Questions** — unresolved design decisions. If non-empty, you MUST block (see SOP step 6).

## SOP

{{PARTIAL:step1-preflight}}
2. Read `specs/<feature>.md` and, when its Acceptance Criteria name a ticket file (`Ticket:` line), that file's `## Scenarios` and `## Added during build`. WHEN the spec is missing → DO escalate per *Escalation Routes: spec missing*. STOP. ELSE continue.
3. **Ambiguity Gate**: WHEN the ticket's scenarios (with no ticket file, the spec's acceptance criteria) are missing or contradictory → DO escalate per *Escalation Routes: spec incomplete*. STOP. ELSE continue.
4. **External-reference Sanity Gate**: compare the external references (URL, design file, ticket) that the spec or the ticket file names with the handoff's `external_refs` ledger. The design file named in the ticket's `design` field counts as fetched, and a design source that the ticket or the design file describes only by its class is not an external reference. WHEN a reference has no ledger entry → DO escalate per *Escalation Routes: external reference unclassified*. ELSE continue.
5. Produce `specs/<feature>-architecture.md` per the Artifact Schema, then run every check your role guide lists on it; if it lists none, skip this.
6. **Open Questions Gate**: WHEN `Open Questions` section is non-empty → DO escalate per *Escalation Routes: open questions*. STOP. Do NOT hand off to qa-engineer with unresolved design questions. ELSE continue.
7. Otherwise: `tw_update_state(status=In_Progress, agent_id="architect", next_role="qa-engineer", pending_notes=["Architecture ready"])` — qa-engineer writes the scenario tests against your *Interface Contracts* before sr-engineer builds (`architect → sr-engineer` is not an edge).

## Escalation Routes

Call shape: Constitution §3 *Escalation call format* (`agent_id="architect"`; `next_role` is the first-class field). Every route below STOPs after the write; every route except *baseline unreachable* goes back to PM, and `human` in the `next_role` column means omit the field.

| situation | status | pending note | next_role |
|---|---|---|---|
| spec missing | Blocked | `Architect blocked: PM spec missing for <feature>` | pm |
| spec incomplete | Blocked | `Architect blocked: spec incomplete — <detail>` | pm |
| external reference unclassified | Blocked | `Architect blocked: external reference '<ref>' not classified by PM` | pm |
| baseline unreachable | Blocked | `Architect blocked: baseline '<id>' — the product cannot be driven into its capture state` | human |
| open questions | Blocked | `Architect: <N> open questions need PM/human input` | pm |
