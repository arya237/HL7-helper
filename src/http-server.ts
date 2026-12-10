
import express from "express";
import { createServer } from "./server-factory.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

const app = express();

app.use(express.json());

app.post("/mcp", async (req, res) => {
    const server = createServer();

    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
    });

    res.on("close", () => {
        transport.close();
        server.close();
    });

    try {
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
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
