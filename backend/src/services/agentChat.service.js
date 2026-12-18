import prisma from "../config/db.js";

import AppError from "../utils/AppError.js";

import {
    executeAgent
} from "./agent.service.js";


export const askAgentQuestion = async (

    conversationId,

    userId,

    request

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

    const previousMessages = await prisma.message.findMany({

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

    const history = previousMessages
        .reverse()
        .map(message => ({

            role: message.role,

            content: Array.from(message.content)
                .slice(0, 4000)
                .join("")

        }));

    const result = await executeAgent({

        ...request,

        history

    });

    const answer =

        typeof result.result?.answer === "string"

            ? result.result.answer

            : JSON.stringify(
                result.result,
                null,
                2
            );

    try {

        return await prisma.$transaction(
            async tx => {

                await tx.conversation.update({

                    where: {

                        id: conversationId,

                        userId

                    },

                    data: {

                        updatedAt: new Date()

                    }

                });

                const userMessage = await tx.message.create({

                    data: {

                        conversationId,

                        role: "USER",

                        content: request.question

                    }

                });

                const assistantMessage = await tx.message.create({

                    data: {

                        conversationId,

                        role: "ASSISTANT",

                        content: answer,

                        citations: result.citations,

                        agentRoute: result.route,

                        agentMetadata: {

                            executionTrace:
                                result.execution_trace,

                            retryCount:
                                result.retry_count,

                            verificationStatus:
                                result.verification_status,

                            structuredResult:
                                result.result

                        }

                    }

                });

                return {

                    userMessage,

                    assistantMessage

                };

            }
        );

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