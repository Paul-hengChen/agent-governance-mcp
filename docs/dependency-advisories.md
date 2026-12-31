# Dependency advisory decision record

This file is the dependency-advisory record that Constitution §6
(`content/const-15-core-tail.md`, *Dependency audit at build gate*) points
every build-running role to. Each advisory this project has decided on has an
entry here with its id, its decision and its re-review trigger. A HIGH or
CRITICAL `npm audit --audit-level=high` finding blocks a build unless its
advisory id has an entry here, recorded before the finding was passed, whose
re-review trigger has not fired. A note in a pull request or commit
description is never a waiver.

Keep every id written out in full.
Advisory pages are at `https://github.com/advisories/<id>`; those of libheif
are at `https://github.com/strukturag/libheif/security/advisories/<id>`.

## How to use this record

When `npm audit --audit-level=high` flags a package, look up each advisory id:

- **Listed, decision "upgrade", and the advisory still fires**: something
  regressed (a fresh install resolved an older version), or a new advisory
  covers the upgraded version. Treat it as a build failure; this record does
  not cover it.
- **Listed, decision "accept", and the trigger has not fired**: expected and
  non-blocking; cite the entry.
- **Not listed**: a new advisory. Stop (`status: Blocked`) and hand back for a
  decision (upgrade, accept with a rationale, or drop the dependency). The
  decision is recorded here in the change that resolves it.

The release runner (this repository's own release skill,
`.claude/skills/agc-release-engineer/scripts/release.mjs`, not agc tooling)
only matches ids; whether a re-review trigger has fired is
a human check. A trigger marked *attention-dependent* is watched by no test
and no gate.

## Current dependency versions

Checked with `npm ls --all` against `package-lock.json`:

| package | declared in `package.json` | installed | reached through |
|---|---|---|---|
| `@modelcontextprotocol/sdk` | `dependencies` `^1.32.1` | `1.32.1` | direct |
| `js-yaml` | `dependencies` `^4.3.2` | `4.3.2` | direct |
| `zod` | `dependencies` `^4.6.6` | `4.6.7` | direct; deduped under the SDK, `zod-to-json-schema` and the dev-only `@anthropic-ai/sdk` |
| `@xenova/transformers` | `optionalDependencies` `^2.17.2` | `2.17.2` | direct (optional) |
| `sharp` | `overrides` `^0.35.6` | `0.35.6` | `@xenova/transformers` |
| `protobufjs` | `overrides` `^7.5.8` | `7.6.4` | `@xenova/transformers` → `onnxruntime-web@1.14.0` → `onnx-proto@4.0.4` |
| `qs` | `overrides` `^6.15.2` | `6.15.2` | SDK → `express@5.2.1` (and its `body-parser`) |
| `fast-uri` | — | `3.1.7` | SDK → `ajv@8.20.0` |
| `ip-address` | — | `10.5.0` | SDK → `express-rate-limit@8.5.1` |
| `proxy-addr` | — | `2.0.8` | SDK → `express@5.2.1` |
| `body-parser` | — | `2.4.0` | SDK → `express@5.2.1` |
| `cross-spawn` | — | `7.1.2` | SDK |
| `hono` | — | `4.12.27` | SDK (and `@hono/node-server`) |
| `@hono/node-server` | — | `1.19.14` | SDK |
| `esbuild` | — | `0.27.7` | dev dependency `tsx@4.21.0` |

What this project imports from the SDK: `server/index.js`, `server/stdio.js`
and `types.js` (`index.ts`), `server/streamableHttp.js` (`transport/http.ts`)
and `types.js` (`tools/registry.ts`). It imports no `client/*` module and no
`server/express.js` or `server/auth/*` module. No source file imports
`express`, `body-parser` or `cross-spawn`, or sets `trust proxy`;
`transport/http.ts` builds its server with `node:http` `createServer`.

The RAG path (`tools/rag.ts`) loads `@xenova/transformers` with a dynamic
`import()` (`loadXenova()`) only in SQLite mode: `tw_index_prd`
(`handleIndexPrd()`) and `tw_clear_prd_chunks` (`handleClearPrdChunks()`) refuse
outside it, and the only other caller of `embedText()` is `queryPrdSpec()` in
`tools/storage-sqlite.ts`.
Stdio mode, the default, never loads it. The pipeline embeds text only; it
never decodes an image.

## HIGH and CRITICAL advisories

### js-yaml — CPU exhaustion in merge keys and `!!omap`

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-52cp-r559-cp3m` (quadratic CPU via merge-key chains) | `<4.3.0` | `4.3.0` |
| `GHSA-5p4m-2wfm-xmqj` (`!!omap` resolution) | `<4.3.1` | `4.3.1` |
| `GHSA-2883-xcg3-v3hh` (`maxTotalMergeKeys` does not limit CPU for empty merge sources) | `4.0.0 - 4.3.1` | `4.3.2` |

- **Reachability**: reachable. `yaml.load` parses the YAML block of
  `.current/<lane>/handoff.md` on every handoff read
  (`tools/handoff-parse.ts:91` and `:263`) and again in `tools/drift.ts:173`;
  a hand-edited or hostile handoff file reaches the parser on nearly every tool
  call.
- **Decision**: upgrade. `package.json` declares `^4.3.2`, so a fresh install
  cannot resolve a vulnerable version. In range under `^4`; no override.
- **Re-review trigger**: a new js-yaml advisory against `>=4.3.2`, or a
  dependency pinning `js-yaml` below `4.3.2`.
- **Temporary decision, 2027-01-01**: accept `GHSA-2xrw-5p2q-h55j` (high;
  vulnerable `>=4.0.0 <4.3.3`) until the upgrade to `4.3.3`
  (`docs/tickets/E751.md`) is merged. The roles that make the upgrade run the
  build before the new version is in. The risk until then: a hostile handoff
  file can end the server process. **Re-review trigger**: that upgrade is
  merged, or the release gate of v6.6.0 starts, whichever comes first.

### fast-uri — host confusion and SSRF in URI normalization

| id | vulnerable | upgraded to |
|---|---|---|
| `GHSA-v2hh-gcrm-f6hx`, `GHSA-7p8r-x3mc-p8w7`, `GHSA-4c8g-83qw-93j6` (host confusion: backslash authority delimiter, failed IDN canonicalization) | `3.0.0 - 3.1.4` | `3.1.5` |
| `GHSA-5jgf-p345-68v8`, `GHSA-jqff-g426-hqxp` (host confusion), `GHSA-f65p-4m7j-42xc`, `GHSA-fph4-wmhf-6fwf` (SSRF) | `3.0.0 - 3.1.5` | `3.1.7` |

- **Reachability**: `fast-uri` is used only by `ajv` inside the SDK's request
  validation. This project has no direct `ajv` use (no `addSchema`, no
  `loadSchema`, no `$ref`), so `ajv` resolves references against its
  in-memory registry and never fetches a URI: the SSRF advisories have no
  sink. The host-confusion advisories sit in server-internal URI comparison
  that no tool argument steers.
- **Decision**: upgrade to `3.1.7`, lockfile only (`npm update fast-uri
  --package-lock-only`); `3.1.7` is inside `ajv`'s declared `^3.0.1`. No
  `package.json` change, no override.
- **Re-review trigger**: a new fast-uri HIGH or CRITICAL advisory against
  `>=3.1.7`, or `ajv` lowering its range below `3.1.7`. A fix shipped only in
  `fast-uri@4.x` is outside `ajv`'s range: decide it as an `ajv` / SDK upgrade,
  not as an out-of-range override.

### ip-address — leading-zero octet SSRF

| id | vulnerable | upgraded to |
|---|---|---|
| `GHSA-mwp4-54f8-5fhr` (`Address4` reads leading-zero octets as decimal; resolvers read them as octal) | `<=10.3.0` | `10.5.0` |

- **Reachability**: unreachable. Inside the SDK only the OAuth handlers under
  `server/auth/handlers/` import `express-rate-limit`; this project imports none
  of them, and its HTTP mode (`transport/http.ts`) has no rate limiter.
- **Decision**: upgrade to `10.5.0`, lockfile only; inside
  `express-rate-limit`'s declared `^10.2.0`.
- **Re-review trigger**: `express-rate-limit` lowering its range below
  `10.5.0`, or a new ip-address HIGH or CRITICAL advisory against `>=10.5.0`.
  Two moderate siblings of this advisory, `GHSA-4xrf-jv44-h6hh` and
  `GHSA-22jq-vg5j-6vgg`, are below the gate and not decided here; re-check them
  if either is promoted to HIGH.

### sharp — native image-decoder CVEs (libvips, libheif, librsvg)

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-f88m-g3jw-g9cj` (inherited libvips CVEs) | `<0.35.0` | `0.35.0` |
| `GHSA-rgj7-g3m4-5g8c` (inherited libheif `GHSA-g89c-p67h-r497` and `GHSA-2jg2-4ch7-h545`) | `<0.35.4` | `0.35.4` |
| `GHSA-wq5f-xc86-pv6w` (inherited librsvg use-after-free; can lead to code execution on glibc Linux) | `<0.35.5` | `0.35.5` |
| libheif's own high advisories, for which sharp published none: `GHSA-2g6j-vhr6-6wrj`, `GHSA-48p4-gj45-w9v6`, `GHSA-6fqc-p7r8-2g36`, `GHSA-73j7-gvm9-x8q6`, `GHSA-74mj-m37q-h3q9`, `GHSA-7qm8-hj35-269r`, `GHSA-9rpf-2x22-78m9`, `GHSA-fcmw-5764-7rq8`, `GHSA-fpr5-xpfr-vcq3`, `GHSA-h4h8-qgvc-m7r2`, `GHSA-hhg3-fxg7-3gxw`, `GHSA-hpg4-g2gc-pq42`, `GHSA-jx54-6rm6-2cgj`, `GHSA-pfcm-ffqg-84hx`, `GHSA-q7mw-2fmm-5q94`, `GHSA-rcqc-842v-m26h`, `GHSA-xwcv-cp39-m2w4` | `<0.35.6` (bundles libheif 1.23.5 or older) | `0.35.6` (bundles libheif 1.23.7) |

- **Reachability**: `sharp` is a transitive dependency of the optional
  `@xenova/transformers`, loaded only in SQLite mode (see *Current dependency
  versions*). In SQLite mode `@xenova/transformers` imports `sharp` at module
  load, so the native binding is resident, but the pipeline is text-only
  feature extraction and never passes an image to a decoder, which is where
  every one of these bugs lies. This is context, not the decision: an upgrade
  is cheaper than arguing reachability for each new advisory.
- **Decision**: upgrade through `package.json` `overrides`:
  `"sharp": "^0.35.6"`. This project never declares `sharp` directly; the
  override lifts it above `@xenova/transformers`' own `^0.32.0`.
  - **Platform risk**: `^0.35.6` is outside `@xenova/transformers`' declared
    range, and sharp `0.35` dropped some platform builds. `sharp` and its
    `@img/*` prebuilt binaries are `optional: true` in the lockfile and
    `@xenova/transformers` is an optional dependency, so on a dropped platform
    `npm install` still succeeds and RAG reports itself unavailable through the
    dynamic-import guard in `loadXenova()` (`tools/rag.ts`). `node scripts/smoke-rag.mjs`
    checks the RAG path on the machine it runs on.
- **Re-review trigger**: a new advisory against `>=0.35.6` in sharp itself, or
  one that covers the bundled version of any library listed in
  `sharp.versions` (libvips, libheif, librsvg or any other;
  attention-dependent, because `npm audit` lists only sharp's own advisories);
  RAG or SQLite mode gaining any image input (attention-dependent);
  `@xenova/transformers`
  publishing a release that pins `sharp` itself (the override may then be
  dropped or must be re-checked); or a user or CI reporting a missing sharp
  binary on a platform.

### @xenova/transformers — flagged as the dependent of sharp

- **Advisories**: none filed against the package itself; `npm audit` lists it
  when the `sharp` it depends on is vulnerable (the ids in the sharp entry).
- **Decision**: closes with the sharp entry. The package stays at `2.17.2`.
- **Re-review trigger**: the same as the sharp entry.

### @modelcontextprotocol/sdk — OAuth client could send credentials to a server-chosen authorization server

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-6qxp-vccf-f47h` (CVE-2026-104850; high; stored credentials not bound to their authorization server) | `>=1.12.0 <1.31.0` | `1.31.0` |

- **Reachability**: unreachable. The advisory covers only the SDK's OAuth
  client paths and says SDK-built servers and stdio clients are not affected.
  This project is an MCP server only and imports no client module.
- **Decision**: upgrade. `package.json` declares `^1.32.1`; the lockfile has
  `1.32.1`. In range under `^1`; no override.
- **Re-review trigger**: a new SDK advisory against `>=1.32.1`; this project
  importing any SDK client or OAuth module (attention-dependent); or a move to
  the SDK's `2.x` package split (`@modelcontextprotocol/client`, `core`,
  `server`), whose fixed versions differ, so this entry does not carry over.

### proxy-addr — IP spoofing through an IPv4-mapped IPv6 trust subnet

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-jqcg-44mw-7w3h` (CVE-2026-90711; critical) | `>=1.1.0 <2.0.8` | `2.0.8` |

- **Reachability**: unreachable. The bug matters only to an Express app that
  sets a `trust proxy` subnet; this project uses no Express (see *Current
  dependency versions*).
- **Decision**: upgrade to `2.0.8`, lockfile only; inside `express`'s declared
  `^2.0.7`. No `package.json` change, no override.
- **Re-review trigger**: `express` lowering its range below `2.0.8`, or a new
  proxy-addr advisory against `>=2.0.8`; or this project starting to use
  Express or `trust proxy` (attention-dependent).

### zod — memory exhaustion validating oversized arrays

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-mrhx-c7xc-m3w5` (CVE-2023-54404; one issue object per failing element, no cap) | `<4.6.6` | `4.6.6` |

- **Reachability**: reachable. `tools/registry.ts` validates every tool call's
  arguments with zod, and the SDK runs every inbound JSON-RPC message through
  the same root copy, with uncapped `z.array` schemas (for example
  `clientInfo.icons` on `initialize`). This project's own arrays
  (`completed_tasks`, `pending_notes`, `review_task_ids`, `external_refs`,
  `ac_execution_log` and the two lists in `expected_red_diff`) carry `.max()`
  caps, which is not relied on.
- **Decision**: upgrade. `package.json` declares `^4.6.6` (the first fixed
  version), because npm ignores a dependency's lockfile: for a consumer
  installing this package the declared range is the only constraint. The
  range stays inside the SDK's `^3.25 || ^4.0`, so the SDK keeps deduping to
  the root copy. No override.
- **Re-review trigger**: a new zod advisory against `>=4.6.6`; the SDK
  narrowing its zod range so that a nested vulnerable copy appears under
  `node_modules/@modelcontextprotocol/sdk/node_modules/zod`; or a move to zod
  `5.x`, which does not carry this entry over.

### body-parser — process crash from trailing bytes after a compressed body

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-27r3-jxmh-p828` (CVE-2026-111181; uncaught decoder error ends the process) | `>=2.0.0 <2.4.0` | `2.4.0` |
| `GHSA-v422-hmwv-36x6` (low; an invalid `limit` value disables size enforcement) | `<2.3.0` | `2.3.0` |

- **Reachability**: unreachable. No source file imports `express` or
  `body-parser`, and none of the SDK modules this project imports loads them.
- **Decision**: upgrade to `2.4.0`, lockfile only; inside `express`'s declared
  `^2.2.1`. The low advisory is cleared by the same version. No override (npm
  applies `overrides` only from the root project, so it would not reach
  consumers).
- **Re-review trigger**: `express` lowering its range below `2.4.0`, or a new
  body-parser advisory against `>=2.4.0`; or this project starting to use
  Express or body-parser (attention-dependent).

### cross-spawn — command injection on Windows when spawning batch files

| id | vulnerable | fixed in |
|---|---|---|
| `GHSA-ghv9-86vm-4v8m` (critical) | `>=7.0.0 <7.1.0` | `7.1.0` |
| `GHSA-w3gc-668g-rf8f` (high; a command that is not a plain program name or path) | `>=7.0.0 <7.1.1` | `7.1.1` |

- **Reachability**: unreachable. Inside the SDK only `client/stdio.js` imports
  cross-spawn; this project imports no client module. Both bugs also need
  Windows and a batch-file target.
- **Decision**: upgrade to `7.1.2`, lockfile only; inside the SDK's declared
  `^7.0.5`. No `package.json` change, no override.
- **Re-review trigger**: the SDK lowering its range below `7.1.2`, or a new
  cross-spawn advisory against `>=7.1.2`; or this project importing an SDK
  client module such as `client/stdio.js` (attention-dependent). A move to
  cross-spawn `8.x` does not carry this entry over.

## What a person gets who installs agc through `npx`

npm applies the `overrides` of the project it installs for, never those of a
dependency. So the `sharp` and `protobufjs` rows above hold for a checkout of
this repository, not for a person who starts agc with `npx github:…`. Measured
on 2026-12-25 with v6.0.1:

| install | `sharp` | `protobufjs` | `npm audit --audit-level=high` |
|---|---|---|---|
| `npx`, complete | `0.32.6` | `6.11.6` | 6 high: these two and the four packages that bring them in |
| `npx --omit=optional` | not installed | not installed | the same 6, although they are not there; none when it also gets `--omit=optional` |

- **Reachability**: both come with `@xenova/transformers`, an optional
  dependency. Only `tools/rag.ts` loads it, and only HTTP mode uses that file's
  index. Stdio mode never loads it.
- **Decision**: a known limit of HTTP mode. The install commands for stdio mode
  leave the optional packages out (`--omit=optional`). HTTP mode needs them
  until `@xenova/transformers` is replaced, see *Rejected options*. The ids of
  the `protobufjs` findings are left out on purpose, for the reason given under
  *Below the HIGH gate*.
- **Re-review trigger**: `@xenova/transformers` replaced or removed; stdio mode
  loading an optional package (attention-dependent).

## Rejected options

- **Replacing `@xenova/transformers` with `@huggingface/transformers`**: its
  release checked at decision time still depended on `sharp: ^0.34.5`, inside
  the vulnerable range, so the swap bought nothing and changed the API.
  Checked again on 2026-12-25: release 4.3.2 depends on `sharp: ^0.35.4`, which
  resolves to the fixed `0.35.6`, so the first reason no longer holds. The swap
  still changes the API that the RAG code uses and is left to a change of its
  own.
- **`npm audit fix --force`**: proposes a semver-major downgrade of
  `@xenova/transformers` to `1.4.2`, which predates API the RAG code uses.
- **Plain `npm audit fix`**: moves packages across the SDK and `hono` stack
  beyond the advisory being decided. Each entry above uses a targeted recipe
  (a `package.json` floor, an `overrides` entry, or `npm update <package>
  --package-lock-only`) instead.

## Below the HIGH gate: moderate and low findings

`npm audit --audit-level=high` exits 0. The findings below are moderate or
low. They are recorded, not decided: nothing at this severity blocks a build.

| package | severity | reached through | recorded advisory ids | further findings in `npm audit` |
|---|---|---|---|---|
| `hono` | moderate, low | SDK | `GHSA-8j4g-w8fx-2239`, `GHSA-f23p-vx2j-j53r`, `GHSA-79qm-7rj5-m7r9`, `GHSA-54fx-42gc-7vw4` | 11 more |
| `@hono/node-server` | moderate | SDK | `GHSA-frvp-7c67-39w9` | 2 more |
| `fast-uri` | moderate, low | SDK → `ajv` | none | 5 |
| `ip-address` | moderate | SDK → `express-rate-limit` | none | 5 |
| `qs` | moderate | SDK → `express` | `GHSA-x5fp-wj9c-mxmx`, `GHSA-4mjr-xmp4-gh2g` | 1 more |
| `protobufjs` | moderate, low | `@xenova/transformers` → `onnxruntime-web` → `onnx-proto` | `GHSA-j3f2-48v5-ccww` | 2 more |
| `esbuild` | low | dev dependency `tsx` | `GHSA-g7r4-m6w7-qqqr` | none |

The "further findings" column counts advisories by package only. Their ids are
left out on purpose: the release runner (the `agc-release-engineer` skill's
`release.mjs`, not agc tooling) treats any advisory id written in this
file as disposed of, so writing an undecided id here would let it pass the
`ADVISORY_UNDISPOSED` check if it is ever promoted to HIGH. Run `npm audit` for
the current ids.

- **Decision**: none taken. The `qs` (`^6.15.2`) and `protobufjs` (`^7.5.8`)
  overrides predate these advisories and do not clear them. `esbuild` is a
  development-time dependency only (its advisory concerns the esbuild dev
  server on Windows, which this project does not run).
- **Re-review trigger**: any of these is promoted to HIGH or CRITICAL, or a
  ticket takes on the SDK / `hono` upgrade or this group. Promotion of a
  finding counted only by package stops the release runner (the
`agc-release-engineer` skill's `release.mjs`) with
  `ADVISORY_UNDISPOSED`. Promotion
  of a recorded id does not stop the runner, because its id is in this file:
  `npm audit --audit-level=high` still fails, and that failure needs an entry
  above. Either way, start from a fresh `npm audit`, not from this table.
