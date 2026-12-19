import { z } from "zod";


// Library identifiers are SHA-256 hex strings. Private PDFs use database UUIDs.
const documentId = z.union([
    z.string().regex(/^[a-f0-9]{64}$/),
    z.uuid().toLowerCase()
], { error: "Invalid document ID" });

const question = z.string()
    .trim()
    .min(1, "Question is required")
    .max(1000, "Question is too long");


export const provisionSchema = z.strictObject({

    question

});


export const similarCaseSchema = z.strictObject({

    question,

    top_k: z.number()
        .int()
        .min(1)
        .max(10)
        .default(5)

});


export const summarySchema = z.strictObject({

    document_id: documentId

});


export const comparisonSchema = z.strictObject({

    case_one_id: documentId,

    case_two_id: documentId

}).refine(

    data => data.case_one_id !== data.case_two_id,

    {
        message: "Select two different cases"
    }

);