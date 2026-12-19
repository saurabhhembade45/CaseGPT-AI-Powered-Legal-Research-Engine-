import prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

export const createConversation = async (userId, title) => {
    const conversation = await prisma.conversation.create({
        data: {
            userId,
            title
        }
    });

    return conversation;
};

export const getAllConversations = async (
    userId,
    skip = 0,
    take = 50
) => {

    const [data, total] = await Promise.all([

        prisma.conversation.findMany({

            where: { userId },

            orderBy: [
                { updatedAt: "desc" },
                { id: "desc" }
            ],

            skip,
            take

        }),

        prisma.conversation.count({
            where: { userId }
        })

    ]);

    return { data, total };
};

export const getConversationById = async (id, userId) => {

    const conversation = await prisma.conversation.findFirst({
        where: {
            id,
            userId
        },
        include: {
            messages: {
                orderBy: {
                    createdAt: "asc"
                }
            }
        }
    });

    if (!conversation) {
        throw new AppError("Conversation not found", 404);
    }

    return conversation;
};

export const renameConversation = async (id, userId, title) => {
    try {

        const conversation = await prisma.conversation.update({
            where: {
                id,
                userId
            },
            data: {
                title
            }
        });

        return conversation;

    } catch (error) {

        if (error.code === "P2025") {
            throw new AppError("Conversation not found", 404);
        }

        throw error;
    }
};

export const deleteConversation = async (id, userId) => {
    try {

        await prisma.conversation.delete({
            where: {
                id,
                userId
            }
        });

    } catch (error) {

        if (error.code === "P2025") {
            throw new AppError("Conversation not found", 404);
        }

        throw error;
    }
};

export const getConversationMessages = async (
    conversationId,
    userId,
    skip = 0,
    take = 30
) => {

    const conversation = await prisma.conversation.findFirst({

        where: {
            id: conversationId,
            userId
        },

        select: {
            id: true
        }

    });

    if (!conversation) {

        throw new AppError(
            "Conversation not found",
            404
        );

    }

    const where = {
        conversationId,
        conversation: { userId }
    };

    const [messages, total] = await Promise.all([

        prisma.message.findMany({

            where,

            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ],

            skip,
            take

        }),

        prisma.message.count({ where })

    ]);

    return {
        data: messages.reverse(),
        total
    };
};