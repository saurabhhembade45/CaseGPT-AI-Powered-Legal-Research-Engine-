import axios from "axios";

import AppError from "../utils/AppError.js";


const requestPrivateAI = async (
    endpoint,
    data,
    timeout = 120000
) => {

    if (!process.env.INTERNAL_SERVICE_KEY) {

        throw new AppError(
            "Internal service authentication unavailable",
            503
        );

    }

    try {

        const response = await axios.post(

            `${process.env.AI_SERVICE_URL}/private-documents/${endpoint}`,

            data,

            {
                timeout,

                headers: {
                    "X-Internal-Key":
                        process.env.INTERNAL_SERVICE_KEY
                }
            }

        );

        if (!response.data?.success || response.data.data == null) {

            throw new AppError(
                "Invalid AI service response",
                502
            );

        }

        return response.data.data;

    } catch (error) {

        if (error.isOperational) {
            throw error;
        }

        if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {

            throw new AppError(
                "Document processing timed out",
                504
            );

        }

        if (
            [400, 422].includes(
                error.response?.status
            )
        ) {

            throw new AppError(
                "Unable to process document",
                400
            );

        }

        throw new AppError(
            "Private AI service unavailable",
            503
        );

    }

};


export const ingestPrivateDocument = data => {

    return requestPrivateAI(
        "ingest",
        data,
        600000
    );

};


export const askPrivateDocument = data => {

    return requestPrivateAI(
        "ask",
        data
    );

};


export const deletePrivateVectors = data => {

    return requestPrivateAI(
        "delete",
        data
    );

};