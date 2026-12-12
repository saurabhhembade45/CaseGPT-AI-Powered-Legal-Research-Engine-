import { z } from "zod";

export const registerSchema = z.strictObject({
    name: z.string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(100, "Name is too long"),

    email: z.string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Invalid email address")),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .refine(
            (password) => Buffer.byteLength(password, "utf8") <= 72,
            "Password must not exceed 72 bytes"
        )
});

export const loginSchema = z.strictObject({
    email: z.string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Invalid email address")),

    password: z.string()
        .min(1, "Password is required")
        .refine(
            (password) => Buffer.byteLength(password, "utf8") <= 72,
            "Password must not exceed 72 bytes"
        )
});