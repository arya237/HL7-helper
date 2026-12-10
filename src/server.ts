
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server-factory.js";

const server = createServer();
const transport = new StdioServerTransport();

console.error("HL7 Helper Server started");

await server.connect(transport);
