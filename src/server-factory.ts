
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { segments } from "./data/segment.js";
import { parseHL7Message } from "./utils/hl7-parser.js";

export function createServer() {
    const server = new McpServer({
        name: "hl7-helper",
        version: "1.0.0",
    });

    server.registerTool(
        "explain_segment",
        {
            title: "Explain HL7 Segment",
            description: "Explains the purpose of an HL7 segment by its ID.",
            inputSchema: {
                segment_id: z.string().length(3).describe("Three-character HL7 segment ID, e.g. PID"),
            },
        },
        async ({ segment_id }) => {
            const segment = segments.find(
                (item) => item.id === segment_id.toUpperCase()
            );

            if (!segment) {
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

    server.registerTool(
        "summarise_message",
        {
            title: "Summarise HL7 Message",
            description: "Summarises an HL7v2 message by extracting its message type and counting its segments.",
            inputSchema: {
                message: z.string().describe("Complete HL7v2 message text"),
            },
            outputSchema: {
                messageType: z.string(),
                segmentCounts: z.record(z.string(), z.number()),
            },
        },
        async ({ message }) => {
            try {
                const result = parseHL7Message(message);

                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(result, null, 2),
                        },
                    ],
                    structuredContent: {
                        messageType: result.messageType,
                        segmentCounts: result.segmentCounts,
                    },
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: error instanceof Error
                                ? error.message
                                : "Failed to parse HL7 message",
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    server.registerResource(
        "hl7-segments",
        "hl7://segments",
        {
            title: "HL7 Segments Reference",
            description: "A reference table of supported HL7v2 segments.",
            mimeType: "application/json",
        },
        async (uri) => ({
            contents: [
                {
                    uri: uri.href,
                    mimeType: "application/json",
                    text: JSON.stringify(segments, null, 2),
                },
            ],
        })
    );

    return server;
}
