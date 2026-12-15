# Stack pack: default

The text the sr-engineer, qa-engineer and code-reviewer SOPs carry when no stack is chosen. Each `## <role>`
section fills that role's slots; each `### <slot>` heading opens one slot, its value running to the next heading.

## sr-engineer

### references

### geometry-read

      - **Read method — mandatory (Tier A):** inspect the implementation's **source CSS / SCSS / Tailwind / inline-style literals** for the root container — width, max-width, height (for fixed stages), outer margins, and stage type — and compare those numbers directly against the `## Layout / Canvas` values. This is a string/numeric equality check on declared dimensions; NO headless renderer, NO dev-server fetch, NO `getBoundingClientRect`, NO screenshot is required, and none must be added to the repo for this step.
      - **Read method — optional:** if a running/built environment already exists in the workspace, you MAY additionally read computed CSS (e.g. `getBoundingClientRect()` via an existing headless snapshot or dev-server URL). This is purely optional context; the literal-inspection path above is the baseline that must always work.

### render-self-check

build the widget in the isolation harness (`/dev/kitchen-sink` or a story route), render it (existing playwright/headless harness

### build-check

`npx tsc --noEmit` / `mypy .` / `cargo check`.

### security-checks

   - No obvious injection vectors (SQL, command, XSS, path traversal).

## qa-engineer

### references

### test-runner

`npm test` / `pytest` / `cargo test`

## code-reviewer

### references

### coverage

when tooling measures it

### suite-run

headlessly
