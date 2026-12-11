
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { segments } from "./data/segment.js";
import { parseHL7Message } from "./utils/hl7-parser.js";

export function createServer() {
    const server = new McpServer(
        {
            name: "hl7-helper",
            version: "1.0.0",
        },
        {
            capabilities: {
                logging: {},
            },
        }
    );

    server.registerTool(
        "explain_segment",
        {
            title: "Explain HL7 Segment",
            description: "Explains the purpose of an HL7 segment by its ID.",
            inputSchema: {
                segment_id: z.string().length(3).describe("Three-character HL7 segment ID, e.g. PID"),
            },
        },
        async ({ segment_id }, extra) => {

            await server.sendLoggingMessage(
                {
                    level: "info",
                    data: `Looking up HL7 segment: ${segment_id}`,
                },
                extra.sessionId
            );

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

    
    server.registerResource(
        "hl7-segment-by-id",
        new ResourceTemplate("hl7://segments/{id}", {
            list: undefined,
        }),
        {
            title: "HL7 Segment Details",
            description: "Returns information about a specific HL7v2 segment by its ID.",
            mimeType: "application/json",
        },
        async (uri, { id }) => {
            const segment = segments.find(
                (item) => item.id === id
            );
    
            if (!segment) {
                throw new Error(`Unknown HL7 segment: ${id}`);
            }
    
            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: "application/json",
                        text: JSON.stringify(segment, null, 2),
                    },
                ],
            };
        }
    );

    server.registerPrompt(
        "explain-hl7-message",
        {
            title: "Explain HL7 Message",
            description: "Creates a prompt asking the model to explain an HL7v2 message.",
            argsSchema: {
                message: z.string().describe("Complete HL7v2 message to explain"),
            },
        },
        ({ message }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Explain the following HL7v2 message. Describe its message type, the purpose of its segments, and the important information it contains:\n\n${message}`,
                    },
                },
            ],
        })
    );

    server.registerTool(
        "check_batch",
        {
            description: "Checks 10 synthetic HL7 messages and reports progress.",
            inputSchema: {},
        },
        async (_args, extra) => {
            const total = 10;
            let completed = 0;
    
            const progressToken = extra._meta?.progressToken;
            
            const confirmation = await server.server.elicitInput({
                mode: "form",
                message: "Do you want to check all ten messages?",
                requestedSchema: {
                    type: "object",
                    properties: {
                        confirm: {
                            type: "boolean",
                            title: "Yes, check all ten messages",
                        },
                    },
                    required: ["confirm"],
                },
            });

            if (
                confirmation.action !== "accept" ||
                confirmation.content?.confirm !== true
            ) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "Batch check was not started.",
                        },
                    ],
                };
            }
    
            for (let i = 1; i <= total; i++) {
                if (extra.signal.aborted) {
                    break;
                }
    
                await new Promise((resolve) => setTimeout(resolve, 1000));
    
                if (extra.signal.aborted) {
                    break;
                }
    
                completed++;
    
                if (progressToken !== undefined) {
                    await extra.sendNotification({
                        method: "notifications/progress",
                        params: {
                            progressToken,
                            progress: completed,
                            total,
                            message: `Checked message ${completed}/${total}`,
                        },
                    });
                }
            }
    
            return {
                content: [
                    {
                        type: "text",
                        text: `Checked ${completed} out of ${total} messages.`,
                    },
                ],
            };
        }
    );
    

    return server;
}
