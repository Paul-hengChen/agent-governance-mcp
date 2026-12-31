<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E751-01 [P1] sr-engineer: E751 S1-S4 (all command scenarios, spec specs/e751-js-yaml-4-3-3.md) — package.json declares js-yaml ^4.3.3; package-lock.json written with npm 10 (npx -y npm@10 install --package-lock-only); js-yaml entry and version row of docs/dependency-advisories.md as the ticket's Context gives them, temporary decision removed; rm node_modules (link only), npm ci; commit, then run the four verification commands; npm audit --audit-level=high exits 0 | depends_on: none
