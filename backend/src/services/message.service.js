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

// Retrieve Messages with Pagination
export const getMessages = async (
    conversationId,
    userId,
    skip = 0,
    take
) => {

    // Verify conversation ownership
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
        throw new AppError("Conversation not found", 404);
    }

    const where = {
        conversationId,
        conversation: { userId }
    };

    // Preserve existing behavior for requests without pagination
    if (take === undefined) {

        return prisma.message.findMany({
            where,
            orderBy: [
                { createdAt: "asc" },
                { id: "asc" }
            ]
        });

    }

    // Retrieve messages and total count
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