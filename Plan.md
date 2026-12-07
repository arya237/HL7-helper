
# HL7 Helper MCP Server — Plan

## 1. Overview

We are going to build a simple MCP server called `hl7-helper`.
The goal of this project is to help LLMs understand and inspect HL7v2 messages.
The server will provide two tools and one resource to give the model information about HL7 segments and messages.

The project will use:
- Node.js 22+
- TypeScript
- MCP TypeScript SDK 1.x
- Zod for input and output schemas

The server will communicate with MCP clients through the **stdio transport**, using stdin and stdout.

## 2. Requirements & Scope

### Functional Requirements

The server must provide the following capabilities:

1. **Segment Information (**`explain_segment`**)**
    
    - Accept a segment ID, such as `PID`.
    - Return the segment's name and purpose.
    - Use a small, manually written segment table.
    - Support at least `MSH`, `EVN`, `PID`, `PV1`, and `OBX`.
    
2. **Message Summary (**`summarise_message`**)**
    
    - Accept a complete HL7v2 message as text.
    - Return the message type.
    - Count how many times each segment appears in the message.
    - Return both structured data and a human-readable text result.
    - 
3. **Segment Table Resource (**`hl7://segments`**)**
    
    - Expose the complete segment table as JSON.
    - Make the resource available through the MCP Resources interface.

### Constraints & Non-goals

- Use stdio as the only transport.
- Do not implement authentication.
- Do not use a database.
- Do not implement a complete HL7v2 parser.

## 3. Technical Approach

### 3.1. MCP Server

- Create an `McpServer` instance.
- Register the two tools using `registerTool`.
- Register the `hl7://segments` resource using `registerResource`.
- Use `StdioServerTransport` for communication.
- Add clear descriptions to both tools so that an LLM can understand when and how to use them.
- Add `readOnlyHint: true` annotations to both tools.

### 3.2. Segment Data

Create a manually written table containing information about the following segments:

|Segment ID|Name|Purpose|
|---|---|---|
|MSH|Message Header|Contains message metadata and message type information.|
|EVN|Event Type|Contains information about the event that triggered the message.|
|PID|Patient Identification|Contains patient identification and demographic information.|
|PV1|Patient Visit|Contains information about the patient's visit or encounter.|
|OBX|Observation/Result|Contains clinical observation or result information.|

The same table will be used by `explain_segment` and the `hl7://segments` resource.

### 3.4. HL7v2 Message Parser

Implement a small parser for the requirements of this exercise.

The parser must:

1. Accept an HL7v2 message as a string.
2. Support both carriage return (`\r`) and newline (`\n`) segment separators. It should also handle CRLF (`\r\n`).
3. Ignore empty lines.
4. Identify each segment by its three-character segment ID.
5. Count the occurrences of every segment ID.
6. Find the `MSH` segment.
7. Extract the message type from the ninth field of the `MSH` segment (`MSH-9`).

For this exercise, the field separator is `|`.

The parser should return the message type and segment counts. It should not attempt to validate every HL7v2 field or implement the full HL7v2 specification.

## 4. Project Structure

Use the following structure:

```
hl7-helper/
├── src/
│   ├── server.ts
│   ├── data/
│   │   └── segments.ts
│   └── utils/
│       └── hl7-parser.ts
├── package.json
├── tsconfig.json
└── plan.md
```

Responsibilities:

- `src/server.ts`: Create the MCP server, register tools and resources, and connect the stdio transport.
    
- `src/data/segments.ts`: Store the manually written segment information.
    
- `src/utils/hl7-parser.ts`: Parse HL7v2 messages and calculate segment counts.
    

Keep the implementation simple. Avoid adding unnecessary layers or abstractions.

## 5. Implementation Plan

### Step 1: Segment Table and `explain_segment`

- Create the segment table.
- Implement the `explain_segment` tool.
- Define its input schema using Zod.
- Add a clear tool description.
- Handle unknown segment IDs by returning a helpful error result with `isError: true`.

**Expected result:** The tool can explain known segments and return a useful error for unknown ones.

### Step 2: Implement `summarise_message`

- Implement the HL7v2 parser.
- Register the `summarise_message` tool.
- Define its input schema and `outputSchema` using Zod.
- Return the result in both `structuredContent` and text `content`.
- Add a clear tool description and `readOnlyHint: true` annotation.

**Expected result:** The tool can summarize the provided message.

### Step 3: Register the Segment Resource

- Register the `hl7://segments` resource.
- Expose the segment table as JSON.
- Verify that the resource appears under Resources in MCP Inspector.

**Expected result:** MCP clients can discover and read the segment table.

## 6. Error Handling & Edge Cases

Handle the following cases:

### `explain_segment`

- If the requested segment ID exists in the table, return its name and purpose.
- If the segment ID is unknown, return a helpful error message with `isError: true`.
- Do not throw an exception for an unknown segment ID.

### `summarise_message`

- An empty message is invalid.
- A message without an `MSH` segment is invalid.
- A message with an `MSH` segment but without a valid message type in `MSH-9` is invalid.
- Return a helpful error result with `isError: true` for invalid messages.
- Support `\r`, `\n`, and `\r\n` as segment separators.
- Ignore empty lines.
- Count repeated segments correctly.
- Count all segment IDs found in the message, including IDs that are not present in the manually written segment table.

Do not reject an entire message just because it contains a segment that is not in the local segment table.

## 7. Testing & Validation

### Tool Tests

- Verify that `explain_segment` appears in the tool list.
- Call `explain_segment` with `PID` and verify the returned information.
- Call it with `ZZZ` and verify that the server returns a helpful error with `isError: true`.
- Verify that the tool input schema is visible in Inspector.


### Parser Tests

for this message

```txt
MSH|^~\&|TESTAPP|TESTFAC|WEHUB|WEHUB|20261207120000||ADT^A01|MSG0001|P|2.4
EVN|A01|20261207120000
PID|1||TEST0001^^^TESTFAC||TESTPATIENT^ALEX||19800101|U
PV1|1|I|WARD1^BAY1^BED1
```

Expected result:

```
{
  "messageType": "ADT^A01",
  "segmentCounts": {
    "MSH": 1,
    "EVN": 1,
    "PID": 1,
    "PV1": 1
  }
}
```

Also verify:

- Messages using `\r` as a separator.
- Messages using `\n` as a separator.
- Messages using `\r\n` as a separator.
- Repeated segments.
- Empty messages.
- Messages without an `MSH` segment.
- Messages with a missing or empty `MSH-9` field.

### Resource Tests

- Verify that `hl7://segments` appears under Resources in Inspector.
- Read the resource and verify that it returns the segment table as JSON.

### Client Integration Tests

- Connect the server to Claude Code.
- Ask Claude Code to explain the synthetic HL7v2 message.
- Verify that it selects the appropriate tool and passes the correct argument.
- Compare tool selection with a clear description and a vague description.
- Observe the effect of the `readOnlyHint` annotation.

### Protocol Inspection

Use MCP Inspector to inspect the initialization exchange and the protocol methods used for listing and calling tools and reading resources.

## 9. Assumptions & Decisions

- A message without an `MSH` segment is considered invalid.
- A message without a valid `MSH-9` field is considered invalid because the message type cannot be extracted.
- Unknown segment IDs passed to `explain_segment` must return a helpful error result with `isError: true`.
- Unknown segment IDs found while summarizing a message must still be counted.
- Invalid input should return a helpful tool error result instead of an unhandled exception.
- The parser only implements the functionality required by this exercise. It is not a complete HL7v2 parser.
- Only the synthetic message provided in the exercise may be used for testing.
- The main implementation uses stdio.