export interface HL7Summary {
    messageType: string;
    segmentCounts: Record<string, number>;
}

export function parseHL7Message(message: string): HL7Summary {

    const lines = message
        .split(/\r\n|\r|\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0);

    if (lines.length === 0) {
        throw new Error("HL7 message is empty");
    }

    const msh = lines.find(line => line.startsWith("MSH"));

    if (!msh) {
        throw new Error("HL7 message does not contain MSH segment");
    }

    const messageType = msh.split("|")[8];

    if (!messageType) {
        throw new Error("Message type (MSH-9) is missing");
    }

    const segmentCounts: Record<string, number> = {};

    for (const line of lines) {
        const segmentId = line.slice(0, 3);

        segmentCounts[segmentId] = (segmentCounts[segmentId] ?? 0) + 1;
    }

    return {
        messageType,
        segmentCounts
    };
}