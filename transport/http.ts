import * as http from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

const MAX_BODY_BYTES = 1_048_576;

export interface HttpTransportOptions {
  authToken?: string;
  allowedOrigins?: string[];
}

function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let raw = "";
    let bytes = 0;
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => {
      bytes += Buffer.byteLength(chunk, "utf8");
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error(`Request body exceeds ${MAX_BODY_BYTES} bytes`));
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw.length > 0 ? (JSON.parse(raw) as unknown) : undefined);
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    timingSafeEqual(bufA, bufA);
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function extractBearer(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

function normalizeOrigin(origin: string): string {
  return origin.trim().toLowerCase().replace(/\/$/, "");
}

function isOriginAllowed(originHeader: string | undefined, allowlist: string[]): boolean {
  if (!originHeader) return true;
  if (allowlist.length === 0) return true;
  const normalized = normalizeOrigin(originHeader);
  return allowlist.some((allowed) => normalizeOrigin(allowed) === normalized);
}

export function createHttpTransport(
  port: number,
  options: HttpTransportOptions = {},
): {
  transport: StreamableHTTPServerTransport;
  listen: () => Promise<void>;
  close: () => Promise<void>;
} {
  const { authToken, allowedOrigins = [] } = options;

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
  });

  const httpServer = http.createServer((req, res) => {
    const url = req.url ?? "";

    if (req.method === "GET" && (url === "/healthz" || url === "/health")) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("ok");
      return;
    }

    if (!isOriginAllowed(req.headers.origin, allowedOrigins)) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden: Origin not allowed");
      return;
    }

    if (authToken) {
      const presented = extractBearer(req.headers.authorization);
      if (!presented || !constantTimeEqual(presented, authToken)) {
        res.writeHead(401, {
          "Content-Type": "text/plain",
          "WWW-Authenticate": 'Bearer realm="agent-governance-mcp"',
        });
        res.end("Unauthorized");
        return;
      }
    }

    if (url === "/mcp" || url.startsWith("/mcp?") || url.startsWith("/mcp/")) {
      const handle = async (): Promise<void> => {
        const body = req.method === "POST" ? await readBody(req) : undefined;
        await transport.handleRequest(req, res, body);
      };
      handle().catch((err: unknown) => {
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "text/plain" });
        }
        res.end(err instanceof Error ? err.message : String(err));
      });
    } else {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found. MCP endpoint is /mcp");
    }
  });

  const listen = (): Promise<void> =>
    new Promise((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(port, () => resolve());
    });

  const close = (): Promise<void> =>
    new Promise((resolve, reject) => {
      httpServer.close((err) => (err ? reject(err) : resolve()));
      httpServer.closeAllConnections?.();
    });

  return { transport, listen, close };
}
