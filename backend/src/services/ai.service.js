
import axios from "axios";
import AppError from "../utils/AppError.js";


export const checkAIHealth = async () => {

    const response = await axios.get(
        `${process.env.AI_SERVICE_URL}/health`,
        {
            timeout: 5000
        }
    );

    return response.data;
};


export const getAIHealth = async () => {

    const response = await axios.get(
        `${process.env.AI_SERVICE_URL}/health`,
        {
            timeout: 5000
        }
    );

    return response.data;
};


export const generateLegalAnswer = async (
    question,
    history = []
) => {

    try {

        const response = await axios.post(
            `${process.env.AI_SERVICE_URL}/chat/ask`,
            {
                question,
                history
            },
            {
                headers: { "X-Internal-Key": process.env.INTERNAL_SERVICE_KEY },
                timeout: 120000
            }
        );

        const result = response.data?.data;

        if (
            !response.data?.success ||
            typeof result?.answer !== "string" ||
            !result.answer.trim() ||
            !Array.isArray(result.citations)
        ) {
            throw new AppError(
                "Invalid response from AI service",
                502
            );
        }

        return result;

    } catch (error) {

        if (error.isOperational) {
            throw error;
        }

        if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {

            throw new AppError(
                "AI service request timed out",
                504
            );
        }

        if (error.response?.status === 400) {

            throw new AppError(
                "AI service could not process the question",
                400
            );
        }

        throw new AppError(
            "AI service is temporarily unavailable",
            503
        );
    }
};
