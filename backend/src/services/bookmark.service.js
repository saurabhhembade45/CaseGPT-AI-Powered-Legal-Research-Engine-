import axios from "axios";

import prisma from "../config/db.js";

import AppError from "../utils/AppError.js";


const getPublicDocument = async documentId => {

    if (!process.env.INTERNAL_SERVICE_KEY) {
        throw new AppError(
            "Internal authentication unavailable",
            503
        );
    }

    try {

        const response = await axios.get(

            `${process.env.AI_SERVICE_URL}/catalog/${documentId}`,

            {
                timeout: 10000,

                headers: {
                    "X-Internal-Key":
                        process.env.INTERNAL_SERVICE_KEY
                }
            }

        );

        const document = response.data?.data;

        if (
            !response.data?.success ||
            document?.document_id !== documentId ||
            typeof document?.title !== "string"
        ) {
            throw new AppError(
                "Invalid catalog response",
                502
            );
        }

        return document;

    } catch (error) {

        if (error.isOperational) {
            throw error;
        }

        if (error.response?.status === 404) {
            throw new AppError(
                "Legal document not found",
                404
            );
        }

        throw new AppError(
            "Document catalog unavailable",
            503
        );

    }

};


export const createBookmark = async (
    userId,
    data
) => {

    const document = await getPublicDocument(
        data.documentId
    );

    try {

        return await prisma.bookmark.create({

            data: {
                userId,

                documentId: data.documentId,

                title: document.title,

                category: document.category,

                sourceUrl: document.source_url,

                notes: data.notes
            }

        });

    } catch (error) {

        if (error.code === "P2002") {

            throw new AppError(
                "Document already bookmarked",
                409
            );

        }

        throw error;

    }

};


export const getBookmarks = async (userId, skip = 0, take = 100) => {

    const [data, total] = await Promise.all([

        prisma.bookmark.findMany({
            where: { userId },

            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ],

            skip,
            take
        }),

        prisma.bookmark.count({
            where: { userId }
        })

    ]);

    return { data, total };
};


export const updateBookmark = async (
    bookmarkId,
    userId,
    notes
) => {

    try {

        return await prisma.bookmark.update({

            where: {
                id: bookmarkId,
                userId
            },

            data: {
                notes
            }

        });

    } catch (error) {

        if (error.code === "P2025") {

            throw new AppError(
                "Bookmark not found",
                404
            );

        }

        throw error;

    }

};


export const deleteBookmark = async (
    bookmarkId,
    userId
) => {

    const result = await prisma.bookmark.deleteMany({

        where: {
            id: bookmarkId,
            userId
        }

    });

    if (!result.count) {

        throw new AppError(
            "Bookmark not found",
            404
        );

    }

};