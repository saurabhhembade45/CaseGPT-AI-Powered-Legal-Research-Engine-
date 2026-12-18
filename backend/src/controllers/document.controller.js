import * as documentService from "../services/document.service.js";

import {
    documentIdSchema
} from "../validators/document.validator.js";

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


export const upload = async (
    req,
    res,
    next
) => {

    try {

        const document = await documentService.uploadDocument(
            req.user.id,
            req.file
        );

        res.status(
            document.status === "PROCESSING"
                ? 202
                : 201
        ).json({

            success: true,

            message: "Document record created",

            data: document

        });

    } catch (error) {

        next(error);

    }

};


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


export const ask = async (
    req,
    res,
    next
) => {

    try {

        const result = await documentService.askDocument(
            getValidatedId(req),
            req.user.id,
            req.body.question
        );

        res.status(200).json({

            success: true,

            data: result

        });

    } catch (error) {

        next(error);

    }

};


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