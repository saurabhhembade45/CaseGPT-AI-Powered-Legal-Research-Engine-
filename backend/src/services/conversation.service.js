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

export const getAllConversations = async (userId) => {
    const conversations = await prisma.conversation.findMany({
        where: {
            userId
        },
        orderBy: {
            updatedAt: "desc"
        },
        take: 50
    });

    return conversations;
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