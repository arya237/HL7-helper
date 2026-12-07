import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { segments } from "./data/segment.js";

const server = new McpServer({
    "name": "hl7-helper",
    "version": "1.0.0",
});

const transport = new StdioServerTransport();

server.registerTool(
    "explain_segment",
    {
        title: "Explain HL7 Segment",
        description: "Explains the purpose of an HL7 segment by its ID.",
        inputSchema: {
            segment_id: z.string().length(3).describe("Three-character HL7 segment ID, e.g. PID"),
        },
    },
    async ({segment_id}) => {
        const segment = segments.find(
            (item) => item.id === segment_id.toUpperCase()
        );

        if (!segment){
            return { 

                content: [
                    {
                        type: "text",
                        text: `Unknown HL7 segment: ${segment_id}`,
                    },
                ],
                isError: true,
            }; 
        }

        return {

            content: [
                {
                    type: "text",
                    text: `${segment.id} - ${segment.name}: ${segment.purpose}`,
                },
            ],
        };
    }
);

console.error("HL7 Helper Server started");

await server.connect(transport)

