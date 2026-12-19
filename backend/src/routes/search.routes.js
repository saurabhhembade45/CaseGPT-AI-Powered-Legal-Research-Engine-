import express from "express";
import axios from "axios";
import { z } from "zod";
import AppError from "../utils/AppError.js";
import { metered } from "../controllers/usage.controller.js";
import validate from "../middlewares/validate.middleware.js";

const router = express.Router();
const query = z.string().trim().min(1).max(1000);
const top_k = z.number().int().min(1).max(20).default(5);
const semantic = z.strictObject({ query, top_k: z.coerce.number().pipe(top_k).optional() });
const filters = z
    .strictObject({
        title: query,
        category: query,
        document_type: query,
        jurisdiction: query,
        year: z.number().int().min(1).max(2100),
    })
    .partial()
    .optional();
const hybrid = z.strictObject({ query, top_k, filters });

async function search(method, path, payload) {
    try {
        const { data } = await axios({
            url: process.env.AI_SERVICE_URL + "/search/" + path,
            method,
            ...(method === "GET" ? { params: payload } : { data: payload }),
            headers: { "X-Internal-Key": process.env.INTERNAL_SERVICE_KEY },
            timeout: 120000,
        });
        const results = method === "GET" ? data.results : data.data;
        if (data.success === false || !Array.isArray(results)) {
            throw new AppError("Invalid search response", 502);
        }
        return results;
    } catch (error) {
        if (error.isOperational) throw error;
        if ([400, 422].includes(error.response?.status)) throw new AppError("Invalid search", 400);
        throw new AppError("Search service unavailable", 503);
    }
}

router.get(
    "/semantic",
    metered("searches", (req) => {
        const parsed = semantic.safeParse(req.query);
        if (!parsed.success) throw new AppError("Invalid search", 400);
        return search("GET", "semantic", parsed.data);
    }),
);
router.post(
    "/hybrid",
    validate(hybrid),
    metered("searches", (req) => search("POST", "hybrid", req.body)),
);
export default router;
