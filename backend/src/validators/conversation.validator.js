import { z } from "zod";

export const createConversationSchema = z.strictObject({
    title: z.string()
        .trim()
        .min(1, "Title cannot be empty")
        .max(100, "Title is too long")
        .default("New Chat")
});

export const renameConversationSchema = z.strictObject({
    title: z.string()
        .trim()
        .min(1, "Title cannot be empty")
        .max(100, "Title is too long")
});