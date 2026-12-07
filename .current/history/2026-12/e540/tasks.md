<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E540-01 [P0] qa-engineer: S1, S2 — run the ticket's two verification commands on the base tree; write qa_reports/expected-red_e540-doc-contradictions.txt listing both (each exits 1 on base); no test file | depends_on: none
- [x] T-E540-02 [P0] sr-engineer: S1 — reword the CONTRIBUTING.md opening paragraph: task list is .current/<lane>/tasks.md beside the handoff; root tasks.md is an index the tw_* tools never write, one pointer line under ## Closed Lanes per lane close; drop "sits at the root" | depends_on: T-E540-01
- [x] T-E540-03 [P0] sr-engineer: S2 — reword the docs/install.md line beginning `timeout` is **seconds** (:407) to say below 60 can make the first cold-start npx install time out, the most common cause of a hook that does nothing; no 30 on that line; "timeout": 60, checklist ≥ 60, PostToolUse "timeout": 10 and install pins unchanged | depends_on: T-E540-01
