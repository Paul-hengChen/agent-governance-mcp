import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
export interface HttpTransportOptions {
    authToken?: string;
    allowedOrigins?: string[];
}
export declare function createHttpTransport(port: number, options?: HttpTransportOptions): {
    transport: StreamableHTTPServerTransport;
    listen: () => Promise<void>;
    close: () => Promise<void>;
};
//# sourceMappingURL=http.d.ts.map