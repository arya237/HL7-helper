export interface SegmentInfo{
    id: string;
    name: string;
    purpose: string;
}

export const segments: SegmentInfo[] = [
    {   
        id: "MSH",
        name: "Message Header",
        purpose: "Contains message metadata and routing information"
    },
    {   
        id: "EVN",
        name: "Event Type",
        purpose: "Describes the event that triggered the message"
    },
    {
        id: "PID",
        name: "Patient Identification",
        purpose: "Contains patient identification information"
    },
    {
        id: "PV1",
        name: "Patient Visit",
        purpose: "Contains patient visit and encounter information"
    },
    {
        id: "OBX",
        name: "Observation Result",
        purpose: "Contains observation or clinical result data"
    },
];
