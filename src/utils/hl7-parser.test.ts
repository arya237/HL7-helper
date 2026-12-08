
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseHL7Message } from "./hl7-parser.js";

const sampleMessage = [
    "MSH|^~\\&|TESTAPP|TESTFAC|WEHUB|WEHUB|20261207120000||ADT^A01|MSG0001|P|2.4",
    "EVN|A01|20261207120000",
    "PID|1||TEST0001^^^TESTFAC||TESTPATIENT^ALEX||19800101|U",
    "PV1|1|I|WARD1^BAY1^BED1",
].join("\r");

describe("parseHL7Message", () => {
    it("should extract message type and count segments", () => {
        const result = parseHL7Message(sampleMessage);

        assert.equal(result.messageType, "ADT^A01");
        assert.deepEqual(result.segmentCounts, {
            MSH: 1,
            EVN: 1,
            PID: 1,
            PV1: 1,
        });
    });

    it("should accept LF line endings", () => {
        const result = parseHL7Message(sampleMessage.replace(/\r/g, "\n"));

        assert.equal(result.messageType, "ADT^A01");
    });

    it("should reject an empty message", () => {
        assert.throws(
            () => parseHL7Message(""),
            { message: "HL7 message is empty" }
        );
    });

    it("should reject a message without MSH", () => {
        assert.throws(
            () => parseHL7Message("PID|1||TEST0001"),
            { message: "HL7 message does not contain MSH segment" }
        );
    });

    it("should reject a message with missing MSH-9", () => {
        assert.throws(
            () => parseHL7Message("MSH|^~\\&|APP|FAC|REC|FAC|20261207120000||"),
            { message: "Message type (MSH-9) is missing" }
        );
    });
});
