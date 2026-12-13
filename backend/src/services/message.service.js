import prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

// Create Message
export const createMessage = async (
    conversationId,
    userId,
    content
) => {
    try {
        const message = await prisma.$transaction(async (tx) => {

            await tx.conversation.update({
                where: {
                    id: conversationId,
                    userId
                },
                data: {
                    updatedAt: new Date()
                }
            });

            return await tx.message.create({
                data: {
                    conversationId,
                    role: "USER",
                    content
                }
            });

        });

        return message;

    } catch (error) {

        if (error.code === "P2025") {
            throw new AppError("Conversation not found", 404);
        }

        throw error;
    }
};

// Retrieve Messages
export const getMessages = async (conversationId, userId) => {

    const conversation = await prisma.conversation.findFirst({
        where: {
            id: conversationId,
            userId
        },
        include: {
            messages: {
                orderBy: [
                    { createdAt: "asc" },
                    { id: "asc" }
                ]
            }
        }
    });

    if (!conversation) {
        throw new AppError("Conversation not found", 404);
    }

    return conversation.messages;
};