import { z } from "zod";


export const createBookmarkSchema = z.strictObject({

    documentId: z.string().regex(
        /^[a-f0-9]{64}$/,
        "Invalid document ID"
    ),

    notes: z.string()
        .trim()
        .max(2000)
        .optional()

});


export const updateBookmarkSchema = z.strictObject({

    notes: z.string()
        .trim()
        .max(2000)

});