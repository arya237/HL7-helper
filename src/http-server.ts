
import express from "express";
import { randomUUID } from "node:crypto";


import { createServer } from "./server-factory.js";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

const app = express();

app.use(express.json());

// Store active sessions
const sessions = new Map<string, StreamableHTTPServerTransport>();

app.all("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    try {
        // 1. Existing session
        if (sessionId && sessions.has(sessionId)) {
            const transport = sessions.get(sessionId)!;
            await transport.handleRequest(req, res, req.body);
            return;
        }

        // 2. New session: only initialize requests can create one
        if (!sessionId && isInitializeRequest(req.body)) {
            const server = createServer();

            let transport!: StreamableHTTPServerTransport;

            transport = new StreamableHTTPServerTransport({
                sessionIdGenerator: () => randomUUID(),

                onsessioninitialized: (id) => {
                    sessions.set(id, transport);
                },
            });

            transport.onclose = () => {
                const id = transport.sessionId;

                if (id) {
                    sessions.delete(id);
                }

                void server.close();
            };

            await server.connect(transport);
            await transport.handleRequest(req, res, req.body);
            return;
        }

        // 3. Invalid or unknown session
        if (sessionId) {
            res.status(404).json({
                jsonrpc: "2.0",
                error: {
                    code: -32001,
                    message: "Session not found",
                },
                id: null,
            });
            return;
        }

        res.status(400).json({
            jsonrpc: "2.0",
            error: {
                code: -32000,
                message: "Session ID required",
            },
            id: null,
        });

    } catch (error) {
        console.error("MCP request failed:", error);

        if (!res.headersSent) {
            res.status(500).json({
                error: "Internal server error",
            });
        }
    }
});

const PORT = 3000;

app.listen(PORT, "127.0.0.1", () => {
    console.error(`HTTP MCP Server running at http://localhost:${PORT}/mcp`);
});
