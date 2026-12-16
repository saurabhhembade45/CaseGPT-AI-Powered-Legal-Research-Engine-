
import prisma from "../config/db.js";

import AppError from "../utils/AppError.js";

import {
    generateLegalAnswer
} from "./ai.service.js";


export const askLegalQuestion = async (
    conversationId,
    userId,
    question
) => {

    // Step 1: Verify conversation ownership

    const conversation =
        await prisma.conversation.findFirst({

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


    // Step 2: Fetch previous conversation messages

    const previousMessages =
        await prisma.message.findMany({

            where: {

                conversationId,

                role: {
                    in: ["USER", "ASSISTANT"]
                }

            },

            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ],

            take: 6,

            select: {
                role: true,
                content: true
            }

        });


    // Step 3: Prepare conversation history

    const history = previousMessages
        .reverse()
        .map(message => ({

            role: message.role,

            content: Array.from(message.content)
                .slice(0, 4000)
                .join("")

        }));


    // Step 4: Generate AI response

    const aiResult =
        await generateLegalAnswer(
            question,
            history
        );


    // Step 5: Store both messages atomically

    try {

        const result = await prisma.$transaction(
            async (tx) => {

                // Verify ownership again and
                // update conversation timestamp

                await tx.conversation.update({

                    where: {
                        id: conversationId,
                        userId
                    },

                    data: {
                        updatedAt: new Date()
                    }

                });


                // Store user message

                const userMessage =
                    await tx.message.create({

                        data: {
                            conversationId,
                            role: "USER",
                            content: question
                        }

                    });


                // Store assistant message

                const assistantMessage =
                    await tx.message.create({

                        data: {
                            conversationId,
                            role: "ASSISTANT",
                            content: aiResult.answer,
                            citations: aiResult.citations
                        }

                    });


                return {
                    userMessage,
                    assistantMessage,
                    retrievedCount:
                        aiResult.retrieved_count,
                    citationStatus:
                        aiResult.citation_status
                };

            }
        );

        return result;

    } catch (error) {

        if (error.code === "P2025") {

            throw new AppError(
                "Conversation not found",
                404
            );
        }

        throw error;
    }
};
