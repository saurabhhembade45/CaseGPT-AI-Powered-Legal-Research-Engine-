import axios from "axios";

import AppError from "../utils/AppError.js";


export const executeAgent = async (data) => {

    if (!process.env.INTERNAL_SERVICE_KEY) {

        throw new AppError(
            "Internal authentication unavailable",
            503
        );

    }

    try {

        const response = await axios.post(

            `${process.env.AI_SERVICE_URL}/agents/research`,

            data,

            {

                timeout: 180000,

                headers: {

                    "X-Internal-Key":
                        process.env.INTERNAL_SERVICE_KEY

                }

            }

        );

        const result = response.data?.data;

        if (
            !response.data?.success ||
            !result ||
            !result.result ||
            !Array.isArray(result.citations) ||
            !Array.isArray(result.execution_trace)
        ) {

            throw new AppError(
                "Invalid agent response",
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
                "Agent execution timed out",
                504
            );

        }

        if (error.response?.status === 404) {

            throw new AppError(
                "Legal document not found",
                404
            );

        }

        if (
            [400, 422].includes(
                error.response?.status
            )
        ) {

            throw new AppError(
                "Invalid agent request",
                400
            );

        }

        throw new AppError(
            "Agentic research service unavailable",
            503
        );

    }

};