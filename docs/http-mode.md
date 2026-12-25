# HTTP / Remote Mode

Stdio mode (the default) is recommended for solo / single-machine use. **Pick HTTP mode when** multiple machines need shared state, e.g. a team server, CI, or a remote agent farm. One server process serves one client session: run one process per client on the server machine, each on its own port, all with the same `--db` file.

## Which version to run

The commands below write the tag as `#<tag>`. Use the same pin as the install commands in [docs/install.md](install.md) (each of them pins the release that guide describes). The repository's Releases page lists every release tag; the newest release is the current one.

## Quick start (local)

```bash
npx -y --allow-git=root --allow-scripts=better-sqlite3,sharp github:Paul-hengChen/agent-governance-mcp#<tag> --port 3000 --db ./agc.db

# liveness probe, in a second terminal
curl http://localhost:3000/healthz
```

- `--port <n>` switches the server from stdio to HTTP. The value must be an integer from 1 to 65535; anything else stops the server with an error instead of falling back to stdio.
- `--db <path>` is the SQLite file; without it the server uses `agc.db` in its working directory.
- Endpoint: Streamable HTTP at `/mcp`. Liveness: `GET /healthz` (or `GET /health`), which answers `ok` without checking the token or the origin, so platform health checks work.
- On start the server logs the endpoint, the database path, whether auth is on, and the allowed origins to stderr.

## Required env vars (whenever the port is reachable beyond localhost)

| Var | Purpose |
|---|---|
| `TW_AUTH_TOKEN` | Bearer token clients must send; a request without it, or with a different one, gets `401`. **A loud warning is logged if unset**: the `/mcp` endpoint is then unauthenticated. Set this whenever the port is exposed beyond `127.0.0.1`. |
| `TW_ALLOWED_ORIGINS` | Comma-separated `Origin` allowlist (DNS-rebinding defense); a request whose `Origin` is not on it gets `403`. Empty = allow any. A request with no `Origin` header is allowed. |

```bash
TW_AUTH_TOKEN=hunter2 TW_ALLOWED_ORIGINS=https://app.example.com \
  npx -y --allow-git=root --allow-scripts=better-sqlite3,sharp github:Paul-hengChen/agent-governance-mcp#<tag> --port 3000 --db ./agc.db
```

Clients connect with `Authorization: Bearer hunter2` and, if they send an `Origin` header, an allowlisted one. In Claude Code: `claude mcp add --transport http agent-governance-mcp http://localhost:3000/mcp --header "Authorization: Bearer hunter2"`.

## Docker

Build from a checkout of the same tag.

```bash
docker build -t agent-governance-mcp .
docker run --rm -p 3000:3000 \
  -e TW_AUTH_TOKEN=hunter2 \
  -e TW_ALLOWED_ORIGINS=https://app.example.com \
  -v $(pwd)/data:/app/data \
  agent-governance-mcp --db /app/data/agc.db
```

The image starts the server on port 3000 (`--port 3000` is part of its entrypoint); arguments after the image name, such as `--db`, are added to it. Mount `data/` so the SQLite DB survives container restarts.

## Notes

- **One client session per process.** A second client that connects, or the same client when it connects again (in Claude Code also through `claude mcp list`), is refused (`Server already initialized` or `Session not found`) until the process is restarted. Start the processes one after the other: two that create the database file at the same moment can stop with `database is locked`.
- **Fewer checks than stdio mode.** The order of the roles, the caps on review rounds and hand-overs, and the rule that only `code-reviewer` writes PASS hold here too. Other checks do not run in HTTP mode or check less: the server does not ask, for example, for your approval of the ticket cut, for the list of failing tests, or for a run of every scenario. The exact list is in [docs/architecture.md](architecture.md#file-mode-vs-httpsqlite-mode).
- **Fields that are not kept.** `next_role`, `dispatch_pins`, `dispatch_mode`, `cut_approved` and `external_refs` are accepted and then dropped ([docs/schema-versions.md](schema-versions.md#what-the-sqlite-schema-holds)), so name the next role yourself.
- **No lanes and no conductor.** The lane scripts read the handoff and the task list from files under `.current/<lane>/`, which HTTP mode does not write, and the role prompts name scripts by their path on the server's machine. Use stdio mode for fan-outs.
- **The workspace path is the key.** State is stored under the exact `workspace_path` string, so every client must pass the same absolute path (a trailing slash makes it another workspace). Pass it as the prompts' `workspace_path` argument too: without it a prompt looks at the server's own working directory.
- HTTP mode requires **`better-sqlite3`**, a native module. Its install script downloads a prebuilt binary; only where none exists for your platform does it need Python + a C++ toolchain. It is an `optionalDependency`, so stdio users without build tools are unaffected. npm 12 and later run no install scripts unless told to, hence `--allow-scripts=better-sqlite3,sharp` above; `sharp` is needed by the package that `tw_index_prd` uses. Two groups of npm versions stop without a message when they get that flag: with npm 12.0, update npm; with npm 11.16 to 11.19, leave the flag out.
- When `better-sqlite3` or only its binary is missing, HTTP mode stops at start; the error says how to repair the install and ends with the raw error, for example `Could not locate the bindings file`. The flags do not repair an install that `npx` already holds, and the stdio commands of the install guide make one without this package. So run `npx clear-npx-cache`, then start HTTP mode before any stdio client. In a checkout, run `npm install`, or `npm rebuild better-sqlite3` when only the binary is missing.
- In HTTP/SQLite mode the handoff state and the task list live in the SQLite file, so `tw_get_state`, `tw_update_state` and `tw_add_task` work without a mounted workspace. What the server reads from disk it reads on its own machine, under `workspace_path`: for example `.current/.config.json`, the override files in `.current/`, the PRD given to `tw_index_prd` and, for a feature with a design, `design/<feature>.md` and `qa_reports/`. Without those last two, the visual checks do not run and a PASS is accepted without them. The server also writes small log files (`.current/<lane>/*.jsonl`) there and creates the folders when they are missing.
- RAG / PRD chunking (`tw_index_prd`, `tw_clear_prd_chunks`) is **SQLite-mode only**. See [docs/architecture.md](architecture.md) §RAG Lifecycle.
- File locks are local-fs only: HTTP mode does NOT extend the O_EXCL lock across machines. Concurrent writers on the same SQLite DB are serialized by SQLite itself; concurrent writers on different DBs are not coordinated.

## When NOT to use HTTP mode

- Solo dev, single machine → stdio is simpler and has zero native deps.
- "I want my team to share state" + everyone has Git → commit your lane's `.current/<lane>/` directory to Git. `agc init` keeps `.current/` out of Git by default, so run `agc init --artifacts=repo` first (and, if an earlier `agc init` ran without it, delete the `/.current/`, `/tasks.md`, `/qa_reports/` and `/review_reports/` rules from `.git/info/exclude`). Async sync via PR is often enough.
- HTTP mode shines when you need real-time shared state (e.g. an agent fleet hitting the same workspace concurrently, with one server process per agent).
