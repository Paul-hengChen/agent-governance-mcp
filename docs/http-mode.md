# HTTP / Remote Mode

Stdio mode (the default) is recommended for solo / single-machine use. **Pick HTTP mode when** multiple machines need shared state, e.g. a team server, CI, or a remote agent farm.

## Which version to run

The commands below write the tag as `#<tag>`. Use the same pin as the install commands in [docs/install.md](install.md) (each of them pins the release that guide describes). The repository's Releases page lists every release tag; the newest release is the current one.

## Quick start (local)

```bash
npx -y github:Paul-hengChen/agent-governance-mcp#<tag> --port 3000 --db ./agc.db

# liveness probe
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
  npx -y github:Paul-hengChen/agent-governance-mcp#<tag> --port 3000 --db ./agc.db
```

Clients connect with `Authorization: Bearer hunter2` and an allowlisted `Origin` header.

## Docker

```bash
docker build -t agent-governance-mcp .
docker run --rm -p 3000:3000 \
  -e TW_AUTH_TOKEN=hunter2 \
  -e TW_ALLOWED_ORIGINS=https://app.example.com \
  -v $(pwd)/data:/app/data \
  agent-governance-mcp --db /app/data/agc.db
```

Build from a checkout of the same tag.

> **Known problem:** the Dockerfile's build stage copies `index.ts`, `tools/`, `guards/`, `prompts/`, `transport/` and `scripts/`, but not `gates/`, `schema/` or `lib/`, which the TypeScript build needs, so `docker build` fails at `npm run build`. Until the Dockerfile copies them, run the `npx` command above in a Node 20+ image of your own.

The image starts the server on port 3000 (`--port 3000` is part of its entrypoint); arguments after the image name, such as `--db`, are added to it. Mount `data/` so the SQLite DB survives container restarts.

## Notes

- HTTP mode requires **`better-sqlite3`**, a native module needing Python + a C++ toolchain on first install. It is an `optionalDependency`, so stdio users without build tools are unaffected; when it is missing, HTTP mode stops at start with an error that says so.
- In HTTP/SQLite mode, task storage moves into the SQLite adapter, so the server side needs no workspace filesystem. `tw_add_task` works without a mounted workspace.
- RAG / PRD chunking (`tw_index_prd`, `tw_clear_prd_chunks`) is **SQLite-mode only**. See [docs/architecture.md](architecture.md) §RAG Lifecycle.
- File locks are local-fs only: HTTP mode does NOT extend the O_EXCL lock across machines. Concurrent writers on the same SQLite DB are serialized by SQLite itself; concurrent writers on different DBs are not coordinated.

## When NOT to use HTTP mode

- Solo dev, single machine → stdio is simpler and has zero native deps.
- "I want my team to share state" + everyone has Git → commit your lane's `.current/<lane>/` directory to Git. Async sync via PR is often enough.
- HTTP mode shines when you need real-time shared state (e.g. an agent fleet hitting the same workspace concurrently).
