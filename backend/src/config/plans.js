import "dotenv/config";
import { z } from "zod";
import AppError from "../utils/AppError.js";

export const labels = {
    research: "AI research questions",
    searches: "Legal searches",
    uploads: "PDF uploads",
    documentQA: "Document Q&A",
    comparisons: "Judgment comparisons",
    reports: "Research reports",
    library: "Legal library browsing",
    bookmarks: "Bookmarks",
};

function limit(key, fallback) {
    const value = process.env["FREE_" + key];
    if (value === undefined) return fallback;
    if (value === "unlimited") return null;
    return z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.int().nonnegative().max(2147483647))
        .parse(value);
}

const plans = {
    FREE: {
        name: "Free Plan",
        pdfMaxMB: z.coerce
            .number()
            .int()
            .min(1)
            .max(2047)
            .parse(process.env.FREE_PDF_MAX_MB ?? 10),
        limits: {
            research: limit("RESEARCH", 20),
            searches: limit("SEARCHES", 50),
            uploads: limit("UPLOADS", 3),
            documentQA: limit("DOCUMENT_QA", 10),
            comparisons: limit("COMPARISONS", 5),
            reports: limit("REPORTS", 3),
            library: limit("LIBRARY", null),
            bookmarks: limit("BOOKMARKS", null),
        },
    },
};

export function planFor(code) {
    if (!Object.hasOwn(plans, code)) throw new AppError("Plan configuration unavailable", 503);
    return plans[code];
}
