import { z } from "zod";


export const chatSchema = z.strictObject({

    question: z
        .string()
        .trim()
        .min(1, "Question is required")
        .max(1000, "Question is too long")

});