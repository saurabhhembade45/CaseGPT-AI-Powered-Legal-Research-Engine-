import { z } from "zod";


const documentId = z.string().regex(

    /^[a-f0-9]{64}$/,

    "Invalid document ID"

);


export const createReportSchema = z.strictObject({

    question: z.string()

        .trim()

        .min(1, "Question is required")

        .max(1000),

    document_id: documentId.optional(),

    case_one_id: documentId.optional(),

    case_two_id: documentId.optional()

});