import { z } from "zod";


const documentId = z.string().regex(
    /^[a-f0-9]{64}$/,
    "Invalid legal document ID"
);


export const agentSchema = z.strictObject({

    question: z.string()
        .trim()
        .min(1, "Question is required")
        .max(1000, "Question is too long"),

    document_id: documentId.optional(),

    case_one_id: documentId.optional(),

    case_two_id: documentId.optional()

});