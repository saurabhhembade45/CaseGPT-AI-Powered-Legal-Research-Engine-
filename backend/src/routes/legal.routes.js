
import express from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import validate from "../middlewares/validate.middleware.js";

import {
    getDocuments,
    findProvisions,
    findSimilarCases,
    summarizeDocument,
    compareCases
} from "../controllers/legal.controller.js";

import {
    provisionSchema,
    similarCaseSchema,
    summarySchema,
    comparisonSchema
} from "../validators/legal.validator.js";


const router = express.Router();


router.use(authenticate);


router.get(
    "/documents",
    getDocuments
);


router.post(
    "/provisions",
    validate(provisionSchema),
    findProvisions
);


router.post(
    "/similar-cases",
    validate(similarCaseSchema),
    findSimilarCases
);


router.post(
    "/summarize",
    validate(summarySchema),
    summarizeDocument
);


router.post(
    "/compare",
    validate(comparisonSchema),
    compareCases
);


export default router;
