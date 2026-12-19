import * as legal from "../services/legal.service.js";
import AppError from "../utils/AppError.js";
import { metered } from "./usage.controller.js";


export const getDocuments = metered("library", (req) => {

    const type = req.query.document_type;

    if (
        type !== undefined &&
        !["act", "judgment"].includes(type)
    ) {

        throw new AppError(
            "Invalid document type",
            400
        );
    }

    return legal.getDocuments(type);
});


export const findProvisions = metered(
    "searches",
    (req) => legal.findProvisions(req.body)
);


export const findSimilarCases = metered(
    "searches",
    (req) => legal.findSimilarCases(req.body)
);


export const summarizeDocument = metered(
    "research",
    (req) => legal.summarizeDocument(
        req.body,
        req.user.id
    )
);


export const compareCases = metered(
    "comparisons",
    (req) => legal.compareCases(
        req.body,
        req.user.id
    )
);