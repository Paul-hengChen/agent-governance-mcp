<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E714-01 [P2] qa-engineer: apply the tests patch whole; check the new test file, lines 1–228: helpers and S1–S8 | depends_on: none
- [ ] T-E714-02 [P2] qa-engineer: check the new test file, lines 229–401: S10–S17; and the test of S9 | depends_on: T-E714-01
- [ ] T-E714-03 [P2] qa-engineer: the size limits and the pins of the constitution and the coordinator (S5, S7, S8) | depends_on: T-E714-01
- [ ] T-E714-04 [P2] qa-engineer: the pins and the copies of the code-reviewer, pm and architect SOPs (S2, S3, S11, S13) | depends_on: T-E714-01
- [ ] T-E714-05 [P2] qa-engineer: the pins of the integrator SOP, first part (S12, S13, S15, S16) | depends_on: T-E714-01
- [ ] T-E714-06 [P2] qa-engineer: the pins of the integrator SOP, second part (S12, S14, S15) | depends_on: T-E714-01
- [ ] T-E714-07 [P2] qa-engineer: the pins of the abandoned lane and the conductor SOP, and the golden files of the hook and the coordinator (S5, S7, S8, S10, S15) | depends_on: T-E714-01
- [ ] T-E714-08 [P2] qa-engineer: the golden files of the full constitution (S1–S7) | depends_on: T-E714-01
- [ ] T-E714-09 [P2] qa-engineer: the golden files of the lite constitution (S3, S6, S7); then the expected-red list from a run | depends_on: T-E714-02, T-E714-03, T-E714-04, T-E714-05, T-E714-06, T-E714-07, T-E714-08
- [ ] T-E714-10 [P2] sr-engineer: apply the text patch whole; the constitution's standards and gates (S1–S7) | depends_on: T-E714-09
- [ ] T-E714-11 [P2] sr-engineer: §4, the document order, the rationale, the coordinator and the introduction (S5, S7, S8, S9, S17) | depends_on: T-E714-10
- [ ] T-E714-12 [P2] sr-engineer: the SOPs of architect, pm, code-reviewer, reviewer-visual and conductor (S2, S3, S5, S10, S11, S13) | depends_on: T-E714-10
- [ ] T-E714-13 [P2] sr-engineer: the integrator SOP (S12–S16); then the checks the spec lists under "Checks after the texts are in" | depends_on: T-E714-11, T-E714-12
