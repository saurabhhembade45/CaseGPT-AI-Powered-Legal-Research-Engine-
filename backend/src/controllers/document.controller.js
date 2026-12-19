import * as documentService from "../services/document.service.js";

import {
    documentIdSchema
} from "../validators/document.validator.js";

import { metered } from "./usage.controller.js";
import { uploadPDF } from "../middlewares/upload.middleware.js";
import AppError from "../utils/AppError.js";


const getValidatedId = req => {

    const result = documentIdSchema.safeParse(
        req.params.id
    );

    if (!result.success) {

        throw new AppError(
            "Invalid document ID",
            400
        );

    }

    return result.data;

};


export const upload = metered("uploads", async (req, maxMB) => {
    await uploadPDF(req, req.res, maxMB);
    return documentService.uploadDocument(req.user.id, req.file);
}, {
    status: doc => doc.status === "PROCESSING" ? 202 : 201,
    message: "Document record created",
    charge: doc => doc.status === "READY" ? ["uploads"] : []
});

export const getAll = async (
    req,
    res,
    next
) => {

    try {

        const documents = await documentService.getDocuments(
            req.user.id
        );

        res.status(200).json({

            success: true,

            data: documents

        });

    } catch (error) {

        next(error);

    }

};


export const getById = async (
    req,
    res,
    next
) => {

    try {

        const document = await documentService.getDocument(
            getValidatedId(req),
            req.user.id
        );

        res.status(200).json({

            success: true,

            data: document

        });

    } catch (error) {

        next(error);

    }

};


export const ask = metered("documentQA", req =>
    documentService.askDocument(getValidatedId(req), req.user.id, req.body.question)
);

export const remove = async (
    req,
    res,
    next
) => {

    try {

        await documentService.deleteDocument(
            getValidatedId(req),
            req.user.id
        );

        res.status(200).json({

            success: true,

            message: "Document deleted successfully"

        });

    } catch (error) {

        next(error);

    }

};