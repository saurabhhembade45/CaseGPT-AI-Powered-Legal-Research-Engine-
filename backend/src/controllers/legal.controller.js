import * as legalService from "../services/legal.service.js";

import AppError from "../utils/AppError.js";


export const getDocuments = async (
    req,
    res,
    next
) => {

    try {

        const documentType = req.query.document_type;

        if (
            documentType !== undefined &&
            !["act", "judgment"].includes(documentType)
        ) {

            throw new AppError(
                "Invalid document type",
                400
            );
        }

        const data = await legalService.getDocuments(
            documentType
        );

        res.status(200).json({
            success: true,
            data
        });

    } catch (error) {

        next(error);
    }
};


const createController = (service) => {

    return async (req, res, next) => {

        try {

            const data = await service(req.body);

            res.status(200).json({
                success: true,
                data
            });

        } catch (error) {

            next(error);
        }
    };
};


export const findProvisions = createController(
    legalService.findProvisions
);


export const findSimilarCases = createController(
    legalService.findSimilarCases
);


export const summarizeDocument = createController(
    legalService.summarizeDocument
);


export const compareCases = createController(
    legalService.compareCases
);