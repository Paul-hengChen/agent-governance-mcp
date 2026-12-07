<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E521-01 [P0] qa-engineer: E521 S2, S3 in test/e405-release-runner.test.mjs — template writes docs/install.md; bumpVersionFiles unit test with installText; start status compare adds docs/install.md; start without an install pin stops VERSION_INCOHERENT naming docs/install.md, nothing written | depends_on: none
- [x] T-E521-02 [P0] qa-engineer: E521 S4, S5 in test/e394-release-script.test.mjs (fixture + workTree write docs/install.md; prepare stops VERSION_INCOHERENT on a missing #v1.2.4 / leftover #v1.2.3 install pin); test/e463-release-gh-checks.test.mjs fixture writes docs/install.md | depends_on: none
- [x] T-E521-03 [P0] qa-engineer: E521 S6 — re-pin L:E67a in test/e394-release-sop.test.mjs (Artifact list + step 7 name docs/install.md next to README.md); write qa_reports/expected-red_e521-install-pins.txt incl. the S1 command | depends_on: T-E521-01, T-E521-02
- [x] T-E521-04 [P0] sr-engineer: E521 S1 — the ten #v4.0.0 pins in docs/install.md become #v5.0.0, no other wording | depends_on: T-E521-03
- [x] T-E521-05 [P0] sr-engineer: E521 S2–S5 — scripts/release.mjs bumpVersionFiles rewrites/requires docs/install.md pins; stepBumps writes it; prePrepare requires #vX.Y.Z and no previous-tag pin in docs/install.md | depends_on: T-E521-03
- [x] T-E521-06 [P1] sr-engineer: E521 S6 — content/skill-release-engineer.md Artifact list and step 7 name docs/install.md next to README.md; SOP ≤ 15000 bytes, no version literal | depends_on: T-E521-03
