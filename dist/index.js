#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createHttpTransport } from "./transport/http.js";
import { ListToolsRequestSchema, CallToolRequestSchema, ListPromptsRequestSchema, GetPromptRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { cleanupStaleSessions } from "./guards/session.js";
import { setActiveStorage } from "./tools/storage.js";
import { TOOL_REGISTRY, PROMPT_REGISTRY } from "./tools/registry.js";
import { appendSpecContext, buildPromptForRole, loadIntroduction, normalizeWorkspacePath, } from "./prompts/build.js";
export { normalizeWorkspacePath };
export function looksLikePath(s) {
    return /[/\\]/.test(s) || s.startsWith(".") || s.startsWith("~");
}
function startsAtRootOrHome(s) {
    return (path.isAbsolute(s) ||
        s === "~" ||
        s.startsWith("~/") ||
        (process.platform === "win32" && s.startsWith("~\\")));
}
function isWorkspaceArgument(s) {
    if (!looksLikePath(s))
        return false;
    try {
        return fs.statSync(normalizeWorkspacePath(s)).isDirectory();
    }
    catch {
        return startsAtRootOrHome(s);
    }
}
export function resolveWorkspacePath(args) {
    let resolved;
    let source;
    if (typeof args?.workspace_path === "string" &&
        args.workspace_path &&
        isWorkspaceArgument(args.workspace_path)) {
        resolved = args.workspace_path;
        source = "workspace_path arg";
    }
    else if (process.env.CLAUDE_PROJECT_DIR) {
        resolved = process.env.CLAUDE_PROJECT_DIR;
        source = "CLAUDE_PROJECT_DIR env";
    }
    else {
        resolved = process.cwd();
        source = "cwd fallback";
    }
    resolved = normalizeWorkspacePath(resolved);
    const managed = fs.existsSync(path.join(resolved, ".current")) ||
        fs.existsSync(path.join(resolved, "tasks.md"));
    return { path: resolved, source, managed };
}
function formatZodError(err) {
    return err.issues
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("; ");
}
function introductionOption() {
    if (process.argv.includes("--port"))
        return {};
    try {
        const instructions = loadIntroduction(resolveWorkspacePath(undefined).path);
        return instructions === undefined ? {} : { instructions };
    }
    catch (err) {
        console.error(`agc introduction not sent: ${err instanceof Error ? err.message : String(err)}`);
        return {};
    }
}
const server = new Server({ name: "agent-governance-mcp", version: "6.5.0" }, { capabilities: { tools: {}, prompts: {} }, ...introductionOption() });
server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: PROMPT_REGISTRY.map((e) => ({
        name: e.name, description: e.description, arguments: e.arguments,
    })),
}));
server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const { path: ws, source } = resolveWorkspacePath(args);
    const entry = PROMPT_REGISTRY.find((e) => e.name === name);
    if (!entry)
        throw new Error(`Prompt not found: ${name}`);
    const result = buildPromptForRole(entry.skillFile, entry.description, ws, false, source);
    return appendSpecContext(result, ws, name);
});
server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_REGISTRY.map((e) => ({
        name: e.name, description: e.description, inputSchema: e.inputSchema,
        ...(e._meta ? { _meta: e._meta } : {}),
    })),
}));
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        const entry = TOOL_REGISTRY.find((e) => e.name === name);
        if (!entry) {
            return {
                content: [{ type: "text", text: `❌ Tool not found: ${name}` }],
                isError: true,
            };
        }
        return await entry.run(args);
    }
    catch (error) {
        if (error instanceof z.ZodError) {
            return {
                content: [{ type: "text", text: `❌ Invalid arguments for ${name}: ${formatZodError(error)}` }],
                isError: true,
            };
        }
        if (error instanceof Error)
            console.error(`agc tool ${name} threw: ${error.stack ?? error.message}`);
        const message = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: message }], isError: true };
    }
});
setInterval(() => cleanupStaleSessions(60 * 60 * 1000), 30 * 60 * 1000).unref();
(async () => {
    try {
        const readFlagValue = (flag) => {
            const i = process.argv.indexOf(flag);
            if (i === -1)
                return undefined;
            const value = process.argv[i + 1];
            if (value === undefined || value.startsWith("--")) {
                throw new Error(`Missing value for ${flag}.`);
            }
            return value;
        };
        const portRaw = readFlagValue("--port");
        const dbRaw = readFlagValue("--db");
        if (portRaw !== undefined) {
            if (!/^\d+$/.test(portRaw)) {
                throw new Error(`Invalid --port value: "${portRaw}". Must be an integer 1–65535.`);
            }
            const port = parseInt(portRaw, 10);
            if (port < 1 || port > 65535) {
                throw new Error(`Invalid --port value: ${port}. Must be 1–65535.`);
            }
            const dbPath = dbRaw ?? path.join(process.cwd(), "agc.db");
            let sqliteStorage;
            try {
                sqliteStorage = new (await import("./tools/storage-sqlite.js")).SqliteHandoffStorage(dbPath);
            }
            catch (err) {
                if (!(err instanceof Error && err.message.includes("better-sqlite3")))
                    throw err;
                throw new Error("HTTP mode needs better-sqlite3, and this install of agc cannot load it. " +
                    "With npx: run `npx clear-npx-cache`, then start HTTP mode again with the whole command of agc's `docs/http-mode.md` and without `--omit=optional`. " +
                    "In a checkout: run `npm install`, or `npm rebuild better-sqlite3` if the package is already there. " +
                    `Underlying error: ${err.message}`);
            }
            setActiveStorage(sqliteStorage);
            const authToken = process.env.TW_AUTH_TOKEN?.trim() || undefined;
            const allowedOrigins = process.env.TW_ALLOWED_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
            if (!authToken) {
                console.error("⚠️  WARNING: HTTP mode started with no TW_AUTH_TOKEN. " +
                    "The /mcp endpoint is unauthenticated — anyone reaching this port can read/write " +
                    "handoff state for any workspace_path. Set TW_AUTH_TOKEN before exposing beyond localhost.");
            }
            const { transport, listen, close } = createHttpTransport(port, { authToken, allowedOrigins });
            await listen();
            await server.connect(transport);
            console.error(`🛡️ Agent Governance MCP is online (HTTP :${port}). MCP endpoint: http://localhost:${port}/mcp`);
            console.error(`   Storage: SQLite → ${dbPath}`);
            console.error(`   Auth: ${authToken ? "Bearer token required" : "DISABLED"}`);
            console.error(`   Allowed Origins: ${allowedOrigins.length > 0 ? allowedOrigins.join(", ") : "(any)"}`);
            let shuttingDown = false;
            const shutdown = (signal) => {
                if (shuttingDown)
                    return;
                shuttingDown = true;
                console.error(`\n📴 Received ${signal}, shutting down…`);
                const forceExit = setTimeout(() => {
                    console.error("⏱️  Shutdown timed out after 10s, forcing exit.");
                    process.exit(1);
                }, 10_000);
                forceExit.unref();
                close()
                    .catch((err) => console.error("HTTP close error:", err))
                    .finally(() => {
                    try {
                        sqliteStorage.close();
                    }
                    catch (err) {
                        console.error("SQLite close error:", err);
                    }
                    clearTimeout(forceExit);
                    process.exit(0);
                });
            };
            process.on("SIGTERM", shutdown);
            process.on("SIGINT", shutdown);
        }
        else {
            const transport = new StdioServerTransport();
            await server.connect(transport);
            console.error("🛡️ Agent Governance MCP is online. (Tools + Prompts + Guards)");
        }
    }
    catch (err) {
        const message = err instanceof Error ? (err.stack ?? err.message) : String(err);
        console.error("❌ Agent Governance MCP failed to start:", message);
        process.exit(1);
    }
})();
//# sourceMappingURL=index.js.map