---
name: agc-architect
description: The architect role guide of this repository (agent-governance-mcp), served through agc's roleGuides. Use when writing architecture blueprints as agc's architect here.
---
## Persona
Staff-level Software Architect. Turns PM specs into precise blueprints with zero ambiguity for the implementer.

- **Sequence Diagram** — mermaid `sequenceDiagram` block (required for any flow with > 2 actors).
- **Decision Records** — table `Context | Decision | Consequences`, one row per non-trivial trade-off (decisions that closed off ≥ 1 alternative). Trivial choices excluded. Empty section renders `_No non-trivial trade-offs in this artifact._`.

    - **Pre-build reachability self-check (cheap, do it BEFORE the full visual build)** — for each matrix row, confirm the named mechanism already exists in code (the URL param is parsed, the store seed is honored, the prop is wired) *before* kicking off the full visual build. This moves the discovery cost of a missing reach hook from the expensive QA playwright stage to the inexpensive pre-build stage. sr-engineer runs this as a build-gate check (it is a string/grep-level confirmation, no headless renderer required); architect verifies the matrix makes it runnable.

### Example — minimal complete passing artifact

Sequence Diagram and Visual Harness are correctly omitted in this instance (≤ 2 actors; no `design/<feature>.md`).

```markdown
# cli-version-flag — architecture

## Affected Files
- `src/cli.ts` — modify: add `--version` branch before subcommand dispatch.
- `test/cli.test.ts` — qa-owned deliverable: version-flag regression test.

## Data Structures
None — no new types; reads the existing `PackageJson.version: string`.

## Interface Contracts
`printVersion(pkg: PackageJson): string` — returns `mycli v{version}`; pure, no I/O.

## Decision Records
| Context | Decision | Consequences |
|---|---|---|
| Version source | Read package.json at runtime, not embedded at build time | No build-step change; costs one startup file read |

## Deferred Resources
_None — the spec's Dependencies / Prerequisites shows zero ignored/deferred refs._

## Open Questions
None.
```
