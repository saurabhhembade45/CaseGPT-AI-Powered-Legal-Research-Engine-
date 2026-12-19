import fs from "node:fs/promises";
import path from "node:path";

import prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

import { PRIVATE_UPLOAD_DIR } from "../config/storage.js";
import { validatePDFSignature } from "../utils/fileValidation.js";

import {
    ingestPrivateDocument,
    askPrivateDocument,
    deletePrivateVectors
} from "./privateAI.service.js";


const documentSelect = {
    id: true,
    originalName: true,
    mimeType: true,
    fileSize: true,
    status: true,
    totalPages: true,
    totalChunks: true,
    errorMessage: true,
    createdAt: true,
    updatedAt: true
};


const removeFile = async filePath => {

    try {

        await fs.unlink(filePath);

    } catch (error) {

        if (error.code !== "ENOENT") {
            throw error;
        }

    }

};


// Upload and process PDF synchronously
export const uploadDocument = async (userId, file) => {

    if (!file) {

        throw new AppError(
            "PDF file is required",
            400
        );

    }

    let document;

    try {

        await validatePDFSignature(file.path);

        document = await prisma.uploadedDocument.create({

            data: {

                userId,

                originalName: file.originalname.slice(0, 255),

                storageKey: file.filename,

                mimeType: "application/pdf",

                fileSize: file.size,

                status: "PROCESSING"

            }

        });

    } catch (error) {

        await removeFile(file.path);

        throw error;

    }

    try {

        const result = await ingestPrivateDocument({

            user_id: userId,

            document_id: document.id,

            storage_key: document.storageKey,

            title: document.originalName

        });

        if (
            !Number.isInteger(result?.total_pages) ||
            !Number.isInteger(result?.total_chunks) ||
            result.total_pages < 1 ||
            result.total_chunks < 1
        ) {

            throw new AppError(
                "Invalid ingestion response",
                502
            );

        }

        return await prisma.uploadedDocument.update({

            where: {
                id: document.id
            },

            data: {

                status: "READY",

                totalPages: result.total_pages,

                totalChunks: result.total_chunks

            },

            select: documentSelect

        });

    } catch (error) {

        // Python may still be processing after a timeout.
        if (
            error.statusCode === 504 ||
            error.statusCode === 503
        ) {

            return await prisma.uploadedDocument.update({

                where: {
                    id: document.id
                },

                data: {
                    errorMessage: "Processing outcome is uncertain"
                },

                select: documentSelect

            });

        }

        return await prisma.uploadedDocument.update({

            where: {
                id: document.id
            },

            data: {

                status: "FAILED",

                errorMessage: "Document processing failed"

            },

            select: documentSelect

        });

    }

};


// Get all documents belonging to the user
export const getDocuments = async (
    userId,
    skip = 0,
    take = 50
) => {

    const [data, total] = await Promise.all([

        prisma.uploadedDocument.findMany({

            where: { userId },

            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ],

            skip,
            take,

            select: documentSelect

        }),

        prisma.uploadedDocument.count({
            where: { userId }
        })

    ]);

    return { data, total };
};


// Get a single document
export const getDocument = async (documentId, userId) => {

    const document = await prisma.uploadedDocument.findFirst({

        where: {
            id: documentId,
            userId
        },

        select: documentSelect

    });

    if (!document) {

        throw new AppError(
            "Document not found",
            404
        );

    }

    return document;

};


// Ask questions about a private PDF
export const askDocument = async (
    documentId,
    userId,
    question
) => {

    const document = await getDocument(
        documentId,
        userId
    );

    if (document.status !== "READY") {

        throw new AppError(
            "Document is not ready",
            409
        );

    }

    const result = await askPrivateDocument({

        user_id: userId,

        document_id: documentId,

        question

    });

    const currentDocument = await getDocument(
        documentId,
        userId
    );

    if (currentDocument.status !== "READY") {

        throw new AppError(
            "Document is unavailable",
            409
        );

    }

    return result;

};


// Delete a private document
export const deleteDocument = async (
    documentId,
    userId
) => {

    const document = await prisma.uploadedDocument.findFirst({

        where: {
            id: documentId,
            userId
        }

    });

    if (!document) {

        throw new AppError(
            "Document not found",
            404
        );

    }

    if (document.status === "PROCESSING") {

        throw new AppError(
            "Cannot delete a document while processing",
            409
        );

    }

    const updated = await prisma.uploadedDocument.updateMany({

        where: {

            id: documentId,

            userId,

            status: {
                in: ["READY", "FAILED", "DELETING"]
            }

        },

        data: {
            status: "DELETING"
        }

    });

    if (!updated.count) {

        throw new AppError(
            "Document is unavailable",
            409
        );

    }

    await deletePrivateVectors({

        user_id: userId,

        document_id: documentId

    });

    await removeFile(

        path.join(
            PRIVATE_UPLOAD_DIR,
            document.storageKey
        )

    );

    await prisma.uploadedDocument.deleteMany({

        where: {

            id: documentId,

            userId,

            status: "DELETING"

        }

    });

};